# Karapürçek Mahallesi — Aktif Değişiklik Yorum Günlüğü

Bu dosya, `karapurcekmahallesi.org.tr` açık kaynak deposunda yapılan her değişikliğin yapay zeka ajanı ve geliştiriciler tarafından kaydedildiği aktif değişiklik yorum günlüğüdür.
Dosya boyutu **100 KB (`102400` bayt)** sınırına ulaştığında veya yeni kayıtla aşacak duruma geldiğinde atomik olarak `Arşiv/Değişiklikler/` klasörüne taşınır ve temiz yeni bir aktif dosya açılır.

<!-- KPM-CHANGELOG-FORMAT: v1 -->

<!-- KPM-ENTRY-START id="CHG-000001" seq="1" version="V9.4.0" timestamp="2026-12-07T20:52:40Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000001] V9.4.0 — 2026-12-07T20:52:40Z (HYBRID)
- **Özet:** GitHub otomatik senkronizasyon değişiklik yorum sistemi, 100 KB arşiv rotasyonu ve hassas bilgi güvenlik kapısı kuruldu
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `changelog_manager.py`, `sync_security.py`, `github_sync.py`, `DEGISIKLIKLER.md`, `Arşiv/Değişiklikler/.gitkeep`, `.gitignore`, `.env.example`, `deploy/debian13/github-sync.env.example`, `deploy/debian13/kurulum-github-sync.sh`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `js/tabs/tab-publish.js`, `js/guides/publish-guide-content.js`, `contract.md`
- **Açıklama:**
  Aktif değişiklik yorum dosyası (DEGISIKLIKLER.md) için makinece ayrıştırılabilir ve insan tarafından okunabilir protokol ile 100 KB (102400 bayt) eşiğinde atomik Arşiv/Değişiklikler/ rotasyonu kuruldu. GitHub senkronizasyon motoru (github_sync.py), son başarıyla eşitlenen işaretçiden (checkpoint) sonraki tüm birikimli yorumları gerektiğinde yalnızca ilgili arşivlerden kronolojik çekecek ve eski yorumları kesinlikle tekrar çekmeyecek biçimde yenilendi; push hatasında yerel commit geri alma eklendi. Hassas bilgi sızıntı kapısı (sync_security.py ve .gitignore) sertleştirildi; aşırı geniş dışlamalar kaldırılarak hassas bilgiler ve dar çalışma artıkları dışındaki tüm açık kaynak proje dosyalarının eksiksiz senkronizasyonu sağlandı.
<!-- KPM-ENTRY-END id="CHG-000001" -->

<!-- KPM-ENTRY-START id="CHG-000002" seq="2" version="V9.5.0" timestamp="2026-12-07T21:31:00Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000002] V9.5.0 — 2026-12-07T21:31:00Z (FEATURE)
- **Özet:** GitHub açık kaynak depo entegrasyonu (SHA-1/GPL-3.0) ve yayın-sonrası otomatik senkronizasyon
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `github_repo_bridge.py`, `github_sync.py`, `sync_security.py`, `baslat.py`, `yayinla.sh`, `.gitignore`, `.env.example`, `README.md`, `LICENSE`, `deploy/debian13/github-sync.env.example`, `deploy/debian13/kurulum-github-sync.sh`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `js/core/state.js`, `js/generator/live-site-pages.js`, `js/storage/deploy.js`, `js/storage/son-hal-export.js`, `js/tabs/tab-publish.js`, `js/tabs/tab-about.js`, `js/guides/publish-guide-content.js`, `contract.md`
- **Açıklama:**
  Proje çalışma dizini SHA-1 nesne biçimiyle https://github.com/anonym-human/karapurcekmahallesi.org.tr uzak deposuna bağlandı ve uzak depodaki GNU GPL v3.0 LICENSE ile README.md başlangıç geçmişi (169be27) korundu. Modüler github_repo_bridge.py eklenerek yerel .git origin algılama, uzak tarihçe uzlaştırma (çakışmada zorla push yapmadan conflict tespiti), sızıntısız SSH/HTTPS kimlik ortamı, token maskeleme ve jargonsuz Türkçe hata sınıflandırma (auth_required/conflict/network_error) sağlandı. Sunucu güncelleme akışlarına (./yayinla.sh, editör deploy.js, /api/export-son-hal) otomatik GitHub senkronizasyon kancaları bağlandı; hakkinda.html ve alt bilgi varsayılanları GNU GPL v3.0 Microdata ve doğrudan GitHub depo bağlantısıyla güncellendi.
<!-- KPM-ENTRY-END id="CHG-000002" -->

<!-- KPM-ENTRY-START id="CHG-000003" seq="3" version="V9.6.0" timestamp="2026-12-07T22:24:15Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000003] V9.6.0 — 2026-12-07T22:24:15Z (HYBRID)
- **Özet:** Eski yedek/Google temizliği, tek tık tam otomatik Yayınla ve kılavuz
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `publish_pipeline.py`, `baslat.py`, `github_sync.py`, `yayinla.sh`, `.env.example`, `Editör.html`, `js/core/csv-observation-importer.js`, `js/core/namespace.js`, `js/core/defaults.js`, `js/core/state.js`, `js/tabs/tab-activities.js`, `js/tabs/tab-publish.js`, `js/storage/deploy.js`, `js/storage/son-hal-export.js`, `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `js/guides/publish-guide-content.js`, `css/studio-shell.css`, `css/components.css`, `README.md`, `contract.md`
- **Açıklama:**
  backups/eski-tasarim-V1.0.4 dizini ve devre dışı Google Forms/E-Tablolar sistemi tüm katmanlardan kalıcı olarak kaldırıldı; yalnızca açık kaynak çevrimdışı CSV/TSV + PII filtreleme motoru (csv-observation-importer.js) korundu. publish_pipeline.py ve /api/publish ile tek tıkla Zero-JS derleme, otomatik sunucu dağıtımı, Cloudflare Purge ve her güncellenen dosyada sürüm numarası ile güncelleme özeti (VX.Y.Z — <özet>) taşıyan otomatik GitHub yükleme hattı (push hatasında atomik geri almalı) kuruldu. Editör kılavuzu 16 bölümle güncel özelliklere göre yenilendi ve contract.md V9.6.0 sürümüyle eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000003" -->

<!-- KPM-ENTRY-START id="CHG-000004" seq="4" version="V9.7.0" timestamp="2026-12-08T00:49:51Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000004] V9.7.0 — 2026-12-08T00:49:51Z (FEATURE)
- **Özet:** Güvenli katmanlı otomasyon yapılandırması, fail-closed sızıntı kapısı, Yayınla deneme modu ve Editör Kılavuzu
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `otomasyon-ayarlari.json`, `automation_config.py`, `sync_security.py`, `github_sync.py`, `github_repo_bridge.py`, `cloudflare_purge.py`, `publish_pipeline.py`, `baslat.py`, `yayinla.sh`, `.gitignore`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `js/storage/son-hal-export.js`, `js/storage/deploy.js`, `js/tabs/tab-publish.js`, `js/guides/publish-guide-content.js`, `css/components.css`, `README.md`, `contract.md`
- **Açıklama:**
  GitHub ile senkronize edilen hassas olmayan otomasyon yapılandırması (otomasyon-ayarlari.json) ve .gitignore + 0600 korumalı yerel gizli katman (otomasyon-ayarlari.yerel.json) ile automation_config.py modülü oluşturuldu. Fail-closed yapısal sensitive denetimi (RULE_TRACKED_CONFIG_SECRET), çalışma zamanı sır parmak izi koruması (RULE_RUNTIME_SECRET_LEAK), deterministik arındırılmış public senkronizasyonu ve *** maskelemesi tüm yayın/Git/API akışlarına bağlandı. Editör Çıktı & Yayın sekmesine yapılandırma hazırlık kartı, eksik alan yönlendirmeleri ve güvenli deneme (dryRun) doğrulaması eklendi; Editör Kılavuzu (17 bölüm), README.md ve contract.md V9.7.0 ile senkronize edildi.
<!-- KPM-ENTRY-END id="CHG-000004" -->

<!-- KPM-ENTRY-START id="CHG-000005" seq="5" version="V9.8.0" timestamp="2026-12-08T01:36:59Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000005] V9.8.0 — 2026-12-08T01:36:59Z (HYBRID)
- **Özet:** Hassas Bilgiler sayfası, güvenli 0600 yerel enjeksiyon ve güncellenmiş editör kılavuzları
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `automation_config.py`, `baslat.py`, `Editör.html`, `css/secrets-tab.css`, `js/guides/secrets-guide-content.js`, `js/storage/secrets-injector.js`, `js/tabs/tab-secrets.js`, `js/tabs/tab-router.js`, `js/tabs/tab-publish.js`, `js/storage/son-hal-export.js`, `js/storage/deploy.js`, `js/app.js`, `js/core/namespace.js`, `js/core/defaults.js`, `js/guides/publish-guide-content.js`, `README.md`, `contract.md`
- **Açıklama:**
  Editöre 3 kanal ve 11 hassas alan (GitHub, Cloudflare, Canlı Sunucu Dağıtımı) için modüler Hassas Bilgiler sayfası (tab-secrets.js, secrets-tab.css), maskeli/doğrulamalı girişler, güvenli yerel enjeksiyon motoru (automation_config.py inject_local_sensitive_values + baslat.py POST /api/automation-config/inject -> 0600 + .gitignore korumalı otomasyon-ayarlari.yerel.json) ve otomatik DOM/bellek temizliği (secrets-injector.js) eklendi. Her alanın ne işe yaradığını ve nereden adım adım temin edileceğini anlatan sayfaya özel yerleşik kılavuz (secrets-guide-content.js) oluşturuldu; Genel Editör Kılavuzu (18 bölüm, Bölüm 3 hassas-bilgiler), README.md ve contract.md V9.8.0 sürümüyle senkronize edildi.
<!-- KPM-ENTRY-END id="CHG-000005" -->

<!-- KPM-ENTRY-START id="CHG-000006" seq="6" version="V9.9.0" timestamp="2026-12-08T01:56:52Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000006] V9.9.0 — 2026-12-08T01:56:52Z (HYBRID)
- **Özet:** Barındırma seçenekleri temizliği (yalnız Debian 13 • 512 MB RAM) ve Hassas Bilgiler kılavuz kutucuğu
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/guides/publish-guide-content.js`, `js/guides/publish-guide-ui.js`, `js/guides/secrets-guide-content.js`, `js/tabs/tab-secrets.js`, `js/storage/secrets-injector.js`, `css/secrets-tab.css`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `js/tabs/tab-publish.js`, `js/storage/deploy.js`, `baslat.py`, `README.md`, `contract.md`
- **Açıklama:**
  Editör kılavuzundan üçüncü taraf çoklu barındırma seçenekleri (Seçenek A–D) ve ilgili tüm geçiş/yardım referansları tamamen temizlenerek yalnızca Kendi Sunucusunda Barındıranlar İçin Mimari Akış (Debian 13 • 512 MB RAM) bölümü korundu (17 bölüm). Hassas Bilgiler sayfasındaki satır içi temin kılavuzu, yetim JS yardımcıları ve eski CSS kuralları kaldırılarak genel kılavuzla aynı ortak tıklanabilir kutucuk (modal) mimarisine (#publishGuideModal, openSecretsGuide, .action-btn.guide-btn) geçirildi; kutucuk kapatıldığında form verilerinin korunması sağlandı ve contract.md V9.9.0 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000006" -->

<!-- KPM-ENTRY-START id="CHG-000007" seq="7" version="V9.9.1" timestamp="2026-12-08T20:50:26Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000007] V9.9.1 — 2026-12-08T20:50:26Z (HYBRID)
- **Özet:** İletişim sayfası 'E-Posta' etiketi, kapsamlı güvenlik sertleştirmesi ve hata düzeltmeleri
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `contract.md`, `baslat.py`, `sync_security.py`, `automation_config.py`, `publish_pipeline.py`, `github_sync.py`, `github_repo_bridge.py`, `yayinla.sh`, `deploy/debian13/kurulum-github-sync.sh`, `js/core/namespace.js`, `js/core/defaults.js`, `js/core/utils.js`, `js/core/csv-observation-importer.js`, `js/generator/live-site-pages.js`, `js/generator/compiler.js`, `js/tabs/tab-contact.js`, `js/tabs/tab-dossiers.js`, `js/tabs/tab-activities.js`, `js/tabs/tab-news.js`, `js/storage/secrets-injector.js`, `js/storage/portable.js`, `js/storage/son-hal-export.js`, `js/storage/deploy.js`, `js/storage/saves-manager.js`, `js/app.js`, `son-hal/iletisim.html`
- **Açıklama:**
  İletişim sayfasında 'Doğrudan E-posta' etiketi 'E-Posta' olarak güncellendi ve geçersiz HTML5 <address> içi <article>/<h2> yerleşimi <div class='contact-address-block'> ile düzeltildi. webRoot/SSH_PORT komut enjeksiyonu, mailto: parametre enjeksiyonu, Zero-JS/dry-run denetim eksikleri (xlink:href, vbscript:, çalıştırılabilir data:, srcdoc, meta refresh, object/embed), ~/ SSH anahtar yolu genişletmesi, Debian 13 kurulum betiğindeki eksik automation_config.py, göreli changelog yolu, /api/saves sır temizliği, Referer/islink/eşzamanlı yazma kilidi, slug önizleme sıçraması, bozuk görsel kabulü, boş <time datetime>, CSV takvim/PII hataları ve etkinlik slug normalizasyonu kök nedeninden giderildi.
<!-- KPM-ENTRY-END id="CHG-000007" -->

<!-- KPM-ENTRY-START id="CHG-000008" seq="8" version="V9.10.0" timestamp="2026-12-08T21:14:39Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000008] V9.10.0 — 2026-12-08T21:14:39Z (HYBRID)
- **Özet:** Tek kaynak kök .git senkronizasyonu, otomatik semantik etiketleme, taşınabilir .githooks, CI ve repo hijyeni
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `.gitattributes`, `.githooks/pre-commit`, `.githooks/pre-push`, `.github/workflows/ci.yml`, `github_sync.py`, `github_repo_bridge.py`, `publish_pipeline.py`, `automation_config.py`, `otomasyon-ayarlari.json`, `changelog_manager.py`, `baslat.py`, `yayinla.sh`, `js/storage/deploy.js`, `js/tabs/tab-publish.js`, `js/tabs/tab-site.js`, `js/guides/publish-guide-content.js`, `js/core/namespace.js`, `js/core/defaults.js`, `Editör.html`, `değerliler/Karapürçek.webp`, `README.md`, `contract.md`
- **Açıklama:**
  Geliştirme ortamındaki çift .git deposu çatışması giderilerek project modunda tek kaynak kök .git stratejisi (geçici indeksli dry-run, tahribatsız reset --mixed geri alma ve bekleyen yerel commit gönderimi) kuruldu; Debian 13 static-site izole çalışma dizini korundu. github_sync.py, publish_pipeline.py, baslat.py ve yayinla.sh içine push sonrası otomatik açıklamalı semantik Git etiketleme (vX.Y.Z, güvenli geri alma ve --no-tag) eklendi. Taşınabilir .githooks/ (git rev-parse --show-toplevel, core.hooksPath), .gitattributes, sıfır harici bağımlılıklı .github/workflows/ci.yml, hafif dal politikası ve tutarlı yerel yazar kimliği (Müstakil) yapılandırıldı; 2.0 MB kaynak amblem 52 KB değerliler/Karapürçek.webp olarak optimize edildi ve 4 SSoT çapası, README.md ile contract.md V9.10.0 sürümüyle eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000008" -->
