"""publish_pipeline.py birim ve entegrasyon testleri (saf stdlib unittest).

Kapsam:
- `_deploy_via_local_copy` OSError yakalama ve `.tmp` temizliği
- `append_changelog_entry` hatasında 4 SSoT sürüm dosyasının `_restore_file_snapshots` ile geri alınması
- `deployOverride` + `files_list=None` disk okuma ve Zero-JS doğrulaması (eksik/boş/ihlal hatası)
- `autoBumpPatchIfNoChangelog=False` ve `publish_mode='content_only'` davranışı
- Sunucu `error`/`skipped` iken Cloudflare Purge atlanması ve sunucu `error` iken GitHub'ın fail-closed durdurulması
- `rsync --delay-updates` argüman doğrulaması ve SSH hata sınıflandırıcı (`Host key verification failed`, passphrase)
- `progress_callback` canlı aşama bildirimleri ve `sync_github_repo_protection` varsayılan ayrıştırması
"""

import fcntl
import json
import os
import subprocess
import tempfile
import unittest
from unittest import mock

import automation_config as ac
import publish_pipeline as pp


def _make_minimal_project(root, version='V9.12.0', auto_bump=True):
    os.makedirs(os.path.join(root, 'js', 'core'), exist_ok=True)
    os.makedirs(os.path.join(root, 'son-hal'), exist_ok=True)

    with open(os.path.join(root, 'Editör.html'), 'w', encoding='utf-8') as f:
        f.write(
            f'<!DOCTYPE html><head><!-- YÜKSEK ÖNCELİKLİ SİSTEM YÖNERGESİ ({version}) -->'
            f'<!-- AKTİF: {version} --><title>Test ({version})</title></head>'
            f'<body><span id="editorVersionBadge">Kamusal Dosya Editörü • {version}</span></body>\n'
        )
    with open(os.path.join(root, 'js', 'core', 'namespace.js'), 'w', encoding='utf-8') as f:
        f.write(
            f'/* YÜKSEK ÖNCELİKLİ SİSTEM YÖNERGESİ ({version}) */\n'
            f'/* Aktif Sürüm: {version} */\n'
            f"KS.config = {{ EDITOR_VERSION: '{version}' }};\n"
        )
    with open(os.path.join(root, 'js', 'core', 'defaults.js'), 'w', encoding='utf-8') as f:
        f.write(f"const DEFAULT_STATE = {{ __editorMeta: {{ version: '{version}' }} }};\n")
    with open(os.path.join(root, 'contract.md'), 'w', encoding='utf-8') as f:
        f.write(f'- **Sürüm:** `{version}`\n"version": "{version}"\n')

    pub_doc = ac.build_tracked_public_document({
        'serverDeploy': {'method': 'none'},
        'cloudflare': {'purgeOnPublish': True, 'autoPurgeOnExport': False},
        'githubSync': {'enabled': False, 'branch': 'main', 'autoTagReleases': True, 'autoSyncOnExport': False},
        'publishOptions': {
            'autoBumpPatchIfNoChangelog': auto_bump,
            'syncRepoProtectionOnPublish': False,
        },
    })
    with open(os.path.join(root, 'otomasyon-ayarlari.json'), 'w', encoding='utf-8') as f:
        json.dump(pub_doc, f, ensure_ascii=False, indent=2)

    with open(os.path.join(root, 'son-hal', 'index.html'), 'w', encoding='utf-8') as f:
        f.write('<!DOCTYPE html><html lang="tr"><body><h1>Karapürçek Mahallesi</h1></body></html>\n')


class TestPublishPipeline(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory(prefix='kpm-test-pp-')
        self.base = self._tmp.name
        self.root = os.path.join(self.base, 'proj')
        os.makedirs(self.root, exist_ok=True)
        self._saved_env = {}
        for k in list(os.environ.keys()):
            if k.startswith(('DEPLOY_', 'CLOUDFLARE_', 'GITHUB_SYNC_', 'SITE_', 'PUBLISH_', 'EDITOR_MAX_REQUEST_MB')):
                self._saved_env[k] = os.environ.pop(k)

    def tearDown(self):
        for k in list(os.environ.keys()):
            if k.startswith(('DEPLOY_', 'CLOUDFLARE_', 'GITHUB_SYNC_', 'SITE_', 'PUBLISH_', 'EDITOR_MAX_REQUEST_MB')):
                os.environ.pop(k, None)
        for k, v in self._saved_env.items():
            os.environ[k] = v
        self._tmp.cleanup()

    def test_deploy_via_local_copy_catches_oserror_and_cleans_tmp(self):
        son_hal = os.path.join(self.base, 'son-hal')
        web_root = os.path.join(self.base, 'webroot')
        os.makedirs(son_hal, exist_ok=True)
        os.makedirs(web_root, exist_ok=True)
        with open(os.path.join(son_hal, 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Test</h1></body></html>')

        with mock.patch.object(os, 'replace', side_effect=PermissionError('Disk salt okunur')):
            res = pp._deploy_via_local_copy(son_hal, web_root)

        self.assertFalse(res['ok'])
        self.assertEqual(res['status'], 'error')
        self.assertIn('izin', res['message'].lower())
        # Geçici .tmp dosyası temizlenmiş olmalı
        leftover_tmps = [fn for fn in os.listdir(web_root) if fn.endswith('.tmp')]
        self.assertEqual(leftover_tmps, [])

    def test_prepare_http_agent_files_loads_from_disk_and_enforces_zero_js(self):
        son_hal = os.path.join(self.base, 'son-hal-disk')
        os.makedirs(son_hal, exist_ok=True)
        # Boş dizin -> kontrollü hata sözlüğü (boş paket gönderilmemeli)
        files_empty, err_empty = pp._prepare_http_agent_files(None, son_hal)
        self.assertIsNone(files_empty)
        self.assertIsNotNone(err_empty)
        self.assertEqual(err_empty['status'], 'error')

        # Temiz HTML -> diskten yüklenip paketlenmeli
        with open(os.path.join(son_hal, 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Karapürçek</h1></body></html>')
        files_ok, err_ok = pp._prepare_http_agent_files(None, son_hal)
        self.assertIsNone(err_ok)
        self.assertEqual(len(files_ok), 1)
        self.assertEqual(files_ok[0]['path'], 'index.html')

        # Zero-JS ihlali olan dosya diskteyse fail-closed engellenmeli
        with open(os.path.join(son_hal, 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html><body><script>x()</script></body></html>')
        files_bad, err_bad = pp._prepare_http_agent_files(None, son_hal)
        self.assertIsNone(files_bad)
        self.assertIsNotNone(err_bad)
        self.assertIn(err_bad['status'], ('secret_blocked', 'error'))

    def test_ssh_rsync_uses_delay_updates_and_classifies_host_key_and_passphrase(self):
        son_hal = os.path.join(self.base, 'son-hal-rsync')
        os.makedirs(son_hal, exist_ok=True)
        with open(os.path.join(son_hal, 'index.html'), 'w', encoding='utf-8') as f:
            f.write('<!DOCTYPE html><html lang="tr"><body><h1>Test</h1></body></html>')

        captured_cmd = []

        def _fake_run(cmd, *args, **kwargs):
            captured_cmd.extend(cmd)
            return subprocess.CompletedProcess(cmd, 0, 'sent 10 bytes', '')

        cfg = {
            'sshUser': 'yayinci',
            'sshHost': 'example.org',
            'sshPort': 22,
            'webRoot': '/var/www/karapurcekmahallesi.org.tr/html',
            'sshKeyPath': '',
            'sshKnownHosts': '',
            'targetHint': 'yayinci@example.org',
        }
        with mock.patch.object(pp.shutil, 'which', return_value='/usr/bin/rsync'), \
                mock.patch.object(subprocess, 'run', side_effect=_fake_run):
            res = pp._deploy_via_ssh_rsync(son_hal, cfg)

        self.assertTrue(res['ok'], res)
        self.assertIn('--delay-updates', captured_cmd)

        code_hk, msg_hk = pp.classify_ssh_rsync_error('Host key verification failed.', 255, cfg)
        self.assertEqual(code_hk, 'host_key_failed')
        self.assertIn('ssh-keygen', msg_hk)

        code_pp, msg_pp = pp.classify_ssh_rsync_error('Enter passphrase for key /tmp/id_ed25519:', 255, cfg)
        self.assertEqual(code_pp, 'ssh_passphrase_required')
        self.assertIn('ssh-add', msg_pp)

    def test_auto_bump_false_prevents_patch_bump_in_status_and_pipeline(self):
        _make_minimal_project(self.root, version='V9.12.0', auto_bump=False)
        status = pp.get_publish_pipeline_status(root_dir=self.root)
        self.assertEqual(status['currentVersion'], 'V9.12.0')
        self.assertEqual(status['nextPublishVersion'], 'V9.12.0')
        self.assertFalse(status['autoBumpPatchIfNoChangelog'])

    def test_server_error_skips_cloudflare_and_halts_github_fail_closed(self):
        _make_minimal_project(self.root, version='V9.12.0', auto_bump=True)
        os.environ['DEPLOY_METHOD'] = 'local_copy'
        os.environ['DEPLOY_LOCAL_WEB_ROOT'] = os.path.join(self.base, 'target-webroot')
        os.environ['GITHUB_SYNC_ENABLED'] = 'true'

        with mock.patch.object(pp, 'preflight_github_sync', return_value={'ok': True, 'status': 'ok', 'configured': True}), \
                mock.patch.object(pp, '_deploy_via_local_copy', return_value={
                    'ok': False, 'status': 'error', 'mode': 'local_copy', 'message': 'Yapay sunucu hatası',
                }), mock.patch.object(pp, 'cf_purge_everything') as mock_cf, \
                mock.patch.object(pp, 'sync_to_github') as mock_gh:
            res = pp.run_full_publish_pipeline(
                root_dir=self.root,
                son_hal_dir=os.path.join(self.root, 'son-hal'),
                files_list=None,
                dry_run=False,
            )

        mock_cf.assert_not_called()
        mock_gh.assert_not_called()
        self.assertEqual(res['stages']['server']['status'], 'error')
        self.assertEqual(res['stages']['cloudflare']['status'], 'skipped')
        self.assertEqual(res['stages']['cloudflare'].get('blockedBy'), 'server_not_deployed')
        self.assertEqual(res['stages']['github']['status'], 'skipped')
        self.assertEqual(res['stages']['github'].get('blockedBy'), 'server_error')
        # Sürüm çapaları artırılmamış olmalı
        self.assertEqual(pp.detect_project_version(self.root), 'V9.12.0')

    def test_server_skipped_skips_cloudflare_purge(self):
        _make_minimal_project(self.root, version='V9.12.0', auto_bump=True)
        with mock.patch.object(pp, 'cf_purge_everything') as mock_cf:
            res = pp.run_full_publish_pipeline(
                root_dir=self.root,
                son_hal_dir=os.path.join(self.root, 'son-hal'),
                files_list=None,
                skip_github_sync=True,
                dry_run=False,
            )
        mock_cf.assert_not_called()
        self.assertEqual(res['stages']['server']['status'], 'skipped')
        self.assertEqual(res['stages']['cloudflare']['status'], 'skipped')

    def test_changelog_append_failure_rolls_back_all_4_ssot_version_files(self):
        _make_minimal_project(self.root, version='V9.12.0', auto_bump=True)
        web_root = os.path.join(self.base, 'ok-webroot')
        os.makedirs(web_root, exist_ok=True)
        os.environ['DEPLOY_METHOD'] = 'local_copy'
        os.environ['DEPLOY_LOCAL_WEB_ROOT'] = web_root
        os.environ['GITHUB_SYNC_ENABLED'] = 'true'

        def _fake_sync(**kwargs):
            hook = kwargs.get('before_commit_hook')
            self.assertIsNotNone(hook)
            hook_res = hook({
                'stagedChanges': {'added': [], 'modified': ['son-hal/index.html'], 'deleted': []},
                'unsyncedEntries': [],
                'totalChanges': 1,
            })
            self.assertFalse(hook_res.get('ok'))
            return {
                'ok': False,
                'status': 'error',
                'configured': True,
                'message': hook_res.get('message', 'hook hatası'),
            }

        with mock.patch.object(pp, 'preflight_github_sync', return_value={'ok': True, 'status': 'ok', 'configured': True}), \
                mock.patch.object(pp, 'append_changelog_entry', side_effect=TimeoutError('Kilit zaman aşımı')), \
                mock.patch.object(pp, 'sync_to_github', side_effect=_fake_sync), \
                mock.patch.object(pp, 'load_github_sync_config', return_value={
                    'enabled': True, 'configured': True, 'branch': 'main', 'sync_mode': 'project',
                    'lock_file': os.path.join(self.base, 'gh.lock'), 'lock_timeout': 5,
                    'changelog_file': os.path.join(self.root, 'DEGISIKLIKLER.md'),
                    'archive_dir': os.path.join(self.root, 'Arşiv', 'Değişiklikler'),
                    'max_changelog_bytes': 102400,
                }):
            res = pp.run_full_publish_pipeline(
                root_dir=self.root,
                son_hal_dir=os.path.join(self.root, 'son-hal'),
                files_list=None,
                skip_cloudflare_purge=True,
                dry_run=False,
            )

        self.assertEqual(res['stages']['github']['status'], 'error')
        # Tüm 4 SSoT dosyası V9.12.0 değerine geri alınmış olmalı (V9.12.1 olarak kalmamalı!)
        ver_check = pp.verify_project_version_anchors(self.root)
        self.assertTrue(ver_check['ok'], ver_check)
        self.assertEqual(ver_check['version'], 'V9.12.0')

    def test_content_only_mode_skips_bump_and_tags_and_emits_progress_events(self):
        _make_minimal_project(self.root, version='V9.12.0', auto_bump=True)
        web_root = os.path.join(self.base, 'content-webroot')
        os.makedirs(web_root, exist_ok=True)
        os.environ['DEPLOY_METHOD'] = 'local_copy'
        os.environ['DEPLOY_LOCAL_WEB_ROOT'] = web_root

        events = []
        # Rutin yayın hattından sync_github_repo_protection tamamen ayrıştırılmış olmalı
        self.assertFalse(hasattr(pp, 'sync_github_repo_protection'))
        res = pp.run_full_publish_pipeline(
            root_dir=self.root,
            son_hal_dir=os.path.join(self.root, 'son-hal'),
            files_list=None,
            skip_cloudflare_purge=True,
            skip_github_sync=True,
            publish_mode='content_only',
            progress_callback=events.append,
        )

        self.assertTrue(res['ok'], res)
        self.assertEqual(res['publishMode'], 'content_only')
        self.assertEqual(res['version'], 'V9.12.0')
        stages_seen = {e.get('stage') for e in events}
        self.assertTrue({'config', 'build', 'server', 'cloudflare', 'github'}.issubset(stages_seen))

    def test_zero_js_violation_blocks_build_stage(self):
        _make_minimal_project(self.root, version='V9.12.0')
        bad_files = [{'path': 'index.html', 'content': '<html><body><script>bad()</script></body></html>'}]

        def _write_fn(flist):
            pp.validate_son_hal_bundle(flist)
            return ['index.html']

        res = pp.run_full_publish_pipeline(
            root_dir=self.root,
            son_hal_dir=os.path.join(self.root, 'son-hal'),
            files_list=bad_files,
            write_son_hal_fn=_write_fn,
            skip_server_deploy=True,
            skip_cloudflare_purge=True,
            skip_github_sync=True,
        )
        self.assertFalse(res['ok'])
        self.assertEqual(res['stages']['build']['status'], 'error')

    def test_github_preflight_failure_aborts_before_server_and_cloudflare(self):
        _make_minimal_project(self.root, version='V9.12.0', auto_bump=True)
        web_root = os.path.join(self.base, 'preflight-webroot')
        os.makedirs(web_root, exist_ok=True)
        os.environ['DEPLOY_METHOD'] = 'local_copy'
        os.environ['DEPLOY_LOCAL_WEB_ROOT'] = web_root
        os.environ['GITHUB_SYNC_ENABLED'] = 'true'

        with mock.patch.object(pp, 'load_github_sync_config', return_value={
            'enabled': True, 'configured': True, 'branch': 'main', 'sync_mode': 'project',
            'lock_file': os.path.join(self.base, 'pf.lock'), 'lock_timeout': 5,
            'changelog_file': os.path.join(self.root, 'DEGISIKLIKLER.md'),
            'archive_dir': os.path.join(self.root, 'Arşiv', 'Değişiklikler'),
            'max_changelog_bytes': 102400,
        }), mock.patch.object(pp, 'preflight_github_sync', return_value={
            'ok': False,
            'status': 'conflict',
            'errorCode': 'remote_url_mismatch',
            'message': 'Uzak depo URL uyuşmazlığı tespit edildi.',
        }), mock.patch.object(pp, '_deploy_via_local_copy') as mock_srv, \
                mock.patch.object(pp, 'cf_purge_everything') as mock_cf, \
                mock.patch.object(pp, 'sync_to_github') as mock_gh:
            res = pp.run_full_publish_pipeline(
                root_dir=self.root,
                son_hal_dir=os.path.join(self.root, 'son-hal'),
                files_list=None,
                dry_run=False,
            )

        self.assertFalse(res['ok'])
        self.assertEqual(res.get('errorCode'), 'remote_url_mismatch')
        self.assertEqual(res['stages']['server']['blockedBy'], 'github_preflight')
        self.assertEqual(res['stages']['cloudflare']['blockedBy'], 'github_preflight')
        mock_srv.assert_not_called()
        mock_cf.assert_not_called()
        mock_gh.assert_not_called()

    def test_single_cross_process_file_lock_blocks_concurrent_publish(self):
        _make_minimal_project(self.root, version='V9.12.0')
        lock_file = os.path.join(self.base, 'busy.lock')
        os.environ['GITHUB_SYNC_LOCK_FILE'] = lock_file
        os.environ['GITHUB_SYNC_LOCK_TIMEOUT'] = '1'

        fd = os.open(lock_file, os.O_CREAT | os.O_RDWR, 0o600)
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            res = pp.run_full_publish_pipeline(
                root_dir=self.root,
                son_hal_dir=os.path.join(self.root, 'son-hal'),
                files_list=None,
                skip_server_deploy=True,
                skip_cloudflare_purge=True,
                skip_github_sync=True,
                dry_run=False,
            )
            self.assertFalse(res['ok'])
            self.assertTrue(res.get('busy'))
            self.assertEqual(res.get('errorCode'), 'lock_timeout')
        finally:
            fcntl.flock(fd, fcntl.LOCK_UN)
            os.close(fd)

    def test_tag_push_failure_marks_overall_partial_preserves_pushed_version_and_exits_nonzero(self):
        _make_minimal_project(self.root, version='V9.12.0', auto_bump=True)
        web_root = os.path.join(self.base, 'partial-webroot')
        os.makedirs(web_root, exist_ok=True)
        os.environ['DEPLOY_METHOD'] = 'local_copy'
        os.environ['DEPLOY_LOCAL_WEB_ROOT'] = web_root
        os.environ['GITHUB_SYNC_ENABLED'] = 'true'

        def _fake_partial_sync(**kwargs):
            hook = kwargs.get('before_commit_hook')
            if hook:
                hook_res = hook({
                    'stagedChanges': {'added': [], 'modified': ['son-hal/index.html'], 'deleted': []},
                    'unsyncedEntries': [],
                    'totalChanges': 1,
                })
                self.assertTrue(hook_res.get('ok'), hook_res)
            return {
                'ok': False,
                'status': 'partial',
                'errorCode': 'tag_push_failed',
                'configured': True,
                'commitPushed': True,
                'commitHash': 'abc1234',
                'commitSubject': 'V9.12.1 — test',
                'tagName': 'v9.12.1',
                'tagStatus': 'error',
                'tagOk': False,
                'tagMessage': 'Etiket push reddedildi.',
                'pushedTags': [],
                'message': 'Commit gönderildi ancak etiket gönderilemedi.',
            }

        with mock.patch.object(pp, 'load_github_sync_config', return_value={
            'enabled': True, 'configured': True, 'branch': 'main', 'sync_mode': 'project',
            'lock_file': os.path.join(self.base, 'part.lock'), 'lock_timeout': 5,
            'changelog_file': os.path.join(self.root, 'DEGISIKLIKLER.md'),
            'archive_dir': os.path.join(self.root, 'Arşiv', 'Değişiklikler'),
            'max_changelog_bytes': 102400,
        }), mock.patch.object(pp, 'preflight_github_sync', return_value={'ok': True, 'status': 'ok', 'configured': True}), \
                mock.patch.object(pp, 'sync_to_github', side_effect=_fake_partial_sync):
            res = pp.run_full_publish_pipeline(
                root_dir=self.root,
                son_hal_dir=os.path.join(self.root, 'son-hal'),
                files_list=None,
                skip_cloudflare_purge=True,
                dry_run=False,
            )

        self.assertEqual(res['overallStatus'], 'partial')
        self.assertFalse(res['tagOk'])
        self.assertIn('KISMİ UYARI', res['message'])
        # Commit zaten uzak depoya gittiği için 4 SSoT dosyası V9.12.1 olarak korunmalı (geri alınmamalı)
        self.assertEqual(pp.detect_project_version(self.root), 'V9.12.1')

        with mock.patch.object(pp, 'run_full_publish_pipeline', return_value=res):
            rc = pp.main(['--github-only'])
        self.assertEqual(rc, pp.EXIT_PARTIAL)

    def test_one_click_publish_e2e_single_scan_deploy_cf_and_bare_git_tag(self):
        # Gerçek yerel bare repo + local_copy sunucu + sahte Cloudflare API ile uçtan uca tek tıkla yayın
        bare_dir = os.path.join(self.base, 'e2e-remote.git')
        os.makedirs(bare_dir, exist_ok=True)
        web_root = os.path.join(self.base, 'e2e-webroot')
        os.makedirs(web_root, exist_ok=True)

        def _g(cwd, *args):
            return subprocess.run(
                ['git', '-C', cwd, *args],
                capture_output=True, text=True, check=True,
                env={
                    'PATH': os.environ.get('PATH', '/usr/local/bin:/usr/bin:/bin'),
                    'LANG': 'C.UTF-8', 'LC_ALL': 'C.UTF-8',
                    'GIT_AUTHOR_NAME': 'Test', 'GIT_AUTHOR_EMAIL': 'test@example.org',
                    'GIT_COMMITTER_NAME': 'Test', 'GIT_COMMITTER_EMAIL': 'test@example.org',
                },
            ).stdout.strip()

        _make_minimal_project(self.root, version='V9.12.0', auto_bump=True)
        _g(bare_dir, 'init', '--bare', '-b', 'main')
        _g(self.root, 'init', '-b', 'main')
        _g(self.root, 'remote', 'add', 'origin', bare_dir)
        _g(self.root, 'add', '.')
        _g(self.root, 'commit', '-m', 'chore: e2e baslangic')
        _g(self.root, 'push', '-u', 'origin', 'main')

        os.environ['DEPLOY_METHOD'] = 'local_copy'
        os.environ['DEPLOY_LOCAL_WEB_ROOT'] = web_root
        os.environ['GITHUB_SYNC_ENABLED'] = 'true'
        os.environ['GITHUB_SYNC_MODE'] = 'project'
        os.environ['GITHUB_SYNC_ALLOW_LOCAL_REMOTE'] = 'true'
        os.environ['GITHUB_SYNC_REMOTE_URL'] = bare_dir
        os.environ['GITHUB_SYNC_BRANCH'] = 'main'
        os.environ['GITHUB_SYNC_LOCK_FILE'] = os.path.join(self.base, 'e2e.lock')
        os.environ['GITHUB_SYNC_LOG_FILE'] = os.path.join(self.base, 'e2e.jsonl')

        new_files = [{
            'path': 'index.html',
            'content': '<!DOCTYPE html><html lang="tr"><body><h1>Karapürçek E2E Yayın</h1></body></html>',
        }]

        validate_calls = []
        orig_validate = pp.validate_son_hal_bundle

        def _counting_validate(*args, **kwargs):
            validate_calls.append(1)
            return orig_validate(*args, **kwargs)

        def _write_son_hal(flist, prevalidated=None):
            validated = prevalidated if prevalidated is not None else pp.validate_son_hal_bundle(flist)
            out_paths = []
            for rel, raw in validated:
                dst = os.path.join(self.root, 'son-hal', *rel.split('/'))
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                with open(dst, 'wb') as f:
                    f.write(raw)
                out_paths.append(rel)
            return out_paths

        with mock.patch.object(pp, 'validate_son_hal_bundle', side_effect=_counting_validate), \
                mock.patch.object(pp, 'load_cloudflare_config', return_value={
                    'configured': True, 'purge_on_publish': True, 'auto_purge_on_export': False,
                    'zone_id': 'a' * 32, 'api_token': 'b' * 32,
                }), mock.patch.object(pp, 'cf_purge_everything', return_value={
                    'ok': True, 'status': 'purged', 'configured': True, 'message': 'Temizlendi',
                }) as mock_cf:
            res = pp.run_full_publish_pipeline(
                root_dir=self.root,
                son_hal_dir=os.path.join(self.root, 'son-hal'),
                files_list=new_files,
                write_son_hal_fn=_write_son_hal,
                github_overrides={'allow_local_remote': True},
                dry_run=False,
            )

        self.assertTrue(res['ok'], res)
        self.assertEqual(res['overallStatus'], 'success', res)
        self.assertEqual(res['version'], 'V9.12.1')
        self.assertEqual(res['stages']['server']['status'], 'deployed')
        self.assertEqual(res['stages']['cloudflare']['status'], 'purged')
        self.assertEqual(res['stages']['github']['status'], 'synced')
        self.assertTrue(res['tagOk'])
        mock_cf.assert_called_once()
        # Tekil tarama doğrulaması: paket doğrulama yalnızca 1 kez çalıştırılmalı
        self.assertEqual(len(validate_calls), 1)
        # Canlı webroot dosyası ve uzak bare Git etiketi (v9.12.1) fiilen oluşmuş olmalı
        with open(os.path.join(web_root, 'index.html'), 'r', encoding='utf-8') as f:
            self.assertIn('Karapürçek E2E Yayın', f.read())
        remote_tags = _g(bare_dir, 'tag', '-l')
        self.assertIn('v9.12.1', remote_tags)

    def test_one_click_publish_defaults_to_sync_scope_all_and_includes_dirty_sources(self):
        # Tek tık yayın varsayılanı (sync_scope='all'), kirli kaynak/dosya değişikliklerini
        # terminale yönlendirmeden aynı tek tık akışıyla GitHub'a senkronize etmelidir.
        bare_dir = os.path.join(self.base, 'scope-all-remote.git')
        os.makedirs(bare_dir, exist_ok=True)
        web_root = os.path.join(self.base, 'scope-all-webroot')
        os.makedirs(web_root, exist_ok=True)

        def _g(cwd, *args):
            return subprocess.run(
                ['git', '-C', cwd, *args],
                capture_output=True, text=True, check=True,
                env={
                    'PATH': os.environ.get('PATH', '/usr/local/bin:/usr/bin:/bin'),
                    'LANG': 'C.UTF-8', 'LC_ALL': 'C.UTF-8',
                    'GIT_AUTHOR_NAME': 'Test', 'GIT_AUTHOR_EMAIL': 'test@example.org',
                    'GIT_COMMITTER_NAME': 'Test', 'GIT_COMMITTER_EMAIL': 'test@example.org',
                },
            ).stdout.strip()

        _make_minimal_project(self.root, version='V9.13.0', auto_bump=True)
        os.makedirs(os.path.join(self.root, 'js', 'tabs'), exist_ok=True)
        with open(os.path.join(self.root, 'js', 'tabs', 'tab-publish.js'), 'w', encoding='utf-8') as f:
            f.write('// ilk surum\n')

        _g(bare_dir, 'init', '--bare', '-b', 'main')
        _g(self.root, 'init', '-b', 'main')
        _g(self.root, 'remote', 'add', 'origin', bare_dir)
        _g(self.root, 'add', '.')
        _g(self.root, 'commit', '-m', 'chore: scope all baslangic')
        _g(self.root, 'push', '-u', 'origin', 'main')

        # Hem 4 SSoT dosyasından birinde hem de diğer kaynak dosyasında commit edilmemiş değişiklik olsun
        with open(os.path.join(self.root, 'Editör.html'), 'a', encoding='utf-8') as f:
            f.write('<!-- yeni ui iyilestirmesi -->\n')
        with open(os.path.join(self.root, 'js', 'tabs', 'tab-publish.js'), 'w', encoding='utf-8') as f:
            f.write('// guncel tek tik syncScope all\n')

        os.environ['DEPLOY_METHOD'] = 'local_copy'
        os.environ['DEPLOY_LOCAL_WEB_ROOT'] = web_root
        os.environ['GITHUB_SYNC_ENABLED'] = 'true'
        os.environ['GITHUB_SYNC_MODE'] = 'project'
        os.environ['GITHUB_SYNC_ALLOW_LOCAL_REMOTE'] = 'true'
        os.environ['GITHUB_SYNC_REMOTE_URL'] = bare_dir
        os.environ['GITHUB_SYNC_BRANCH'] = 'main'
        os.environ['GITHUB_SYNC_LOCK_FILE'] = os.path.join(self.base, 'scope-all.lock')
        os.environ['GITHUB_SYNC_LOG_FILE'] = os.path.join(self.base, 'scope-all.jsonl')

        new_files = [{
            'path': 'index.html',
            'content': '<!DOCTYPE html><html lang="tr"><body><h1>Karapürçek Tam Kapsam</h1></body></html>',
        }]

        def _write_son_hal(flist, prevalidated=None):
            validated = prevalidated if prevalidated is not None else pp.validate_son_hal_bundle(flist)
            out_paths = []
            for rel, raw in validated:
                dst = os.path.join(self.root, 'son-hal', *rel.split('/'))
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                with open(dst, 'wb') as f:
                    f.write(raw)
                out_paths.append(rel)
            return out_paths

        res = pp.run_full_publish_pipeline(
            root_dir=self.root,
            son_hal_dir=os.path.join(self.root, 'son-hal'),
            files_list=new_files,
            write_son_hal_fn=_write_son_hal,
            github_overrides={'allow_local_remote': True},
            skip_cloudflare_purge=True,
            dry_run=False,
        )

        self.assertTrue(res['ok'], res)
        self.assertEqual(res['overallStatus'], 'success', res)
        self.assertEqual(res['syncScope'], 'all')
        self.assertEqual(res['stages']['github']['status'], 'synced')
        self.assertEqual(res['stages']['github']['syncScope'], 'all')
        self.assertEqual(res['preservedLocalCount'], 0)
        # Uzak bare depoda hem son-hal/index.html hem de güncellenen tab-publish.js mevcut olmalı
        remote_tab = _g(bare_dir, 'show', 'refs/heads/main:js/tabs/tab-publish.js')
        self.assertIn('guncel tek tik syncScope all', remote_tab)


if __name__ == '__main__':
    unittest.main()
