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

<!-- KPM-ENTRY-START id="CHG-000009" seq="9" version="V9.11.0" timestamp="2026-12-08T21:46:39Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000009] V9.11.0 — 2026-12-08T21:46:39Z (HYBRID)
- **Özet:** Tam geçmiş güvenlik kancaları, cat-file --batch taraması, izole tek-tık yayın, SSH imzalama ve CI/Release yönetişimi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `sync_security.py`, `github_sync.py`, `github_repo_bridge.py`, `publish_pipeline.py`, `changelog_manager.py`, `baslat.py`, `.gitignore`, `.githooks/commit-msg`, `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `.github/pull_request_template.md`, `SECURITY.md`, `CONTRIBUTING.md`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `js/tabs/tab-publish.js`, `js/storage/deploy.js`, `README.md`, `contract.md`
- **Açıklama:**
  pre-push kancasına stdin commit-aralığı (ara commit blob + mesaj) taraması ve manuel commit'ler için taşınabilir POSIX .githooks/commit-msg (--scan-commit-msg) eklendi. scan_staged_repo tek süreçli 512 MB RAM uyumlu git cat-file --batch akışına ve artımlı pre-commit içerik taramasına geçirildi. --status ile sync_to_github() ortak uzak-öncelikli efektif checkpoint çözümleyicisinde birleştirildi; push akışında tüm erişilebilir eksik açıklamalı vX.Y.Z semantik etiketlerin sıfır --force ile gönderimi sağlandı. Kök .git yayınında geçici GIT_INDEX_FILE (HEAD tabanlı) ve reset --soft ile kirli yerel geliştirme dosyaları ve önceden sahnelenen index tam korunur hale getirildi. kayıtlar/ yerel taslak dışlama politikası, 5 koruyucu yerel Git ayarı, zarif geri dönüşlü otomatik SSH commit/tag imzalama, SHA-sabitli CI + 4 SSoT sürüm çapası denetimi (--verify-versions), etiketten otomatik idempotent GitHub Release (release.yml + changelog_manager.py release-notes), non-blocking depo koruma yardımcısı (--sync-repo-protection) ile SECURITY.md, CONTRIBUTING.md, pull_request_template.md ve contract.md V9.11.0 senkronizasyonu tamamlandı.
<!-- KPM-ENTRY-END id="CHG-000009" -->

<!-- KPM-ENTRY-START id="CHG-000010" seq="10" version="V9.12.0" timestamp="2026-12-09T08:23:01Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000010] V9.12.0 — 2026-12-09T08:23:01Z (HYBRID)
- **Özet:** Tek tıkla yayın hattı güvenilirlik, SSE canlı akış, kamusal ayarlar arayüzü ve unittest CI iyileştirmeleri
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `baslat.py`, `publish_pipeline.py`, `github_sync.py`, `github_repo_bridge.py`, `automation_config.py`, `sync_security.py`, `cloudflare_purge.py`, `otomasyon-ayarlari.json`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `js/storage/deploy.js`, `js/storage/saves-manager.js`, `js/storage/son-hal-export.js`, `js/storage/public-config-editor.js`, `js/tabs/tab-publish.js`, `css/components.css`, `yayinla.sh`, `deploy/debian13/*`, `tests/*`, `.github/workflows/ci.yml`, `contract.md`
- **Açıklama:**
  Git/SSH zaman aşımı ve kilit serbest bırakma, local_copy OSError/.tmp temizliği, changelog hatasında 4 SSoT geri alma, deployOverride disk okuma, autoBumpPatchIfNoChangelog bağlantısı, sunucu hatasında Cloudflare/GitHub fail-closed koruması, Debian 13 static-site tek-yazıcı kuralı, yan etkisiz Son Hal Test, yayın sonrası otomatik kayıtlar/ yedeği, tek geçişli hook + ayrıştırılmış depo koruma + SSE canlı akış, rsync --delay-updates + 32 MB/parçalı medya yükleme, kamusal ayarlar UI, içerik/sürüm yayın kipi, SSH host-key/passphrase Türkçe yönlendirmeleri ve saf Python stdlib unittest CI paketi eklendi.
<!-- KPM-ENTRY-END id="CHG-000010" -->

<!-- KPM-ENTRY-START id="CHG-000011" seq="11" version="V9.13.0" timestamp="2026-12-09T09:10:49Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000011] V9.13.0 — 2026-12-09T09:10:49Z (HYBRID)
- **Özet:** Git senkronizasyon, tekil kilit/ön-kontrollü yayın hattı, en az ayrıcalık, Debian 13 şablonları ve 59 testlik stdlib otomatik test takımı
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `sync_security.py`, `cloudflare_purge.py`, `github_repo_bridge.py`, `github_sync.py`, `publish_pipeline.py`, `baslat.py`, `.env.example`, `deploy/debian13/site-github-sync@.path`, `deploy/debian13/site-github-sync@.service`, `deploy/debian13/kurulum-github-sync.sh`, `.github/workflows/ci.yml`, `js/storage/deploy.js`, `js/tabs/tab-publish.js`, `js/storage/public-config-editor.js`, `js/storage/son-hal-export.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`, `SECURITY.md`, `tests/`
- **Açıklama:**
  Karapürçek Mahallesi modüler statik site editörünün Git senkronizasyon, tek tıkla yayın hattı, Debian 13 dağıtım şablonları, CI güvenlik taraması ve otomatik test altyapısındaki kritik/orta öncelikli kusurlar giderildi: (1) root_git modunda remoteUrl/origin uyuşmazlık ve protokol doğrulaması (remote_url_mismatch + hedef URL kimlik ortamı); (2) %100 salt-okunur --dry-run (sıfır .git/config, .githooks, HEAD, index, kilit mutasyonu) ve publish_pipeline süreçler arası tek dosya kilidi + canlı sunucu öncesi salt-okunur preflight_github_sync + paylaşılabilir verified_oids tekil tarama önbelleği; (3) 4 SSoT sürüm dosyasında sürüm satırı dışında kirli diff tespitinde fail-closed dirty_source_publish_blocked koruması ve content_only ayrımı; (4) is_placeholder_value() tam-eşleşme/dar regex düzeltmesi (xxx/< içeren gerçek sırlar artık yer tutucu sayılmaz); (5) isolated_worktree çökme sonrası bekleyen commit push kurtarması, çoklu makine/PR sonrası uzak ağaç diff doğrulamalı checkpoint ve fast-forward sonrası taze included_map yenilemesi; (6) tagOk=False durumunun partial / EXIT_PARTIAL (8) olarak API, CLI ve editör arayüzüne taşınması; (7) en az ayrıcalık ve gereksiz yan etki temizliği (GITHUB_SYNC_AUTH_TOKEN yalnız ağ komutlarına + host-kapsamlı credential.https://<host>.helper, Deploy Key auto-signing ve /status ssh-keygen kaldırımı, sync_github_repo_protection rutin yayından çıkarma + mevcut dal kurallarını koruma + ölü ruleset PUT düzeltmesi, baslat.py extra_secrets->runtime_secrets onarımı, cat-file stderr=DEVNULL, build_commit_message root_dir düzeltmesi); (8) Debian 13 şablonlarında assets/ izleme, sleep 2 yerine .~tmp~ yerleşme beklemesi, alan adına özel systemd drop-in ve resmi GitHub SHA256 parmak izi fail-closed doğrulaması; (9) CI yeni dal origin/main merge-base taraması ve 59 testlik sıfır-bağımlılıklı Python stdlib unittest paketi.
<!-- KPM-ENTRY-END id="CHG-000011" -->

<!-- KPM-ENTRY-START id="CHG-000012" seq="12" version="V9.14.0" timestamp="2026-12-09T10:44:01Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000012] V9.14.0 — 2026-12-09T10:44:01Z (FEATURE)
- **Özet:** Çıktı & Yayın sekmesinde tek tıkla syncScope: 'all' otomatik yayınlama entegrasyonu
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `js/storage/public-config-editor.js`, `js/storage/deploy.js`, `js/storage/son-hal-export.js`, `js/tabs/tab-publish.js`, `js/guides/publish-guide-content.js`, `baslat.py`, `publish_pipeline.py`, `github_sync.py`, `tests/test_baslat_api.py`, `tests/test_publish_pipeline.py`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Çıktı & Yayın sekmesi ve üst çubuktaki tek tıkla Yayınla akışı varsayılan olarak syncScope: 'all' tam kapsamı ile çalıştırıldı; arayüze terminal gerektirmeyen Tam Kapsam (all) / Çıktı Paketi (publish) seçicisi ve gerçek zamanlı SSE kapsam/dosya geri bildirimi eklendi; baslat.py ve publish_pipeline.py varsayılanları syncScope: 'all' ile eşitlenip birim/entegrasyon testleri ve contract.md V9.14.0 ile senkronize edildi.
<!-- KPM-ENTRY-END id="CHG-000012" -->

<!-- KPM-ENTRY-START id="CHG-000013" seq="13" version="V9.14.0" timestamp="2026-12-09T11:09:48Z" kind="BUGFIX" author="Yapay Zeka Ajanı" -->
## [CHG-000013] V9.14.0 — 2026-12-09T11:09:48Z (BUGFIX)
- **Özet:** syncScope: 'all' için gerçek .gitignore motoru, savunma derinliği ve fast-forward exclude_realpaths düzeltmesi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `sync_security.py`, `github_sync.py`, `tests/test_sync_security.py`, `tests/test_github_sync.py`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  sync_security.py içinde collect_sync_source_files fonksiyonuna regex kullanmadan doğrudan git check-ignore --stdin -z (NUL/UTF-8, çıkış kodları 0/1/>1, iç içe .gitignore, ! negasyonu, .git/info/exclude ve global gitignore) motoru bağlandı; ikinci güvenlik katmanı (savunma derinliği) olarak check_sensitive_path ve is_runtime_artifact_relpath katmanları .gitignore eksik veya düşmanca negasyonlu olsa bile korunacak biçimde pekiştirildi. github_sync.py içinde fast-forward/checkout sonrası yeniden toplama çağrısına exclude_realpaths=exclude_reals parametresi eklendi; 3 yeni birim/entegrasyon testi ve contract.md güncellemesi tamamlandı.
<!-- KPM-ENTRY-END id="CHG-000013" -->

<!-- KPM-ENTRY-START id="CHG-000014" seq="14" version="V9.14.1" timestamp="2026-12-09T15:10:51Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000014] V9.14.1 — 2026-12-09T15:10:51Z (HYBRID)
- **Özet:** Editör Kılavuzu ve Hassas Bilgiler Kılavuzunun doğrulanmış güncellemesi ve iyileştirilmesi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `css/publish-guide.css`, `js/guides/publish-guide-content.js`, `js/guides/publish-guide-ui.js`, `js/guides/secrets-guide-content.js`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Sağ üstteki Editör Kılavuzu (17 bölüm) ile Hassas Bilgiler Kılavuzu (12 bölüm) contract.md ve kaynak kodla birebir doğrulandı: Yayın Kipi (release/content_only), Senkronizasyon Kapsamı (syncScope: all/publish), Kamusal Otomasyon Ayarları formu, SSE ve otomatik kayıtlar/ yedeği, Son Hal Test yerel varsayılanı (autoPurgeOnExport: false), güncel Nginx CSP şablonu ve Debian static-site Tek Yazıcı Kuralı eklendi. Hassas Bilgiler Kılavuzu içinde kamusal şeffaflık ile kişisel veri/mahremiyet/güvenlik dengesi ve editörün yerleşik denetim adımları netleştirildi; ortak kılavuz modalına aria-current=location aktif bölüm vurgusu eklendi ve 4 SSoT sürüm çapası V9.14.1 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000014" -->

<!-- KPM-ENTRY-START id="CHG-000015" seq="15" version="V9.15.0" timestamp="2026-12-09T15:25:33Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000015] V9.15.0 — 2026-12-09T15:25:33Z (FEATURE)
- **Özet:** Dosyalar, Etkinlikler ve Haberler için askıya alma ve sürükle-bırak sıralama (sayısı ile beraber)
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `contract.md`, `DEGISIKLIKLER.md`, `css/components.css`, `js/core/namespace.js`, `js/core/utils.js`, `js/core/defaults.js`, `js/core/record-summary.js`, `js/core/state.js`, `js/generator/slug-resolver.js`, `js/generator/seo-builder.js`, `js/generator/live-site-shell.js`, `js/generator/live-site-pages.js`, `js/tabs/collection-controls.js`, `js/tabs/tab-dossiers.js`, `js/tabs/tab-activities.js`, `js/tabs/tab-news.js`, `js/tabs/tab-publish.js`, `js/guides/publish-guide-content.js`
- **Açıklama:**
  Dosyalar, Etkinlikler ve Haberler koleksiyonlarına veri kaybı olmadan devre dışı bırakma/yeniden etkinleştirme (suspended) ve paylaşılan js/tabs/collection-controls.js üzerinden kütüphanesiz saf HTML5 sürükle-bırak, dokunmatik pointer, klavye ok tuşu ve yukarı/aşağı sıralama mekanizması eklendi. Editörde sıra numaraları (#1..N), aktif yayın sırası (Yayında • Sıra X/Y), askıda görsel ayrımı (is-suspended) ve bölüm sayaçları güncellendi; Zero-JS statik site derleyicisi, Açık Kayıt Özeti, CSS3 arşiv süzgeci ve yerel SEO/Microdata çıktıları yalnızca aktif kayıtları yayın sırasıyla üretecek biçimde senkronize edildi ve 4 SSoT sürüm çapası V9.15.0 olarak eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000015" -->

<!-- KPM-ENTRY-START id="CHG-000016" seq="16" version="V9.15.1" timestamp="2026-12-09T17:36:01Z" kind="BUGFIX" author="Yapay Zeka Ajanı" -->
## [CHG-000016] V9.15.1 — 2026-12-09T17:36:01Z (BUGFIX)
- **Özet:** KPM-02 ve editör önizlemesinde düzenleme sırasında kaydırma konumunun korunması
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/compiler.js`, `js/app.js`, `js/storage/saves-manager.js`, `js/storage/portable.js`, `js/core/namespace.js`, `js/core/defaults.js`, `Editör.html`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  KPM-02 ve diğer kalıcı kent sorunu dosyalarında Ana Metin ve benzeri alanlar düzenlenirken updateLivePreview() çağrılarının iframe.srcdoc belgesini sıfırdan yüklemesi nedeniyle önizlemenin scrollTop=0 konumuna atması giderildi. Yalnız editör katmanında çalışan sandbox uyumlu kpm-preview-scroll postMessage takibi, render belirteci doğrulaması, kararlı öğe kimliği (getPreviewEntityKey) ve anlık (behavior: instant) geri yükleme eklendi; sayfa geçişleri, çapa hedefleme ve kayıt/yedek yüklemede kaydırma sıfırlanması korundu ve üretilen Zero-JS statik site çıktısına hiçbir JS sızdırılmadığı doğrulandı.
<!-- KPM-ENTRY-END id="CHG-000016" -->

<!-- KPM-ENTRY-START id="CHG-000017" seq="17" version="V9.15.2" timestamp="2026-12-09T17:43:13Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000017] V9.15.2 — 2026-12-09T17:43:13Z (HYBRID)
- **Özet:** Dosya sayfalarındaki bağlam dışı #dosya-ust öğesi ve çapa referansı temizlendi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-pages.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`, `DEGISIKLIKLER.md`, `son-hal/*.html`
- **Açıklama:**
  Bağımsız dosya sayfalarında (#kurumsal-bilgi altında ve <article id="dosya-ust"> üzerinde) bağlamdan kopuk görünüm üreten #dosya-ust çapa bağlantısı ve kimlik niteliği kaldırıldı; Arşiv Kimliği etiketi ile KPM-* dosya kodu, tek <h1> hiyerarşisi ve Schema.org Report HTML5 Microdata bütünlüğü korundu. contract.md ve 4 SSoT sürüm çapası V9.15.2 olarak güncellendi.
<!-- KPM-ENTRY-END id="CHG-000017" -->

<!-- KPM-ENTRY-START id="CHG-000018" seq="18" version="V9.15.3" timestamp="2026-12-09T20:20:39Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000018] V9.15.3 — 2026-12-09T20:20:39Z (HYBRID)
- **Özet:** Kamusal dosyalarda kronolojik güncelleme günlüğü zorunluluğu kaldırıldı ve boş durum tamamen gizlendi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `contract.md`, `DEGISIKLIKLER.md`, `js/core/namespace.js`, `js/core/defaults.js`, `js/core/utils.js`, `js/core/state.js`, `js/core/record-summary.js`, `js/storage/saves-manager.js`, `js/tabs/tab-dossiers.js`, `js/generator/live-site-pages.js`, `js/generator/seo-builder.js`, `js/guides/publish-guide-content.js`
- **Açıklama:**
  Kamusal dosyalarda ve site genelinde Kronolojik Güncelleme Günlüğü (timeline[]) zorunluluğu kaldırıldı; boş veya yalnızca boşluk karakterli taslak satırları eleyen tek doğruluk kaynaklı isValidTimelineEntry / getValidTimelineEntries yardımcıları eklendi ve normalizeSingleDossier, computeOpenRecordSummary ile yedek sayaçlarına bağlandı. Geçerli günlük kaydı 0 olduğunda ziyaretçi çıktısında ve editör önizlemesinde #kronoloji bölümü, başlığı, (0) sayacı, 'Henüz gelişme kaydı eklenmemiş.' boş durum metni, ana sayfa kartındaki '0 kayıt' etiketi ve özet kartındaki 'Günlük Kaydı: 00' hücresi tamamen gizlendi; >=1 geçerli kayıtta ise mevcut semantik HTML5, <time>, Microdata ve çapa yapısı korundu. 4 SSoT sürüm çapası ve contract.md V9.15.3 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000018" -->

<!-- KPM-ENTRY-START id="CHG-000019" seq="19" version="V9.16.0" timestamp="2026-12-09T20:36:04Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000019] V9.16.0 — 2026-12-09T20:36:04Z (HYBRID)
- **Özet:** Ziyaretçi yüzeylerinden Dosya Arşiv Kodu gizlendi ve hover iç dolgulu sıralı numaralandırma eklendi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `js/guides/publish-guide-content.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`, `DEGISIKLIKLER.md`, `son-hal/*.html`, `son-hal/assets/site.css`
- **Açıklama:**
  Dosya Masası (index.html), Kamusal Dosyalar (kamusal-dosyalar.html), tekil dosya sayfaları (<dosya-slug>.html, Arşiv Kimliği hücresi ve Microdata reportNumber dâhil) ile etkinlik/haber çapraz bağlantılarından ziyaretçiye dönük Dosya Arşiv Kodu (KPM-*) gösterimi tamamen kaldırıldı; editör içi recordCode veri bütünlüğü korundu. Dosya Masası (.directory-num), Kamusal Dosyalar başlık solu (.dossier-order-badge) ve okuma odası (.toc-num) için sıfır-JS baştan sona sıralı numaralandırma (01, 02…) ile saf CSS :hover/:focus-within iç dolgu efekti eklendi; 4 SSoT sürüm çapası ve contract.md V9.16.0 olarak eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000019" -->

<!-- KPM-ENTRY-START id="CHG-000020" seq="20" version="V9.17.0" timestamp="2026-12-09T20:46:40Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000020] V9.17.0 — 2026-12-09T20:46:40Z (FEATURE)
- **Özet:** kamusal-dosyalar.html listelemesi Dosya Masası dikey çoklu sütun düzeni, sol numara parlaması ve saf CSS açılış yerleşim animasyonuyla yenilendi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-shell.js`, `js/core/namespace.js`, `js/core/defaults.js`, `Editör.html`, `contract.md`, `son-hal/assets/site.css`
- **Açıklama:**
  kamusal-dosyalar.html arşivi referans .toc-rail (Dosya Masası) görsel diline uyumlu 1/2/3 sütunlu column-first (break-inside: avoid, column-fill: balance) düzene geçirildi; sol .dossier-order-badge üzerinde WCAG uyumlu :hover/:focus-within parlama geçişi ve style-src 'self' CSP uyumlu :nth-of-type() gecikmeli GPU-dostu @keyframes kpmDossierDeskSettle (~0.50s-0.88s, prefers-reduced-motion uyumlu) eklendi.
<!-- KPM-ENTRY-END id="CHG-000020" -->

<!-- KPM-ENTRY-START id="CHG-000021" seq="21" version="V9.18.0" timestamp="2026-12-09T21:03:09Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000021] V9.18.0 — 2026-12-09T21:03:09Z (HYBRID)
- **Özet:** Kamusal dosya numaralaması doğal sayılara (1, 2) çevrildi ve Kamusal Dosyalar sayfası eşikli çok sütunlu dikey akışa geçirildi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/core/utils.js`, `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `js/guides/publish-guide-content.js`, `js/core/namespace.js`, `js/core/defaults.js`, `Editör.html`, `contract.md`, `DEGISIKLIKLER.md`, `son-hal/*.html`, `son-hal/assets/site.css`
- **Açıklama:**
  Tüm kamusal dosya yüzeylerinde (index.html .directory-num, kamusal-dosyalar.html .dossier-order-badge ve <dosya-slug>.html .toc-num) sıfır dolgulu (01, 02...) numaralama yerine formatDossierOrderNumber ile yalın doğal sayı (1, 2...) numaralamasına geçildi; dahili KPM-* arşiv kodları, permalink/slug ve veri şeması bütünlüğü korundu. kamusal-dosyalar.html arşivi resolveDossierColumnCounts (DOSSIER_COLUMN_ITEM_THRESHOLD=5) ve CSS3 :has() değişkenleriyle (--dossier-cols-md, --dossier-cols-lg) az sayıda veya dar süzülmüş dosyada yatay dağılımı önleyen 1 sütunlu dikey akışa, eşik aşımında otomatik 2/3 sütunlu column-first akışa (break-inside: avoid, column-fill: balance, overflow-x: clip) geçirildi. 4 SSoT sürüm çapası ve contract.md V9.18.0 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000021" -->

<!-- KPM-ENTRY-START id="CHG-000022" seq="22" version="V9.19.0" timestamp="2026-12-10T08:43:45Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000022] V9.19.0 — 2026-12-10T08:43:45Z (HYBRID)
- **Özet:** Ortam-bağımsız genel sayfa referansları, Cloudflare Cache uyumlu PDF kaynakça arşivi ve Zero-JS çözüm önerisi bileşeni eklendi.
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `contract.md`, `baslat.py`, `sync_security.py`, `deploy/debian13/nginx-site.conf.template`, `css/components.css`, `js/core/namespace.js`, `js/core/utils.js`, `js/core/defaults.js`, `js/core/state.js`, `js/generator/page-ref-resolver.js`, `js/generator/slug-resolver.js`, `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `js/generator/compiler.js`, `js/tabs/page-ref-picker.js`, `js/tabs/tab-dossiers.js`, `js/tabs/tab-activities.js`, `js/tabs/tab-news.js`, `tests/test_sync_security.py`, `tests/test_baslat_api.py`
- **Açıklama:**
  Tüm editör sayfaları ve çapa hedefleri için yerel veya alan adı öneklerinden arındırılmış göreceli referans çözümleyicisi (page-ref-resolver.js + page-ref-picker.js) eklendi. Kamusal Dosyalara dilekçe ve resmî kurum cevapları için içerik-hash sürümlü assets PDF kaynakça arşivi (DigitalDocument Microdata, Cloudflare Cache uyumlu immutable başlıklar ve güvenli binary PDF akışı) eklendi. Çözüm Önerileri ve İyileştirme Hedefi bölümü tamamen Zero-JS HTML5+CSS3 tasarımına dönüştürüldü ve contract.md V9.19.0 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000022" -->

<!-- KPM-ENTRY-START id="CHG-000023" seq="23" version="V9.20.0" timestamp="2026-12-30T18:31:31Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000023] V9.20.0 — 2026-12-30T18:31:31Z (HYBRID)
- **Özet:** Kamusal Dosyalar açıklaması, çözüm hedefi etiketi temizliği, varsayılan kapalı ekosistem ve telefon devre dışı/+90 500 000 00 00 güncellemesi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `contract.md`, `js/core/namespace.js`, `js/core/defaults.js`, `js/core/utils.js`, `js/core/state.js`, `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `js/generator/seo-builder.js`, `js/tabs/tab-about.js`, `js/tabs/tab-contact.js`, `js/guides/publish-guide-content.js`, `son-hal/`
- **Açıklama:**
  son-hal/kamusal-dosyalar.html ve şablon giriş metni 'Doğrulanabilir veri göstergeleri, açık gerekçeler ve tarihli gelişme günlükleriyle Karapürçek Mahallesi dosyaları' olarak güncellendi. Çözüm Önerileri ve İyileştirme Hedefi kartlarındaki 'İyileştirme Hedefi N' etiketleri ve ölü .solution-step-kicker CSS seçicisi kaldırılarak yalnızca sol rakam rozeti korundu. Hakkında bölümündeki Bağlantılı Ekosistem varsayılan olarak devre dışı (ecosystemEnabled: false) ayarlandı. İletişim modülüne varsayılan kapalı contact.phoneEnabled anahtarı eklendi, iletisim.html çıktısında ve ContactPoint Microdata içinde telefon/mesajlaşma öğeleri varsayılan olarak devre dışı bırakıldı ve proje genelindeki kayıtlı/varsayılan telefon numarası +90 500 000 00 00 olarak eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000023" -->

<!-- KPM-ENTRY-START id="CHG-000024" seq="24" version="V9.21.0" timestamp="2026-12-30T18:51:19Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000024] V9.21.0 — 2026-12-30T18:51:19Z (FEATURE)
- **Özet:** Kamusal Dosyalar Dosya Kapsamı bölümüne çoklu görsel ekleme, içerik-hash'li dışa aktarım ve Zero-JS CSS3 görüntüleme eklendi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `contract.md`, `css/components.css`, `js/core/namespace.js`, `js/core/defaults.js`, `js/core/state.js`, `js/tabs/dossier-scope-media.js`, `js/tabs/tab-dossiers.js`, `js/generator/slug-resolver.js`, `js/generator/compiler.js`, `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`
- **Açıklama:**
  Her kamusal dosyanın Dosya Kapsamı bölümüne isteğe bağlı, geriye dönük uyumlu scopeImages[] görsel alanı ve izole editör modülü (js/tabs/dossier-scope-media.js) eklendi. Çoklu yerel görsel seçimi (PNG/JPEG/WebP/GIF, en fazla 3 MB), bozuk dosya reddi, doğal piksel boyutu (width/height) algılama, alt/caption/takenAt/source düzenleme, sıralama ve silme sağlandı. Dışa aktarımda görseller HTML içine gömülmeden CRC-32 içerik-hash'li assets/<slug>-kapsam-<n>-<hash8>.<ext> ikili dosyaları olarak paketlenir; üretilen statik sitede Zero-JS responsive <figure>/<figcaption> ızgarası, saf CSS3 :target büyütme incelemesi ve schema.org/ImageObject Microdata üretilir.
<!-- KPM-ENTRY-END id="CHG-000024" -->

<!-- KPM-ENTRY-START id="CHG-000025" seq="25" version="V9.21.1" timestamp="2026-12-30T18:59:03Z" kind="BUGFIX" author="Yapay Zeka Ajanı" -->
## [CHG-000025] V9.21.1 — 2026-12-30T18:59:03Z (BUGFIX)
- **Özet:** Editör önizlemesinde Dosya Kapsamı görseline tıklanınca editör içinde editör açılması hatası düzeltildi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/compiler.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`
- **Açıklama:**
  srcdoc tabanlı #livePreviewFrame içinde #kapsam-buyut-* ve #kapsam-kart-* bağlantılarında ev.preventDefault() atlandığı için tarayıcının fragmanı üst Editör.html adresine çözümleyerek ikinci bir editör yüklemesi giderildi. Önizleme köprüsünde tüm fragman tıklamalarında ev.preventDefault() zorunlu kılındı ve lightbox açma/kapama (Escape dahil) yalnızca önizleme katmanında yönetildi; üretilen Zero-JS statik sitede saf CSS3 :target davranışı korundu.
<!-- KPM-ENTRY-END id="CHG-000025" -->

<!-- KPM-ENTRY-START id="CHG-000026" seq="26" version="V9.22.0" timestamp="2026-12-30T19:26:04Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000026] V9.22.0 — 2026-12-30T19:26:04Z (FEATURE)
- **Özet:** Kamusal dosyalarda isimlendirilmiş görsel yükleme ve #görsel-ismi# metin içi yerleştirme
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/inline-image-resolver.js`, `js/core/state.js`, `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `js/tabs/dossier-scope-media.js`, `js/tabs/tab-dossiers.js`, `css/components.css`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`
- **Açıklama:**
  Kamusal dosya scopeImages[] öğelerine Türkçe slug normalizasyonlu ve çakışma önlemeli benzersiz name alanı eklendi. Editör görsel kartında #<görsel-ismi># gösterimi, çakışma kontrollü yeniden adlandırma (metindeki referansları otomatik eşitleme), tek tık kopyala/metne ekle ve kullanım durumu rozeti sunuldu. İzole js/generator/inline-image-resolver.js modülü ile body ve solutionProposal içindeki #görsel-ismi# belirteçleri hem önizlemede hem Zero-JS statik çıktıda <p>/<li>/<ul>/<ol> dışına bölünerek geçerli HTML5 <figure> + CSS3 :target lightbox + ImageObject Microdata olarak yerleştirilir; çağrılan görseller eski sabit galeride mükerrer gösterilmez, çağrılmayanlar geriye dönük uyumlu korunur ve eşleşmeyen belirteçler kırık <img> üretmeden düz metin bırakılır.
<!-- KPM-ENTRY-END id="CHG-000026" -->

<!-- KPM-ENTRY-START id="CHG-000027" seq="27" version="V9.22.1" timestamp="2026-12-30T19:59:28Z" kind="BUGFIX" author="Yapay Zeka Ajanı" -->
## [CHG-000027] V9.22.1 — 2026-12-30T19:59:28Z (BUGFIX)
- **Özet:** Görselli kamusal dosyada yönetici özeti metin düzenleme hantallığı giderildi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/storage/autosave.js`, `js/core/record-summary.js`, `js/generator/compiler.js`, `js/generator/inline-image-resolver.js`, `js/tabs/tab-dossiers.js`, `js/tabs/tab-router.js`, `js/app.js`, `js/storage/saves-manager.js`, `js/storage/portable.js`, `js/storage/son-hal-export.js`, `js/storage/deploy.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`
- **Açıklama:**
  Görselli kamusal dosyalarda yönetici özeti (summary) düzenlenirken her tuşta tam state derin klonlaması + senkron localStorage yazımı ve 60 ms sonunda 3+ MB iframe.srcdoc yeniden derlemesi/görsel decode kaynaklı gecikme giderildi: sıfır-klon güvenli JSON serileştirme, 400 ms debounce + yaşam döngüsü/kayıt/dışa aktarım/yayın flush garantisi, özet kartı DOM imza önbelleği, tek escapeHtml(src) geçişi ve yalnız editör önizleme köprüsüne izole kpm-preview-patch (textContent/attribute) hızlı yolu eklendi; Zero-JS statik site çıktısı ve SEO/Microdata kuralları korundu.
<!-- KPM-ENTRY-END id="CHG-000027" -->

<!-- KPM-ENTRY-START id="CHG-000028" seq="28" version="V9.23.0" timestamp="2026-12-30T20:12:40Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000028] V9.23.0 — 2026-12-30T20:12:40Z (FEATURE)
- **Özet:** Kamusal dosyalarda Çözüm Önerileri ve İyileştirme Hedefi bölümünün editörden isteğe bağlı devre dışı bırakılabilmesi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `css/components.css`, `js/core/namespace.js`, `js/core/defaults.js`, `js/core/state.js`, `js/tabs/tab-dossiers.js`, `js/tabs/dossier-scope-media.js`, `js/generator/live-site-pages.js`, `js/generator/inline-image-resolver.js`, `js/generator/page-ref-resolver.js`, `contract.md`
- **Açıklama:**
  dossiers[].solutionSectionEnabled boolean alanı (varsayılan ve geriye dönük uyumlu undefined -> true), erişilebilir role='switch' anahtarı (toggleDossierSolutionSection), <fieldset disabled> ile yıkıcı olmayan veri koruma, liste özetinde 'Çözüm Bölümü Kapalı' rozeti, renderSolutionHubHtml üzerinde #cozum-ve-ilerleme bloğunun sıfır kalıntıyla dışlanması ve inline-image-resolver/page-ref-resolver/dossier-scope-media tutarlılık kontrolleri eklendi. Sürüm V9.23.0 olarak 4 SSoT çapasında ve contract.md içinde eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000028" -->

<!-- KPM-ENTRY-START id="CHG-000029" seq="29" version="V9.23.1" timestamp="2026-12-30T20:24:09Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000029] V9.23.1 — 2026-12-30T20:24:09Z (FEATURE)
- **Özet:** Anasayfa dizin başlığı 'Mahalle Dosyaları Dizini' olarak güncellendi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-pages.js`, `js/generator/page-ref-resolver.js`, `son-hal/index.html`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`
- **Açıklama:**
  Anasayfa (index.html) dizin bölümü başlığı (#dosya-dizini-baslik) ve iç sayfa referans seçicisindeki çapa etiketi 'Kalıcı Kent Dosyaları Dizini' yerine vatandaş odaklı 'Mahalle Dosyaları Dizini' olarak güncellendi; son-hal/index.html çıktısı, 4 SSoT sürüm çapası (V9.23.1) ve contract.md eşitlendi. Kalıcı kent sorunu dosyası mimarisi, permalink/çapalar, Microdata, yerel SEO ve Zero-JS kuralı korundu.
<!-- KPM-ENTRY-END id="CHG-000029" -->

<!-- KPM-ENTRY-START id="CHG-000030" seq="30" version="V9.24.0" timestamp="2026-12-31T09:19:54Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000030] V9.24.0 — 2026-12-31T09:19:54Z (HYBRID)
- **Özet:** Harekete Geçelim kırmızı CTA, büyük Eylem Adımları kutusu, yıldızlı kalın metin ve 4 hazır dilekçe alt sayfa altyapısı
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `css/components.css`, `js/core/namespace.js`, `js/core/utils.js`, `js/core/defaults.js`, `js/core/state.js`, `js/generator/slug-resolver.js`, `js/generator/page-ref-resolver.js`, `js/generator/seo-builder.js`, `js/generator/live-site-shell.js`, `js/generator/live-site-pages.js`, `js/generator/compiler.js`, `js/tabs/tab-activities.js`, `contract.md`, `son-hal/`
- **Açıklama:**
  Kamusal dosyalarda Harekete Geçelim kırmızı CTA adacığı varsayılanlaştırıldı; Etkinlikler Eylem Adımları kutusu büyütüldü; yıldızlı metin (**...**/*...*) güvenli <strong> biçimlendirmesi eklendi; ortak dilekçe başvuruları için 4 hazır dilekçe çapası ve bağımsız Zero-JS hazir-dilekce-*.html alt sayfaları oluşturuldu; İlgili Kurumlardan Gönderim Yönlendirmesi alt sayfaların en altına taşındı; İlgili Sayfa Bağlantısı büyütüldü ve Yerel Kapsam/Katılım İlkeleri/Bağlı Kalıcı Kent Dosyası adacığı ortak dilekçe şablonundan tamamen kaldırıldı.
<!-- KPM-ENTRY-END id="CHG-000030" -->

<!-- KPM-ENTRY-START id="CHG-000031" seq="31" version="V9.25.0" timestamp="2026-12-31T09:43:40Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000031] V9.25.0 — 2026-12-31T09:43:40Z (HYBRID)
- **Özet:** Ortak dilekçe başlığı 'Önemli Noktalar', açıklama temizliği ve *metin* kalın/yıldızsız kopyalama
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `contract.md`, `js/core/namespace.js`, `js/core/defaults.js`, `js/generator/page-ref-resolver.js`, `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `js/tabs/tab-activities.js`, `son-hal/`
- **Açıklama:**
  Ortak dilekçe ve etkinlik sayfalarındaki 'Nasıl Katılabilirsiniz? — Eylem Adımları' başlığı, çapa etiketi ve editör alan etiketi 'Önemli Noktalar' olarak güncellendi. '#hazir-dilekceler' altındaki gereksiz '.petition-anchors-lead' giriş açıklaması, yetim '<div>' kapsayıcısı ve kullanılmayan CSS kuralı tüm katmanlardan temizlendi. Hazır dilekçe taslaklarında ('hazir-dilekce-*.html') editörde '*metin*' biçimiyle yazılan bölümlerin 'formatPetitionDraftHtml' üzerinden XSS-güvenli Zero-JS '<strong>' olarak kalın gösterilmesi ve panoya yıldızsız, satır sonları korunmuş düz metin olarak kopyalanması sağlandı; 'son-hal/', 4 SSoT sürüm çapası (V9.25.0) ve 'contract.md' eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000031" -->

<!-- KPM-ENTRY-START id="CHG-000032" seq="32" version="V9.26.0" timestamp="2026-12-31T10:15:05Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000032] V9.26.0 — 2026-12-31T10:15:05Z (FEATURE)
- **Özet:** Hazır dilekçelerde adacık dışı karakter sayacı ve 3000 karakter eşiğinde CİMER filtrelemesi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `contract.md`, `js/core/namespace.js`, `js/core/defaults.js`, `js/generator/page-ref-resolver.js`, `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `js/tabs/tab-activities.js`, `son-hal/`
- **Açıklama:**
  Hazır dilekçe alt sayfalarında (hazir-dilekce-*.html) dilekçe metni adacığının (<pre class='petition-draft-box'>) dışına ve hemen altına, yıldızsız kopyalanabilir gerçek metin üzerinden tek doğruluk kaynağıyla (countPetitionDraftCharacters) hesaplanan Zero-JS karakter sayacı (.petition-char-meta) eklendi; editörde canlı sayaç ve durum rozeti kuruldu. Dilekçe metni 3000 karakter ve üzerindeyken (PETITION_CIMER_CHAR_LIMIT = 3000) 'İlgili Kurumlardan Gönderim Yönlendirmesi' (#kurum-kanallari) bölümünden CİMER seçeneği derleme anında HTML çıktısından tamamen çıkarılır (CSS gizleme/JS yok); editörde kaynak channels[] verisi korunarak metin 2999 ve altına indiğinde CİMER otomatik geri döner. Tek kalan kanal için .is-single ızgarası ve CİMER tek kanalsa boş kapsayıcı önleme sağlandı; 4 SSoT sürüm çapası (V9.26.0) ve contract.md eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000032" -->

<!-- KPM-ENTRY-START id="CHG-000033" seq="33" version="V9.26.1" timestamp="2026-12-31T10:21:26Z" kind="BUGFIX" author="Yapay Zeka Ajanı" -->
## [CHG-000033] V9.26.1 — 2026-12-31T10:21:26Z (BUGFIX)
- **Özet:** CİMER karakter eşiği 3000 dâhil kabul (> 3000 / 3001+ hariç) olarak düzeltildi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `contract.md`, `js/core/namespace.js`, `js/core/defaults.js`, `js/generator/page-ref-resolver.js`, `js/generator/live-site-pages.js`, `js/tabs/tab-activities.js`
- **Açıklama:**
  CİMER 3000 karakterlik başvuruları kabul edip yalnızca 3000 karakter üstünü (3001+) reddettiği için shouldExcludeCimerChannel eşik koşulu count >= 3000 yerine count > 3000 olarak düzeltildi. 0-3000 karakter (3000 dâhil) aralığında CİMER yönlendirmesi görünür kalır; 3001 ve üzeri karakterlerde derleme anında HTML çıktısından çıkarılır. Editör sayaç mesajları, statik sayfa açıklama notu, 4 SSoT sürüm çapası (V9.26.1) ve contract.md eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000033" -->

<!-- KPM-ENTRY-START id="CHG-000034" seq="34" version="V9.26.2" timestamp="2026-12-31T10:29:34Z" kind="CONTENT" author="Yapay Zeka Ajanı" -->
## [CHG-000034] V9.26.2 — 2026-12-31T10:29:34Z (CONTENT)
- **Özet:** 3000 karakter üstü hazır dilekçe CİMER ziyaretçi bilgi metni güncellendi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `contract.md`, `js/core/namespace.js`, `js/core/defaults.js`, `js/generator/live-site-pages.js`
- **Açıklama:**
  Hazır dilekçe alt sayfalarında 3000 karakter sınırını aşan (3001+) dilekçelerde dilekçe adacığının hemen altında gösterilen .petition-char-meta-note metni 'CİMER sistemi maksimum 3000 karakter uzunluğundaki başvurulara izin verdiği için bu başvuru CİMER'\''den gönderilemez.' olarak güncellendi; 4 SSoT sürüm çapası (V9.26.2) ve contract.md eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000034" -->

<!-- KPM-ENTRY-START id="CHG-000035" seq="35" version="V9.26.3" timestamp="2026-12-31T10:33:40Z" kind="CONTENT" author="Yapay Zeka Ajanı" -->
## [CHG-000035] V9.26.3 — 2026-12-31T10:33:40Z (CONTENT)
- **Özet:** Ziyaretçi CİMER uyarı notu kaldırıldı, yalnızca 'Dilekçe uzunluğu: X karakter' bırakıldı
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `contract.md`, `js/core/namespace.js`, `js/core/defaults.js`, `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`
- **Açıklama:**
  Hazır dilekçe alt sayfalarındaki ziyaretçiye gösterilen .petition-char-meta-note CİMER uyarı metni ve artık kullanılmayan .is-cimer-limit/.petition-char-meta-note CSS kuralları tamamen kaldırıldı; dilekçe adacığının dışında ve hemen altında yalnızca 'Dilekçe uzunluğu: X karakter' bilgisi bırakıldı (> 3000 karakterde CİMER kanalının derleme anında çıkarılması ve editör canlı sayacı korundu). 4 SSoT sürüm çapası (V9.26.3) ve contract.md eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000035" -->

<!-- KPM-ENTRY-START id="CHG-000036" seq="36" version="V9.27.0" timestamp="2026-12-31T11:12:35Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000036] V9.27.0 — 2026-12-31T11:12:35Z (FEATURE)
- **Özet:** Hazır dilekçe sayfalarında Zero-JS tam, bölüm/paragraf ve serbest kısmi kopyalama
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/page-ref-resolver.js`, `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `js/tabs/tab-activities.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe alt sayfalarına (hazir-dilekce-*.html) tekil semantik <pre itemprop='articleBody'> üzerinde içerik tekrarı üretmeden çalışan saf HTML5 <input type='radio'> + CSS3 :checked ~ tabanlı Tamamını Seç, Bölüm / Paragraf Seç (formatPetitionDraftBlocksHtml) ve Serbest Kısmi Seçim kipleri eklendi. Mod çubuğu, kipe özel Türkçe yönlendirmeler, karakter sayacı ve kalıcı bağlantı # işaretleri user-select: none ile kopyadan izole edildi; @media print ile baskı/PDF çıktılarında kopyalama kontrolleri gizlendi. Editör açıklamaları, 4 SSoT sürüm çapası (V9.27.0) ve contract.md güncellendi.
<!-- KPM-ENTRY-END id="CHG-000036" -->

<!-- KPM-ENTRY-START id="CHG-000037" seq="37" version="V9.27.1" timestamp="2026-12-31T11:45:37Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000037] V9.27.1 — 2026-12-31T11:45:37Z (HYBRID)
- **Özet:** Dilekçe kip açıklamaları serbest seçime açılıp sadeleştirildi ve önizleme CSS kaynak haritası hatası giderildi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-shell.js`, `js/generator/live-site-pages.js`, `js/generator/compiler.js`, `js/app.js`, `baslat.py`, `tests/test_baslat_api.py`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`, `DEGISIKLIKLER.md`, `son-hal/`
- **Açıklama:**
  Hazır dilekçe alt sayfalarındaki .petition-copy-guides ve .petition-copy-hint açıklamaları user-select: text ile serbest metin seçimine açıldı; Tamamını Seç açıklaması 'Dilekçe kutusuna tek tık veya dokunuşla metnin tamamını seçin', Bölüm / Paragraf Seç açıklaması 'Almak istediğiniz paragrafa tek tıkla dokunup metni seçin.' olarak birebir sadeleştirildi. Yerel HTTP sunucusu (baslat.py) üzerinde editör önizlemesinin (about:srcdoc) satır içi <style> kaynaklı Firefox DevTools boş source map URL hatasını kök nedeninden gidermek için bellek içi /api/preview/site.css uç noktası ve <link rel='stylesheet'> desteği eklendi (file:// geri dönüşü ve Zero-JS dışa aktarım korundu). 4 SSoT sürüm çapası (V9.27.1), birim testleri, son-hal/ çıktıları ve contract.md eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000037" -->

<!-- KPM-ENTRY-START id="CHG-000038" seq="38" version="V9.28.0" timestamp="2026-12-31T11:54:12Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000038] V9.28.0 — 2026-12-31T11:54:12Z (FEATURE)
- **Özet:** Hazır dilekçe Tamamını Seç kipine tüm metin açık kırmızı kaplama efekti eklendi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-shell.js`, `son-hal/assets/site.css`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe alt sayfalarında (hazir-dilekce-*.html) Tamamını Seç kipi aktifken dilekçe kutusu üzerine gelindiğinde (:hover) veya klavye ile odaklanıldığında (:focus-visible), Bölüm / Paragraf Seç kipindekiyle birebir aynı saf CSS3 açık kırmızı kaplama efektinin (background: var(--accent-primary-soft); box-shadow: 0 0 0 2px var(--accent-primary-soft)) tüm .petition-draft-block metin bloklarına uygulanması sağlandı. Kaplama yalnızca .petition-draft-block üzerinde tanımlanarak çift katmanlı opaklık, düzen kayması ve kontrast kaybı önlendi; Zero-JS, yerel SEO/Microdata, @media print temizliği, son-hal/assets/site.css, 4 SSoT sürüm çapası (V9.28.0) ve contract.md eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000038" -->

<!-- KPM-ENTRY-START id="CHG-000039" seq="39" version="V9.28.1" timestamp="2026-12-31T12:09:32Z" kind="CONTENT" author="Yapay Zeka Ajanı" -->
## [CHG-000039] V9.28.1 — 2026-12-31T12:09:32Z (CONTENT)
- **Özet:** Serbest Kısmi Seçim yönlendirme metnindeki tekrarlı ön ek kaldırıldı
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-pages.js`, `son-hal/hazir-dilekce-308-baslangic-duragi-31339-degisikligi.html`, `son-hal/hazir-dilekce-308-klon-yeni-ring-hatlari.html`, `son-hal/hazir-dilekce-308-sefer-sayilarinin-arttirilmasi.html`, `son-hal/hazir-dilekce-mamak-tren-istasyonu-ring-hatti.html`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe alt sayfalarındaki Serbest Kısmi Seçim yönlendirme paragrafından (.petition-copy-hint--free) 'Serbest Kısmi Seçim:' kalın ön eki kaldırılarak diğer iki kip açıklamasıyla yalın Türkçe biçimde eşitlendi; 4 statik son-hal/hazir-dilekce-*.html çıktısı, 4 SSoT sürüm çapası (V9.28.1) ve contract.md senkronize edildi.
<!-- KPM-ENTRY-END id="CHG-000039" -->

<!-- KPM-ENTRY-START id="CHG-000040" seq="40" version="V9.28.2" timestamp="2026-12-31T12:13:54Z" kind="CONTENT" author="Yapay Zeka Ajanı" -->
## [CHG-000040] V9.28.2 — 2026-12-31T12:13:54Z (CONTENT)
- **Özet:** Serbest Kısmi Seçim yönlendirme metni 'istediğiniz bölgeyi' olarak sadeleştirildi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-pages.js`, `son-hal/hazir-dilekce-308-baslangic-duragi-31339-degisikligi.html`, `son-hal/hazir-dilekce-308-klon-yeni-ring-hatlari.html`, `son-hal/hazir-dilekce-308-sefer-sayilarinin-arttirilmasi.html`, `son-hal/hazir-dilekce-mamak-tren-istasyonu-ring-hatti.html`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe alt sayfalarındaki Serbest Kısmi Seçim yönlendirme metni (.petition-copy-hint--free) 'Dilekçe metni içinde istediğiniz bölgeyi fareyle sürükleyerek ya da mobilde basılı tutup kaydırarak serbestçe seçip kopyalayın.' olarak sadeleştirildi; 4 statik son-hal/hazir-dilekce-*.html çıktısı, 4 SSoT sürüm çapası (V9.28.2) ve contract.md senkronize edildi.
<!-- KPM-ENTRY-END id="CHG-000040" -->

<!-- KPM-ENTRY-START id="CHG-000041" seq="41" version="V9.29.0" timestamp="2026-12-31T15:40:43Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000041] V9.29.0 — 2026-12-31T15:40:43Z (HYBRID)
- **Özet:** Ortak dilekçe özet kartı CİMER kurum kanalı sayım SSoT düzeltmesi ve halka açılış öncesi güvenlik/SEO/404 sertleştirmesi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/page-ref-resolver.js`, `js/generator/live-site-pages.js`, `js/generator/seo-builder.js`, `js/generator/live-site-shell.js`, `js/generator/slug-resolver.js`, `js/generator/compiler.js`, `js/core/state.js`, `js/tabs/tab-activities.js`, `js/storage/secrets-injector.js`, `baslat.py`, `deploy/debian13/nginx-site.conf.template`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`, `tests/test_baslat_api.py`, `tests/test_debian13_and_ci.py`
- **Açıklama:**
  Hazır dilekçelerin tamamında CİMER (>3000 krk) gizliyken ortak dilekçe özet kartı ve editör rozetlerinin CİMER'i kurum kanalı sayısından hariç tutması, en az bir dilekçede görünürse tekrarsız eklemesi ve boş/gizli listelerde tutarsız metin/NaN üretmemesi için summarizeEffectivePetitionChannels SSoT eklendi. Halka açılış öncesi denetimde saptanan Türkçe sıra sayısı noktası (397. Cadde) ve ebeveyn özet kaynaklı meta description kırılmaları, eski buluşma takvimi SEO göçü, kelime ortası kart özeti kırpması, mobil scroll-margin-top eksikliği, özel Zero-JS 404.html ve Nginx error_page 404 desteği, editör CSS seçici enjeksiyonu, kanal URL doğrulaması ve secrets-injector yer tutucu yanlış pozitifleri giderildi.
<!-- KPM-ENTRY-END id="CHG-000041" -->

<!-- KPM-ENTRY-START id="CHG-000042" seq="42" version="V9.29.1" timestamp="2026-12-31T18:26:03Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000042] V9.29.1 — 2026-12-31T18:26:03Z (HYBRID)
- **Özet:** Canlı kurulum sürtünmelerini gideren kılavuz güncellemesi, yayın GitHub hata gösterimi ve Debian 13 Nginx 512 MB şablon düzeltmesi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/guides/publish-guide-content.js`, `js/guides/secrets-guide-content.js`, `js/tabs/tab-publish.js`, `deploy/debian13/nginx-512mb.conf`, `tests/test_debian13_and_ci.py`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Canlı Debian 13 + Nginx + Cloudflared + Cloudflare + GitHub kurulumunda yaşanan 8 gerçek sürtünme giderildi: Cloudflare yeni API Token (Start from scratch -> Start with a Zone policy) ve Zero-JS uyumlu ayarlar (Security -> Settings / WAF -> Settings -> Email Address Obfuscation: OFF, Rocket Loader: OFF, Web Analytics: OFF + Purge Everything), Always Use HTTPS yolu ve yerel Nginx return 301 döngü yasağı, SSH kullanıcısı (yayinci -> root/özel kullanıcı) ayarı ile eksik web kökü rsync kod 11 çözümü, sunucuda depo klonu gerektirmeyen kendi kendine yeterli Nginx (404.html + .pdf + çakışmasız 99-rockpis-512mb.conf) ve Cloudflared (gerçek UUID okuma + --overwrite-dns code 1003 + 512mb-limit.conf) komutları, GitHub Fine-Grained PAT Workflows izni ve Linguist dil çubuğu açıklaması kılavuzlara işlendi; tab-publish.js içinde commitSubject doluyken gizlenen GitHub hata satırı görünür kılındı ve deploy/debian13/nginx-512mb.conf Debian 13 çakışmasız hale getirildi.
<!-- KPM-ENTRY-END id="CHG-000042" -->

<!-- KPM-ENTRY-START id="CHG-000043" seq="43" version="V9.30.0" timestamp="2026-12-31T18:39:47Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000043] V9.30.0 — 2026-12-31T18:39:47Z (FEATURE)
- **Özet:** Hazır dilekçe sayfalarına OPSİYONEL KİŞİSEL DENEYİM kalıcı uyarı kutusu ve Zero-JS CSS3 kopyalama hatırlatma kutucuğu eklendi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/petition-warning.js`, `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `son-hal/assets/site.css`, `son-hal/hazir-dilekce-*.html`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe alt sayfaları (hazir-dilekce-*.html) için izole js/generator/petition-warning.js modülü oluşturularak seçim kipi açıklamasının hemen altına user-select: none korumalı ve WCAG AAA kontrastlı kalıcı OPSİYONEL KİŞİSEL DENEYİM uyarı kutusu (.petition-personal-warning) eklendi. Üretilen statik sitede Zero-JS kuralını yüzde yüz koruyarak dilekçe kutusuna odaklanma/tıklama/seçim kipi etkileşiminde sıfır CLS (position: fixed) ile açılan, gövdesi pointer-events: none ve saf HTML5 checkbox ile kapatılabilen CSS3 hatırlatma kutucuğu (.petition-copy-reminder) entegre edildi; son-hal çıktısı, 4 SSoT sürüm çapası ve contract.md V9.30.0 sürümüyle eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000043" -->

<!-- KPM-ENTRY-START id="CHG-000044" seq="44" version="V9.30.1" timestamp="2026-12-31T18:51:30Z" kind="BUGFIX" author="Yapay Zeka Ajanı" -->
## [CHG-000044] V9.30.1 — 2026-12-31T18:51:30Z (BUGFIX)
- **Özet:** Hazır dilekçe uyarı kutucukları metni seçilebilir yapıldı ve 'düzenlemeyi unutmayın!' olarak güncellendi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/petition-warning.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `son-hal/assets/site.css`, `son-hal/hazir-dilekce-*.html`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe sayfalarındaki kalıcı uyarı kutusu (.petition-personal-warning) ve Zero-JS CSS3 hatırlatma kutucuğunda (.petition-copy-reminder) metin 'OPSİYONEL KİŞİSEL DENEYİM kısmını düzenlemeyi unutmayın!' olarak güncellendi; her iki kutucuktaki metinler user-select: text ile serbest seçime açıldı, hatırlatma kutucuğu görünürken pointer-events: auto ve tabindex='-1' (:focus/:focus-within) ile seçim süresince açık kalacak şekilde güncellendi; 4 SSoT sürüm çapası, son-hal çıktısı ve contract.md V9.30.1 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000044" -->

<!-- KPM-ENTRY-START id="CHG-000045" seq="45" version="V9.30.2" timestamp="2026-12-31T18:59:56Z" kind="BUGFIX" author="Yapay Zeka Ajanı" -->
## [CHG-000045] V9.30.2 — 2026-12-31T18:59:56Z (BUGFIX)
- **Özet:** Hazır dilekçe hatırlatma kutucuğu kapatıldığında sayfanın en aşağısına kayması düzeltildi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/petition-warning.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `son-hal/assets/site.css`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe sayfalarındaki .petition-reminder-dismiss gizli onay kutusu .sr-only üzerinden position: absolute alarak uzun dilekçe kutusunun en altında konumlandığından Kapat × tıklandığında tarayıcı odaklanan onay kutusunu görünür alana kaydırarak sayfayı en aşağıya atıyordu. .petition-reminder-dismiss kuralına position: fixed; right: 24px; bottom: 24px; eklenerek tüm kaydırma konumlarında 0 px kaydırma sıçraması sağlandı; son-hal/assets/site.css, 4 SSoT sürüm çapası ve contract.md V9.30.2 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000045" -->

<!-- KPM-ENTRY-START id="CHG-000046" seq="46" version="V9.30.3" timestamp="2026-12-31T19:09:53Z" kind="BUGFIX" author="Yapay Zeka Ajanı" -->
## [CHG-000046] V9.30.3 — 2026-12-31T19:09:53Z (BUGFIX)
- **Özet:** Canlı sitede immutable CSS önbelleğinin eski stilleri tutmasını önlemek için assets/site.css?v=<hash8> sürümlemesi eklendi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-shell.js`, `js/generator/compiler.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `son-hal/*.html`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Canlı Nginx /assets/ konumunun Cache-Control: public, max-age=86400, immutable döndürmesi nedeniyle sürümsüz assets/site.css bağlantısı tarayıcı disk önbelleğinde 24 saat eski stili tutuyordu. live-site-shell.js (computeStaticAssetHash8) ve compiler.js içine deterministik 8 haneli içerik-hash sürümlemesi (assets/site.css?v=<hash8>) eklendi; disk üzerindeki assets/site.css dosya adı ve 29 dosyalık paket yapısı korundu, 4 SSoT sürüm çapası ve contract.md V9.30.3 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000046" -->

<!-- KPM-ENTRY-START id="CHG-000047" seq="47" version="V9.30.4" timestamp="2026-12-31T19:13:16Z" kind="CONTENT" author="Yapay Zeka Ajanı" -->
## [CHG-000047] V9.30.4 — 2026-12-31T19:13:16Z (CONTENT)
- **Özet:** Hazır dilekçe sayfalarında Serbest Kısmi Seçim açıklaması sadeleştirildi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-pages.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `son-hal/hazir-dilekce-*.html`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe alt sayfalarındaki (hazir-dilekce-*.html) Serbest Kısmi Seçim yönlendirme açıklaması 'Dilekçe metni içinde istediğiniz bölgeyi serbestçe seçip kopyalayın.' olarak sadeleştirildi; 4 SSoT sürüm çapası, son-hal çıktısı ve contract.md V9.30.4 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000047" -->

<!-- KPM-ENTRY-START id="CHG-000048" seq="48" version="V9.30.5" timestamp="2026-12-31T19:43:19Z" kind="BUGFIX" author="Yapay Zeka Ajanı" -->
## [CHG-000048] V9.30.5 — 2026-12-31T19:43:19Z (BUGFIX)
- **Özet:** Hazır dilekçe sayfalarında Tamamını Seç kipi mobil/dokunmatik ortamlarda saf CSS3 ile devre dışı bırakıldı
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-shell.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `son-hal/assets/site.css`, `son-hal/*.html`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe alt sayfalarındaki Tamamını Seç kipinde user-select: all, pointer-events: none ve :hover/:focus-visible açık kırmızı kaplama kuralları saf CSS3 @media (hover: hover) and (pointer: fine) kapsamına alınarak masaüstü/fare deneyimi korundu; @media (hover: none), (pointer: coarse) Android/mobil dokunmatik ortamlarda user-select: text, pointer-events: auto, -webkit-tap-highlight-color: transparent ve renksiz arka plan kurallarıyla kaydırma sırasındaki istenmeyen tam seçim ve renklenme tamamen devre dışı bırakıldı. 4 SSoT sürüm çapası, son-hal çıktısı ve contract.md V9.30.5 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000048" -->

<!-- KPM-ENTRY-START id="CHG-000049" seq="49" version="V9.31.0" timestamp="2026-12-31T19:57:04Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000049] V9.31.0 — 2026-12-31T19:57:04Z (HYBRID)
- **Özet:** Hazır dilekçelerde eski Tamamını Seç ve Serbest Kısmi Seçim kaldırıldı, OS Tümünü Seç teşvikli Serbest Seçim eklendi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `js/generator/petition-warning.js`, `js/tabs/tab-activities.js`, `js/guides/publish-guide-content.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `son-hal/assets/site.css`, `son-hal/hazir-dilekce-*.html`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe alt sayfalarındaki (hazir-dilekce-*.html) eski otomatik Tamamını Seç (sol tıkta user-select: all ve kırmızı kaplama) ile ayrı Serbest Kısmi Seçim seçeneği ve ölü CSS/HTML kuralları tamamen temizlendi. Varsayılan seçim kipi Serbest Seçim olarak yeniden tasarlandı; buildPetitionFreeSelectGuideHtml() ile Zero-JS saf HTML5+CSS3 ortamında kullanıcının kendi işletim sistemi ve tarayıcısındaki yerel Tümünü Seç / Hepsini Seç özelliğini (masaüstü sağ tık, Ctrl+A / Cmd+A ve mobil uzun basma Tümünü seç) teşvik eden, sol tıkta otomatik seçim yapmayan ve metin üzerinde boyama üretmeyen yapı eklendi. Bölüm / Paragraf Seç kipi, OPSİYONEL KİŞİSEL DENEYİM uyarıları, Zero-JS, yerel SEO/Microdata ve 4 SSoT sürüm çapası ile contract.md V9.31.0 sürümüyle eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000049" -->

<!-- KPM-ENTRY-START id="CHG-000050" seq="50" version="V9.31.1" timestamp="2026-12-31T20:06:36Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000050] V9.31.1 — 2026-12-31T20:06:36Z (HYBRID)
- **Özet:** Serbest Seçim kipinde saf CSS3 :has() ada izolasyonu eklendi ve kişisel deneyim uyarı metni sadeleştirildi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-shell.js`, `js/generator/live-site-pages.js`, `js/generator/petition-warning.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `son-hal/assets/site.css`, `son-hal/hazir-dilekce-*.html`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe alt sayfalarında (hazir-dilekce-*.html) Serbest Seçim kipi aktifken @media screen altında saf CSS3 body:has(.petition-mode-radio--free-select:checked) kuralı ile dilekçe kutusu (<pre class=petition-draft-box>) dışındaki tüm sayfa öğelerine (ipuçları ve uyarı kutuları dâhil) user-select: none uygulanarak OS/tarayıcı Ctrl+A, Cmd+A, sağ tık ve mobil Tümünü Seç eylemlerinin yalnızca dilekçe metnini seçmesi sağlandı; Bölüm / Paragraf Seç kipinde uyarı ve ipucu metinleri seçilebilir kalır. OPSİYONEL KİŞİSEL DENEYİM uyarı metnindeki tekrarlı dilekçeden sözcüğü kaldırıldı; 4 SSoT sürüm çapası, son-hal çıktısı ve contract.md V9.31.1 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000050" -->

<!-- KPM-ENTRY-START id="CHG-000051" seq="51" version="V9.31.2" timestamp="2026-12-31T20:12:53Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000051] V9.31.2 — 2026-12-31T20:12:53Z (HYBRID)
- **Özet:** Serbest Seçim Masaüstü/Mobil açıklamaları kaldırıldı; açıklama ve dikkat uyarısı her iki kipte seçilebilir yapıldı
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `son-hal/assets/site.css`, `son-hal/hazir-dilekce-*.html`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe alt sayfalarında (hazir-dilekce-*.html) Serbest Seçim altındaki Masaüstü ve Mobil / Dokunmatik ipucu listesi ile ölü .petition-os-select-tips CSS kuralları tamamen temizlendi; yönlendirme metni tek yalın cümle olarak bırakıldı. @media screen body:has(...) kuralı hem Serbest Seçim hem Bölüm / Paragraf Seç kiplerine uygulanarak sayfa çerçevesi ve yüzen hatırlatma kutucuğu user-select: none, açıklama metni (.petition-copy-guides / .petition-copy-hint) ve Göndermeden Önce Dikkat uyarı kutusu (.petition-personal-warning) ise normal user-select: text olarak seçilebilir kılındı. 4 SSoT sürüm çapası, son-hal çıktısı ve contract.md V9.31.2 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000051" -->

<!-- KPM-ENTRY-START id="CHG-000052" seq="52" version="V9.31.3" timestamp="2026-12-31T20:17:21Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000052] V9.31.3 — 2026-12-31T20:17:21Z (HYBRID)
- **Özet:** Dilekçede Ctrl+A / Tümünü Seç anında açıklama ve dikkat uyarısı seçim dışı bırakıldı; normalde seçilebilir korundu
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-shell.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `son-hal/assets/site.css`, `son-hal/*.html`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe alt sayfalarında (hazir-dilekce-*.html) açıklama metni (.petition-copy-guides / .petition-copy-hint) ve Göndermeden Önce Dikkat uyarısı (.petition-personal-warning) normalde ve fare üzerine geldiğinde user-select: text olarak seçilebilir bırakıldı; dilekçe kutusuna odaklanıldığında, tıklandığında veya fare üzerindeyken (body:has(.petition-draft-box:focus, .petition-draft-box:focus-within, .petition-draft-box:active, .petition-draft-box:hover)) bu iki kutu :not(:hover) koşuluyla geçici olarak user-select: none yapılarak Ctrl+A / Cmd+A / sağ tık Tümünü Seç / mobil uzun basmanın yalnız dilekçe metnini seçmesi sağlandı. 4 SSoT sürüm çapası, son-hal çıktısı ve contract.md V9.31.3 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000052" -->

<!-- KPM-ENTRY-START id="CHG-000053" seq="53" version="V9.31.4" timestamp="2026-12-31T20:21:44Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000053] V9.31.4 — 2026-12-31T20:21:44Z (HYBRID)
- **Özet:** Sürekli body seçim engeli kaldırıldı; tüm sayfa seçilebilir ve dilekçede Tümünü Seç yalnız dilekçeye izole
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-shell.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `son-hal/assets/site.css`, `son-hal/*.html`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe alt sayfalarındaki (hazir-dilekce-*.html) sürekli body user-select: none kuralı kaldırılarak sayfanın tamamı (üst menü, kenar çubuğu, başlık, açıklama, uyarılar, kurum kartları ve alt bilgi) normalde serbestçe seçilebilir kılındı. Yalnızca dilekçe kutusu aktifken (body:has(.petition-draft-box:focus, .petition-draft-box:focus-within, .petition-draft-box:active, .petition-draft-box:hover)) kutu dışındaki alanlar :not(:hover) koşuluyla geçici olarak user-select: none olur; böylece dilekçede Ctrl+A / Cmd+A / sağ tık Tümünü Seç / mobil uzun basma yalnız dilekçe metnini seçer, fare başka bir metin öğesine geçtiğinde o öğe anında seçilebilir olur. 4 SSoT sürüm çapası, son-hal çıktısı ve contract.md V9.31.4 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000053" -->

<!-- KPM-ENTRY-START id="CHG-000054" seq="54" version="V9.32.0" timestamp="2026-12-31T20:25:14Z" kind="HYBRID" author="Yapay Zeka Ajanı" -->
## [CHG-000054] V9.32.0 — 2026-12-31T20:25:14Z (HYBRID)
- **Özet:** Hazır dilekçe seçim kipi ve tüm seçenekleri kaldırıldı; serbest + odak-izole davranış varsayılan yapıldı
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `js/generator/petition-warning.js`, `js/tabs/tab-activities.js`, `js/guides/publish-guide-content.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `son-hal/assets/site.css`, `son-hal/*.html`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe alt sayfalarındaki (hazir-dilekce-*.html) Seçim kipi araç çubuğu (.petition-copy-toolbar), radyo girdileri (.petition-mode-radio*), kip düğmeleri (.petition-mode-pill*) ve kipe bağlı tüm CSS kuralları ile buildPetitionFreeSelectGuideHtml() yardımcısı tamamen temizlendi. Serbest seçim, boyamasız görünüm ve odak-duyarlı Zero-JS CSS3 body:has(...) ada izolasyonu (normalde tüm sayfa seçilebilir; dilekçe kutusu aktifken yalnızca dilekçe metni Ctrl+A / Cmd+A / sağ tık Tümünü Seç / mobil uzun basmaya dahil edilir) varsayılan kural yapıldı. Editör bilgi metni, kılavuz, 4 SSoT sürüm çapası, son-hal çıktısı ve contract.md V9.32.0 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000054" -->

<!-- KPM-ENTRY-START id="CHG-000055" seq="55" version="V9.32.1" timestamp="2026-12-31T20:29:36Z" kind="CONTENT" author="Yapay Zeka Ajanı" -->
## [CHG-000055] V9.32.1 — 2026-12-31T20:29:36Z (CONTENT)
- **Özet:** Hazır dilekçe yönlendirme metni sadeleştirildi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `js/generator/live-site-pages.js`, `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `son-hal/hazir-dilekce-*.html`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Hazır dilekçe alt sayfalarındaki (hazir-dilekce-*.html) .petition-copy-guide yönlendirme metni 'Bu kutudaki dilekçe metninin tamamını hızlıca almak için tarayıcınızın yerel Tümünü Seç özelliğini kullanın.' olarak güncellendi. 4 SSoT sürüm çapası, son-hal çıktısı ve contract.md V9.32.1 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000055" -->

<!-- KPM-ENTRY-START id="CHG-000056" seq="56" version="V9.32.2" timestamp="2027-01-01T12:34:53Z" kind="CONTENT" author="Karapürçek Editör (Otomatik Yayın)" -->
## [CHG-000056] V9.32.2 — 2027-01-01T12:34:53Z (CONTENT)
- **Özet:** EGO, 308'in Kalkışlarını Azalttı! eklendi
- **Yazar:** Karapürçek Editör (Otomatik Yayın)
- **Etkilenen Dosyalar:** `son-hal/ego-308-in-kalkislarini-azaltti.html`, `son-hal/haberler.html`, `son-hal/sitemap.xml`
- **Açıklama:**
  Editörden tek tık otomatik yayın ile 3 dosya güncellendi (+1 eklendi, ~2 güncellendi, -0 silindi).
  Öne çıkan değişiklikler: Eklendi: EGO, 308'in Kalkışlarını Azalttı! (ego-308-in-kalkislarini-azaltti.html); Sayfa: Mahalle Haberleri (haberler.html).
<!-- KPM-ENTRY-END id="CHG-000056" -->

<!-- KPM-ENTRY-START id="CHG-000057" seq="57" version="V9.33.0" timestamp="2027-01-01T12:48:58Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000057] V9.33.0 — 2027-01-01T12:48:58Z (FEATURE)
- **Özet:** Ortak Dilekçe Başvurusu sayfasına tek tuşla yeni hazır dilekçe ekleme özelliği eklendi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `css/components.css`, `js/core/namespace.js`, `js/core/defaults.js`, `js/tabs/tab-activities.js`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Etkinlikler sekmesindeki Ortak Dilekçe Başvurusu kart özet satırına, düzenleme paneli üstüne ve hazır dilekçe listesinin üst/altına tek tuşla erişilebilir + Yeni Dilekçe Ekle eylemi eklendi. Kampanyalar arası çakışmasız kimlik/slug ve Karapürçek Mahallesi bağlamlı varsayılan üreten createReadyPetitionDraft veri fabrikası, yeni eklenen hazır dilekçenin otomatik açılması/görünür alana kaydırılması/odaklanması (KS.ui.expandedReadyPetitionId), #hazir-dilekceler canlı önizleme senkronizasyonu, yukarı/aşağı sıralama (moveReadyPetitionDraft), canlı başlık/slug DOM güncellemesi ve alt sayfa isteğe bağlı SEO alanları uygulandı; 4 SSoT sürüm çapası ve contract.md V9.33.0 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000057" -->

<!-- KPM-ENTRY-START id="CHG-000058" seq="58" version="V9.33.1" timestamp="2027-01-01T13:02:31Z" kind="HYBRID" author="Karapürçek Editör (Otomatik Yayın)" -->
## [CHG-000058] V9.33.1 — 2027-01-01T13:02:31Z (HYBRID)
- **Özet:** EGO, 308'in Kalkışlarını Azalttı! güncellendi
- **Yazar:** Karapürçek Editör (Otomatik Yayın)
- **Etkilenen Dosyalar:** `değerliler/yeni-308-saatleri.png`, `son-hal/assets/ego-308-in-kalkislarini-azaltti-gorsel-1.png`, `son-hal/ego-308-in-kalkislarini-azaltti.html`
- **Açıklama:**
  Editörden tek tık otomatik yayın ile 3 dosya güncellendi (+2 eklendi, ~1 güncellendi, -0 silindi).
  Öne çıkan değişiklikler: Güncellendi: EGO, 308'in Kalkışlarını Azalttı! (ego-308-in-kalkislarini-azaltti.html).
<!-- KPM-ENTRY-END id="CHG-000058" -->

<!-- KPM-ENTRY-START id="CHG-000059" seq="59" version="V9.33.2" timestamp="2027-01-01T13:05:52Z" kind="HYBRID" author="Karapürçek Editör (Otomatik Yayın)" -->
## [CHG-000059] V9.33.2 — 2027-01-01T13:05:52Z (HYBRID)
- **Özet:** EGO, 308'in Kalkışlarını Azalttı! güncellendi
- **Yazar:** Karapürçek Editör (Otomatik Yayın)
- **Etkilenen Dosyalar:** `değerliler/yeni-308-saatleri.png`, `son-hal/assets/ego-308-in-kalkislarini-azaltti-gorsel-1.png`, `son-hal/ego-308-in-kalkislarini-azaltti.html`
- **Açıklama:**
  Editörden tek tık otomatik yayın ile 3 dosya güncellendi (+0 eklendi, ~3 güncellendi, -0 silindi).
  Öne çıkan değişiklikler: Güncellendi: EGO, 308'in Kalkışlarını Azalttı! (ego-308-in-kalkislarini-azaltti.html).
<!-- KPM-ENTRY-END id="CHG-000059" -->

<!-- KPM-ENTRY-START id="CHG-000060" seq="60" version="V9.33.3" timestamp="2027-01-01T13:23:21Z" kind="CONTENT" author="Karapürçek Editör (Otomatik Yayın)" -->
## [CHG-000060] V9.33.3 — 2027-01-01T13:23:21Z (CONTENT)
- **Özet:** 308 Kalkışlarının Silinmesinin Geri Alınması Talebi eklendi
- **Yazar:** Karapürçek Editör (Otomatik Yayın)
- **Etkilenen Dosyalar:** `son-hal/308-numarali-ring-hatti-duzenli-seferleri-icin-ortak-dilekce-basvurusu.html`, `son-hal/hazir-dilekce-308-baslangic-duragi-31339-degisikligi.html`, `son-hal/hazir-dilekce-308-kalkislarinin-silinmesinin-geri-alinmasi-talebi.html`, `son-hal/hazir-dilekce-308-klon-yeni-ring-hatlari.html`, `son-hal/hazir-dilekce-308-sefer-sayilarinin-arttirilmasi.html`, `son-hal/hazir-dilekce-mamak-tren-istasyonu-ring-hatti.html`, `son-hal/index.html`, `son-hal/sitemap.xml`, `son-hal/yurttas-etkinlikleri.html`
- **Açıklama:**
  Editörden tek tık otomatik yayın ile 9 dosya güncellendi (+1 eklendi, ~8 güncellendi, -0 silindi).
  Öne çıkan değişiklikler: Eklendi: 308 Kalkışlarının Silinmesinin Geri Alınması Talebi (hazir-dilekce-308-kalkislarinin-silinmesinin-geri-alinmasi-talebi.html); Güncellendi: 308 Numaralı Ring Hattı Düzenli Seferleri (308-numarali-ring-hatti-duzenli-seferleri-icin-ortak-dilekce-basvurusu.html); Güncellendi: 308 Numaralı Ring Hattının Başlangıç Durağının Karapürçek Hareket Noktası (31339) Olarak D (hazir-dilekce-308-baslangic-duragi-31339-degisikligi.html); Güncellendi: 308 Hattına Paralel Yeşil Kuşak–Özalp Caddesi ve 397. Cadde Yeni Ring Hatlarının Açılması (hazir-dilekce-308-klon-yeni-ring-hatlari.html); Güncellendi: 308 Numaralı Ring Hattında 08.40–15.00 Arası ve Pazar Günleri Düzenli Sefer Başlatılması (hazir-dilekce-308-sefer-sayilarinin-arttirilmasi.html); Güncellendi: Karapürçek Mahallesi’nden Mamak Tren İstasyonu ve Mamak Kaymakamlığı’na Doğrudan Ring Hatt (hazir-dilekce-mamak-tren-istasyonu-ring-hatti.html); Sayfa: Dosya Masası (Ana Sayfa) (index.html); Sayfa: Yerel Yurttaş Aktiviteleri (yurttas-etkinlikleri.html).
<!-- KPM-ENTRY-END id="CHG-000060" -->

<!-- KPM-ENTRY-START id="CHG-000061" seq="61" version="V9.34.0" timestamp="2027-01-01T13:28:38Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000061] V9.34.0 — 2027-01-01T13:28:38Z (FEATURE)
- **Özet:** Haberler sayfası ve haber detayında kalıcı kent dosyası yanına ilgili hazır dilekçe bağlantısı eklendi
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `js/core/state.js`, `js/tabs/tab-news.js`, `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `contract.md`, `DEGISIKLIKLER.md`
- **Açıklama:**
  Haber veri modeline geriye dönük uyumlu isteğe bağlı relatedPetitionSlug alanı eklendi. Editör Haberler sekmesinde kalıcı kent dosyası seçicisinin yanına mevcut hazır dilekçeleri listeleyen seçici eklendi; silinmiş veya askıdaki dilekçe referanslarında boş/kırık bağlantı üretilmemesi garanti altına alındı. Üretilen statik sitede haberler.html kartlarında .news-related-links içinde .news-dossier-link ve .news-petition-link (Zero-JS <a href>, z-index: 2, WCAG kontrastlı, mobil uyumlu) yan yana yerleştirildi; haber detay sayfasında (.dossier-accountability-grid.is-four-col) Konu ile İlgili Dilekçe hücresi ve her iki görünümde NewsArticle altında mentions CreativeWork HTML5 Microdata entegrasyonu eklendi. 4 SSoT sürüm çapası ve contract.md V9.34.0 ile eşitlendi.
<!-- KPM-ENTRY-END id="CHG-000061" -->

<!-- KPM-ENTRY-START id="CHG-000062" seq="62" version="V9.34.1" timestamp="2027-01-01T13:36:22Z" kind="CONTENT" author="Karapürçek Editör (Otomatik Yayın)" -->
## [CHG-000062] V9.34.1 — 2027-01-01T13:36:22Z (CONTENT)
- **Özet:** 308 Kalkışlarının Silinmesinin Geri Alınması Talebi güncellendi
- **Yazar:** Karapürçek Editör (Otomatik Yayın)
- **Etkilenen Dosyalar:** `son-hal/hazir-dilekce-308-kalkislarinin-silinmesinin-geri-alinmasi-talebi.html`
- **Açıklama:**
  Editörden tek tık otomatik yayın ile 1 dosya güncellendi (+0 eklendi, ~1 güncellendi, -0 silindi).
  Öne çıkan değişiklikler: Güncellendi: 308 Kalkışlarının Silinmesinin Geri Alınması Talebi (hazir-dilekce-308-kalkislarinin-silinmesinin-geri-alinmasi-talebi.html).
<!-- KPM-ENTRY-END id="CHG-000062" -->

<!-- KPM-ENTRY-START id="CHG-000063" seq="63" version="V9.34.2" timestamp="2027-01-01T13:39:12Z" kind="CONTENT" author="Karapürçek Editör (Otomatik Yayın)" -->
## [CHG-000063] V9.34.2 — 2027-01-01T13:39:12Z (CONTENT)
- **Özet:** Raylı Sistemlere Otobüs Erişimi ve Eylem Çağrısı güncellendi
- **Yazar:** Karapürçek Editör (Otomatik Yayın)
- **Etkilenen Dosyalar:** `son-hal/karapurcek-rayli-sistemlere-otobus-erisimi-ve-eylem-cagrisi.html`
- **Açıklama:**
  Editörden tek tık otomatik yayın ile 1 dosya güncellendi (+0 eklendi, ~1 güncellendi, -0 silindi).
  Öne çıkan değişiklikler: Güncellendi: Raylı Sistemlere Otobüs Erişimi ve Eylem Çağrısı (karapurcek-rayli-sistemlere-otobus-erisimi-ve-eylem-cagrisi.html).
<!-- KPM-ENTRY-END id="CHG-000063" -->

<!-- KPM-ENTRY-START id="CHG-000064" seq="64" version="V9.34.3" timestamp="2027-01-01T13:39:56Z" kind="CONTENT" author="Karapürçek Editör (Otomatik Yayın)" -->
## [CHG-000064] V9.34.3 — 2027-01-01T13:39:56Z (CONTENT)
- **Özet:** Raylı Sistemlere Otobüs Erişimi ve Eylem Çağrısı güncellendi
- **Yazar:** Karapürçek Editör (Otomatik Yayın)
- **Etkilenen Dosyalar:** `son-hal/karapurcek-rayli-sistemlere-otobus-erisimi-ve-eylem-cagrisi.html`
- **Açıklama:**
  Editörden tek tık otomatik yayın ile 1 dosya güncellendi (+0 eklendi, ~1 güncellendi, -0 silindi).
  Öne çıkan değişiklikler: Güncellendi: Raylı Sistemlere Otobüs Erişimi ve Eylem Çağrısı (karapurcek-rayli-sistemlere-otobus-erisimi-ve-eylem-cagrisi.html).
<!-- KPM-ENTRY-END id="CHG-000064" -->

<!-- KPM-ENTRY-START id="CHG-000065" seq="65" version="V9.34.4" timestamp="2027-01-01T13:40:12Z" kind="CONTENT" author="Karapürçek Editör (Otomatik Yayın)" -->
## [CHG-000065] V9.34.4 — 2027-01-01T13:40:12Z (CONTENT)
- **Özet:** Raylı Sistemlere Otobüs Erişimi ve Eylem Çağrısı güncellendi
- **Yazar:** Karapürçek Editör (Otomatik Yayın)
- **Etkilenen Dosyalar:** `son-hal/karapurcek-rayli-sistemlere-otobus-erisimi-ve-eylem-cagrisi.html`
- **Açıklama:**
  Editörden tek tık otomatik yayın ile 1 dosya güncellendi (+0 eklendi, ~1 güncellendi, -0 silindi).
  Öne çıkan değişiklikler: Güncellendi: Raylı Sistemlere Otobüs Erişimi ve Eylem Çağrısı (karapurcek-rayli-sistemlere-otobus-erisimi-ve-eylem-cagrisi.html).
<!-- KPM-ENTRY-END id="CHG-000065" -->

<!-- KPM-ENTRY-START id="CHG-000066" seq="66" version="V9.34.5" timestamp="2027-01-01T13:41:09Z" kind="CONTENT" author="Karapürçek Editör (Otomatik Yayın)" -->
## [CHG-000066] V9.34.5 — 2027-01-01T13:41:09Z (CONTENT)
- **Özet:** Raylı Sistemlere Otobüs Erişimi ve Eylem Çağrısı güncellendi
- **Yazar:** Karapürçek Editör (Otomatik Yayın)
- **Etkilenen Dosyalar:** `son-hal/karapurcek-rayli-sistemlere-otobus-erisimi-ve-eylem-cagrisi.html`
- **Açıklama:**
  Editörden tek tık otomatik yayın ile 1 dosya güncellendi (+0 eklendi, ~1 güncellendi, -0 silindi).
  Öne çıkan değişiklikler: Güncellendi: Raylı Sistemlere Otobüs Erişimi ve Eylem Çağrısı (karapurcek-rayli-sistemlere-otobus-erisimi-ve-eylem-cagrisi.html).
<!-- KPM-ENTRY-END id="CHG-000066" -->

<!-- KPM-ENTRY-START id="CHG-000067" seq="67" version="V9.34.6" timestamp="2027-01-01T14:12:07Z" kind="CONTENT" author="Karapürçek Editör (Otomatik Yayın)" -->
## [CHG-000067] V9.34.6 — 2027-01-01T14:12:07Z (CONTENT)
- **Özet:** 308 Kalkışlarının Silinmesinin Geri Alınması Talebi güncellendi
- **Yazar:** Karapürçek Editör (Otomatik Yayın)
- **Etkilenen Dosyalar:** `son-hal/hazir-dilekce-308-kalkislarinin-silinmesinin-geri-alinmasi-talebi.html`
- **Açıklama:**
  Editörden tek tık otomatik yayın ile 1 dosya güncellendi (+0 eklendi, ~1 güncellendi, -0 silindi).
  Öne çıkan değişiklikler: Güncellendi: 308 Kalkışlarının Silinmesinin Geri Alınması Talebi (hazir-dilekce-308-kalkislarinin-silinmesinin-geri-alinmasi-talebi.html).
<!-- KPM-ENTRY-END id="CHG-000067" -->

<!-- KPM-ENTRY-START id="CHG-000068" seq="68" version="V9.35.0" timestamp="2027-01-01T15:54:54Z" kind="FEATURE" author="Yapay Zeka Ajanı" -->
## [CHG-000068] V9.35.0 — 2027-01-01T15:54:54Z (FEATURE)
- **Özet:** Hakkında harici bağlantıları (sosyalliberal.org.tr ve salihberatyercel.info.tr) bağımsız aktif/pasif anahtarlarına ayrıldı
- **Yazar:** Yapay Zeka Ajanı
- **Etkilenen Dosyalar:** `Editör.html`, `contract.md`, `js/core/namespace.js`, `js/core/defaults.js`, `js/core/state.js`, `js/tabs/tab-about.js`, `js/generator/live-site-pages.js`, `js/generator/live-site-shell.js`, `js/generator/seo-builder.js`, `js/guides/publish-guide-content.js`
- **Açıklama:**
  Eski tekil about.ecosystemEnabled anahtarı kaldırılarak about.relatedSites.enabled (sosyalliberal.org.tr) ve about.personalBio.enabled (salihberatyercel.info.tr) bağımsız boolean alanları eklendi (varsayılan false; eski kayıtlarda yeni anahtarlar yoksa her ikisi de pasif başlar). Hakkında sekmesinde iki bağımsız erişilebilir anahtar ve bağımsız fieldset kontrolü oluşturuldu; hakkinda.html çıktısında 0/1/2 aktif bağlantı durumları için temiz Zero-JS HTML5+CSS3 (.ecosystem-grid.is-single tek sütun desteği dahil) ve bağımsız Organization sameAs Microdata üretimi sağlandı.
<!-- KPM-ENTRY-END id="CHG-000068" -->
