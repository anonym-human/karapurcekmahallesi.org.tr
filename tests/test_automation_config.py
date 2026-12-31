"""automation_config.py birim testleri (saf Python stdlib unittest).

Kapsam:
- `publicSummary` alanları (`autoBumpPatchIfNoChangelog`, `autoPurgeOnExport`, `autoSyncOnExport`, `editorMaxRequestMb`, `syncRepoProtectionOnPublish`)
- `update_public_automation_config` doğrulama, gizli alan/sır reddi ve `0600` yerel yansıtma bütünlüğü
- `inject_local_sensitive_values` ile kamusal dosyaya dokunmadan `0600` yerel yazım
- Takip edilen kamusal dosyada dolu `sensitive` alan varsa fail-closed güvenlik engeli
- `redact_secrets` çalışma zamanı parmak izi maskelemesi
"""

import json
import os
import stat
import tempfile
import unittest

import automation_config as ac


class TestAutomationConfig(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory(prefix='kpm-test-ac-')
        self.root = self._tmp.name
        # Temiz ortam izole edilsin (gerçek ortam değişkenleri testi etkilemesin)
        self._saved_env = {}
        for k in list(os.environ.keys()):
            if k.startswith(('DEPLOY_', 'CLOUDFLARE_', 'GITHUB_SYNC_', 'SITE_', 'EDITOR_MAX_REQUEST_MB', 'PUBLISH_')):
                self._saved_env[k] = os.environ.pop(k)

    def tearDown(self):
        for k, v in self._saved_env.items():
            os.environ[k] = v
        self._tmp.cleanup()

    def _write_public(self, overrides=None):
        doc = ac.build_tracked_public_document(overrides)
        p = ac.get_public_config_path(self.root)
        with open(p, 'w', encoding='utf-8') as f:
            json.dump(doc, f, ensure_ascii=False, indent=2)
        return p

    def test_public_summary_exposes_auto_bump_and_safe_export_defaults(self):
        self._write_public({
            'publishOptions': {
                'autoBumpPatchIfNoChangelog': False,
                'syncRepoProtectionOnPublish': False,
            },
            'cloudflare': {
                'autoPurgeOnExport': False,
                'purgeOnPublish': True,
            },
            'githubSync': {
                'autoSyncOnExport': False,
                'autoTagReleases': True,
            },
            'site': {
                'editorMaxRequestMb': 48,
            },
        })
        status = ac.get_automation_config_status(root_dir=self.root)
        ps = status['publicSummary']
        self.assertFalse(ps['autoBumpPatchIfNoChangelog'])
        self.assertFalse(ps['autoPurgeOnExport'])
        self.assertFalse(ps['autoSyncOnExport'])
        self.assertFalse(ps['syncRepoProtectionOnPublish'])
        self.assertEqual(ps['editorMaxRequestMb'], 48)
        self.assertTrue(status['secretGuardOk'])

    def test_update_public_config_persists_and_mirrors_local_preserving_secrets_0600(self):
        self._write_public()
        ac.ensure_local_config_file(root_dir=self.root)

        # Dinamik olarak kurulan yapay test kimlik bilgisi (kaynak kodda ham sır kalıbı içermez)
        synth_zone = 'a' * 32
        synth_cf_val = 'cf_test_value_' + ('z' * 16)
        inj = ac.inject_local_sensitive_values(
            root_dir=self.root,
            updates={'cloudflare': {'zoneId': synth_zone, 'apiToken': synth_cf_val}},
        )
        self.assertTrue(inj['ok'])

        res = ac.update_public_automation_config(
            root_dir=self.root,
            updates={
                'serverDeploy': {'method': 'local_copy', 'sshPort': 2222},
                'publishOptions': {'autoBumpPatchIfNoChangelog': False},
                'site': {'editorMaxRequestMb': 40},
            },
        )
        self.assertTrue(res['ok'], res)
        self.assertEqual(res['status'], 'updated')

        with open(ac.get_public_config_path(self.root), 'r', encoding='utf-8') as f:
            pub_doc = json.load(f)
        self.assertEqual(pub_doc['public']['serverDeploy']['method'], 'local_copy')
        self.assertEqual(pub_doc['public']['serverDeploy']['sshPort'], 2222)
        self.assertFalse(pub_doc['public']['publishOptions']['autoBumpPatchIfNoChangelog'])
        self.assertEqual(pub_doc['public']['site']['editorMaxRequestMb'], 40)
        # Kamusal dosyada sensitive bölüm daima boş kalmalı
        self.assertEqual(pub_doc['sensitive']['cloudflare']['apiToken'], '')

        local_path = ac.get_local_config_path(self.root)
        st_mode = stat.S_IMODE(os.stat(local_path).st_mode)
        self.assertEqual(st_mode, 0o600)
        with open(local_path, 'r', encoding='utf-8') as f:
            loc_doc = json.load(f)
        self.assertEqual(loc_doc['sensitive']['cloudflare']['zoneId'], synth_zone)
        self.assertEqual(loc_doc['sensitive']['cloudflare']['apiToken'], synth_cf_val)
        self.assertFalse(loc_doc['public']['publishOptions']['autoBumpPatchIfNoChangelog'])

    def test_update_public_config_rejects_sensitive_section_and_secret_leaks(self):
        self._write_public()
        res_sens = ac.update_public_automation_config(
            root_dir=self.root,
            updates={'sensitive': {'cloudflare': {'apiToken': 'x' * 24}}},
        )
        self.assertFalse(res_sens['ok'])
        self.assertEqual(res_sens['status'], 'security_error')

        # GitHub PAT kalıbı içeren kamusal alan girişi engellenmeli
        synth_pat = 'gh' + 'p_' + ('A' * 36)
        res_leak = ac.update_public_automation_config(
            root_dir=self.root,
            updates={'site': {'title': 'Karapurcek ' + synth_pat}},
        )
        self.assertFalse(res_leak['ok'])
        self.assertEqual(res_leak['status'], 'secret_blocked')

    def test_fail_closed_when_tracked_public_file_has_sensitive_value(self):
        doc = ac.build_tracked_public_document()
        doc['sensitive']['cloudflare']['apiToken'] = 's' * 24
        with open(ac.get_public_config_path(self.root), 'w', encoding='utf-8') as f:
            json.dump(doc, f)

        status = ac.get_automation_config_status(root_dir=self.root)
        self.assertFalse(status['secretGuardOk'])
        self.assertFalse(status['ok'])
        self.assertGreater(len(status['securityFindings']), 0)

    def test_single_writer_warning_when_remote_trigger_and_project_main(self):
        self._write_public({
            'githubSync': {
                'enabled': True,
                'mode': 'project',
                'branch': 'main',
                'remoteTrigger': True,
            },
        })
        status = ac.get_automation_config_status(root_dir=self.root)
        fields = [m['field'] for m in status['missingFields']]
        self.assertIn('public.githubSync.remoteTrigger / branch', fields)

    def test_redact_secrets_masks_runtime_values(self):
        synth_secret = 'kpm_runtime_' + ('9' * 14)
        masked = ac.redact_secrets(f'Hata detayi: {synth_secret} basarisiz', [synth_secret])
        self.assertNotIn(synth_secret, masked)
        self.assertIn('***', masked)


if __name__ == '__main__':
    unittest.main()
