/**
 * @fileoverview Karapürçek Mahallesi Statik Site Editörü için kapsamlı kullanım,
 * güvenli otomasyon yapılandırması (`otomasyon-ayarlari.json` + `otomasyon-ayarlari.yerel.json`),
 * "Hassas Bilgiler" sayfası güvenli enjeksiyonu, kalıcı kent dosyası, yerel SEO, tek tıkla tam
 * otomatik "Yayınla" (Sunucu + GitHub) ve 512 MB RAM Debian 13 (Trixie)
 * Nginx + Cloudflared + Cloudflare Edge Cache kurulum kılavuzunu üretir (`V9.29.1`).
 *
 * Bu modül yalnızca editör arayüz katmanında çalışır; üretilen ve dışa aktarılan
 * Zero-JS statik site dosyalarına kesinlikle sızmaz. Açık kaynak (GNU GPL v3.0)
 * ilkeleri gereği başka mahalle ve yurttaş topluluklarınca kendi alan adlarına
 * doğrudan uyarlanabilir.
 */
/* [TESPİT EDİLEN SÜRÜM: V9.29.0] -> [DÜZELTİLEN SÜRÜM: V9.29.1]
 * [HATA NEDENİ] Gerçek canlı yayına geçişte kullanıcıların karşılaştığı 8 pratik kurulum sürtünmesi kılavuz metinlerinde ya eksik ya da güncel panel/ortam davranışıyla uyumsuzdu: (1) Cloudflare API Token yeni "Start from scratch -> Start with a Zone policy" ekranı, (2) `sshUser` (`yayinci` -> `root`/özel kullanıcı) değişikliğinin "Çıktı & Yayın -> Kamusal Otomasyon Ayarlarını Düzenle" içinden yapıldığı ve hata detayının okunması, (3) eksik hedef dizinde `rsync kod 11`, (4) sunucuda depo dosyaları olmadan `cp deploy/debian13/...` hatası ile Debian 13 `nginx.conf` `"directive is duplicate"` çakışması ve eksik `404.html`/`.pdf` Nginx konumları, (5) `cloudflared` `<TUNEL_UUID>` yer tutucu tuzağı ve mevcut DNS çakışmasında `code: 1003` (`--overwrite-dns`), (6) yeni Cloudflare panelinde `Security -> Settings` / `WAF -> Settings` altındaki `Email Address Obfuscation` ayarının Zero-JS `iletisim.html` e-postasını kırması, (7) `Always Use HTTPS` yolu ile yerel Nginx'e `return 301` yazmama uyarısı, (8) GitHub PAT `without 'workflow' scope` hatası ve GitHub Linguist dil yüzdesi gecikmesi.
 * [ÇÖZÜM VE ÖNLEM] İlgili 17 bölümün tamamı bu 8 gerçek kurulum sürtünmesini tek seferde çözecek şekilde kendi kendine yeterli komutlar, güncel panel yolları ve sorun giderme maddeleriyle güncellendi (`V9.29.1`). */
/* [TESPİT EDİLEN SÜRÜM: V9.14.0] -> [DÜZELTİLEN SÜRÜM: V9.14.1]
 * (a) Hata ve Gerçek Hayat Etkisi: V9.9.0 döneminden kalan kılavuz metinleri; V9.12.0–V9.14.0 arasında eklenen Yayın Kipi (`release`/`content_only`), Senkronizasyon Kapsamı (`syncScope: 'all'`/`publish`), Kamusal Otomasyon Ayarları formu, yayın sonrası otomatik `kayıtlar/` yedeği, `Son Hal Test` varsayılan yan-etkisizliği (`autoPurgeOnExport: false`), güncel Nginx CSP şablonu ve Debian 13 `static-site` Tek Yazıcı Kuralı ile senkronize değildi.
 * (b) Uygulanan Çözüm: Editör Kılavuzu’nun 17 bölümü `contract.md` ve kaynak koddaki gerçek arayüz öğeleri/davranışlarıyla birebir doğrulandı ve yalın Türkçe ile güncellendi (`V9.14.1`). */
/* [TESPİT EDİLEN SÜRÜM: V6.1.0] -> [DÜZELTİLEN SÜRÜM: V6.2.0]
 * (a) Hata ve Gerçek Hayat Etkisi: Kılavuz Debian 12 (bookworm) ve sürüme bağlı eski cloudflared depo satırını anlatıyordu; Cloudflare HTML sayfalarını varsayılan olarak önbelleklemediği için ev internetinden yayın yapan yurttaşın upload kapasitesi her ziyarette tüketiliyordu.
 * (b) Uygulanan Çözüm: Kılavuz Debian 13 (trixie) standartlarına (deb822 `.sources`, sürümden bağımsız `any` depo dalı, apt-key'siz `Signed-By`) taşındı; 7. bölüm olarak "Upload Tüketimini Sıfıra Yakın Tutma (Edge Cache Yapılandırması)" eklendi, Nginx/yeniden yayın/sorun giderme metinleri önbellek temizleme adımıyla çelişkisiz hale getirildi. */
/* [TESPİT EDİLEN SÜRÜM: V6.2.0] -> [DÜZELTİLEN SÜRÜM: V6.3.0]
 * (a) Hata ve Gerçek Hayat Etkisi: Kılavuz her güncellemede Cloudflare panelinden elle "Purge Everything" yapılmasını istiyordu.
 * (b) Uygulanan Çözüm: Otomatik Cloudflare `Purge Everything` (`.env` kurulumu, en az ayrıcalıklı API Token, `Son Hal Test` + `./yayinla.sh` otomatik tetikleme ve olası hata/yedek manuel kontrol adımları) kılavuza işlendi (`V6.3.0`). */
/* [TESPİT EDİLEN SÜRÜM: V6.5.0] -> [DÜZELTİLEN SÜRÜM: V6.6.0]
 * (a) Hata ve Gerçek Hayat Etkisi: Kılavuzda Debian 13 sunucudan herkese açık GitHub deposuna sıfır-sızıntı ve otomatik commit yorumlu senkronizasyon kurulumu yer almıyordu.
 * (b) Uygulanan Çözüm: Bölüm 9 (`github-sync`) ile Debian 13 systemd path/service, Deploy Key (`0600`), allowlist izolasyonu ve sızıntı engelleme kapısı adımları eklendi (`V6.6.0`). */
/* [TESPİT EDİLEN SÜRÜM: V6.6.1] -> [DÜZELTİLEN SÜRÜM: V7.0.0]
 * (a) Hata ve Gerçek Hayat Etkisi: Kılavuz tek alan adlı `karapurcek-github-sync` servisini ve sınırsız Nginx/Cloudflared bellek ayarlarını anlatıyordu.
 * (b) Uygulanan Çözüm: 512 MB RAM Debian 13 (Rock Pi S D4) şablonları (`nginx-512mb.conf`, `nginx-site.conf.template`, `cloudflared-512mb.conf`, şablonlu `site-github-sync@.service/.path`) ve tek açık tema mimarisi kılavuza işlendi (`V7.0.0`). */
/* [TESPİT EDİLEN SÜRÜM: V7.0.0] -> [DÜZELTİLEN SÜRÜM: V7.1.0]
 * (a) Hata ve Gerçek Hayat Etkisi: Kılavuz doğrudan sunucu/Nginx/Cloudflared kurulumuyla başlıyor, teknik uzman olmayan bir mahalle gönüllüsünün kolayca uygulayabileceği hızlı başlangıç adımlarını, yayın öncesi kontrol + JSON yedekleme listesini ve temel sorun giderme rehberini içermiyor; ayrıca eski `hakkimda.html` ("Hakkımda") adına atıf yapıyordu.
 * (b) Uygulanan Çözüm: Başa vatandaş odaklı hızlı başlangıç ve temel sorun giderme bölümleri (`hizli-baslangic`, `sorun-giderme-temel`) eklendi, dosya ağacı ve metinler `hakkinda.html` ("Hakkında") ve güncel çıktı yapısıyla eksiksiz eşitlendi (`V7.1.0`). */
/* [TESPİT EDİLEN SÜRÜM: V9.5.0] -> [DÜZELTİLEN SÜRÜM: V9.6.0]
 * (a) Hata ve Gerçek Hayat Etkisi: Editör kılavuzu yalnızca sunucu barındırma adımlarına odaklanıyor; yeni tek tık tam otomatik "Yayınla" (Sunucu + sürüm numaralı GitHub) hattını, Karapürçek Mahallesi kalıcı kent dosyası/kanıt/kronoloji yazımını, çevrimdışı CSV/PII gözlem arşivini, 300 karakter sınırlı haber & görsel alt metni kurallarını ve yerel SEO/Zero-JS ilkelerini kapsamlı biçimde açıklamıyordu.
 * (b) Uygulanan Çözüm: 16 bölümlük vatandaş ve gönüllü odaklı "Editör ve Yayınlama Kılavuzu" kuruldu; tek tık Yayınla, kalıcı dosyalar, etkinlikler/haberler/iletişim, yerel SEO ve erişilebilirlik bölümleri eklendi, tüm eski/kaldırılmış atıflar temizlendi (`V9.6.0`). */
/* [V9.6.0 -> V9.7.0] Katmanlı ve fail-closed otomasyon yapılandırma mimarisi (`otomasyon-ayarlari.json`
 * + `.gitignore`/`0600` korumalı `otomasyon-ayarlari.yerel.json`), sızıntı engelleme katmanları,
 * deneme (`dryRun`) doğrulaması ve başka makine/mahalle kurulum adımları kılavuza eklendi (`V9.7.0`). */
/* [V9.7.0 -> V9.8.0] Yeni "Hassas Bilgiler" editör sayfası, güvenli yerel enjeksiyon akışı
 * ("Bilgileri enjekte et" -> `otomasyon-ayarlari.yerel.json` `0600`), sayfaya özel temin kılavuzu
 * erişimi ve sıfır-sızıntı/açık kaynak kuralları Bölüm 3 (`hassas-bilgiler`) olarak eklendi (`V9.8.0`). */
/* [V9.8.0 -> V9.9.0] Üçüncü taraf çoklu barındırma seçenekleri (Seçenek A–D) tamamen kaldırılarak
 * barındırma rehberi yalnızca kendi sunucusunda barındırma akışına ("Kendi Sunucusunda Barındıranlar
 * İçin Mimari Akış (Debian 13 • 512 MB RAM)") odaklandı (17 bölüm); Bölüm 3 metinleri tıklanabilir
 * "Hassas Bilgiler Kılavuzu" kutucuğu (modal) ile eşitlendi (`V9.9.0`). */
window.KarapurcekStudio.registerModule('guides/publish-guide-content', function (KS) {
  'use strict';

  KS.guides = KS.guides || {};

  /**
   * Mevcut editör durumundan kılavuz için alan adı, web kökü, arşiv adı,
   * aktif sürüm ve örnek kalıcı dosya bağlamını çıkarır.
   * @param {Object} [state] - Editör durum nesnesi
   * @returns {Object} Kılavuz bağlam nesnesi
   */
  function buildPublishGuideContext(state) {
    const st = state || KS.state || {};
    let routeTable = null;
    let domain = 'karapurcekmahallesi.org.tr';
    try {
      if (KS.generator && typeof KS.generator.buildSiteRouteTable === 'function') {
        routeTable = KS.generator.buildSiteRouteTable(st);
        if (routeTable && routeTable.cleanDomain) {
          domain = routeTable.cleanDomain;
        }
      }
    } catch (e) {
      domain = 'karapurcekmahallesi.org.tr';
    }

    const www = domain.indexOf('www.') === 0 ? domain : ('www.' + domain);
    const webRoot = '/var/www/' + domain + '/html';
    const rawPrefix = domain.indexOf('www.') === 0 ? domain.slice(4) : domain;
    const logPrefix = (rawPrefix.split('.')[0] || 'karapurcekmahallesi').replace(/[^a-zA-Z0-9_-]/g, '') || 'karapurcekmahallesi';

    let zipBase = 'karapurcekmahallesi';
    try {
      if (KS.generator && typeof KS.generator.normalizeTurkishSlug === 'function') {
        zipBase = KS.generator.normalizeTurkishSlug(domain, 'karapurcekmahallesi');
      }
    } catch (e) {
      zipBase = 'karapurcekmahallesi';
    }
    const zipName = zipBase + '-site.zip';
    const tunnelName = logPrefix + '-tunel';
    const tmpDir = '/tmp/' + logPrefix + '-yayin';

    let exampleDossierFile = 'karapurcek-metro-projesi.html';
    if (routeTable && Array.isArray(routeTable.dossierPages) && routeTable.dossierPages.length > 0) {
      const firstFile = routeTable.dossierPages[0] && routeTable.dossierPages[0].filename;
      if (firstFile) exampleDossierFile = firstFile;
    }

    const editorVersion = (KS.config && KS.config.EDITOR_VERSION) || 'V9.29.1';
    const repoUrl = (st.about && st.about.sourceCode && st.about.sourceCode.repoUrl)
      ? String(st.about.sourceCode.repoUrl).trim()
      : 'https://github.com/anonym-human/karapurcekmahallesi.org.tr';

    return {
      domain,
      www,
      webRoot,
      logPrefix,
      zipName,
      tunnelName,
      tmpDir,
      exampleDossierFile,
      editorVersion,
      repoUrl
    };
  }

  /**
   * Verilen bağlama göre 17 bölümlük güncel Editör ve Yayınlama Kılavuzu içeriğini üretir.
   * @param {Object} ctx - buildPublishGuideContext çıktısı
   * @returns {Array<Object>} Kılavuz bölümleri dizisi
   */
  function buildPublishGuideSections(ctx) {
    const domain = ctx.domain;
    const www = ctx.www;
    const webRoot = ctx.webRoot;
    const logPrefix = ctx.logPrefix;
    const zipName = ctx.zipName;
    const tunnelName = ctx.tunnelName;
    const tmpDir = ctx.tmpDir;
    const exampleDossierFile = ctx.exampleDossierFile;
    const editorVersion = ctx.editorVersion;
    const repoUrl = ctx.repoUrl;

    return [
      {
        id: 'hizli-baslangic',
        title: '1. Hızlı Başlangıç ve Zero-JS (Saf HTML5 + CSS3) Mimarisi',
        blocks: [
          {
            type: 'p',
            text: 'Bu editör (**' + editorVersion + '**), **Ankara ili, Altındağ ilçesi, Karapürçek Mahallesi** odağında kent sorunlarını kalıcı takip dosyaları halinde belgeleyen ve yerel yurttaş aktivitelerini yayınlayan açık kaynaklı (**GNU GPL v3.0**) statik site üreticisidir.'
          },
          {
            type: 'step',
            title: 'Üretilen site neden %100 Zero-JS (JavaScript’siz)?'
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**Hız ve düşük internet dostu erişim:** Üretilen sayfalarda harici betik, izleyici (tracker), çerez gözetimi veya dış font/CDN yüklemesi bulunmaz; en yavaş mobil bağlantılarda ve eski cihazlarda dahi anında açılır.',
              '**Güvenlik ve şeffaflık:** Statik sitede hiçbir {{.js}} dosyası, {{<script>}} etiketi veya {{onclick}} benzeri satır içi betik üretilmez; tüm menüler, mobil çekmece, arşiv kategori/durum süzgeçleri ve açılır ilkeler kutuları saf **HTML5 + CSS3** ({{<details>}}, {{:checked}}, {{:has()}}, {{:target}}) ile çalışır.',
              '**Keskin Editör–Site ayrımı:** Karanlık temalı bu stüdyo arayüzü, kılavuz ve yayın otomasyonu yalnızca sizin bilgisayarınızda (editörde) çalışır; dışa aktarılan **Açık Matbaa** temalı statik siteye kesinlikle sızmaz.',
              '**Açık kaynak ve çatallanabilirlik:** Tüm kaynak kod insan tarafından okunabilir, denetlenebilir ve başka mahalle ya da yurttaş topluluklarınca **Platform** sekmesinden alan adı ile coğrafya bilgileri değiştirilerek özgürce uyarlanabilir.'
            ]
          },
          {
            type: 'step',
            title: '5 adımda günlük kullanım akışı'
          },
          {
            type: 'list',
            ordered: true,
            items: [
              '**Yerel sunucuyla açın:** Proje klasöründe {{python3 baslat.py}} komutunu çalıştırın (ek paket gerektirmez). Editör tarayıcınızda otomatik açılır; {{kayıtlar/}} klasörü bağlantısı ve tek tık **Yayınla** hattı hazır olur.',
              '**İçeriği düzenleyin ve önizleyin:** Sol paneldeki 10 sekmeden (**Platform**, **Dosyalar**, **Etkinlikler**, **Haberler**, **Hakkında**, **İletişim**, **Görünüm**, **Kayıt & Yedek**, **Çıktı & Yayın**, **Hassas Bilgiler**) düzenleme yapın. Sağ üst çubuktan **Masaüstü / Tablet / Mobil** ekran boyutunu, altındaki önizleme çubuğundan ise 6 çekirdek sayfayı ({{index.html}}…{{iletisim.html}}) ve **Açık Kayıt Özeti** sayılarını anlık kontrol edin.',
              '**Verinizi kaydedin:** Üst çubuktaki **Editörü Kaydet** ({{Ctrl+S}} / {{Cmd+S}}) ile {{kayıtlar/}} klasörüne hafif JSON anlık kaydı alın; gerekirse **kayıtlar/ Bağla** ve **Geçmiş Kayıtlar** ile önceki taslaklara dönün. Taşınabilir uzun vadeli yedek için **Kayıt & Yedek → JSON Yedek İndir** düğmesini kullanın.',
              '**Tek tıkla yayınlayın:** Sol paneldeki **Hassas Bilgiler** sekmesinden erişim bilgilerinizi bir kez **Bilgileri enjekte et** ile yerel {{otomasyon-ayarlari.yerel.json}} dosyasına güvenle aktarın ve üst çubuktaki **Yayınla** düğmesine basın. Sistem sızıntı kapısını çalıştırır, Zero-JS siteyi derler, sunucuya yükler, Cloudflare önbelleğini temizler, seçilen kapsamla (varsayılan {{syncScope: \'all\'}}) GitHub’a gönderir ve ardından {{kayıtlar/}} yedeğini otomatik alır (ayrıntılar Bölüm 2, 3 ve 4’te).',
              '**Yerel test veya .zip paketi:** Canlı sunucuya/Cloudflare’e/GitHub’a dokunmadan yalnızca bilgisayarınızda {{son-hal/index.html}} çıktısını üretmek için **Son Hal Test**, tam statik arşivi indirmek için **Siteyi İndir (.zip)** düğmesini kullanabilirsiniz.'
            ]
          },
          {
            type: 'step',
            title: 'Üretilen statik site klasör yapısı (Zero-JS)'
          },
          {
            type: 'code',
            label: 'son-hal/ ve ' + zipName + ' kök yapısı',
            lang: 'text',
            content: [
              'index.html                    -> Dosya Masası (ana sayfa ve canlı Açık Kayıt Özeti)',
              'kamusal-dosyalar.html         -> Filtrelenebilir kalıcı kent dosyaları arşivi',
              'yurttas-etkinlikleri.html     -> Yerel yurttaş aktiviteleri ve açık katılım ilkeleri',
              '<aktivite-slug>.html          -> Örn. otobus-saha-gozlemleri.html, ortak-dilekce-basvurusu.html',
              'hazir-dilekce-*.html          -> Ortak dilekçeye bağlı Zero-JS hazır dilekçe alt sayfaları',
              'haberler.html                 -> Karapürçek Mahallesi haberleri (tek sütun dikey akış)',
              '<haber-slug>.html             -> Her haber için bağımsız detay ve medya sayfası',
              'hakkinda.html                 -> Hakkında, İlkeler, Sitenin Kaynak Kodu (GitHub) ve ekosistem',
              'iletisim.html                 -> Doğrudan e-posta ve isteğe bağlı telefon/mesajlaşma kanalları',
              '404.html                      -> Özel Zero-JS Sayfa Bulunamadı sayfası (noindex, follow)',
              '<dosya-slug>.html             -> Örn. ' + exampleDossierFile + ' (kalıcı kent dosyası)',
              'assets/site.css               -> Tek açık tema (WCAG AA/AAA, Dark Reader uyumlu) CSS3',
              'assets/logo.webp & logo.png   -> Karapürçek Mahallesi şeffaf marka logosu',
              'assets/favicon.ico & *.png    -> Çoklu boyutlu favicon ve apple-touch-icon.png',
              'assets/og-card.svg            -> Yerel Open Graph ve Hakkında kimlik görseli (1200x630)',
              'sitemap.xml & robots.txt      -> Arama motoru site haritası ve tarama izni'
            ].join('\n')
          }
        ]
      },
      {
        id: 'otomasyon-yapilandirma',
        title: '2. Güvenli Otomasyon Yapılandırması (Sızıntısız GitHub Senkronizasyonu)',
        blocks: [
          {
            type: 'p',
            text: 'Karapürçek Mahallesi yayın otomasyonu; **şeffaflık** ve **sıfır sır sızıntısı** ilkelerini aynı anda sağlamak için iki katmanlı, insan tarafından okunabilir JSON yapılandırma sistemi kullanır:'
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**{{otomasyon-ayarlari.json}} (GitHub ile senkronize edilen ana dosya):** Alan adı, mahalle başlığı, yayın URL’si, çıktı dizini ({{son-hal}}), GitHub depo/dal/yazar bilgileri, değişiklik günlüğü rotasyon eşiği ve yayın seçenekleri gibi **hassas olmayan ({{public}})** tüm ayarları taşır. Bu dosyadaki {{sensitive}} bölümü yalnızca alan şemasını gösterir ve **daima boş ({{""}})** kalır.',
              '**{{otomasyon-ayarlari.yerel.json}} (Gizli bilgilerinizi yazacağınız tek yerel dosya):** Proje kökünde yer alır; {{.gitignore}}, {{chmod 600}} dosya izni ve {{sync_security.py}} tarafından mutlak olarak korunur. **Hiçbir koşulda GitHub’a, Git geçmişine, {{son-hal/}} statik sitesine veya tarayıcı konsoluna aktarılmaz.**'
            ]
          },
          {
            type: 'step',
            title: 'Tüm yapılandırma alanlarının sade Türkçe açıklaması'
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**Hassas Olmayan Alanlar ({{public}} — GitHub’da paylaşılır):** {{site.domain}} (alan adı, örn. {{' + domain + '}}), {{site.title}}, {{site.publicUrl}}, {{site.outputDir}} ({{son-hal}}), {{site.editorMaxRequestMb}} (yerel medya/istek sınırı, varsayılan 32 MB, 1–100 MB), {{serverDeploy.method}} ({{auto}} / {{ssh_rsync}} / {{http_agent}} / {{local_copy}} / {{none}}), {{serverDeploy.sshUser}}, {{serverDeploy.sshPort}}, {{serverDeploy.webRoot}}, {{cloudflare.purgeOnPublish}}, {{cloudflare.autoPurgeOnExport}} (varsayılan {{false}}), {{githubSync.enabled}}, {{githubSync.mode}} ({{project}} / {{static-site}}), {{githubSync.autoSyncOnExport}} (varsayılan {{false}}), {{githubSync.remoteUrl}}, {{githubSync.publicRepoUrl}}, {{githubSync.branch}}, {{githubSync.autoTagReleases}}, {{githubSync.gitAuthorName}}, {{githubSync.gitAuthorEmail}}, {{githubSync.changelogFile}} ({{DEGISIKLIKLER.md}}), {{githubSync.changelogMaxBytes}} (100 KB rotasyon), {{publishOptions.syncPublicConfigOnPublish}}, {{publishOptions.requireSecretGuard}}, {{publishOptions.autoBumpPatchIfNoChangelog}} ve {{publishOptions.syncRepoProtectionOnPublish}} (varsayılan {{false}}).',
              '**Hassas Alanlar ({{sensitive}} — Yalnızca {{otomasyon-ayarlari.yerel.json}} içinde doldurulur):** {{serverDeploy.sshHost}} (sunucu IP veya SSH adresi), {{serverDeploy.sshKeyPath}} (proje dışı 0600 SSH özel anahtarı), {{serverDeploy.sshKnownHosts}}, {{serverDeploy.agentUrl}} (isteğe bağlı özel HTTPS deploy uç noktası), {{serverDeploy.deployToken}} (deploy belirteci), {{serverDeploy.localWebRoot}} (yerel sunucu dizini), {{cloudflare.zoneId}} (Cloudflare Zone ID), {{cloudflare.apiToken}} (yalnızca *Zone → Cache Purge → Purge* izinli token), {{githubSync.token}} (tek depo yetkili Fine-Grained GitHub PAT), {{githubSync.sshKeyPath}} ve {{githubSync.sshKnownHosts}}.'
            ]
          },
          {
            type: 'step',
            title: 'Hassas ve kamusal ayarları kaydetme ve "Yayınla" ile tek tıkla çalıştırma'
          },
          {
            type: 'list',
            ordered: true,
            items: [
              '**Yerel dosyayı açın:** {{python3 baslat.py}} çalıştırdığınızda proje kökünde {{otomasyon-ayarlari.yerel.json}} yoksa {{0600}} izinle otomatik oluşturulur (elle oluşturmak için: {{python3 automation_config.py --init}} veya **Çıktı & Yayın → Yerel Dosyayı Oluştur**).',
              '**Hassas bilgileri güvenle enjekte edin:** Elle JSON düzenlemekle uğraşmadan sol paneldeki **Hassas Bilgiler** sekmesini açıp yalnızca kullandığınız kanalları doldurun ve **Bilgileri enjekte et** düğmesine basın (ayrıntılar Bölüm 3’te).',
              '**Kamusal ayarları doğrudan arayüzden düzenleyin:** **Çıktı & Yayın → Kamusal Otomasyon Ayarlarını Düzenle ({{otomasyon-ayarlari.json}})** açılır kutusundan dağıtım yöntemini, **SSH Kullanıcısı**nı (varsayılan {{yayinci}} — sunucuya {{root}} veya başka kullanıcıyla bağlanıyorsanız mutlaka buradan değiştirip kaydedin), **SSH Portu**nu, {{webRoot}} dizinini, istek sınırını, GitHub uzak depo URL/dalını, otomatik etiket/yama artışını ve **Son Hal Test** yan etki tercihlerini (**Kamusal Ayarları Kaydet**) güncelleyebilirsiniz. Bu form gizli alan veya LAN IP’si kabul etmez. Gerekirse **Kamusal Ayarları Eşitle** ve isteğe bağlı **Depo Korumasını Denetle** düğmelerini kullanabilirsiniz.',
              '**Önce güvenli deneme yapın (önerilir):** Editörde **Çıktı & Yayın → Ayarları Doğrula (Deneme / Dry-Run)** düğmesine basın (veya terminalde {{python3 publish_pipeline.py --dry-run}} çalıştırın). Canlı sunucuya ve GitHub’a dokunmadan güvenlik kapısı, Zero-JS uyumu ve eksik alanlar denetlenir.',
              '**Tek tıkla yayınlayın:** Üst çubuktaki **Yayınla** düğmesine basın. Otomasyon gizli bilgileri {{otomasyon-ayarlari.yerel.json}} içinden güvenle okur, {{public}} değişikliklerinizi arındırarak {{otomasyon-ayarlari.json}} dosyasına eşitler ve tüm yayın adımlarını tamamlar.'
            ]
          },
          {
            type: 'code',
            label: 'otomasyon-ayarlari.yerel.json örnek düzenleme ve doğrulama komutları',
            lang: 'bash',
            content: [
              '# 1) Yerel dosya yoksa 0600 izinle oluştur (baslat.py de otomatik oluşturur):',
              'python3 automation_config.py --init',
              '# 2) Yapılandırmayı ve sızıntı güvenlik kapısını sır göstermeden doğrula:',
              'python3 automation_config.py --validate',
              '# 3) Uzak sunucu ve GitHub\'ı değiştirmeden uçtan uca deneme (dry-run):',
              'python3 publish_pipeline.py --dry-run'
            ].join('\n')
          },
          {
            type: 'step',
            title: 'Hassas bilgiler GitHub’a neden ve nasıl sızmaz? (Çok katmanlı koruma)'
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**Katman 1 — {{.gitignore}} ve {{0600}} dosya koruması:** {{otomasyon-ayarlari.yerel.json}} ve {{*.yerel.json}} dosyaları Git tarafından tamamen yok sayılır ve yalnız kullanıcı okuma/yazma izniyle ({{chmod 600}}) saklanır.',
              '**Katman 2 — Otomatik arındırılmış kamusal eşitleme:** Her **Yayınla** işleminde yalnızca beyaz listeli {{public}} alanları {{otomasyon-ayarlari.json}} dosyasına aktarılır; {{sensitive}} bölümü GitHub’da takip edilen dosyada şema gereği daima boş ({{""}}) yazılır.',
              '**Katman 3 — Fail-closed sızıntı tarama kapısı ve sır parmak izi:** {{automation_config.py}}, {{sync_security.py}}, {{pre-commit}} ve {{pre-push}} kancaları; takip edilen {{otomasyon-ayarlari.json}} içinde dolu bir {{sensitive}} alanı, {{public}} içine yanlışlıkla yapıştırılmış bir belirteç veya aktif yerel sırların herhangi bir proje/statik site ({{son-hal/}}) dosyasına sızması durumunda işlemi **derhal durdurur** ve gizli değeri ekrana basmadan ({{***}}) uyarır.',
              '**Katman 4 — Tarayıcı ve statik site izolasyonu:** {{baslat.py}} hiçbir yapılandırma dosyasını statik HTTP üzerinden sunmaz ({{404}} döner); API yanıtları gizli değerleri asla tarayıcıya göndermez ve derinlemesine savunma maskelemesinden ({{***}}) geçirir. Üretilen {{son-hal/}} sitesi %100 Zero-JS ve sıfır sır içerir.'
            ]
          },
          {
            type: 'note',
            tone: 'warn',
            text: '**Gönüllü editörler için temel güvenlik kuralları:** (1) Gizli belirteçleri asla {{otomasyon-ayarlari.json}} dosyasına yapıştırmayın; yalnızca {{otomasyon-ayarlari.yerel.json}} kullanın. (2) {{otomasyon-ayarlari.yerel.json}} dosyasını e-posta, mesajlaşma uygulaması veya ekran görüntüsüyle paylaşmayın. (3) GitHub için yalnız tek depoya sınırlı *Fine-Grained PAT* (veya 0600 SSH Deploy Key), Cloudflare için yalnız *Cache Purge* yetkili en az ayrıcalıklı token kullanın. (4) Eski {{.env}} dosyası da geriye dönük uyumluluk için desteklenir.'
          },
          {
            type: 'step',
            title: 'Güvenlik engeli / eksik alan giderme ve başka makinede veya mahallede kurulum'
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**{{RULE_TRACKED_CONFIG_SECRET}} veya {{RULE_RUNTIME_SECRET_LEAK}} engeli:** Yanlışlıkla GitHub’da takip edilen {{otomasyon-ayarlari.json}} veya başka bir proje dosyasına gizli değer yazılmıştır. İlgili değeri {{otomasyon-ayarlari.yerel.json}} içindeki {{sensitive}} bölümüne taşıyın, {{otomasyon-ayarlari.json}} içindeki alanı {{""}} yapın ve **Durumu Yenile** düğmesine basın.',
              '**Eksik alan yönlendirmesi:** **Çıktı & Yayın** sekmesindeki *Otomasyon Yapılandırması* kartı, hangi dosyada hangi alanın eksik olduğunu açıkça listeler (örn. {{otomasyon-ayarlari.yerel.json → sensitive.githubSync.token}}). Kullanmadığınız kanalları boş bırakabilirsiniz; sistem onları güvenle atlar.',
              '**Başka bilgisayarda veya başka bir mahalle için çatallama (Fork):** Depoyu **GNU GPL v3.0** altında çatallayıp klonlayın; {{python3 baslat.py}} (veya {{python3 automation_config.py --init}}) çalıştırın. {{otomasyon-ayarlari.yerel.json}} dosyası otomatik oluşur. Kendi mahallenizin alan adı, depo adresi ve başlığını {{public}} bölümüne (ve editörün **Platform** sekmesine), kendi erişim belirteçlerinizi ise {{sensitive}} bölümüne yazıp kaydedin; tek tık **Yayınla** anında hazır olur.'
            ]
          }
        ]
      },
      {
        id: 'hassas-bilgiler',
        title: '3. Hassas Bilgiler Sayfası, Güvenli Enjeksiyon ve Temin Kılavuzu',
        blocks: [
          {
            type: 'p',
            text: 'Gönüllü yurttaş editörlerin JSON dosyasında tırnak veya kaçış hatası yapmadan tüm gizli erişim bilgilerini yönetebilmesi için sol panelde bağımsız **Hassas Bilgiler** sayfası yer alır. Bu sayfa; **GitHub** (PAT / SSH Deploy Key / known_hosts), **Cloudflare** (Zone ID / Cache Purge API Token) ve **Canlı Sunucu Dağıtımı** (SSH adresi/anahtarı/known_hosts, özel HTTPS deploy uç noktası/belirteci, yerel web kökü) için toplam **11 hassas bilgi alanını** tek ekranda toplar.'
          },
          {
            type: 'step',
            title: '"Bilgileri enjekte et" iş akışı nasıl çalışır?'
          },
          {
            type: 'list',
            ordered: true,
            items: [
              '**Sayfayı açın:** Sol paneldeki **Hassas Bilgiler** sekmesine (veya **Çıktı & Yayın → Hassas Bilgiler Sayfası** düğmesine) tıklayın. Tüm giriş kutuları varsayılan olarak maskeli ({{type="password"}}), {{autocomplete="off"}} ve {{spellcheck="false"}} korumasıyla açılır; gerekirse yanındaki **Göster / Gizle** düğmesiyle geçici olarak doğrulayabilirsiniz.',
              '**Yalnızca güncellemek istediğiniz alanları doldurun:** Güvenlik gereği kayıtlı değerler sunucudan tarayıcıya geri gönderilmez; her alanın yanında yalnızca **Kayıtlı • Yerel (0600)**, **Kayıtlı • Ortam (env)**, **Kayıtlı • .env** veya **Boş** rozeti (üstte ise **Güvenlik Kapısı: Temiz** / **GÜVENLİK ENGELİ** göstergesi) görünür. Boş bıraktığınız kutular mevcut kayıtları kesinlikle silmez. Daha önce yerel dosyaya kaydedilmiş bir alanı kaldırmak isterseniz altındaki **Kayıtlı değeri temizle (boşalt)** kutucuğunu işaretleyebilirsiniz.',
              '**Doğrulama ve atomik enjeksiyon:** **Bilgileri enjekte et** düğmesine bastığınızda alanlar hem istemcide hem yerel sunucuda ({{POST /api/automation-config/inject}}) biçim ve güvenlik açısından doğrulanır; ardından standart JSON kaçışıyla yalnızca {{otomasyon-ayarlari.yerel.json}} dosyasına ({{chmod 600}}) atomik olarak yazılır. Dosyadaki {{public}} ayarları, açıklamalar ve dokunulmamış diğer hassas alanlar eksiksiz korunur.',
              '**Otomatik bellek ve form temizliği:** Enjeksiyon başarıyla tamamlandığında veya başka bir sekmeye geçip sayfayı kapattığınızda formdaki tüm geçici giriş değerleri anında silinir ve kutular tekrar maskeli hale getirilir.'
            ]
          },
          {
            type: 'step',
            title: 'Sayfaya özel adım adım temin kılavuzuna erişim (Kutucuk / Modal)'
          },
          {
            type: 'p',
            text: 'Hangi anahtarın nereden ve hangi izinle alınacağını ezberlemeniz gerekmez: **Hassas Bilgiler** sayfasının üstündeki **Hassas Bilgiler Kılavuzu** düğmesi veya her giriş alanının sağ üstündeki **Nasıl temin edilir?** düğmesi, doğrudan ilgili alanın adım adım rehberini ekran kutucuğu (modal) içinde açar. Kılavuz kutucuğu kapatıldığında formda yazdığınız geçici değerler korunur; her bir alanın Karapürçek Mahallesi yayın/önbellek/arşiv sürecindeki rolü, ilgili panel ekranındaki en az ayrıcalıklı izin adımları, beklenen biçim ve güvenlik uyarıları yalın Türkçe ile sunulur.'
          },
          {
            type: 'step',
            title: 'Sızdırmazlık (Zero-Leak) ve açık kaynak paylaşım kuralları'
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**Üretilen statik siteye sıfır sızıntı:** **Hassas Bilgiler** modülü ve enjekte edilen hiçbir değer, derlenen {{son-hal/}} veya {{.zip}} statik site çıktısına (HTML, CSS, Microdata, meta etiketleri, yorumlar) kesinlikle dahil edilmez; çıktı %100 Zero-JS kalır.',
              '**Sürüm kontrolü ve açık kaynak çatallama sınırı:** Hedef {{otomasyon-ayarlari.yerel.json}} dosyası {{.gitignore}} ve {{0600}} izniyle Git takibi dışındadır; takip edilen {{otomasyon-ayarlari.json}} şablonunda {{sensitive}} bölümü daima boş ({{""}}) kalır. Başka mahalle veya topluluklar depoyu GNU GPL v3.0 altında güvenle çatallayıp kendi anahtarlarını **Hassas Bilgiler** sayfasından enjekte edebilir.',
              '**İstemci, konsol ve ağ koruması:** Girilen değerler asla {{localStorage}}, {{sessionStorage}}, {{IndexedDB}}, çerezler, URL sorgu parametreleri, tarayıcı konsolu veya sunucu loglarına yazılmaz; API yanıtı yalnızca ham değer içermeyen durum özetini döndürür ve derinlemesine savunma için {{***}} maskelemesinden geçirilir.'
            ]
          },
          {
            type: 'note',
            tone: 'warn',
            text: '**Yerel sunucu gereksinimi:** Doğrudan yerel dosyaya güvenli enjeksiyon için editörün {{python3 baslat.py}} ile açılması gerekir ({{127.0.0.1}} aynı-köken sınırı). Çevrimdışı {{file://}} modunda **Hassas Bilgiler Kılavuzu** kutucuğunu okuyabilir, yerel dosyayı dilerseniz manuel düzenleyebilirsiniz.'
          }
        ]
      },
      {
        id: 'tek-tik-yayinla',
        title: '4. Tek Tıkla Tam Otomatik "Yayınla" (Sunucu + GitHub)',
        blocks: [
          {
            type: 'p',
            text: 'Bölüm 2–3’teki **Hassas Bilgiler** enjeksiyonunu tamamlayıp üst çubuktaki **Yayınla** düğmesine (veya **Çıktı & Yayın → Tek Tıkla Yayınla**) bastığınızda manuel terminal komutu, el ile sürüm numarası girme veya commit mesajı yazma zahmeti olmadan **0–4 arası 5 aşama** canlı akışla (**SSE**) arka arkaya çalışır:'
          },
          {
            type: 'step',
            title: 'Yayın Kipi ve Senkronizasyon Kapsamı Seçenekleri (Çıktı & Yayın)'
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**Yayın Kipi:** Varsayılan **Tam Sürüm & GitHub Release Yayını** ({{release}}) yeni günlük kaydı yoksa patch sürümünü artırır ({{autoBumpPatchIfNoChangelog: true}} ise) ve açıklamalı {{vX.Y.Z}} Git etiketi oluşturur. Küçük haber, yazım veya veri düzeltmelerinde **Yalnızca İçerik Yayını — Sürüm/Etiket Artırma** ({{content_only}}) kipini seçerek sürüm numarasını ve etiketleri sabit tutabilirsiniz.',
              '**Senkronizasyon Kapsamı ({{syncScope}}):** Varsayılan **Tam Kapsam ({{syncScope: \'all\'}})** ile tüm kalıcı dosyalar, etkinlik/haber sayfaları, varlıklar ve güvenlik kapısından geçen proje kaynak dosyaları tek tıkla eşitlenir. İsterseniz **Yalnızca Çıktı Paketi ({{publish}})** kapsamıyla yalnızca {{son-hal/}}, değişiklik günlüğü ve 4 sürüm dosyasını eşitleyebilirsiniz (4 sürüm dosyasında sürüm satırı dışında commit edilmemiş uygulama kodu farkı varsa {{publish}} tam sürüm yayını güvenlik gereği durdurulur).',
              '**Büyük medya ve otomatik yedek:** Büyük haber görsel/videoları 512 MB RAM dostu biçimde parça parça aktarılır; tam yayın başarıyla bittiğinde {{kayıtlar/}} klasörüne otomatik sessiz anlık yedek alınır.'
            ]
          },
          {
            type: 'step',
            title: '5 Aşamalı Otomatik Yayın Akışı (0 → 4)'
          },
          {
            type: 'list',
            ordered: true,
            items: [
              '**0. Güvenlik Kapısı (Yapılandırma Doğrulama ve Arındırılmış Senkron):** {{otomasyon-ayarlari.yerel.json}} içindeki hassas olmayan ({{public}}) ayarlar arındırılıp {{otomasyon-ayarlari.json}} dosyasına eşitlenir; tüm çalışma dizini ve Git indeksi sır sızıntısına karşı taranır (ihlal varsa yayın {{***}} maskeli uyarıyla anında durdurulur).',
              '**1. Derleme (Doğrulama ve Zero-JS Üretim):** Tüm haber özetlerinin 300 karakter sınırı ve kalıcı URL (slug) tekilliği denetlenir; statik site {{son-hal/}} klasörüne atomik olarak yazılır, eski/yetim dosyalar temizlenir ve Python {{HTMLParser}} + sızıntı kapısıyla Zero-JS ve sıfır-sır denetimi yapılır.',
              '**2. Sunucu (Canlı Ön Kontrol ve Aktarım):** Uzak hedef öncesi salt-okunur GitHub ön kontrolü ({{preflight}}) yapılır; ardından {{otomasyon-ayarlari.yerel.json}} (veya geriye dönük uyumlu {{.env}}) içindeki sunucu hedefinize (**SSH/rsync** {{--delay-updates}}, **HTTPS deploy-agent** veya **yerel web kökü**) silinen dosyalar da yansıtılacak şekilde otomatik aktarılır. İsteğe bağlı anlık HTTP gönderimi için **Çıktı & Yayın → Özel Deploy Uç Noktası** modalı da kullanılabilir.',
              '**3. Cloudflare (Kenar Önbellek Temizleme):** Sunucu dağıtımı başarılıysa ve {{sensitive.cloudflare.zoneId}} + {{sensitive.cloudflare.apiToken}} tanımlıysa **Purge Everything** otomatik tetiklenir (sunucu hatası oluştuysa atlanır).',
              '**4. GitHub (Sürüm Numaralı, Semantik Etiketli ve Yorumlu Yükleme):** Sunucu dağıtımı hata vermediyse sistem {{project}} modunda tek kaynak kök {{.git}} deposunu kullanarak seçilen kapsamla ({{all}} veya {{publish}}) eşitler. {{DEGISIKLIKLER.md}} güncellenir (100 KB eşiğinde {{Arşiv/Değişiklikler/}} klasörüne atomik döndürülür), **{{VX.Y.Z — <değişiklik özeti>}}** tek atomik commit’i ile GitHub’a gönderilir ve erişilebilir eksik açıklamalı {{vX.Y.Z}} semantik Git etiketleri sıfır {{--force}} ile aktarılır.'
            ]
          },
          {
            type: 'note',
            tone: 'info',
            text: '**Sıfır angarya notu:** **Çıktı & Yayın** sekmesindeki *İsteğe Bağlı Kısa Yayın Notu* kutusunu doldurmak zorunda değilsiniz. Boş bırakıp doğrudan üst çubuktaki **Yayınla** düğmesine bastığınızda sürüm numarası ve anlaşılır Türkçe değişiklik özeti gerçek dosya farkından kendiliğinden üretilir. Çift tıklama koruması sayesinde işlem bitmeden ikinci kez tetiklenmez; canlı aşama rozetleri hem önizleme üst çubuğunda hem **Çıktı & Yayın** sekmesinde anlık güncellenir.'
          },
          {
            type: 'step',
            title: 'Hata ve uyarı mesajlarının anlamı (Güvenli kullanım)'
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**Sunucu hedefi tanımlı değil:** {{otomasyon-ayarlari.yerel.json}} içinde {{sensitive.serverDeploy.sshHost}}, {{agentUrl}} veya {{localWebRoot}} henüz girilmemiştir; yerel {{son-hal/}} derlemesi ve GitHub adımı yine güvenle çalışır.',
              '**Durduruldu (Sunucu Hatası):** Sunucu dağıtımı başarısız olduysa canlı site ile GitHub’ın ayrışmasını önlemek için Cloudflare önbellek temizleme ve GitHub push fail-closed durdurulur. Hatanın kesin nedenini görmek için sol panelden **Çıktı & Yayın** sekmesini açıp aşama rozetlerinin hemen altındaki **{{Sunucu: ...}}** satırını okuyun. En sık iki neden: (1) sunucu kullanıcı adının varsayılan {{yayinci}} kalması (**Çıktı & Yayın → Kamusal Otomasyon Ayarlarını Düzenle → SSH Kullanıcısı** alanından {{root}} veya kendi kullanıcınızı yazıp kaydedin) ve (2) sunucuda {{' + webRoot + '}} klasörünün henüz oluşturulmamış olması ({{rsync kod 11 — No such file or directory}}; sunucuda {{mkdir -p ' + webRoot + '}} çalıştırın).',
              '**GitHub Yetki Gerekli (auth_required) veya {{without \'workflow\' scope}} reddi:** GitHub’a yazma izni veren {{sensitive.githubSync.token}} / 0600 {{sshKeyPath}} eksik, süresi dolmuş veya Fine-Grained PAT üzerinde **Workflows → Read and write** izni kapalıdır (ilk tam kapsamlı gönderimde depo {{.github/workflows/ci.yml}} ve {{release.yml}} içerdiği için GitHub yalnız *Contents* izniyle push’u reddeder). Belirteç izinlerine **Workflows → Read and write** ekleyip **Hassas Bilgiler** sayfasından yeniden enjekte edin. Push başarısız olduğunda otomatik artırılan sürüm dosyaları ve yerel commit **temiz biçimde geri alınır**, depo kirlenmez; tam hata satırı **Çıktı & Yayın** aşama detaylarında ({{GitHub: ...}}) doğrudan görünür.',
              '**Kısmi (Etiket Uyarısı / partial):** Commit GitHub’a başarıyla gönderilmiş ancak {{vX.Y.Z}} etiket push’u başarısız olmuştur; gönderilen commit geri alınmaz, yerel etiket temizlenir ve durum açıkça uyarılır.',
              '**Dal Çakışması / Uzak Depo Uyuşmazlığı / Kirli Kaynak Engeli:** {{main}} dışı dalda veya proje+static-site dal çakışmasında (**Dal Çakışması**), yerel {{origin}} ile farklı {{remoteUrl}} tanımında (**Uzak Depo Uyuşmazlığı**) ya da {{publish}} kapsamında commit edilmemiş sürüm-dışı kod değişikliğinde (**Kirli Kaynak Engeli**) işlem veri kaybını önlemek için durdurulur.',
              '**GitHub Çakışma (conflict):** Uzak GitHub deposunda yerel geçmişle ayrışan başka bir commit vardır. Veri kaybını önlemek için asla {{--force}} yapılmaz; önce uzak depo geçmişini inceleyin.',
              '**Güvenlik Engeli (secret_blocked):** Sızıntı kapısı takip edilen {{otomasyon-ayarlari.json}} içinde dolu bir hassas alan, aktif bir belirteç sızıntısı, {{.env}}/özel anahtar veya {{son-hal/}} içinde Zero-JS ihlali saptadığında gönderimi kesin olarak durdurur.',
              '**Değişiklik yok (noop):** Dosyalarda gerçek bir değişiklik yoksa gereksiz boş commit üretilmez ve sürüm numarası boşa artırılmaz.'
            ]
          }
        ]
      },
      {
        id: 'kent-dosyalari',
        title: '5. Kalıcı Kent Sorunu Dosyaları, Kanıt ve Kronoloji',
        blocks: [
          {
            type: 'p',
            text: '**Dosyalar** sekmesi, Karapürçek Mahallesi’nin yapısal kent sorunlarını (ör. **KPM-01 Karapürçek Metro Projesi**, **KPM-02 TÜİK 2025 85.305 Nüfus ve Temsil Gerçeği**, **KPM-03 Karapürçek Devlet Hastanesi**, **KPM-04 Raylı Sistemlere Otobüs Erişimi**) unutulmayan, doğrulanabilir ve kalıcı arşiv dosyaları halinde izlemek içindir.'
          },
          {
            type: 'step',
            title: 'Yeni kalıcı kent dosyası oluşturma ve güncelleme kuralları'
          },
          {
            type: 'list',
            ordered: true,
            items: [
              '**Dahili Arşiv Kodu ve Kalıcı Slug:** Her dosyaya editör içi takip için sıradaki kodu verin (örn. {{KPM-05}}); bu kod yalnızca editör içi düzenlemede kullanılır ve ziyaretçilere gösterilmez (ziyaretçi listelerinde baştan sona sıralı numaralar basılır). **URL Kökü (Slug)** alanı Türkçe karakterlerden arındırılmış kalıcı adres üretir (örn. {{karapurcek-icme-suyu-hatti.html}}). Yayına aldıktan sonra dışarıda paylaşılan bağlantıların kırılmaması için slug’ı değiştirmeyin.',
              '**Tek Kelimelik Kategori ve Durum Tonu:** Kategori tek kelime olmalıdır ({{Ulaşım}}, {{Demografi}}, {{Sağlık}}, {{Altyapı}}, {{Çevre}}, {{İmar}}, {{Eğitim}}, {{Güvenlik}}, {{Sosyal}}, {{Genel}}). Durum etiketiyle birlikte **Rozet Semantik Tonu** alanından uygun rengi seçin: **Kritik / İptal (alert)**, **Uyarı / Gecikme / Çağrı (warning)**, **Resmî Veri / Kayıt (official)**, **Takipte / İlerleme (active)** veya **Arşiv / Bilgilendirme (neutral)**.',
              '**Sorumlu Kurum ve Doğrulanabilir Kanıt:** Yalnızca doğrulanabilir verilere yer verin. Sorumlu kamu kurumunu (örn. *T.C. Ulaştırma ve Altyapı Bakanlığı*, *EGO Genel Müdürlüğü*, *Altındağ Belediyesi*) ve mümkünse kamuya açık resmî {{https://...}} kaynak/kanıt bağlantısını mutlaka ekleyin.',
              '**Çözüm Önerisi ve İlerleme Durumu:** Sorunu yalnızca şikâyet etmekle kalmayın; **Çözüm Önerisi** alanına yapıcı ve ölçülebilir hedefler ({{- }} maddeli liste veya {{## }} alt başlıklarla), **İlerleme Durumu** alanına ise mevcut fiili aşamayı yazın.',
              '**Veri Vurgu Kutuları (keyMetrics) ve Süreç Kronolojisi (timeline):** Önemli sayıları (örn. *85.305 nüfus*, *10 km metro hattı*) gösterge olarak ekleyin. Resmî açıklama, TBMM soru önergesi veya muhtarlık dilekçesi gibi gelişmeleri **isteğe bağlı** olarak **Kronolojik Güncelleme Günlüğü**ne kaydedebilirsiniz; geçerli kayıt girilmezse bu bölüm ziyaretçi sayfasında tamamen gizlenir, kayıt girildiğinde ise her kayıt kendi kalıcı {{#kayit-<id>}} çapasıyla sıralanır.'
            ]
          },
          {
            type: 'note',
            tone: 'warn',
            text: '**Arşivleme, Askıya Alma ve Sıralama kuralı:** Çözüme kavuşan veya kapanan bir kent sorununu silmeyin; kamusal hafızayı ve paylaşılan URL’yi korumak için durum etiketini *Tamamlandı / Arşivlendi* ({{neutral}}) yapıp kronolojiye kapanış kaydı ekleyin. Henüz doğrulanmamış veya geçici olarak yayında olmaması gereken kayıtları ise silmeden **Askıya Al** düğmesiyle yayından gizleyebilir, dilediğinizde **Etkinleştir** ile verilerini kaybetmeden geri açabilirsiniz. Sürükle-bırak tutamacı (veya ↑ / ↓) ile yaptığınız sıralama editördeki sıra numaralarıyla birlikte statik site çıktısına (ziyaretçi yüzünde {{1}}, {{2}}… yalın doğal sayı sıra numaralarıyla; Kamusal Dosyalar sayfasında eşik aşımında otomatik çok sütunlu dikey akışla) birebir yansır; dahili arşiv kodları ({{KPM-01}}…) yalnızca editör katmanında korunur. Ana sayfadaki **Açık Kayıt Özeti** sayıları yalnızca aktif (askıda olmayan) **Dosyalar** ve **Etkinlikler** verilerinden otomatik hesaplanır.'
          }
        ]
      },
      {
        id: 'etkinlik-ve-haberler',
        title: '6. Yurttaş Etkinlikleri, CSV Gözlem Arşivi, Haberler ve İletişim',
        blocks: [
          {
            type: 'step',
            title: '6.1. Etkinlikler ve Çevrimdışı CSV/TSV Saha Gözlem Arşivi'
          },
          {
            type: 'p',
            text: '**Etkinlikler** sekmesi {{yurttas-etkinlikleri.html}} sayfasını ve her aktivite için bağımsız {{<aktivite-slug>.html}} detay sayfalarını üretir. Sistem üç yapısal aktivite tipini destekler:'
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**Otobüs Saha Gözlemleri ({{otobus-saha-gozlemleri.html}}):** Kapalı üçüncü taraf form/bulut gözetimi olmadan tamamen **çevrimdışı, açık kaynak CSV / TSV dosya yükleme (en fazla 5 MB) veya metin yapıştırma** ile çalışır. İçe aktarma sırasında e-posta, telefon, 11 haneli T.C. kimlik numarası ve adres sütunları/metinleri **otomatik olarak filtrelenir ve maskelenir**; yalnızca anonimleştirilmiş hat/durak/saat/gözlem kayıtları statik HTML’ye gömülür (gerekirse tekil gözlem veya tüm liste silinebilir).',
              '**Ortak Dilekçe Başvurusu ({{ortak-dilekce-basvurusu.html}}):** Yurttaşların kendi cihazının yerel Tümünü Seç veya serbest seçim araçlarıyla (dilekçe kutusunda yalnızca dilekçe metnini seçerek) kopyalayabileceği Zero-JS taslak dilekçe metnini, resmî kurum başvuru kanallarını (CİMER, Başkent 153 / Mavi Masa, EGO, Altındağ Belediyesi) ve çoklu bireysel başvurunun idari etkisini düzenleyebilirsiniz.',
              '**Standart Yurttaş Aktiviteleri:** Mahalle ölçeğinde yeni açık katılım çağrıları oluşturup ilgili kalıcı kent dosyasına ({{KPM-01}}…{{KPM-04}}) bağlayabilirsiniz.'
            ]
          },
          {
            type: 'step',
            title: '6.2. Mahalle Haberleri, 300 Karakter Özet Kuralı ve Görsel/Video Medya'
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**300 Karakter Önizleme Özeti:** {{haberler.html}} akışındaki kartlarda özet metni {{...}} ile kesilmeden tam gösterilir. Bu nedenle editör canlı karakter sayacı sunar ve **300 karakteri aşan** bir özet varsa yayınlamayı durdurup ilgili alana odaklanır.',
              '**Görsel Optimizasyonu ve Erişilebilir alt Metni:** Önizleme görseli ve galeri görselleri için en fazla **3 MB** (tercihen WebP/JPEG, 200–400 KB altı optimize edilmiş), videolar için en fazla **5 MB** (MP4/WebM) dosya ekleyin. Her görselin **Alternatif Metin (alt)** alanına Karapürçek bağlamlı betimleyici açıklama yazın (örn. *"Karapürçek Caddesi sabah 08.15 otobüs durağında bekleyen yolcular"*); asla *"fotoğraf1"* veya boş bırakmayın.',
              '**Doğrulanabilir Kaynak ve Dosya Bağı:** Haber detayında kaynak kuruluşu, doğrulanabilir {{https://}} kaynağını ve ilgili kalıcı kent dosyasını seçerek güçlü iç bağlantı (internal linking) oluşturun. Hem **Etkinlikler** hem **Haberler** kayıtlarını da sürükle-bırak ile sıralayabilir, **Askıya Al / Etkinleştir** ile veri kaybı olmadan yayından gizleyip açabilirsiniz.'
            ]
          },
          {
            type: 'step',
            title: '6.3. Hakkında, İletişim, Görünüm ve Kayıt/Yedek Sekmeleri'
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**Hakkında ({{hakkinda.html}}):** Platform tanıtımını, açık kaynak GitHub depo adresini ({{' + repoUrl + '}}) ve varsayılan olarak devre dışı başlayan iki bağımsız **Bağlantılı Ekosistem** site anahtarını yönetir.',
              '**İletişim ({{iletisim.html}}):** Doğrudan e-posta ({{mailto:}}) adresini, kapsam notunu, yurttaş rehber ilkelerini ve varsayılan olarak devre dışı başlayan isteğe bağlı **Telefon & Mesajlaşma Kanalları** (WhatsApp, Telegram, Signal) anahtarını yönetir.',
              '**Görünüm:** Dışa aktarılan tek aydınlık (Açık Matbaa, Dark Reader uyumlu) statik site için 4 WCAG AA/AAA vurgu paletinden birini ve okuma boyutunu (16px / 18px) seçmenizi sağlar.',
              '**Kayıt & Yedek:** {{kayıtlar/}} klasöründeki zaman damgalı geçmiş kayıtları (**Geçmiş Kayıtlar**) geri yükleyebilir, taşınabilir {{karapurcek_mahallesi_yedek.json}} yedeği indirip (yüklemede en fazla **50 MB**) başka bilgisayara aktarabilirsiniz.'
            ]
          }
        ]
      },
      {
        id: 'yerel-seo-ve-erisilebilirlik',
        title: '7. Yerel SEO (Ankara / Altındağ / Karapürçek) ve Erişilebilirlik',
        blocks: [
          {
            type: 'p',
            text: 'Arama motorlarında **"Karapürçek Mahallesi"**, **"Altındağ Karapürçek"** ve **"Ankara Altındağ Karapürçek Mahallesi"** kent sorunları sorgularında en yüksek görünürlüğü korumak için derleyici aşağıdaki standartları otomatik uygular; editör olarak metinlerinizi bu ilkelere göre yazmanız yeterlidir:'
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**Özgün Başlık ve Tam Cümleli Meta Açıklaması:** Ana sayfa başlığı {{Karapürçek Mahallesi}}, alt ve detay sayfaları {{<Başlık> | Karapürçek Mahallesi}} biçiminde üretilir. Özel SEO açıklaması yazarken **150–160 karakteri geçmeyen tam bir Türkçe cümle** kullanın (boş bırakırsanız derleyici cümle sınırına duyarlı olarak otomatik üretir).',
              '**Tek H1 ve Düzenli Başlık Hiyerarşisi:** Her sayfada yalnızca bir {{<h1>}} bulunur. Dosya ve haber gövdesinde alt başlık eklerken yalnızca {{## Alt Başlık}} kullanın; semantik hiyerarşi ({{H1 → H2 → H3}}) korunur.',
              '**Zero-JS HTML5 Microdata (JSON-LD yerine):** Hiçbir {{<script>}} kullanmadan {{schema.org/WebSite}}, {{AdministrativeArea}}/{{Place}} (Ankara → Altındağ → Karapürçek Mahallesi), {{Report}}, {{Article}}, {{NewsArticle}}, {{ContactPoint}}, {{SoftwareSourceCode}} ve {{BreadcrumbList}} etiketleri tüm sayfalara gömülür.',
              '**Canonical, Open Graph, Sitemap ve Core Web Vitals:** Her sayfada kanonik adres, {{og:locale="tr_TR"}}, {{1200×630}} Open Graph kartı, görsellerde CLS önleyici açık {{width}}/{{height}}, ekran dışı görsellerde {{loading="lazy"}}, {{sitemap.xml}} ve {{robots.txt}} otomatik oluşturulur.',
              '**WCAG Erişilebilirlik:** Ana içeriğe atlama bağlantısı, klavye odak halkaları, yüksek kontrastlı renk tokenları ve {{prefers-reduced-motion}} desteği tüm sayfalarda yerleşiktir.'
            ]
          },
          {
            type: 'note',
            tone: 'info',
            text: '**Başka mahalle/topluluklar için çatallama:** **Platform → SEO Meta & Yerel Coğrafya Ayarları** bölümünden {{Alan Adı}}, {{Mahalle / Yer Adı}}, {{İlçe}} ve {{İl}} alanlarını değiştirdiğinizde tüm Microdata, canonical, sitemap ve bu kılavuzdaki komutlar yeni mahallenize göre kendiliğinden uyarlanır.'
          }
        ]
      },
      {
        id: 'sorun-giderme-temel',
        title: '8. Sık Karşılaşılan Temel Sorunlar ve Hızlı Çözümler',
        blocks: [
          {
            type: 'list',
            ordered: false,
            items: [
              '**"Yayınla" düğmesi yerel sunucu istiyor:** Editörü doğrudan çift tıklayarak ({{file://}}) açtıysanız tarayıcı güvenlik sınırları nedeniyle sunucu/GitHub otomasyonu çalışamaz. Terminalde proje klasöründe {{python3 baslat.py}} çalıştırıp editörü buradan açın.',
              '**Haber özeti sınırı uyarısı:** Bir haberin önizleme özeti 300 karakteri geçiyorsa dışa aktarım ve yayın bilerek durdurulur; editör sizi otomatik olarak ilgili haber kutusuna odaklar.',
              '**Site açılınca 404 veya dizin listesi görünüyor:** {{son-hal/}} içindeki dosyalar alt klasörde kalmış olabilir. {{index.html}}, {{hakkinda.html}} ve {{assets/}} doğrudan yayın kökünde bulunmalıdır.',
              '**Dosya adı büyük-küçük harf uyuşmazlığı:** Linux (Debian 13) sunucular büyük-küçük harfe duyarlıdır; tüm dosya adları küçük harfle ({{index.html}}, {{kamusal-dosyalar.html}}, {{yurttas-etkinlikleri.html}}, {{haberler.html}}, {{hakkinda.html}}, {{iletisim.html}}) kalmalıdır.',
              '**Sayfalar renksiz veya logo kırık:** {{assets/}} alt klasörü ({{site.css}}, {{logo.webp}}, {{logo.png}}, {{og-card.svg}}, {{favicon*}}) eksik yüklenmiştir.',
              '**Güncelleme tarayıcıda görünmüyor (önbellek):** {{Ctrl+Shift+R}} (Mac\'te {{Cmd+Shift+R}}) ile zorla yenileyin; Cloudflare kullanıyorsanız **Çıktı & Yayın → Önbelleği Şimdi Temizle** düğmesini çalıştırın.',
              '**Yayınla düğmesi "Sunucu HATASI" veriyor (SSH kullanıcısı veya rsync kod 11):** **Çıktı & Yayın** sekmesindeki aşama rozetlerinin altındaki {{Sunucu: ...}} satırına bakın. Sunucuya {{yayinci}} yerine {{root}} (veya başka kullanıcı) ile bağlanıyorsanız **Çıktı & Yayın → Kamusal Otomasyon Ayarlarını Düzenle → SSH Kullanıcısı** alanını güncelleyip kaydedin. Hata {{rsync ... (kod 11): mkdir ".../html" failed: No such file or directory}} diyorsa sunucuda önce {{mkdir -p ' + webRoot + '}} çalıştırıp tekrar yayınlayın.',
              '**Yayınla düğmesi sunucuyu güncelliyor ama GitHub "without \'workflow\' scope" ile reddediyor:** GitHub Fine-Grained PAT ayarınızda yalnızca *Contents* izni açıktır; depo {{.github/workflows/ci.yml}} içerdiğinden aynı belirtece **Workflows → Read and write** iznini de ekleyip **Hassas Bilgiler** sayfasından yeniden enjekte edin.',
              '**Canlı sitede e-postaya tıklayınca "Email Protection / You must enable Javascript" çıkıyor:** Cloudflare varsayılan olarak **Email Address Obfuscation** açar ve Zero-JS sitemize JS enjekte etmeye çalışır. Cloudflare panelinde üst arama çubuğundan ({{Ctrl+K}}) {{Email Address Obfuscation}} aratıp (veya **Security → Settings** / **WAF → Settings**) kapatın, ardından **Önbelleği Şimdi Temizle** çalıştırın.'
            ]
          }
        ]
      },
      {
        id: 'genel-bakis',
        title: '9. Kendi Sunucusunda Barındıranlar İçin Mimari Akış (Debian 13 • 512 MB RAM)',
        blocks: [
          {
            type: 'p',
            text: 'Bu ve sonraki bölümler; editörün ürettiği tek açık temalı ve sıfır JavaScript (Zero-JS) statik siteyi **512 MB RAM Debian 13 (Trixie — ör. Rock Pi S D4)** kurulu ve üzerinde başka alan adlarının da barındırıldığı düşük kaynaklı tek bir sunucuda (veya ev internetine bağlı mini bilgisayarda), **Nginx + Cloudflared (Cloudflare Tunnel)** ile sıfırdan yayınlamak isteyen kullanıcılar içindir.'
          },
          {
            type: 'note',
            tone: 'info',
            text: '**Açık kaynak ve şeffaflık notu:** {{cloudflared}} Apache-2.0 açık kaynak lisanslı bir istemcidir. Tüm HTML, CSS ve SVG dosyalarınız kendi sunucunuzda kalır; site içinde izleyici veya satıcı kilidi yoktur. İleride Cloudflare kullanmadan doğrudan yayın yapmak isteyen bir topluluk, aynı Nginx bloğunu {{listen 80;}} ve Let\'s Encrypt sertifikası ile bağımsız sunucuya kolayca uyarlayabilir.'
          },
          {
            type: 'step',
            title: 'İstek akışı (Dış dünyaya port açmadan güvenli yayın)'
          },
          {
            type: 'code',
            label: 'İstek ve ağ akışı şeması',
            lang: 'text',
            content: [
              'Ziyaretçi (HTTPS)',
              '  -> Cloudflare Edge (TLS şifrelemesi, Always Use HTTPS, kenar önbelleği — Bölüm 15)',
              '  -> cloudflared (systemd servisi; ingress hostname -> http://127.0.0.1:80, Host başlığı korunur)',
              '  -> Yerel Nginx (127.0.0.1:80 üzerinde çoklu server_name ayrımı)',
              '  -> ' + webRoot + ' (' + domain + ')',
              '     ve diğer siteler: /var/www/<diger-alan-adi>/html'
            ].join('\n')
          },
          {
            type: 'note',
            tone: 'info',
            text: '{{cloudflared}} sunucudan dışarıya doğru tünel bağlantısı açtığı için güvenlik duvarında dış dünyaya 80 veya 443 portunu açmanız ve modemde port yönlendirmesi yapmanız gerekmez; Bölüm 15\'teki kenar önbelleği ayarıyla ziyaretçi trafiği ev bağlantınızın upload kapasitesini neredeyse hiç tüketmez.'
          },
          {
            type: 'step',
            title: 'Ön koşullar ve yer tutucular'
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**Debian 13 (Trixie)** kurulu sunucu ve SSH bağlantısı (örnek komutlarda {{yayinci}} kullanıcısı veya doğrudan {{root}} ve {{SUNUCU_IP}}; sunucuda {{root}} olarak oturum açtıysanız komutların başındaki {{sudo}} gerekmez ve editörde **Çıktı & Yayın → Kamusal Otomasyon Ayarlarını Düzenle → SSH Kullanıcısı** alanını {{root}} yapmalısınız).',
              'Cloudflare hesabında yönetilen alan adları ({{' + domain + '}} ve isteğe bağlı diğer alan adları, ör. {{diger-site.org}}).',
              'Yerel bilgisayarınızda {{rsync}} ve {{ssh}} araçları (Windows için WSL veya Git Bash).'
            ]
          }
        ]
      },
      {
        id: 'sistem-hazirligi',
        title: '10. Debian 13 Sistem Güncelleme ve Temel Paketler',
        blocks: [
          {
            type: 'p',
            text: 'Sunucuya SSH ile bağlanın, Debian 13 sürümünü doğrulayın ve Nginx ile dosya aktarımı için temel paketleri kurun:'
          },
          {
            type: 'code',
            label: 'Debian 13 (trixie) sürüm doğrulaması (Sunucu)',
            lang: 'bash',
            content: "grep -E '^(PRETTY_NAME|VERSION_CODENAME)=' /etc/os-release"
          },
          {
            type: 'code',
            label: 'Paket güncelleme ve temel kurulum (Sunucu)',
            lang: 'bash',
            content: [
              'sudo apt update && sudo apt upgrade -y',
              'sudo apt install -y nginx curl ca-certificates gnupg rsync unzip'
            ].join('\n')
          },
          {
            type: 'code',
            label: 'Nginx servisini etkinleştirme ve doğrulama (Sunucu)',
            lang: 'bash',
            content: [
              'sudo systemctl enable --now nginx',
              'sudo systemctl status nginx --no-pager',
              'nginx -v'
            ].join('\n')
          },
          {
            type: 'note',
            tone: 'info',
            text: 'Sunucunuzda Nginx zaten kuruluysa ve başka siteler çalışıyorsa bu adımlar mevcut yapılandırmalara dokunmaz.'
          }
        ]
      },
      {
        id: 'dizin-ve-aktarim',
        title: '11. Çoklu Alan Adı İçin İzole Dizin Yapısı ve Dosya Aktarımı',
        blocks: [
          {
            type: 'p',
            text: 'Aynı sunucuda barındırılan diğer alan adlarının dosyalarıyla karışmaması için her alan adına ayrı ve izole bir web kökü açın (**ilk "Yayınla" öncesi zorunludur**, aksi halde {{rsync kod 11 — No such file or directory}} hatası alırsınız):'
          },
          {
            type: 'code',
            label: 'İzole web kökünü oluşturma ve dosya izinleri (Sunucu)',
            lang: 'bash',
            content: [
              '# SSH kullanıcınız root ise "yayinci" yerine "root" yazın (komutları root ile çalıştırıyorsanız sudo gerekmez):',
              'sudo mkdir -p ' + webRoot,
              'sudo chown -R yayinci:www-data /var/www/' + domain,
              'sudo find /var/www/' + domain + ' -type d -exec chmod 755 {} +',
              'sudo find /var/www/' + domain + ' -type f -exec chmod 644 {} +',
              'ls -la /var/www/' + domain
            ].join('\n')
          },
          {
            type: 'step',
            title: 'Yöntem A — Editörde tek tık "Yayınla" veya terminalden ./yayinla.sh (Önerilen)'
          },
          {
            type: 'p',
            text: 'Bölüm 2–3\'teki **Hassas Bilgiler** enjeksiyonunu (veya geriye dönük uyumlu {{.env}} ayarını) bir kez yaptıktan sonra editördeki **Yayınla** düğmesine basmanız yeterlidir. Terminalden çalıştırmak isterseniz {{./yayinla.sh}} betiği de aynı sızıntı güvenlik kapısı + Zero-JS kontrolü + {{rsync}} + Cloudflare Purge + sürüm numaralı GitHub senkronunu yürütür:'
          },
          {
            type: 'code',
            label: 'Terminalden deneme (-n) ve gerçek yayın (Yerel Bilgisayar)',
            lang: 'bash',
            content: [
              '# 1) Deneme (-n): hiçbir dosyayı değiştirmeden etkilenecek yolları önizler',
              './yayinla.sh -n yayinci@SUNUCU_IP:' + webRoot,
              '# 2) Gerçek aktarım + Cloudflare Purge + sürüm numaralı GitHub senkronu',
              './yayinla.sh yayinci@SUNUCU_IP:' + webRoot
            ].join('\n')
          },
          {
            type: 'note',
            tone: 'warn',
            text: '{{--delete}} bayrağı yalnızca hedef dizindeki silinmiş kalıntıları temizler. Hedef yol her zaman bu sitenin {{html/}} klasörü olmalı; asla {{/var/www/}} kökünü veya başka bir alan adının dizinini hedef göstermeyin.'
          },
          {
            type: 'step',
            title: 'Yöntem B — .zip paketi + scp ile aktarım (Alternatif)'
          },
          {
            type: 'code',
            label: 'Arşivi kopyalama ve izole köke açma (Yerel -> Sunucu)',
            lang: 'bash',
            content: [
              '# Yerel bilgisayarda:',
              'scp ./' + zipName + ' yayinci@SUNUCU_IP:/tmp/',
              '# Sunucuda:',
              'rm -rf ' + tmpDir + ' && mkdir -p ' + tmpDir,
              'unzip -q /tmp/' + zipName + ' -d ' + tmpDir,
              'rsync -av --delete --chmod=D755,F644 ' + tmpDir + '/ ' + webRoot + '/',
              'rm -rf ' + tmpDir + ' /tmp/' + zipName
            ].join('\n')
          },
          {
            type: 'code',
            label: 'Sunucuda Zero-JS doğrulaması (Sunucu)',
            lang: 'bash',
            content: [
              'find ' + webRoot + ' -name \'*.js\' | wc -l',
              'grep -rIil \'<script\' ' + webRoot + ' || echo \'Zero-JS: <script> yok\''
            ].join('\n')
          }
        ]
      },
      {
        id: 'nginx',
        title: '12. Çoklu Alan Adı ve 512 MB RAM Destekli Nginx Sanal Sunucu',
        blocks: [
          {
            type: 'p',
            text: 'Rock Pi S D4 gibi **512 MB RAM** sunucularda Nginx bellek ayak izini küçük tutmak ve alan adınızı Zero-JS güvenlik başlıklarıyla sunmak için aşağıdaki **kendi kendine yeterli** komutları doğrudan sunucu terminalinde çalıştırın.'
          },
          {
            type: 'note',
            tone: 'warn',
            text: '**Depo dosyası uyarısı:** {{deploy/debian13/}} klasörü yerel bilgisayarınızdaki proje deposundadır; sunucuda depo klonu yoksa {{cp deploy/debian13/...}} komutları {{No such file or directory}} hatası verir. Aşağıdaki {{tee}} blokları hiçbir şablon dosyasına ihtiyaç duymadan sunucuda doğrudan çalışır ve Debian 13’ün varsayılan {{/etc/nginx/nginx.conf}} dosyasındaki {{sendfile}}/{{tcp_nopush}}/{{gzip}}/{{server_tokens}} satırlarıyla çakışmaz.'
          },
          {
            type: 'code',
            label: '512 MB RAM için çakışmasız Nginx ayarı (Sunucu)',
            lang: 'bash',
            content: [
              'sudo tee /etc/nginx/conf.d/99-rockpis-512mb.conf >/dev/null <<\'EOF\'',
              'client_max_body_size 1m;',
              'keepalive_requests 100;',
              '',
              'open_file_cache max=256 inactive=60s;',
              'open_file_cache_valid 60s;',
              'open_file_cache_min_uses 2;',
              'open_file_cache_errors on;',
              'EOF'
            ].join('\n')
          },
          {
            type: 'code',
            label: '/etc/nginx/sites-available/' + domain + ' oluşturma ve etkinleştirme (Sunucu)',
            lang: 'bash',
            content: [
              'sudo tee /etc/nginx/sites-available/' + domain + ' >/dev/null <<\'EOF\'',
              'server {',
              '    listen 127.0.0.1:80;',
              '    server_name ' + domain + ' ' + www + ';',
              '    root ' + webRoot + ';',
              '    index index.html;',
              '    charset utf-8;',
              '    charset_types text/css text/plain text/xml application/xml image/svg+xml;',
              '    server_tokens off;',
              '    etag on;',
              '    access_log /var/log/nginx/' + logPrefix + '.access.log;',
              '    error_log  /var/log/nginx/' + logPrefix + '.error.log warn;',
              '    add_header Content-Security-Policy "default-src \'none\'; script-src \'none\'; style-src \'self\'; img-src \'self\' data:; media-src \'self\' data:; base-uri \'self\'; form-action \'none\'; frame-ancestors \'none\'; object-src \'none\';" always;',
              '    add_header X-Content-Type-Options "nosniff" always;',
              '    add_header Referrer-Policy "no-referrer" always;',
              '    location ~ /\\. { deny all; }',
              '    error_page 404 /404.html;',
              '    location = /404.html {',
              '        internal;',
              '        add_header Cache-Control "no-store" always;',
              '        add_header Content-Security-Policy "default-src \'none\'; script-src \'none\'; style-src \'self\'; img-src \'self\' data:; media-src \'self\' data:; base-uri \'self\'; form-action \'none\'; frame-ancestors \'none\'; object-src \'none\';" always;',
              '        add_header X-Content-Type-Options "nosniff" always;',
              '        add_header Referrer-Policy "no-referrer" always;',
              '    }',
              '    location / { try_files $uri $uri/ =404; }',
              '    location ~* \\.(?:html|xml|txt)$ {',
              '        try_files $uri =404;',
              '        add_header Cache-Control "public, max-age=300" always;',
              '        add_header Content-Security-Policy "default-src \'none\'; script-src \'none\'; style-src \'self\'; img-src \'self\' data:; media-src \'self\' data:; base-uri \'self\'; form-action \'none\'; frame-ancestors \'none\'; object-src \'none\';" always;',
              '        add_header X-Content-Type-Options "nosniff" always;',
              '        add_header Referrer-Policy "no-referrer" always;',
              '    }',
              '    location ^~ /assets/ {',
              '        try_files $uri =404;',
              '        access_log off;',
              '        add_header Cache-Control "public, max-age=86400, immutable" always;',
              '        add_header Content-Security-Policy "default-src \'none\'; script-src \'none\'; style-src \'self\'; img-src \'self\' data:; media-src \'self\' data:; base-uri \'self\'; form-action \'none\'; frame-ancestors \'none\'; object-src \'none\';" always;',
              '        add_header X-Content-Type-Options "nosniff" always;',
              '        add_header Referrer-Policy "no-referrer" always;',
              '        location ~* \\.pdf$ {',
              '            try_files $uri =404;',
              '            access_log off;',
              '            add_header Cache-Control "public, max-age=86400, immutable" always;',
              '            add_header Content-Security-Policy "default-src \'self\'; script-src \'none\'; object-src \'self\'; frame-ancestors \'none\'; base-uri \'self\'; form-action \'none\';" always;',
              '            add_header X-Content-Type-Options "nosniff" always;',
              '            add_header Referrer-Policy "no-referrer" always;',
              '        }',
              '    }',
              '}',
              'EOF',
              'sudo ln -sf /etc/nginx/sites-available/' + domain + ' /etc/nginx/sites-enabled/' + domain,
              'sudo nginx -t && sudo systemctl reload nginx',
              'curl -I -H "Host: ' + domain + '" http://127.0.0.1'
            ].join('\n')
          },
          {
            type: 'note',
            tone: 'warn',
            text: '**Çoklu site listen ve çakışma kuralı:** (1) Tünelle sunulan tüm Nginx site blokları **aynı** {{listen}} satırını ({{listen 127.0.0.1:80;}} veya {{listen 80;}}) paylaşmalıdır; aksi halde {{server_name}} ayrımı bozulabilir. (2) {{nginx -t}} çıktısında {{"server_tokens" / "sendfile" / "gzip" directive is duplicate}} hatası görürseniz ilgili satır zaten Debian 13’ün ana {{/etc/nginx/nginx.conf}} dosyasında tanımlıdır; {{/etc/nginx/conf.d/99-rockpis-512mb.conf}} içinden o satırı kaldırıp yukarıdaki çakışmasız içeriği kullanın. (3) Nginx bloğuna kesinlikle {{return 301 https://...}} eklemeyin (HTTP → HTTPS yönlendirmesi Bölüm 14’te Cloudflare kenarında yapılır).'
          }
        ]
      },
      {
        id: 'cloudflared-kurulum',
        title: '13. Debian 13\'te Resmi Depodan cloudflared Kurulumu',
        blocks: [
          {
            type: 'p',
            text: 'Debian 13 ({{trixie}}) üzerinde {{apt-key}} kullanmadan, anahtarı yalnızca ilgili depoya yetkilendiren {{Signed-By}} ve deb822 biçimli {{.sources}} dosyasıyla resmi {{cloudflared}} paketini kurun:'
          },
          {
            type: 'code',
            label: 'Resmi Cloudflare APT deposu (deb822) ve cloudflared kurulumu (Sunucu)',
            lang: 'bash',
            content: [
              'sudo mkdir -p --mode=0755 /usr/share/keyrings',
              'curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /usr/share/keyrings/cloudflare-main.gpg >/dev/null',
              'sudo tee /etc/apt/sources.list.d/cloudflared.sources >/dev/null <<\'EOF\'',
              'Types: deb',
              'URIs: https://pkg.cloudflare.com/cloudflared',
              'Suites: any',
              'Components: main',
              'Signed-By: /usr/share/keyrings/cloudflare-main.gpg',
              'EOF',
              'sudo apt update && sudo apt install -y cloudflared',
              'cloudflared --version'
            ].join('\n')
          }
        ]
      },
      {
        id: 'tunel',
        title: '14. Cloudflared Tüneli, Çoklu Alan Adı Ingress, HTTPS ve Kalıcı Servis',
        blocks: [
          {
            type: 'note',
            tone: 'warn',
            text: '**Yer tutucu uyarısı:** {{TUNEL_UUID}} değeri oluşturduğunuz tünele özel uzun kimliktir (ör. {{ebfd1a75-92ca-4535-...}}). Komutlara asla köşeli parantezle {{<TUNEL_UUID>}} yazmayın; Bash {{<}} işaretini dosya yönlendirmesi sanıp {{-bash: TUNEL_UUID: No such file or directory}} hatası verir. Aşağıdaki komutlar gerçek kimliği {{~/.cloudflared/*.json}} dosyasından güvenle okur.'
          },
          {
            type: 'code',
            label: '1) Oturum açma, tünel oluşturma ve gerçek UUID ile kimlik kilitleme (Sunucu)',
            lang: 'bash',
            content: [
              'cloudflared tunnel login',
              'cloudflared tunnel create ' + tunnelName,
              '# Oluşan tünelin gerçek kimliğini görün ve TUNEL_UUID değişkenine alın:',
              'cloudflared tunnel list',
              'ls -la ~/.cloudflared/*.json',
              'TUNEL_UUID=$(basename "$(ls -1t ~/.cloudflared/*.json | head -n1)" .json)',
              'echo "Aktif TUNEL_UUID: $TUNEL_UUID"',
              'sudo mkdir -p /etc/cloudflared',
              'sudo cp ~/.cloudflared/"$TUNEL_UUID".json /etc/cloudflared/',
              'sudo chown root:root /etc/cloudflared/"$TUNEL_UUID".json',
              'sudo chmod 600 /etc/cloudflared/"$TUNEL_UUID".json'
            ].join('\n')
          },
          {
            type: 'code',
            label: '2) /etc/cloudflared/config.yml oluşturma (Çoklu alan adı ingress — Sunucu)',
            lang: 'bash',
            content: [
              'sudo tee /etc/cloudflared/config.yml >/dev/null <<EOF',
              'tunnel: $TUNEL_UUID',
              'credentials-file: /etc/cloudflared/$TUNEL_UUID.json',
              '',
              'ingress:',
              '  - hostname: ' + domain,
              '    service: http://127.0.0.1:80',
              '  - hostname: ' + www,
              '    service: http://127.0.0.1:80',
              '  - service: http_status:404',
              'EOF'
            ].join('\n')
          },
          {
            type: 'code',
            label: '3) DNS yönlendirme, 512 MB RAM drop-in ve systemd servisi (Sunucu)',
            lang: 'bash',
            content: [
              '# Alan adında önceden A/AAAA/CNAME kaydı varsa code: 1003 almamak için --overwrite-dns kullanın:',
              'cloudflared tunnel route dns --overwrite-dns ' + tunnelName + ' ' + domain,
              'cloudflared tunnel route dns --overwrite-dns ' + tunnelName + ' ' + www,
              'sudo cloudflared tunnel --config /etc/cloudflared/config.yml ingress validate',
              'sudo cloudflared service install',
              'sudo mkdir -p /etc/systemd/system/cloudflared.service.d',
              'sudo tee /etc/systemd/system/cloudflared.service.d/512mb-limit.conf >/dev/null <<\'EOF\'',
              '[Service]',
              'Environment="GOMEMLIMIT=96MiB"',
              'Environment="GOGC=50"',
              'MemoryHigh=112M',
              'MemoryMax=140M',
              'MemorySwapMax=64M',
              'TasksMax=64',
              'Nice=5',
              'EOF',
              'sudo systemctl daemon-reload',
              'sudo systemctl enable --now cloudflared',
              'sudo systemctl status cloudflared --no-pager'
            ].join('\n')
          },
          {
            type: 'step',
            title: 'Aynı sunucuda 2. veya ek alan adı ekleme (Tek tünel paylaşımı ve cert.pem tuzağı)'
          },
          {
            type: 'note',
            tone: 'warn',
            text: '**Çoklu site ve {{cert.pem}} uyarısı:** (1) 512 MB RAM sunucuda ikinci bir site için yeni tünel/servis açmayın ve mevcut {{/etc/cloudflared/config.yml}} dosyasını yeni tünel UUID’siyle **ezmeyin**; aksi halde ilk site **Error 1033 / 530** ile yayından düşer. Tek bir aktif tünel birden fazla Cloudflare alan adına aynı anda hizmet verir. (2) {{cloudflared tunnel login}} ile alınan {{~/.cloudflared/cert.pem}} yalnızca **tek bir alan adına (zone)** yetkilidir; eski {{cert.pem}} dururken başka alan adı için {{route dns}} çalıştırırsanız {{cloudflared}} yeni alan adını eski bölgenin alt alan adı sanıp {{<yeni-alan>.<eski-alan>}} şeklinde yanlış CNAME kaydı oluşturur.'
          },
          {
            type: 'code',
            label: 'Mevcut tek tünele ek alan adı bağlama (Yer tutucusuz, cert.pem yenilemeli — Sunucu)',
            lang: 'bash',
            content: [
              '# 1) Mevcut /etc/cloudflared/config.yml içindeki ingress: listesine ' + domain + ' ve ' + www + ' satırlarını',
              '#    eski siteleri SİLMEDEN ekleyin, ardından doğrulayıp servisi yenileyin:',
              'sudo cloudflared tunnel --config /etc/cloudflared/config.yml ingress validate',
              'sudo systemctl restart cloudflared',
              '# 2) CLI ile route dns kullanacaksanız önce eski cert.pem dosyasını yedekleyip yeni alan adını seçerek oturum açın:',
              'mv ~/.cloudflared/cert.pem ~/.cloudflared/cert-yedek.pem',
              'cloudflared tunnel login',
              '# 3) Köşeli parantez (<...>) yazmadan aktif tünel UUID değerini config.yml içinden otomatik okuyup DNS ekleyin:',
              'MEVCUT_TUNEL_UUID=$(awk \'/^tunnel:/ {gsub(/["\\x27\\r]/, "", $2); print $2; exit}\' /etc/cloudflared/config.yml)',
              'echo "Aktif Tünel UUID: $MEVCUT_TUNEL_UUID"',
              '[ -n "$MEVCUT_TUNEL_UUID" ] && cloudflared tunnel route dns --overwrite-dns "$MEVCUT_TUNEL_UUID" ' + domain,
              '[ -n "$MEVCUT_TUNEL_UUID" ] && cloudflared tunnel route dns --overwrite-dns "$MEVCUT_TUNEL_UUID" ' + www
            ].join('\n')
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**Alternatif (Panelden manuel — {{cert.pem}} değiştirmeden):** Cloudflare panelinde yeni alan adınızın **DNS → Records** ekranında {{@}} ve {{www}} için **Type: CNAME**, **Target: {{<MEVCUT_TUNEL_UUID>.cfargotunnel.com}}** ve **Proxied (Turuncu Bulut)** olarak iki kayıt ekleyebilirsiniz.',
              '**Mavi (i) "CNAME flattening" bildirimi hata değildir:** Kök alan adı ({{' + domain + '}}) satırında Cloudflare’in gösterdiği *"CNAME records normally can not be on the zone apex. We use CNAME flattening to make it possible."* mesajı tamamen normal ve beklenen Tunnel davranışıdır. Sunucuda e-posta çalıştırmıyorsanız olası turuncu {{MX}} uyarısı da web sitenizi etkilemez.',
              '**Yanlış DNS kaydı ve fazladan tünel temizliği:** Önceden eski {{cert.pem}} ile {{' + domain + '.<eski-alan>}} şeklinde yanlış bir CNAME oluştuysa eski alan adının Cloudflare **DNS → Records** ekranından silin; kullanılmayan fazladan tünel açtıysanız {{cloudflared tunnel delete <gereksiz-tunel>}} ile kaldırın.'
            ]
          },
          {
            type: 'step',
            title: 'HTTP isteklerini otomatik HTTPS’ye yönlendirme (Cloudflare kenarı)'
          },
          {
            type: 'list',
            ordered: true,
            items: [
              'Cloudflare panelinde **' + domain + '** alan adınızı açın ve sol menüden **SSL/TLS → Edge Certificates** sayfasına girin.',
              '**Always Use HTTPS** anahtarını **Açık (ON)** yapın; hemen altındaki **Automatic HTTPS Rewrites** seçeneğini de **Açık (ON)** bırakabilirsiniz.',
              'Canonical ve {{sitemap.xml}} adreslerinin tekil {{https://' + domain + '/...}} altında birleşmesi için **Rules → Redirect Rules** altından {{www.' + domain + '}} → {{https://' + domain + '}} kalıcı **301** yönlendirmesi ekleyebilirsiniz.'
            ]
          },
          {
            type: 'note',
            tone: 'warn',
            text: '**Yönlendirme döngüsü uyarısı:** Yerel Nginx ({{127.0.0.1:80}}) yapılandırmasına **kesinlikle {{return 301 https://...}} eklemeyin!** {{cloudflared}} yerel Nginx’e HTTP üzerinden bağlandığı için Nginx’te HTTPS yönlendirmesi yapmak {{ERR_TOO_MANY_REDIRECTS}} sonsuz döngüsüne yol açar. HTTP → HTTPS yönlendirmesi yalnızca Cloudflare **SSL/TLS → Edge Certificates → Always Use HTTPS** üzerinden yapılmalıdır.'
          }
        ]
      },
      {
        id: 'edge-cache',
        title: '15. Edge Cache, Zero-JS Cloudflare Ayarları ve Otomatik Purge',
        blocks: [
          {
            type: 'p',
            text: 'Cloudflare varsayılan olarak HTML sayfalarını önbelleklemez ve Zero-JS sitemize harici betik enjekte eden bazı özelliklerle açık gelir. Ev internetinden yayın yaparken hem upload tüketimini sıfıra yakın tutmak hem de %100 Zero-JS bütünlüğünü korumak için şu iki adımı uygulayın:'
          },
          {
            type: 'step',
            title: '15.1. Zero-JS (No-JS) Uyumlu Cloudflare Ayarları (Email Protection ve RUM Kapatma)'
          },
          {
            type: 'list',
            ordered: true,
            items: [
              '**Email Protection / Email Address Obfuscation → Kapalı (OFF):** Cloudflare varsayılan olarak HTML içindeki e-posta adreslerini {{/cdn-cgi/l/email-protection}} adresine çevirip {{email-decode.min.js}} betiğiyle tarayıcıda çözmeye çalışır. No-JS ({{script-src \'none\'}}) kuralımız nedeniyle {{iletisim.html}} e-posta bağlantısı *"Email Protection — You must enable Javascript"* hatasına düşer. Kapatmak için Cloudflare panelinde üst arama çubuğuna ({{Ctrl+K}} / {{⌘K}}) {{Email Address Obfuscation}} yazın veya sol menüden **Security → Settings** (bazı hesaplarda **WAF → Settings** → *Client-side abuse*, eski arayüzde **Scrape Shield**) ekranına girip **Email Address Obfuscation** anahtarını **Kapalı (OFF)** yapın.',
              '**Cloudflare RUM (Real User Monitoring / Web Analytics) → Kapalı (OFF) [No-JS Kuralı]:** Cloudflare RUM açık bırakıldığında her HTML sayfasının sonuna harici {{static.cloudflareinsights.com/beacon.min.js}} betiği otomatik enjekte edilir; bu hem **%100 Zero-JS / No-JS** kuralımızı ihlal eder hem de Nginx {{script-src \'none\'}} CSP başlığı nedeniyle tarayıcı konsolunda CSP hatası üretir. Kapatmak için: (1) Hesap sol menüsünden **Analytics & Logs → Web Analytics → Manage site** ekranında **' + domain + '** için **Disable automatic setup** (otomatik JS enjeksiyonunu kapat) seçin veya siteyi Web Analytics’ten kaldırın; (2) Alan adı içinde **Speed → Observatory** / **Speed → Settings** (veya {{Ctrl+K}} → {{RUM}}) altında **Real User Monitoring (RUM)** kapalı olsun.',
              '**Rocket Loader → Kapalı (OFF):** Sol menüden **Speed → Optimization → Content Optimization** altında **Rocket Loader** kapalı olsun.',
              '**Değişiklik sonrası önbelleği temizleyin (Zorunlu):** Email Protection ve RUM kapatıldıktan hemen sonra editörden **Çıktı & Yayın → Önbelleği Şimdi Temizle** (veya Cloudflare panelinden **Caching → Configuration → Purge Everything**) çalıştırın; aksi halde kenar önbelleğindeki eski HTML’de {{/cdn-cgi/l/email-protection}} veya {{beacon.min.js}} kalıntısı görünmeye devam eder.'
            ]
          },
          {
            type: 'step',
            title: '15.2. Upload Tüketimini Sıfıra Yakın Tutma (Cache Rules & API Token)'
          },
          {
            type: 'list',
            ordered: true,
            items: [
              '**Cache Rules → Create rule:** {{All incoming requests}} için **Cache eligibility: Eligible for cache** seçin.',
              '**Edge TTL:** {{Ignore cache-control header and use this TTL}} seçeneğini **1 day** veya **1 week** yapın; **Browser TTL** ayarını {{Respect origin TTL}} bırakıp **Deploy** deyin.',
              '**En az ayrıcalıklı API Token:** Cloudflare **My Profile → API Tokens → Create Token** ekranında **Policies → Start from scratch (Custom) → Start with a Zone policy** yolundan yalnızca **Cache Purge → Purge** izni taşıyan ve sadece {{' + domain + '}} bölgesine sınırlı token oluşturup editörün **Hassas Bilgiler** sayfasından {{otomasyon-ayarlari.yerel.json}} dosyanıza enjekte edin ({{sensitive.cloudflare.zoneId}} + {{sensitive.cloudflare.apiToken}}).',
              '**Otomatik temizleme:** Artık editörde **Yayınla** veya {{./yayinla.sh}} çalıştırdığınızda (ya da **Çıktı & Yayın → Önbelleği Şimdi Temizle** düğmesine bastığınızda) **Purge Everything** otomatik çalışır. **Son Hal Test** ise varsayılan olarak ({{autoPurgeOnExport: false}}) yalnızca yerel test üretir; canlı Cloudflare önbelleğine dokunmaz.'
            ]
          },
          {
            type: 'code',
            label: 'Kenar önbelleği (HIT) ve Zero-JS (Email Protection / RUM enjeksiyonsuz) doğrulaması',
            lang: 'bash',
            content: [
              'python3 cloudflare_purge.py --status',
              'curl -sI https://' + domain + '/ | grep -iE \'^(cf-cache-status|age|cache-control):\'',
              '# Canlı HTML\'de Email Protection veya RUM (beacon.min.js) enjeksiyonu olmadığını doğrula:',
              'curl -s https://' + domain + '/iletisim.html | grep -iE \'email-protection|email-decode|cloudflareinsights|beacon\\.min\\.js|<script\' || echo \'Zero-JS Temiz: Cloudflare JS enjeksiyonu yok\''
            ].join('\n')
          }
        ]
      },
      {
        id: 'dogrulama',
        title: '16. Canlı Doğrulama ve İleri Sorun Giderme',
        blocks: [
          {
            type: 'code',
            label: 'Yerel Nginx, HTTP->HTTPS yönlendirme, canlı HTTPS ve servis günlüğü doğrulaması',
            lang: 'bash',
            content: [
              'curl -I -H "Host: ' + domain + '" http://127.0.0.1',
              'curl -I http://' + domain,
              'curl -I https://' + domain,
              'curl -I https://' + www,
              'curl -s https://' + domain + '/robots.txt',
              'sudo journalctl -u cloudflared -n 50 --no-pager',
              'sudo tail -n 50 /var/log/nginx/' + logPrefix + '.error.log'
            ].join('\n')
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**502 Bad Gateway / Error 1033 / 530:** Tünel veya Nginx durmuştur ya da aynı sunucuya 2. site eklenirken {{/etc/cloudflared/config.yml}} başka bir tünel UUID’siyle ezilmiştir. {{sudo systemctl status cloudflared nginx}} çıktısını ve tüm sitelerin DNS kayıtlarının {{/etc/cloudflared/config.yml}} içindeki **aynı aktif tünele** yönlendiğini doğrulayın.',
              '**Cloudflare 404 yanıtı:** Alan adı {{/etc/cloudflared/config.yml}} içindeki {{ingress}} listesinde tanımlı değildir.',
              '**403 Forbidden:** Web kökü izinleri eksiktir; {{namei -l ' + webRoot + '/index.html}} ile yol izinlerini kontrol edin.',
              '**{{nginx -t}} → {{"server_tokens" / "sendfile" / "gzip" directive is duplicate}}:** Debian 13’ün ana {{/etc/nginx/nginx.conf}} dosyasındaki direktif {{/etc/nginx/conf.d/99-rockpis-512mb.conf}} içinde tekrarlanmıştır; Bölüm 12’deki çakışmasız içeriği yazıp tekrar test edin.',
              '**{{-bash: TUNEL_UUID: No such file or directory}} veya {{-bash: MEVCUT_TUNEL_UUID: No such file or directory}}:** Komutta köşeli parantezle {{<TUNEL_UUID>}} / {{<MEVCUT_TUNEL_UUID>}} bırakılmıştır; Bölüm 14’teki gibi dinamik {{$TUNEL_UUID}} veya {{awk}} ile okunan {{$MEVCUT_TUNEL_UUID}} değişkenini kullanın.',
              '**{{cloudflared tunnel route dns}} çıktısında {{<yeni-alan>.<eski-alan>}} yazıyor:** {{~/.cloudflared/cert.pem}} eski alan adına aittir. Eski {{cert.pem}} dosyasını yedekleyip yeni alan adını seçerek {{cloudflared tunnel login}} çalıştırın (veya Cloudflare panelinden manuel {{CNAME → <MEVCUT_TUNEL_UUID>.cfargotunnel.com}} ekleyin) ve eski alan adının DNS listesindeki yanlış kaydı silin.',
              '**Cloudflare DNS ekranında mavi (i) "CNAME flattening" uyarısı görünüyor:** Bu bir hata değildir; kök alan adında ({{' + domain + '}}) Tunnel CNAME kullanabilmek için Cloudflare’in standart ve doğru davranışıdır.',
              '**{{cloudflared tunnel route dns}} → {{code: 1003}} (record already exists):** Alan adında eski A/AAAA/CNAME kaydı vardır; komuta {{--overwrite-dns}} ekleyin veya Cloudflare **DNS → Records** ekranından eski kaydı silip yeniden çalıştırın.',
              '**{{iletisim.html}} e-posta bağlantısı "Email Protection / You must enable Javascript" açıyor:** Bölüm 15.1 uyarınca Cloudflare’de **Security → Settings** (veya {{Ctrl+K}} → {{Email Address Obfuscation}}) üzerinden **Email Address Obfuscation: OFF** yapın ve **Purge Everything** çalıştırın.',
              '**Tarayıcı konsolunda {{static.cloudflareinsights.com/beacon.min.js}} CSP engeli veya canlı HTML’de {{<script>}} görünüyor:** Cloudflare **Web Analytics / Real User Monitoring (RUM)** otomatik JS enjeksiyonu açıktır ve No-JS ({{script-src \'none\'}}) kuralıyla çakışır. Bölüm 15.1 uyarınca **Analytics & Logs → Web Analytics → Manage site → Disable automatic setup** ve **RUM: OFF** yapıp **Purge Everything** çalıştırın.',
              '**ERR_TOO_MANY_REDIRECTS (Sonsuz yönlendirme):** Yerel Nginx bloğuna {{return 301 https://...}} eklenmiş olabilir; Nginx’ten kaldırıp yalnızca Cloudflare **SSL/TLS → Edge Certificates → Always Use HTTPS** kullanın.',
              '**cf-cache-status: DYNAMIC:** Bölüm 15.2’deki Cache Rule kuralında **Eligible for cache** ve **Ignore cache-control header** seçeneklerinin etkinleştirildiğini doğrulayın.'
            ]
          }
        ]
      },
      {
        id: 'github-sync',
        title: '17. Sunucu ve Yerelden GitHub\'a Sürüm Numaralı Otomatik Senkronizasyon',
        blocks: [
          {
            type: 'p',
            text: 'Hem bilgisayarınızdaki editörde **Yayınla** düğmesine bastığınızda ({{public.githubSync.mode: "project"}}) hem de isteğe bağlı olarak Debian 13 sunucudaki {{' + webRoot + '}} klasörü güncellendiğinde ({{GITHUB_SYNC_MODE=static-site}}), herkese açık GitHub deposu (**' + repoUrl + '**) sıfır gizli bilgi sızıntısıyla otomatik güncellenir.'
          },
          {
            type: 'note',
            tone: 'info',
            text: '**Şeffaflık ve güvenlik garantisi:** {{automation_config.py}}, {{github_sync.py}}, {{publish_pipeline.py}}, {{changelog_manager.py}}, {{github_repo_bridge.py}} ve {{sync_security.py}} birlikte çalışır. Yerel geliştirmede ({{project}} modu, {{main}} dalı) çift {{.git}} çatışmasını önleyen tek kaynak kök {{.git}} stratejisi, otomatik {{vX.Y.Z}} semantik etiketleme ve taşınabilir {{.githooks/}} ({{python3 github_repo_bridge.py --install-hooks}}) kullanılır; Debian 13 sunucudaki {{static-site}} modunda ise izole çalışma deposu ({{site-github-sync@.path}} hem {{html/}} hem {{html/assets/}} dizinlerini izler) ve Tek Yazıcı Kuralı gereği ayrı {{static-site}} dalı korunur. {{otomasyon-ayarlari.yerel.json}}, {{.env}}, API anahtarları, SSH özel anahtarları, çerez/oturum dosyaları ve parolalar çok katmanlı güvenlik kapısıyla ({{.gitignore}} + {{.githooks/{pre-commit,commit-msg,pre-push}}} + çalışma zamanı sır parmak izi tarayıcı) kesin olarak dışlanır.'
          },
          {
            type: 'step',
            title: 'İlk push notları: PAT Workflow izni ve GitHub Dil Yüzdelik Çubuğu'
          },
          {
            type: 'list',
            ordered: false,
            items: [
              '**Fine-Grained PAT {{without \'workflow\' scope}} hatası:** Depo {{.github/workflows/ci.yml}} ve {{release.yml}} dosyalarını içerdiğinden ilk tam kapsamlı gönderimde (ve iş akışı dosyaları değiştiğinde) GitHub PAT üzerinde **Contents → Read and write** yanında **Workflows → Read and write** izni de açık olmalıdır.',
              '**GitHub "Languages" (yazılım dilleri) yüzdelik çubuğu hemen görünmüyorsa:** İlk yükleme sonrası GitHub’ın **Linguist** dil analizi arka planda asenkron çalışır ve yüzdelik çubuk genellikle **1–5 dakika** içinde sayfayı yenilediğinizde görünür. Ayrıca {{.gitattributes}} içindeki {{son-hal/** linguist-generated=true}} kuralı, derlenen statik çıktıların depo dil oranını yapay olarak şişirmemesi için bilinçli olarak tanımlıdır.'
            ]
          },
          {
            type: 'step',
            title: 'Debian 13 sunucuda (isteğe bağlı) systemd otomatik izleyici kurulumu'
          },
          {
            type: 'p',
            text: 'Yerel bilgisayarınızdaki editörden **Yayınla** kullanıyorsanız bu adım zorunlu değildir; kurmak isterseniz {{deploy/debian13/kurulum-github-sync.sh}} betiği yerel depodadır (sunucuya {{scp}} ile kopyalayıp veya depoyu klonlayıp çalıştırın):'
          },
          {
            type: 'code',
            label: 'Debian 13 sunucu kurulumu ve 0600 ed25519 Deploy Key üretimi (Sunucu)',
            lang: 'bash',
            content: [
              'sudo bash deploy/debian13/kurulum-github-sync.sh ' + domain + ' yayinci',
              'sudo cat /etc/static-sites/' + domain + '/github_deploy_ed25519.pub'
            ].join('\n')
          },
          {
            type: 'list',
            ordered: true,
            items: [
              'GitHub deponuzda **Settings → Deploy keys → Add deploy key** yolunu açın, {{github_deploy_ed25519.pub}} açık anahtarını yapıştırıp **Allow write access** kutucuğunu işaretleyin ({{kurulum-github-sync.sh}} resmi GitHub SHA256 parmak izlerini fail-closed doğrular ve alan adına özel {{override.conf}} drop-in oluşturur).',
              'Sunucuda {{/etc/static-sites/' + domain + '/github-sync.env}} dosyasında {{GITHUB_SYNC_ENABLED=true}}, {{GITHUB_SYNC_BRANCH=static-site}} (yerel editörün {{main}} dalıyla çakışmayı önlemek için ayrı dal), {{GITHUB_SYNC_REMOTE_URL=git@github.com:anonym-human/' + domain + '.git}} ve {{GITHUB_PUBLIC_REPO_URL=' + repoUrl + '}} değerlerini kaydedin.',
              'Aşağıdaki komutlarla güvenlik denetimini, yerel API durumunu ve senkron ayrıntısını doğrulayın:'
            ]
          },
          {
            type: 'code',
            label: 'Güvenlik, değişiklik günlüğü ve GitHub senkron doğrulaması',
            lang: 'bash',
            content: [
              'python3 github_sync.py --audit-security',
              'python3 changelog_manager.py verify',
              'python3 publish_pipeline.py --status',
              'curl -s http://127.0.0.1:8766/api/github-sync/status | python3 -m json.tool'
            ].join('\n')
          }
        ]
      }
    ];
  }

  KS.guides.buildPublishGuideContext = buildPublishGuideContext;
  KS.guides.buildPublishGuideSections = buildPublishGuideSections;
});
