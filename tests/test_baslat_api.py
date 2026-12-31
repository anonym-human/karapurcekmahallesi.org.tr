"""baslat.py HTTP API, SSE canlı akış, parçalı medya aktarımı ve güvenlik testleri (saf stdlib unittest).

İzole geçici dizinler ve loopback test sunucusu (`ThreadingHTTPServer` port=0) üzerinde çalışır;
gerçek proje dosyalarına, `kayıtlar/` klasörüne veya uzak sunuculara asla dokunmaz.
"""

import base64
import http.client
import json
import os
import tempfile
import threading
import unittest
from unittest import mock

import automation_config as ac
import baslat


# Geçerli 1x1 şeffaf PNG (validate_binary_magic doğrulamasından geçer)
TINY_PNG_B64 = (
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='
)


class TestBaslatApi(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory(prefix='kpm-test-srv-')
        self.root = os.path.join(self._tmp.name, 'root')
        self.saves_dir = os.path.join(self._tmp.name, 'saves')
        self.son_hal_dir = os.path.join(self._tmp.name, 'son-hal')
        self.web_root = os.path.join(self._tmp.name, 'webroot')
        os.makedirs(self.root, exist_ok=True)
        os.makedirs(self.saves_dir, exist_ok=True)
        os.makedirs(self.son_hal_dir, exist_ok=True)
        os.makedirs(self.web_root, exist_ok=True)

        self._saved_env = {}
        for k in list(os.environ.keys()):
            if k.startswith(('DEPLOY_', 'CLOUDFLARE_', 'GITHUB_SYNC_', 'SITE_', 'PUBLISH_', 'EDITOR_MAX_REQUEST_MB')):
                self._saved_env[k] = os.environ.pop(k)

        pub_doc = ac.build_tracked_public_document({
            'site': {'editorMaxRequestMb': 32},
            'serverDeploy': {'method': 'local_copy'},
            'cloudflare': {'purgeOnPublish': False, 'autoPurgeOnExport': False},
            'githubSync': {'enabled': False, 'autoSyncOnExport': False},
        })
        with open(os.path.join(self.root, 'otomasyon-ayarlari.json'), 'w', encoding='utf-8') as f:
            json.dump(pub_doc, f, ensure_ascii=False, indent=2)

        os.environ['DEPLOY_METHOD'] = 'local_copy'
        os.environ['DEPLOY_LOCAL_WEB_ROOT'] = self.web_root
        os.environ['GITHUB_SYNC_ENABLED'] = 'false'
        os.environ['CLOUDFLARE_PURGE_ON_PUBLISH'] = 'false'

        self._orig_root = baslat.ROOT_DIR
        self._orig_saves = baslat.SAVES_DIR
        self._orig_son_hal = baslat.SON_HAL_DIR
        baslat.ROOT_DIR = self.root
        baslat.SAVES_DIR = self.saves_dir
        baslat.SON_HAL_DIR = self.son_hal_dir

        self.server = baslat.ThreadingHTTPServer(('127.0.0.1', 0), baslat.EditorRequestHandler)
        self.port = self.server.server_address[1]
        self._thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self._thread.start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self._thread.join(timeout=3)
        baslat.ROOT_DIR = self._orig_root
        baslat.SAVES_DIR = self._orig_saves
        baslat.SON_HAL_DIR = self._orig_son_hal
        for k in list(os.environ.keys()):
            if k.startswith(('DEPLOY_', 'CLOUDFLARE_', 'GITHUB_SYNC_', 'SITE_', 'PUBLISH_', 'EDITOR_MAX_REQUEST_MB')):
                os.environ.pop(k, None)
        for k, v in self._saved_env.items():
            os.environ[k] = v
        self._tmp.cleanup()

    def _request(self, method, path, payload=None, extra_headers=None):
        conn = http.client.HTTPConnection('127.0.0.1', self.port, timeout=10)
        headers = {
            'Host': f'127.0.0.1:{self.port}',
            'Origin': f'http://127.0.0.1:{self.port}',
        }
        body = None
        if payload is not None:
            headers['Content-Type'] = 'application/json'
            body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
            headers['Content-Length'] = str(len(body))
        if extra_headers:
            headers.update(extra_headers)
        conn.request(method, path, body=body, headers=headers)
        resp = conn.getresponse()
        raw = resp.read().decode('utf-8', errors='replace')
        status = resp.status
        ctype = resp.getheader('Content-Type') or ''
        conn.close()
        return status, ctype, raw

    def test_export_son_hal_has_no_live_side_effects_by_default(self):
        files = [{'path': 'index.html', 'content': '<!DOCTYPE html><html lang="tr"><body><h1>Yerel Test</h1></body></html>'}]
        with mock.patch.object(baslat, 'cf_purge_everything') as mock_cf, \
                mock.patch.object(baslat, 'sync_to_github') as mock_gh:
            status, _, raw = self._request('POST', '/api/export-son-hal', {'files': files})
        self.assertEqual(status, 200)
        data = json.loads(raw)
        self.assertTrue(data['ok'])
        self.assertEqual(data['cloudflarePurge']['status'], 'skipped')
        self.assertEqual(data['githubSync']['status'], 'skipped')
        mock_cf.assert_not_called()
        mock_gh.assert_not_called()

    def test_export_son_hal_explicit_side_effects_run_without_runtime_secrets_error(self):
        os.environ['CLOUDFLARE_AUTO_PURGE_ON_EXPORT'] = 'true'
        os.environ['GITHUB_SYNC_ENABLED'] = 'true'
        os.environ['GITHUB_SYNC_AUTO_ON_EXPORT'] = 'true'
        files = [{'path': 'index.html', 'content': '<!DOCTYPE html><html lang="tr"><body><h1>Açık Yan Etki Testi</h1></body></html>'}]
        with mock.patch.object(baslat, 'cf_purge_everything', return_value={'ok': True, 'status': 'purged', 'configured': True}) as mock_cf, \
                mock.patch.object(baslat, 'sync_to_github', return_value={'ok': True, 'status': 'synced', 'configured': True}) as mock_gh:
            status, _, raw = self._request('POST', '/api/export-son-hal', {'files': files})
        self.assertEqual(status, 200, raw)
        data = json.loads(raw)
        self.assertTrue(data['ok'])
        self.assertEqual(data['cloudflarePurge']['status'], 'purged')
        self.assertEqual(data['githubSync']['status'], 'synced')
        mock_cf.assert_called_once()
        mock_gh.assert_called_once()

    def test_staged_binary_upload_merges_into_export(self):
        st1, _, raw1 = self._request('POST', '/api/son-hal/stage', {
            'path': 'assets/haber-test.png',
            'content': TINY_PNG_B64,
        })
        self.assertEqual(st1, 200)
        d1 = json.loads(raw1)
        self.assertTrue(d1['ok'])
        sid = d1['sessionId']

        st2, _, raw2 = self._request('POST', '/api/export-son-hal', {
            'stagedSessionId': sid,
            'files': [{'path': 'index.html', 'content': '<!DOCTYPE html><html lang="tr"><body><h1>Medya Test</h1></body></html>'}],
        })
        self.assertEqual(st2, 200)
        d2 = json.loads(raw2)
        self.assertTrue(d2['ok'])
        self.assertIn('assets/haber-test.png', d2['files'])
        self.assertTrue(os.path.isfile(os.path.join(self.son_hal_dir, 'assets', 'haber-test.png')))

    def test_public_config_endpoint_updates_and_blocks_secrets(self):
        st_ok, _, raw_ok = self._request('POST', '/api/automation-config/public', {
            'public': {
                'site': {'editorMaxRequestMb': 44},
                'publishOptions': {'autoBumpPatchIfNoChangelog': False},
            },
        })
        self.assertEqual(st_ok, 200)
        d_ok = json.loads(raw_ok)
        self.assertTrue(d_ok['ok'])
        self.assertEqual(baslat.get_max_request_bytes(), 44 * 1024 * 1024)

        st_sec, _, raw_sec = self._request('POST', '/api/automation-config/public', {
            'public': {
                'sensitive': {'cloudflare': {'apiToken': 'z' * 24}},
            },
        })
        self.assertEqual(st_sec, 200)
        d_sec = json.loads(raw_sec)
        self.assertFalse(d_sec['ok'])
        self.assertEqual(d_sec['status'], 'security_error')

    def test_request_size_limit_returns_413_turkish_error(self):
        os.environ['EDITOR_MAX_REQUEST_MB'] = '1'
        big_text = 'A' * (1024 * 1024 + 2048)
        status, _, raw = self._request('POST', '/api/export-son-hal', {'files': [{'path': 'index.html', 'content': big_text}]})
        self.assertEqual(status, 413)
        data = json.loads(raw)
        self.assertFalse(data['ok'])
        self.assertIn('üst sınırını', data['error'])
        self.assertIn('aşıyor', data['error'])

    def test_publish_stream_sse_emits_stage_and_done_events(self):
        files = [{'path': 'index.html', 'content': '<!DOCTYPE html><html lang="tr"><body><h1>SSE Test</h1></body></html>'}]
        status, ctype, raw = self._request('POST', '/api/publish/stream', {
            'files': files,
            'publishMode': 'content_only',
            'skipCloudflarePurge': True,
            'skipGithubSync': True,
        })
        self.assertEqual(status, 200)
        self.assertIn('text/event-stream', ctype)
        self.assertIn('event: start', raw)
        self.assertIn('event: stage', raw)
        self.assertIn('event: done', raw)
        self.assertTrue(os.path.isfile(os.path.join(self.web_root, 'index.html')))

        # İstek sonrası aktif iş temizlenmiş ve yeni GET /api/publish/status sağlıklı olmalı
        st_get, _, raw_get = self._request('GET', '/api/publish/status')
        self.assertEqual(st_get, 200)
        pub_stat = json.loads(raw_get)
        self.assertTrue(pub_stat['ok'])
        self.assertIsNone(pub_stat['activeJob'])

    def test_publish_endpoints_default_and_forward_sync_scope_all(self):
        files = [{'path': 'index.html', 'content': '<!DOCTYPE html><html lang="tr"><body><h1>Scope All Test</h1></body></html>'}]
        # 1) /api/publish syncScope belirtilmediğinde varsayılan olarak 'all' ile çalışmalı
        with mock.patch.object(baslat, 'run_full_publish_pipeline', return_value={
            'ok': True, 'overallStatus': 'success', 'syncScope': 'all', 'stages': {},
        }) as mock_pp:
            st1, _, raw1 = self._request('POST', '/api/publish', {'files': files})
        self.assertEqual(st1, 200, raw1)
        self.assertEqual(json.loads(raw1)['syncScope'], 'all')
        self.assertEqual(mock_pp.call_args.kwargs['sync_scope'], 'all')

        # 2) /api/publish/stream açık syncScope: 'all' olay akışında korunmalı
        st2, _, raw2 = self._request('POST', '/api/publish/stream', {
            'files': files,
            'syncScope': 'all',
            'skipCloudflarePurge': True,
            'skipGithubSync': True,
        })
        self.assertEqual(st2, 200)
        self.assertIn('"syncScope":"all"', raw2.replace(' ', ''))

        # 3) /api/github-sync/run syncScope: 'all' iletildiğinde sync_to_github('all') çağrılmalı
        with mock.patch.object(baslat, 'sync_to_github', return_value={
            'ok': True, 'status': 'synced', 'syncScope': 'all',
        }) as mock_gh:
            st3, _, raw3 = self._request('POST', '/api/github-sync/run', {'syncScope': 'all'})
        self.assertEqual(st3, 200, raw3)
        self.assertEqual(mock_gh.call_args.kwargs['sync_scope'], 'all')

    def test_son_hal_pdf_export_and_serving_headers(self):
        pdf_bytes = b'%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n'
        pdf_b64 = base64.b64encode(pdf_bytes).decode('ascii')
        rel_pdf = 'assets/otobus-dosyasi-belge-1-deadbeef.pdf'
        files = [
            {'path': 'index.html', 'content': '<!DOCTYPE html><html lang="tr"><body><h1>Ana</h1></body></html>'},
            {'path': rel_pdf, 'content': pdf_b64, 'encoding': 'base64'},
        ]
        st, _, raw = self._request('POST', '/api/export-son-hal', {'files': files})
        self.assertEqual(st, 200, raw)
        self.assertTrue(os.path.isfile(os.path.join(self.son_hal_dir, rel_pdf)))

        conn = http.client.HTTPConnection('127.0.0.1', self.port, timeout=10)
        try:
            conn.request('GET', f'/son-hal/{rel_pdf}', headers={'Host': f'127.0.0.1:{self.port}'})
            resp = conn.getresponse()
            body = resp.read()
            ctype = resp.getheader('Content-Type') or ''
            csp = resp.getheader('Content-Security-Policy') or ''
            xcto = resp.getheader('X-Content-Type-Options') or ''
        finally:
            conn.close()

        self.assertEqual(resp.status, 200)
        self.assertIn('application/pdf', ctype.lower())
        self.assertEqual(xcto.lower(), 'nosniff')
        self.assertIn("object-src 'self'", csp)
        self.assertIn("script-src 'none'", csp)
        self.assertEqual(body, pdf_bytes)

    def test_preview_css_endpoint_serves_memory_stylesheet_and_enforces_limits(self):
        sample_css = 'body { color: #1c1917; }\n.petition-copy-hint { user-select: text; }\n'
        st_post, _, raw_post = self._request('POST', '/api/preview/site.css', {'css': sample_css})
        self.assertEqual(st_post, 200, raw_post)
        parsed = json.loads(raw_post)
        self.assertTrue(parsed['ok'])
        self.assertRegex(parsed['url'], r'^/api/preview/site\.css\?v=[a-f0-9]{24}$')

        # Önizleme iframe'i opak kökenden (Origin/Sec-Fetch-Site: cross-site) CSS'i okuyabilmeli
        conn = http.client.HTTPConnection('127.0.0.1', self.port, timeout=10)
        try:
            conn.request('GET', parsed['url'], headers={
                'Host': f'127.0.0.1:{self.port}',
                'Sec-Fetch-Site': 'cross-site',
            })
            resp = conn.getresponse()
            body = resp.read().decode('utf-8')
            ctype = resp.getheader('Content-Type') or ''
            xcto = resp.getheader('X-Content-Type-Options') or ''
            cc = resp.getheader('Cache-Control') or ''
        finally:
            conn.close()

        self.assertEqual(resp.status, 200)
        self.assertIn('text/css', ctype.lower())
        self.assertEqual(xcto.lower(), 'nosniff')
        self.assertIn('no-store', cc.lower())
        self.assertEqual(body, sample_css)

        # 512 KB üst sınırı aşıldığında 413 dönmeli
        oversized = 'a' * (baslat.MAX_PREVIEW_CSS_BYTES + 16)
        st_big, _, _ = self._request('POST', '/api/preview/site.css', {'css': oversized})
        self.assertEqual(st_big, 413)

    def test_son_hal_serves_custom_zero_js_404_page_for_missing_routes(self):
        nf_html = '<!DOCTYPE html><html lang="tr"><head><meta name="robots" content="noindex, follow"><title>Sayfa Bulunamadı (404)</title></head><body><h1>Sayfa Bulunamadı (404)</h1></body></html>'
        files = [
            {'path': 'index.html', 'content': '<!DOCTYPE html><html lang="tr"><body><h1>Ana</h1></body></html>'},
            {'path': '404.html', 'content': nf_html},
        ]
        st_exp, _, raw_exp = self._request('POST', '/api/export-son-hal', {'files': files})
        self.assertEqual(st_exp, 200, raw_exp)

        conn = http.client.HTTPConnection('127.0.0.1', self.port, timeout=10)
        try:
            conn.request('GET', '/son-hal/olmayan-bir-sayfa.html', headers={'Host': f'127.0.0.1:{self.port}'})
            resp = conn.getresponse()
            body = resp.read().decode('utf-8')
            ctype = resp.getheader('Content-Type') or ''
            csp = resp.getheader('Content-Security-Policy') or ''
        finally:
            conn.close()

        self.assertEqual(resp.status, 404)
        self.assertIn('text/html', ctype.lower())
        self.assertIn("script-src 'none'", csp)
        self.assertIn('Sayfa Bulunamadı (404)', body)


if __name__ == '__main__':
    unittest.main()
