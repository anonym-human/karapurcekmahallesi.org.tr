# Mimari Sözleşme (`contract.md`) — `karapurcekmahallesi.org.tr`

- **Sürüm:** `V9.10.0` | **Lisans:** GNU GPL v3.0 (`LICENSE`) | **Açık Kaynak Depo:** `https://github.com/anonym-human/karapurcekmahallesi.org.tr` (SHA-1, `main`)
- **Odak:** Ankara ili, Altındağ ilçesi, **Karapürçek Mahallesi** kent sorunları için kalıcı takip dosyaları ve yerel yurttaş aktiviteleri üreten **Çok Sayfalı Sıfır-JS (HTML5 + CSS3) Statik Site Üretici Editörü**.
- **Rol:** Bu belge projenin tek doğruluk kaynağıdır (SSoT). Her kural mevcut kaynak kodla birebir doğrulanmıştır; uygulama değişikliği yapan ajanlar bu sözleşmeyi eşzamanlı güncel tutmak zorundadır.

---

## 1. Proje Kimliği, Misyon ve Değişmez Değerler

`contract.md` içindeki her mimari, şema, arayüz ve SEO kuralı aşağıdaki ilkelere somut teknik karşılık üretir:

1. **Seküler ve Demokratik Sosyal Liberal Çerçeve & 3 Temel İlke (`hakkinda.html` — `"İlkeler"`):**
   - **Şeffaflık ve Doğrulanabilir Veri:** Söylentiden uzak, kanıta dayalı, `<time datetime="...">` tarih damgalı ve doğrulanabilir `http:`/`https:` kaynak bağlantılı (`evidenceUrl`, `sourceUrl`) kayıt yapısı.
   - **Kamusal Hesap Verebilirlik:** Her kalıcı kent dosyasında benzersiz arşiv kodu (`recordCode`: `KPM-01`…), sorumlu kamu kurumu (`responsibleInstitution`), bozulmayan statik çapa/permalink ve kronolojik süreç günlüğü (`timeline[]`).
   - **Daha İyisinin Yapılması:** Sorun tespitiyle yetinmeyip çözüm önerileri (`solutionProposal`) ve güncel ilerleme durumunu (`progressStatus`) görünür kılan yapıcı veri blokları.
2. **Vatandaş Odaklılık:** Bürokrasi ve teknik jargondan arınmış Türkçe alan dili (sıfır "Lorem ipsum" veya ticari şablon kalıbı), WCAG AA/AAA kontrast, klavye gezintisi ve düşük bant genişliğinde hızlı açılan yalın HTML5/CSS3 mimarisi.
3. **Özgürlüklerin Azamileştirilmesi:** Üretilen statik sitede izleyici (tracker), analitik, harici font/CDN, çerez gözetimi veya platform kilidi bulunmaz; herkesçe kopyalanabilir ve arşivlenebilir.
4. **Açık Kaynak ve Çatallanabilirlik (GNU GPL v3.0):** Hem editör hem statik çıktı karartmasız (unobfuscated), sıfır harici JS/Python paket bağımlılıklı (tarayıcı API + Python stdlib) ve `site.geo*` alanlarıyla başka mahalle/topluluklarca doğrudan çatallanabilir biçimde tutulur.

---

## 2. Ajan Kırmızı Çizgileri ve Regresyon Yasakları (`ZORUNLU` / `YASAK`)

| Alan | Kural |
|---|---|
| **Zero-JS Statik Site** | Üretilen/dışa aktarılan statik sitede `.js` dosyası, `<script>` (JSON-LD dâhil), `<object>`/`<embed>`/`<applet>`/`<foreignObject>`, inline `on*` olay niteliği, `srcdoc`, `<meta http-equiv="refresh">` kötücül yönlendirmesi ve `javascript:`/`vbscript:`/çalıştırılabilir `data:` URI (`href`, `xlink:href`, `src`, `action`, `formaction`, `data`, `poster`, `srcset`) **KESİNLİKLE YASAK** (tek SSoT denetçisi: `sync_security.py` `audit_zero_js_content` + `validate_son_hal_bundle`). Tüm etkileşimler saf HTML5 + CSS3 ile çalışır. |
| **Editör–Site Keskin Ayrımı** | JS ve karanlık tema (`css/*`, `js/*`, `KS.guides`, `buildEditorPreviewNavBridge`) **YALNIZCA editör katmanında** çalışır; `buildStaticSiteBundle()` çıktısına (`son-hal/`, `.zip`, `deploy`) sızması **YASAK**. |
| **Tek Aydınlık Site Teması** | Statik site yalnız tek yüksek kontrastlı Açık-Matbaa (`<meta name="color-scheme" content="light">`) ile üretilir. Karanlık mod CSS'i, `*-karanlik.html` / `*-aydinlik.html` varyantları ve `only light` / `forced-color-adjust: none` (Dark Reader engelleyici) **YASAK**. |
| **Çevrimdışı CSV Gözlem Arşivi** | Üçüncü taraf kapalı form/e-tablo entegrasyonu tamamen kaldırılmıştır (aktif veya yorumlanmış ölü kod/bağlantı **YASAK**). Otobüs saha gözlemleri yalnızca çevrimdışı, izleyicisiz RFC-4180 CSV/TSV + PII-filtreli içe aktarım (`csv-observation-importer.js`) ile çalışır; eski kayıtlardaki bilinmeyen yapılandırma alanları yüklemede kırmadan yoksayılır. |
| **İçerik & Rota Regresyonları** | **YASAK:** `hakkimda.html` (kanonik: `hakkinda.html`), `hakkinda.html` üzerinde breadcrumb, `assets/og-card.svg` üzerinde `SIFIR-JS` rozeti, `.footer-nav` çoklu alt menüsü, `iletisim.html` alt sağında `.footer-contact-link`, yüz yüze buluşma maddesi (`etkinlik-yurttas-forumu`) ve `Event`/`OfflineEventAttendanceMode` Microdata'sı, `haberler.html` kartlarında kategori rozeti/`#` öneki veya `...` özet kırpması, `iletisim.html` üzerinde kanal açıklaması/amaç başlığı/doğrudan telefon bloğu/belge işleme notu. |
| **Dosya Masası Etkinlik Koruması** | `index.html` `#yurttas-aktiviteleri` (`.activities-section`) izole "diktatör-deviren kırmızı" paletini (`#B81422` / `#940E1A` / `#FDEEEE` / `#9A101D`, `.status-tag` `#FBE4E6`/`#B81422`/`#7D0B16`) korur; değiştirilmesi **YASAK**. |
| **Dış Bağlantı & Medya Güvenliği** | Dış URL'ler `sanitizeExternalUrl()` (`http:`/`https:`, kimliksiz) + `rel="noopener noreferrer"`; e-posta adresleri `sanitizeEmailAddress()` (`mailto:` başlık/parametre enjeksiyonunu `?`/`&`/`#`/`=` reddiyle önleyen sıkı RFC beyaz listesi); repo URL'si `sanitizePublicRepoUrl()` (kimliksiz genel `https:`, özel/yerel IP hariç); statik medya `sanitizeStaticMediaSrc()` (`data:image/*`, `data:video/mp4|webm`, `assets/*` — hem durum normalizasyonunda hem `live-site-pages.js` üretim anında). |
| **Gizli Bilgi İzolasyonu** | API anahtarı, PAT, Zone ID, `DEPLOY_TOKEN` veya özel anahtar asla `KS.state`, `localStorage`, `sessionStorage`, `IndexedDB`, çerezler, URL sorguları, tarayıcı/sunucu logları, `kayıtlar/*.json`, JSON yedek, `son-hal/`, `.zip`, takip edilen `otomasyon-ayarlari.json` (`sensitive` daima `""`) veya Git takibine yazılamaz. Gerçek sırlar yalnızca `.gitignore` + `0600` korumalı `otomasyon-ayarlari.yerel.json` (editörün `"Hassas Bilgiler"` sayfası → `POST /api/automation-config/inject` ile atomik enjeksiyon, enjeksiyon/ayrılma sonrası otomatik DOM+bellek temizliği) veya `.env`/ortam değişkeni içinde kalır; `deployConfig.token` yalnızca bellekte (`KS.persistence.sessionDeployToken`) tutulur ve tüm API/log çıktıları `***` ile maskelenir. |
| **Sürüm, Yorum ve Değişiklik Günlüğü** | Kod değişikliğinde: (1) Semantik sürümü 4 yerde eşitle (`Editör.html` üst yorum/`<title>`/`#editorVersionBadge`, `js/core/namespace.js` `EDITOR_VERSION`, `js/core/defaults.js` `__editorMeta.version`, `contract.md`); (2) Mevcut geçmiş hata yorumlarını (`[TESPİT EDİLEN SÜRÜM]` → `[DÜZELTİLEN SÜRÜM]`) silme; (3) Görev bitiminde `DEGISIKLIKLER.md` kaydı ekle (bkz. Bölüm 8.3). |

---

## 3. Dizin Yapısı, Modül Sınırları ve Yükleme Sırası

### 3.1. Proje Dizin Haritası (Tek Sorumluluk)

```text
karapurcekmahallesi.org.tr/
├── Editör.html                 # Karanlık temalı stüdyo kabuğu (V9.10.0), 10 sekme ("Hassas Bilgiler" dâhil), 6+3 önizleme çubuğu, tek tık Yayınla, modallar, 36 defer betik
├── contract.md                 # Bağlayıcı mimari sözleşme (SSoT)
├── DEGISIKLIKLER.md            # Aktif değişiklik yorum günlüğü (100 KB eşiğinde atomik rotasyon)
├── Arşiv/Değişiklikler/        # 100 KB aşımında oluşan kronolojik arşiv dosyaları (.gitkeep ile korunur)
├── LICENSE                     # GNU GPL v3.0 lisans metni (başlangıç commit'i 169be27)
├── README.md                   # Açık kaynak tanıtım, hızlı başlangıç, kanca/dal/CI akışı ve çatallama rehberi
├── .gitattributes              # Satır sonu (LF), ikili medya kuralları ve `son-hal/** linguist-generated=true`
├── .githooks/                  # Depoda takip edilen taşınabilir Git kancaları (`pre-commit`, `pre-push`, `0755`, `git rev-parse --show-toplevel`, `core.hooksPath`)
├── .github/workflows/ci.yml    # Sıfır harici bağımlılıklı GitHub Actions CI (`py_compile`, config, güvenlik, changelog, `son-hal/` Zero-JS, `.gitattributes`/`.githooks`/`LICENSE`)
├── otomasyon-ayarlari.json     # GitHub'da takip edilen kamusal otomasyon yapılandırması (`kpm-automation-config/v1`; `public` senkron, `sensitive` daima boş `""`)
├── otomasyon-ayarlari.yerel.json # (Yalnız yerel, `.gitignore` + `0600`) Hassas bilgiler ve yerel ayarlar — GitHub'a ASLA gönderilmez
├── automation_config.py        # Katmanlı yapılandırma birleştirici, fail-closed arındırılmış `public` senkron motoru, güvenli atomik `inject_local_sensitive_values` (0600, 11 alan doğrulamalı), sır parmak izi ve `***` maskeleme
├── .env.example                # Geriye dönük uyumlu yerel .env şablonu (sıfır gerçek sır)
├── .gitignore                  # Hassas dosya (`otomasyon-ayarlari.yerel.json`, `*.yerel.json`, `.env*`, anahtarlar) + dar çalışma artığı dışlaması
├── baslat.py                   # Python stdlib yerel HTTP sunucusu (127.0.0.1:8766), API'ler (`/api/automation-config/{status,init,sync,inject}`, `/api/publish` dâhil), `***` yanıt/log maskelemesi ve `/son-hal/` Zero-JS sunumu
├── publish_pipeline.py         # Tek tık tam otomatik yayın hattı (`dry-run` + `--no-tag` destekli: Yapılandırma/Güvenlik Kapısı -> Derleme -> Sunucu -> Cloudflare -> Sürüm numaralı & etiketli GitHub + rollback)
├── cloudflare_purge.py         # Python stdlib Cloudflare API v4 Purge Everything modülü ve CLI (`automation_config` entegreli)
├── changelog_manager.py        # DEGISIKLIKLER.md yazıcı, 100 KB atomik döndürücü, checkpoint ve seçici arşiv okuyucu
├── sync_security.py            # Hassas dosya/içerik/yapısal `otomasyon-ayarlari.json`/çalışma zamanı sır parmak izi tarayıcı, `son-hal/` Zero-JS denetçisi
├── github_repo_bridge.py       # SHA-1 .git algılama, kök `.git` & izole çalışma deposu uzlaştırma (sıfır `--force`), taşınabilir `.githooks/` (`--install-hooks` -> `core.hooksPath`), sızıntısız SSH/HTTPS kimlik ortamı (`***` maskeli)
├── github_sync.py              # `project` modunda tek kaynak kök `.git` (geçici indeksli dry-run, tahribatsız `reset --mixed`), `static-site` modunda izole çalışma dizini, sürüm numaralı (`VX.Y.Z — <özet>`) ve semantik etiketli (`vX.Y.Z`, `--no-tag`) GitHub senkron motoru
├── yayinla.sh                  # CLI yayın: `automation_config` güvenlik kapısı + Zero-JS kontrol + rsync -> Cloudflare Purge -> sürüm numaralı & etiketli GitHub Sync (`--no-tag` destekli)
├── assets/                     # Editör + site marka varlıkları (logo.{png,webp}, favicon.ico, favicon-{16,32,48}x*.png, apple-touch-icon.png)
├── değerliler/Karapürçek.webp  # Optimize edilmiş kaynak amblem (1792x2400 WebP, ~52 KB, salt-okunur korunur)
├── kayıtlar/                   # Hafif zaman damgalı JSON anlık kayıtlar (kayit_YYYY-AA-GG_SS-DD-sn.json)
├── son-hal/                    # "Son Hal Test" / "Yayınla" temiz Zero-JS statik site çıktısı (varsayılan 25 dosya)
├── deploy/debian13/            # 512 MB RAM Debian 13 (Rock Pi S D4) şablonları: nginx-512mb.conf, nginx-site.conf.template,
│                               # cloudflared-512mb.conf, site-github-sync@.{service,path}, github-sync.env.example, kurulum-github-sync.sh
├── css/                        # Yalnız editör stilleri (statik siteye sızmaz):
│   ├── tokens.css              #   Karanlık tema tokenları (color-scheme: dark, --studio-*)
│   ├── studio-shell.css        #   Üst çubuk, şeffaf .studio-brand-logo, 10 sekmeli sol panel, .preview-page-bar, önizleme çerçevesi
│   ├── components.css          #   Formlar, canlı #editorOpenRecordSummary, .studio-char-counter, .publish-stage-grid, kart akordeonları
│   ├── modals.css              #   Modallar (#confirmModal z-index: 1500), toast, geçmiş listesi
│   ├── publish-guide.css       #   Genel "Editör ve Yayınlama Kılavuzu" ile "Hassas Bilgiler Kılavuzu" ortak modal stilleri
│   └── secrets-tab.css         #   "Hassas Bilgiler" sayfası, maskeli girişler, sızdırmazlık rozetleri ve kılavuz tetikleyici satırı stilleri
└── js/                         # Yalnız editör JS modülleri (window.KarapurcekStudio / KS; 36 klasik defer betik):
    ├── assets/brand-media.js   #   Logo ve favicon türevlerinin file:///srcdoc uyumlu base64 sözlüğü (KS.assets.BRAND_MEDIA)
    ├── core/                   #   namespace.js, utils.js, csv-observation-importer.js, defaults.js, record-summary.js, state.js
    ├── generator/              #   slug-resolver.js, seo-builder.js, sitemap-builder.js, live-site-shell.js, live-site-pages.js, compiler.js
    ├── storage/                #   indexeddb.js, autosave.js, saves-manager.js, zip-builder.js, portable.js, son-hal-export.js, deploy.js, secrets-injector.js
    ├── guides/                 #   publish-guide-content.js (17 bölüm, yalnız Debian 13 • 512 MB RAM barındırma akışı), publish-guide-ui.js (ortak kılavuz modalı/odak/kopyala), secrets-guide-content.js (11 alanlı şema + kutucuk temin kılavuzu)
    ├── tabs/                   #   10 sekme (tab-site, tab-dossiers, tab-activities, tab-news, tab-about, tab-contact,
    │                           #   tab-appearance, tab-archive, tab-publish, tab-secrets) + tab-router.js
    └── app.js                  #   Yaşam döngüsü, önizleme köprüsü, viewport, Ctrl+S, Escape, beforeunload/pagehide sır temizliği, boot()
```

### 3.2. `Editör.html` Kesin Betik Yükleme Sırası (`file://` Uyumlu Klasik `defer`)

Bundler ve ES modülü kullanılmaz; çevrimdışı `file://` açılışı için 36 `<script defer>` şu kesin bağımlılık sırasıyla yüklenir:
1. **Çekirdek & Varlık (7):** `core/namespace.js` → `core/utils.js` → `core/csv-observation-importer.js` → `assets/brand-media.js` → `core/defaults.js` → `core/record-summary.js` → `core/state.js`
2. **Zero-JS Derleyici (6):** `generator/slug-resolver.js` → `generator/seo-builder.js` → `generator/sitemap-builder.js` → `generator/live-site-shell.js` → `generator/live-site-pages.js` → `generator/compiler.js`
3. **Kalıcılık, Güvenli Enjeksiyon & Dağıtım (8):** `storage/indexeddb.js` → `storage/autosave.js` → `storage/saves-manager.js` → `storage/zip-builder.js` → `storage/portable.js` → `storage/son-hal-export.js` → `storage/deploy.js` → `storage/secrets-injector.js`
4. **Kılavuz & Hassas Alan Kataloğu (3):** `guides/publish-guide-content.js` → `guides/publish-guide-ui.js` → `guides/secrets-guide-content.js`
5. **Sekmeler & Başlatma (12):** `tabs/tab-site.js` → `tab-dossiers.js` → `tab-activities.js` → `tab-news.js` → `tab-about.js` → `tab-contact.js` → `tab-appearance.js` → `tab-archive.js` → `tab-publish.js` → `tab-secrets.js` → `tab-router.js` → `app.js`

### 3.3. Modül Sorumluluk Sınırları ve Temel İhracatlar

- **`core/namespace.js`:** `window.KarapurcekStudio` (`KS`), `KS.registerModule(id, factory)`, `KS.exportGlobals(map)` (`KS.api` + `window` köprüsü), `KS.config` (`EDITOR_VERSION: 'V9.10.0'`, `NEWS_SUMMARY_MAX_LENGTH: 300`, depolama anahtarları), `KS.ui`, `KS.persistence` (`publishStatus`, `automationConfigStatus`, `lastPublishResult` dâhil).
- **`core/utils.js`:** `escapeHtml`, `sanitizeStaticMediaSrc`, `sanitizeExternalUrl`, `sanitizePublicRepoUrl`, `sanitizeEmailAddress`, `normalizeContactPhone` (`display`/`digits`/`e164`/`whatsappHref`/`telegramHref`/`signalHref`), `safeJsonForScript`, önizleme sayfa/rota doğrulayıcıları (`isValidPreviewPage`, `isDossierPreviewPage`, `isActivityPreviewPage`, `isNewsPreviewPage`, `isValidPreviewAnchor`, `resolveRouteTokenToPreviewTarget`), Türkçe slug/arama (`toTrLower`, `slugifyTurkish`, `ensureUniqueSlug`, `normalizeSingleWordCategory`), `getNewsSummaryMaxLength`, `validateNewsSummaries`, takvim doğrulamalı tarih yardımcıları (`isValidCalendarDate`, `formatTurkishDate`, `parseTurkishDateToIso`, `formatIsoDateTimeTr`, `sortTimelineEntriesDesc`), `showToast`, `showConfirmModal`/`closeConfirmModal`.
- **`core/record-summary.js`:** `"Açık Kayıt Özeti"` SSoT motoru (`computeOpenRecordSummary`, `syncOpenRecordSummary`, `renderEditorOpenRecordSummaryHtml`, `refreshEditorOpenRecordSummaryDom`). Yalnız `dossiers[]` ve `activities[]` kayıtlarından `dossierCount`, `timelineCount`, `activityCount`, `lastUpdatedIso`, `lastUpdatedDisplay` hesaplar (`news[]` dâhil değildir; 0 kayıtta `00 / 00 / 00 / —`).
- **`core/csv-observation-importer.js`:** Yalnız editör katmanında çalışır. Çevrimdışı, izleyicisiz RFC-4180 CSV/TSV ayrıştırıcı (`parseDelimitedTable`) ve PII sütun/satır-içi temizleyici (`redactInlinePii`, `parseAndFilterObservationsFromTable`) sunar.
- **`core/state.js`:** Prototip kirlenmesi korumalı (`__proto__`/`constructor`/`prototype` reddi, `MAX_JSON_DEPTH = 32`) `sanitizeJsonTree`, `deepMerge`, `extractRawStateFromSaveObject`, `normalizeSingleDossier`, `normalizeSingleActivity`, `normalizeSingleNewsItem`, `normalizeLoadedState`, `cloneStateWithoutSecrets`, `loadInitialState`, `updateEditorMeta`, `updateState` (`deployConfig.token` yazımını reddeder).
- **`generator/slug-resolver.js`:** `normalizeSiteDomain`, `normalizeTurkishSlug`, `buildSiteRouteTable` (6 çekirdek sayfa + `dossierPages` + `activityPages` + `newsPages`, `byId`/`byFilename`/`byDossier`/`byActivity`/`byNews`, `RESERVED_PAGE_SLUGS` koruması), `collectNewsMediaAssets` (`data:` haber görsel/videolarını `assets/<slug>-...` ikili dosyalarına dönüştürür), `buildDossierFilterModel`.
- **`generator/seo-builder.js` & `sitemap-builder.js`:** `resolveGeoContext`, cümle sınırı duyarlı `findCompleteSentenceWithin`/`selectCompleteSeoDescription`, `ensureSubpageLocalTitle`, `resolveLatestIsoDate`, `resolvePageSeoMeta`, `resolvePublicSourceRepoInfo`, sıfır-`<script>` Microdata üreticileri (`getPageSchemaType`, `buildPlaceMicrodata`, `buildOrganizationMicrodata`, `buildPageMicrodataBlock`, `buildBreadcrumbMicrodataHtml`, `buildSeoHeadMarkup`), `buildSitemapXml` (Sitemap 0.9), `buildRobotsTxt`.
- **`generator/live-site-shell.js`, `live-site-pages.js`, `compiler.js`:** `buildSiteCss`, `buildSiteOgCardSvg` (`wrapSvgTextLines` + `<clipPath>` + `<defs>/<use>` tek logo gömme), `buildLiveSiteHead`/`Header`/`Footer`, 9 sayfa gövde üreticisi (`buildOverviewPage`, `buildDossiersPage`, `buildSingleDossierPage`, `buildActivitiesPage`, `buildSingleActivityPage`, `buildNewsPage`, `buildSingleNewsPage`, `buildAboutPage`, `buildContactPage`), `generatePageHtml`, `buildStaticSiteBundle`, `60 ms` debounce'lu `scheduleLivePreview()`/`updateLivePreview()` ve yalnız önizlemede kullanılan `buildEditorPreviewNavBridge()`.
- **`storage/secrets-injector.js` & `guides/secrets-guide-content.js` & `tabs/tab-secrets.js`:** Yalnız editör katmanında çalışan izole **"Hassas Bilgiler"** modülleri. 3 kanal / 11 hassas alan şemasını (`githubSync.{token,sshKeyPath,sshKnownHosts}`, `cloudflare.{zoneId,apiToken}`, `serverDeploy.{sshHost,sshKeyPath,sshKnownHosts,agentUrl,deployToken,localWebRoot}`), maskeli (`type="password"`, `autocomplete="off"`, `spellcheck="false"`) + geçici göster/gizle girişlerini, istemci-tarafı biçim doğrulamasını, `POST /api/automation-config/inject` ile doğrudan `otomasyon-ayarlari.yerel.json` (`0600`) enjeksiyonunu, enjeksiyon/sekme-değişimi/`beforeunload`/`pagehide` sırasında otomatik DOM+bellek temizliğini (`scrubSensitiveFormMemory`) ve ortak kılavuz kutucuğu (`#publishGuideModal` → `openSecretsGuide`, `buildSecretsGuideSections`) üzerinden açılan 11 alanlı adım adım temin kılavuzunu yönetir.
- **`tabs/tab-router.js`:** 10 sekme (`TAB_PAGE_MAP`: `tab-site`→`dosya-masasi`, `tab-dossiers`→`kamusal-dosyalar`, `tab-activities`→`yurttas-etkinlikleri`, `tab-news`→`haberler`, `tab-about`→`hakkinda`, `tab-contact`→`iletisim`; `tab-appearance`/`tab-archive`/`tab-publish`/`tab-secrets`→`null`, gereksiz önizleme yeniden çizimini önler ve `tab-secrets` terk edilirken `scrubSensitiveFormMemory` çağırır).

---

## 4. Veri Akışı, Dışa Aktarım Boru Hattı ve Yerel Sunucu API

### 4.1. Uçtan Uca Veri ve Derleme Hattı

```text
[10 Editör Sekmesi (js/tabs/*)]
  ├─► tab-secrets (Hassas Bilgiler) ─► POST /api/automation-config/inject ─► otomasyon-ayarlari.yerel.json (0600, .gitignore; KS.state/localStorage/son-hal'dan TAMAMEN İZOLE)
  └─► updateState / CRUD mutasyonları ─► [KS.state (state.js)]
        ├──► Kalıcılık (autosave.js + saves-manager.js + indexeddb.js)
        │      ├── localStorage (`karapurcek_mahallesi_cms_v1`, gizli anahtarsız)
        │      └── 3 Katmanlı kayıtlar/: (1) /api/saves -> (2) showDirectoryPicker -> (3) webkitdirectory + IDB `snapshots`
        └──► Zero-JS Derleyici (compiler.js)
               ├── Canlı Önizleme: iframe#livePreviewFrame (`sandbox="allow-scripts"`, `srcdoc`, inlineAssets=true + nav bridge)
               ├── Son Hal Test (`#sonHalTestBtn` / `#publishSonHalTestBtn`): `POST /api/export-son-hal` (veya FS Access) -> `son-hal/`
               ├── .zip İndirme (`downloadBuiltSiteZip` / `zip-builder.js` PKZIP STORE): `<domain-slug>-site.zip`
               └── Tek Tık Tam Otomatik Yayın (`#topPublishBtn` / `publishAllOneClick()` -> `POST /api/publish` -> `publish_pipeline.py`): Zero-JS derleme -> Sunucu (`ssh_rsync` / `http_agent` / `local_copy`) -> Cloudflare Purge -> Otomatik sürüm numaralı ve yorumlu GitHub senkronizasyonu (`VX.Y.Z — <değişiklik özeti>`)
```

### 4.2. Üretilen Statik Site Paketi (`son-hal/` ve `.zip` — Varsayılan 25 Dosya)

- **6 Çekirdek Sayfa:** `index.html` (Dosya Masası), `kamusal-dosyalar.html` (başlık-odaklı filtreli arşiv), `yurttas-etkinlikleri.html` (Etkinlikler), `haberler.html` (Haberler), `hakkinda.html` (Hakkında), `iletisim.html` (İletişim).
- **Dinamik Detay Sayfaları:** `<dosya-slug>.html` (varsayılan 4), `<aktivite-slug>.html` (varsayılan 2), `<haber-slug>.html` (varsayılan 2).
- **Paylaşılan Yerel Varlıklar & Tarama Dosyaları:** `assets/site.css`, `assets/logo.webp` (`256×256`), `assets/logo.png` (`256×256`), `assets/favicon.ico` (`16/32/48`), `assets/favicon-16x16.png`, `assets/favicon-32x32.png`, `assets/favicon-48x48.png`, `assets/apple-touch-icon.png` (`180×180`), `assets/og-card.svg` (`1200×630`), isteğe bağlı haber medyaları (`assets/<slug>-onizleme.<ext>`, `assets/<slug>-gorsel-N.<ext>`, `assets/<slug>-video-N.<ext>`), `sitemap.xml`, `robots.txt`.
- **Göreli Yol Kuralı:** Çıktıdaki tüm iç `href`/`src` bağlantıları görelidir (`assets/...`, `*.html`); `son-hal/index.html` hem `file://` hem HTTP sunucusunda kırık bağlantı olmadan açılır.
- **Dışa Aktarım Öncesi Zorunlu Kancalar:** `downloadBuiltSiteZip()`, `exportSonHalTest()`, `publishAllOneClick()` ve `executeDeploy()` derlemeden önce `ensureValidNewsSummariesForOutput()` (`summary.trim().length <= 300` değilse aktarımı durdurur), `normalizeAllDossierSlugs()` ve `normalizeAllNewsSlugs()` çağırır.

### 4.3. Yerel Sunucu (`baslat.py`) HTTP API ve Statik İzin Sözleşmesi

- **Çalıştırma:** `python3 baslat.py [--port 8766] [--no-browser] [--site-domain ...] [--saves-dir ...] [--son-hal-dir ...]` (`127.0.0.1` üzerinde `8766..8786` aralığında boş port arar).
- **Yönlendirmeler:** `/` → `302 /Edit%C3%B6r.html`, `/son-hal` ve `/son-hal/` → `302 /son-hal/index.html`.
- **Statik GET Beyaz Listesi (`resolve_safe_static_path`):** Yalnızca `Editör.html`, `css/*.css`, `js/**/*.js`, `assets/*.{png,ico,webp}` ve `/son-hal/` (`SON_HAL_ALLOWED_EXTS`) sunulur; symlink, `..`, noktalı gizli dosyalar ve diğer tüm kök dosyaları (`otomasyon-ayarlari.json`, `otomasyon-ayarlari.yerel.json`, `.env`, `.git/`, `contract.md`, `*.py`, `kayıtlar/` vb.) `404` döner.
- **API Uç Noktaları (Loopback `Host` + Aynı-Köken `Origin`/`Sec-Fetch-Site` + `Content-Type: application/json` + `_send_json` & `log_message` `***` sır maskelemesi zorunlu):**
  - `GET /api/saves`, `GET /api/saves/<file>.json`, `POST /api/saves`, `DELETE /api/saves/<file>.json`
  - `GET /api/automation-config/status` (yalnız durum özeti, 11 alanlı `sensitivePresence`/`sensitiveFieldSources`, dosya adları ve eksik alan yönlendirmeleri — sıfır gizli değer), `POST /api/automation-config/init` (`0600` yerel şablon oluşturma), `POST /api/automation-config/sync` (yerel `public` → takip edilen `otomasyon-ayarlari.json` fail-closed arındırılmış senkron), `POST /api/automation-config/inject` (URL sorgu parametresi `400` ile reddedilir; 11 beyaz listeli hassas alanı biçim/yol/proje-dışı güvenlik kurallarıyla doğrulayıp mevcut `public` ve dokunulmamış ayarları koruyarak standart JSON kaçışıyla yalnızca `otomasyon-ayarlari.yerel.json` dosyasına `0600` izinle atomik enjekte eder; yanıtta asla ham gizli değer döndürmez)
  - `GET /api/export-son-hal`, `POST /api/export-son-hal` (isteğe bağlı `skipCloudflarePurge`, `skipGithubSync`; en fazla `MAX_SON_HAL_FILES = 500`, `SON_HAL_ALLOWED_EXTS` beyaz listesi, Python `HTMLParser` Zero-JS denetimi + `sync_security` çalışma zamanı sır parmak izi taraması, ikili sihirli bayt doğrulaması, atomik `os.replace`, eski/yetim dosya temizliği)
  - `GET /api/publish/status`, `POST /api/publish` (`publish_pipeline.py` — yarış koşulu kilidi altında atomik 5 aşamalı tek tık yayın + `dryRun` deneme doğrulama modu: `config` [yapılandırma doğrulama + deterministik arındırılmış `public` eşitleme + fail-closed sızıntı kapısı] → `build` → `server` (`ssh_rsync` / `http_agent` / `local_copy` / isteğe bağlı `deployOverride`) → `cloudflare` → otomatik sürüm numaralı ve yorumlu `github` + push hatasında atomik sürüm/günlük geri alma; aktif işlemde `409 Conflict`)
  - `GET /api/cloudflare/status`, `POST /api/cloudflare/purge`
  - `GET /api/github-sync/status`, `POST /api/github-sync/run`
- **Tek Tık Tam Otomatik Yayın Zinciri:** Başlangıçta `baslat.py` yoksa `otomasyon-ayarlari.yerel.json` dosyasını `0600` izinle otomatik oluşturur. Üst çubuktaki **Yayınla** düğmesi (`#topPublishBtn`) veya sekmedeki **Tek Tıkla Yayınla** düğmesi modal veya manuel giriş beklemeden doğrudan `publishAllOneClick()` → `POST /api/publish` çağırır (güvenli ön test için **Ayarları Doğrula (Deneme / Dry-Run)** → `verifyPublishConfigDryRun()` → `dryRun: true` sunulur). Gerçek dosya farkında bekleyen `DEGISIKLIKLER.md` kaydı yoksa yama sürümünü (`VX.Y.Z`) otomatik artırır, 4 sürüm çapasını + `DEGISIKLIKLER.md` dosyasını günceller ve her güncellenen dosyanın GitHub'da `VX.Y.Z — <değişiklik özeti>` ile görünmesini sağlar (push hatasında otomatik artışı geri alır). `./yayinla.sh` aynı `automation_config.py --validate` + `publish_pipeline.py --github-only` motorunu kullanır. Güvenlik kapısı (`exit 4` / `secret_blocked`) dışındaki ağ/yetki uyarıları ana yayını kilitlemez, şeffaf biçimde raporlanır.

### 4.4. Ortak Kılavuz Kutucuğu (Modal): Genel Editör Kılavuzu ve "Hassas Bilgiler Kılavuzu" (Yalnız Editör Katmanı)

- `#publishGuideBtn` ("Editör Kılavuzu") → `openPublishGuide(sectionId?)` ve `#secretsGuideBtn` ("Hassas Bilgiler Kılavuzu") / alan bazlı **"Nasıl temin edilir?"** (`data-guide-section`) → `openSecretsGuide(target?)` aynı ortak kutucuk bileşenini (`#publishGuideModal`, `js/guides/publish-guide-ui.js`, `css/publish-guide.css`) ve aynı `.action-btn.guide-btn` tetikleyici kalıbını paylaşır.
- **Genel Editör ve Yayınlama Kılavuzu (`publish-guide-content.js` — 17 bölüm):** `site.domain`, `EDITOR_VERSION` ve `about.sourceCode.repoUrl` üzerinden dinamik türetilir: Hızlı başlangıç & Zero-JS ilkesi, **güvenli katmanlı otomasyon yapılandırması (`otomasyon-ayarlari.json` vs `otomasyon-ayarlari.yerel.json`, tüm `public`/`sensitive` alanların sade Türkçe açıklaması, çok katmanlı sıfır-sızıntı koruması, güvenlik engeli giderme ve başka makine/mahalle çatallama kurulumu)**, **Bölüm 3 (`hassas-bilgiler`): "Hassas Bilgiler" sayfası, "Bilgileri enjekte et" iş akışı, tıklanabilir kılavuz kutucuğuna erişim ve sıfır-sızıntı/açık kaynak paylaşım kuralları**, tek tık tam otomatik **Yayınla** (5 aşama + `dry-run` + hata anlamları), Karapürçek kalıcı kent dosyası/kanıt/kronoloji yazımı, etkinlikler + çevrimdışı CSV/PII gözlem arşivi + 300 karakter haberler & görsel `alt` optimizasyonu + Hakkında/İletişim/Yedekleme, Ankara/Altındağ/Karapürçek yerel SEO & erişilebilirlik, temel sorun giderme ve **yalnızca kendi sunucusunda barındırma akışı ("Kendi Sunucusunda Barındıranlar İçin Mimari Akış (Debian 13 • 512 MB RAM)" — Bölüm 9–17: Nginx + `cloudflared` + Edge Cache + GitHub otomatik senkronizasyon; üçüncü taraf çoklu barındırma seçenekleri tamamen kaldırılmıştır)**.
- **"Hassas Bilgiler" Temin ve Kullanım Kılavuzu Kutucuğu (`secrets-guide-content.js` `buildSecretsGuideSections` + `publish-guide-ui.js` `openSecretsGuide`):** Sayfa içi sabit metin bloğu yerine tıklanabilir `#secretsGuideBtn` (`class="action-btn guide-btn"`) veya her alanın yanındaki **"Nasıl temin edilir?"** düğmesiyle ekranda ortak `#publishGuideModal` kutucuğu olarak açılır (Genel Bakış + 3 kanal / 11 alan = 12 bölüm). Kılavuz açılıp kapatıldığında `#secretsInjectionForm` üzerindeki geçici form verileri korunur, yeniden çizim veya sıfırlama yapılmaz.
- Ortak modal davranışı: Odak `#publishGuideTitle`'a (veya hedef bölüm başlığına) taşınır, `Tab`/`Shift+Tab` modal içinde döner, kapatma düğmesi / dış alan tıklaması / `Escape` (onay modalı önceliğini koruyarak) odağı tetikleyiciye iade eder, içindekiler `window.location.hash` değiştirmez, her kod bloğunda kütüphanesiz kopyala düğmesi ve `#publishGuideLiveRegion` (`aria-live="polite"`) bulunur. Kılavuz kodu/içeriği statik site çıktısına kesinlikle sızmaz.

---

## 5. Veri Şemaları, Kalıcı Depolama ve Başlangıç Verileri

### 5.1. Tarayıcı Depolama Anahtarları ve Boyut Sınırları

- **`localStorage`:** `karapurcek_mahallesi_cms_v1` (gizli anahtarsız `KS.state`).
- **IndexedDB:** `karapurcek_editor_fs_v1` — `handles` deposu (`saves_directory_handle`, `son_hal_directory_handle`) ve `snapshots` deposu (`keyPath: 'filename'`).
- **Ayrılmış Sayfa Slug'ları (`RESERVED_PAGE_SLUGS`):** `index`, `kamusal-dosyalar`, `yurttas-etkinlikleri`, `haberler`, `hakkinda`, `hakkimda`, `iletisim`, `sitemap`, `robots`, `assets`. Çakışan dinamik slug'lar otomatik ön ek (`dosya-`, `aktivite-`, `haber-`) ve sayısal sonek (`-2`, `-3`…) alır.
- **Boyut Sınırları:** Haber önizleme özeti `NEWS_SUMMARY_MAX_LENGTH = 300` krk | Haber görseli `MAX_NEWS_IMAGE_BYTES = 3 MB` | Haber videosu `MAX_NEWS_VIDEO_BYTES = 5 MB` (`MP4`/`WebM`) | JSON içe aktarım `MAX_IMPORT_BYTES = 50 MB` | `baslat.py` POST `EDITOR_MAX_REQUEST_MB` (varsayılan `10 MB`, `1..50`) | `son-hal/` en fazla `500` dosya.

### 5.2. Kök Durum Şeması (`KS.state`)

```json
{
  "__editorMeta": {
    "version": "V9.10.0", "savedAt": 0, "revision": 0,
    "activeTab": "tab-dossiers", "currentPreviewPage": "dosya-masasi",
    "currentPreviewAnchor": "", "viewport": "desktop"
  },
  "site": {
    "domain": "karapurcekmahallesi.org.tr",
    "geoPlaceName": "Karapürçek Mahallesi", "geoDistrict": "Altındağ",
    "geoCity": "Ankara", "geoCountry": "Türkiye", "geoCountryCode": "TR",
    "title": "Karapürçek Mahallesi",
    "seoDescription": "...", "dossiersSeoTitle": "", "dossiersSeoDescription": "...",
    "activitiesSeoTitle": "", "activitiesSeoDescription": "...",
    "newsSeoTitle": "", "newsSeoDescription": "...",
    "brandName": "karapurcekmahallesi.org.tr", "brandTagline": "...",
    "heroEyebrow": "Ankara • Altındağ • Karapürçek Mahallesi",
    "heroTitle": "...", "heroLead": "...", "manifesto": "...",
    "navOverviewLabel": "Dosya Masası", "navDossiersLabel": "Kamusal Dosyalar",
    "navActivitiesLabel": "Etkinlikler", "navNewsLabel": "Haberler",
    "navAboutLabel": "Hakkında", "navContactLabel": "İletişim",
    "footerNote": "...", "licenseNote": "GNU GPL v3.0 ..."
  },
  "dossiers": [], "activities": [], "news": [],
  "openRecordSummary": {
    "dossierCount": 4, "timelineCount": 9, "activityCount": 2,
    "lastUpdatedIso": "2026-11-26", "lastUpdatedDisplay": "26.11.2026"
  },
  "about": {
    "sectionTitle": "Hakkında", "seoTitle": "", "seoDescription": "...", "platformSummary": "...",
    "sourceCode": {
      "sectionTitle": "Sitenin Kaynak Kodu", "description": "...",
      "buttonLabel": "GitHub Deposunu İncele",
      "repoUrl": "https://github.com/anonym-human/karapurcekmahallesi.org.tr"
    },
    "ecosystemEnabled": true,
    "relatedSites": { "blockTitle": "İlişkili Diğer Siteler", "label": "sosyalliberal.org.tr", "url": "https://sosyalliberal.org.tr", "description": "..." },
    "personalBio": { "blockTitle": "Hazırlayan Hakkında", "label": "salihberatyercel.info.tr", "url": "https://salihberatyercel.info.tr", "description": "..." }
  },
  "contact": {
    "sectionTitle": "İletişim", "seoTitle": "", "seoDescription": "...", "lead": "...",
    "phoneDisplay": "+90 551 491 27 45", "email": "iletisim@karapurcekmahallesi.org.tr",
    "scopeNote": "...", "purposeItems": [], "privacyPrinciples": []
  },
  "theme": { "accentTone": "freedom-blue", "fontScale": "normal" },
  "deployConfig": { "url": "http://127.0.0.1:8765/deploy", "token": "" }
}
```

### 5.3. Koleksiyon Şemaları (`dossiers[]`, `activities[]`, `news[]`)

- **Kalıcı Kent Dosyası (`dossiers[]`):**
  - `id`, `recordCode` (`KPM-01`…), `slug` (ASCII, benzersiz), `title` (zorunlu)
  - `category` (tek kelimelik, `normalizeSingleWordCategory`; seçenekler: `Ulaşım`, `Demografi`, `Sağlık`, `Altyapı`, `Çevre`, `İmar`, `Eğitim`, `Güvenlik`, `Sosyal`, `Genel`)
  - `statusBadge`, `statusTone` ∈ `{'alert', 'warning', 'official', 'active', 'neutral'}`
  - `responsibleInstitution`, `evidenceLabel`, `evidenceUrl` (`http:`/`https:`), `progressStatus`, `solutionProposal` (`##`/`-`)
  - `publishedAt`, `updatedAt` (ISO `YYYY-AA-GG`), `summary`, `keyMetrics[]` (`{id, label, value, note}`), `body` (`##`/`-`)
  - `timeline[]` (`{id, date, heading, detail, source, sourceUrl}` — en yeniden en eskiye sıralı, `#kayit-<id>` çapası)
  - `seoTitle`, `seoDescription` (isteğe bağlı)
- **Yerel Yurttaş Aktivitesi (`activities[]`):**
  - `id`, `slug` (`<slug>.html`, `#etkinlik-<id>`), `title`, `activityType` ∈ `{'standard', 'bus-observations', 'petition'}`, `category` (tek kelimelik)
  - `date`, `time` (isteğe bağlı `HH:MM`), `updatedAt` (ISO `YYYY-AA-GG`, `openRecordSummary` besler), `location`, `status` ∈ `{'Planlandı', 'Düzenli Çağrı', 'Tamamlandı', 'Ertelendi'}`
  - `summary`, `purpose`, `actionSteps` (`- ` maddeli), `participationInfo`, `relatedDossierSlug`, `sourceUrl`, `seoTitle`, `seoDescription`
  - Yalnız `bus-observations`: `observations[]` (çevrimdışı CSV/TSV içe aktarımlı, PII-filtrelenmiş `{id, observedAt, observedTime, routeOrStop, note, reporterAlias}`)
  - Yalnız `petition`: `petition` (`{draftTitle, draftBody, targetInstitutionsIntro, channels[{name,url,note}], collectiveImpactTitle, collectiveImpactText}`)
- **Mahalle Haberi (`news[]` — kategori alanı ve `#` öneki yok):**
  - `id`, `slug` (`<slug>.html`), `title` (zorunlu), `summary` (`<= 300` krk, kartta `...` kırpmasız tam görünür), `body` (`##`/`-`)
  - `date`, `updatedAt` (ISO `YYYY-AA-GG`), `institutionOrActor` (yalnız detayda), `sourceLabel`, `sourceUrl` (yalnız detayda), `relatedDossierSlug`
  - `previewImage` (`{src, alt, width, height} | null`), `images[]` (`{id, src, alt, caption, width, height}`), `videos[]` (`{id, src, title, caption, width, height}`), `seoTitle`, `seoDescription`

### 5.4. Varsayılan Başlangıç Verisi ve Otomatik Göçler (`defaults.js`, `state.js`)

- **4 Kalıcı Dosya:** `KPM-01` (`karapurcek-metro-projesi.html`, `alert`, Bakan Abdulkadir Uraloğlu metro planı/iptali), `KPM-02` (`demografi-ve-temsil-gercegi-tuik-2025.html`, `official`, TÜİK 2025 **85.305** nüfus), `KPM-03` (`karapurcek-devlet-hastanesi-takip-dosyasi.html`, `warning`, eski Bakan Fahrettin Koca açılış sözü aşımı), `KPM-04` (`rayli-sistemlere-otobus-erisimi-ve-eylem-cagrisi.html`, `warning`, otobüs-raylı sistem erişim çağrısı).
- **2 Yurttaş Aktivitesi:** `otobus-saha-gozlemleri.html` (`bus-observations`) ve `ortak-dilekce-basvurusu.html` (`petition`). Eski `etkinlik-yurttas-forumu` yüklemede elenir.
- **2 Mahalle Haberi:** `karapurcek-muhtarligi-ego-otobus-dilekcesi.html` ve `iptal-edilen-metro-hatti-tbmm-soru-onergesi.html`.
- **Hakkında & İletişim:** `hakkinda.html` (`ecosystemEnabled: true`, `sosyalliberal.org.tr`, `salihberatyercel.info.tr`, `repoUrl: https://github.com/anonym-human/karapurcekmahallesi.org.tr`); `iletisim.html` (`+90 551 491 27 45`, `iletisim@karapurcekmahallesi.org.tr`).
- **Otomatik Geriye Dönük Göçler (`normalizeLoadedState`):** Eski `Hakkımda`/`hakkimda`/`Benim Hakkımda` → `Hakkında`/`hakkinda`/`Hazırlayan Hakkında`; eski palet adları (`civic-blue`→`freedom-blue`, `slate-teal`→`aegean-teal`, `forest-ink`→`olive-charcoal`); V9.5.0 öncesi boş `repoUrl` ve eski `licenseNote` → GNU GPL v3.0 + GitHub URL; eski `contact.lead`/`seoDescription` ve kaldırılan belge işleme maddesinin temizlenmesi; eski çok kelimeli kategorilerin tek kelimeye dönüştürülmesi; her yüklemede taze `openRecordSummary` hesabı.

---

## 6. Tasarım Sistemi, Editör–Site Tema Ayrımı ve Saf HTML5/CSS3 Etkileşim

### 6.1. Editör Karanlık Teması vs. Statik Site Tek Aydınlık Teması

- **Editör (`css/tokens.css`):** Yalnızca editör arayüzüne özgü dengeli WCAG AA+ karanlık tema (`color-scheme: dark`, `--studio-bg: #0f1318`, `--studio-bar: #161b22`, `--studio-panel: #1b212b`, `--studio-text: #e6edf5`, `--studio-focus: #5eead4`). `.studio-brand-logo` ve `.studio-logo-preview-img` arka plansız/kenarlıksız tam şeffaftır.
- **Statik Site (`assets/site.css` — `live-site-shell.js`):** Tek aydınlık Açık-Matbaa teması (`color-scheme: light`, Dark Reader uyumlu; `--bg-page: #FBF9F5`, `--bg-surface: #FFFFFF`, `--text-primary: #1C1917`, `64ch` satır ölçüsü, `normal: 16px` / `large: 18px`, sistem font zinciri — harici font/CDN yok). 4 WCAG AA/AAA vurgu paleti: `freedom-blue` (varsayılan), `agora-vermilion`, `aegean-teal`, `olive-charcoal`. Ana sayfa son güncelleme tarihinde izole `--last-update-red: #B0101D`.

### 6.2. Sayfa Bazlı Renk ve Yerleşim Sözleşmesi

| Kapsam | Renk Tokenları ve Yerleşim Kuralı |
|---|---|
| **Genel Üst/Alt Bilgi & Marka** | Sol üst `.brand-mark` (`38×38`) ve alt bilgi `.footer-brand-mark` (`28×28`) şeffaf `<picture>` (`assets/logo.webp` + `assets/logo.png`, `<header>` logosunda `loading="lazy"` yok). Üst menüde 6 çekirdek sayfa. Alt bilgide `.footer-nav` yok; `iletisim.html` dışındaki tüm sayfalarda sağda tek `.footer-contact-link` (`iletisim.html`'de gizli). |
| **Dosya Masası Etkinlikler (`index.html` `.activities-section`)** | İzole "diktatör-deviren kırmızı" paleti (`#B81422`, `#940E1A`, `#FDEEEE`, `#9A101D`, `.status-tag` `#FBE4E6`/`#B81422`/`#7D0B16`) — değiştirilemez. |
| **Etkinlikler (`yurttas-etkinlikleri.html`, `<aktivite-slug>.html`, `.activities-theme`)** | Üst banttaki `.breadcrumb-nav a` ve `.section-count-note` `--freedom-blue*`; `"Açık Katılım, Şeffaflık ve Veri Güvenliği İlkeleri"` (`.civic-disclosure`) ve altındaki tüm kartlar/rozetler/detay gövdesi `--tyrant-red*` (`#B81422`…). |
| **Haberler (`haberler.html`, `<haber-slug>.html`, `.news-theme`)** | Üst bant (`.breadcrumb-nav a`, `.section-count-note`) ve `.news-scope-note` bilgilendirme bloğu (`"Karapürçek Mahallesi daha iyisine layıktır ilkesi"` metniyle) `--freedom-blue*`; altında `.news-grid` **tüm viewport genişliklerinde alt alta tek sütun dikey akış** (`grid-template-columns: minmax(0, 1fr)`) ve tüm haber kartları + detay gövdesi `--tyrant-red*`. Kartlarda yalnız tarih + başlık + tam özet (`<=300` krk, `...` yok) + isteğe bağlı önizleme görseli + varsa ilgili dosya bağlantısı yer alır. |
| **İletişim (`iletisim.html`, `.contact-theme`)** | Üst bant `--freedom-blue*`; geçerli HTML5 `<div class="contact-address-block">` içinde 3 eşit ağırlıklı mesajlaşma kartı — **WhatsApp** yeşil (`--contact-wa*`: `#147A3D`, `https://wa.me/905514912745`), **Telegram** gök-mavi (`--contact-tg*`: `#0275B8`, `https://t.me/+905514912745`), **Signal** kobalt-mavi (`--contact-sig*`: `#2B4EC7`, `https://signal.me/#p/+905514912745`) yerel inline SVG ikonlarla (amaç başlığı/kanal açıklaması yok); altında **"E-Posta"** başlıklı yalın `.contact-email-card` (`mailto:iletisim@karapurcekmahallesi.org.tr`, doğrudan telefon bloğu yok) ve koşullu rehber/gizlilik blokları. |
| **Kamusal Dosyalar (`kamusal-dosyalar.html`)** | Önizlemesiz başlık-odaklı kalıcı dosya listesi (`.dossier-title-item`), tek kelimelik kategori ve durum tonu CSS3 süzgeci. |
| **Hakkında (`hakkinda.html`)** | Breadcrumb yok; taşmasız `assets/og-card.svg` kimlik figürü (`aspect-ratio: 1200 / 630`, `loading="lazy"`, `SIFIR-JS` rozetsiz, `<figcaption>` + `ImageObject`), 3 ilke kartı (`"İlkeler"`), Zero-JS `"Sitenin Kaynak Kodu"` GitHub kartı ve `ecosystemEnabled !== false` iken `"Bağlantılı Ekosistem"`. |

### 6.3. Saf HTML5 + CSS3 Etkileşim Mekanizmaları (Zero-JS)

1. **Mobil Gezinme Çekmecesi (`≤860px`):** `@media (max-width: 860px)` altında `<details class="mobile-nav-disclosure">` / `<summary class="mobile-menu-btn">`; `≥861px` gizlenir.
2. **Arşiv Kategori ve Durum Tonu Süzgeci (`kamusal-dosyalar.html`):** `<input type="radio" name="dossier-category">` + `<details class="status-filter-disclosure">` içi `<input type="radio" name="dossier-tone">`; `buildDossierFilterCss()` dinamik `:has()` kurallarıyla filtreleme, `.result-counter::before` sayacı ve `#dossierEmptyState` görünürlüğünü sıfır JS ile yönetir.
3. **Açılır İlkeler Kutuları:** `yurttas-etkinlikleri.html` ve `iletisim.html` üzerinde `<details class="civic-disclosure">` / `<summary>`.
4. **Kalıcı Çapa & Kaydırma Payı:** `#ana-icerik`, `#dosya-ust`, `#kurumsal-bilgi`, `#cozum-ve-ilerleme`, `#kronoloji`, `#kayit-<id>`, `#kaynak-kodu`, `#aktivite-ust`, `#etkinlik-<id>`, `#eylem-adimlari`, `#saha-gozlemleri`, `#gozlem-<id>`, `#taslak-dilekce`, `#kurum-kanallari`, `#toplu-basvuru-etkisi`, `#haber-ust` hedeflerinde `scroll-margin-top: 96px` (`≤600px`: `126px`) ve `:target` vurgusu; `prefers-reduced-motion: reduce` uyumu.

---

## 7. Ankara / Altındağ / Karapürçek Yerel Teknik SEO ve HTML5 Microdata

- **Semantik İskelet:** Geçerli HTML5 (`lang="tr"`, `charset="UTF-8"`, `viewport`, `referrer="no-referrer"`, katı Zero-JS CSP), `<header>`, `<nav>`, `<main id="ana-icerik">`, `<article>`, `<section>`, `<aside>`, `<time datetime="...">`, `<figure>`, `<footer>`, sayfa başına tek `<h1>` ve kesintisiz `h1 → h2 → h3` sırası.
- **`<title>` ve Tam Cümleli Meta Kuralı:**
  - Ana sayfa: `<title>`, `og:title`, `twitter:title`, `og:site_name` = `Karapürçek Mahallesi` (çatallamada `site.title` / `geoPlaceName`).
  - Alt ve detay sayfaları: `<Sayfa veya Kayıt Başlığı> | <siteName>` (`ensureSubpageLocalTitle`).
  - Tüm `<meta name="description">`, `og:description`, `twitter:description` metinleri `findCompleteSentenceWithin`/`selectCompleteSeoDescription` ile `<=160` krk içinde tam cümle üretir.
  - Her sayfada `robots`, `link[rel="canonical"]`, `og:locale="tr_TR"`, `og:type` (`website` / detayda `article`), `og:url`, `og:image` (`1200×630` `assets/og-card.svg` veya haber önizleme görseli), `twitter:card="summary_large_image"` ve şeffaf çoklu favicon ailesi (`assets/favicon.ico`, `16/32/48`, `apple-touch-icon.png`) yer alır.
- **Görsel / Core Web Vitals:** Tüm `<img>` öğeleri yerel bağlamlı `alt` ve CLS önleyen `width`/`height` taşır; üst bilgi logosu ile `haberler.html` ilk kart görseli hariç `loading="lazy"` uygulanır.
- **Sıfır-`<script>` Schema.org HTML5 Microdata (`itemscope`/`itemtype`/`itemprop`):**
  - **Sayfa Kökü (`<body>`):** `WebPage` (`index.html`, dosya/aktivite/haber detay), `CollectionPage` (`kamusal-dosyalar.html`, `yurttas-etkinlikleri.html`, `haberler.html`), `AboutPage` (`hakkinda.html`), `ContactPage` (`iletisim.html`).
  - **Ortak Üstveri (`.microdata-meta`):** `WebSite` + tekilleştirilmiş `Organization` (`logo` `ImageObject` `assets/logo.png` `256×256`, `sameAs` ekosistem + repo URL) + coğrafi hiyerarşi (`AdministrativeArea` + `Place` + `PostalAddress` + `containedInPlace`: `geoDistrict` → `geoCity` → `geoCountry`).
  - **Breadcrumb:** `kamusal-dosyalar`, `yurttas-etkinlikleri`, `haberler`, `iletisim` ve tüm detay sayfalarında `BreadcrumbList` (`hakkinda.html` hariç).
  - **Sayfaya Özgü Şemalar:**
    - `<dosya-slug>.html`: `Report` (`reportNumber`, `headline`, `datePublished`, `dateModified`, `citation`, `articleBody`, `author publisher`, `about`).
    - `<aktivite-slug>.html`: `Article` (`headline`, `articleSection`, `datePublished`, `dateModified`, `description`, `author publisher`, `about`); listelerde `ItemList`/`ListItem`.
    - `haberler.html` & `<haber-slug>.html`: `ItemList`/`ListItem` + `NewsArticle` (`headline`, `datePublished`, `dateModified`, `description`, `articleBody`, `citation`, `contentLocation`, `about`, ekli görsel/videolarda `ImageObject`/`VideoObject`).
    - `hakkinda.html`: `primaryImageOfPage` `ImageObject` (`assets/og-card.svg`) + `#kaynak-kodu` `SoftwareSourceCode` (`codeRepository`, `license` → `gpl-3.0.html`, `programmingLanguage`, `runtimePlatform`, `isAccessibleForFree="true"`).
    - `iletisim.html`: `Organization` (`mainEntity`) içinde `ContactPoint` (`telephone`, `email`, `availableLanguage="tr"`, `contactType="Yurttaş İletişimi"`, WhatsApp/Telegram/Signal `url`, `areaServed`).
- **Tarama Dosyaları:** `sitemap.xml` (tüm kanonik `.html` sayfaları için Sitemap 0.9; haberlerde `newsLastmod`, diğerlerinde `resolveLatestIsoDate`) ve `robots.txt` (`Allow: /` + `Sitemap:`).

---

## 8. Güvenlik, 512 MB RAM Bütçesi, Değişiklik Günlüğü (`DEGISIKLIKLER.md`) ve GitHub Senkronizasyonu

### 8.1. CSP, Sunucu ve Ağ Güvenliği

- **Üretilen Statik HTML CSP (`live-site-shell.js`, `baslat.py` `/son-hal/`, `deploy/debian13/nginx-site.conf.template`):**
  `default-src 'none'; script-src 'none'; style-src 'self'; img-src 'self' data:; media-src 'self' data:; base-uri 'self'; form-action 'none'; object-src 'none';` (+ Nginx'te `frame-ancestors 'none'`, `baslat.py` `/son-hal/`'da `frame-ancestors 'self'`).
- **Cloudflare `Purge Everything` (`cloudflare_purge.py`):** `CLOUDFLARE_ZONE_ID`, `CLOUDFLARE_API_TOKEN` (yalnız `Zone > Cache Purge > Purge`), `CLOUDFLARE_AUTO_PURGE_ON_EXPORT` ortamdan veya `.env`/`.env.cloudflare` dosyasından okunur; API tabanı SSRF korumasıyla yalnız `https://api.cloudflare.com` (veya loopback test) kabul eder; sır değerleri asla HTTP/CLI çıktısına yansımaz.
- **Deploy, API ve SSH Güvenliği (`deploy.js`, `automation_config.py`, `publish_pipeline.py`, `baslat.py`, `yayinla.sh`):** Uzak HTTP deploy hedefi yalnız `https://` kabul eder (`http://` yalnız `127.0.0.1`/`localhost`/`[::1]`); token yalnızca `KS.persistence.sessionDeployToken` bellek alanında kalır. SSH/rsync dağıtımında `webRoot` sıkı POSIX beyaz listesi (`^/[A-Za-z0-9._/-]{1,240}$`, `..` ve sistem kökleri yasak), `SSH_PORT` `1..65535` sayısal doğrulama, `rsync --protect-args`, `~/` kullanıcı yolu genişletmesi (`os.path.expanduser` / `$HOME`) ve yerel kopyada `islink` engeli uygulanır. `baslat.py` `/api/saves` yazımında `deployConfig` gizli alanı temizlenir ve sır taraması çalıştırılır; `write_son_hal_bundle` `_SON_HAL_WRITE_LOCK` kilidiyle ve `Origin`/`Referer` köken doğrulamasıyla korunur.

### 8.2. 512 MB RAM Debian 13 (Rock Pi S D4) ve Çoklu Alan Adı Profili

- **`baslat.py`:** `64 KB` akışlı gönderim (`STREAM_CHUNK_BYTES = 65536`), ikili varlıklarda zayıf `ETag`/`304` + `Range`/`206` desteği, `BoundedSemaphore(4)`, `15s` soket zaman aşımı, `daemon_threads = True`, `request_queue_size = 8`, API JSON'da `separators=(',', ':')` (disk kayıtları `indent=2`).
- **`deploy/debian13/`:** `nginx-512mb.conf` (`worker_processes 1`, `open_file_cache`), `nginx-site.conf.template`, `cloudflared-512mb.conf` (`GOMEMLIMIT=96MiB`, `GOGC=50`, `MemoryMax=140M`), `site-github-sync@.service` (`MemoryHigh=64M`, `MemoryMax=96M`, `TasksMax=32`, `CPUQuota=50%`, `Nice=15`, `PYTHONDONTWRITEBYTECODE=1`) + `.path`, `github-sync.env.example` (`/etc/static-sites/<domain>/github-sync.env`, `GITHUB_SYNC_MODE=static-site`), `kurulum-github-sync.sh [DOMAIN] [SYNC_USER] [SITE_TITLE]`.
- **`github_sync.py` & `sync_security.py`:** Düşük RAM Git (`pack.threads=1`, `pack.windowMemory=16m`, `pack.packSizeLimit=16m`, `core.bigFileThreshold=4m`, `gc.auto=64`, `core.quotepath=false`), `MAX_SCANNED_TEXT_BYTES = 5 MB`, `MAX_SCANNED_BINARY_BYTES = 10 MB`, commit özeti için `64 KB` sınırlı `<h1>` okuma.

### 8.3. Değişiklik Yorum Protokolü (`DEGISIKLIKLER.md`) ve 100 KB Rotasyon (`changelog_manager.py`)

- Projede kalıcı kod/içerik/yapılandırma değişikliği yapan ajan görevi bitirmeden önce `DEGISIKLIKLER.md` dosyasına kayıt ekler (yalnızca kapsam dışı bırakıldığı açıkça emredilen görevler hariç):
  ```bash
  python3 changelog_manager.py add \
    --version "V9.5.0" \
    --kind "FEATURE|BUGFIX|HYBRID|SECURITY|DOCS|CONTENT|REFACTOR|CHORE" \
    --author "Yapay Zeka Ajanı" \
    --summary "<Tek satır yalın Türkçe özet>" \
    --files "<dosya1, dosya2>" \
    --description "<Doğrulanabilir Türkçe açıklama>"
  ```
- **Şema (`KPM-CHANGELOG-FORMAT: v1`):** `<!-- KPM-ENTRY-START id="CHG-000001" seq="1" version="VX.Y.Z" timestamp="YYYY-MM-DDTHH:MM:SSZ" kind="..." author="..." -->` … `<!-- KPM-ENTRY-END id="CHG-000001" -->`.
- **100 KB (`MAX_ACTIVE_CHANGELOG_BYTES = 102400`) Atomik Rotasyon:** Eşik aşılacaksa (en az 1 kayıt varken) dosya `fsync` + mevcut dosyayı ezmeyen özel yazım ile `Arşiv/Değişiklikler/NNNN_degisiklikler_YYYYMMDDTHHMMSSZ_CHG-XXXXXX_CHG-YYYYYY.md` altına taşınır ve temiz `DEGISIKLIKLER.md` `os.replace` ile açılır.
- **Deterministik İşaretçi & Seçici Arşiv Okuma (`collect_unsynced_entries`):** Son senkronize edilen kayıt `project` modunda `.git/kpm-github-sync.checkpoint.json` (izole `static-site` modunda `<work_dir>.checkpoint.json`; `lastSyncedSeq`/`Id`/`Timestamp`/`SourceFile`/`lastCommitHash`/`syncedAt`) ve commit altbilgisindeki `Sync-Last-Entry-Id: CHG-XXXXXX` ile izlenir. Önce yalnız `DEGISIKLIKLER.md` okunur; rotasyon yaşanmışsa `Arşiv/Değişiklikler/` en yeniden en eskiye taranıp `last_seq <= lastSyncedSeq` dosyaları hiç açılmadan atlanır. İşaretçi **yalnızca `git push` başarısında** güncellenir; push hatasında yerel commit geri alınır (`_rollback_unpushed_commit` — kök `.git` modunda tahribatsız `reset --mixed`, izole modda temiz geri alma).

### 8.4. Git Mimarisi, Dal/Etiket Politikası, Taşınabilir Kancalar, CI ve Sızıntı Güvenlik Kapısı

- **Tek Kaynak Kök `.git` vs. İzole Çalışma Dizini (`github_sync.py` + `github_repo_bridge.py`):**
  - **`project` Modu (Yerel Geliştirme & Editör Tek Tık "Yayınla"):** Proje kökünde `.git` mevcutken tek doğruluk kaynağı olarak doğrudan **kök `.git` deposu** kullanılır (`repoStrategy: "root_git"`, kilit `.git/kpm-github-sync.lock`, işaretçi `.git/kpm-github-sync.checkpoint.json`); ikinci `.github-sync-work/.git` deposu oluşturulmaz ve çift depo ayrışması doğmaz. `dry-run` geçici `GIT_INDEX_FILE` ile gerçek `.git/index` ve çalışma ağacına dokunmadan çalışır; uzlaştırma yalnız tahribatsız `merge --ff-only` dener; push hatası veya güvenlik engelinde yalnız `reset --mixed` ile yerel çalışma dosyaları korunarak geri alınır.
  - **`static-site` Modu (Debian 13 Sunucu — `/var/www/<alan>/html`):** Kökte `.git` bulunmayan sunucu web kökleri için izole çalışma dizini (`/var/lib/static-sites-sync/<alan>/repo` veya özel `--work-dir`) ve `LICENSE` koruma kuralları aynen sürer.
- **Commit Konu Standardı ve Atomik Commit Kuralı:**
  - Geliştirme/bakım çalışmalarında **her `CHG-XXXXXX` / mantıksal değişiklik = tek atomik commit** kuralı uygulanır.
  - Editörde tek tık **"Yayınla"** (`publish_pipeline.py` / `github_sync.py`) akışı doğrudan `main` üzerinde sürtünmesiz çalışır; her yayında `VX.Y.Z — <bu güncellemede nelerin yapıldığına dair net Türkçe özet>` başlığıyla tek atomik commit üretir (bekleyen günlük kaydı yoksa patch sürümünü otomatik artırır, push başarısızlığında atomik geri alır; yerelde zaten commit'lenmiş bekleyen commit'ler varsa sürümü gereksiz artırmadan push eder).
- **Otomatik Semantik Açıklamalı Git Etiketleri (`vX.Y.Z`):**
  - Sürümler açıklamalı etiket (`git tag -a vX.Y.Z -m "..."`) ile işaretlenir. `github_sync.py` ve `publish_pipeline.py`, `project` modunda `git push` başarıyla tamamlandıktan sonra ilgili `vX.Y.Z` etiketi yerelde/uzakta yoksa otomatik oluşturup gönderir (`otomasyon-ayarlari.json` `autoTagReleases: true`). Mevcut etiketlerin üzerine asla yazılmaz; etiket gönderimi başarısız olursa yeni yerel etiket `git tag -d` ile temizce geri alınır. `--no-tag` (CLI / `./yayinla.sh` / API `noTag: true`) bayrağı etiketlemeyi isteğe bağlı kapatır.
- **Hafif Dal (`Branch`) Politikası:**
  - `main`: Daima temiz, güvenlik kapısından geçmiş ve yayınlanabilir ana dal (Editör tek-tık **"Yayınla"** bu dal üzerinde doğrudan çalışır; başka daldayken `wrong_branch` ile fail-closed durur).
  - Geliştirme ve bakım işleri kısa ömürlü `feat/<kisa-ad>`, `fix/<kisa-ad>`, `chore/<kisa-ad>` dallarında yürütülür, doğrulandıktan sonra `main`'e temiz birleştirilir ve geçici dal silinir.
  - Uzak geçmiş (`169be27` dâhil) asla `--force` veya `--force-with-lease` ile ezilmez.
- **Yerel Commit Yazar Kimliği:** Proje yerelinde (`git config --local user.name` / `user.email`) `Müstakil <pure@etik.com>` kimliği `otomasyon-ayarlari.json` (`gitAuthorName` / `gitAuthorEmail`) ile eşitlenir; küresel `~/.gitconfig` değiştirilmez.
- **Taşınabilir `.githooks/`, `.gitattributes` ve Sıfır Bağımlılıklı GitHub Actions CI:**
  - `.githooks/pre-commit` ve `.githooks/pre-push` (`0755`) depoda takip edilir ve `ROOT="$(git rev-parse --show-toplevel)"` kullanır (sıfır sabit yerel yol). `python3 github_repo_bridge.py --install-hooks` komutu `git config --local core.hooksPath .githooks` ayarlar, `0755` iznini doğrular ve `.git/hooks/` altındaki eski sabit yollu yetim kancaları temizler.
  - `.gitattributes`: `* text=auto eol=lf`, `*.sh`/`*.py` için `text eol=lf`, ikili görseller (`*.png`, `*.jpg`, `*.jpeg`, `*.webp`, `*.ico`) için `binary` ve `son-hal/** linguist-generated=true`.
  - `.github/workflows/ci.yml`: Yalnızca Python stdlib + bash ile `push` ve `pull_request` tetikleyicisinde tüm `.py` dosyalarında `py_compile`, `automation_config.py --validate`, `github_sync.py --audit-security`, `changelog_manager.py verify`, `son-hal/` %100 Zero-JS doğrulaması, `.gitattributes`/`.githooks/` taşınabilirlik ve `LICENSE` (GNU GPL v3.0) bütünlük denetimini yürütür.
- **Kimlik Doğrulama:** Repo veya remote URL içinde sır tutulmaz. Sırasıyla `0600` SSH Deploy Key (`GITHUB_SYNC_SSH_KEY_PATH` / `GIT_SSH_COMMAND`), yerel SSH ajanı veya HTTPS için yalnızca alt süreç ortamında `GIT_CONFIG_COUNT` ile çalışan bellek içi belirteç (`GITHUB_SYNC_TOKEN`/`GITHUB_TOKEN`/`GH_TOKEN`) kullanılır; çıktılar `sanitize_git_output()` ile maskelenir.
- **Çıkış Kodları (`github_sync.py`):** `0` (`synced`/`noop`), `2` (`error`), `3` (`skipped`), `4` (`secret_blocked` — kök modda `reset --mixed` ile çalışma dosyaları korunur), `5` (`lock_timeout`), `6` (`auth_required`), `7` (`conflict`).
- **Çok Katmanlı Otomasyon Yapılandırması ve Sızıntı Engelleme (`automation_config.py` + `.gitignore` + `sync_security.py` + `.githooks/pre-commit`/`pre-push`):**
  - **Katmanlı Şema (`kpm-automation-config/v1`):** GitHub'da takip edilen `otomasyon-ayarlari.json` tüm hassas olmayan (`public`) ayarları ve boş (`""`) `sensitive` şemasını taşır. Gerçek gizli bilgiler yalnızca `.gitignore` + `0600` korumalı `otomasyon-ayarlari.yerel.json` dosyasında tutulur. Birleştirme önceliği: `os.environ` > `otomasyon-ayarlari.yerel.json` > geriye dönük uyumlu `.env` > `otomasyon-ayarlari.json` > varsayılanlar. Her **Yayınla** ve GitHub senkronizasyonu öncesinde yerel `public` değişiklikleri sır taramasından geçirilerek atomik biçimde `otomasyon-ayarlari.json` dosyasına eşitlenir (`sensitive` daima `""`).
  - **Engellenen Hassas Dosyalar:** `otomasyon-ayarlari.yerel.json`, `otomasyon-ayarlari.*.yerel.json`, `*.yerel.json`, `.env`, `.env.*`, `*.env` (`.env.example` ve `deploy/debian13/github-sync.env.example` hariç), `*.secret(s)`, `*.key`, `*.pem`, `*.p8`, `*.p12`, `*.pfx`, `*.jks`, `*.keystore`, `*.kdbx`, `*.pkcs12`, `*.ppk`, `*.token`, `*.pat`, `*.cookie(s)`, `*.gpg`, `*.pgp`, `*.ovpn`, `id_{rsa,ed25519,ecdsa,dsa}*`, `*deploy_{ed25519,rsa,ecdsa}*`, `.git-credentials`, `.netrc`, `.npmrc`, `.pypirc`, `.dockercfg`, `.htpasswd`, `.ftpconfig`, `sftp-config.json`, `cookies.*`, `session(s).json`, `auth.json`, `token(s).json`, `oauth.json`, `credentials.json`, `secret(s).{json,yaml,yml,toml,ini}`.
  - **Engellenen İçerikler (`exit 4` / `secret_blocked`, tüm uyarı/log/API yanıtlarında `***` maskeli):** Takip edilen `otomasyon-ayarlari.json` içinde herhangi bir dolu `sensitive` alanı (`RULE_TRACKED_CONFIG_SECRET`), yerel gizli dosyadaki aktif sır değerlerinin herhangi bir takip edilen dosyada, commit mesajında veya `son-hal/` statik çıktısında birebir eşleşmesi (`RULE_RUNTIME_SECRET_LEAK`), GitHub PAT/OAuth, `BEGIN ... PRIVATE KEY`, AWS/GCP/AI/Slack/Stripe/SendGrid anahtarları, JWT, Bearer/Cookie başlıkları, kimlikli URL, `.env`/KV sır atamaları, commit mesajında dahili IP/yerel sunucu yolu ve `son-hal/` Zero-JS ihlalleri.
  - **Dar Çalışma / OS Dışlamaları:** `.git/`, `.github-sync-work/`, `.github-sync-work.{lock,checkpoint.json}`, `.kpm-changelog.lock`, `__pycache__/`, `*.py[cod]`, `*$py.class`, `.pytest_cache/`, `.mypy_cache/`, `*.log`, `*.tmp`, `*.sw[po]`, `*~`, `.DS_Store`, `Thumbs.db`, `desktop.ini`.

---

## 9. Bilinen Tuzaklar (Gotchas) ve Doğrulama Giriş Noktaları

### 9.1. Ajanların Hata Yapabileceği Kritik Tuzaklar

1. **Şablon & Ayrıştırıcı Kırılmaları:** JS ters tırnaklı şablon dizgilerinde (`buildSiteCss`, `generatePageHtml`, `live-site-pages.js`, `js/tabs/*.js`) asla kaçırılmamış `` ` `` veya ham kapanış script etiketi (`<\/script>` kullanın) yazmayın; CSS yorumlarında ham `` ` `` kullanmayın.
2. **Dinamik Editör Düğmelerinde `data-*` Kuralı:** `js/tabs/*.js` içinde `onclick="fn('${id}')"` yazmayın (`&#039;` HTML kaçışı JS sözdizimini kırar); `this.closest('[data-...]')` üzerinden okuyun.
3. **Modal Z-Index Katmanı:** `#confirmModal` mutlaka `z-index: 1500` kalmalıdır; aksi halde `#savesHistoryModal` (`z-index: 1000`) arkasında kalarak tıklanamaz (`ELEMENT_OCCLUDED`).
4. **Önizleme `iframe` İzolasyonu:** `#livePreviewFrame` daima `sandbox="allow-scripts"` (`allow-same-origin` **olmadan**) çalışır. Üst pencere yalnızca `ev.source === frame.contentWindow`, `ev.origin === 'null'` ve `routeTable.byFilename` doğrulamasından geçen `kpm-preview-navigate` mesajlarını kabul eder.
5. **Yerel Testte Otomatik GitHub Sync Tuzağı:** Proje kökünde `.git` `origin` bağlı olduğundan `github_sync.py` varsayılan olarak `enabled=True` ve `auto_sync_on_export=True` döner. İzole yerel tarayıcı testinde "Son Hal Test" çağrısının uzak Git isteği başlatmaması için sunucuyu `GITHUB_SYNC_AUTO_ON_EXPORT=false` ile başlatın.
6. **`sync_security.py` Kod İçi Yanlış Pozitif Tuzağı:** `.py`/`.js` içinde `auth_token = "..."` gibi sır anahtar kelimesiyle eşleşen düz atamalar `.githooks/pre-commit` (`--scan-staged`) ve `pre-push` (`--scan-push`) kancalarında `RULE_ENV_SECRET_ASSIGN` / `RULE_SENSITIVE_KV_*` tetikleyebilir.
7. **`openRecordSummary` Kapsam Farkı:** `computeOpenRecordSummary` (`record-summary.js`) ve `resolveLatestIsoDate` yalnızca `dossiers[]` + `activities[]` verilerini okur (`news[]` dâhil değildir); haber tarihleri `seo-builder.js` içinde `newsLastmod` olarak ayrı hesaplanır.
8. **İç İçe Editör Koruması:** `app.js` içindeki `isNestedInsideEditorStudio()` editörün önizleme `iframe`'i içinde yanlışlıkla tekrar başlamasını engeller.

### 9.2. Doğrulama Giriş Noktaları (CLI & Canlı Tarayıcı)

```bash
# 1. İzole yerel editör sunucusu (canlı tarayıcı testi için — GitHub auto-sync kapalı)
GITHUB_SYNC_AUTO_ON_EXPORT=false python3 baslat.py --port 8766 --no-browser
# Editör: http://127.0.0.1:8766/Edit%C3%B6r.html  |  Statik çıktı: http://127.0.0.1:8766/son-hal/index.html

# 2. Taşınabilir kanca kurulumu, yapılandırma, güvenlik, kapsam, yayın durumu ve Zero-JS denetimi
python3 github_repo_bridge.py --install-hooks
python3 automation_config.py --validate
python3 github_sync.py --audit-security
python3 github_sync.py --status
python3 publish_pipeline.py --status
python3 publish_pipeline.py --dry-run

# 3. Değişiklik günlüğü ve Cloudflare yapılandırma denetimi
python3 changelog_manager.py verify
python3 cloudflare_purge.py --status
```

---

## 10. 5 Profilli Ajan Çalışma Düzeni ve Yedekleme Politikası

- **Doğrusal İş Akışı (`ORCHESTRATE → ARCHITECT → CODE → DEBUG → PRESENTER`):**
  1. **`ORCHESTRATE`:** `contract.md` ve ilgili kaynak kodları okuyarak kapsam, risk ve ölçülebilir kabul kriterlerini çıkarır.
  2. **`ARCHITECT`:** Düzenleme öncesi dosya/modül bazlı deterministik uygulama planını ve kapsam sınırını belirler.
  3. **`CODE`:** Yalnız onaylı plana göre modüler değişikliği uygular; uygulama değişikliği varsa semantik sürümü, `DEGISIKLIKLER.md` kaydını ve `contract.md` dosyasını senkronize eder.
  4. **`DEBUG`:** Canlı tarayıcıda editörü (10 sekme — "Hassas Bilgiler" güvenli enjeksiyon + tıklanabilir kılavuz kutucuğu ve güncellenmiş Genel Editör Kılavuzu dâhil, önizleme geçişleri, doğrulamalar, "Son Hal Test" / dışa aktarım) ve üretilen `son-hal/` sayfalarını (Zero-JS = 0 `<script>`/`on*`/`javascript:`, Ankara/Altındağ/Karapürçek yerel SEO & HTML5 Microdata, sıfır Console/Network hatası, sıfır sır sızıntısı) + CLI güvenlik/diff kontrollerini yürütür; tutarsızlıkta `CODE` aşamasına döner. Rapor yazmaz.
  5. **`PRESENTER`:** Değişiklikleri, `contract.md` senkronizasyonunu ve canlı doğrulama sonucunu 4–5 kısa teleğrafik maddeyle özetler.
