## Özet ve Amaç
<!-- Bu değişiklik Ankara ili, Altındağ ilçesi, Karapürçek Mahallesi kent sorunları arşivine veya açık kaynak editör altyapısına ne kazandırıyor? -->

## İlgili Kalıcı Kent Dosyası / Konu
<!-- Varsa ilgili dosya kodu (ör. KPM-01) veya konu/issue bağlantısı -->
- Dosya / Konu:

## Değişiklik Türü
- [ ] Yeni kalıcı kent dosyası / içerik / yerel yurttaş aktivitesi güncellemesi (`CONTENT`)
- [ ] Editör / otomasyon özelliği (`FEATURE`)
- [ ] Hata düzeltmesi (`BUGFIX`)
- [ ] Güvenlik / gizlilik sertleştirmesi (`SECURITY`)
- [ ] Mimari / belgeleme / CI iyileştirmesi (`DOCS` / `CHORE` / `HYBRID`)

## Zorunlu Açık Kaynak, Zero-JS ve SEO Kontrol Listesi
- [ ] **Zero-JS Statik Site (`son-hal/`):** Üretilen statik sitede sıfır `.js` dosyası, sıfır `<script>` bloğu, sıfır inline `on*` olay niteliği ve sıfır `javascript:` URI doğrulandı.
- [ ] **Yerel Teknik SEO & Erişilebilirlik:** Ankara / Altındağ / Karapürçek Mahallesi başlık/meta, tek `<h1>`, HTML5 Microdata (`itemscope`/`itemtype`/`itemprop`), görsel `alt`/`width`/`height` ve kalıcı dosya çapaları korundu.
- [ ] **`contract.md` Senkronizasyonu:** Mimari, kanca, şema, arayüz veya sözleşme değişiklikleri `contract.md` dosyasına işlendi.
- [ ] **4 SSoT Sürüm Çapası & `DEGISIKLIKLER.md`:** `python3 publish_pipeline.py --verify-versions` ve `python3 changelog_manager.py verify` başarıyla geçti.
- [ ] **Taşınabilir Güvenlik Kancaları ve Sızıntı Denetimi:** `python3 github_repo_bridge.py --install-hooks` uygulandı; `python3 github_sync.py --audit-security` ve `python3 automation_config.py --validate` sıfır ihlalle geçti (gerçek sır, `.env`, yerel yol veya özel IP içermiyor).
- [ ] **Açık Kaynak (GNU GPL v3.0) ve 512 MB RAM Uyumu:** Kapalı kaynak kütüphane, zorunlu harici CDN/izleyici veya üçüncü taraf paket bağımlılığı eklenmedi.

## Doğrulama Notları
<!-- Çalıştırılan komutlar ve varsa canlı tarayıcı test sonucu -->
