"""changelog_manager.py birim testleri (saf Python stdlib unittest).

Kapsam:
- Kayıt ekleme ve monoton CHG-XXXXXX kimlik üretimi
- 100 KB (`max_bytes`) eşiğinde atomik `Arşiv/Değişiklikler/` rotasyonu
- Checkpoint sonrası seçici kronolojik arşiv + aktif dosya okuma
- Kilit zaman aşımı (`TimeoutError`) ve bütünlük doğrulaması
"""

import fcntl
import os
import tempfile
import unittest
from unittest import mock

import changelog_manager as cm


class TestChangelogManager(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory(prefix='kpm-test-chg-')
        self.root = self._tmp.name
        self.active_path = os.path.join(self.root, cm.DEFAULT_ACTIVE_FILENAME)
        self.archive_dir = os.path.join(self.root, cm.DEFAULT_ARCHIVE_REL_DIR)

    def tearDown(self):
        self._tmp.cleanup()

    def test_append_and_monotonic_ids(self):
        r1 = cm.append_changelog_entry(
            self.active_path,
            self.archive_dir,
            version='V9.12.0',
            kind='FEATURE',
            summary='Karapürçek ilk kayıt',
            description='Detay açıklama 1',
            files=['baslat.py'],
            author='Test',
            root_dir=self.root,
        )
        r2 = cm.append_changelog_entry(
            self.active_path,
            self.archive_dir,
            version='V9.12.1',
            kind='BUGFIX',
            summary='Karapürçek ikinci kayıt',
            description='Detay açıklama 2',
            files=['publish_pipeline.py'],
            author='Test',
            root_dir=self.root,
        )
        self.assertEqual(r1['entry']['id'], 'CHG-000001')
        self.assertEqual(r2['entry']['id'], 'CHG-000002')
        self.assertFalse(r1['rotated'])

        check = cm.verify_changelog_integrity(self.active_path, self.archive_dir, root_dir=self.root)
        self.assertTrue(check['ok'], check)
        self.assertEqual(check['totalEntries'], 2)

    def test_rotation_at_size_limit_and_selective_pending_read(self):
        # Küçük bir max_bytes eşiğiyle 100 KB rotasyon mekanizmasını deterministik doğrula
        big_desc = 'Karapürçek Mahallesi takip notu. ' * 25
        rotated_once = False
        for idx in range(1, 6):
            res = cm.append_changelog_entry(
                self.active_path,
                self.archive_dir,
                version=f'V9.12.{idx}',
                kind='HYBRID',
                summary=f'Değişiklik #{idx}',
                description=big_desc,
                files=['publish_pipeline.py'],
                author='Test',
                max_bytes=1800,
                root_dir=self.root,
            )
            if res['rotated']:
                rotated_once = True

        self.assertTrue(rotated_once)
        archives = cm.list_archive_files(self.archive_dir, root_dir=self.root)
        self.assertGreaterEqual(len(archives), 1)

        # CHG-000002 sonrası yalnızca CHG-000003..CHG-000005 seçici biçimde okunmalı
        pending_res = cm.collect_unsynced_entries(
            self.active_path,
            self.archive_dir,
            {'lastSyncedSeq': 2, 'lastSyncedId': 'CHG-000002'},
            root_dir=self.root,
        )
        pending_ids = [e['id'] for e in pending_res['entries']]
        self.assertEqual(pending_ids, ['CHG-000003', 'CHG-000004', 'CHG-000005'])

        check = cm.verify_changelog_integrity(
            self.active_path, self.archive_dir, max_bytes=1800, root_dir=self.root
        )
        self.assertTrue(check['ok'], check)

    def test_lock_timeout_raises_cleanly_without_corrupting_active_file(self):
        cm.append_changelog_entry(
            self.active_path,
            self.archive_dir,
            version='V9.12.0',
            kind='DOCS',
            summary='Başlangıç kaydı',
            description='Kilit öncesi',
            files=['contract.md'],
            author='Test',
            root_dir=self.root,
        )
        lock_path = os.path.join(self.root, '.kpm-changelog.lock')
        fd = os.open(lock_path, os.O_CREAT | os.O_RDWR, 0o600)
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            orig_acquire = cm._acquire_changelog_lock
            with mock.patch.object(
                cm,
                '_acquire_changelog_lock',
                side_effect=lambda p, timeout_sec=30: orig_acquire(p, timeout_sec=0.15),
            ):
                with self.assertRaises(TimeoutError):
                    cm.append_changelog_entry(
                        self.active_path,
                        self.archive_dir,
                        version='V9.12.1',
                        kind='BUGFIX',
                        summary='Kilitli iken yazılamamalı',
                        description='Test',
                        files=['baslat.py'],
                        author='Test',
                        root_dir=self.root,
                    )
        finally:
            fcntl.flock(fd, fcntl.LOCK_UN)
            os.close(fd)

        check = cm.verify_changelog_integrity(self.active_path, self.archive_dir, root_dir=self.root)
        self.assertTrue(check['ok'], check)
        self.assertEqual(check['totalEntries'], 1)


if __name__ == '__main__':
    unittest.main()
