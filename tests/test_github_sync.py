"""github_sync.py ve github_repo_bridge.py entegrasyon ve birim testleri (saf stdlib unittest).

Tüm Git/push testleri izole geçici dizinler ve yerel `bare` depolar üzerinde yürütülür;
gerçek uzak GitHub deposuna asla istek gönderilmez.
"""

import fcntl
import json
import os
import subprocess
import tempfile
import unittest
from unittest import mock

import automation_config as ac
import changelog_manager as cm
import github_repo_bridge as bridge
import github_sync as gs


def _git(cwd, *args):
    proc = subprocess.run(
        ['git', '-C', cwd, *args],
        capture_output=True,
        text=True,
        check=True,
        env={
            'PATH': os.environ.get('PATH', '/usr/local/bin:/usr/bin:/bin'),
            'LANG': 'C.UTF-8',
            'LC_ALL': 'C.UTF-8',
            'GIT_AUTHOR_NAME': 'Test',
            'GIT_AUTHOR_EMAIL': 'test@example.org',
            'GIT_COMMITTER_NAME': 'Test',
            'GIT_COMMITTER_EMAIL': 'test@example.org',
        },
    )
    return proc.stdout.strip()


class TestGithubSyncIsolated(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory(prefix='kpm-test-gh-')
        self.base = self._tmp.name
        self.bare_dir = os.path.join(self.base, 'remote.git')
        self.repo_dir = os.path.join(self.base, 'project')
        self.lock_path = os.path.join(self.base, 'sync.lock')
        self.log_path = os.path.join(self.base, 'sync.jsonl')
        os.makedirs(self.bare_dir, exist_ok=True)
        os.makedirs(self.repo_dir, exist_ok=True)

        self._saved_env = {}
        for k in list(os.environ.keys()):
            if k.startswith(('DEPLOY_', 'CLOUDFLARE_', 'GITHUB_SYNC_', 'SITE_', 'PUBLISH_')):
                self._saved_env[k] = os.environ.pop(k)

        # Bare depo + başlangıç commit'li proje klonu hazırla
        _git(self.bare_dir, 'init', '--bare', '-b', 'main')
        _git(self.repo_dir, 'init', '-b', 'main')
        _git(self.repo_dir, 'config', 'user.name', 'Test')
        _git(self.repo_dir, 'config', 'user.email', 'test@example.org')
        _git(self.repo_dir, 'remote', 'add', 'origin', self.bare_dir)

        os.makedirs(os.path.join(self.repo_dir, 'son-hal'), exist_ok=True)
        with open(os.path.join(self.repo_dir, 'Editör.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><title>Test (V9.12.0)</title>\n')
        with open(os.path.join(self.repo_dir, 'baslat.py'), 'w', encoding='utf-8') as f:
            f.write('# test\n')
        with open(os.path.join(self.repo_dir, 'publish_pipeline.py'), 'w', encoding='utf-8') as f:
            f.write('# test\n')
        with open(os.path.join(self.repo_dir, 'son-hal', 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Karapürçek Mahallesi</h1></body></html>\n')
        pub_doc = ac.build_tracked_public_document({
            'githubSync': {
                'enabled': True,
                'mode': 'project',
                'branch': 'main',
                'remoteUrl': 'https://github.com/anonym-human/karapurcekmahallesi.org.tr.git',
                'autoTagReleases': True,
                'autoSyncOnExport': False,
            },
        })
        with open(os.path.join(self.repo_dir, 'otomasyon-ayarlari.json'), 'w', encoding='utf-8') as f:
            json.dump(pub_doc, f, ensure_ascii=False, indent=2)

        _git(self.repo_dir, 'add', '.')
        _git(self.repo_dir, 'commit', '-m', 'chore: ilk test commit')
        _git(self.repo_dir, 'push', '-u', 'origin', 'main')

    def tearDown(self):
        for k in list(os.environ.keys()):
            if k.startswith(('DEPLOY_', 'CLOUDFLARE_', 'GITHUB_SYNC_', 'SITE_', 'PUBLISH_')):
                os.environ.pop(k, None)
        for k, v in self._saved_env.items():
            os.environ[k] = v
        self._tmp.cleanup()

    def _set_sync_env(self, extra=None):
        os.environ['GITHUB_SYNC_ENABLED'] = 'true'
        os.environ['GITHUB_SYNC_MODE'] = 'project'
        os.environ['GITHUB_SYNC_ALLOW_LOCAL_REMOTE'] = 'true'
        os.environ['GITHUB_SYNC_REMOTE_URL'] = self.bare_dir
        os.environ['GITHUB_SYNC_BRANCH'] = 'main'
        os.environ['GITHUB_SYNC_LOCK_FILE'] = self.lock_path
        os.environ['GITHUB_SYNC_LOG_FILE'] = self.log_path
        if extra:
            for k, v in extra.items():
                os.environ[k] = v

    def test_ssh_auth_env_includes_connect_and_keepalive_timeouts(self):
        key_path = os.path.join(self.base, 'test_key')
        with open(key_path, 'w', encoding='utf-8') as f:
            f.write('dummy')
        os.chmod(key_path, 0o600)
        env = bridge.build_safe_git_auth_env(
            {'PATH': '/usr/bin:/bin'},
            {
                'remote_kind': 'ssh',
                'ssh_key_path': key_path,
                'ssh_known_hosts': '',
                'author_name': 'Test',
                'author_email': 'test@example.org',
            },
        )
        ssh_cmd = env.get('GIT_SSH_COMMAND', '')
        self.assertIn('BatchMode=yes', ssh_cmd)
        self.assertIn('ConnectTimeout=', ssh_cmd)
        self.assertIn('ServerAliveInterval=', ssh_cmd)
        self.assertIn('ServerAliveCountMax=', ssh_cmd)

    def test_bridge_classifies_host_key_and_passphrase_errors_in_turkish(self):
        st_hk, code_hk, msg_hk = bridge.classify_git_error('Host key verification failed.')
        self.assertEqual(st_hk, 'error')
        self.assertEqual(code_hk, 'host_key_failed')
        self.assertIn('ssh-keyscan', msg_hk)

        st_pp, code_pp, msg_pp = bridge.classify_git_error('Enter passphrase for key /tmp/k:')
        self.assertEqual(st_pp, 'auth_required')
        self.assertEqual(code_pp, 'ssh_passphrase_required')
        self.assertIn('ssh-add', msg_pp)

    def test_temp_index_preserves_dirty_dev_file_and_single_pass_hook_runs_once(self):
        self._set_sync_env()
        # Kirli yerel geliştirme dosyası (yayın kapsamı dışında) ve gerçek index'e eklenmiş bir dosya
        dev_file = os.path.join(self.repo_dir, 'baslat.py')
        with open(dev_file, 'w', encoding='utf-8') as f:
            f.write('# yerel gelistirme degisikligi\n')
        _git(self.repo_dir, 'add', 'baslat.py')

        # Yayın kapsamında son-hal/index.html değişikliği
        with open(os.path.join(self.repo_dir, 'son-hal', 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Karapürçek Yeni İçerik</h1></body></html>\n')

        hook_calls = []
        fetch_count = 0
        orig_run = subprocess.run

        def _counting_run(cmd, *args, **kwargs):
            nonlocal fetch_count
            if isinstance(cmd, list) and 'fetch' in cmd:
                fetch_count += 1
            return orig_run(cmd, *args, **kwargs)

        def _hook(ctx):
            hook_calls.append(ctx['totalChanges'])
            return {'ok': True, 'mutated': False}

        with mock.patch.object(subprocess, 'run', side_effect=_counting_run):
            res = gs.sync_to_github(
                root_dir=self.repo_dir,
                overrides={'source_dir': self.repo_dir, 'work_dir': self.repo_dir, 'sync_mode': 'project', 'allow_local_remote': True},
                sync_scope='publish',
                no_tag=True,
                before_commit_hook=_hook,
                skip_public_config_sync=True,
            )

        self.assertTrue(res['ok'], res)
        self.assertEqual(res['status'], 'synced')
        # Tek geçiş optimizasyonu: fetch en fazla 1 kez çalıştırılmalı
        self.assertEqual(fetch_count, 1)
        self.assertEqual(len(hook_calls), 1)
        # Kirli geliştirme dosyası uzak depoya gönderilmemiş ve yerel çalışma ağacında korunmuş olmalı
        self.assertIn('baslat.py', res.get('preservedLocalFiles', []))
        with open(dev_file, 'r', encoding='utf-8') as f:
            self.assertIn('yerel gelistirme', f.read())
        # Gerçek .git/index içindeki staged `baslat.py` korunmuş olmalı
        staged_after = _git(self.repo_dir, 'diff', '--cached', '--name-only')
        self.assertIn('baslat.py', staged_after)

    def test_timeout_releases_lock_and_allows_subsequent_sync(self):
        self._set_sync_env()
        with open(os.path.join(self.repo_dir, 'son-hal', 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Timeout Testi</h1></body></html>\n')

        orig_run = subprocess.run

        def _timeout_on_push(cmd, *args, **kwargs):
            if isinstance(cmd, list) and 'push' in cmd:
                raise subprocess.TimeoutExpired(cmd=cmd, timeout=1)
            return orig_run(cmd, *args, **kwargs)

        with mock.patch.object(subprocess, 'run', side_effect=_timeout_on_push):
            res_to = gs.sync_to_github(
                root_dir=self.repo_dir,
                overrides={'source_dir': self.repo_dir, 'work_dir': self.repo_dir, 'sync_mode': 'project', 'allow_local_remote': True},
                sync_scope='publish',
                no_tag=True,
                skip_public_config_sync=True,
            )

        self.assertFalse(res_to['ok'])
        self.assertEqual(res_to['status'], 'error')
        self.assertEqual(res_to.get('errorCode'), 'timeout')
        self.assertIn('zaman aşımı', res_to['message'].lower())

        # Kilit serbest kalmış olmalı (non-blocking flock alınabilmeli)
        fd = os.open(self.lock_path, os.O_CREAT | os.O_RDWR, 0o600)
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            fcntl.flock(fd, fcntl.LOCK_UN)
        finally:
            os.close(fd)

        # Zaman aşımından sonra hemen ikinci sync başarıyla çalışmalı
        res_ok = gs.sync_to_github(
            root_dir=self.repo_dir,
            overrides={'source_dir': self.repo_dir, 'work_dir': self.repo_dir, 'sync_mode': 'project', 'allow_local_remote': True},
            sync_scope='publish',
            no_tag=True,
            skip_public_config_sync=True,
        )
        self.assertTrue(res_ok['ok'], res_ok)
        self.assertEqual(res_ok['status'], 'synced')

    def test_push_failure_rolls_back_local_commit(self):
        self._set_sync_env()
        head_before = _git(self.repo_dir, 'rev-parse', 'HEAD')
        with open(os.path.join(self.repo_dir, 'son-hal', 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Push Hatası Testi</h1></body></html>\n')

        orig_run = subprocess.run

        def _fail_on_push(cmd, *args, **kwargs):
            if isinstance(cmd, list) and 'push' in cmd:
                return subprocess.CompletedProcess(cmd, 1, '', 'Permission denied (publickey).')
            return orig_run(cmd, *args, **kwargs)

        with mock.patch.object(subprocess, 'run', side_effect=_fail_on_push):
            res = gs.sync_to_github(
                root_dir=self.repo_dir,
                overrides={'source_dir': self.repo_dir, 'work_dir': self.repo_dir, 'sync_mode': 'project', 'allow_local_remote': True},
                sync_scope='publish',
                no_tag=True,
                skip_public_config_sync=True,
            )

        self.assertFalse(res['ok'])
        self.assertEqual(res['status'], 'auth_required')
        head_after = _git(self.repo_dir, 'rev-parse', 'HEAD')
        self.assertEqual(head_before, head_after)

    def test_secret_leak_in_staged_file_is_blocked(self):
        self._set_sync_env()
        synth_pat = 'gh' + 'p_' + ('Q' * 36)
        with open(os.path.join(self.repo_dir, 'son-hal', 'index.html'), 'w', encoding='utf-8') as f:
            f.write(f'<!DOCTYPE html><html lang="tr"><body><p>{synth_pat}</p></body></html>\n')

        res = gs.sync_to_github(
            root_dir=self.repo_dir,
            overrides={'source_dir': self.repo_dir, 'work_dir': self.repo_dir, 'sync_mode': 'project', 'allow_local_remote': True},
            sync_scope='publish',
            no_tag=True,
            skip_public_config_sync=True,
        )
        self.assertFalse(res['ok'])
        self.assertEqual(res['status'], 'secret_blocked')

    def test_static_site_mode_blocks_overwriting_project_main_branch(self):
        static_src = os.path.join(self.base, 'webroot')
        static_work = os.path.join(self.base, 'static-work')
        os.makedirs(static_src, exist_ok=True)
        with open(os.path.join(static_src, 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Statik Çıktı</h1></body></html>\n')

        self._set_sync_env({
            'GITHUB_SYNC_MODE': 'static-site',
            'GITHUB_SYNC_BRANCH': 'main',
            'GITHUB_SYNC_ALLOW_MAIN_STATIC_PUSH': 'false',
        })
        res = gs.sync_to_github(
            root_dir=self.base,
            overrides={'source_dir': static_src, 'work_dir': static_work, 'sync_mode': 'static-site', 'allow_local_remote': True},
            no_tag=True,
        )
        self.assertFalse(res['ok'])
        self.assertEqual(res['status'], 'conflict')
        self.assertEqual(res.get('errorCode'), 'mode_branch_conflict')
        self.assertIn('static-site', res['message'])

    def test_dry_run_is_strictly_readonly_in_root_git_and_isolated_worktree(self):
        self._set_sync_env()
        # 1) root_git modunda dry-run: HEAD, index, .git/config, .githooks/, lock ve çalışma ağacı değişmemeli
        with open(os.path.join(self.repo_dir, 'son-hal', 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Dry Run Test</h1></body></html>\n')

        head_before = _git(self.repo_dir, 'rev-parse', 'HEAD')
        with open(os.path.join(self.repo_dir, '.git', 'index'), 'rb') as f:
            index_before = f.read()
        with open(os.path.join(self.repo_dir, '.git', 'config'), 'rb') as f:
            config_before = f.read()
        githooks_before = os.path.exists(os.path.join(self.repo_dir, '.githooks'))
        status_before = _git(self.repo_dir, 'status', '--porcelain')
        refs_before = _git(self.repo_dir, 'show-ref')

        res_root = gs.sync_to_github(
            root_dir=self.repo_dir,
            overrides={'source_dir': self.repo_dir, 'work_dir': self.repo_dir, 'sync_mode': 'project', 'allow_local_remote': True},
            dry_run=True,
            sync_scope='publish',
            skip_public_config_sync=True,
        )
        self.assertTrue(res_root['ok'], res_root)
        self.assertEqual(res_root['status'], 'dry_run')
        self.assertEqual(_git(self.repo_dir, 'rev-parse', 'HEAD'), head_before)
        with open(os.path.join(self.repo_dir, '.git', 'index'), 'rb') as f:
            self.assertEqual(f.read(), index_before)
        with open(os.path.join(self.repo_dir, '.git', 'config'), 'rb') as f:
            self.assertEqual(f.read(), config_before)
        self.assertEqual(os.path.exists(os.path.join(self.repo_dir, '.githooks')), githooks_before)
        self.assertEqual(_git(self.repo_dir, 'status', '--porcelain'), status_before)
        self.assertEqual(_git(self.repo_dir, 'show-ref'), refs_before)
        self.assertFalse(os.path.exists(self.lock_path))

        # 2) isolated_worktree modunda dry-run: mevcut olmayan work_dir oluşturulmamalı
        static_src = os.path.join(self.base, 'dry-static-src')
        static_work = os.path.join(self.base, 'dry-static-work-uncreated')
        os.makedirs(static_src, exist_ok=True)
        with open(os.path.join(static_src, 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Statik Dry Run</h1></body></html>\n')

        self._set_sync_env({
            'GITHUB_SYNC_MODE': 'static-site',
            'GITHUB_SYNC_BRANCH': 'static-site',
            'GITHUB_SYNC_INCLUDE_README': 'false',
        })
        res_iso = gs.sync_to_github(
            root_dir=self.base,
            overrides={'source_dir': static_src, 'work_dir': static_work, 'sync_mode': 'static-site', 'allow_local_remote': True},
            dry_run=True,
            no_tag=True,
        )
        self.assertTrue(res_iso['ok'], res_iso)
        self.assertEqual(res_iso['status'], 'dry_run')
        self.assertFalse(os.path.exists(static_work))
        self.assertFalse(os.path.exists(self.lock_path))

    def test_remote_url_origin_mismatch_blocks_different_repo_and_protocol_env_matches_target(self):
        # Farklı uzak depo URL'si ayarlandığında origin'e push yapılmasını fail-closed engelle
        other_bare = os.path.join(self.base, 'other-remote.git')
        os.makedirs(other_bare, exist_ok=True)
        _git(other_bare, 'init', '--bare', '-b', 'main')

        self._set_sync_env({'GITHUB_SYNC_REMOTE_URL': other_bare})
        with open(os.path.join(self.repo_dir, 'son-hal', 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Yanlış Depo Engeli</h1></body></html>\n')

        orig_bare_head = _git(self.bare_dir, 'rev-parse', 'refs/heads/main')
        res = gs.sync_to_github(
            root_dir=self.repo_dir,
            overrides={'source_dir': self.repo_dir, 'work_dir': self.repo_dir, 'sync_mode': 'project', 'allow_local_remote': True},
            sync_scope='publish',
            no_tag=True,
            skip_public_config_sync=True,
        )
        self.assertFalse(res['ok'])
        self.assertEqual(res['status'], 'conflict')
        self.assertEqual(res.get('errorCode'), 'remote_url_mismatch')
        self.assertEqual(_git(self.bare_dir, 'rev-parse', 'refs/heads/main'), orig_bare_head)

        # Aynı depo farklı protokol (origin SSH, cfg HTTPS) -> hedef URL doğrudan cfg['remote_url'] seçilmeli
        # ve HTTPS credential helper yalnız ilgili host kapsamına (`credential.https://github.com.helper`) sınırlanmalı
        same_repo_cfg = {
            'use_root_repo': True,
            'remote_url': 'https://github.com/anonym-human/karapurcekmahallesi.org.tr.git',
            'origin_url': 'git@github.com:anonym-human/karapurcekmahallesi.org.tr.git',
            'remote_kind': 'https',
            'token': 'gh' + 'p_' + ('T' * 36),
            'ssh_key_path': '',
            'ssh_known_hosts': '',
            'author_name': 'Test',
            'author_email': 'test@example.org',
        }
        target = gs.resolve_effective_remote_target(same_repo_cfg, dry_run=False)
        self.assertTrue(target['ok'], target)
        self.assertEqual(target['remoteTarget'], same_repo_cfg['remote_url'])
        self.assertEqual(target['effectiveKind'], 'https')

        net_env = bridge.build_safe_git_auth_env(
            {'PATH': '/usr/bin:/bin'},
            same_repo_cfg,
            same_repo_cfg['token'],
            include_network_auth=True,
            target_url=target['effectiveUrl'],
        )
        self.assertEqual(net_env.get('GIT_CONFIG_KEY_0'), 'credential.https://github.com.helper')
        self.assertIn('GITHUB_SYNC_AUTH_TOKEN', net_env)
        self.assertNotIn('GIT_SSH_COMMAND', net_env)

        # Yerel komut ortamında kesinlikle GITHUB_SYNC_AUTH_TOKEN veya GIT_CONFIG_COUNT olmamalı
        local_env = bridge.build_safe_git_auth_env(
            {'PATH': '/usr/bin:/bin', 'GITHUB_SYNC_AUTH_TOKEN': 'leaked'},
            same_repo_cfg,
            include_network_auth=False,
            target_url=target['effectiveUrl'],
        )
        self.assertNotIn('GITHUB_SYNC_AUTH_TOKEN', local_env)
        self.assertNotIn('GIT_CONFIG_COUNT', local_env)
        self.assertNotIn('GIT_SSH_COMMAND', local_env)

    def test_auth_token_scoped_only_to_network_git_commands(self):
        synth_pat = 'gh' + 'p_' + ('K' * 36)
        self._set_sync_env({'GITHUB_SYNC_TOKEN': synth_pat})
        with open(os.path.join(self.repo_dir, 'son-hal', 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Token Kapsam Testi</h1></body></html>\n')

        local_cmds_with_token = []
        orig_run = subprocess.run

        def _spy_run(cmd, *args, **kwargs):
            if isinstance(cmd, list) and cmd and cmd[0] == 'git':
                env_used = kwargs.get('env') or {}
                is_net = any(sub in cmd for sub in ('fetch', 'push', 'ls-remote', 'pull', 'clone'))
                if not is_net and ('GITHUB_SYNC_AUTH_TOKEN' in env_used or 'GIT_CONFIG_COUNT' in env_used):
                    local_cmds_with_token.append(list(cmd))
            return orig_run(cmd, *args, **kwargs)

        with mock.patch.object(subprocess, 'run', side_effect=_spy_run):
            res = gs.sync_to_github(
                root_dir=self.repo_dir,
                overrides={'source_dir': self.repo_dir, 'work_dir': self.repo_dir, 'sync_mode': 'project', 'allow_local_remote': True},
                sync_scope='publish',
                no_tag=True,
                skip_public_config_sync=True,
            )
        self.assertTrue(res['ok'], res)
        self.assertEqual(local_cmds_with_token, [], f'Yerel git komutlarına token sızdı: {local_cmds_with_token}')

    def test_push_rollback_preserves_developer_staged_index_and_blocks_dirty_version_anchor(self):
        self._set_sync_env()
        # Geliştirici index'inde önceden sahnelenmiş baslat.py olsun
        dev_file = os.path.join(self.repo_dir, 'baslat.py')
        with open(dev_file, 'w', encoding='utf-8') as f:
            f.write('# gelistirici staged degisiklik\n')
        _git(self.repo_dir, 'add', 'baslat.py')

        with open(os.path.join(self.repo_dir, 'son-hal', 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Rollback Index Testi</h1></body></html>\n')

        head_before = _git(self.repo_dir, 'rev-parse', 'HEAD')
        orig_run = subprocess.run

        def _fail_push(cmd, *args, **kwargs):
            if isinstance(cmd, list) and 'push' in cmd:
                return subprocess.CompletedProcess(cmd, 1, '', 'Permission denied (publickey).')
            return orig_run(cmd, *args, **kwargs)

        with mock.patch.object(subprocess, 'run', side_effect=_fail_push):
            res_fail = gs.sync_to_github(
                root_dir=self.repo_dir,
                overrides={'source_dir': self.repo_dir, 'work_dir': self.repo_dir, 'sync_mode': 'project', 'allow_local_remote': True},
                sync_scope='publish',
                no_tag=True,
                skip_public_config_sync=True,
            )
        self.assertFalse(res_fail['ok'])
        self.assertEqual(_git(self.repo_dir, 'rev-parse', 'HEAD'), head_before)
        # Rollback sonrası geliştiricinin önceden sahnelenmiş baslat.py değişikliği index'te korunmalı
        staged_after = _git(self.repo_dir, 'diff', '--cached', '--name-only')
        self.assertIn('baslat.py', staged_after)

        # Editör.html üzerinde sürüm satırı dışında kirli uygulama geliştirme değişikliği varken:
        # 1) include_version_anchors=True (tam sürüm yayını) fail-closed engellenmeli
        with open(os.path.join(self.repo_dir, 'Editör.html'), 'a', encoding='utf-8') as f:
            f.write('<div>commit edilmemis kod</div>\n')
        res_blocked = gs.sync_to_github(
            root_dir=self.repo_dir,
            overrides={'source_dir': self.repo_dir, 'work_dir': self.repo_dir, 'sync_mode': 'project', 'allow_local_remote': True},
            sync_scope='publish',
            no_tag=True,
            skip_public_config_sync=True,
            include_version_anchors=True,
        )
        self.assertFalse(res_blocked['ok'])
        self.assertEqual(res_blocked['status'], 'conflict')
        self.assertEqual(res_blocked.get('errorCode'), 'dirty_source_publish_blocked')

        # 2) include_version_anchors=False (content_only / yalnız içerik yayını) Editör.html'i koruyarak son-hal/ yayınlamalı
        res_content = gs.sync_to_github(
            root_dir=self.repo_dir,
            overrides={'source_dir': self.repo_dir, 'work_dir': self.repo_dir, 'sync_mode': 'project', 'allow_local_remote': True},
            sync_scope='publish',
            no_tag=True,
            skip_public_config_sync=True,
            include_version_anchors=False,
        )
        self.assertTrue(res_content['ok'], res_content)
        self.assertEqual(res_content['status'], 'synced')
        self.assertIn('Editör.html', res_content.get('preservedLocalFiles', []))

    def test_isolated_worktree_crash_recovery_pushes_unpushed_commit(self):
        static_src = os.path.join(self.base, 'iso-src')
        static_work = os.path.join(self.base, 'iso-work')
        os.makedirs(static_src, exist_ok=True)
        with open(os.path.join(static_src, 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>İlk Statik</h1></body></html>\n')

        self._set_sync_env({
            'GITHUB_SYNC_MODE': 'static-site',
            'GITHUB_SYNC_BRANCH': 'static-site',
            'GITHUB_SYNC_INCLUDE_README': 'false',
        })
        # İlk çalıştırmada commit sonrası push'u kesintiye uğrat (boş uzak dal senaryosu dahil)
        orig_run = subprocess.run

        def _crash_on_push(cmd, *args, **kwargs):
            if isinstance(cmd, list) and 'push' in cmd:
                return subprocess.CompletedProcess(cmd, 1, '', 'Connection reset by peer')
            return orig_run(cmd, *args, **kwargs)

        with mock.patch.object(subprocess, 'run', side_effect=_crash_on_push):
            res1 = gs.sync_to_github(
                root_dir=self.base,
                overrides={'source_dir': static_src, 'work_dir': static_work, 'sync_mode': 'static-site', 'allow_local_remote': True},
                no_tag=True,
            )
        self.assertFalse(res1['ok'])
        # Simüle edilmiş crash: worktree içinde commit kalsın (push başarısızken rollback yapılamadan süreç öldü)
        with open(os.path.join(static_work, 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>İlk Statik</h1></body></html>\n')
        with open(os.path.join(static_work, '.gitignore'), 'w', encoding='utf-8') as f:
            f.write(gs.STATIC_SITE_REPO_GITIGNORE)
        _git(static_work, 'add', '-A')
        _git(static_work, 'commit', '-m', 'chore: bekleyen push commit')
        pending_sha = _git(static_work, 'rev-parse', 'HEAD')

        # Sonraki çalıştırmada source_dir değişmemiş olsa bile noop dönmemeli, bekleyen commit'i push etmeli!
        res2 = gs.sync_to_github(
            root_dir=self.base,
            overrides={'source_dir': static_src, 'work_dir': static_work, 'sync_mode': 'static-site', 'allow_local_remote': True},
            no_tag=True,
        )
        self.assertTrue(res2['ok'], res2)
        self.assertEqual(res2['status'], 'synced')
        self.assertEqual(_git(self.bare_dir, 'rev-parse', 'refs/heads/static-site'), pending_sha)

        # Uzak dal mevcutken commit-sonrası kesinti (ahead_local == 1, yeni dosya farkı 0)
        with open(os.path.join(static_src, 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>İkinci Statik</h1></body></html>\n')
        with open(os.path.join(static_work, 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>İkinci Statik</h1></body></html>\n')
        _git(static_work, 'add', '-A')
        _git(static_work, 'commit', '-m', 'chore: ikinci bekleyen commit')
        pending_sha_2 = _git(static_work, 'rev-parse', 'HEAD')

        res3 = gs.sync_to_github(
            root_dir=self.base,
            overrides={'source_dir': static_src, 'work_dir': static_work, 'sync_mode': 'static-site', 'allow_local_remote': True},
            no_tag=True,
        )
        self.assertTrue(res3['ok'], res3)
        self.assertEqual(res3['status'], 'synced')
        self.assertEqual(_git(self.bare_dir, 'rev-parse', 'refs/heads/static-site'), pending_sha_2)

    def test_multi_machine_merged_pr_and_100kb_rotation_avoids_duplicate_chg_entries(self):
        self._set_sync_env()
        changelog_a = os.path.join(self.repo_dir, 'DEGISIKLIKLER.md')
        archive_a = os.path.join(self.repo_dir, 'Arşiv', 'Değişiklikler')
        # Makine A: CHG-000001 yazıp senkronlar (yerel checkpoint = 1 oluşur)
        cm.append_changelog_entry(
            changelog_a, archive_a,
            version='V9.12.0', kind='CONTENT', author='Makine A',
            summary='İlk mahalle kaydı', files=['son-hal/index.html'],
            description='Makine A ilk kayıt.', max_bytes=1200, root_dir=self.repo_dir,
        )
        res_a1 = gs.sync_to_github(
            root_dir=self.repo_dir,
            overrides={'source_dir': self.repo_dir, 'work_dir': self.repo_dir, 'sync_mode': 'project', 'allow_local_remote': True},
            sync_scope='publish',
            no_tag=True,
            skip_public_config_sync=True,
        )
        self.assertTrue(res_a1['ok'], res_a1)

        # Makine B (ayrı klon): PR olarak CHG-000002 ve CHG-000003 ekler (rotasyon tetikler, Sync-Last-Entry-Id trailer'ı YOK!)
        machine_b = os.path.join(self.base, 'machine-b')
        _git(self.base, 'clone', self.bare_dir, machine_b)
        _git(machine_b, 'config', 'user.name', 'Makine B')
        _git(machine_b, 'config', 'user.email', 'b@example.org')
        changelog_b = os.path.join(machine_b, 'DEGISIKLIKLER.md')
        archive_b = os.path.join(machine_b, 'Arşiv', 'Değişiklikler')
        long_desc = 'Karapürçek Mahallesi uzun arşiv kaydı ' * 25
        cm.append_changelog_entry(
            changelog_b, archive_b,
            version='V9.12.1', kind='FEATURE', author='Makine B',
            summary='PR kaydı iki', files=['son-hal/index.html'],
            description=long_desc, max_bytes=1200, root_dir=machine_b,
        )
        rot_res = cm.append_changelog_entry(
            changelog_b, archive_b,
            version='V9.12.2', kind='BUGFIX', author='Makine B',
            summary='PR kaydı üç rotasyonlu', files=['son-hal/index.html'],
            description=long_desc, max_bytes=1200, root_dir=machine_b,
        )
        self.assertTrue(rot_res['rotated'], 'Rotasyon test senaryosu tetiklenmeliydi')
        _git(machine_b, 'add', 'DEGISIKLIKLER.md', 'Arşiv')
        _git(machine_b, 'commit', '-m', 'Merge pull request #7: Makine B kayıtları')
        _git(machine_b, 'push', 'origin', 'main')

        # Makine A'nın yerel checkpoint'i hâlâ 1 iken yeni içerik ve CHG-000004 ile senkronlar
        with open(os.path.join(self.repo_dir, 'son-hal', 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Makine A Yeni</h1></body></html>\n')

        def _append_chg4(_ctx):
            cm.append_changelog_entry(
                changelog_a, archive_a,
                version='V9.12.3', kind='CONTENT', author='Makine A',
                summary='Yeni mahalle duyurusu dört', files=['son-hal/index.html'],
                description='Yalnız bu kayıt yeni commit mesajında görünmeli.',
                max_bytes=1200, root_dir=self.repo_dir,
            )
            return {'ok': True, 'updatedPaths': ['DEGISIKLIKLER.md']}

        res_a2 = gs.sync_to_github(
            root_dir=self.repo_dir,
            overrides={'source_dir': self.repo_dir, 'work_dir': self.repo_dir, 'sync_mode': 'project', 'allow_local_remote': True},
            sync_scope='publish',
            no_tag=True,
            before_commit_hook=_append_chg4,
            skip_public_config_sync=True,
        )
        self.assertTrue(res_a2['ok'], res_a2)
        commit_msg = _git(self.bare_dir, 'log', '-1', '--format=%B', 'refs/heads/main')
        self.assertIn('CHG-000004', commit_msg)
        self.assertNotIn('CHG-000001', commit_msg)
        self.assertNotIn('CHG-000002', commit_msg)
        self.assertNotIn('CHG-000003', commit_msg)

    def test_tag_push_failure_propagates_partial_and_nonzero_cli_exit(self):
        self._set_sync_env()
        with open(os.path.join(self.repo_dir, 'son-hal', 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Etiket Hatası Testi</h1></body></html>\n')

        orig_run = subprocess.run

        def _fail_only_tag_push(cmd, *args, **kwargs):
            if isinstance(cmd, list) and 'push' in cmd and any('refs/tags/' in str(a) for a in cmd):
                return subprocess.CompletedProcess(cmd, 1, '', 'remote rejected: tag ruleset')
            return orig_run(cmd, *args, **kwargs)

        with mock.patch.object(subprocess, 'run', side_effect=_fail_only_tag_push):
            res = gs.sync_to_github(
                root_dir=self.repo_dir,
                overrides={'source_dir': self.repo_dir, 'work_dir': self.repo_dir, 'sync_mode': 'project', 'allow_local_remote': True},
                sync_scope='publish',
                no_tag=False,
                skip_public_config_sync=True,
            )
        self.assertFalse(res['ok'])
        self.assertEqual(res['status'], 'partial')
        self.assertEqual(res.get('errorCode'), 'tag_push_failed')
        self.assertTrue(res.get('commitPushed'))
        self.assertFalse(res.get('tagOk'))

        # CLI çıkış kodu da 0 değil EXIT_PARTIAL (8) olmalı
        with mock.patch.object(gs, 'sync_to_github', return_value=res):
            rc = gs.main(['--mode', 'project', '--source-dir', self.repo_dir, '--work-dir', self.repo_dir])
        self.assertEqual(rc, gs.EXIT_PARTIAL)

    def test_configure_ssh_signing_no_deploy_key_and_status_readonly_no_ssh_keygen(self):
        fake_deploy = os.path.join(self.base, 'github_deploy_ed25519')
        with open(fake_deploy, 'w', encoding='utf-8') as f:
            f.write('dummy')
        with open(fake_deploy + '.pub', 'w', encoding='utf-8') as f:
            f.write('ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAITestDeployKey test@example\n')
        os.chmod(fake_deploy, 0o600)

        orig_run = subprocess.run

        def _forbid_ssh_keygen(cmd, *args, **kwargs):
            if isinstance(cmd, list) and cmd and cmd[0] == 'ssh-keygen':
                raise AssertionError('Salt-okunur durum sorgusunda ssh-keygen çağrılmamalı!')
            return orig_run(cmd, *args, **kwargs)

        with mock.patch.object(subprocess, 'run', side_effect=_forbid_ssh_keygen):
            info = bridge.configure_ssh_signing(
                self.repo_dir,
                cfg={'ssh_key_path': fake_deploy},
                read_only=True,
                probe=False,
            )
            self.assertFalse(info['active'])
            st = gs.get_github_sync_status(root_dir=self.repo_dir)
            self.assertIn('sshSigning', st)

        # Deploy Key asla .git/config user.signingkey alanına yazılmamış olmalı
        with open(os.path.join(self.repo_dir, '.git', 'config'), 'r', encoding='utf-8') as f:
            cfg_txt = f.read()
        self.assertNotIn(fake_deploy, cfg_txt)
        self.assertNotIn('signingkey', cfg_txt)

    def test_sync_github_repo_protection_preserves_existing_rules_and_updates_existing_ruleset(self):
        calls = []

        class _FakeResp:
            def __init__(self, status_code, body_obj):
                self.status = status_code
                self._raw = json.dumps(body_obj).encode('utf-8')

            def read(self, _n=-1):
                return self._raw

            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

        def _fake_urlopen(req, timeout=8):
            method = req.get_method()
            url = req.full_url
            payload = json.loads(req.data.decode('utf-8')) if req.data else None
            calls.append((method, url, payload))
            if method == 'GET' and url.endswith('/branches/main/protection'):
                return _FakeResp(200, {
                    'required_status_checks': {'strict': True, 'contexts': ['extra-check']},
                    'enforce_admins': {'enabled': True},
                    'required_pull_request_reviews': {
                        'dismiss_stale_reviews': True,
                        'require_code_owner_reviews': False,
                        'required_approving_review_count': 2,
                    },
                    'restrictions': None,
                    'required_linear_history': {'enabled': True},
                    'allow_force_pushes': {'enabled': False},
                    'allow_deletions': {'enabled': False},
                })
            if method == 'PUT' and url.endswith('/branches/main/protection'):
                return _FakeResp(200, payload or {})
            if method == 'GET' and url.endswith('/rulesets'):
                return _FakeResp(200, [{'id': 42, 'name': bridge.TAG_RULESET_NAME, 'target': 'tag', 'enforcement': 'disabled'}])
            if method == 'PUT' and url.endswith('/rulesets/42'):
                return _FakeResp(200, {'id': 42, 'enforcement': 'active'})
            raise AssertionError(f'Beklenmeyen GitHub API isteği: {method} {url}')

        self._set_sync_env({
            'GITHUB_SYNC_REMOTE_URL': 'https://github.com/anonym-human/karapurcekmahallesi.org.tr.git',
            'GITHUB_SYNC_TOKEN': 'gh' + 'p_' + ('P' * 36),
        })
        with mock.patch.object(bridge, 'urlopen', side_effect=_fake_urlopen):
            res = bridge.sync_github_repo_protection(self.repo_dir, branch='main', dry_run=False)

        self.assertTrue(res['ok'], res)
        self.assertEqual(res['tagProtection'], 'applied')
        bp_put = [p for m, u, p in calls if m == 'PUT' and u.endswith('/branches/main/protection')]
        self.assertEqual(len(bp_put), 1)
        bp_payload = bp_put[0]
        # Mevcut koruma kuralları ve ek status check korunmuş olmalı
        self.assertTrue(bp_payload['enforce_admins'])
        self.assertTrue(bp_payload['required_linear_history'])
        self.assertEqual(bp_payload['required_pull_request_reviews']['required_approving_review_count'], 2)
        self.assertIn('extra-check', bp_payload['required_status_checks']['contexts'])
        self.assertIn('verify', bp_payload['required_status_checks']['contexts'])
        # Ölü kod düzeltmesi: mevcut ruleset PUT /rulesets/42 ile güncellenmiş olmalı
        self.assertTrue(any(m == 'PUT' and u.endswith('/rulesets/42') for m, u, _ in calls))

    def test_build_commit_message_uses_root_dir_param_instead_of_global(self):
        custom_root = os.path.join(self.base, 'custom-ver-root')
        os.makedirs(os.path.join(custom_root, 'js', 'core'), exist_ok=True)
        with open(os.path.join(custom_root, 'js', 'core', 'namespace.js'), 'w', encoding='utf-8') as f:
            f.write("KS.config = { EDITOR_VERSION: 'V1.2.3' };\n")
        msg = gs.build_commit_message(
            custom_root,
            {'added': [], 'modified': ['son-hal/index.html'], 'deleted': []},
            {'son-hal/index.html': 'son-hal/index.html'},
            sync_mode='project',
            root_dir=custom_root,
        )
        self.assertTrue(msg.startswith('V1.2.3'), f'Beklenen V1.2.3 başlığı, alınan: {msg}')

    def test_sync_scope_all_respects_gitignore_and_preserves_exclude_realpaths_on_fast_forward(self):
        self._set_sync_env()
        os.makedirs(os.path.join(self.repo_dir, 'dev_kutuphane'), exist_ok=True)
        os.makedirs(os.path.join(self.repo_dir, 'ozel_deneme'), exist_ok=True)
        os.makedirs(os.path.join(self.repo_dir, 'alt_modul'), exist_ok=True)
        os.makedirs(os.path.join(self.repo_dir, 'kayıtlar'), exist_ok=True)

        with open(os.path.join(self.repo_dir, '.gitignore'), 'w', encoding='utf-8') as f:
            f.write(
                'dev_kutuphane/\n'
                'ozel_deneme/*\n'
                '!ozel_deneme/yayinlanacak.txt\n'
                '!.env\n'
                '!kayıtlar/taslak.json\n'
            )
        with open(os.path.join(self.repo_dir, 'alt_modul', '.gitignore'), 'w', encoding='utf-8') as f:
            f.write('*.localdraft\n')

        _git(self.repo_dir, 'add', '.gitignore', 'alt_modul/.gitignore')
        _git(self.repo_dir, 'commit', '-m', 'chore: gitignore kurallari eklendi')
        _git(self.repo_dir, 'push', 'origin', 'main')

        # Uzak depoda başka makineden gelen bir commit oluştur (fast-forward zorunlu olsun)
        machine_b = os.path.join(self.base, 'ff-machine-b')
        _git(self.base, 'clone', self.bare_dir, machine_b)
        _git(machine_b, 'config', 'user.name', 'Makine B')
        _git(machine_b, 'config', 'user.email', 'b@example.org')
        with open(os.path.join(machine_b, 'uzak_belge.md'), 'w', encoding='utf-8') as f:
            f.write('# Uzaktan Gelen Dosya\n')
        _git(machine_b, 'add', 'uzak_belge.md')
        _git(machine_b, 'commit', '-m', 'docs: uzak belge')
        _git(machine_b, 'push', 'origin', 'main')

        # Yerelde .gitignore tarafından yok sayılan dosyalar, negasyon ile açılan dosya,
        # savunma derinliğiyle engellenecek hassas/artık dosyalar ve source_dir içi log_file hazırla
        with open(os.path.join(self.repo_dir, 'dev_kutuphane', 'yoksay.txt'), 'w', encoding='utf-8') as f:
            f.write('yok sayilmali\n')
        with open(os.path.join(self.repo_dir, 'ozel_deneme', 'dusen.txt'), 'w', encoding='utf-8') as f:
            f.write('yok sayilmali\n')
        with open(os.path.join(self.repo_dir, 'ozel_deneme', 'yayinlanacak.txt'), 'w', encoding='utf-8') as f:
            f.write('negasyon ile dahil\n')
        with open(os.path.join(self.repo_dir, 'alt_modul', 'gecici.localdraft'), 'w', encoding='utf-8') as f:
            f.write('ic ice gitignore\n')
        with open(os.path.join(self.repo_dir, 'alt_modul', 'modul.py'), 'w', encoding='utf-8') as f:
            f.write('# temiz modul\n')
        with open(os.path.join(self.repo_dir, '.env'), 'w', encoding='utf-8') as f:
            f.write('LOCAL_ONLY=123456\n')
        with open(os.path.join(self.repo_dir, 'kayıtlar', 'taslak.json'), 'w', encoding='utf-8') as f:
            f.write('{"taslak": true}\n')
        in_repo_log = os.path.join(self.repo_dir, 'yerel-sync-gunlugu.events')
        with open(in_repo_log, 'w', encoding='utf-8') as f:
            f.write('{"event": "local"}\n')

        with open(os.path.join(self.repo_dir, 'son-hal', 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Fast-Forward Scope All</h1></body></html>\n')

        res = gs.sync_to_github(
            root_dir=self.repo_dir,
            overrides={
                'source_dir': self.repo_dir,
                'work_dir': self.repo_dir,
                'sync_mode': 'project',
                'allow_local_remote': True,
                'log_file': in_repo_log,
            },
            sync_scope='all',
            no_tag=True,
            skip_public_config_sync=True,
        )
        self.assertTrue(res['ok'], res)
        self.assertEqual(res['status'], 'synced')
        self.assertEqual(res['syncScope'], 'all')

        remote_tree = set(_git(self.bare_dir, 'ls-tree', '-r', '--name-only', 'refs/heads/main').splitlines())
        self.assertIn('uzak_belge.md', remote_tree)
        self.assertIn('ozel_deneme/yayinlanacak.txt', remote_tree)
        self.assertIn('alt_modul/modul.py', remote_tree)
        self.assertIn('son-hal/index.html', remote_tree)

        for forbidden in (
            'dev_kutuphane/yoksay.txt',
            'ozel_deneme/dusen.txt',
            'alt_modul/gecici.localdraft',
            '.env',
            'kayıtlar/taslak.json',
            'yerel-sync-gunlugu.events',
        ):
            self.assertNotIn(forbidden, remote_tree, f'Uzak depoya sızmamalıydı: {forbidden}')

        # Yerel diskteki yok sayılan ve hariç tutulan dosyalar silinmemiş olmalı
        self.assertTrue(os.path.isfile(os.path.join(self.repo_dir, 'dev_kutuphane', 'yoksay.txt')))
        self.assertTrue(os.path.isfile(in_repo_log))


if __name__ == '__main__':
    unittest.main()
