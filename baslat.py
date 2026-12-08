#!/usr/bin/env python3
"""Statik Site Editörü — Sıfır İzinli Yerel Sunucu (V7.0.0, 512 MB RAM & Çoklu Alan Adı).

Bu betik yalnızca Python standart kütüphanesini kullanır (ek paket gerekmez).
Proje dizininden editör arayüzünü (`Editör.html`, `css/*.css`, `js/**/*.js`,
`assets/*.png|*.ico|*.webp`), `/api/saves` uç noktası üzerinden `kayıtlar/` klasörüne
atomik okuma/yazma/silme desteğini, `/api/export-son-hal` uç noktası üzerinden `son-hal/`
klasörüne Zero-JS temiz aktarımını, `/api/cloudflare/status` ve `/api/cloudflare/purge`
üzerinden Cloudflare otomatik `Purge Everything` desteğini, `/api/github-sync/status` ve
`/api/github-sync/run` üzerinden sızıntısız GitHub otomatik senkronizasyonunu ve
`/son-hal/` önizleme sunumunu sağlar.

Kullanım:
    python3 baslat.py
    python3 baslat.py --port 8766 --no-browser
    python3 baslat.py --site-domain ornek-mahalle.org.tr --saves-dir /tmp/saves --son-hal-dir /tmp/site
"""

import argparse
import base64
import binascii
from datetime import datetime, timezone
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
import re
import shutil
import sys
import threading
import time
from urllib.parse import unquote, urlparse
import webbrowser

from automation_config import (
    LOCAL_CONFIG_FILENAME,
    PUBLIC_CONFIG_FILENAME,
    collect_runtime_secret_values,
    ensure_local_config_file,
    get_automation_config_status,
    inject_local_sensitive_values,
    load_effective_automation_config,
    redact_secrets,
    sync_public_config_from_local,
)
from cloudflare_purge import (
    get_cloudflare_status,
    load_cloudflare_config,
    purge_everything as cf_purge_everything,
)
from github_sync import (
    detect_project_version,
    get_github_sync_status,
    load_github_sync_config,
    sync_to_github,
)
from publish_pipeline import (
    get_publish_pipeline_status,
    run_full_publish_pipeline,
)
from sync_security import (
    MAX_SON_HAL_FILES,
    SON_HAL_ALLOWED_EXTS,
    SON_HAL_BINARY_EXTS,
    SON_HAL_FILE_SEG_RE,
    audit_zero_js_content,
    resolve_safe_son_hal_relpath,
    scan_text_for_secrets,
    validate_son_hal_bundle,
)


ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
SAVES_DIR = os.path.join(ROOT_DIR, 'kayıtlar')
SON_HAL_DIR = os.path.join(ROOT_DIR, 'son-hal')
DEFAULT_PORT = 8766
MAX_PORT_ATTEMPTS = 21


def _resolve_max_request_bytes():
    """512 MB RAM hedefli ortamlarda POST gövde sınırını EDITOR_MAX_REQUEST_MB veya otomasyon-ayarlari.json ile belirler (1..50 MB)."""
    raw = (os.environ.get('EDITOR_MAX_REQUEST_MB', '') or '').strip()
    if not raw:
        try:
            eff = load_effective_automation_config(root_dir=ROOT_DIR)
            raw = str(((eff.get('public') or {}).get('site') or {}).get('editorMaxRequestMb') or 10)
        except Exception:
            raw = '10'
    try:
        mb = int(raw) if raw else 10
    except ValueError:
        mb = 10
    mb = max(1, min(50, mb))
    return mb * 1024 * 1024


def _resolve_default_site_domain():
    env_dom = os.environ.get('SITE_DOMAIN', '').strip()
    if env_dom:
        return env_dom
    try:
        eff = load_effective_automation_config(root_dir=ROOT_DIR)
        dom = str(((eff.get('public') or {}).get('site') or {}).get('domain') or '').strip()
        if dom:
            return dom
    except Exception:
        pass
    return 'karapurcekmahallesi.org.tr'


MAX_REQUEST_BYTES = _resolve_max_request_bytes()
STREAM_CHUNK_BYTES = 65536
MAX_CONCURRENT_REQUESTS = 4
_REQUEST_SEMAPHORE = threading.BoundedSemaphore(MAX_CONCURRENT_REQUESTS)
DEFAULT_SITE_DOMAIN = _resolve_default_site_domain()
SAVE_NAME_RE = re.compile(r'^[A-Za-z0-9._-]+\.json$')
SON_HAL_MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.png': 'image/png',
    '.ico': 'image/x-icon',
    '.webp': 'image/webp',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
}
_SON_HAL_WRITE_LOCK = threading.Lock()
_LAST_CLOUDFLARE_PURGE = None
_LAST_PURGE_LOCK = threading.Lock()
_LAST_GITHUB_SYNC = None
_LAST_GITHUB_SYNC_LOCK = threading.Lock()


def _get_last_cloudflare_purge():
    with _LAST_PURGE_LOCK:
        return dict(_LAST_CLOUDFLARE_PURGE) if isinstance(_LAST_CLOUDFLARE_PURGE, dict) else None


def _set_last_cloudflare_purge(result):
    global _LAST_CLOUDFLARE_PURGE
    if isinstance(result, dict) and result.get('status') in ('purged', 'error'):
        with _LAST_PURGE_LOCK:
            _LAST_CLOUDFLARE_PURGE = dict(result)


def _get_last_github_sync():
    with _LAST_GITHUB_SYNC_LOCK:
        return dict(_LAST_GITHUB_SYNC) if isinstance(_LAST_GITHUB_SYNC, dict) else None


def _set_last_github_sync(result):
    global _LAST_GITHUB_SYNC
    if isinstance(result, dict) and result.get('status') in (
        'synced', 'noop', 'error', 'auth_required', 'conflict', 'secret_blocked', 'lock_timeout'
    ):
        with _LAST_GITHUB_SYNC_LOCK:
            _LAST_GITHUB_SYNC = dict(result)


def ensure_saves_dir():
    """`kayıtlar/` dizininin var olduğundan emin olur ve gerçek yolunu döndürür."""
    os.makedirs(SAVES_DIR, exist_ok=True)
    return os.path.realpath(SAVES_DIR)


def ensure_son_hal_dir():
    """`son-hal/` dizininin sembolik bağlantı olmadan var olmasını sağlar."""
    if os.path.islink(SON_HAL_DIR):
        raise OSError('son-hal dizini sembolik bağlantı olamaz.')
    os.makedirs(SON_HAL_DIR, exist_ok=True)
    return os.path.realpath(SON_HAL_DIR)


# [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
# [HATA NEDENİ] `baslat.py` içinde mükerrer ve eksik `_ZeroJsHtmlAudit` kopyası bulunuyor, ayrıca eşzamanlı `/api/export-son-hal` çağrıları birbirinin `.tmp` dosyalarını silebiliyordu.
# [ÇÖZÜM VE ÖNLEM] Tek doğruluk kaynağı `sync_security.audit_zero_js_content` / `validate_son_hal_bundle` kullanıldı ve `write_son_hal_bundle` `_SON_HAL_WRITE_LOCK` kilidine alındı.
audit_html_zero_js = audit_zero_js_content


def write_son_hal_bundle(files_list):
    """Üretilen Zero-JS statik site dosyalarını doğrular, atomik biçimde `son-hal/` içine yazar
    ve önceki aktarımdan kalan eski/yetim dosyaları temizler."""
    runtime_secrets = collect_runtime_secret_values(root_dir=ROOT_DIR)
    validated = validate_son_hal_bundle(
        files_list,
        runtime_secrets=runtime_secrets,
        max_files=MAX_SON_HAL_FILES,
    )
    seen_paths = {rel for rel, _ in validated}

    with _SON_HAL_WRITE_LOCK:
        son_hal_real = ensure_son_hal_dir()
        for rel, raw_bytes in validated:
            parts = rel.split('/')
            cur_dir = son_hal_real
            for seg in parts[:-1]:
                cur_dir = os.path.join(cur_dir, seg)
                if os.path.islink(cur_dir):
                    raise OSError('Hedef alt dizin sembolik bağlantı olamaz.')
                os.makedirs(cur_dir, exist_ok=True)
            target = os.path.join(son_hal_real, *parts)
            if os.path.islink(target):
                raise OSError('Hedef dosya sembolik bağlantı olamaz.')
            target_real = os.path.realpath(target)
            if not target_real.startswith(son_hal_real + os.sep):
                raise OSError('Hedef yol son-hal dışına çıkamaz.')
            tmp_path = f'{target_real}.{threading.get_ident()}.tmp'
            if os.path.islink(tmp_path):
                raise OSError('Geçici dosya yolu güvenliği ihlali.')
            try:
                with open(tmp_path, 'wb') as f:
                    f.write(raw_bytes)
                os.replace(tmp_path, target_real)
            except OSError:
                if os.path.exists(tmp_path):
                    try:
                        os.remove(tmp_path)
                    except OSError:
                        pass
                raise

        keep_rel = set(seen_paths)
        for dirpath, dirnames, filenames in os.walk(son_hal_real, topdown=False):
            for fname in filenames:
                full_p = os.path.join(dirpath, fname)
                rel_p = os.path.relpath(full_p, son_hal_real).replace(os.sep, '/')
                if os.path.islink(full_p) or rel_p not in keep_rel:
                    os.remove(full_p)
            for dname in dirnames:
                full_d = os.path.join(dirpath, dname)
                if os.path.islink(full_d):
                    os.unlink(full_d)
                else:
                    try:
                        os.rmdir(full_d)
                    except OSError:
                        pass

    return sorted(keep_rel)


def resolve_safe_son_hal_static_path(raw_url_path):
    """`/son-hal/<dosya>` yolunu salt-okunur yerel statik önizleme için güvenli çözümler."""
    if not isinstance(raw_url_path, str):
        return None, None
    decoded = unquote(raw_url_path)
    if '\x00' in decoded or '\\' in decoded or '%' in decoded:
        return None, None
    if not decoded.startswith('/son-hal/'):
        return None, None
    rel_raw = decoded[len('/son-hal/'):]
    rel = resolve_safe_son_hal_relpath(rel_raw)
    if not rel:
        return None, None
    try:
        son_hal_real = ensure_son_hal_dir()
    except OSError:
        return None, None
    cur = son_hal_real
    for seg in rel.split('/'):
        cur = os.path.join(cur, seg)
        if os.path.islink(cur):
            return None, None
    target_real = os.path.realpath(cur)
    if not target_real.startswith(son_hal_real + os.sep) or not os.path.isfile(target_real):
        return None, None
    _, ext = os.path.splitext(target_real)
    mime = SON_HAL_MIME_TYPES.get(ext.lower())
    if not mime:
        return None, None
    return target_real, mime


# [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
# (a) Hata ve Gerçek Hayat Etkisi: `resolve_safe_save_path` `kayıtlar/` içi sembolik bağlantıları (`symlink`) reddetmiyor ve statik HTTP sunucusu keyfi kök dizin dosyalarını (`baslat.py`, `backups/`, `contract.md`, noktalı dosyalar, dizin listeleri) dışa açıyordu.
# (b) Uygulanan Çözüm: `os.path.islink()` kontrolü ile tüm symlink'ler engellendi ve statik HTTP erişimini yalnızca `Editör.html`, `css/*.css`, `js/**/*.js` ile sınırlayan segment bazlı güvenli yol çözümleyici eklendi.
def resolve_safe_save_path(filename):
    """Yalnızca `kayıtlar/` altındaki geçerli `.json` dosya yollarını çözümler."""
    if not filename or not isinstance(filename, str):
        return None, None
    raw_name = filename.strip()
    if '/' in raw_name or '\\' in raw_name or '..' in raw_name or '\x00' in raw_name:
        return None, None
    clean_name = os.path.basename(raw_name)
    if not SAVE_NAME_RE.match(clean_name) or clean_name.startswith('.'):
        return None, None

    saves_real = ensure_saves_dir()
    candidate = os.path.join(saves_real, clean_name)
    if os.path.islink(candidate):
        return None, None
    target_real = os.path.realpath(candidate)
    if not target_real.startswith(saves_real + os.sep):
        return None, None
    return clean_name, target_real


STATIC_MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.png': 'image/png',
    '.ico': 'image/x-icon',
    '.webp': 'image/webp',
}


def resolve_safe_static_path(raw_url_path):
    """Yalnızca izin verilen editör statik dosyalarını (`Editör.html`, `css/*.css`, `js/**/*.js`, `assets/*.png|*.ico|*.webp`) çözümler."""
    if not isinstance(raw_url_path, str):
        return None, None
    decoded = unquote(raw_url_path)
    if '\x00' in decoded or '\\' in decoded or '%' in decoded:
        return None, None
    rel = decoded.lstrip('/')
    if not rel or '..' in rel:
        return None, None

    parts = rel.split('/')
    if any((not seg) or seg in ('.', '..') or seg.startswith('.') for seg in parts):
        return None, None

    is_allowed = (
        (len(parts) == 1 and parts[0] == 'Editör.html')
        or (len(parts) >= 2 and parts[0] == 'css' and parts[-1].endswith('.css'))
        or (len(parts) >= 2 and parts[0] == 'js' and parts[-1].endswith('.js'))
        or (
            len(parts) == 2
            and parts[0] == 'assets'
            and bool(SON_HAL_FILE_SEG_RE.match(parts[1]))
            and os.path.splitext(parts[1])[1].lower() in SON_HAL_BINARY_EXTS
        )
    )
    if not is_allowed:
        return None, None

    root_real = os.path.realpath(ROOT_DIR)
    cur = root_real
    for seg in parts:
        cur = os.path.join(cur, seg)
        if os.path.islink(cur):
            return None, None
    target_real = os.path.realpath(cur)
    if not target_real.startswith(root_real + os.sep) or not os.path.isfile(target_real):
        return None, None

    _, ext = os.path.splitext(target_real)
    mime = STATIC_MIME_TYPES.get(ext.lower())
    if not mime:
        return None, None
    return target_real, mime


FILENAME_TS_RE = re.compile(r'(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})-(\d{2})')


def _is_real_number(val):
    return isinstance(val, (int, float)) and not isinstance(val, bool)


def _parse_filename_timestamp_ms(filename):
    match = FILENAME_TS_RE.search(str(filename or ''))
    if not match:
        return 0
    try:
        t_tuple = time.strptime(match.group(0), '%Y-%m-%d_%H-%M-%S')
        return int(time.mktime(t_tuple) * 1000)
    except (ValueError, OverflowError):
        return 0


def parse_save_metadata(filename, filepath):
    """Bir `.json` kayıt dosyasından liste özet meta verisini çıkarır.

    [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
    (a) Hata ve Gerçek Hayat Etkisi: `kayıtlar/` içine sarmalsız ham `state` yedeği (ör. `karapurcek_mahallesi_yedek.json`) konduğunda sunucu `__editorMeta` ve üst düzey `dossiers` dizisini okuyamadığı için listede `Rev #0`, `0 Dosya` ve yanlış zaman gösteriyordu; ayrıca Python'da `bool` değeri `int` alt sınıfı olarak sayılıyordu.
    (b) Uygulanan Çözüm: Hem sarmallı `{ state }` hem sarmalsız ham `state` (`__editorMeta`, `dossiers`) biçimleri, dosya adı zaman damgası yedeği ve `bool` dışlama eklendi.
    """
    size_bytes = os.path.getsize(filepath)
    fallback_ts = _parse_filename_timestamp_ms(filename) or int(os.path.getmtime(filepath) * 1000)

    saved_at = fallback_ts
    revision = 0
    version = ''
    dossiers_count = 0
    timeline_count = 0

    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            data = json.load(f)
        if isinstance(data, dict):
            state = data.get('state') if isinstance(data.get('state'), dict) else data
            editor_meta = state.get('__editorMeta') if isinstance(state.get('__editorMeta'), dict) else {}

            if _is_real_number(data.get('savedAt')):
                saved_at = int(data['savedAt'])
            elif _is_real_number(editor_meta.get('savedAt')) and int(editor_meta['savedAt']) > 0:
                saved_at = int(editor_meta['savedAt'])

            if _is_real_number(data.get('revision')):
                revision = int(data['revision'])
            elif _is_real_number(editor_meta.get('revision')):
                revision = int(editor_meta['revision'])

            if isinstance(data.get('version'), str) and data.get('version'):
                version = data['version']
            elif isinstance(editor_meta.get('version'), str):
                version = editor_meta['version']

            if _is_real_number(data.get('dossiersCount')):
                dossiers_count = int(data['dossiersCount'])
            elif isinstance(state.get('dossiers'), list):
                dossiers_count = len(state['dossiers'])

            if _is_real_number(data.get('timelineCount')):
                timeline_count = int(data['timelineCount'])
            elif isinstance(state.get('dossiers'), list):
                timeline_count = sum(
                    len(d.get('timeline', []))
                    for d in state['dossiers']
                    if isinstance(d, dict) and isinstance(d.get('timeline'), list)
                )
    except (OSError, ValueError, TypeError, OverflowError, RecursionError):
        # Bozuk/kısmi JSON dosyaları sunucu listelemesini kırmamalıdır.
        pass

    return {
        'filename': filename,
        'savedAt': saved_at,
        'revision': revision,
        'version': version,
        'dossiersCount': dossiers_count,
        'timelineCount': timeline_count,
        'sizeBytes': size_bytes,
    }


def list_all_saves():
    """`kayıtlar/` içindeki tüm geçerli `.json` kayıtlarını en yeniden en eskiye sıralar."""
    saves_real = ensure_saves_dir()
    items = []
    for entry in os.listdir(saves_real):
        clean_name, target_real = resolve_safe_save_path(entry)
        if not clean_name or not os.path.isfile(target_real):
            continue
        items.append(parse_save_metadata(clean_name, target_real))

    items.sort(
        key=lambda item: (item['savedAt'], item['revision'], item['filename']),
        reverse=True,
    )
    return items


# [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
# (a) Hata ve Gerçek Hayat Etkisi: `EditorRequestHandler` `Host`/`Origin`/`Sec-Fetch-Site` ve `POST Content-Type` doğrulaması yapmadığı için DNS rebinding ve üçüncü taraf sitelerden `text/plain` CSRF saldırılarıyla `kayıtlar/` altına dosya yazılabiliyor; ayrıca statik sunum `baslat.py`/`backups/`/`contract.md`/dizin listelerini açığa çıkarıyor ve hata yanıtları `str(exc)` ile tam OS dosya yollarını ifşa ediyordu.
# (b) Uygulanan Çözüm: Loopback `Host` ve `/api/saves` köken/CSRF denetimi, `do_GET`/`do_HEAD` beyaz-liste statik sunumu, HTTP güvenlik başlıkları (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `CSP`), `RecursionError` koruması ve yol bilgisiz sabit hata iletileri eklendi.
# [TESPİT EDİLEN SÜRÜM: V5.0.0] -> [DÜZELTİLEN SÜRÜM: V6.0.0]
# (a) Hata ve Gerçek Hayat Etkisi: Editörün ürettiği Zero-JS statik site çıktısını tek tıkla proje kökündeki `son-hal/` klasörüne temiz biçimde aktaran ve `/son-hal/` üzerinden canlı test ettiren güvenli sunucu uç noktası bulunmuyordu.
# (b) Uygulanan Çözüm: `/api/export-son-hal` (GET/POST), Python `HTMLParser` Zero-JS denetimi, eski/yetim dosya temizliği ve `/son-hal/` salt-okunur Zero-JS CSP statik sunumu eklendi.
class EditorRequestHandler(SimpleHTTPRequestHandler):
    """Editör varlıklarını, `/api/saves`, `/api/export-son-hal` ve `/son-hal/` sunumunu yöneten sertleştirilmiş HTTP işleyicisi."""

    def __init__(self, *args, **kwargs):
        self._custom_cache_control = False
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def setup(self):
        super().setup()
        try:
            self.connection.settimeout(15)
        except OSError:
            pass

    def log_message(self, format, *args):
        """Sunucu erişim loglarından sorgu parametrelerini ve olası gizli değerleri maskeler."""
        try:
            msg = format % args
        except Exception:
            msg = str(format)
        # /api/automation-config/* çağrılarında sorgu dizisi varsa loglara yazılmaz
        msg = re.sub(r'(/api/automation-config/[^\s?]*)\?[^\s"]*', r'\1?[gizlendi]', msg)
        try:
            msg = redact_secrets(msg, collect_runtime_secret_values(root_dir=ROOT_DIR))
        except Exception:
            pass
        sys.stderr.write('%s - - [%s] %s\n' % (self.address_string(), self.log_date_time_string(), msg))

    def end_headers(self):
        # Geliştirme ve yerel düzenleme sırasında eski önbellek okunmasını önler ve güvenlik başlıklarını ekler.
        req_path = urlparse(self.path).path
        is_son_hal = (req_path == '/son-hal' or req_path.startswith('/son-hal/'))
        custom_cc = getattr(self, '_custom_cache_control', False)
        self._custom_cache_control = False
        if not custom_cc and (
            is_son_hal
            or req_path.startswith('/api/')
            or req_path.endswith('.html')
            or req_path.endswith('.js')
            or req_path.endswith('.css')
            or req_path == '/'
        ):
            self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'SAMEORIGIN')
        self.send_header('Referrer-Policy', 'no-referrer')
        if is_son_hal:
            self.send_header(
                'Content-Security-Policy',
                "default-src 'none'; script-src 'none'; style-src 'self'; "
                "img-src 'self' data:; media-src 'self' data:; frame-ancestors 'self'; base-uri 'self'; "
                "form-action 'none'; object-src 'none';"
            )
        else:
            self.send_header(
                'Content-Security-Policy',
                "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
                "img-src 'self' data:; media-src 'self' data:; connect-src 'self' http://127.0.0.1:* http://localhost:* https:; "
                "frame-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none';"
            )
        super().end_headers()

    def _is_allowed_host(self):
        raw_host = (self.headers.get('Host') or '').strip().lower()
        if not raw_host:
            return False
        port = getattr(self.server, 'server_port', None)
        allowed_hosts = {
            f'127.0.0.1:{port}',
            f'localhost:{port}',
            f'[::1]:{port}',
            '127.0.0.1',
            'localhost',
            '[::1]',
        }
        return raw_host in allowed_hosts

    def _is_allowed_api_origin(self):
        # [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
        # [HATA NEDENİ] `Origin` başlığı göndermeyen isteklerde `Referer` başlığı kontrol edilmiyordu.
        # [ÇÖZÜM VE ÖNLEM] `Origin` yokken `Referer` mevcutsa yerel sunucu şeması/konak/portu doğrulandı.
        fetch_site = (self.headers.get('Sec-Fetch-Site') or '').strip().lower()
        if fetch_site and fetch_site not in ('same-origin', 'none'):
            return False
        port = getattr(self.server, 'server_port', None)
        allowed_origins = {
            f'http://127.0.0.1:{port}',
            f'http://localhost:{port}',
            f'http://[::1]:{port}',
        }
        origin = (self.headers.get('Origin') or '').strip().lower()
        if origin:
            if origin == 'null':
                return False
            return origin in allowed_origins
        referer = (self.headers.get('Referer') or '').strip()
        if referer:
            try:
                parsed_ref = urlparse(referer)
                ref_origin = f'{parsed_ref.scheme.lower()}://{parsed_ref.netloc.lower()}'
            except ValueError:
                return False
            return ref_origin in allowed_origins
        return True

    def _send_json(self, status_code, payload, send_body=True):
        serialized = json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
        # Derinlemesine savunma: API yanıtlarında aktif gizli değerlerin hiçbiri açık metin dönemez (*** maskesi).
        try:
            serialized = redact_secrets(serialized, collect_runtime_secret_values(root_dir=ROOT_DIR))
        except Exception:
            pass
        body = serialized.encode('utf-8')
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        if send_body:
            self.wfile.write(body)

    def _send_resolved_static_file(self, target_real, mime, send_body=True, cacheable_asset=False):
        if not target_real:
            self._send_json(404, {'ok': False, 'error': 'Kaynak bulunamadı.'}, send_body=send_body)
            return
        headers_sent = False
        try:
            with open(target_real, 'rb') as f:
                st = os.fstat(f.fileno())
                if cacheable_asset:
                    etag = f'W/"{st.st_mtime_ns}-{st.st_size}"'
                    inm_raw = self.headers.get('If-None-Match') or ''
                    inm_tokens = [tok.strip() for tok in inm_raw.split(',') if tok.strip()]
                    if etag in inm_tokens or '*' in inm_tokens:
                        self._custom_cache_control = True
                        self.send_response(304)
                        self.send_header('ETag', etag)
                        self.send_header('Cache-Control', 'public, max-age=86400')
                        headers_sent = True
                        self.end_headers()
                        return
                if cacheable_asset:
                    self._custom_cache_control = True
                range_header = (self.headers.get('Range') or '').strip() if cacheable_asset else ''
                if range_header.startswith('bytes=') and st.st_size > 0:
                    range_spec = range_header[6:].split(',', 1)[0].strip()
                    m = re.match(r'^(\d*)-(\d*)$', range_spec)
                    if m and (m.group(1) or m.group(2)):
                        start = int(m.group(1)) if m.group(1) else max(0, st.st_size - int(m.group(2)))
                        end = int(m.group(2)) if (m.group(1) and m.group(2)) else (st.st_size - 1)
                        end = min(end, st.st_size - 1)
                        if 0 <= start <= end < st.st_size:
                            length = end - start + 1
                            self.send_response(206)
                            self.send_header('Content-Type', mime)
                            self.send_header('Accept-Ranges', 'bytes')
                            self.send_header('Content-Range', f'bytes {start}-{end}/{st.st_size}')
                            self.send_header('Content-Length', str(length))
                            self.send_header('ETag', etag)
                            self.send_header('Cache-Control', 'public, max-age=86400')
                            headers_sent = True
                            self.end_headers()
                            if send_body:
                                f.seek(start)
                                remaining = length
                                while remaining > 0:
                                    chunk = f.read(min(STREAM_CHUNK_BYTES, remaining))
                                    if not chunk:
                                        break
                                    self.wfile.write(chunk)
                                    remaining -= len(chunk)
                            return
                self.send_response(200)
                self.send_header('Content-Type', mime)
                if cacheable_asset:
                    self.send_header('Accept-Ranges', 'bytes')
                self.send_header('Content-Length', str(st.st_size))
                if cacheable_asset:
                    self.send_header('ETag', etag)
                    self.send_header('Cache-Control', 'public, max-age=86400')
                headers_sent = True
                self.end_headers()
                if send_body:
                    shutil.copyfileobj(f, self.wfile, STREAM_CHUNK_BYTES)
        except OSError:
            self._custom_cache_control = False
            if not headers_sent:
                self._send_json(500, {'ok': False, 'error': 'Dosya okunamadı.'}, send_body=send_body)

    def _send_static_editor_file(self, req_path, send_body=True):
        target_real, mime = resolve_safe_static_path(req_path)
        is_binary = bool(target_real) and os.path.splitext(target_real)[1].lower() in SON_HAL_BINARY_EXTS
        self._send_resolved_static_file(target_real, mime, send_body=send_body, cacheable_asset=is_binary)

    def _send_static_son_hal_file(self, req_path, send_body=True):
        target_real, mime = resolve_safe_son_hal_static_path(req_path)
        is_binary = bool(target_real) and os.path.splitext(target_real)[1].lower() in SON_HAL_BINARY_EXTS
        self._send_resolved_static_file(target_real, mime, send_body=send_body, cacheable_asset=is_binary)

    def _read_json_post_body(self):
        ctype = (self.headers.get('Content-Type') or '').split(';')[0].strip().lower()
        if ctype != 'application/json':
            self._send_json(415, {'ok': False, 'error': 'Content-Type application/json olmalıdır.'})
            return None

        try:
            content_len = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            self._send_json(400, {'ok': False, 'error': 'Geçersiz Content-Length başlığı.'})
            return None

        if content_len <= 0 or content_len > MAX_REQUEST_BYTES:
            self._send_json(400, {'ok': False, 'error': 'İstek boyutu geçersiz veya sınırı aşıyor.'})
            return None

        try:
            raw_body = self.rfile.read(content_len)
            if len(raw_body) != content_len:
                self._send_json(400, {'ok': False, 'error': 'Eksik istek gövdesi.'})
                return None
            body = json.loads(raw_body.decode('utf-8'))
        except (OSError, UnicodeDecodeError, ValueError, RecursionError):
            self._send_json(400, {'ok': False, 'error': 'JSON gövdesi çözümlenemedi.'})
            return None

        if not isinstance(body, dict):
            self._send_json(400, {'ok': False, 'error': 'JSON nesnesi bekleniyor.'})
            return None

        return body

    def _extract_save_route(self):
        """`/api/saves` veya `/api/saves/<filename>` yolunu ayrıştırır."""
        raw_path = urlparse(self.path).path
        if raw_path == '/api/saves' or raw_path == '/api/saves/':
            return True, None
        if raw_path.startswith('/api/saves/'):
            encoded_name = raw_path[len('/api/saves/'):]
            return True, unquote(encoded_name)
        return False, None

    def _handle_get_or_head(self, send_body=True):
        if not self._is_allowed_host():
            self._send_json(403, {'ok': False, 'error': 'Geçersiz Host başlığı.'}, send_body=send_body)
            return

        req_path = urlparse(self.path).path
        if req_path == '/':
            self.send_response(302)
            self.send_header('Location', '/Edit%C3%B6r.html')
            self.end_headers()
            return

        if req_path in ('/son-hal', '/son-hal/'):
            self.send_response(302)
            self.send_header('Location', '/son-hal/index.html')
            self.end_headers()
            return

        if req_path.startswith('/son-hal/'):
            self._send_static_son_hal_file(req_path, send_body=send_body)
            return

        if req_path in ('/api/cloudflare/status', '/api/cloudflare/status/'):
            if not self._is_allowed_api_origin():
                self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'}, send_body=send_body)
                return
            status_payload = get_cloudflare_status()
            status_payload['ok'] = True
            status_payload['lastPurge'] = _get_last_cloudflare_purge()
            self._send_json(200, status_payload, send_body=send_body)
            return

        if req_path in ('/api/automation-config/status', '/api/automation-config/status/'):
            if not self._is_allowed_api_origin():
                self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'}, send_body=send_body)
                return
            # Yalnızca durum özeti, dosya adları ve eksik alan listesi döner; hiçbir gizli değer dönmez.
            ac_payload = get_automation_config_status(root_dir=ROOT_DIR)
            ac_payload['apiOk'] = True
            self._send_json(200, ac_payload, send_body=send_body)
            return

        if req_path in ('/api/github-sync/status', '/api/github-sync/status/'):
            if not self._is_allowed_api_origin():
                self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'}, send_body=send_body)
                return
            gh_payload = get_github_sync_status()
            gh_payload['ok'] = True
            gh_payload['lastSync'] = _get_last_github_sync()
            self._send_json(200, gh_payload, send_body=send_body)
            return

        if req_path in ('/api/publish/status', '/api/publish/status/'):
            if not self._is_allowed_api_origin():
                self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'}, send_body=send_body)
                return
            pub_payload = get_publish_pipeline_status(root_dir=ROOT_DIR)
            pub_payload['lastPurge'] = _get_last_cloudflare_purge()
            pub_payload['lastSync'] = _get_last_github_sync()
            self._send_json(200, pub_payload, send_body=send_body)
            return

        if req_path in ('/api/export-son-hal', '/api/export-son-hal/'):
            if not self._is_allowed_api_origin():
                self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'}, send_body=send_body)
                return
            try:
                son_hal_real = ensure_son_hal_dir()
                has_index = os.path.isfile(os.path.join(son_hal_real, 'index.html'))
                self._send_json(200, {
                    'ok': True,
                    'dir': 'son-hal',
                    'indexPath': 'son-hal/index.html',
                    'previewUrl': '/son-hal/index.html',
                    'exists': has_index,
                }, send_body=send_body)
            except OSError:
                self._send_json(500, {'ok': False, 'error': 'son-hal klasörü doğrulanamadı.'}, send_body=send_body)
            return

        is_api, fname = self._extract_save_route()
        if not is_api:
            self._send_static_editor_file(req_path, send_body=send_body)
            return

        if not self._is_allowed_api_origin():
            self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'}, send_body=send_body)
            return

        if fname is None:
            try:
                saves = list_all_saves()
                self._send_json(200, {'ok': True, 'saves': saves}, send_body=send_body)
            except OSError:
                self._send_json(500, {'ok': False, 'error': 'Kayıt listesi okunamadı.'}, send_body=send_body)
            return

        clean_name, target_real = resolve_safe_save_path(fname)
        if not clean_name:
            self._send_json(400, {'ok': False, 'error': 'Geçersiz dosya adı.'}, send_body=send_body)
            return
        if not os.path.isfile(target_real):
            self._send_json(404, {'ok': False, 'error': 'Kayıt dosyası bulunamadı.'}, send_body=send_body)
            return

        try:
            with open(target_real, 'r', encoding='utf-8') as f:
                data = json.load(f)
            self._send_json(200, data, send_body=send_body)
        except (OSError, ValueError, RecursionError):
            self._send_json(500, {'ok': False, 'error': 'Kayıt dosyası okunamadı.'}, send_body=send_body)

    def do_GET(self):
        with _REQUEST_SEMAPHORE:
            self._handle_get_or_head(send_body=True)

    def do_HEAD(self):
        with _REQUEST_SEMAPHORE:
            self._handle_get_or_head(send_body=False)

    def do_POST(self):
        with _REQUEST_SEMAPHORE:
            self._handle_post()

    def _handle_post(self):
        if not self._is_allowed_host():
            self._send_json(403, {'ok': False, 'error': 'Geçersiz Host başlığı.'})
            return

        req_path = urlparse(self.path).path
        if req_path in ('/api/cloudflare/purge', '/api/cloudflare/purge/'):
            if not self._is_allowed_api_origin():
                self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'})
                return
            body = self._read_json_post_body()
            if body is None:
                return
            cf_result = cf_purge_everything()
            _set_last_cloudflare_purge(cf_result)
            http_out = 502 if cf_result.get('status') == 'error' else 200
            self._send_json(http_out, cf_result)
            return

        if req_path in ('/api/automation-config/init', '/api/automation-config/init/'):
            if not self._is_allowed_api_origin():
                self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'})
                return
            body = self._read_json_post_body()
            if body is None:
                return
            try:
                init_res = ensure_local_config_file(root_dir=ROOT_DIR)
            except OSError:
                init_res = {'ok': False, 'created': False, 'message': f'{LOCAL_CONFIG_FILENAME} oluşturulamadı.'}
            init_res['status'] = get_automation_config_status(root_dir=ROOT_DIR)
            self._send_json(200, init_res)
            return

        if req_path in ('/api/automation-config/sync', '/api/automation-config/sync/'):
            if not self._is_allowed_api_origin():
                self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'})
                return
            body = self._read_json_post_body()
            if body is None:
                return
            try:
                sync_res = sync_public_config_from_local(root_dir=ROOT_DIR, dry_run=bool(body.get('dryRun')))
            except OSError:
                sync_res = {'ok': False, 'status': 'error', 'message': f'{PUBLIC_CONFIG_FILENAME} yazılamadı.'}
            # Bulgu listesinde yalnızca dosya/alan/kural adı bulunur; değerler zaten hiç döndürülmez.
            self._send_json(200, sync_res)
            return

        if req_path in ('/api/automation-config/inject', '/api/automation-config/inject/'):
            if not self._is_allowed_api_origin():
                self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'})
                return
            if urlparse(self.path).query:
                self._send_json(400, {'ok': False, 'error': 'Hassas bilgiler URL sorgu parametresiyle gönderilemez.'})
                return
            body = self._read_json_post_body()
            if body is None:
                return
            try:
                inject_res = inject_local_sensitive_values(
                    root_dir=ROOT_DIR,
                    updates=body.get('sensitive'),
                    clear_fields=body.get('clearFields'),
                )
            except OSError:
                inject_res = {
                    'ok': False,
                    'status': 'error',
                    'message': f'{LOCAL_CONFIG_FILENAME} dosyasına güvenli yazım yapılamadı.',
                    'fieldErrors': [],
                }
            # Beklenen doğrulama/boş-form sonuçları tarayıcı konsolunu kirletmemek için 200 + ok:false döner;
            # sunucu/disk hataları 500 ile bildirilir ve yanıtta asla ham gizli değer yer almaz.
            http_out = 500 if inject_res.get('status') == 'error' else 200
            self._send_json(http_out, inject_res)
            return

        if req_path in ('/api/publish', '/api/publish/'):
            if not self._is_allowed_api_origin():
                self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'})
                return
            body = self._read_json_post_body()
            if body is None:
                return
            raw_note = body.get('publishNote')
            clean_note = str(raw_note or '').strip()[:160]
            raw_override = body.get('deployOverride')
            deploy_override = raw_override if isinstance(raw_override, dict) else None
            is_dry_run = bool(body.get('dryRun'))
            pub_result = run_full_publish_pipeline(
                root_dir=ROOT_DIR,
                son_hal_dir=SON_HAL_DIR,
                files_list=body.get('files'),
                write_son_hal_fn=write_son_hal_bundle,
                publish_note=clean_note,
                deploy_override=deploy_override,
                skip_server_deploy=bool(body.get('skipServerDeploy')),
                skip_cloudflare_purge=bool(body.get('skipCloudflarePurge')),
                skip_github_sync=bool(body.get('skipGithubSync')),
                dry_run=is_dry_run,
                no_tag=bool(body.get('noTag')),
            )
            stages = pub_result.get('stages') or {}
            if not is_dry_run:
                if isinstance(stages.get('cloudflare'), dict):
                    _set_last_cloudflare_purge(stages['cloudflare'])
                if isinstance(stages.get('github'), dict):
                    _set_last_github_sync(stages['github'])
            # Yapılandırma/güvenlik engelleri beklenen iş sonuçlarıdır: tarayıcı konsolunu kirletmemek için
            # 200 + `ok:false` + `overallStatus` ile döndürülür; yalnızca eşzamanlı yayın 409 alır.
            if pub_result.get('busy'):
                self._send_json(409, pub_result)
            else:
                self._send_json(200, pub_result)
            return

        if req_path in ('/api/github-sync/run', '/api/github-sync/run/'):
            if not self._is_allowed_api_origin():
                self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'})
                return
            body = self._read_json_post_body()
            if body is None:
                return
            gh_result = sync_to_github(no_tag=bool(body.get('noTag')))
            _set_last_github_sync(gh_result)
            st_val = gh_result.get('status')
            http_out = 400 if st_val == 'secret_blocked' else (502 if st_val in ('error', 'lock_timeout') else 200)
            self._send_json(http_out, gh_result)
            return

        if req_path in ('/api/export-son-hal', '/api/export-son-hal/'):
            if not self._is_allowed_api_origin():
                self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'})
                return
            body = self._read_json_post_body()
            if body is None:
                return
            try:
                written = write_son_hal_bundle(body.get('files'))
                cf_cfg = load_cloudflare_config()
                skip_purge = bool(body.get('skipCloudflarePurge'))
                if skip_purge:
                    cf_result = {
                        'ok': False,
                        'status': 'skipped',
                        'configured': cf_cfg['configured'],
                        'httpStatus': None,
                        'cfRay': '',
                        'timestamp': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
                        'errors': [],
                        'message': 'Bu aktarım için Cloudflare önbellek temizliği atlandı.',
                    }
                elif not cf_cfg['auto_purge_on_export']:
                    cf_result = {
                        'ok': False,
                        'status': 'skipped',
                        'configured': cf_cfg['configured'],
                        'httpStatus': None,
                        'cfRay': '',
                        'timestamp': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
                        'errors': [],
                        'message': 'CLOUDFLARE_AUTO_PURGE_ON_EXPORT=false nedeniyle Son Hal Test sonrasında otomatik temizleme atlandı.',
                    }
                else:
                    cf_result = cf_purge_everything()
                    _set_last_cloudflare_purge(cf_result)

                gh_cfg = load_github_sync_config()
                skip_gh = bool(body.get('skipGithubSync'))
                if skip_gh:
                    gh_result = {
                        'ok': False,
                        'status': 'skipped',
                        'configured': gh_cfg['configured'],
                        'branch': gh_cfg['branch'],
                        'timestamp': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
                        'commitHash': '',
                        'commitSubject': '',
                        'message': 'Bu aktarım için GitHub senkronizasyonu atlandı.',
                    }
                elif not gh_cfg['enabled']:
                    gh_result = {
                        'ok': False,
                        'status': 'skipped',
                        'configured': gh_cfg['configured'],
                        'branch': gh_cfg['branch'],
                        'timestamp': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
                        'commitHash': '',
                        'commitSubject': '',
                        'message': 'GitHub senkronizasyonu etkin değil.',
                    }
                elif not gh_cfg['auto_sync_on_export']:
                    gh_result = {
                        'ok': False,
                        'status': 'skipped',
                        'configured': gh_cfg['configured'],
                        'branch': gh_cfg['branch'],
                        'timestamp': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
                        'commitHash': '',
                        'commitSubject': '',
                        'message': 'GITHUB_SYNC_AUTO_ON_EXPORT=false nedeniyle Son Hal Test sonrası senkron atlandı.',
                    }
                else:
                    gh_result = sync_to_github(no_tag=bool(body.get('noTag')))
                    _set_last_github_sync(gh_result)

                self._send_json(200, {
                    'ok': True,
                    'dir': 'son-hal',
                    'indexPath': 'son-hal/index.html',
                    'previewUrl': '/son-hal/index.html',
                    'fileCount': len(written),
                    'files': written,
                    'exportedAt': int(time.time() * 1000),
                    'cloudflarePurge': cf_result,
                    'githubSync': gh_result,
                })
            except ValueError as exc:
                self._send_json(400, {'ok': False, 'error': str(exc)})
            except OSError:
                self._send_json(500, {'ok': False, 'error': 'son-hal/ klasörüne yazılamadı.'})
            return

        is_api, fname = self._extract_save_route()
        if not is_api or fname is not None:
            self._send_json(404, {'ok': False, 'error': 'Bilinmeyen API uç noktası.'})
            return

        if not self._is_allowed_api_origin():
            self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'})
            return

        body = self._read_json_post_body()
        if body is None:
            return

        requested_name = body.get('filename')
        if not requested_name:
            requested_name = time.strftime('kayit_%Y-%m-%d_%H-%M-%S.json')

        clean_name, target_real = resolve_safe_save_path(requested_name)
        if not clean_name:
            self._send_json(400, {'ok': False, 'error': 'Geçersiz kayıt dosya adı.'})
            return

        # [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
        # (a) Hata ve Gerçek Hayat Etkisi: `payload` alanı sözlük dışı (`null`/dizi/metin) gönderildiğinde diske geçersiz kayıt dosyası yazılabiliyordu.
        # (b) Uygulanan Çözüm: `payload` tipinin `dict` olduğu ve `raw_body` bayt uzunluğunun `Content-Length` ile eşleştiği doğrulandı.
        payload = body['payload'] if 'payload' in body else body
        if not isinstance(payload, dict):
            self._send_json(400, {'ok': False, 'error': 'Kayıt payload alanı JSON nesnesi olmalıdır.'})
            return
        # [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
        # [HATA NEDENİ] `POST /api/saves` `kayıtlar/*.json` dosyasını yazarken olası `deployConfig` kimlik anahtarlarını temizlemiyor ve çalışma zamanı sır parmak izi taraması yapmıyordu.
        # [ÇÖZÜM VE ÖNLEM] Yazım öncesi `deployConfig` gizli alanı arındırıldı ve `scan_text_for_secrets` kapısı uygulandı.
        for container in (payload, payload.get('state') if isinstance(payload.get('state'), dict) else None):
            if isinstance(container, dict) and isinstance(container.get('deployConfig'), dict):
                container['deployConfig'].pop('token', None)
        tmp_path = f'{target_real}.{threading.get_ident()}.tmp'
        if os.path.islink(tmp_path):
            self._send_json(400, {'ok': False, 'error': 'Geçici yol güvenliği ihlali.'})
            return
        try:
            serialized = json.dumps(payload, ensure_ascii=False, indent=2)
            runtime_secrets = collect_runtime_secret_values(root_dir=ROOT_DIR)
            if scan_text_for_secrets(serialized, relpath=f'kayıtlar/{clean_name}', runtime_secrets=runtime_secrets):
                self._send_json(400, {
                    'ok': False,
                    'error': 'Güvenlik engeli: Kayıt içeriğinde gizli anahtar/sır tespit edildi (değer gizlendi: ***).',
                })
                return
            with open(tmp_path, 'w', encoding='utf-8') as f:
                f.write(serialized)
            os.replace(tmp_path, target_real)
            size_bytes = os.path.getsize(target_real)
            self._send_json(200, {
                'ok': True,
                'filename': clean_name,
                'sizeBytes': size_bytes,
            })
        except (OSError, TypeError, ValueError, RecursionError):
            if os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass
            self._send_json(500, {'ok': False, 'error': 'Kayıt diske yazılamadı.'})

    def do_DELETE(self):
        with _REQUEST_SEMAPHORE:
            self._handle_delete()

    def _handle_delete(self):
        if not self._is_allowed_host():
            self._send_json(403, {'ok': False, 'error': 'Geçersiz Host başlığı.'})
            return

        is_api, fname = self._extract_save_route()
        if not is_api or not fname:
            self._send_json(404, {'ok': False, 'error': 'Silinecek dosya belirtilmedi.'})
            return

        if not self._is_allowed_api_origin():
            self._send_json(403, {'ok': False, 'error': 'Köken doğrulaması reddedildi.'})
            return

        clean_name, target_real = resolve_safe_save_path(fname)
        if not clean_name:
            self._send_json(400, {'ok': False, 'error': 'Geçersiz dosya adı.'})
            return
        if not os.path.isfile(target_real):
            self._send_json(404, {'ok': False, 'error': 'Kayıt dosyası bulunamadı.'})
            return

        try:
            os.remove(target_real)
            self._send_json(200, {'ok': True, 'deleted': clean_name})
        except OSError:
            self._send_json(500, {'ok': False, 'error': 'Kayıt silinemedi.'})


class ReusableThreadingHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 8


def start_server(start_port):
    """Boş olan ilk portu bularak `ThreadingHTTPServer` örneğini başlatır."""
    last_err = None
    for port in range(start_port, start_port + MAX_PORT_ATTEMPTS):
        try:
            server = ReusableThreadingHTTPServer(('127.0.0.1', port), EditorRequestHandler)
            return server, port
        except OSError as exc:
            last_err = exc
    raise RuntimeError(
        f'{start_port}-{start_port + MAX_PORT_ATTEMPTS - 1} aralığında uygun port bulunamadı: {last_err}'
    )


def main():
    global SAVES_DIR, SON_HAL_DIR
    parser = argparse.ArgumentParser(
        description='Zero-JS Statik Site Editör yerel sunucusunu (/api/saves ve /api/export-son-hal destekli) başlatır.'
    )
    parser.add_argument(
        '--port',
        type=int,
        default=DEFAULT_PORT,
        help=f'Başlangıç portu (varsayılan: {DEFAULT_PORT})',
    )
    parser.add_argument(
        '--no-browser',
        action='store_true',
        help='Başlangıçta tarayıcı sekmesi açmaz.',
    )
    parser.add_argument(
        '--site-domain',
        default=DEFAULT_SITE_DOMAIN,
        help=f'Çoklu alan adı etiketi (varsayılan: {DEFAULT_SITE_DOMAIN}).',
    )
    parser.add_argument(
        '--saves-dir',
        default=None,
        help='kayıtlar/ klasörü için özel dizin yolu.',
    )
    parser.add_argument(
        '--son-hal-dir',
        default=None,
        help='son-hal/ çıktısı için özel dizin yolu.',
    )
    args = parser.parse_args()

    if args.saves_dir:
        SAVES_DIR = os.path.abspath(args.saves_dir)
    if args.son_hal_dir:
        SON_HAL_DIR = os.path.abspath(args.son_hal_dir)

    saves_real = ensure_saves_dir()
    son_hal_real = ensure_son_hal_dir()
    try:
        ensure_local_config_file(root_dir=ROOT_DIR)
    except OSError:
        pass
    server, port = start_server(args.port)
    editor_url = f'http://127.0.0.1:{port}/Edit%C3%B6r.html'
    site_domain = (args.site_domain or '').strip() or DEFAULT_SITE_DOMAIN

    ac_status = get_automation_config_status(root_dir=ROOT_DIR)
    ac_label = (
        f"Temiz (kamusal: {PUBLIC_CONFIG_FILENAME}, yerel gizli: {LOCAL_CONFIG_FILENAME}, kaynak: {ac_status['configSource']})"
        if ac_status['ok']
        else f"GÜVENLİK/YAPILANDIRMA UYARISI ({ac_status['configSource']})"
    )
    cf_status = get_cloudflare_status()
    cf_label = (
        f"Yapılandırıldı ({cf_status['zoneHint']}, kaynak: {cf_status['configSource']})"
        if cf_status['configured']
        else f'Yapılandırılmadı ({LOCAL_CONFIG_FILENAME} ile etkinleştirilebilir)'
    )
    gh_status = get_github_sync_status()
    gh_repo_note = f", depo: {gh_status['publicRepoUrl']}" if gh_status.get('publicRepoUrl') else ''
    gh_label = (
        f"Hazır (dal: {gh_status['branch']}, kaynak: {gh_status['configSource']}{gh_repo_note})"
        if (gh_status['enabled'] and gh_status['configured'])
        else f'Yapılandırılmadı ({LOCAL_CONFIG_FILENAME} veya Debian 13 ile etkinleştirilebilir)'
    )
    app_ver = detect_project_version(ROOT_DIR)
    print(f'{site_domain} Editör Sunucusu ({app_ver} • 512 MB RAM profili) çalışıyor: {editor_url}')
    print(f'Otomasyon Yapılandırması (/api/automation-config/status, /inject): {ac_label}')
    print(f'Kayıt klasörü (/api/saves): {saves_real}')
    print(f'Son Hal Test klasörü (/api/export-son-hal): {son_hal_real}')
    print('Tek Tık Tam Otomatik Yayın (/api/publish): Aktif (Yapılandırma/Güvenlik -> Derleme -> Sunucu -> Cloudflare -> GitHub)')
    print(f'Cloudflare Purge Everything (/api/cloudflare/purge): {cf_label}')
    print(f'GitHub Otomatik Senkron (/api/github-sync/run): {gh_label}')
    print('Durdurmak için Ctrl+C tuşlarına basın.')
    sys.stdout.flush()

    if not args.no_browser:
        threading.Timer(0.4, lambda: webbrowser.open(editor_url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nSunucu kapatılıyor...')
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
