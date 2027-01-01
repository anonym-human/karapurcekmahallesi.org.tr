"""Debian 13 static-site dağıtım şablonları ve GitHub Actions CI doğrulama testleri (saf stdlib unittest).

Kapsam:
- `deploy/debian13/site-github-sync@.path` alt dizin (`assets/`) izlemesi
- `deploy/debian13/site-github-sync@.service` kırılgan `sleep 2` temizliği
- `deploy/debian13/github-sync.env.example` ayrı dal (`static-site`) tek-yazıcı varsayılanı
- `deploy/debian13/kurulum-github-sync.sh` sözdizimi (`bash -n`), paylaşılan şablona `sed -i`
  uygulanmaması, alan adına özel drop-in (`override.conf`) ve resmi GitHub SHA256 parmak izi doğrulaması
- `.github/workflows/ci.yml` yeni dal tarama aralığı (`origin/main` merge-base) ve test/sözdizimi adımları
"""

import os
import subprocess
import unittest

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class TestDebian13TemplatesAndCi(unittest.TestCase):
    def _read(self, *parts):
        path = os.path.join(ROOT_DIR, *parts)
        with open(path, 'r', encoding='utf-8') as f:
            return f.read()

    def test_systemd_path_watches_root_and_assets_subdirectory(self):
        txt = self._read('deploy', 'debian13', 'site-github-sync@.path')
        self.assertIn('PathModified=/var/www/%i/html', txt)
        self.assertIn('PathModified=/var/www/%i/html/assets', txt)
        self.assertIn('PathChanged=/var/www/%i/html/assets', txt)

    def test_systemd_service_has_no_fragile_sleep_pre(self):
        txt = self._read('deploy', 'debian13', 'site-github-sync@.service')
        self.assertNotIn('ExecStartPre=/bin/sleep', txt)
        self.assertIn('ExecStart=/usr/bin/python3 /opt/static-site-sync/github_sync.py', txt)

    def test_env_example_uses_dedicated_static_site_branch_by_default(self):
        txt = self._read('deploy', 'debian13', 'github-sync.env.example')
        self.assertIn('GITHUB_SYNC_MODE=static-site', txt)
        self.assertIn('GITHUB_SYNC_BRANCH=static-site', txt)
        self.assertIn('GITHUB_SYNC_ALLOW_MAIN_STATIC_PUSH=false', txt)

    def test_kurulum_script_uses_dropin_and_pinned_github_fingerprints_fail_closed(self):
        script_path = os.path.join(ROOT_DIR, 'deploy', 'debian13', 'kurulum-github-sync.sh')
        proc = subprocess.run(['bash', '-n', script_path], capture_output=True, text=True, check=False)
        self.assertEqual(proc.returncode, 0, proc.stderr)

        txt = self._read('deploy', 'debian13', 'kurulum-github-sync.sh')
        active_code = '\n'.join(ln for ln in txt.splitlines() if not ln.lstrip().startswith('#'))
        # Paylaşılan şablona sed -i mutasyonu yapılmamalı
        self.assertNotIn('sed -i', active_code)
        # Alan adına özel systemd drop-in oluşturulmalı
        self.assertIn('site-github-sync@${DOMAIN}.service.d', active_code)
        self.assertIn('override.conf', active_code)
        # Doğrulamasız ssh-keyscan ... || true kullanılmamalı
        self.assertNotIn('ssh-keyscan -t ed25519,rsa github.com > "$KNOWN_HOSTS_PATH" 2>/dev/null || true', active_code)
        # GitHub resmi SHA256 parmak izleri sabitlenmeli
        for fp in (
            'SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU',
            'SHA256:p2QAMXNIC1TJYWeIOttrVc98/R1BUFWu3/LiyKgUfQM',
            'SHA256:uNiVztksCsDhcc0u9e8BujQXVUpKZIDTMczCvj3tD2s',
        ):
            self.assertIn(fp, txt)

    def test_ci_workflow_scopes_new_branch_scan_and_runs_unittest(self):
        txt = self._read('.github', 'workflows', 'ci.yml')
        self.assertIn('git merge-base origin/main HEAD', txt)
        self.assertIn('python3 -m unittest discover -s tests -v', txt)
        self.assertIn('bash -n yayinla.sh deploy/debian13/kurulum-github-sync.sh', txt)

    def test_nginx_template_configures_zero_js_custom_404(self):
        txt = self._read('deploy', 'debian13', 'nginx-site.conf.template')
        self.assertIn('error_page 404 /404.html;', txt)
        self.assertIn('location = /404.html {', txt)
        self.assertIn('internal;', txt)

    def test_nginx_512mb_conf_avoids_debian13_duplicate_http_directives(self):
        txt = self._read('deploy', 'debian13', 'nginx-512mb.conf')
        active_lines = [
            ln.strip() for ln in txt.splitlines()
            if ln.strip() and not ln.lstrip().startswith('#')
        ]
        active_blob = '\n'.join(active_lines)
        for duplicate_prone in ('server_tokens', 'sendfile', 'tcp_nopush', 'gzip on;'):
            self.assertNotIn(duplicate_prone, active_blob)
        self.assertIn('client_max_body_size 1m;', active_blob)
        self.assertIn('open_file_cache max=256 inactive=60s;', active_blob)

    def test_publish_guide_covers_multi_domain_tunnel_cert_and_cname_flattening(self):
        guide_js = self._read('js', 'guides', 'publish-guide-content.js')
        for required in (
            'cert.pem',
            'MEVCUT_TUNEL_UUID',
            'cfargotunnel.com',
            'CNAME flattening',
            '--overwrite-dns',
            'Error 1033 / 530',
            'Email Protection',
            'email-decode.min.js',
            'Real User Monitoring',
            'beacon.min.js',
            'Disable automatic setup',
        ):
            self.assertIn(required, guide_js, msg=f'Donor publish guide missing: {required}')
        self.assertNotIn('salihberatyercel', guide_js.lower())
        self.assertNotIn('SalihBeratStudio', guide_js)


if __name__ == '__main__':
    unittest.main()
