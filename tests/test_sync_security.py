"""sync_security.py birim testleri (saf Python stdlib unittest).

Kapsam:
- Sır örüntüsü taraması ve çalışma zamanı parmak izi tespiti
- `kayıtlar/` ve hassas dosyaların dışlanması
- Zero-JS HTML/SVG denetimi (`<script>`, `on*`, `javascript:`, `srcdoc`, `<object>`, `<meta refresh>`)
- `validate_son_hal_bundle` paket doğrulaması
"""

import os
import subprocess
import tempfile
import unittest
from unittest import mock

import automation_config as ac
import github_sync as gs
import sync_security as sec


def _git_run(cwd, *args):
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


class TestSyncSecurity(unittest.TestCase):
    def test_scan_text_detects_patterns_and_runtime_fingerprints(self):
        synth_gh = 'gh' + 'p_' + ('B' * 36)
        hits = sec.scan_text_for_secrets(f'val = "{synth_gh}"', relpath='demo.txt')
        self.assertTrue(any(h['rule'] == 'RULE_GITHUB_TOKEN' for h in hits))

        synth_pem = '-----BEGIN ' + 'OPENSSH PRIVATE KEY-----\nabc\n-----END ' + 'OPENSSH PRIVATE KEY-----'
        hits_pem = sec.scan_text_for_secrets(synth_pem, relpath='key.txt')
        self.assertTrue(any(h['rule'] == 'RULE_PRIVATE_KEY' for h in hits_pem))

        synth_runtime = 'custom_runtime_' + ('R' * 12)
        hits_rt = sec.scan_text_for_secrets(
            f'log output {synth_runtime} done',
            relpath='note.txt',
            runtime_secrets=[synth_runtime],
        )
        self.assertTrue(any(h['rule'] == 'RULE_RUNTIME_SECRET_LEAK' for h in hits_rt))

    def test_sensitive_and_runtime_artifact_paths_classified(self):
        self.assertIsNotNone(sec.check_sensitive_path('otomasyon-ayarlari.yerel.json'))
        self.assertIsNotNone(sec.check_sensitive_path('.env'))
        self.assertIsNone(sec.check_sensitive_path('.env.example'))
        self.assertIsNone(sec.check_sensitive_path('deploy/debian13/github-sync.env.example'))
        self.assertTrue(sec.is_runtime_artifact_relpath('kayıtlar/kayit_2026-01-01_10-00-00.json'))
        self.assertTrue(sec.is_runtime_artifact_relpath('__pycache__/baslat.cpython-312.pyc'))

    def test_zero_js_audit_blocks_scripts_handlers_and_active_vectors(self):
        clean_html = (
            '<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8">'
            '<title>Karapürçek Mahallesi</title></head>'
            '<body><main><h1>Karapürçek Mahallesi</h1>'
            '<details><summary>Detay</summary><p>Saf HTML5.</p></details>'
            '</main></body></html>'
        )
        self.assertEqual(sec.audit_zero_js_content(clean_html), [])

        vectors = [
            '<html><body><script>alert(1)</script></body></html>',
            '<html><body><button onclick="x()">Tık</button></body></html>',
            '<html><body><a href="javascript:void(0)">Link</a></body></html>',
            '<html><body><iframe srcdoc="<p>x</p>"></iframe></body></html>',
            '<html><head><meta http-equiv="refresh" content="0;url=javascript:alert(1)"></head></html>',
            '<html><body><object data="x.swf"></object></body></html>',
        ]
        for bad_html in vectors:
            hits = sec.audit_zero_js_content(bad_html)
            self.assertGreater(len(hits), 0, f'Beklenen Zero-JS ihlali yakalanmadı: {bad_html}')

    def test_validate_son_hal_bundle_accepts_clean_and_rejects_js(self):
        good_files = [
            {
                'path': 'index.html',
                'content': '<!DOCTYPE html><html lang="tr"><body><h1>Karapürçek Mahallesi</h1></body></html>',
            },
            {
                'path': 'assets/site.css',
                'content': 'body{color:#111;}',
            },
        ]
        validated = sec.validate_son_hal_bundle(good_files)
        paths = [rel for rel, _ in validated]
        self.assertIn('index.html', paths)
        self.assertIn('assets/site.css', paths)

        bad_files = list(good_files) + [{'path': 'assets/app.js', 'content': 'console.log(1);'}]
        with self.assertRaises(ValueError):
            sec.validate_son_hal_bundle(bad_files)

    def test_is_placeholder_value_does_not_misclassify_real_secrets_with_xxx_or_angle(self):
        true_placeholders = [
            '',
            '   ',
            '<TOKEN>',
            '<kullanici>',
            'xxxx',
            'xxxxxxxx',
            'xxxx-xxxx',
            'your_api_token_here',
            'buraya_yaz_token',
            'ornek_deger',
            'changeme',
            'git@github.com:<kullanici>/<depo>.git',
            'https://github.com/<org>/<repo>.git',
        ]
        for ph in true_placeholders:
            self.assertTrue(sec.is_placeholder_value(ph), f'Yer tutucu olarak tanınmalıydı: {ph!r}')

        real_secrets = [
            'gh' + 'p_' + 'abC123xxxDef45678901234567890123456',
            'P@ss<w0rd!9876543210',
            'cf_live_xxx_9876543210abcdef12345678',
            'prod_degistir_key_9876543210xyz',
            'token_with_kullanici_inside_9876543',
            'secret<angle>value_9876543210',
        ]
        for secret in real_secrets:
            self.assertFalse(sec.is_placeholder_value(secret), f'Gerçek sır yer tutucu sayılmamalıydı: {secret!r}')

        # Gerçek `xxx` ve `<` içeren sırlar runtime sızıntı taramasından muaf olmamalı
        with tempfile.TemporaryDirectory(prefix='kpm-sec-ph-') as tmp:
            pub_doc = ac.build_tracked_public_document({})
            with open(os.path.join(tmp, 'otomasyon-ayarlari.json'), 'w', encoding='utf-8') as f:
                import json
                json.dump(pub_doc, f, ensure_ascii=False, indent=2)
            inj = ac.inject_local_sensitive_values(
                root_dir=tmp,
                updates={
                    'cloudflare': {'apiToken': real_secrets[2]},
                    'githubSync': {'token': real_secrets[0]},
                    'serverDeploy': {'deployToken': real_secrets[1]},
                },
            )
            self.assertTrue(inj['ok'], inj)
            runtime_vals = ac.collect_runtime_secret_values(root_dir=tmp)
            self.assertIn(real_secrets[0], runtime_vals)
            self.assertIn(real_secrets[1], runtime_vals)
            self.assertIn(real_secrets[2], runtime_vals)
            hits = sec.scan_text_for_secrets(
                f'leak={real_secrets[1]}',
                relpath='note.txt',
                runtime_secrets=runtime_vals,
            )
            self.assertTrue(any(h['rule'] == 'RULE_RUNTIME_SECRET_LEAK' for h in hits))

    def test_pre_push_catches_intermediate_commit_secret_deleted_before_head(self):
        with tempfile.TemporaryDirectory(prefix='kpm-sec-prepush-') as tmp:
            bare = os.path.join(tmp, 'bare.git')
            repo = os.path.join(tmp, 'repo')
            os.makedirs(bare)
            os.makedirs(repo)
            _git_run(bare, 'init', '--bare', '-b', 'main')
            _git_run(repo, 'init', '-b', 'main')
            _git_run(repo, 'remote', 'add', 'origin', bare)

            note_path = os.path.join(repo, 'not.txt')
            with open(note_path, 'w', encoding='utf-8') as f:
                f.write('temiz baslangic\n')
            _git_run(repo, 'add', '.')
            _git_run(repo, 'commit', '-m', 'chore: ilk temiz commit')
            _git_run(repo, 'push', '-u', 'origin', 'main')
            base_sha = _git_run(repo, 'rev-parse', 'HEAD')

            # Ara commit'te gerçekçi bir sır ekleyip sonraki commit'te sil
            synth_secret = 'gh' + 'p_' + ('Z' * 36)
            with open(note_path, 'w', encoding='utf-8') as f:
                f.write(f'gecici={synth_secret}\n')
            _git_run(repo, 'add', 'not.txt')
            _git_run(repo, 'commit', '-m', 'chore: ara commit')

            with open(note_path, 'w', encoding='utf-8') as f:
                f.write('temiz son hal\n')
            _git_run(repo, 'add', 'not.txt')
            _git_run(repo, 'commit', '-m', 'chore: sir temizlendi')
            head_sha = _git_run(repo, 'rev-parse', 'HEAD')

            # HEAD çalışma ağacı temiz olsa bile pre-push tüm commit aralığında ara sızıntıyı yakalamalı
            rc = gs._run_hook_scan(
                repo,
                'pre-push',
                sync_mode='project',
                raw_stdin=f'refs/heads/main {head_sha} refs/heads/main {base_sha}\n',
            )
            self.assertEqual(rc, gs.EXIT_SECRET_BLOCKED)
            range_findings = sec.scan_commit_range(
                repo,
                ref_updates=[('refs/heads/main', head_sha, 'refs/heads/main', base_sha)],
                sync_mode='project',
            )
            self.assertTrue(any(f.get('rule') == 'RULE_GITHUB_TOKEN' for f in range_findings))

    def test_commit_msg_hook_blocks_secrets_and_ignores_comments_and_scissors(self):
        with tempfile.TemporaryDirectory(prefix='kpm-sec-cmsg-') as tmp:
            msg_file = os.path.join(tmp, 'COMMIT_EDITMSG')
            synth_secret = 'gh' + 'p_' + ('M' * 36)
            # Yorum ve makas (scissors) altındaki metin engellenmemeli
            with open(msg_file, 'w', encoding='utf-8') as f:
                f.write(
                    'V9.13.0 — Karapürçek temiz commit\n\n'
                    f'# yorum satiri {synth_secret}\n'
                    '# ------------------------ >8 ------------------------\n'
                    f'+{synth_secret}\n'
                )
            rc_ok = gs._run_commit_msg_hook_scan(tmp, msg_file)
            self.assertEqual(rc_ok, gs.EXIT_OK)

            # Aktif mesaj satırında sır, yerel LAN IP veya yerel dosya yolu engellenmeli
            synth_lan_ip = '.'.join(('192', '168', '1', '42'))
            for bad_line in (
                f'V9.13.0 — token {synth_secret}',
                f'V9.13.0 — sunucu {synth_lan_ip} güncellendi',
                'V9.13.0 — /home/kullanici/proje dosya yolu',
            ):
                with open(msg_file, 'w', encoding='utf-8') as f:
                    f.write(bad_line + '\n')
                rc_bad = gs._run_commit_msg_hook_scan(tmp, msg_file)
                self.assertEqual(rc_bad, gs.EXIT_SECRET_BLOCKED, f'Commit mesajı engellenmeliydi: {bad_line}')

    def test_detect_dirty_non_version_anchor_changes(self):
        with tempfile.TemporaryDirectory(prefix='kpm-sec-veranchor-') as tmp:
            _git_run(tmp, 'init', '-b', 'main')
            os.makedirs(os.path.join(tmp, 'js', 'core'), exist_ok=True)
            with open(os.path.join(tmp, 'Editör.html'), 'w', encoding='utf-8') as f:
                f.write(
                    '<!-- YÜKSEK ÖNCELİKLİ SİSTEM YÖNERGESİ (V9.12.0) -->\n'
                    '<!-- AKTİF: V9.12.0 -->\n'
                    '<title>Test (V9.12.0)</title>\n'
                    '<span id="editorVersionBadge">Kamusal Dosya Editörü • V9.12.0</span>\n'
                )
            with open(os.path.join(tmp, 'js', 'core', 'namespace.js'), 'w', encoding='utf-8') as f:
                f.write("/* YÜKSEK ÖNCELİKLİ SİSTEM YÖNERGESİ (V9.12.0) */\nKS.config = { EDITOR_VERSION: 'V9.12.0' };\n")
            with open(os.path.join(tmp, 'js', 'core', 'defaults.js'), 'w', encoding='utf-8') as f:
                f.write("const DEFAULT_STATE = { __editorMeta: { version: 'V9.12.0' } };\n")
            with open(os.path.join(tmp, 'contract.md'), 'w', encoding='utf-8') as f:
                f.write('- **Sürüm:** `V9.12.0`\n"version": "V9.12.0"\n')
            _git_run(tmp, 'add', '.')
            _git_run(tmp, 'commit', '-m', 'chore: base')

            # Yalnızca sürüm çapaları değiştiyse temiz dönmeli
            for rel in ('Editör.html', 'js/core/namespace.js', 'js/core/defaults.js', 'contract.md'):
                fp = os.path.join(tmp, *rel.split('/'))
                with open(fp, 'r', encoding='utf-8') as f:
                    txt = f.read()
                with open(fp, 'w', encoding='utf-8') as f:
                    f.write(txt.replace('V9.12.0', 'V9.12.1'))
            self.assertEqual(sec.detect_dirty_non_version_anchor_changes(tmp), [])

            # Gerçek uygulama kodu değişikliği eklendiğinde fail-closed yakalanmalı
            with open(os.path.join(tmp, 'Editör.html'), 'a', encoding='utf-8') as f:
                f.write('<div>yarim ozellik</div>\n')
            dirty = sec.detect_dirty_non_version_anchor_changes(tmp)
            self.assertIn('Editör.html', dirty)

    def test_stream_git_blobs_batch_reuses_verified_oids_cache(self):
        with tempfile.TemporaryDirectory(prefix='kpm-sec-cache-') as tmp:
            _git_run(tmp, 'init', '-b', 'main')
            with open(os.path.join(tmp, 'temiz.txt'), 'w', encoding='utf-8') as f:
                f.write('Karapürçek Mahallesi arşiv notu\n')
            _git_run(tmp, 'add', 'temiz.txt')

            cache = set()
            findings1 = sec.scan_staged_repo(tmp, sync_mode='project', verified_oids=cache)
            self.assertEqual(findings1, [])
            self.assertGreaterEqual(len(cache), 1)

            # İkinci taramada aynı OID önbellekten geçmeli ve git cat-file --batch hiç başlatılmamalı
            orig_popen = sec.subprocess.Popen

            def _forbid_cat_file(cmd, *args, **kwargs):
                if isinstance(cmd, list) and 'cat-file' in cmd:
                    raise AssertionError('Önbellekteki OID yeniden okunmamalı')
                return orig_popen(cmd, *args, **kwargs)

            with mock.patch.object(sec.subprocess, 'Popen', side_effect=_forbid_cat_file):
                findings2 = sec.scan_staged_repo(tmp, sync_mode='project', verified_oids=cache)
            self.assertEqual(findings2, [])

    def test_collect_sync_source_files_respects_gitignore_negation_nested_exclude_and_utf8(self):
        with tempfile.TemporaryDirectory(prefix='kpm-sec-gi-') as tmp:
            repo = os.path.join(tmp, 'repo')
            os.makedirs(repo)
            _git_run(repo, 'init', '-b', 'main')

            global_ignore = os.path.join(tmp, 'global.gitignore')
            global_cfg = os.path.join(tmp, 'global.gitconfig')
            with open(global_ignore, 'w', encoding='utf-8') as f:
                f.write('*.globalbak\n')
            with open(global_cfg, 'w', encoding='utf-8') as f:
                f.write(f'[core]\n\texcludesFile = {global_ignore}\n')

            with open(os.path.join(repo, '.gitignore'), 'w', encoding='utf-8') as f:
                f.write(
                    'yeni_gelistirme/\n'
                    'negasyon/*\n'
                    '!negasyon/korunan.txt\n'
                    '/kok_ozel.txt\n'
                    'geliştirme notları/\n'
                    'izlenen_sonra_yoksayilan.txt\n'
                )

            with open(os.path.join(repo, '.git', 'info', 'exclude'), 'w', encoding='utf-8') as f:
                f.write('ic_exclude/\n')

            for rel_dir in (
                'yeni_gelistirme',
                'negasyon',
                'alt',
                'alt/ic',
                'ic_exclude',
                'geliştirme notları',
                'yayın',
            ):
                os.makedirs(os.path.join(repo, rel_dir), exist_ok=True)

            with open(os.path.join(repo, 'alt', '.gitignore'), 'w', encoding='utf-8') as f:
                f.write('*.draft\n!onayli.draft\n')

            files = {
                'README.md': 'ok\n',
                'kok_ozel.txt': 'ignored at root\n',
                'alt/kok_ozel.txt': 'allowed in subdir\n',
                'yeni_gelistirme/not.txt': 'ignored dev dir\n',
                'negasyon/elenen.txt': 'ignored by star\n',
                'negasyon/korunan.txt': 'kept by !\n',
                'alt/deneme.draft': 'ignored by nested\n',
                'alt/onayli.draft': 'kept by nested !\n',
                'alt/ic/parca.draft': 'ignored recursively by nested\n',
                'ic_exclude/gizli_not.md': 'ignored by info/exclude\n',
                'geliştirme notları/Karapürçek (taslak).txt': 'ignored utf8 space dir\n',
                'yayın/Karapürçek Çalışması (1).html': '<h1>Temiz</h1>\n',
                'deneme.globalbak': 'ignored by global gitignore\n',
                'izlenen_sonra_yoksayilan.txt': 'already tracked\n',
            }
            for rel, content in files.items():
                with open(os.path.join(repo, *rel.split('/')), 'w', encoding='utf-8') as f:
                    f.write(content)

            _git_run(repo, 'add', '-f', 'izlenen_sonra_yoksayilan.txt')

            with mock.patch.dict(os.environ, {'GIT_CONFIG_GLOBAL': global_cfg, 'GIT_CONFIG_NOSYSTEM': '1'}):
                included, excluded_sens, excluded_rt = sec.collect_sync_source_files(repo, sync_mode='project')

            self.assertIn('README.md', included)
            self.assertIn('alt/kok_ozel.txt', included)
            self.assertIn('negasyon/korunan.txt', included)
            self.assertIn('alt/onayli.draft', included)
            self.assertIn('yayın/Karapürçek Çalışması (1).html', included)
            self.assertIn('izlenen_sonra_yoksayilan.txt', included)

            for ignored_rel in (
                'kok_ozel.txt',
                'negasyon/elenen.txt',
                'alt/deneme.draft',
                'alt/ic/parca.draft',
                'deneme.globalbak',
            ):
                self.assertNotIn(ignored_rel, included, f'Yok sayılan dosya dahil edilmemeliydi: {ignored_rel}')
                self.assertIn(ignored_rel, excluded_rt)

            for ignored_dir in ('yeni_gelistirme/', 'ic_exclude/', 'geliştirme notları/'):
                self.assertIn(ignored_dir, excluded_rt)
            self.assertFalse(any(k.startswith(('yeni_gelistirme/', 'ic_exclude/', 'geliştirme notları/')) for k in included))
            self.assertEqual(excluded_sens, [])

    def test_collect_sync_source_files_defense_in_depth_and_git_error_handling(self):
        with tempfile.TemporaryDirectory(prefix='kpm-sec-did-') as tmp:
            # 1) .gitignore yokken veya düşmanca ! negasyonu içerirken hassas + çalışma artıkları yine engellenmeli
            repo = os.path.join(tmp, 'repo')
            os.makedirs(os.path.join(repo, 'kayıtlar'), exist_ok=True)
            os.makedirs(os.path.join(repo, '__pycache__'), exist_ok=True)
            _git_run(repo, 'init', '-b', 'main')

            with open(os.path.join(repo, 'index.html'), 'w', encoding='utf-8') as f:
                f.write('<h1>Temiz</h1>\n')
            with open(os.path.join(repo, '.env'), 'w', encoding='utf-8') as f:
                f.write('SECRET_KEY=demo_value_123456\n')
            with open(os.path.join(repo, 'otomasyon-ayarlari.yerel.json'), 'w', encoding='utf-8') as f:
                f.write('{}\n')
            with open(os.path.join(repo, 'kayıtlar', 'taslak.json'), 'w', encoding='utf-8') as f:
                f.write('{}\n')
            with open(os.path.join(repo, '__pycache__', 'mod.cpython-312.pyc'), 'wb') as f:
                f.write(b'\x00\x01')

            # .gitignore tamamen yokken test et (exit code 1 -> hic yok sayilan yok)
            inc_no_gi, sens_no_gi, rt_no_gi = sec.collect_sync_source_files(repo, sync_mode='project')
            self.assertIn('index.html', inc_no_gi)
            self.assertNotIn('.env', inc_no_gi)
            self.assertNotIn('otomasyon-ayarlari.yerel.json', inc_no_gi)
            self.assertIn('.env', sens_no_gi)
            self.assertIn('otomasyon-ayarlari.yerel.json', sens_no_gi)
            self.assertIn('kayıtlar/', rt_no_gi)
            self.assertIn('__pycache__/', rt_no_gi)

            # .gitignore dosyası ! ile hassas dosyaları/artıkları açmaya çalışsa bile savunma derinliği engellemeli
            with open(os.path.join(repo, '.gitignore'), 'w', encoding='utf-8') as f:
                f.write('*.yerel.json\n!.env\n!otomasyon-ayarlari.yerel.json\n!kayıtlar/taslak.json\n!__pycache__/mod.cpython-312.pyc\n')
            inc_adv, sens_adv, rt_adv = sec.collect_sync_source_files(repo, sync_mode='project')
            self.assertIn('index.html', inc_adv)
            self.assertNotIn('.env', inc_adv)
            self.assertNotIn('otomasyon-ayarlari.yerel.json', inc_adv)
            self.assertIn('.env', sens_adv)
            self.assertIn('otomasyon-ayarlari.yerel.json', sens_adv)
            self.assertIn('kayıtlar/', rt_adv)
            self.assertIn('__pycache__/', rt_adv)

            # 2) git check-ignore >1 çıkış kodu veya FileNotFoundError durumunda fail-closed RuntimeError vermeli
            with mock.patch.object(
                sec.subprocess,
                'run',
                return_value=subprocess.CompletedProcess(['git'], 128, b'', b'fatal: bad exclude'),
            ):
                with self.assertRaises(RuntimeError):
                    sec._find_git_ignored_relpaths(repo, ['index.html'])

            with mock.patch.object(sec.subprocess, 'run', side_effect=FileNotFoundError('git yok')):
                with self.assertRaises(RuntimeError):
                    sec.collect_sync_source_files(repo, sync_mode='project')

            # 3) .git olmayan düz klasörde çökmeden çalışıp hassas dosyayı dışlamalı
            plain_dir = os.path.join(tmp, 'plain')
            os.makedirs(plain_dir)
            with open(os.path.join(plain_dir, 'dosya.txt'), 'w', encoding='utf-8') as f:
                f.write('temiz\n')
            with open(os.path.join(plain_dir, '.env'), 'w', encoding='utf-8') as f:
                f.write('K=V\n')
            inc_plain, sens_plain, _ = sec.collect_sync_source_files(plain_dir, sync_mode='project')
            self.assertIn('dosya.txt', inc_plain)
            self.assertIn('.env', sens_plain)

    def test_static_pdf_asset_allowlist_and_magic_validation(self):
        rel_pdf = 'assets/rayli-sistem-belge-1-1a2b3c4d.pdf'
        self.assertTrue(sec.is_static_site_allowlisted_relpath(rel_pdf))
        self.assertEqual(sec.resolve_safe_son_hal_relpath(rel_pdf), rel_pdf)
        self.assertIn('.pdf', sec.SON_HAL_BINARY_EXTS)

        valid_pdf = b'%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n'
        self.assertTrue(sec.validate_binary_magic('.pdf', valid_pdf))
        self.assertFalse(sec.validate_binary_magic('.pdf', b'<html><script>alert(1)</script></html>'))

        bundle = [
            {'path': 'index.html', 'content': '<!DOCTYPE html><html lang="tr"><body><h1>PDF Test</h1></body></html>'},
            {'path': rel_pdf, 'content': sec.base64.b64encode(valid_pdf).decode('ascii'), 'encoding': 'base64'},
        ]
        validated = sec.validate_son_hal_bundle(bundle)
        self.assertEqual(len(validated), 2)

        bad_bundle = [
            {'path': rel_pdf, 'content': sec.base64.b64encode(b'NOT_A_PDF').decode('ascii'), 'encoding': 'base64'},
        ]
        with self.assertRaises(ValueError):
            sec.validate_son_hal_bundle(bad_bundle)


if __name__ == '__main__':
    unittest.main()
