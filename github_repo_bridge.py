#!/usr/bin/env python3
"""Karapürçek Mahallesi — GitHub Açık Kaynak Depo Köprüsü ve Tarihçe Uzlaştırma Modülü (V9.5.0).

GNU General Public License v3.0 (GPL-3.0) kapsamında yalnızca Python standart
kütüphanesi ile geliştirilmiştir; üçüncü taraf kapalı kaynak bağımlılığı içermez.

Sorumlulukları (Tek Sorumluluk / Single Responsibility):
1. Proje kökündeki yerel SHA-1 `.git` deposunu, `origin` uzak adresini, dal adını,
   `LICENSE` (GNU GPL v3.0) ve `README.md` bütünlüğünü sızıntısız biçimde algılar.
2. İzole çalışma deposunu SHA-1 nesne biçimiyle (`--object-format=sha1`) başlatır ve
   uzak depodaki mevcut başlangıç geçmişini (`LICENSE`, `README.md` vb.) bozmadan
   `origin/<branch>` ile güvenli biçimde uzlaştırır (asla `--force` kullanmaz).
3. SSH Deploy Key (`0600`), yerel SSH ajanı veya HTTPS erişim belirteci (`GITHUB_SYNC_TOKEN`
   / `GITHUB_TOKEN` / `GH_TOKEN`) için gizli bilgiyi uzak URL'ye, `.git/config` dosyasına,
   komut satırı argümanlarına veya günlüklere sızdırmayan alt süreç ortamı kurar.
4. Git çıktılarını gizli verilerden arındırır (`sanitize_git_output`) ve yetki, ağ veya
   uzak çakışma hatalarını vatandaş/yönetici dostu sade Türkçe durum kodlarına ayırır.
"""

import argparse
import json
import os
import re
import shlex
import subprocess
import sys
from urllib.parse import urlparse

from sync_security import is_placeholder_value


DEFAULT_GITHUB_OWNER = 'anonym-human'
DEFAULT_GITHUB_REPO = 'karapurcekmahallesi.org.tr'
DEFAULT_PUBLIC_REPO_URL = f'https://github.com/{DEFAULT_GITHUB_OWNER}/{DEFAULT_GITHUB_REPO}'
DEFAULT_REMOTE_URL = f'{DEFAULT_PUBLIC_REPO_URL}.git'

TOKEN_ENV_KEYS = ('GITHUB_SYNC_TOKEN', 'GITHUB_TOKEN', 'GH_TOKEN')
REDACT_TOKEN_RE = re.compile(
    r'(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{10,}|github_pat_[A-Za-z0-9_]{10,}'
)
REDACT_CRED_URL_RE = re.compile(r'(https?://)([^/\s:@]+):([^/\s@]+)@')
SSH_GITHUB_RE = re.compile(r'^git@([^:]+):(.+?)(?:\.git)?$')


def _strip_ctrl(value):
    return re.sub(r'[\r\n\x00-\x1f\x7f]+', '', str(value or '')).strip()


def derive_public_repo_url(remote_url):
    """Git uzak depo adresinden kimlik bilgisiz herkese açık HTTPS depo URL'sini türetir."""
    cleaned = _strip_ctrl(remote_url)
    if not cleaned:
        return ''
    m = SSH_GITHUB_RE.match(cleaned)
    if m:
        host = m.group(1).strip().lower()
        path = m.group(2).strip().lstrip('/')
        if host and path:
            return f'https://{host}/{path}'
        return ''
    if '://' in cleaned:
        try:
            parsed = urlparse(cleaned)
        except ValueError:
            return ''
        scheme = (parsed.scheme or '').lower()
        if scheme not in ('https', 'ssh'):
            return ''
        host = (parsed.hostname or '').strip().lower()
        path = (parsed.path or '').strip().lstrip('/')
        if path.endswith('.git'):
            path = path[:-4]
        if host and path:
            return f'https://{host}/{path}'
    return ''


def _detect_license_spdx(root_dir):
    """Proje kökündeki `LICENSE` dosyasının varlığını ve GNU GPL v3.0 uyumunu denetler."""
    lic_path = os.path.join(root_dir, 'LICENSE')
    if not os.path.isfile(lic_path) or os.path.islink(lic_path):
        return False, ''
    try:
        with open(lic_path, 'r', encoding='utf-8', errors='replace') as f:
            head = f.read(2048)
    except OSError:
        return True, ''
    if 'GNU GENERAL PUBLIC LICENSE' in head.upper() and 'VERSION 3' in head.upper():
        return True, 'GPL-3.0'
    return True, 'CUSTOM'


def discover_local_git_repo(root_dir):
    """Proje kökündeki yerel `.git` deposunun SHA-1, `origin` ve GPL-3.0 durumunu algılar."""
    git_dir = os.path.join(root_dir, '.git')
    has_license, license_spdx = _detect_license_spdx(root_dir)
    has_readme = os.path.isfile(os.path.join(root_dir, 'README.md')) and not os.path.islink(
        os.path.join(root_dir, 'README.md')
    )
    info = {
        'hasGitDir': os.path.isdir(git_dir),
        'remoteName': '',
        'remoteUrl': '',
        'publicRepoUrl': '',
        'branch': '',
        'objectFormat': '',
        'hooksPath': '',
        'authorName': '',
        'authorEmail': '',
        'hasLicense': has_license,
        'licenseSpdx': license_spdx,
        'hasReadme': has_readme,
    }
    if not info['hasGitDir']:
        return info

    base_env = {
        'PATH': os.environ.get('PATH', '/usr/local/bin:/usr/bin:/bin'),
        'LANG': 'C.UTF-8',
        'LC_ALL': 'C.UTF-8',
    }

    def _query(args):
        try:
            proc = subprocess.run(
                ['git', '-C', root_dir] + args,
                env=base_env,
                capture_output=True,
                text=True,
                timeout=5,
                check=False,
            )
            return proc.stdout.strip() if proc.returncode == 0 else ''
        except (OSError, subprocess.SubprocessError):
            return ''

    origin_url = _query(['remote', 'get-url', 'origin'])
    if origin_url:
        # Gömülü kimlik bilgisi taşıyan URL'yi asla otomatik devralma
        if not REDACT_CRED_URL_RE.search(origin_url):
            info['remoteName'] = 'origin'
            info['remoteUrl'] = _strip_ctrl(origin_url)
            info['publicRepoUrl'] = derive_public_repo_url(origin_url)

    branch_name = _query(['symbolic-ref', '--short', 'HEAD']) or _query(['rev-parse', '--abbrev-ref', 'HEAD'])
    if branch_name and branch_name != 'HEAD':
        info['branch'] = _strip_ctrl(branch_name)

    obj_fmt = _query(['rev-parse', '--show-object-format'])
    if obj_fmt:
        info['objectFormat'] = _strip_ctrl(obj_fmt).lower()

    hooks_path = _query(['config', '--local', '--get', 'core.hooksPath'])
    if hooks_path:
        info['hooksPath'] = _strip_ctrl(hooks_path)

    author_name = _query(['config', '--local', '--get', 'user.name'])
    if author_name:
        info['authorName'] = _strip_ctrl(author_name)

    author_email = _query(['config', '--local', '--get', 'user.email'])
    if author_email:
        info['authorEmail'] = _strip_ctrl(author_email)

    return info


def resolve_git_auth_token(file_env=None):
    """HTTPS kimlik doğrulaması için yalnızca bellek içi kullanılacak GitHub belirtecini okur."""
    fenv = file_env if isinstance(file_env, dict) else {}
    for key in TOKEN_ENV_KEYS:
        env_val = _strip_ctrl(os.environ.get(key, ''))
        if env_val and not is_placeholder_value(env_val):
            return env_val
    for key in TOKEN_ENV_KEYS:
        file_val = _strip_ctrl(fenv.get(key, ''))
        if file_val and not is_placeholder_value(file_val):
            return file_val
    return ''


def build_safe_git_auth_env(base_env, cfg, auth_token=''):
    """Git alt süreçleri için gizli bilgi sızdırmayan, etkileşimsiz kimlik doğrulama ortamı kurar.

    Öncelik sırası:
    1. Açıkça tanımlı 0600 izinli SSH Deploy Key (`GITHUB_SYNC_SSH_KEY_PATH`)
    2. SSH uzak deposunda mevcut kullanıcı SSH anahtarı / `ssh-agent` (`BatchMode=yes`)
    3. HTTPS uzak deposunda bellek içi ortam belirteci (`GIT_CONFIG_COUNT` ile `credential.helper`,
       URL'ye, `.git/config`'e veya komut satırı argümanlarına yazılmadan)
    4. HTTPS uzak deposunda mevcut sistem git kimlik yardımcısı (`GIT_TERMINAL_PROMPT=0`)
    """
    env = dict(base_env)
    remote_kind = cfg.get('remote_kind', '')
    # [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
    # [HATA NEDENİ] `~/` ön ekli SSH anahtar ve `known_hosts` yolları `shlex.quote` ile tırnaklandığında kabuk `~` genişletmesi yapmadığı için SSH bağlantısı başarısız oluyordu.
    # [ÇÖZÜM VE ÖNLEM] `os.path.expanduser` ile yollar `shlex.quote` öncesinde genişletildi.
    ssh_key_path = os.path.expanduser(cfg.get('ssh_key_path', '')) if cfg.get('ssh_key_path') else ''

    if ssh_key_path and remote_kind == 'ssh':
        parts = [
            'ssh',
            '-i', shlex.quote(ssh_key_path),
            '-o', 'IdentitiesOnly=yes',
            '-o', 'BatchMode=yes',
        ]
        known_hosts = os.path.expanduser(cfg.get('ssh_known_hosts', '')) if cfg.get('ssh_known_hosts') else ''
        if known_hosts and os.path.isfile(known_hosts) and not os.path.islink(known_hosts):
            parts.extend([
                '-o', 'StrictHostKeyChecking=yes',
                '-o', 'UserKnownHostsFile=' + shlex.quote(known_hosts),
            ])
        else:
            parts.extend(['-o', 'StrictHostKeyChecking=accept-new'])
        env['GIT_SSH_COMMAND'] = ' '.join(parts)
        return env

    if remote_kind == 'ssh':
        for inherit_key in ('HOME', 'USER', 'SSH_AUTH_SOCK'):
            val = os.environ.get(inherit_key)
            if val:
                env[inherit_key] = val
        env['GIT_SSH_COMMAND'] = 'ssh -o BatchMode=yes -o StrictHostKeyChecking=accept-new'
        return env

    if remote_kind == 'https':
        if auth_token:
            env['GITHUB_SYNC_AUTH_TOKEN'] = auth_token
            env['GIT_CONFIG_COUNT'] = '2'
            env['GIT_CONFIG_KEY_0'] = 'credential.helper'
            env['GIT_CONFIG_VALUE_0'] = ''
            env['GIT_CONFIG_KEY_1'] = 'credential.helper'
            env['GIT_CONFIG_VALUE_1'] = (
                '!f() { test "$1" = get && printf "username=x-access-token\\npassword=%s\\n" '
                '"$GITHUB_SYNC_AUTH_TOKEN"; }; f'
            )
            return env
        for inherit_key in ('HOME', 'USER', 'XDG_CONFIG_HOME'):
            val = os.environ.get(inherit_key)
            if val:
                env[inherit_key] = val
        return env

    return env


def sanitize_git_output(raw_text, secret_values=()):
    """Git hata/durum metninden kontrol karakterlerini ve olası gizli belirteçleri `***` ile maskeler."""
    text = _strip_ctrl(raw_text)
    if not text:
        return ''
    for secret in sorted((str(s or '').strip() for s in (secret_values or ())), key=len, reverse=True):
        if len(secret) >= 4:
            text = text.replace(secret, '***')
    text = REDACT_TOKEN_RE.sub('***', text)
    text = REDACT_CRED_URL_RE.sub(r'\1***@', text)
    return text[:240]


def classify_git_error(raw_text, secret_values=()):
    """Git ağ/yetki/çakışma hatalarını jargonsuz Türkçe mesaj ve durum koduna dönüştürür.

    Dönüş: (status, error_code, message)
    """
    safe = sanitize_git_output(raw_text, secret_values=secret_values)
    low = safe.lower()

    auth_markers = (
        'could not read username',
        'terminal prompts disabled',
        'authentication failed',
        'invalid username or token',
        'invalid username or password',
        'permission denied (publickey)',
        'permission denied',
        'returned error: 403',
        'returned error: 401',
        'write access to repository not granted',
        'http basic: access denied',
        'password authentication is not available',
    )
    if any(marker in low for marker in auth_markers):
        return (
            'auth_required',
            'auth_required',
            'GitHub kimlik doğrulaması eksik veya geçersiz (otomasyon-ayarlari.yerel.json içinde sensitive.githubSync.token veya sshKeyPath tanımlayın). Sunucu güncellemesi etkilenmedi.',
        )

    conflict_markers = (
        'non-fast-forward',
        'fetch first',
        '[rejected]',
        'updates were rejected',
        'failed to push some refs',
    )
    if any(marker in low for marker in conflict_markers):
        return (
            'conflict',
            'remote_conflict',
            'Uzak GitHub deposunda yerel geçmişle çakışan değişiklikler bulundu. Veri kaybını önlemek için zorla gönderim yapılmadı; uzak depo geçmişi incelenmelidir.',
        )

    network_markers = (
        'could not resolve host',
        'failed to connect',
        'connection timed out',
        'operation timed out',
        'network is unreachable',
        'temporary failure in name resolution',
        'couldn\'t connect to server',
        'connection refused',
        'could not read from remote repository',
    )
    if any(marker in low for marker in network_markers):
        if 'publickey' in low or 'permission denied' in low:
            return (
                'auth_required',
                'auth_required',
                'GitHub SSH kimlik doğrulaması başarısız oldu. Sunucu güncellemesi etkilenmedi; SSH Deploy Key ayarını kontrol edin.',
            )
        return (
            'error',
            'network_error',
            'GitHub sunucusuna ağ bağlantısı kurulamadı. Sunucu güncellemesi etkilenmedi; bağlantı düzeldiğinde yeniden eşitlenebilir.',
        )

    detail = safe or 'bilinmeyen hata'
    return (
        'error',
        'git_error',
        f'GitHub senkronizasyonu tamamlanamadı ({detail}). Sunucu güncellemesi etkilenmedi.',
    )


def init_sha1_repo(work_dir, branch, env, run_git_fn):
    """Çalışma deposunu açıkça SHA-1 nesne biçimiyle (`--object-format=sha1`) başlatır."""
    proc = run_git_fn(work_dir, ['init', '--object-format=sha1', '-b', branch], env, check=False)
    if proc.returncode != 0:
        # Daha eski Git sürümleri için güvenli yedek başlatma (varsayılan SHA-1)
        run_git_fn(work_dir, ['init', '-b', branch], env, check=True)
    fmt_proc = run_git_fn(work_dir, ['rev-parse', '--show-object-format'], env, check=False)
    fmt = fmt_proc.stdout.strip().lower() if fmt_proc.returncode == 0 else 'sha1'
    if fmt and fmt != 'sha1':
        raise RuntimeError(f'Desteklenmeyen Git nesne hash algoritması ({fmt}); SHA-1 zorunludur.')
    return 'sha1'


def reconcile_worktree_with_remote(
    work_dir,
    branch,
    env,
    run_git_fn,
    secret_values=(),
    is_root_repo=False,
    remote_target='origin',
):
    """Uzak depodaki başlangıç (`LICENSE`, `README.md`) ve mevcut geçmişi koruyarak eşitler.

    [TESPİT EDİLEN SÜRÜM: V9.9.1] -> [DÜZELTİLEN SÜRÜM: V9.10.0]
    [HATA NEDENİ] `project` modunda izole `.github-sync-work/.git` deposu kök `.git` ile aynı uzak depoyu paylaştığından geçmiş ayrışmasına yol açıyordu; kök `.git` üzerinde `checkout -B` ise yerel çalışma ağacını tehlikeye atardı.
    [ÇÖZÜM VE ÖNLEM] `is_root_repo=True` modunda mevcut dal doğrulaması, tahribatsız `merge --ff-only` ve yerel ileri commit sayımı (`aheadCount`) eklendi; `--force` kesinlikle yasak kaldı.

    - Uzak dal henüz yoksa (boş depo) ilk commit akışına izin verir.
    - `is_root_repo=True` iken yerel çalışma ağacı korunur: aktif dal `branch` değilse fail-closed durur,
      gerideyse yalnızca tahribatsız `merge --ff-only` dener, ilerideyse `aheadCount` ile devam eder.
    - `is_root_repo=False` (izole `static-site` / yedek çalışma deposu) iken `checkout -B` ile uzlaştırır.
    - İki geçmiş ayrışmışsa asla `--force` yapmadan `conflict` döndürür.
    """
    target_remote = _strip_ctrl(remote_target) or 'origin'
    if is_root_repo:
        cur_branch_proc = run_git_fn(work_dir, ['symbolic-ref', '--short', 'HEAD'], env, check=False)
        cur_branch = cur_branch_proc.stdout.strip() if cur_branch_proc.returncode == 0 else ''
        if not cur_branch:
            return {
                'ok': False,
                'status': 'conflict',
                'errorCode': 'detached_head',
                'message': (
                    f"Yerel Git deposu ayrık HEAD (detached HEAD) durumunda. Otomatik yayın için '{branch}' dalına geçin."
                ),
            }
        if cur_branch != branch:
            return {
                'ok': False,
                'status': 'conflict',
                'errorCode': 'wrong_branch',
                'message': (
                    f"Aktif yerel dal '{cur_branch}', ancak otomatik yayın dalı '{branch}' olarak ayarlı. "
                    f"Çalışma dalını '{branch}' dalına birleştirip geçtikten sonra yeniden yayınlayın."
                ),
            }

    def _empty_remote_result():
        ahead_local = 0
        if is_root_repo:
            cnt_p = run_git_fn(work_dir, ['rev-list', '--count', 'HEAD'], env, check=False)
            if cnt_p.returncode == 0 and cnt_p.stdout.strip().isdigit():
                ahead_local = int(cnt_p.stdout.strip())
        return {
            'ok': True,
            'remoteExists': False,
            'reconciled': False,
            'action': 'empty_remote',
            'aheadCount': ahead_local,
        }

    remote_ref = (
        f'refs/remotes/origin/{branch}'
        if target_remote == 'origin'
        else f'refs/kpm-sync-remote/{branch}'
    )
    fetch_proc = run_git_fn(
        work_dir,
        ['fetch', '--no-tags', target_remote, f'refs/heads/{branch}:{remote_ref}'],
        env,
        check=False,
    )
    if fetch_proc.returncode != 0:
        raw_err = (fetch_proc.stderr or fetch_proc.stdout or '').strip()
        low_err = raw_err.lower()
        if "couldn't find remote ref" in low_err or ('does not appear to be a git repository' in low_err and 'empty' in low_err):
            return _empty_remote_result()
        if 'remote ref' in low_err and 'not found' in low_err:
            return _empty_remote_result()
        status, err_code, friendly = classify_git_error(raw_err, secret_values=secret_values)
        return {
            'ok': False,
            'status': status,
            'errorCode': err_code,
            'message': friendly,
        }

    remote_rev_proc = run_git_fn(work_dir, ['rev-parse', '--verify', remote_ref], env, check=False)
    if remote_rev_proc.returncode != 0:
        return _empty_remote_result()
    remote_hash = remote_rev_proc.stdout.strip()

    local_rev_proc = run_git_fn(work_dir, ['rev-parse', '--verify', 'HEAD'], env, check=False)
    if local_rev_proc.returncode != 0:
        if is_root_repo:
            return {
                'ok': False,
                'status': 'conflict',
                'errorCode': 'empty_local_head',
                'message': 'Yerel kök Git deposunda henüz başlangıç commit bulunmuyor.',
            }
        run_git_fn(work_dir, ['checkout', '-B', branch, remote_ref], env, check=True)
        return {
            'ok': True,
            'remoteExists': True,
            'reconciled': True,
            'action': 'checked_out_remote',
            'remoteHash': remote_hash,
            'aheadCount': 0,
        }

    local_hash = local_rev_proc.stdout.strip()
    if local_hash == remote_hash:
        return {
            'ok': True,
            'remoteExists': True,
            'reconciled': False,
            'action': 'up_to_date',
            'remoteHash': remote_hash,
            'aheadCount': 0,
        }

    # Yerel HEAD uzak dalın atasıysa güvenle fast-forward yap
    is_behind = run_git_fn(
        work_dir, ['merge-base', '--is-ancestor', local_hash, remote_hash], env, check=False
    ).returncode == 0
    if is_behind:
        if is_root_repo:
            ff_proc = run_git_fn(work_dir, ['merge', '--ff-only', remote_ref], env, check=False)
            if ff_proc.returncode != 0:
                return {
                    'ok': False,
                    'status': 'conflict',
                    'errorCode': 'remote_conflict',
                    'message': (
                        'Uzak GitHub deposunda yeni commit\'ler var ve yerel düzenlemelerle çakıştığı için '
                        'otomatik fast-forward yapılamadı. Yerel dosyalarınız korundu.'
                    ),
                }
        else:
            run_git_fn(work_dir, ['checkout', '-B', branch, remote_ref], env, check=True)
        return {
            'ok': True,
            'remoteExists': True,
            'reconciled': True,
            'action': 'fast_forwarded',
            'remoteHash': remote_hash,
            'aheadCount': 0,
        }

    # Uzak dal yerel HEAD'in atasıysa yerel ileridedir, güvenle devam et
    is_ahead = run_git_fn(
        work_dir, ['merge-base', '--is-ancestor', remote_hash, local_hash], env, check=False
    ).returncode == 0
    if is_ahead:
        cnt_proc = run_git_fn(work_dir, ['rev-list', '--count', f'{remote_ref}..HEAD'], env, check=False)
        ahead_count = int(cnt_proc.stdout.strip()) if (cnt_proc.returncode == 0 and cnt_proc.stdout.strip().isdigit()) else 1
        return {
            'ok': True,
            'remoteExists': True,
            'reconciled': False,
            'action': 'local_ahead',
            'remoteHash': remote_hash,
            'aheadCount': ahead_count,
        }

    return {
        'ok': False,
        'status': 'conflict',
        'errorCode': 'remote_conflict',
        'message': (
            'Uzak GitHub deposu ile yerel senkronizasyon geçmişi ayrışmış (çakışma). '
            'Veri kaybını önlemek için otomatik zorla gönderim yapılmadı.'
        ),
    }


def install_local_repo_hooks(root_dir, sync_script_path=None, sync_mode='project'):
    """Depoda takip edilen taşınabilir `.githooks/` kancalarını `core.hooksPath` ile etkinleştirir.

    [TESPİT EDİLEN SÜRÜM: V9.9.1] -> [DÜZELTİLEN SÜRÜM: V9.10.0]
    [HATA NEDENİ] Eski kurulum `.git/hooks/` altına sabit makine yolu içeren takip edilmeyen kancalar yazdığı için farklı makine veya çatallamalarda kırılıyordu.
    [ÇÖZÜM VE ÖNLEM] Taşınabilir `.githooks/{pre-commit,pre-push}` dosyalarına `0755` izni verilir, `git config --local core.hooksPath .githooks` ayarlanır ve `.git/hooks/` altındaki yetim eski kancalar temizlenir.
    """
    git_dir = os.path.join(root_dir, '.git')
    if not os.path.isdir(git_dir):
        return False

    portable_dir = os.path.join(root_dir, '.githooks')
    os.makedirs(portable_dir, exist_ok=True)
    hook_specs = (
        ('pre-commit', '--scan-staged'),
        ('pre-push', '--scan-push'),
    )
    for hook_name, flag in hook_specs:
        hook_path = os.path.join(portable_dir, hook_name)
        if not os.path.isfile(hook_path) or os.path.islink(hook_path):
            content = (
                '#!/usr/bin/env bash\n'
                'set -euo pipefail\n'
                'ROOT="$(git rev-parse --show-toplevel)"\n'
                f'exec python3 "$ROOT/github_sync.py" {flag} --mode {shlex.quote(sync_mode)} --work-dir "$ROOT"\n'
            )
            with open(hook_path, 'w', encoding='utf-8') as f:
                f.write(content)
        os.chmod(hook_path, 0o755)

    # Eski sabit yollu yetim .git/hooks/{pre-commit,pre-push} kancalarını temizle (.sample korunur)
    legacy_hooks_dir = os.path.join(git_dir, 'hooks')
    if os.path.isdir(legacy_hooks_dir):
        for hook_name, _ in hook_specs:
            legacy_path = os.path.join(legacy_hooks_dir, hook_name)
            if os.path.isfile(legacy_path) and not os.path.islink(legacy_path):
                try:
                    with open(legacy_path, 'r', encoding='utf-8', errors='replace') as f:
                        body = f.read(4096)
                    if 'github_sync.py' in body:
                        os.unlink(legacy_path)
                except OSError:
                    pass

    base_env = {
        'PATH': os.environ.get('PATH', '/usr/local/bin:/usr/bin:/bin'),
        'LANG': 'C.UTF-8',
        'LC_ALL': 'C.UTF-8',
    }
    proc = subprocess.run(
        ['git', '-C', root_dir, 'config', '--local', 'core.hooksPath', '.githooks'],
        env=base_env,
        capture_output=True,
        text=True,
        check=False,
    )
    return proc.returncode == 0


def main(argv=None):
    parser = argparse.ArgumentParser(
        description='Karapürçek Mahallesi — Yerel SHA-1 Git & GitHub Depo Köprüsü Denetim Aracı.'
    )
    parser.add_argument('--root-dir', default=os.path.dirname(os.path.abspath(__file__)), help='Proje kök dizini.')
    parser.add_argument(
        '--install-hooks',
        action='store_true',
        help='Taşınabilir .githooks/ güvenlik kancalarını (core.hooksPath + 0755) etkinleştirir.',
    )
    parser.add_argument('--json', action='store_true', help='Çıktıyı JSON biçiminde yazdırır.')
    args = parser.parse_args(argv)

    root_dir = os.path.abspath(args.root_dir)
    if args.install_hooks:
        sync_script = os.path.join(root_dir, 'github_sync.py')
        installed = install_local_repo_hooks(root_dir, sync_script, sync_mode='project')
        payload = {
            'ok': installed,
            'hooksInstalled': installed,
            'hooksPath': '.githooks' if installed else '',
        }
        if args.json:
            print(json.dumps(payload, ensure_ascii=False, indent=2))
        else:
            print(
                'Taşınabilir güvenlik kancaları etkinleştirildi (core.hooksPath=.githooks, 0755).'
                if installed
                else 'Yerel .git dizini bulunamadı veya core.hooksPath ayarlanamadı.'
            )
        return 0 if installed else 1

    info = discover_local_git_repo(root_dir)
    if args.json:
        print(json.dumps(info, ensure_ascii=False, indent=2))
    else:
        print(
            f"Yerel Git: {'Evet' if info['hasGitDir'] else 'Hayır'} | "
            f"Hash: {info['objectFormat'] or '-'} | "
            f"Dal: {info['branch'] or '-'} | "
            f"Kanca Yolu: {info['hooksPath'] or '-'} | "
            f"Uzak: {info['remoteUrl'] or '-'} | "
            f"Lisans: {info['licenseSpdx'] or '-'}"
        )
    return 0


if __name__ == '__main__':
    sys.exit(main())
