/**
 * @fileoverview Karapürçek Mahallesi Statik Site Editörü için kapsamlı kullanım,
 * güvenli otomasyon yapılandırması (`otomasyon-ayarlari.json` + `otomasyon-ayarlari.yerel.json`),
 * "Hassas Bilgiler" sayfası güvenli enjeksiyonu, kalıcı kent dosyası, yerel SEO, tek tıkla tam
 * otomatik "Yayınla" (Sunucu + GitHub) ve 512 MB RAM Debian 13 (Trixie)
 * Nginx + Cloudflared + Cloudflare Edge Cache kurulum kılavuzunu üretir (`V9.9.0`).
 *
 * Bu modül yalnızca editör arayüz katmanında çalışır; üretilen ve dışa aktarılan
 * Zero-JS statik site dosyalarına kesinlikle sızmaz. Açık kaynak (GNU GPL v3.0)
 * ilkeleri gereği başka mahalle ve yurttaş topluluklarınca kendi alan adlarına
 * doğrudan uyarlanabilir.
 */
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

    const editorVersion = (KS.config && KS.config.EDITOR_VERSION) || 'V9.9.0';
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
              '**Yerel sunucuyla açın:** Proje klasöründe {{python3 baslat.py}} komutunu çalıştırın (ek paket gerektirmez). Editör tarayıcınızda otomatik açılır ve {{kayıtlar/}} klasörü ile tek tık **Yayınla** hattı hazır olur.',
              '**İçeriği güncelleyin:** Sol paneldeki **Platform**, **Dosyalar**, **Etkinlikler**, **Haberler**, **Hakkında** ve **İletişim** sekmelerinde düzenleme yapın; sağdaki **Canlı Önizleme** çubuğundan Masaüstü / Tablet / Mobil görünümlerini ve **Açık Kayıt Özeti** sayılarını anlık doğrulayın.',
              '**Verinizi kaydedin:** {{Ctrl+S}} (**Editörü Kaydet**) ile {{kayıtlar/}} klasörüne hafif JSON anlık kaydı alın; uzun vadeli arşiv için **Kayıt & Yedek → JSON Yedek İndir** düğmesini kullanın.',
              '**Tek tıkla yayınlayın:** Sol paneldeki **Hassas Bilgiler** sayfasından erişim bilgilerinizi bir kez **Bilgileri enjekte et** ile yerel {{otomasyon-ayarlari.yerel.json}} dosyasına güvenle aktarın ve üst çubuktaki **Yayınla** düğmesine basın. Sistem manuel komut veya form beklemeden sızıntı kapısını çalıştırır, Zero-JS siteyi derler, sunucuya yükler, Cloudflare önbelleğini temizler ve sürüm numaralı güncelleme yorumuyla GitHub’a gönderir (ayrıntılar Bölüm 2, Bölüm 3 ve Bölüm 4’te).',
              '**İsteğe bağlı yerel test veya .zip:** Yalnızca bilgisayarınızda kontrol etmek için **Son Hal Test** ({{son-hal/index.html}}), kendi Debian 13 sunucunuza arşivle aktarmak veya yedeklemek için **Siteyi İndir (.zip)** düğmesini kullanabilirsiniz.'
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
              'haberler.html                 -> Karapürçek Mahallesi haberleri (tek sütun dikey akış)',
              '<haber-slug>.html             -> Her haber için bağımsız detay ve medya sayfası',
              'hakkinda.html                 -> Hakkında, İlkeler, Sitenin Kaynak Kodu (GitHub) ve ekosistem',
              'iletisim.html                 -> Doğrudan WhatsApp, Telegram, Signal ve e-posta kanalları',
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
              '**{{otomasyon-ayarlari.json}} (GitHub ile senkronize edilen ana dosya):** Alan adı, mahalle başlığı, yayın URL’si, çıktı dizini ({{son-hal}}), GitHub depo/dal/yazar bilgileri, değişiklik günlüğü rotasyon eşiği ve yayın seçenekleri gibi **hassas olmayan (`public`)** tüm ayarları taşır. Bu dosyadaki {{sensitive}} bölümü yalnızca alan şemasını gösterir ve **daima boş ({{""}})** kalır.',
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
              '**Hassas Olmayan Alanlar ({{public}} — GitHub’da paylaşılır):** {{site.domain}} (alan adı, örn. {{' + domain + '}}), {{site.title}} (platform başlığı), {{site.publicUrl}} (canlı HTTPS adresi), {{site.outputDir}} (statik çıktı klasörü: {{son-hal}}), {{site.editorMaxRequestMb}} (512 MB RAM sunucu sınırı), {{serverDeploy.method}} ({{auto}} / {{ssh_rsync}} / {{http_agent}} / {{local_copy}} / {{none}}), {{serverDeploy.sshUser}}, {{serverDeploy.sshPort}}, {{serverDeploy.webRoot}}, {{cloudflare.autoPurgeOnExport}}, {{cloudflare.purgeOnPublish}}, {{githubSync.enabled}}, {{githubSync.mode}} ({{project}} veya {{static-site}}), {{githubSync.remoteUrl}}, {{githubSync.publicRepoUrl}}, {{githubSync.branch}}, {{githubSync.gitAuthorName}}, {{githubSync.gitAuthorEmail}}, {{githubSync.changelogFile}} ({{DEGISIKLIKLER.md}}), {{publishOptions.syncPublicConfigOnPublish}} ve {{publishOptions.requireSecretGuard}}.',
              '**Hassas Alanlar ({{sensitive}} — Yalnızca {{otomasyon-ayarlari.yerel.json}} içinde doldurulur):** {{serverDeploy.sshHost}} (sunucu IP veya SSH adresi), {{serverDeploy.sshKeyPath}} (proje dışı 0600 SSH özel anahtarı), {{serverDeploy.sshKnownHosts}}, {{serverDeploy.agentUrl}} (isteğe bağlı özel HTTPS deploy uç noktası), {{serverDeploy.deployToken}} (deploy belirteci), {{serverDeploy.localWebRoot}} (yerel sunucu dizini), {{cloudflare.zoneId}} (Cloudflare Zone ID), {{cloudflare.apiToken}} (yalnızca *Zone → Cache Purge → Purge* izinli token), {{githubSync.token}} (tek depo yetkili Fine-Grained GitHub PAT), {{githubSync.sshKeyPath}} ve {{githubSync.sshKnownHosts}}.'
            ]
          },
          {
            type: 'step',
            title: 'Hassas bilgileri kaydetme ve "Yayınla" ile tek tıkla çalıştırma'
          },
          {
            type: 'list',
            ordered: true,
            items: [
              '**Yerel dosyayı açın:** {{python3 baslat.py}} çalıştırdığınızda proje kökünde {{otomasyon-ayarlari.yerel.json}} yoksa otomatik oluşturulur (elle oluşturmak için: {{python3 automation_config.py --init}}).',
              '**Yalnızca kullandığınız kanalları doldurup enjekte edin:** Elle JSON düzenlemekle uğraşmadan editörün sol panelindeki **Hassas Bilgiler** sekmesini açıp ilgili alanları maskeli kutulara girin ve **Bilgileri enjekte et** düğmesine basın (ayrıntılar Bölüm 3’te). İsterseniz {{public}} altındaki hassas olmayan ayarları metin düzenleyicinizle aynı yerel dosyada düzenleyebilirsiniz.',
              '**Önce güvenli deneme yapın (önerilir):** Editörde **Çıktı & Yayın → Ayarları Doğrula (Deneme / Dry-Run)** düğmesine basın (veya terminalde {{python3 publish_pipeline.py --dry-run}} çalıştırın). Canlı sunucuya ve GitHub’a dokunmadan güvenlik kapısı, Zero-JS uyumu ve eksik alanlar denetlenir.',
              '**Tek tıkla yayınlayın:** Üst çubuktaki **Yayınla** düğmesine basın. Otomasyon başka parola veya form sormadan gizli bilgileri {{otomasyon-ayarlari.yerel.json}} içinden güvenle okur, {{public}} değişikliklerinizi arındırarak {{otomasyon-ayarlari.json}} dosyasına eşitler ve tüm yayın adımlarını tamamlar.'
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
              '**Yalnızca güncellemek istediğiniz alanları doldurun:** Güvenlik gereği kayıtlı değerler sunucudan tarayıcıya geri gönderilmez; her alanın yanında yalnızca **Kayıtlı • Yerel (0600)**, **Kayıtlı • Ortam (env)** veya **Boş** rozeti görünür. Boş bıraktığınız kutular mevcut kayıtları kesinlikle silmez. Daha önce kaydedilmiş bir alanı kaldırmak isterseniz altındaki **Kayıtlı değeri temizle (boşalt)** kutucuğunu işaretleyebilirsiniz.',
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
            text: 'Bölüm 2–3’teki **Hassas Bilgiler** enjeksiyonunu tamamlayıp üst çubuktaki **Yayınla** düğmesine (veya **Çıktı & Yayın → Tek Tıkla Yayınla**) bastığınızda manuel terminal komutu, el ile sürüm numarası girme veya commit mesajı yazma zahmeti olmadan 5 aşama arka arkaya ve şeffaf biçimde çalışır:'
          },
          {
            type: 'list',
            ordered: true,
            items: [
              '**0. Yapılandırma Doğrulama, Arındırılmış Senkron ve Sızıntı Kapısı:** {{otomasyon-ayarlari.yerel.json}} içindeki hassas olmayan ({{public}}) ayarlar arındırılıp {{otomasyon-ayarlari.json}} dosyasına eşitlenir; tüm çalışma dizini ve Git indeksi sır sızıntısına karşı taranır (ihlal varsa yayın {{***}} maskeli uyarıyla anında durdurulur).',
              '**1. Doğrulama ve Zero-JS Derleme:** Tüm haber özetlerinin 300 karakter sınırı ve kalıcı URL (slug) tekilliği denetlenir; statik site {{son-hal/}} klasörüne atomik olarak yazılır, eski/yetim dosyalar temizlenir ve Python {{HTMLParser}} + sızıntı kapısıyla Zero-JS ve sıfır-sır denetimi yapılır.',
              '**2. Otomatik Sunucu Yüklemesi:** {{otomasyon-ayarlari.yerel.json}} (veya geriye dönük uyumlu {{.env}}) içinde tanımlı sunucu hedefinize (**SSH/rsync**, **HTTPS deploy-agent** veya **yerel web kökü**) silinen dosyalar da doğru yansıtılacak şekilde ({{--delete}}) otomatik aktarılır.',
              '**3. Otomatik Cloudflare Önbellek Temizleme:** {{sensitive.cloudflare.zoneId}} ve {{sensitive.cloudflare.apiToken}} tanımlıysa **Purge Everything** otomatik tetiklenir; ziyaretçiler güncel sayfayı beklemeden görür.',
              '**4. Sürüm Numaralı, Semantik Etiketli ve Yorumlu Otomatik GitHub Yüklemesi:** Sistem {{project}} modunda doğrudan tek kaynak kök {{.git}} deposunu kullanarak değişen dosyaları, yeni eklenen/güncellenen/kaldırılan kalıcı kent dosyalarının başlıklarını ve temel sayfa değişikliklerini okur. Bekleyen günlük kaydı yoksa semantik sürümü otomatik bir artırır (örn. {{V9.10.0 → V9.10.1}}), {{DEGISIKLIKLER.md}} dosyasını günceller (100 KB eşiğinde {{Arşiv/Değişiklikler/}} klasörüne atomik döndürür), **{{VX.Y.Z — <değişiklik özeti>}}** tek atomik commit\'i ile GitHub\'a gönderir ve push başarılı olduktan sonra açıklamalı **{{vX.Y.Z}}** semantik Git etiketini otomatik oluşturup aktarır.'
            ]
          },
          {
            type: 'note',
            tone: 'info',
            text: '**Sıfır angarya notu:** **Çıktı & Yayın** sekmesindeki *İsteğe Bağlı Kısa Yayın Notu* kutusunu doldurmak zorunda değilsiniz. Hiçbir şey yazmadan doğrudan üst çubuktaki **Yayınla** düğmesine bastığınızda sürüm numarası ve anlaşılır Türkçe değişiklik özeti gerçek dosya farkından kendiliğinden üretilir. Çift tıklama koruması sayesinde işlem bitmeden ikinci kez tetiklenmez; canlı aşama durumu önizleme üst çubuğunda gösterilir.'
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
              '**GitHub Yetki Gerekli (auth_required):** GitHub’a yazma izni veren {{sensitive.githubSync.token}} veya 0600 {{sshKeyPath}} eksik ya da süresi dolmuştur. Push başarısız olduğunda otomatik artırılan sürüm ve yerel commit **temiz biçimde geri alınır**, depo kirlenmez.',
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
              '**Arşiv Kodu ve Kalıcı Slug:** Her dosyaya sıradaki kodu verin (örn. {{KPM-05}}). **URL Kökü (Slug)** alanı Türkçe karakterlerden arındırılmış kalıcı adres üretir (örn. {{karapurcek-icme-suyu-hatti.html}}). Yayına aldıktan sonra dışarıda paylaşılan bağlantıların kırılmaması için slug’ı değiştirmeyin.',
              '**Tek Kelimelik Kategori ve Durum Tonu:** Kategori tek kelime olmalıdır ({{Ulaşım}}, {{Demografi}}, {{Sağlık}}, {{Altyapı}}, {{Çevre}}, {{İmar}}, {{Eğitim}}, {{Güvenlik}}, {{Sosyal}}, {{Genel}}). Durum etiketiyle birlikte uygun renk tonunu seçin: acil/iptal için **Uyarı (alert)**, gecikme için **Gecikme (warning)**, resmî istatistik için **Resmî Veri (official)**, aktif süreç için **Aktif (active)**, arşivlenen/kapanan dosya için **Arşiv (neutral)**.',
              '**Sorumlu Kurum ve Doğrulanabilir Kanıt:** Yalnızca doğrulanabilir verilere yer verin. Sorumlu kamu kurumunu (örn. *T.C. Ulaştırma ve Altyapı Bakanlığı*, *EGO Genel Müdürlüğü*, *Altındağ Belediyesi*) ve mümkünse kamuya açık resmî {{https://...}} kaynak/kanıt bağlantısını mutlaka ekleyin.',
              '**Çözüm Önerisi ve İlerleme Durumu:** Sorunu yalnızca şikâyet etmekle kalmayın; **Çözüm Önerisi** alanına yapıcı ve ölçülebilir hedefler ({{- }} maddeli liste veya {{## }} alt başlıklarla), **İlerleme Durumu** alanına ise mevcut fiili aşamayı yazın.',
              '**Veri Vurgu Kutuları (keyMetrics) ve Süreç Kronolojisi (timeline):** Önemli sayıları (örn. *85.305 nüfus*, *10 km metro hattı*) gösterge olarak ekleyin. Her yeni gelişmeyi (resmî açıklama, TBMM soru önergesi, muhtarlık dilekçesi, ihale/açılış tarihi) tarihli olarak **Kronolojik Güncelleme Günlüğü**ne kaydedin; her kayıt kendi kalıcı {{#kayit-<id>}} çapasıyla sıralanır.'
            ]
          },
          {
            type: 'note',
            tone: 'warn',
            text: '**Arşivleme ve Açık Kayıt Özeti kuralı:** Çözüme kavuşan veya kapanan bir kent sorununu silmeyin; kamusal hafızayı ve paylaşılan URL’yi korumak için durum etiketini *Tamamlandı / Arşivlendi* ({{neutral}}) yapıp kronolojiye kapanış kaydı ekleyin. Ana sayfadaki **Açık Kayıt Özeti** sayıları (dosya, kronoloji kaydı, aktivite ve son güncelleme tarihi) yalnızca **Dosyalar** ve **Etkinlikler** verilerinden otomatik hesaplanır.'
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
              '**Otobüs Saha Gözlemleri ({{otobus-saha-gozlemleri.html}}):** Kapalı üçüncü taraf form/bulut gözetimi olmadan tamamen **çevrimdışı, açık kaynak CSV / TSV dosya yükleme veya metin yapıştırma** ile çalışır. İçe aktarma sırasında e-posta, telefon, 11 haneli T.C. kimlik numarası ve adres sütunları/metinleri **otomatik olarak filtrelenir ve maskelenir**; yalnızca anonimleştirilmiş hat/durak/saat/gözlem kayıtları statik HTML’ye gömülür.',
              '**Ortak Dilekçe Başvurusu ({{ortak-dilekce-basvurusu.html}}):** Yurttaşların tek tıkla seçip kopyalayabileceği Zero-JS taslak dilekçe metnini, resmî kurum başvuru kanallarını (CİMER, Başkent 153 / Mavi Masa, EGO, Altındağ Belediyesi) ve çoklu bireysel başvurunun idari etkisini düzenleyebilirsiniz.',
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
              '**Doğrulanabilir Kaynak ve Dosya Bağı:** Haber detayında kaynak kuruluşu, doğrulanabilir {{https://}} kaynağını ve ilgili kalıcı kent dosyasını seçerek güçlü iç bağlantı (internal linking) oluşturun.'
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
              '**Hakkında ({{hakkinda.html}}):** Platform tanıtımını, açık kaynak GitHub depo adresini ({{' + repoUrl + '}}) ve isteğe bağlı **Bağlantılı Ekosistem** anahtarını yönetir.',
              '**İletişim ({{iletisim.html}}):** İzleyicisiz ve Zero-JS olarak WhatsApp, Telegram, Signal bağlantıları ile doğrudan e-posta ({{mailto:}}) adresini ve yurttaş rehber ilkelerini düzenler.',
              '**Görünüm:** Dışa aktarılan tek aydınlık (Açık Matbaa, Dark Reader uyumlu) statik site için 4 WCAG AA/AAA vurgu paletinden birini ve okuma boyutunu (16px / 18px) seçmenizi sağlar.',
              '**Kayıt & Yedek:** {{kayıtlar/}} klasöründeki zaman damgalı geçmiş kayıtları geri yükleyebilir, taşınabilir {{karapurcek_mahallesi_yedek.json}} yedeği alıp başka bilgisayara aktarabilirsiniz.'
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
              '**Güncelleme tarayıcıda görünmüyor (önbellek):** {{Ctrl+Shift+R}} (Mac\'te {{Cmd+Shift+R}}) ile zorla yenileyin; Cloudflare kullanıyorsanız **Çıktı & Yayın → Önbelleği Şimdi Temizle** düğmesini çalıştırın.'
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
              '**Debian 13 (Trixie)** kurulu sunucu ve SSH bağlantısı (örnek komutlarda {{sudo}} yetkili {{yayinci}} kullanıcısı ve {{SUNUCU_IP}}).',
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
            text: 'Aynı sunucuda barındırılan diğer alan adlarının dosyalarıyla karışmaması için her alan adına ayrı ve izole bir web kökü açın:'
          },
          {
            type: 'code',
            label: 'İzole web kökünü oluşturma ve dosya izinleri (Sunucu)',
            lang: 'bash',
            content: [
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
            text: 'Rock Pi S D4 gibi **512 MB RAM** sunucularda Nginx bellek ayak izini küçük tutmak için depodaki {{deploy/debian13/nginx-512mb.conf}} ve {{deploy/debian13/nginx-site.conf.template}} şablonlarını kullanın:'
          },
          {
            type: 'code',
            label: '512 MB RAM Nginx ayarını etkinleştirme ve site dosyasını oluşturma (Sunucu)',
            lang: 'bash',
            content: [
              'sudo cp deploy/debian13/nginx-512mb.conf /etc/nginx/conf.d/99-rockpis-512mb.conf',
              'sudo sed "s|__DOMAIN__|' + domain + '|g; s|__LOG_PREFIX__|' + logPrefix + '|g" deploy/debian13/nginx-site.conf.template | sudo tee /etc/nginx/sites-available/' + domain + ' >/dev/null',
              'sudo ln -sf /etc/nginx/sites-available/' + domain + ' /etc/nginx/sites-enabled/',
              'sudo nginx -t && sudo systemctl reload nginx',
              'curl -I -H "Host: ' + domain + '" http://127.0.0.1'
            ].join('\n')
          },
          {
            type: 'code',
            label: '/etc/nginx/sites-available/' + domain + ' (Referans yapılandırma)',
            lang: 'nginx',
            content: [
              'server {',
              '    listen 127.0.0.1:80;',
              '    server_name ' + domain + ' ' + www + ';',
              '    root ' + webRoot + ';',
              '    index index.html;',
              '    charset utf-8;',
              '    server_tokens off;',
              '    access_log /var/log/nginx/' + logPrefix + '.access.log;',
              '    error_log  /var/log/nginx/' + logPrefix + '.error.log warn;',
              '    location ~ /\\. { deny all; }',
              '    location / { try_files $uri $uri/ =404; }',
              '    location ~* \\.html$ {',
              '        try_files $uri =404;',
              '        add_header Cache-Control "no-cache" always;',
              '        add_header X-Content-Type-Options "nosniff" always;',
              '        add_header Referrer-Policy "strict-origin-when-cross-origin" always;',
              '        add_header X-Frame-Options "SAMEORIGIN" always;',
              '    }',
              '    location ~* \\.(?:css|svg|ico|png|jpe?g|webp|gif|avif|woff2|mp4|webm)$ {',
              '        try_files $uri =404;',
              '        access_log off;',
              '        add_header Cache-Control "public, max-age=86400" always;',
              '        add_header X-Content-Type-Options "nosniff" always;',
              '    }',
              '}'
            ].join('\n')
          },
          {
            type: 'note',
            tone: 'warn',
            text: '**Çoklu site listen kuralı:** Tünelle sunulan tüm Nginx site blokları **aynı** {{listen}} satırını ({{listen 127.0.0.1:80;}} veya {{listen 80;}}) paylaşmalıdır; aksi halde {{server_name}} ayrımı bozulup başka bir alan adı yanlış siteye düşebilir.'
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
        title: '14. Cloudflared Tüneli, Çoklu Alan Adı Ingress ve Kalıcı Servis',
        blocks: [
          {
            type: 'code',
            label: 'Oturum açma, tünel oluşturma ve kimlik kilitleme (Sunucu)',
            lang: 'bash',
            content: [
              'cloudflared tunnel login',
              'cloudflared tunnel create ' + tunnelName,
              'sudo mkdir -p /etc/cloudflared',
              'sudo cp ~/.cloudflared/<TUNEL_UUID>.json /etc/cloudflared/',
              'sudo chown root:root /etc/cloudflared/<TUNEL_UUID>.json',
              'sudo chmod 600 /etc/cloudflared/<TUNEL_UUID>.json'
            ].join('\n')
          },
          {
            type: 'code',
            label: '/etc/cloudflared/config.yml (Çoklu alan adı ingress)',
            lang: 'yaml',
            content: [
              'tunnel: <TUNEL_UUID>',
              'credentials-file: /etc/cloudflared/<TUNEL_UUID>.json',
              '',
              'ingress:',
              '  - hostname: ' + domain,
              '    service: http://127.0.0.1:80',
              '  - hostname: ' + www,
              '    service: http://127.0.0.1:80',
              '  - service: http_status:404'
            ].join('\n')
          },
          {
            type: 'code',
            label: 'DNS yönlendirme, 512 MB RAM drop-in ve systemd servisi (Sunucu)',
            lang: 'bash',
            content: [
              'cloudflared tunnel route dns ' + tunnelName + ' ' + domain,
              'cloudflared tunnel route dns ' + tunnelName + ' ' + www,
              'sudo cloudflared tunnel --config /etc/cloudflared/config.yml ingress validate',
              'sudo cloudflared service install',
              'sudo mkdir -p /etc/systemd/system/cloudflared.service.d',
              'sudo cp deploy/debian13/cloudflared-512mb.conf /etc/systemd/system/cloudflared.service.d/512mb-limit.conf',
              'sudo systemctl daemon-reload',
              'sudo systemctl enable --now cloudflared',
              'sudo systemctl status cloudflared --no-pager'
            ].join('\n')
          },
          {
            type: 'note',
            tone: 'info',
            text: 'Cloudflare panelinde **Always Use HTTPS** ve **WWW → kök alan adı 301 yönlendirme** kurallarını açın; böylece tüm canonical ve {{sitemap.xml}} adresleri tekil {{https://' + domain + '/...}} altında birleşir.'
          }
        ]
      },
      {
        id: 'edge-cache',
        title: '15. Upload Tüketimini Sıfıra Yakın Tutma (Edge Cache & Otomatik Purge)',
        blocks: [
          {
            type: 'p',
            text: 'Cloudflare varsayılan olarak HTML sayfalarını önbelleklemez. Sitemiz saf HTML5 + CSS3 olduğundan, ev internetinden yayın yaparken upload tüketimini sıfıra yakın tutmak için **Caching → Cache Rules** altında tüm istekleri kapsayan bir önbellek kuralı ekleyin:'
          },
          {
            type: 'list',
            ordered: true,
            items: [
              '**Cache Rules → Create rule:** {{All incoming requests}} için **Cache eligibility: Eligible for cache** seçin.',
              '**Edge TTL:** {{Ignore cache-control header and use this TTL}} seçeneğini **1 day** veya **1 week** yapın; **Browser TTL** ayarını {{Respect origin TTL}} bırakıp **Deploy** deyin.',
              '**En az ayrıcalıklı API Token:** Cloudflare profilinizde yalnızca **Zone → Cache Purge → Purge** izni taşıyan ve sadece {{' + domain + '}} bölgesine sınırlı bir API Token oluşturup editörün **Hassas Bilgiler** sayfasından {{otomasyon-ayarlari.yerel.json}} dosyanıza enjekte edin ({{sensitive.cloudflare.zoneId}} + {{sensitive.cloudflare.apiToken}}).',
              '**Otomatik temizleme:** Artık editörde **Yayınla** veya **Son Hal Test** bastığınızda (ve {{./yayinla.sh}} çalıştırdığınızda) **Purge Everything** otomatik çalışır.'
            ]
          },
          {
            type: 'code',
            label: 'Kenar önbelleği (HIT) ve yapılandırma doğrulaması',
            lang: 'bash',
            content: [
              'python3 cloudflare_purge.py --status',
              'curl -sI https://' + domain + '/ | grep -iE \'^(cf-cache-status|age|cache-control):\''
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
            label: 'Yerel Nginx, canlı HTTPS ve servis günlüğü doğrulaması',
            lang: 'bash',
            content: [
              'curl -I -H "Host: ' + domain + '" http://127.0.0.1',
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
              '**502 Bad Gateway / Error 1033:** Tünel veya Nginx durmuştur; {{sudo systemctl status cloudflared nginx}} çıktılarını inceleyin.',
              '**Cloudflare 404 yanıtı:** Alan adı {{/etc/cloudflared/config.yml}} içindeki {{ingress}} listesinde tanımlı değildir.',
              '**403 Forbidden:** Web kökü izinleri eksiktir; {{namei -l ' + webRoot + '/index.html}} ile yol izinlerini kontrol edin.',
              '**cf-cache-status: DYNAMIC:** Bölüm 15’teki Cache Rule kuralında **Eligible for cache** ve **Ignore cache-control header** seçeneklerinin etkinleştirildiğini doğrulayın.'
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
            text: '**Şeffaflık ve güvenlik garantisi:** {{automation_config.py}}, {{github_sync.py}}, {{publish_pipeline.py}}, {{changelog_manager.py}}, {{github_repo_bridge.py}} ve {{sync_security.py}} birlikte çalışır. Yerel geliştirmede ({{project}} modu) çift {{.git}} çatışmasını önleyen tek kaynak kök {{.git}} stratejisi, otomatik {{vX.Y.Z}} semantik etiketleme ve taşınabilir {{.githooks/}} ({{python3 github_repo_bridge.py --install-hooks}}) kullanılır; Debian 13 sunucudaki {{static-site}} modunda ise izole çalışma deposu korunur. {{otomasyon-ayarlari.yerel.json}}, {{.env}}, API anahtarları, SSH özel anahtarları, çerez/oturum dosyaları ve parolalar çok katmanlı güvenlik kapısıyla ({{.gitignore}} + {{.githooks/pre-commit}} + {{.githooks/pre-push}} + çalışma zamanı sır parmak izi tarayıcı) kesin olarak dışlanır.'
          },
          {
            type: 'step',
            title: 'Debian 13 sunucuda (isteğe bağlı) systemd otomatik izleyici kurulumu'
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
              'GitHub deponuzda **Settings → Deploy keys → Add deploy key** yolunu açın, {{github_deploy_ed25519.pub}} açık anahtarını yapıştırıp **Allow write access** kutucuğunu işaretleyin.',
              'Sunucuda {{/etc/static-sites/' + domain + '/github-sync.env}} dosyasında {{GITHUB_SYNC_ENABLED=true}}, {{GITHUB_SYNC_REMOTE_URL=git@github.com:anonym-human/' + domain + '.git}} ve {{GITHUB_PUBLIC_REPO_URL=' + repoUrl + '}} değerlerini kaydedin.',
              'Aşağıdaki komutlarla güvenlik denetimini ve senkron durumunu doğrulayın:'
            ]
          },
          {
            type: 'code',
            label: 'Güvenlik, değişiklik günlüğü ve GitHub senkron doğrulaması',
            lang: 'bash',
            content: [
              'python3 github_sync.py --audit-security',
              'python3 changelog_manager.py verify',
              'python3 publish_pipeline.py --status'
            ].join('\n')
          }
        ]
      }
    ];
  }

  KS.guides.buildPublishGuideContext = buildPublishGuideContext;
  KS.guides.buildPublishGuideSections = buildPublishGuideSections;
});
