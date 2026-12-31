/**
 * @fileoverview Çok sayfalı statik site çıktısı (`index.html`, `kamusal-dosyalar.html`,
 * `yurttas-etkinlikleri.html`, `hakkinda.html`, `<slug>.html`) için paylaşılan stil dosyasını
 * (`assets/site.css`), `değerliler/Karapürçek.jpeg` tabanlı favicon (`assets/favicon.ico`,
 * `assets/favicon-*.png`, `assets/apple-touch-icon.png`) ve marka logosu (`assets/logo.webp`,
 * `assets/logo.png`) entegrasyonunu, sosyal medya önizleme kartını (`assets/og-card.svg`),
 * `<head>` meta/tema kabuğunu, `<header>` üst gezinme çubuğunu ve `<footer>` alt bilgisini üretir.
 *
 * ÖNEMLİ PARSER KURALI: Bu dosyadaki ters tırnaklı şablon dizgileri içinde
 * asla kaçırılmamış ters tırnak (backtick) veya ham kapanış script etiketi kullanmayın.
 */
window.KarapurcekStudio.registerModule('generator/live-site-shell', function (KS) {
  'use strict';

  const { escapeHtml, getActiveItems } = KS.utils;

  /* [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Eski tasarım sistemindeki cam bulanıklığı (`backdrop-filter: blur`), yaygın `999px` hap rozetler, 3 katmanlı iç içe kutular, dekoratif UI emojileri ve zayıf tipografik ayrım platformu jenerik şablon görünümüne itiyor; ayrıca tek-sayfa `<head>` ve `<header>` tüm sayfalar için aynı `<title>`, `canonical` ve sabit `#ana-sayfa` çapa bağlantılarını üreterek ayrı sayfa kimliğini engelliyordu.
   * (b) Uygulanan Çözüm: Anayasal sivil-editoryal renk paletleri (WCAG ≥ 7:1 kontrast, sıfır mor/neon/gradyan/cam efekti), sayfa bazlı `<title>`/`canonical`/`og:url` çözümleyicisi, gerçek göreceli sayfa bağlantıları (`index.html`, `kamusal-dosyalar.html`, `hakkimda.html`), `aria-current="page"`, `prefers-reduced-motion: reduce` ve erişilebilir çizgili düzen sistemi uygulandı. */
  /* [TESPİT EDİLEN SÜRÜM: V2.0.0] -> [DÜZELTİLEN SÜRÜM: V3.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Eski `civic-blue` (`#163a5f` koyu lacivert) paleti, her bileşende tekrarlanan 3px siyah üst-çizgili kutu kafesleri, aşırı büyük-harf monospace etiket yoğunluğu ve 3 görünümdeki fotokopi yerleşim okuma yorgunluğu ve soğuk bürokrasi hissi yaratıyordu; ayrıca `<header>`/`<footer>` 3 ayrı `.html` dosyasına bağlanıyordu.
   * (b) Uygulanan Çözüm: Sıcak açık-matbaa kağıdı (`#FBF9F5`) ve sıcak obsidyen gece odası (`#141311`) zeminleri, 3 özgün WCAG AA/AAA vurgu paleti (`agora-vermilion`, `aegean-teal`, `olive-charcoal`), `64ch` satır ölçüsü, `1.78` gövde satır yüksekliği, 3 görünüm için özgün kompozisyon ritimleri, FOUV önleyici `<head>` yönlendirme ve tek `index.html` hash bağlantıları (`#dosya-masasi`, `#kamusal-dosyalar`, `#hakkimda`) kuruldu. */
  /* [TESPİT EDİLEN SÜRÜM: V3.0.0] -> [DÜZELTİLEN SÜRÜM: V3.1.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Site tasarımında sert tam-genişlik ayırıcı çizgiler ve bölüm çizgileri görsel gürültü oluşturuyor, özgürlük mavisi tasarım tokenları tanımlı değildi ve anasayfa Dosya Dizini öğeleri sade bağlantılar görünümündeydi.
   * (b) Uygulanan Çözüm: WCAG AA/AAA doğrulamalı Özgürlük Mavisi (`freedom-blue`) varsayılan palet ve merkezi `--freedom-blue*` tokenları eklendi, tüm paletler kenarlık/odak halkası/gölge tokenlarıyla birleştirildi, aşırı çizgiler yüzey/boşluk/gölge hiyerarşisiyle dengelendi ve Dosya Dizini yüksek etkileşimli kartlara yükseltildi. */
  /* [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Stiller ve gezinme bağlantıları tek `index.html` içi `#dosya-masasi`/`#kamusal-dosyalar`/`#hakkimda` hash görünümüne bağlı olduğundan çok sayfalı `.zip` paketinde paylaşılan `assets/site.css`, `assets/favicon.svg`, `assets/og-card.svg` ve gerçek `.html` gezinme bağlantıları üretilemiyordu.
   * (b) Uygulanan Çözüm: Ortak stiller `buildSiteCss(st)` fonksiyonuna ayrıldı; `buildSiteFaviconSvg`, `buildSiteOgCardSvg` eklendi; `<head>` senkron FOUV hash yönlendiricisi kaldırılarak `seo-builder` çıktısını doğrudan kabul eden çok sayfalı `<head>`/`<header>`/`<footer>` kuruldu. */
  /* [TESPİT EDİLEN SÜRÜM: V4.0.0] -> [DÜZELTİLEN SÜRÜM: V5.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Statik site çıktısı tema değişimi için `<head>` içi `<script>` ve `onclick="toggleSiteTheme()"`, mobil menü için `onclick="toggleMobileNav()"`, arşiv süzgeci için `assets/site.js` kullanıyordu; ayrıca ana sayfa "Son Güncelleme" tarih rengi genel `--accent-primary-ink` (özgürlük mavisi) değişkenini paylaşıyordu.
   * (b) Uygulanan Çözüm: Tema geçişi `:has(#site-theme-toggle:checked)` ile, mobil menü `<details>`/`<summary>` ile, arşiv kategori/durum süzgeci radyo+`:has()` CSS3 kurallarıyla %100 Zero-JS yapıya geçirildi; ana sayfa tarih öğesi için izole WCAG AA/AAA `--last-update-red` tokenı (`#B0101D` / `#FF5252`) eklendi ve `<head>` içi tüm `<script>` blokları kaldırıldı. */
  /* [V6.6.1 -> V7.0.0] Statik site çıktısından karanlık mod tokenları, `theme-dark`/`theme-auto`,
   * `@media (prefers-color-scheme: dark)`, `-karanlik` tema varyant düğmesi, drop-shadow logo hilesi
   * ve kullanılmayan CSS seçicileri/değişkenleri kaldırılarak Dark Reader uyumlu tek açık tema ve
   * kompakt `assets/site.css` / `assets/og-card.svg` çıktısına geçildi (`V7.0.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V7.0.0] -> [DÜZELTİLEN SÜRÜM: V7.1.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Sağ en altta yer alan `.footer-nav` bloğu gereksiz gezinme tekrarı oluşturuyor; `assets/og-card.svg` içindeki alt metin ve açıklama satırları uzun metinlerde kart sınırından ve sağ kutudan taşabiliyor; ana sayfa "Açık Kayıt Özeti" durum dağılımını göstermiyordu.
   * (b) Uygulanan Çözüm: `.footer-nav` HTML/CSS kuralları tamamen temizlenerek alt bilgi dengelendi; `og-card.svg` çok satırlı kelime-sarma + `<clipPath>` + `.archival-figure` taşma önlemleriyle yenilendi; `.tally-breakdown`/`.tally-chip` stilleri ile `hakkinda.html` ("Hakkında") yönlendirmeleri eklendi (`V7.1.0`). */
  const ACCENT_PALETTES = {
    'freedom-blue': {
      primary: '#1277D1',
      primaryHover: '#0A5BA8',
      primarySoft: '#EAF4FD',
      primaryInk: '#0B63BA',
      primaryBorder: 'rgba(18, 119, 209, 0.28)',
      primaryRing: 'rgba(18, 119, 209, 0.22)',
      shadowHover: '0 10px 26px rgba(18, 119, 209, 0.14), 0 2px 6px rgba(28, 25, 23, 0.05)'
    },
    'agora-vermilion': {
      primary: '#A83216',
      primaryHover: '#8A2710',
      primarySoft: '#F9ECE8',
      primaryInk: '#992B11',
      primaryBorder: 'rgba(168, 50, 22, 0.28)',
      primaryRing: 'rgba(168, 50, 22, 0.20)',
      shadowHover: '0 10px 26px rgba(168, 50, 22, 0.12), 0 2px 6px rgba(28, 25, 23, 0.05)'
    },
    'aegean-teal': {
      primary: '#0D5B56',
      primaryHover: '#08433F',
      primarySoft: '#E6F2F0',
      primaryInk: '#0A4E49',
      primaryBorder: 'rgba(13, 91, 86, 0.28)',
      primaryRing: 'rgba(13, 91, 86, 0.20)',
      shadowHover: '0 10px 26px rgba(13, 91, 86, 0.12), 0 2px 6px rgba(28, 25, 23, 0.05)'
    },
    'olive-charcoal': {
      primary: '#225239',
      primaryHover: '#173C29',
      primarySoft: '#E9F1EC',
      primaryInk: '#1B442F',
      primaryBorder: 'rgba(34, 82, 57, 0.28)',
      primaryRing: 'rgba(34, 82, 57, 0.20)',
      shadowHover: '0 10px 26px rgba(34, 82, 57, 0.12), 0 2px 6px rgba(28, 25, 23, 0.05)'
    }
  };

  const LEGACY_PALETTE_MAP = {
    'civic-blue': 'freedom-blue',
    'slate-teal': 'aegean-teal',
    'forest-ink': 'olive-charcoal'
  };

  /**
   * Tema ayarlarından etkin açık-tema renk paletini ve yazı ölçeğini çözümler.
   * @param {Object} theme - `state.theme` nesnesi
   * @returns {{palette: Object, baseSize: string}}
   */
  function resolveActivePalette(theme) {
    const t = theme || {};
    const rawTone = typeof t.accentTone === 'string' ? t.accentTone.trim() : '';
    const resolvedTone = Object.prototype.hasOwnProperty.call(LEGACY_PALETTE_MAP, rawTone)
      ? LEGACY_PALETTE_MAP[rawTone]
      : rawTone;
    const palette = Object.prototype.hasOwnProperty.call(ACCENT_PALETTES, resolvedTone)
      ? ACCENT_PALETTES[resolvedTone]
      : ACCENT_PALETTES['freedom-blue'];
    const baseSize = (t.fontScale === 'large') ? '18px' : '16px';
    return { palette, baseSize };
  }

  /**
   * Üst bilgi ve alt bilgi marka alanları için `değerliler/Karapürçek.jpeg`
   * kaynak görselinden üretilmiş açık formatlı logoyu döndürür.
   * Önizlemede (`inlineAssets: true`) yerel `data:image/png` URI kullanır;
   * dışa aktarılan statik sitede WebP + PNG `<picture>` elemanı üretir.
   *
   * [TESPİT EDİLEN SÜRÜM: V6.4.0] -> [DÜZELTİLEN SÜRÜM: V6.5.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Üst/alt bilgi markalaması eski satır içi SVG poligonunu (`buildBrandLogoSvg`/`buildSiteLogoSvg`) kullanıyor ve site çıktısında favicon üretilmiyordu.
   * (b) Uygulanan Çözüm: Eski satır içi SVG logo üreteçleri kaldırıldı; `değerliler/Karapürçek.jpeg` tabanlı optimize edilmiş `assets/logo.webp` / `assets/logo.png` görselleri CLS önleyici açık `width`/`height` ve yerel `alt` metniyle (`loading="lazy"` olmadan) bağlandı.
   * @param {number} [size=38] - Genişlik/yükseklik piksel değeri
   * @param {Object} [options] - `{ inlineAssets?: boolean, site?: Object }`
   * @returns {string} Marka logosu HTML işaretlemesi
   */
  function buildBrandLogoHtml(size, options) {
    const dim = Number.isFinite(size) && size > 0 ? Math.round(size) : 38;
    const opts = (options && typeof options === 'object') ? options : {};
    const site = (opts.site && typeof opts.site === 'object') ? opts.site : {};
    const placeLabel = String(site.geoPlaceName || site.title || 'Karapürçek Mahallesi').trim();
    const altText = `${placeLabel} sınır çizgisi ve büyüteç logosu`;
    if (opts.inlineAssets) {
      const dataUri = (KS.assets && KS.assets.LOGO_PNG_DATA_URI) ? KS.assets.LOGO_PNG_DATA_URI : 'assets/logo.png';
      return `<img class="brand-logo-img" src="${escapeHtml(dataUri)}" alt="${escapeHtml(altText)}" width="${dim}" height="${dim}" decoding="async">`;
    }
    return `<picture class="brand-logo-picture"><source srcset="assets/logo.webp" type="image/webp"><img class="brand-logo-img" src="assets/logo.png" alt="${escapeHtml(altText)}" width="${dim}" height="${dim}" decoding="async"></picture>`;
  }

  /**
   * Çok sayfalı statik site sayfalarının paylaştığı tam CSS stil belgesini (`assets/site.css`) üretir.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: Ziyaretçi tema değiştirme düğmesi kapatıldığında (`allowVisitorToggle: false`) dahi `<head>` önleyici betiği tarayıcıdaki eski `localStorage` temasını zorlayarak ziyaretçiyi düğmesiz yanlış temada kilitliyordu; ayrıca alan adı kutusuna `https://...` yazıldığında `canonicalUrl` bozuluyor (`https://https...`), sabit üst menü `#dosyalar`/`#hakkimda`/`#dosya-...` kaydırmasında başlıkların üstünü örtüyor ve mobil menü masaüstü genişliğe geçildiğinde açık kalabiliyordu.
   * (b) Uygulanan Çözüm: `localStorage` tema okuması yalnızca `allowToggle === true` iken etkinleştirildi; alan adı protokol temizliği, `.sr-only` etiketi, `scroll-margin-top` koruması ve masaüstü genişlikte mobil çekmece gizleme kuralı eklendi.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: `ACCENT_PALETTES[theme.accentTone]` lookup'ında prototip anahtarı (`constructor`/`toString`) CSS içine `undefined` basabiliyordu, `cleanDomain` ardışık `..` karakterlerini bırakıyordu ve dışa aktarılan bağımsız `.html` belgesinde harici ağ isteklerini/nesneleri engelleyen CSP ile `Referrer-Policy` eksikti.
   * (b) Uygulanan Çözüm: `Object.prototype.hasOwnProperty.call` palet kontrolü, sıkı `cleanDomain` temizliği ve sıfır dış-bağımlılıklı CSP + `no-referrer` meta etiketleri eklendi.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: `<head>` bloğu yalnızca tek sayfa için sabit `<title>`/`canonical`/`og:url` üretiyor; eski CSS ise `backdrop-filter: blur`, `999px` hap rozetler ve 3 katmanlı kutular içeriyordu.
   * (b) Uygulanan Çözüm: `pageId` parametresiyle her sayfa için özgün meta veriler üretildi, cam/hap/3-katmanlı kutu stilleri temizlendi ve seküler demokratik sosyal liberal sivil-editoryal CSS sistemi kuruldu.
   *
   * [TESPİT EDİLEN SÜRÜM: V2.0.0] -> [DÜZELTİLEN SÜRÜM: V3.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Tek `.html` dosyasında `#hakkimda` veya `#kamusal-dosyalar` adresiyle doğrudan açılışta `<head>` erken görünüm seçimi yapılmazsa ilk milisaniyede `Dosya Masası` yanıp sönebilir (FOUV); ayrıca eski soğuk lacivert ve yoğun kutu kafesi okuma yorgunluğu doğuruyordu.
   * (b) Uygulanan Çözüm: `<head>` senkron yönlendiricisi (`data-active-view`), kesin görünüm gizleme kuralları ve WCAG AA/AAA doğrulamalı yeni açık-matbaa / gece-odası tasarım sistemi eklendi.
   * @param {Object} st - Güncel editör durum nesnesi
   * @returns {string} CSS stil metni
   */
  const DOSSIER_COLUMN_ITEM_THRESHOLD = 5;

  /**
   * Kamusal dosyalar arşivinde görünür öğe sayısına göre dikey öncelikli çoklu sütun
   * tavanlarını belirler: eşik (`<= 5`) altındaki listeler yatay dağıtılmak yerine
   * 1 sütunda yukarıdan aşağıya akar; eşik aşıldığında kontrollü biçimde 2 ve 3 sütuna geçer.
   * @param {number} visibleCount - Görünür kamusal dosya sayısı
   * @returns {{ mdCols: number, lgCols: number }}
   */
  function resolveDossierColumnCounts(visibleCount) {
    const count = Math.max(0, Number(visibleCount) || 0);
    if (count <= DOSSIER_COLUMN_ITEM_THRESHOLD) {
      return { mdCols: 1, lgCols: 1 };
    }
    if (count <= DOSSIER_COLUMN_ITEM_THRESHOLD * 2) {
      return { mdCols: 2, lgCols: 2 };
    }
    return { mdCols: 2, lgCols: 3 };
  }

  /**
   * `kamusal-dosyalar.html` arşivi için sıfır-JS CSS3 `:has()` kategori ve durum tonu
   * filtreleme/sayaç/boş-durum ile eşikli dikey çoklu sütun kurallarını deterministik olarak üretir.
   * @param {Object} filterModel - `buildDossierFilterModel` çıktısı
   * @returns {string} Dinamik CSS3 filtre ve sütun eşiği kuralları
   */
  function buildDossierFilterCss(filterModel) {
    const total = filterModel.total || 0;
    const categories = filterModel.categories || [];
    const tones = filterModel.tones || [];
    const pairCounts = filterModel.pairCounts || new Map();
    const defaultCols = resolveDossierColumnCounts(total);
    const rules = [
      `.dossiers-workspace { --dossier-cols-md: ${defaultCols.mdCols}; --dossier-cols-lg: ${defaultCols.lgCols}; }`,
      `.result-counter::before { content: "${total} / ${total}"; }`,
      `.dossiers-workspace:has(#tone-filter-all:checked) .tone-active-label[data-for-tone="all"] { display: inline; }`
    ];

    categories.forEach(cat => {
      const catCols = resolveDossierColumnCounts(cat.count);
      rules.push(
        `.dossiers-workspace:has(#cat-filter-${cat.id}:checked) { --dossier-cols-md: ${catCols.mdCols}; --dossier-cols-lg: ${catCols.lgCols}; }`,
        `.dossiers-workspace:has(#cat-filter-${cat.id}:checked) .dossier-article:not([data-cat-id="${cat.id}"]) { display: none; }`,
        `.dossiers-workspace:has(#cat-filter-${cat.id}:checked) .result-counter::before { content: "${cat.count} / ${total}"; }`
      );
    });

    tones.forEach(t => {
      const toneCols = resolveDossierColumnCounts(t.count);
      rules.push(
        `.dossiers-workspace:has(#tone-filter-${t.tone}:checked) { --dossier-cols-md: ${toneCols.mdCols}; --dossier-cols-lg: ${toneCols.lgCols}; }`,
        `.dossiers-workspace:has(#tone-filter-${t.tone}:checked) .tone-active-label[data-for-tone="${t.tone}"] { display: inline; }`,
        `.dossiers-workspace:has(#tone-filter-${t.tone}:checked) .dossier-article:not([data-tone="${t.tone}"]) { display: none; }`,
        `.dossiers-workspace:has(#tone-filter-${t.tone}:checked) .result-counter::before { content: "${t.count} / ${total}"; }`
      );
    });

    if (categories.length * tones.length <= 200) {
      categories.forEach(cat => {
        tones.forEach(t => {
          const count = pairCounts.get(cat.id + '|' + t.tone) || 0;
          const pairCols = resolveDossierColumnCounts(count);
          rules.push(
            `.dossiers-workspace:has(#cat-filter-${cat.id}:checked):has(#tone-filter-${t.tone}:checked) { --dossier-cols-md: ${pairCols.mdCols}; --dossier-cols-lg: ${pairCols.lgCols}; }`,
            `.dossiers-workspace:has(#cat-filter-${cat.id}:checked):has(#tone-filter-${t.tone}:checked) .result-counter::before { content: "${count} / ${total}"; }`
          );
          if (count === 0) {
            rules.push(
              `.dossiers-workspace:has(#cat-filter-${cat.id}:checked):has(#tone-filter-${t.tone}:checked) #dossierEmptyState { display: block; }`
            );
          }
        });
      });
    }

    return rules.join('\n');
  }

  /* [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: Yapışkan üst menü çapa kaydırmalarında başlıkları örtüyor ve dar ekran menüsü masaüstünde açık kalabiliyordu.
   * (b) Uygulanan Çözüm: '.sr-only', 'scroll-margin-top' ve medya kırılım kuralları eklendi.
   * [TESPİT EDİLEN SÜRÜM: V6.3.1] -> [DÜZELTİLEN SÜRÜM: V6.5.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Eski marka rozeti ve satır içi SVG logo kuralları yer alıyordu.
   * (b) Uygulanan Çözüm: Şeffaf 'assets/logo.webp'/'assets/logo.png' marka kurallarına geçirildi.
   * [V6.6.1 -> V7.0.0] Karanlık mod değişkenleri/seçicileri, drop-shadow logo hilesi, ölü token/sınıflar ve gereksiz ön girinti/yorum şişkinliği temizlendi. */
  function buildSiteCss(st) {
    const theme = (st && st.theme) || {};
    const { palette, baseSize } = resolveActivePalette(theme);
    const freedomPalette = ACCENT_PALETTES['freedom-blue'];
    const activeDossiers = typeof getActiveItems === 'function'
      ? getActiveItems(st && st.dossiers)
      : (Array.isArray(st && st.dossiers) ? st.dossiers.filter(d => d && d.suspended !== true) : []);
    const filterModel = KS.generator.buildDossierFilterModel(activeDossiers);
    const filterCss = buildDossierFilterCss(filterModel);

    const rawCss = `:root {
  --bg-page: #FBF9F5;
  --bg-surface: #FFFFFF;
  --bg-surface-muted: #F3EFE8;
  --bg-surface-hover: #F6F2EA;
  --border-hairline: rgba(28, 25, 23, 0.09);
  --border-subtle: rgba(28, 25, 23, 0.14);
  --border-strong: rgba(28, 25, 23, 0.24);
  --shadow-header: 0 1px 10px rgba(28, 25, 23, 0.04);
  --shadow-card: 0 1px 2px rgba(28, 25, 23, 0.04), 0 6px 18px rgba(28, 25, 23, 0.04);
  --shadow-card-hover: ${palette.shadowHover};
  --text-primary: #1C1917;
  --text-secondary: #332F2B;
  --text-muted: #57514A;
  --last-update-red: #B0101D;
  --freedom-blue: ${freedomPalette.primary};
  --freedom-blue-hover: ${freedomPalette.primaryHover};
  --freedom-blue-soft: ${freedomPalette.primarySoft};
  --freedom-blue-ink: ${freedomPalette.primaryInk};
  --freedom-blue-border: ${freedomPalette.primaryBorder};
  --freedom-blue-ring: ${freedomPalette.primaryRing};
  --tyrant-red: #B81422;
  --tyrant-red-hover: #940E1A;
  --tyrant-red-soft: #FDEEEE;
  --tyrant-red-ink: #9A101D;
  --tyrant-red-border: rgba(184, 20, 34, 0.30);
  --tyrant-red-ring: rgba(184, 20, 34, 0.22);
  --tyrant-red-shadow-hover: 0 10px 26px rgba(184, 20, 34, 0.14), 0 2px 6px rgba(28, 25, 23, 0.05);
  --contact-wa: #147A3D;
  --contact-wa-hover: #0E5E2E;
  --contact-wa-ink: #0E6030;
  --contact-wa-surface: #F5FCF7;
  --contact-wa-soft: #EBF8F0;
  --contact-wa-border: rgba(20, 122, 61, 0.28);
  --contact-wa-ring: rgba(20, 122, 61, 0.22);
  --contact-wa-shadow-hover: 0 12px 28px rgba(20, 122, 61, 0.14), 0 2px 6px rgba(28, 25, 23, 0.05);
  --contact-tg: #0275B8;
  --contact-tg-hover: #025C91;
  --contact-tg-ink: #035D94;
  --contact-tg-surface: #F3FAFD;
  --contact-tg-soft: #E8F6FC;
  --contact-tg-border: rgba(2, 117, 184, 0.28);
  --contact-tg-ring: rgba(2, 117, 184, 0.22);
  --contact-tg-shadow-hover: 0 12px 28px rgba(2, 117, 184, 0.14), 0 2px 6px rgba(28, 25, 23, 0.05);
  --contact-sig: #2B4EC7;
  --contact-sig-hover: #1F3BA3;
  --contact-sig-ink: #2340AA;
  --contact-sig-surface: #F5F7FE;
  --contact-sig-soft: #ECF0FD;
  --contact-sig-border: rgba(43, 78, 199, 0.28);
  --contact-sig-ring: rgba(43, 78, 199, 0.22);
  --contact-sig-shadow-hover: 0 12px 28px rgba(43, 78, 199, 0.14), 0 2px 6px rgba(28, 25, 23, 0.05);
  --accent-primary: ${palette.primary};
  --accent-primary-hover: ${palette.primaryHover};
  --accent-primary-soft: ${palette.primarySoft};
  --accent-primary-ink: ${palette.primaryInk};
  --accent-primary-border: ${palette.primaryBorder};
  --accent-primary-ring: ${palette.primaryRing};
  --btn-primary-text: #FFFFFF;
  --tone-alert-bg: #FCEEEE;
  --tone-alert-border: #B22D2D;
  --tone-alert-text: #7E1919;
  --tone-warning-bg: #FDF4DF;
  --tone-warning-border: #A6650B;
  --tone-warning-text: #6E3E05;
  --tone-official-bg: #E7F2F1;
  --tone-official-border: #12665F;
  --tone-official-text: #0E4D48;
  --tone-active-bg: #E7F3EC;
  --tone-active-border: #1C6B45;
  --tone-active-text: #144B31;
  --tone-neutral-bg: #EFEAE1;
  --tone-neutral-border: #787066;
  --tone-neutral-text: #36322D;
  --font-display: 'Iowan Old Style', 'Palatino Linotype', 'Book Antiqua', Palatino, 'URW Palladio L', 'DejaVu Serif', 'Liberation Serif', Georgia, serif;
  --font-sans: 'Inter', 'Noto Sans', 'Liberation Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
  --font-mono: 'JetBrains Mono', 'Fira Code', 'Liberation Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --measure: 64ch;
  --base-size: ${baseSize};
  --radius-xs: 4px;
  --radius-sm: 6px;
  --radius-md: 10px;
  color-scheme: light;
}

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; font-size: var(--base-size); }
body {
  margin: 0;
  font-family: var(--font-sans);
  background-color: var(--bg-page);
  color: var(--text-primary);
  line-height: 1.72;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

a {
  color: var(--accent-primary-ink);
  text-underline-offset: 4px;
  text-decoration-thickness: 1px;
}
a:hover { text-decoration-thickness: 2px; }
a:focus-visible, button:focus-visible, summary:focus-visible, input:focus-visible, main:focus-visible {
  outline: 3px solid var(--accent-primary-ink);
  outline-offset: 2px;
}
main#ana-icerik:focus:not(:focus-visible) { outline: none; }

.microdata-meta {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  pointer-events: none;
}

.skip-link {
  position: absolute;
  left: -9999px;
  top: 0;
  background: var(--accent-primary);
  color: var(--btn-primary-text);
  padding: 10px 16px;
  font-weight: 700;
  text-decoration: none;
  z-index: 200;
}
.skip-link:focus { left: 12px; top: 12px; }

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

#ana-icerik,
.dossier-article,
#kurumsal-bilgi,
#cozum-ve-ilerleme,
#ilgili-baglantilar,
#belgeler,
#kronoloji,
#kaynak-kodu,
#eylem-adimlari,
#saha-gozlemleri,
#hazir-dilekceler,
#hazir-dilekce-metni,
#kurum-kanallari,
#toplu-basvuru-etkisi,
#ilgili-sayfa-baglantisi,
.pdf-doc-card,
.timeline-entry,
.activity-card-link,
.observation-card {
  scroll-margin-top: 96px;
}

.container {
  width: 100%;
  max-width: 1160px;
  margin: 0 auto;
  padding: 0 28px;
}

.site-header {
  position: sticky;
  top: 0;
  z-index: 60;
  background: var(--bg-page);
  border-bottom: 1px solid var(--border-hairline);
  box-shadow: var(--shadow-header);
}
.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 15px 28px;
  max-width: 1160px;
  margin: 0 auto;
}
.brand-link {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  color: var(--text-primary);
  min-width: 0;
  border-radius: var(--radius-sm);
}
.brand-link:hover { text-decoration: none; }
.brand-link:hover .brand-name { color: var(--accent-primary-ink); }
.brand-mark {
  width: 38px;
  height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: transparent;
  border-radius: 8px;
  transition: transform 0.18s ease;
}
.brand-logo-picture {
  display: block;
  width: 100%;
  height: 100%;
  background: transparent;
}
.brand-logo-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: transparent;
}
.brand-link:hover .brand-mark,
.brand-link:focus-visible .brand-mark,
.footer-brand-link:hover .footer-brand-mark,
.footer-brand-link:focus-visible .footer-brand-mark {
  transform: translateY(-1px);
}
.brand-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.brand-name {
  font-family: var(--font-sans);
  font-size: clamp(0.9rem, 2vw, 1.04rem);
  font-weight: 800;
  letter-spacing: -0.025em;
  line-height: 1.2;
  color: var(--text-primary);
  white-space: nowrap;
  overflow-wrap: normal;
  transition: color 0.16s ease;
}
.brand-tagline {
  font-size: 0.76rem;
  font-weight: 500;
  line-height: 1.35;
  color: var(--text-muted);
}
.header-controls {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-shrink: 0;
}
.main-nav {
  display: flex;
  align-items: center;
  gap: 4px;
}
.nav-link {
  position: relative;
  padding: 9px 10px;
  text-decoration: none;
  font-size: 0.89rem;
  font-weight: 600;
  color: var(--text-secondary);
  white-space: nowrap;
  transition: color 0.16s ease;
}
.nav-link::after {
  content: '';
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 2px;
  height: 2px;
  background: var(--accent-primary);
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform 0.18s ease;
}
.nav-link:hover {
  color: var(--text-primary);
  text-decoration: none;
}
.nav-link:hover::after { transform: scaleX(1); }
.nav-link.is-active,
.nav-link[aria-current="page"] {
  color: var(--accent-primary-ink);
  font-weight: 700;
}
.nav-link.is-active::after,
.nav-link[aria-current="page"]::after {
  transform: scaleX(1);
}
.mobile-menu-btn {
  padding: 8px 13px;
  min-height: 38px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  user-select: none;
  display: none;
  list-style: none;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
  transition: border-color 0.16s ease, color 0.16s ease, background-color 0.16s ease;
}
.mobile-menu-btn:hover {
  border-color: var(--accent-primary);
  color: var(--accent-primary-ink);
  background: var(--accent-primary-soft);
  text-decoration: none;
}
.mobile-nav-disclosure { display: none; }
.mobile-menu-btn::-webkit-details-marker { display: none; }
.mobile-nav-disclosure[open] .mobile-menu-btn {
  border-color: var(--accent-primary);
  color: var(--accent-primary-ink);
  background: var(--accent-primary-soft);
}
.mobile-nav-drawer {
  display: none;
  flex-direction: column;
  gap: 2px;
  padding: 12px 28px 18px;
  border-top: 1px solid var(--border-hairline);
  background: var(--bg-surface);
}

main { flex: 1; }

.eyebrow-line {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--accent-primary-ink);
  margin: 0 0 18px;
}
.eyebrow-line::before {
  content: '';
  display: inline-block;
  width: 24px;
  height: 2px;
  background: var(--accent-primary);
}
.breadcrumb-nav {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-muted);
  margin-bottom: 18px;
}
.breadcrumb-nav [itemprop="itemListElement"] {
  display: inline-flex;
  align-items: center;
}
.breadcrumb-nav a {
  color: var(--accent-primary-ink);
  text-decoration: none;
}
.breadcrumb-nav a:hover { text-decoration: underline; }
.breadcrumb-sep { color: var(--border-strong); }
.breadcrumb-nav [aria-current="page"] {
  color: var(--text-primary);
  font-weight: 700;
}

.action-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  margin-top: 30px;
}
.civic-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px 22px;
  min-height: 46px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--accent-primary);
  background: var(--accent-primary);
  color: var(--btn-primary-text);
  text-decoration: none;
  font-size: 0.92rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.16s ease, border-color 0.16s ease, transform 0.16s ease;
}
.civic-btn:hover {
  background: var(--accent-primary-hover);
  border-color: var(--accent-primary-hover);
  text-decoration: none;
}
.civic-btn:active { transform: translateY(1px); }
.btn-arrow { transition: transform 0.18s ease; }
.civic-btn:hover .btn-arrow { transform: translateX(3px); }
.civic-btn-ghost {
  background: var(--bg-surface);
  color: var(--text-primary);
  border-color: var(--border-strong);
}
.civic-btn-ghost:hover {
  background: var(--accent-primary-soft);
  border-color: var(--accent-primary);
  color: var(--accent-primary-ink);
}

.section-rule-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px 24px;
  padding-bottom: 0;
  margin-bottom: 28px;
}
.section-heading {
  font-family: var(--font-display);
  font-size: clamp(1.55rem, 2.6vw, 2.05rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.18;
  margin: 0;
  color: var(--text-primary);
}
.section-subnote {
  margin: 6px 0 0;
  font-size: 0.92rem;
  color: var(--text-muted);
}
.section-count-note {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.8rem;
  font-weight: 700;
  padding: 5px 11px;
  border-radius: var(--radius-sm);
  background: var(--accent-primary-soft);
  color: var(--accent-primary-ink);
  border: 1px solid var(--accent-primary-border);
}

.status-tag {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: var(--radius-xs);
  font-size: 0.76rem;
  font-weight: 700;
  border: 1px solid transparent;
  border-left-width: 3px;
  line-height: 1.35;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.status-tag.tone-alert {
  background: var(--tone-alert-bg);
  border-color: var(--tone-alert-border);
  color: var(--tone-alert-text);
}
.status-tag.tone-warning {
  background: var(--tone-warning-bg);
  border-color: var(--tone-warning-border);
  color: var(--tone-warning-text);
}
.status-tag.tone-official {
  background: var(--tone-official-bg);
  border-color: var(--tone-official-border);
  color: var(--tone-official-text);
}
.status-tag.tone-active {
  background: var(--tone-active-bg);
  border-color: var(--tone-active-border);
  color: var(--tone-active-text);
}
.status-tag.tone-neutral {
  background: var(--tone-neutral-bg);
  border-color: var(--tone-neutral-border);
  color: var(--tone-neutral-text);
}

.overview-hero {
  padding: 64px 0 56px;
  background: var(--bg-page);
}
.overview-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 40px;
  align-items: start;
}
@media (min-width: 920px) {
  .overview-grid {
    grid-template-columns: minmax(0, 1.75fr) minmax(260px, 0.95fr);
    gap: 56px;
  }
}
.hero-display-title {
  font-family: var(--font-display);
  font-size: clamp(2.25rem, 4.5vw, 3.4rem);
  font-weight: 700;
  line-height: 1.09;
  letter-spacing: -0.025em;
  color: var(--text-primary);
  margin: 0 0 22px;
  max-width: 19ch;
  overflow-wrap: anywhere;
}
.hero-lead-copy {
  font-size: 1.08rem;
  line-height: 1.7;
  color: var(--text-secondary);
  max-width: var(--measure);
  margin: 0;
  overflow-wrap: anywhere;
}

.civic-tally {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 24px 26px;
  box-shadow: var(--shadow-card);
}
.tally-heading {
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--accent-primary-ink);
  margin: 0 0 18px;
}
.tally-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px 24px;
  margin: 0;
}
.tally-item {
  padding-bottom: 0;
  border-bottom: none;
  min-width: 0;
}
.tally-item dt {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-muted);
  margin: 0 0 6px;
}
.tally-num {
  font-family: var(--font-display);
  font-variant-numeric: tabular-nums;
  font-size: 2.15rem;
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  margin: 0;
}
.tally-date {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.98rem;
  font-weight: 700;
  line-height: 2.15;
  color: var(--last-update-red);
  margin: 0;
  white-space: nowrap;
}

.manifesto-band {
  background: var(--bg-surface-muted);
  padding: 30px 0;
}
.manifesto-statement {
  border-left: 3px solid var(--accent-primary);
  padding: 2px 0 2px 22px;
  font-family: var(--font-display);
  font-size: 1.08rem;
  line-height: 1.65;
  color: var(--text-primary);
  max-width: 70ch;
  margin: 0;
  overflow-wrap: anywhere;
}

.directory-section { padding: 60px 0 64px; }
.directory-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 22px 24px;
}
@media (min-width: 720px) {
  .directory-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.directory-entry {
  position: relative;
  overflow: hidden;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 24px 26px 22px;
  box-shadow: var(--shadow-card);
  text-decoration: none;
  color: inherit;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease, box-shadow 0.22s ease, background-color 0.2s ease;
}
.directory-entry::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--accent-primary);
  opacity: 0.28;
  transform: scaleX(0.22);
  transform-origin: left center;
  transition: opacity 0.22s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}
.directory-entry:hover,
.directory-entry:focus-visible {
  transform: translateY(-3px);
  border-color: var(--accent-primary-border);
  box-shadow: var(--shadow-card-hover);
  text-decoration: none;
}
.directory-entry:hover::before,
.directory-entry:focus-visible::before {
  opacity: 1;
  transform: scaleX(1);
}
.directory-entry:active { transform: translateY(-1px); }
.directory-entry:focus-visible {
  outline: 3px solid var(--accent-primary);
  outline-offset: 2px;
  box-shadow: 0 0 0 5px var(--accent-primary-ring), var(--shadow-card-hover);
}
.directory-entry-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}
.directory-icon-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  background: var(--accent-primary-soft);
  border: 1px solid var(--accent-primary-border);
  color: var(--accent-primary-ink);
  flex-shrink: 0;
  transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease;
}
.directory-num {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.86rem;
  font-weight: 800;
  line-height: 1;
  color: inherit;
}
.directory-entry:hover .directory-icon-badge,
.directory-entry:focus-visible .directory-icon-badge {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: var(--btn-primary-text);
}
.directory-meta-stack {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  text-align: right;
  min-width: 0;
}
.directory-cat {
  font-size: 0.77rem;
  font-weight: 600;
  color: var(--text-muted);
}
.directory-title {
  font-family: var(--font-display);
  font-size: 1.3rem;
  font-weight: 700;
  line-height: 1.28;
  letter-spacing: -0.015em;
  color: var(--text-primary);
  margin: 2px 0 0;
  overflow-wrap: anywhere;
  transition: color 0.18s ease;
}
.directory-entry:hover .directory-title,
.directory-entry:focus-visible .directory-title {
  color: var(--accent-primary-ink);
}
.directory-excerpt {
  margin: 0;
  font-size: 0.93rem;
  color: var(--text-secondary);
  line-height: 1.64;
  overflow-wrap: anywhere;
}
.directory-data-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--bg-page);
  font-size: 0.78rem;
}
.directory-metric-cue {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}
.directory-stats-cue {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.74rem;
  color: var(--text-muted);
  white-space: nowrap;
}
.directory-foot {
  margin-top: auto;
  padding-top: 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.directory-updated {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.75rem;
  color: var(--text-muted);
}
.directory-open-cue {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  background: var(--accent-primary-soft);
  color: var(--accent-primary-ink);
  font-size: 0.81rem;
  font-weight: 700;
  transition: background-color 0.18s ease, color 0.18s ease;
}
.directory-entry:hover .directory-open-cue,
.directory-entry:focus-visible .directory-open-cue {
  background: var(--accent-primary);
  color: var(--btn-primary-text);
}
.cue-arrow {
  display: inline-block;
  transition: transform 0.18s ease;
}
.directory-entry:hover .cue-arrow,
.directory-entry:focus-visible .cue-arrow {
  transform: translateX(4px);
}

.dossiers-header-band {
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border-hairline);
  padding: 36px 0 30px;
}
.dossiers-header-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
}
.view-page-title {
  font-family: var(--font-display);
  font-size: clamp(1.9rem, 3.4vw, 2.65rem);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  margin: 0 0 10px;
  overflow-wrap: anywhere;
}
.view-page-lead {
  font-size: 1rem;
  line-height: 1.65;
  color: var(--text-secondary);
  max-width: var(--measure);
  margin: 0;
}

.dossiers-workspace { padding: 28px 0 68px; }
.dossier-controls-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px 20px;
  padding-bottom: 16px;
  margin-bottom: 34px;
  border-bottom: 1px solid var(--border-hairline);
}
.category-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
}
.cat-filter-option {
  display: inline-flex;
  position: relative;
}
.cat-filter-btn {
  display: inline-flex;
  align-items: center;
  padding: 9px 4px;
  min-height: 40px;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--text-muted);
  font-family: inherit;
  font-size: 0.86rem;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
  transition: color 0.16s ease, border-color 0.16s ease;
}
.cat-filter-btn:hover {
  color: var(--text-primary);
  border-bottom-color: var(--border-strong);
}
.cat-filter-radio:checked + .cat-filter-btn {
  color: var(--accent-primary-ink);
  border-bottom-color: var(--accent-primary);
  font-weight: 700;
}
.cat-filter-radio:focus-visible + .cat-filter-btn {
  outline: 3px solid var(--accent-primary-ink);
  outline-offset: 2px;
}
.archive-filter-controls {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  min-width: 0;
}
.status-filter-disclosure { position: relative; }
.status-filter-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 13px;
  min-height: 40px;
  min-width: 190px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  list-style: none;
  user-select: none;
  transition: border-color 0.16s ease, background-color 0.16s ease;
}
.status-filter-trigger::-webkit-details-marker { display: none; }
.status-filter-trigger:hover,
.status-filter-disclosure[open] .status-filter-trigger {
  border-color: var(--accent-primary);
  background: var(--accent-primary-soft);
}
.status-filter-prefix {
  color: var(--text-muted);
  font-weight: 600;
}
.status-filter-current {
  color: var(--accent-primary-ink);
  font-weight: 700;
}
.status-filter-chevron {
  margin-left: auto;
  color: var(--text-muted);
  font-size: 0.78rem;
  transition: transform 0.16s ease;
}
.status-filter-disclosure[open] .status-filter-chevron { transform: rotate(180deg); }
.tone-active-label { display: none; }
.status-filter-panel {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  min-width: 224px;
  padding: 6px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  box-shadow: var(--shadow-card);
  z-index: 40;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.tone-filter-option { position: relative; }
.tone-filter-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--radius-xs);
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
  user-select: none;
  transition: background-color 0.14s ease, color 0.14s ease;
}
.tone-filter-label:hover {
  background: var(--bg-surface-hover);
  color: var(--text-primary);
}
.tone-filter-radio:checked + .tone-filter-label {
  background: var(--accent-primary-soft);
  color: var(--accent-primary-ink);
  font-weight: 700;
}
.tone-filter-radio:focus-visible + .tone-filter-label {
  outline: 3px solid var(--accent-primary-ink);
  outline-offset: -2px;
}
.tone-filter-name {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.tone-filter-count {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.75rem;
  color: var(--text-muted);
}
.tone-dot {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  flex-shrink: 0;
}
.tone-dot-alert { background: var(--tone-alert-border); }
.tone-dot-warning { background: var(--tone-warning-border); }
.tone-dot-official { background: var(--tone-official-border); }
.tone-dot-active { background: var(--tone-active-border); }
.tone-dot-neutral { background: var(--tone-neutral-border); }
.empty-filter-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 16px;
}
.result-counter {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text-muted);
  white-space: nowrap;
}
${filterCss}

.reading-room-layout {
  display: grid;
  grid-template-columns: 1fr;
  gap: 36px;
  align-items: start;
}
@media (min-width: 960px) {
  .reading-room-layout {
    grid-template-columns: 236px minmax(0, 1fr);
    gap: 38px;
  }
}
.toc-rail {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 16px 14px;
  box-shadow: var(--shadow-card);
}
@media (min-width: 960px) {
  .toc-rail { position: sticky; top: 94px; }
}
.toc-title {
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  margin: 0 0 12px;
}
.toc-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.toc-link {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 9px 10px;
  border-left: 2px solid transparent;
  border-radius: var(--radius-xs);
  text-decoration: none;
  font-size: 0.86rem;
  font-weight: 500;
  color: var(--text-secondary);
  line-height: 1.4;
  transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}
.toc-link:hover {
  background: var(--bg-surface-hover);
  color: var(--text-primary);
  text-decoration: none;
}
.toc-link.is-active {
  border-left-color: var(--accent-primary);
  background: var(--accent-primary-soft);
  color: var(--accent-primary-ink);
  font-weight: 700;
}
.toc-num {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--accent-primary-ink);
  min-width: 2ch;
  text-align: right;
  flex-shrink: 0;
}

.dossier-stream {
  display: flex;
  flex-direction: column;
  gap: 40px;
  min-width: 0;
}
.dossier-article {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
  padding: 36px 42px;
  min-width: 0;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}
.dossier-article:target {
  border-color: var(--accent-primary);
  box-shadow: 0 0 0 3px var(--accent-primary-ring), var(--shadow-card);
}
.dossier-head {
  padding-bottom: 24px;
  margin-bottom: 28px;
  border-bottom: 1px solid var(--border-hairline);
}
.dossier-meta-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
  margin-bottom: 16px;
}
.dossier-meta-left {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.dossier-cat-label {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-muted);
}
.dossier-read-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  min-height: 36px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-page);
  color: var(--accent-primary-ink);
  font-family: inherit;
  font-size: 0.8rem;
  font-weight: 700;
  text-decoration: none;
  transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
}
.dossier-read-link:hover {
  border-color: var(--accent-primary);
  color: var(--accent-primary-ink);
  background: var(--accent-primary-soft);
  text-decoration: none;
}
.dossier-title {
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 2.5vw, 2.02rem);
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  margin: 0 0 12px;
  max-width: 30ch;
  overflow-wrap: anywhere;
}
.dossier-title-link {
  color: inherit;
  text-decoration: none;
  transition: color 0.16s ease;
}
.dossier-title-link:hover {
  color: var(--accent-primary-ink);
  text-decoration: underline;
}
.dossier-title-list {
  display: block;
  width: 100%;
  max-width: 100%;
  overflow-x: clip;
  column-count: 1;
  column-gap: 18px;
  column-fill: balance;
  padding: 4px 2px 8px;
}
@media (min-width: 640px) {
  .dossier-title-list {
    column-count: var(--dossier-cols-md, 1);
    column-gap: 16px;
  }
}
@media (min-width: 960px) {
  .dossier-title-list {
    column-count: var(--dossier-cols-lg, 1);
    column-gap: 18px;
  }
}
.dossier-title-list > .empty-view-note,
.dossier-title-list > .empty-filter-box {
  column-span: all;
  width: 100%;
}
@keyframes kpmDossierDeskSettle {
  0% {
    opacity: 0;
    transform: perspective(900px) translate3d(0, 18px, -72px) scale(0.91);
  }
  100% {
    opacity: 1;
    transform: perspective(900px) translate3d(0, 0, 0) scale(1);
  }
}
/* [V9.16.0 -> V9.18.0] Kamusal Dosyalar listelemesi dikey öncelikli çoklu sütun akışına
 * (column-count: var(--dossier-cols-*), eşik <=5: 1 sütun, 6..10: 2 sütun, 11+: 3 sütun;
 * break-inside: avoid, column-fill: balance) ve yalın doğal sayı (1, 2...) sıra rozetine geçirildi. */
.dossier-title-item {
  display: block;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  margin: 0 0 12px;
  padding: 13px 15px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-hairline);
  border-left: 3px solid var(--accent-primary-border);
  background: var(--bg-surface);
  box-shadow: 0 1px 2px rgba(28, 25, 23, 0.04);
  break-inside: avoid;
  page-break-inside: avoid;
  -webkit-column-break-inside: avoid;
  animation: kpmDossierDeskSettle 0.44s cubic-bezier(0.16, 1, 0.3, 1) both;
  transition: border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.2s ease;
}
.dossier-title-list > .dossier-title-item:nth-of-type(1) { animation-delay: 0ms; }
.dossier-title-list > .dossier-title-item:nth-of-type(2) { animation-delay: 55ms; }
.dossier-title-list > .dossier-title-item:nth-of-type(3) { animation-delay: 110ms; }
.dossier-title-list > .dossier-title-item:nth-of-type(4) { animation-delay: 165ms; }
.dossier-title-list > .dossier-title-item:nth-of-type(5) { animation-delay: 220ms; }
.dossier-title-list > .dossier-title-item:nth-of-type(6) { animation-delay: 275ms; }
.dossier-title-list > .dossier-title-item:nth-of-type(7) { animation-delay: 330ms; }
.dossier-title-list > .dossier-title-item:nth-of-type(8) { animation-delay: 385ms; }
.dossier-title-list > .dossier-title-item:nth-of-type(n+9) { animation-delay: 420ms; }
.dossier-title-item:hover,
.dossier-title-item:focus-within {
  background: var(--bg-surface-hover);
  border-color: var(--accent-primary-border);
  border-left-color: var(--accent-primary);
  box-shadow: 0 3px 10px rgba(28, 25, 23, 0.06);
}
.dossier-title-item .dossier-title {
  margin: 0;
  max-width: none;
  font-family: var(--font-sans);
  font-size: 0.96rem;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: -0.005em;
  color: var(--text-secondary);
}
.dossier-title-item:hover .dossier-title,
.dossier-title-item:focus-within .dossier-title {
  color: var(--text-primary);
}
.dossier-title-item .dossier-title-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: inherit;
  text-decoration: none;
  border-radius: var(--radius-xs);
}
.dossier-title-item .dossier-title-link:hover {
  color: var(--accent-primary-ink);
  text-decoration: none;
}
.dossier-title-main {
  display: inline-flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}
.dossier-title-main > span[itemprop="name"] {
  min-width: 0;
  overflow-wrap: anywhere;
}
.dossier-order-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  padding: 5px 8px;
  border-radius: var(--radius-xs);
  background: var(--accent-primary-soft);
  border: 1px solid var(--accent-primary-border);
  color: var(--accent-primary-ink);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.78rem;
  font-weight: 800;
  line-height: 1;
  flex-shrink: 0;
  transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease, box-shadow 0.22s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}
.dossier-title-item:hover .dossier-order-badge,
.dossier-title-item:focus-within .dossier-order-badge,
.dossier-title-link:hover .dossier-order-badge,
.dossier-title-link:focus-visible .dossier-order-badge {
  background: var(--accent-primary-hover);
  border-color: var(--accent-primary-hover);
  color: var(--btn-primary-text);
  box-shadow: 0 0 0 3px var(--accent-primary-ring), 0 0 14px var(--accent-primary-ring);
  transform: scale(1.05);
}
.dossier-title-arrow {
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--accent-primary-ink);
  opacity: 0.72;
  flex-shrink: 0;
  transition: transform 0.16s ease, opacity 0.16s ease;
}
.dossier-title-item:hover .dossier-title-arrow,
.dossier-title-item:focus-within .dossier-title-arrow {
  opacity: 1;
  transform: translateX(3px);
}
.dossier-pager {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid var(--border-hairline);
}
@media (min-width: 720px) {
  .dossier-pager {
    grid-template-columns: 1fr auto 1fr;
    align-items: stretch;
  }
}
.dossier-pager-link {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  padding: 14px 16px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  text-decoration: none;
  color: var(--text-primary);
  transition: border-color 0.16s ease, background-color 0.16s ease;
}
.dossier-pager-link:hover {
  border-color: var(--accent-primary-border);
  background: var(--accent-primary-soft);
  text-decoration: none;
}
.dossier-pager-link.is-next { text-align: right; }
.dossier-pager-all {
  align-items: center;
  text-align: center;
  font-weight: 700;
  color: var(--accent-primary-ink);
}
.dossier-pager-kicker {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--accent-primary-ink);
}
.dossier-pager-title {
  font-size: 0.88rem;
  font-weight: 700;
  line-height: 1.35;
  color: var(--text-primary);
}
.dossier-pager-empty { display: none; }
@media (min-width: 720px) {
  .dossier-pager-empty { display: block; }
}
.dossier-dates {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.78rem;
  color: var(--text-muted);
  margin-bottom: 18px;
}
.date-dot { color: var(--border-strong); }
.dossier-summary {
  font-size: 1.06rem;
  line-height: 1.68;
  color: var(--text-secondary);
  max-width: var(--measure);
  margin: 0;
  overflow-wrap: anywhere;
}

.dossier-subblock-title {
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  margin: 0 0 16px;
}
.metrics-ledger {
  margin-bottom: 32px;
  padding: 20px 24px;
  background: var(--bg-page);
  border-radius: var(--radius-sm);
}
.metrics-strip {
  display: grid;
  grid-template-columns: 1fr;
  gap: 18px 26px;
  margin: 0;
}
@media (min-width: 640px) {
  .metrics-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.metric-cell {
  padding-left: 0;
  min-width: 0;
}
.metric-label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-muted);
  margin: 0 0 4px;
  overflow-wrap: anywhere;
}
.metric-value {
  font-family: var(--font-display);
  font-variant-numeric: tabular-nums;
  font-size: 1.24rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 4px;
  line-height: 1.25;
  overflow-wrap: anywhere;
}
.metric-note {
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--text-secondary);
  margin: 0;
  overflow-wrap: anywhere;
}

.dossier-prose {
  max-width: var(--measure);
  margin-bottom: 36px;
}
.dossier-subheading {
  font-family: var(--font-display);
  font-size: 1.24rem;
  font-weight: 700;
  line-height: 1.3;
  color: var(--text-primary);
  margin: 30px 0 12px;
  padding-left: 0;
  overflow-wrap: anywhere;
}
.dossier-subheading:first-child { margin-top: 0; }
.dossier-paragraph {
  margin: 0 0 1.15em;
  font-size: 1rem;
  line-height: 1.78;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}
.dossier-list {
  margin: 10px 0 1.25em;
  padding-left: 22px;
  color: var(--text-secondary);
}
.dossier-list li {
  margin-bottom: 9px;
  line-height: 1.72;
  overflow-wrap: anywhere;
}

.timeline-box {
  border-top: 1px solid var(--border-hairline);
  padding-top: 24px;
}
.timeline-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}
.timeline-entry {
  display: grid;
  grid-template-columns: 1fr;
  gap: 6px 24px;
  padding: 14px 0;
}
.timeline-entry:last-child { padding-bottom: 0; }
@media (min-width: 640px) {
  .timeline-entry { grid-template-columns: 124px minmax(0, 1fr); }
}
.timeline-date {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--accent-primary-ink);
  padding-top: 3px;
}
.timeline-body {
  min-width: 0;
  padding-left: 18px;
  border-left: 2px solid var(--accent-primary-border);
}
.timeline-heading {
  display: block;
  font-size: 0.98rem;
  font-weight: 700;
  line-height: 1.4;
  color: var(--text-primary);
  margin-bottom: 6px;
  overflow-wrap: anywhere;
}
.timeline-detail {
  margin: 0 0 8px;
  font-size: 0.93rem;
  line-height: 1.66;
  color: var(--text-secondary);
  max-width: var(--measure);
  overflow-wrap: anywhere;
}
.timeline-source {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--text-muted);
  overflow-wrap: anywhere;
}

.monograph-opening {
  padding: 48px 0 56px;
  background: var(--bg-page);
}
.monograph-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 24px 48px;
  align-items: start;
  padding-top: 0;
}
@media (min-width: 820px) {
  .monograph-grid { grid-template-columns: minmax(220px, 0.75fr) minmax(0, 1.45fr); }
}
.monograph-heading {
  font-family: var(--font-display);
  font-size: clamp(2.1rem, 4vw, 3.1rem);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.025em;
  color: var(--text-primary);
  margin: 0;
}
.monograph-copy-col { padding-top: 6px; }
.monograph-lead {
  font-family: var(--font-display);
  font-size: clamp(1.14rem, 1.8vw, 1.34rem);
  line-height: 1.66;
  color: var(--text-primary);
  max-width: 60ch;
  margin: 0;
  overflow-wrap: anywhere;
}

.standards-band {
  background: var(--bg-surface-muted);
  padding: 52px 0 56px;
}
.standards-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 22px 24px;
}
@media (min-width: 820px) {
  .standards-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
.standard-col {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 24px;
  box-shadow: var(--shadow-card);
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.standard-num {
  display: block;
  font-family: var(--font-display);
  font-variant-numeric: tabular-nums;
  font-size: 1.6rem;
  font-weight: 700;
  color: var(--accent-primary-ink);
  margin-bottom: 10px;
}
.standard-title {
  font-family: var(--font-display);
  font-size: 1.16rem;
  font-weight: 700;
  margin: 0 0 10px;
  color: var(--text-primary);
}
.standard-desc {
  margin: 0;
  font-size: 0.94rem;
  line-height: 1.68;
  color: var(--text-secondary);
}

.source-code-section {
  padding: 56px 0 60px;
  background: var(--bg-page);
}
.source-code-card {
  background: var(--bg-surface);
  border: 1px solid var(--accent-primary-border);
  border-radius: var(--radius-md);
  padding: 28px 30px;
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 20px;
}
@media (min-width: 780px) {
  .source-code-card {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 32px;
  }
}
.source-code-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  max-width: 66ch;
}
.source-code-kicker {
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--accent-primary-ink);
}
.source-code-desc {
  margin: 0;
  font-size: 1rem;
  line-height: 1.7;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}
.source-code-repo-hint {
  margin: 0;
  font-size: 0.84rem;
  line-height: 1.5;
  color: var(--text-muted);
}
.source-code-repo-path {
  font-family: var(--font-mono);
  font-weight: 600;
  color: var(--text-secondary);
  word-break: break-all;
}
.source-code-action { flex-shrink: 0; }
.source-code-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 13px 22px;
  min-height: 46px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--accent-primary);
  background: var(--accent-primary);
  color: var(--btn-primary-text);
  text-decoration: none;
  font-size: 0.92rem;
  font-weight: 700;
  white-space: nowrap;
  transition: background-color 0.16s ease, border-color 0.16s ease, transform 0.16s ease, box-shadow 0.16s ease;
}
.source-code-btn:hover {
  background: var(--accent-primary-hover);
  border-color: var(--accent-primary-hover);
  text-decoration: none;
  box-shadow: var(--shadow-card-hover);
  transform: translateY(-1px);
}
.source-code-btn:active { transform: translateY(0); }
.source-code-btn:hover .ext-arrow { transform: translate(2px, -2px); }
.source-code-icon { flex-shrink: 0; }

.ecosystem-section {
  padding: 58px 0 64px;
  background: var(--bg-surface);
}
.ecosystem-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 24px 32px;
}
@media (min-width: 740px) {
  .ecosystem-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.ecosystem-item {
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 26px 28px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.ecosystem-kicker {
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--accent-primary-ink);
}
.ecosystem-domain {
  font-family: var(--font-display);
  font-size: clamp(1.35rem, 2.2vw, 1.72rem);
  font-weight: 700;
  letter-spacing: -0.015em;
  margin: 0;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}
.ecosystem-desc {
  margin: 0;
  font-size: 0.96rem;
  line-height: 1.68;
  color: var(--text-secondary);
  max-width: 54ch;
  overflow-wrap: anywhere;
}
.ecosystem-action {
  margin-top: auto;
  padding-top: 10px;
}
.about-ext-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  min-height: 44px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--accent-primary);
  background: var(--accent-primary);
  color: var(--btn-primary-text);
  text-decoration: none;
  font-family: var(--font-mono);
  font-size: 0.84rem;
  font-weight: 700;
  word-break: break-word;
  transition: background-color 0.16s ease, border-color 0.16s ease;
}
.about-ext-link:hover {
  background: var(--accent-primary-hover);
  border-color: var(--accent-primary-hover);
  text-decoration: none;
}
.ext-arrow {
  display: inline-block;
  transition: transform 0.16s ease;
}
.about-ext-link:hover .ext-arrow { transform: translate(2px, -2px); }
.about-blocked-link {
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--tone-alert-text);
}

.permalink-anchor {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  min-height: 26px;
  padding: 2px 7px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-page);
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-size: 0.74rem;
  font-weight: 700;
  text-decoration: none;
  -webkit-user-select: none;
  user-select: none;
  transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
}
.permalink-anchor:hover {
  border-color: var(--accent-primary);
  color: var(--accent-primary-ink);
  background: var(--accent-primary-soft);
  text-decoration: none;
}
.dossier-record-code {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.76rem;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: var(--radius-xs);
  background: var(--accent-primary-soft);
  border: 1px solid var(--accent-primary-border);
  color: var(--accent-primary-ink);
  white-space: nowrap;
}
.directory-institution-cue {
  font-size: 0.78rem;
  line-height: 1.45;
  color: var(--text-muted);
  margin: 0;
  overflow-wrap: anywhere;
}
.dossier-accountability-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px 20px;
  margin-top: 20px;
  padding: 16px 18px;
  border-radius: var(--radius-sm);
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
}
@media (min-width: 720px) {
  .dossier-accountability-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .dossier-accountability-grid.is-two-col { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.accountability-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.accountability-label {
  font-size: 0.74rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
}
.accountability-value {
  font-size: 0.88rem;
  font-weight: 600;
  line-height: 1.45;
  color: var(--text-primary);
  overflow-wrap: anywhere;
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.evidence-ext-link,
.timeline-source-link,
.inline-internal-link {
  color: var(--accent-primary-ink);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
  overflow-wrap: anywhere;
}
.evidence-ext-link:hover,
.timeline-source-link:hover,
.inline-internal-link:hover {
  color: var(--accent-primary-hover);
}
.inline-internal-link:focus-visible {
  outline: 2px solid var(--accent-primary);
  outline-offset: 2px;
  border-radius: 3px;
}
.solution-progress-box {
  margin: 0 0 34px;
  padding: 22px 24px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface-muted);
  border: 1px solid var(--border-subtle);
  border-left: 4px solid var(--accent-primary);
}
.solution-progress-box:target,
.solution-hub:target,
.related-refs-box:target,
.pdf-archive-box:target,
.pdf-doc-card:target,
.timeline-entry:target,
.activity-card-link:target,
.observation-card:target,
.petition-anchors-section:target,
.petition-impact-box:target,
.petition-related-page-section:target {
  border-color: var(--accent-primary);
  box-shadow: 0 0 0 3px var(--accent-primary-ring);
}
.related-refs-box:target {
  border-color: var(--tyrant-red);
  box-shadow: 0 0 0 4px var(--tyrant-red-ring), 0 12px 30px rgba(184, 20, 34, 0.22);
}
.solution-progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
}
.solution-progress-head .dossier-subblock-title { margin: 0; }
.progress-status-banner {
  padding: 12px 14px;
  border-radius: var(--radius-xs);
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  margin-bottom: 16px;
}
.progress-status-kicker {
  display: block;
  font-size: 0.74rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--accent-primary-ink);
  margin-bottom: 4px;
}
.progress-status-text {
  margin: 0;
  font-size: 0.94rem;
  font-weight: 600;
  line-height: 1.55;
  color: var(--text-primary);
}

/* Yeniden Tasarlanan Zero-JS Cozum Onerileri ve Iyilestirme Hedefi Odak Bileseni */
.solution-hub {
  margin: 0 0 36px;
  padding: 26px 26px 24px;
  border-radius: var(--radius-md);
  background: linear-gradient(180deg, var(--accent-primary-soft) 0%, var(--bg-surface) 38%, var(--bg-page) 100%);
  border: 1px solid var(--accent-primary-border);
  box-shadow: 0 10px 28px rgba(28, 25, 23, 0.05);
}
.solution-hub-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--accent-primary-border);
}
.solution-hub-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.solution-hub-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  width: fit-content;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--bg-surface);
  border: 1px solid var(--accent-primary-border);
  color: var(--accent-primary-ink);
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.solution-hub-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.42rem;
  line-height: 1.24;
  letter-spacing: -0.015em;
  color: var(--text-primary);
}
.solution-hub-head-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.solution-steps-count-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--accent-primary);
  color: var(--btn-primary-text);
  font-size: 0.74rem;
  font-weight: 700;
  white-space: nowrap;
}
.solution-flow-strip {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  align-items: stretch;
  margin-bottom: 22px;
}
@media (min-width: 720px) {
  .solution-flow-strip {
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    gap: 12px;
  }
}
.solution-flow-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 15px 16px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  min-width: 0;
}
.solution-flow-card.is-target {
  border-color: var(--accent-primary-border);
  background: var(--bg-surface);
  box-shadow: inset 3px 0 0 var(--accent-primary);
}
.solution-flow-label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
}
.solution-flow-card.is-target .solution-flow-label {
  color: var(--accent-primary-ink);
}
.solution-flow-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.solution-flow-dot.is-now { background: var(--tone-warning-text); }
.solution-flow-dot.is-goal { background: var(--accent-primary); }
.solution-flow-copy {
  margin: 0;
  font-size: 0.92rem;
  font-weight: 600;
  line-height: 1.55;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}
.solution-flow-meta {
  margin-top: auto;
  font-size: 0.77rem;
  font-weight: 600;
  color: var(--text-muted);
  overflow-wrap: anywhere;
}
.solution-flow-arrow {
  display: none;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  font-weight: 800;
  color: var(--accent-primary-ink);
  padding: 0 2px;
}
@media (min-width: 720px) {
  .solution-flow-arrow { display: flex; }
}
.solution-group-block + .solution-group-block {
  margin-top: 20px;
}
.solution-group-heading {
  margin: 0 0 12px;
  font-size: 1.02rem;
  font-weight: 700;
  color: var(--text-primary);
}
.solution-prose-lead {
  margin: 0 0 12px;
  font-size: 0.95rem;
  line-height: 1.65;
  color: var(--text-secondary);
}
.solution-steps-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}
@media (min-width: 760px) {
  .solution-steps-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.solution-step-card {
  display: flex;
  align-items: flex-start;
  gap: 13px;
  padding: 16px 16px 15px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
  min-width: 0;
}
.solution-step-card:hover {
  transform: translateY(-2px);
  border-color: var(--accent-primary-border);
  box-shadow: 0 8px 20px rgba(28, 25, 23, 0.06);
}
.solution-step-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--accent-primary-soft);
  border: 1px solid var(--accent-primary-border);
  color: var(--accent-primary-ink);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.86rem;
  font-weight: 800;
  flex-shrink: 0;
  transition: background-color 0.18s ease, color 0.18s ease;
}
.solution-step-card:hover .solution-step-badge {
  background: var(--accent-primary);
  color: var(--btn-primary-text);
}
.solution-step-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding-top: 2px;
  min-width: 0;
}
.solution-step-text {
  margin: 0;
  font-size: 0.93rem;
  line-height: 1.58;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}
.solution-action-disclosure {
  margin-top: 18px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  overflow: hidden;
}
.solution-action-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 13px 16px;
  cursor: pointer;
  list-style: none;
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--accent-primary-ink);
}
.solution-action-summary::-webkit-details-marker { display: none; }
.solution-action-summary:hover {
  background: var(--accent-primary-soft);
}
.solution-action-disclosure[open] .solution-action-chevron {
  transform: rotate(180deg);
}
.solution-action-chevron {
  transition: transform 0.18s ease;
}
.solution-action-body {
  padding: 14px 16px 16px;
  border-top: 1px solid var(--border-hairline);
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--text-secondary);
}
.solution-action-body p {
  margin: 0 0 12px;
}
.solution-action-links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

/* Harekete Gecelim! — Yuksek Enerjili Diktator-Deviren Kirmizi Eylem Adacigi */
.related-refs-box {
  position: relative;
  overflow: hidden;
  margin: 0 0 36px;
  padding: 24px 26px 26px;
  border-radius: var(--radius-md);
  background: linear-gradient(145deg, #FFF7F7 0%, #FDE8EA 62%, #FBDCE0 100%);
  border: 2px solid var(--tyrant-red);
  box-shadow: 0 12px 30px rgba(184, 20, 34, 0.16), 0 2px 6px rgba(28, 25, 23, 0.06);
}
.related-refs-box::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 6px;
  background: linear-gradient(90deg, #940E1A 0%, #B81422 52%, #D4202F 100%);
}
.related-refs-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}
.related-refs-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}
.related-refs-eyebrow {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  padding: 4px 11px;
  border-radius: 999px;
  background: var(--tyrant-red);
  color: #FFFFFF;
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.related-refs-heading {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.015em;
  color: #7D0B16;
}
.related-refs-box .permalink-anchor {
  border-color: rgba(184, 20, 34, 0.34);
  color: #7D0B16;
  background: rgba(255, 255, 255, 0.82);
}
.related-refs-box .permalink-anchor:hover,
.related-refs-box .permalink-anchor:focus-visible {
  background: var(--tyrant-red);
  border-color: var(--tyrant-red);
  color: #FFFFFF;
}
.related-refs-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}
@media (min-width: 680px) {
  .related-refs-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .related-refs-grid.is-single {
    grid-template-columns: 1fr;
  }
}
.related-ref-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px;
  border-radius: var(--radius-sm);
  background: #FFFFFF;
  border: 1.5px solid rgba(184, 20, 34, 0.34);
  border-left: 5px solid var(--tyrant-red);
  text-decoration: none;
  color: inherit;
  box-shadow: 0 4px 14px rgba(125, 11, 22, 0.09);
  transition: border-color 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
  min-width: 0;
}
.related-ref-card:hover,
.related-ref-card:focus-visible {
  border-color: var(--tyrant-red);
  background: #FFFDFD;
  transform: translateY(-2px);
  box-shadow: 0 12px 26px rgba(184, 20, 34, 0.22), 0 3px 8px rgba(28, 25, 23, 0.06);
  text-decoration: none;
}
.related-ref-card:focus-visible {
  outline: 3px solid var(--tyrant-red);
  outline-offset: 2px;
}
.related-ref-main {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.related-ref-kicker {
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #9A101D;
}
.related-ref-title {
  font-size: 1.04rem;
  font-weight: 800;
  line-height: 1.32;
  color: #1C1917;
  overflow-wrap: anywhere;
}
.related-ref-note {
  font-size: 0.87rem;
  line-height: 1.52;
  color: #332F2B;
  overflow-wrap: anywhere;
}
.related-ref-cta-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 10px 15px;
  border-radius: var(--radius-xs);
  background: var(--tyrant-red);
  color: #FFFFFF;
  font-size: 0.84rem;
  font-weight: 800;
  letter-spacing: 0.01em;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background-color 0.18s ease, transform 0.18s ease;
}
.related-ref-card:hover .related-ref-cta-pill,
.related-ref-card:focus-visible .related-ref-cta-pill {
  background: var(--tyrant-red-hover);
}
.related-ref-arrow {
  font-size: 1.02rem;
  font-weight: 800;
  color: inherit;
  transition: transform 0.18s ease;
}
.related-ref-card:hover .related-ref-arrow {
  transform: translateX(2px);
}

/* Resmi Belgeler ve PDF Kaynakca Arsivi */
.pdf-archive-box {
  margin: 0 0 36px;
  padding: 22px 24px;
  border-radius: var(--radius-md);
  background: var(--bg-page);
  border: 1px solid var(--border-subtle);
}
.pdf-archive-lead {
  margin: 6px 0 0;
  font-size: 0.86rem;
  line-height: 1.5;
  color: var(--text-secondary);
}
.pdf-doc-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.pdf-doc-card {
  padding: 18px 18px 16px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.pdf-doc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
}
.pdf-doc-badges {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.pdf-doc-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  border-radius: 6px;
  background: var(--bg-surface-muted);
  border: 1px solid var(--border-subtle);
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 800;
  color: var(--text-primary);
}
.pdf-doc-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 800;
  border: 1px solid transparent;
}
.pdf-doc-badge.is-dilekce {
  background: #E8F2FC;
  color: #0E4D92;
  border-color: rgba(14, 77, 146, 0.28);
}
.pdf-doc-badge.is-cevap {
  background: #E7F6EC;
  color: #126133;
  border-color: rgba(18, 97, 51, 0.28);
}
.pdf-doc-badge.is-tutanak {
  background: #FEF3E1;
  color: #854D0E;
  border-color: rgba(133, 77, 14, 0.28);
}
.pdf-doc-badge.is-rapor,
.pdf-doc-badge.is-ek {
  background: var(--bg-surface-muted);
  color: var(--text-secondary);
  border-color: var(--border-subtle);
}
.pdf-doc-number,
.pdf-doc-size {
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--text-muted);
}
.pdf-doc-date {
  font-family: var(--font-mono);
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text-muted);
}
.pdf-doc-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.38;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}
.pdf-doc-institution {
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.45;
  color: var(--text-secondary);
}
.pdf-doc-summary {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.58;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}
.pdf-doc-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 2px;
}
.pdf-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 40px;
  padding: 8px 14px;
  border-radius: var(--radius-xs);
  font-size: 0.84rem;
  font-weight: 700;
  text-decoration: none;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}
.pdf-action-btn.is-open {
  background: var(--accent-primary);
  border: 1px solid var(--accent-primary);
  color: var(--btn-primary-text);
}
.pdf-action-btn.is-open:hover {
  background: var(--accent-primary-hover);
  border-color: var(--accent-primary-hover);
  text-decoration: none;
}
.pdf-action-btn.is-download {
  background: var(--bg-page);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
}
.pdf-action-btn.is-download:hover {
  border-color: var(--accent-primary);
  color: var(--accent-primary-ink);
  text-decoration: none;
}
.pdf-preview-note,
.pdf-missing-note {
  margin: 0;
  font-size: 0.82rem;
  color: var(--text-muted);
}
.pdf-doc-details {
  border-top: 1px solid var(--border-hairline);
  padding-top: 8px;
}
.pdf-doc-details-trigger {
  cursor: pointer;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--accent-primary-ink);
}
.pdf-doc-details-body {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin-top: 8px;
  font-size: 0.8rem;
  color: var(--text-secondary);
}
.timeline-date-col {
  display: flex;
  align-items: center;
  gap: 8px;
  align-self: start;
}
.timeline-permalink {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--text-muted);
  text-decoration: none;
  padding: 1px 5px;
  border-radius: 3px;
  border: 1px solid var(--border-hairline);
}
.timeline-permalink:hover {
  color: var(--accent-primary-ink);
  border-color: var(--accent-primary);
}

.activities-section,
.activities-theme {
  --accent-primary: #B81422;
  --accent-primary-hover: #940E1A;
  --accent-primary-soft: #FDEEEE;
  --accent-primary-ink: #9A101D;
  --accent-primary-border: rgba(184, 20, 34, 0.30);
  --accent-primary-ring: rgba(184, 20, 34, 0.22);
  --shadow-card-hover: 0 10px 26px rgba(184, 20, 34, 0.14), 0 2px 6px rgba(28, 25, 23, 0.05);
}
.activities-section {
  padding: 58px 0 64px;
  background: var(--bg-surface);
  border-top: 1px solid var(--border-hairline);
}
.activities-section .civic-btn-ghost {
  border-color: var(--accent-primary-border);
  color: var(--accent-primary-ink);
}
.activities-section .civic-btn-ghost:hover {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: var(--btn-primary-text);
}
.activities-section .status-tag {
  background: #FBE4E6;
  border-color: #B81422;
  color: #7D0B16;
}
.activities-theme .breadcrumb-nav a {
  color: var(--freedom-blue-ink);
}
.activities-theme .breadcrumb-nav a:focus-visible {
  outline-color: var(--freedom-blue-ink);
}
.activities-theme .section-count-note {
  background: var(--freedom-blue-soft);
  color: var(--freedom-blue-ink);
  border-color: var(--freedom-blue-border);
}
.activities-theme .civic-disclosure {
  border-color: var(--accent-primary-border);
}
.activities-theme .civic-disclosure-trigger {
  color: var(--accent-primary-ink);
}
.activities-theme .civic-disclosure-trigger:hover {
  background: var(--accent-primary-soft);
  color: var(--accent-primary-hover);
}
.activities-theme .civic-disclosure-trigger:focus-visible {
  outline-color: var(--accent-primary);
}
.activities-theme .civic-disclosure[open] .civic-disclosure-trigger {
  border-bottom-color: var(--accent-primary-border);
  background: var(--accent-primary-soft);
}
.activities-theme .status-tag {
  background: #FBE4E6;
  border-color: #B81422;
  color: #7D0B16;
}
.activities-theme .activity-cat-pill {
  background: var(--accent-primary-soft);
  border-color: var(--accent-primary-border);
  color: var(--accent-primary-ink);
}
.activities-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 22px 24px;
}
@media (min-width: 720px) {
  .activities-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.activity-card-link {
  position: relative;
  overflow: hidden;
  background: var(--bg-page);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 24px 26px 22px;
  box-shadow: var(--shadow-card);
  text-decoration: none;
  color: inherit;
  display: flex;
  flex-direction: column;
  gap: 13px;
  min-width: 0;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease, box-shadow 0.22s ease, background-color 0.2s ease;
}
.activity-card-link::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--accent-primary);
  opacity: 0.32;
  transform: scaleX(0.22);
  transform-origin: left center;
  transition: opacity 0.22s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}
.activity-card-link:hover,
.activity-card-link:focus-visible {
  transform: translateY(-3px);
  border-color: var(--accent-primary-border);
  background: var(--bg-surface);
  box-shadow: var(--shadow-card-hover);
  text-decoration: none;
}
.activity-card-link:hover::before,
.activity-card-link:focus-visible::before {
  opacity: 1;
  transform: scaleX(1);
}
.activity-card-link:active { transform: translateY(-1px); }
.activity-card-link:focus-visible {
  outline: 3px solid var(--accent-primary);
  outline-offset: 2px;
  box-shadow: 0 0 0 5px var(--accent-primary-ring), var(--shadow-card-hover);
}
.activity-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}
.activity-cat-pill {
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 800;
  padding: 3px 9px;
  border-radius: var(--radius-xs);
  background: var(--accent-primary-soft);
  border: 1px solid var(--accent-primary-border);
  color: var(--accent-primary-ink);
}
.activity-title {
  font-family: var(--font-display);
  font-size: 1.32rem;
  font-weight: 700;
  line-height: 1.26;
  letter-spacing: -0.015em;
  color: var(--text-primary);
  margin: 2px 0 0;
  overflow-wrap: anywhere;
  transition: color 0.18s ease;
}
.activity-card-link:hover .activity-title,
.activity-card-link:focus-visible .activity-title {
  color: var(--accent-primary-ink);
}
.activity-summary {
  margin: 0;
  font-size: 0.94rem;
  line-height: 1.64;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}
.activity-card-meta-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  padding: 9px 12px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  font-size: 0.78rem;
}
.activity-context-cue {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--text-primary);
}
.activity-updated-cue {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.74rem;
  color: var(--text-muted);
}
.activity-card-foot {
  margin-top: auto;
  padding-top: 4px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}
.activity-open-cue {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 14px;
  min-height: 38px;
  border-radius: var(--radius-sm);
  background: var(--accent-primary-soft);
  color: var(--accent-primary-ink);
  font-size: 0.83rem;
  font-weight: 700;
  transition: background-color 0.18s ease, color 0.18s ease;
}
.activity-card-link:hover .activity-open-cue,
.activity-card-link:focus-visible .activity-open-cue {
  background: var(--accent-primary);
  color: var(--btn-primary-text);
}
.activity-card-link:hover .cue-arrow,
.activity-card-link:focus-visible .cue-arrow {
  transform: translateX(4px);
}
.activity-subblock-heading {
  font-family: var(--font-display);
  font-size: 1.24rem;
  font-weight: 700;
  line-height: 1.28;
  color: var(--text-primary);
  margin: 0;
}
.observations-section,
.petition-section,
.petition-anchors-section,
.petition-channels-section {
  margin: 0 0 32px;
  padding-top: 24px;
  border-top: 1px solid var(--border-hairline);
}
.petition-anchors-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}
@media (min-width: 680px) {
  .petition-anchors-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.petition-anchor-item {
  display: flex;
  min-width: 0;
}
.petition-anchor-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  min-width: 0;
  padding: 20px 20px 18px;
  border-radius: var(--radius-md);
  background: var(--bg-page);
  border: 1.5px solid var(--accent-primary-border);
  border-top: 4px solid var(--accent-primary);
  color: inherit;
  text-decoration: none;
  box-shadow: var(--shadow-card);
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
}
.petition-anchor-card:hover,
.petition-anchor-card:focus-visible {
  background: #FFFFFF;
  border-color: var(--accent-primary);
  transform: translateY(-2px);
  box-shadow: var(--shadow-card-hover);
  text-decoration: none;
}
.petition-anchor-card:focus-visible {
  outline: 3px solid var(--accent-primary);
  outline-offset: 2px;
}
.petition-anchor-top {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.petition-anchor-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 30px;
  padding: 0 8px;
  border-radius: 6px;
  background: var(--accent-primary);
  color: #FFFFFF;
  font-family: var(--font-mono);
  font-size: 0.86rem;
  font-weight: 800;
  flex-shrink: 0;
}
.petition-anchor-badge {
  font-size: 0.74rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--accent-primary-ink);
  background: var(--accent-primary-soft);
  border: 1px solid var(--accent-primary-border);
  border-radius: 999px;
  padding: 3px 10px;
}
.petition-anchor-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.08rem;
  font-weight: 700;
  line-height: 1.34;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}
.petition-anchor-summary {
  margin: 0;
  font-size: 0.89rem;
  line-height: 1.56;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}
.petition-anchor-foot {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--border-hairline);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.petition-anchor-inst {
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--text-muted);
  overflow-wrap: anywhere;
}
.petition-anchor-cta {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.84rem;
  font-weight: 800;
  color: var(--accent-primary-ink);
  white-space: nowrap;
}
.petition-anchor-card:hover .petition-anchor-cta {
  color: var(--accent-primary-hover);
}
.petition-related-page-section {
  margin: 0 0 34px;
  padding: 24px 26px;
  border-radius: var(--radius-md);
  background: var(--bg-page);
  border: 2px solid var(--freedom-blue-border);
  box-shadow: var(--shadow-card);
}
.petition-related-page-heading {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.32rem;
  font-weight: 800;
  line-height: 1.24;
  color: var(--freedom-blue-ink);
}
.petition-related-page-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.petition-related-page-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 20px 22px;
  border-radius: var(--radius-sm);
  background: #FFFFFF;
  border: 1.5px solid var(--freedom-blue-border);
  border-left: 5px solid var(--freedom-blue);
  text-decoration: none;
  color: inherit;
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
  min-width: 0;
}
.petition-related-page-card:hover,
.petition-related-page-card:focus-visible {
  border-color: var(--freedom-blue);
  transform: translateY(-2px);
  box-shadow: 0 10px 24px rgba(15, 95, 166, 0.16), 0 2px 6px rgba(28, 25, 23, 0.05);
  text-decoration: none;
}
.petition-related-page-card:focus-visible {
  outline: 3px solid var(--freedom-blue);
  outline-offset: 2px;
}
.petition-related-page-main {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.petition-related-page-kicker {
  font-size: 0.74rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--freedom-blue-ink);
}
.petition-related-page-title {
  font-family: var(--font-display);
  font-size: 1.18rem;
  font-weight: 800;
  line-height: 1.3;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}
.petition-related-page-note {
  font-size: 0.9rem;
  line-height: 1.55;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}
.petition-related-page-cta {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 11px 16px;
  border-radius: var(--radius-xs);
  background: var(--freedom-blue);
  color: #FFFFFF;
  font-size: 0.86rem;
  font-weight: 800;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background-color 0.18s ease;
}
.petition-related-page-card:hover .petition-related-page-cta,
.petition-related-page-card:focus-visible .petition-related-page-cta {
  background: var(--freedom-blue-hover);
}
.petition-subpage-context-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  margin-top: 14px;
}
.petition-subpage-inst-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: var(--radius-xs);
  background: var(--accent-primary-soft);
  border: 1px solid var(--accent-primary-border);
  color: var(--accent-primary-ink);
  font-size: 0.84rem;
  line-height: 1.4;
}
.petition-subpage-dossier-link {
  display: inline-flex;
  align-items: center;
  padding: 7px 12px;
  border-radius: var(--radius-xs);
  background: var(--freedom-blue-soft);
  border: 1px solid var(--freedom-blue-border);
  color: var(--freedom-blue-ink);
  font-size: 0.84rem;
  font-weight: 700;
  text-decoration: none;
}
.petition-subpage-dossier-link:hover,
.petition-subpage-dossier-link:focus-visible {
  background: var(--freedom-blue);
  color: #FFFFFF;
  text-decoration: none;
}
.toc-back-links {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--border-hairline);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.toc-back-link {
  display: block;
  font-size: 0.82rem;
  font-weight: 700;
  line-height: 1.42;
  color: var(--accent-primary-ink);
  text-decoration: none;
}
.toc-back-link:hover,
.toc-back-link:focus-visible {
  text-decoration: underline;
}
.observation-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.observation-card {
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
  border-left: 3px solid var(--accent-primary);
  border-radius: var(--radius-sm);
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.observation-card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
}
.observation-route {
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--accent-primary-ink);
  overflow-wrap: anywhere;
}
.observation-date {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.76rem;
  color: var(--text-muted);
}
.observation-note {
  margin: 0;
  font-size: 0.95rem;
  line-height: 1.64;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}
.observation-card-foot {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--text-muted);
}
.petition-copy-workspace {
  position: relative;
}
.petition-copy-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  margin: 0 0 10px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  -webkit-user-select: none;
  user-select: none;
}
.petition-copy-toolbar-label {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--text-secondary);
  white-space: nowrap;
}
.petition-copy-mode-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  flex: 1 1 auto;
}
.petition-mode-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  padding: 6px 12px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-page);
  color: var(--text-secondary);
  font-size: 0.84rem;
  font-weight: 600;
  line-height: 1.25;
  cursor: pointer;
  -webkit-user-select: none;
  user-select: none;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.petition-mode-pill:hover {
  border-color: var(--accent-primary-border);
  background: var(--accent-primary-soft);
  color: var(--accent-primary-ink);
}
.petition-mode-radio--free-select:checked ~ .petition-copy-toolbar .petition-mode-pill--free-select,
.petition-mode-radio--section:checked ~ .petition-copy-toolbar .petition-mode-pill--section {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: var(--btn-primary-text);
  font-weight: 700;
}
.petition-mode-radio--free-select:focus-visible ~ .petition-copy-toolbar .petition-mode-pill--free-select,
.petition-mode-radio--section:focus-visible ~ .petition-copy-toolbar .petition-mode-pill--section {
  outline: 3px solid var(--accent-primary-ink);
  outline-offset: 2px;
}
/* [TESPİT EDİLEN SÜRÜM: V9.27.0] -> [DÜZELTİLEN SÜRÜM: V9.27.1]
 * [HATA NEDENİ] .petition-copy-guides ve .petition-copy-hint üzerindeki user-select: none kuralı, hazır dilekçe sayfalarında Seçim kipi altındaki Tamamını Seç / Bölüm-Paragraf Seç / Serbest Kısmi Seçim açıklamalarının ziyaretçiler tarafından fare veya dokunuşla serbestçe seçilmesini engelliyordu.
 * [ÇÖZÜM VE ÖNLEM] Açıklama bloğu ve ipucu paragrafları user-select: text ve cursor: text ile serbest metin seçimine açıldı; kip düğmeleri (.petition-mode-pill) ve dilekçe kutusu seçim kipleri (.petition-draft-box) korundu. */
.petition-copy-guides {
  margin: 0 0 12px;
  -webkit-user-select: text;
  user-select: text;
}
.petition-copy-hint {
  display: none;
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.58;
  color: var(--text-secondary);
  -webkit-user-select: text;
  user-select: text;
  cursor: text;
}
.petition-copy-hint strong {
  color: var(--text-primary);
}
.petition-free-select-lead {
  margin: 0 0 8px;
}
.petition-os-select-tips {
  list-style: none;
  margin: 0;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  font-size: 0.86rem;
  line-height: 1.52;
  color: var(--text-secondary);
}
.petition-os-select-tips li {
  margin: 0;
}
.petition-os-select-tips kbd {
  display: inline-block;
  padding: 1px 5px;
  border-radius: 4px;
  border: 1px solid var(--border-subtle);
  border-bottom-width: 2px;
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: 0.8em;
  font-weight: 700;
  line-height: 1.3;
  vertical-align: baseline;
}
.petition-mode-radio--free-select:checked ~ .petition-copy-guides .petition-copy-hint--free-select,
.petition-mode-radio--section:checked ~ .petition-copy-guides .petition-copy-hint--section {
  display: block;
}
.petition-draft-box {
  margin: 0;
  padding: 20px 22px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  border-left: 4px solid var(--accent-primary);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 0.95rem;
  line-height: 1.68;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
  -webkit-user-select: text;
  user-select: text;
  cursor: text;
}
.petition-draft-block {
  border-radius: 2px;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
  transition: background-color 0.14s ease, box-shadow 0.14s ease;
}
/* [TESPİT EDİLEN SÜRÜM: V9.30.4] -> [DÜZELTİLEN SÜRÜM: V9.30.5]
 * [HATA NEDENİ] Tamamını Seç kipindeki user-select: all, pointer-events: none ve :hover açık kırmızı
 * kaplama kuralları cihaz yeteneği ayrımı olmadan tüm ortamlara uygulandığından, Android/mobil
 * dokunmatik cihazlarda kullanıcı dilekçeyi kaydırırken veya kazara dokunduğunda metnin tamamı
 * istenmeden seçilip renkleniyordu.
 * [ÇÖZÜM VE ÖNLEM] Tamamını Seç otomatik tam seçim ve kutu vurgusu yalnızca @media (hover: hover)
 * and (pointer: fine) masaüstü/fare ortamlarına sınırlandı; @media (hover: none), (pointer: coarse)
 * dokunmatik/mobil ortamlarda doğal user-select: text, pointer-events: auto, şeffaf tap-highlight ve
 * renksiz arka plan korunarak kesintisiz kaydırma ve standart metin seçme özgürlüğü sağlandı. */
/* [V9.30.5 -> V9.31.0] Eski otomatik Tamamını Seç (user-select: all + kırmızı kaplama) ile ayrı
 * Serbest Kısmi Seçim kipi tamamen kaldırıldı. Yeni varsayılan Serbest Seçim kipinde sol tık
 * otomatik tam seçim yapmaz ve normal/hover/active/focus durumlarında metin boyanmaz; kullanıcı
 * kendi işletim sistemi/tarayıcısının yerel "Tümünü Seç / Hepsini Seç" veya serbest seçim araçlarını kullanır. */
.petition-mode-radio--free-select:checked ~ .petition-draft-box,
.petition-mode-radio--free-select:checked ~ .petition-draft-box .petition-draft-block {
  -webkit-user-select: text;
  user-select: text;
  cursor: text;
  pointer-events: auto;
}
.petition-mode-radio--free-select:checked ~ .petition-draft-box .petition-draft-block,
.petition-mode-radio--free-select:checked ~ .petition-draft-box:hover .petition-draft-block,
.petition-mode-radio--free-select:checked ~ .petition-draft-box:active .petition-draft-block,
.petition-mode-radio--free-select:checked ~ .petition-draft-box:focus .petition-draft-block,
.petition-mode-radio--free-select:checked ~ .petition-draft-box:focus-within .petition-draft-block,
.petition-mode-radio--free-select:checked ~ .petition-draft-box:focus-visible .petition-draft-block,
.petition-mode-radio--free-select:checked ~ .petition-draft-box .petition-draft-block:hover,
.petition-mode-radio--free-select:checked ~ .petition-draft-box .petition-draft-block:active {
  background: transparent;
  box-shadow: none;
}
.petition-mode-radio--section:checked ~ .petition-draft-box {
  -webkit-user-select: text;
  user-select: text;
  cursor: default;
}
.petition-mode-radio--section:checked ~ .petition-draft-box .petition-draft-block {
  -webkit-user-select: all;
  user-select: all;
  cursor: pointer;
}
.petition-mode-radio--section:checked ~ .petition-draft-box .petition-draft-block strong {
  pointer-events: none;
}
.petition-mode-radio--section:checked ~ .petition-draft-box .petition-draft-block:hover {
  background: var(--accent-primary-soft);
  box-shadow: 0 0 0 2px var(--accent-primary-soft);
}
.petition-draft-box strong {
  font-weight: 700;
  color: var(--text-primary);
}
.petition-draft-box:focus-visible {
  outline: 3px solid var(--accent-primary);
  outline-offset: 2px;
}
.petition-char-meta {
  margin: 10px 0 0;
  padding: 0 2px;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 8px;
  font-size: 0.84rem;
  line-height: 1.5;
  color: var(--text-muted);
  -webkit-user-select: none;
  user-select: none;
}
.petition-char-meta-count {
  font-variant-numeric: tabular-nums;
  color: var(--text-secondary);
}
.petition-char-count-value {
  font-family: var(--font-mono);
  font-weight: 700;
  color: var(--text-primary);
}
.petition-channels-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}
@media (min-width: 680px) {
  .petition-channels-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .petition-channels-grid.is-single { grid-template-columns: minmax(0, 1fr); }
}
.petition-channel-card {
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-sm);
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.petition-channel-name {
  margin: 0;
  font-size: 0.98rem;
  font-weight: 700;
  color: var(--text-primary);
}
.petition-channel-note {
  margin: 0;
  font-size: 0.87rem;
  line-height: 1.56;
  color: var(--text-secondary);
}
.petition-channel-card .evidence-ext-link { margin-top: auto; }
.petition-impact-box {
  margin: 0 0 32px;
  padding: 22px 24px;
  border-radius: var(--radius-md);
  background: var(--accent-primary-soft);
  border: 1px solid var(--accent-primary-border);
}
.petition-impact-text {
  margin: 0;
  font-size: 0.96rem;
  line-height: 1.7;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}
.activity-source-note {
  margin: 0 0 24px;
  font-size: 0.86rem;
  color: var(--text-muted);
}
.civic-disclosure {
  margin-bottom: 26px;
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  box-shadow: var(--shadow-card);
}
.civic-disclosure-trigger {
  padding: 14px 18px;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-weight: 700;
  font-size: 0.92rem;
  color: var(--accent-primary-ink);
  cursor: pointer;
  list-style: none;
}
.civic-disclosure-trigger::-webkit-details-marker { display: none; }
.civic-disclosure[open] .civic-disclosure-trigger {
  border-bottom: 1px solid var(--border-hairline);
}
.civic-disclosure-body {
  padding: 14px 18px 16px;
  font-size: 0.92rem;
  line-height: 1.65;
  color: var(--text-secondary);
}
.civic-disclosure-list {
  margin: 0;
  padding-left: 20px;
}
.civic-disclosure-list li { margin-bottom: 6px; }

.news-theme {
  --accent-primary: #B81422;
  --accent-primary-hover: #940E1A;
  --accent-primary-soft: #FDEEEE;
  --accent-primary-ink: #9A101D;
  --accent-primary-border: rgba(184, 20, 34, 0.30);
  --accent-primary-ring: rgba(184, 20, 34, 0.22);
  --shadow-card-hover: 0 10px 26px rgba(184, 20, 34, 0.14), 0 2px 6px rgba(28, 25, 23, 0.05);
}
.news-theme .breadcrumb-nav a {
  color: var(--freedom-blue-ink);
}
.news-theme .breadcrumb-nav a:focus-visible {
  outline-color: var(--freedom-blue-ink);
}
.news-theme .section-count-note {
  background: var(--freedom-blue-soft);
  color: var(--freedom-blue-ink);
  border-color: var(--freedom-blue-border);
}
.news-scope-note {
  --accent-primary: var(--freedom-blue);
  --accent-primary-hover: var(--freedom-blue-hover);
  --accent-primary-soft: var(--freedom-blue-soft);
  --accent-primary-ink: var(--freedom-blue-ink);
  --accent-primary-border: var(--freedom-blue-border);
  --accent-primary-ring: var(--freedom-blue-ring);
  margin: 0 0 28px;
  padding: 16px 20px;
  border-radius: var(--radius-md);
  background: var(--freedom-blue-soft);
  border: 1px solid var(--freedom-blue-border);
  border-left: 4px solid var(--freedom-blue);
  box-shadow: var(--shadow-card);
  font-size: 0.94rem;
  line-height: 1.66;
  color: var(--text-primary);
}
.news-scope-note a {
  color: var(--freedom-blue-ink);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 4px;
  text-decoration-thickness: 1.5px;
}
.news-scope-note a:hover {
  color: var(--freedom-blue-hover);
  text-decoration-thickness: 2px;
}
.news-scope-note a:focus-visible {
  outline: 3px solid var(--freedom-blue-ink);
  outline-offset: 2px;
}
.news-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
}
.news-card {
  position: relative;
  overflow: hidden;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  min-width: 0;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease, box-shadow 0.22s ease;
}
.news-card-inner {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}
@media (min-width: 720px) {
  .news-card-inner:has(.news-card-media) {
    flex-direction: row;
    align-items: stretch;
  }
  .news-card-inner:has(.news-card-media) .news-card-media {
    width: 300px;
    max-width: 36%;
    aspect-ratio: 16 / 10;
    border-bottom: 0;
    border-right: 1px solid var(--border-hairline);
  }
}
.news-detail-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.news-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--accent-primary);
  opacity: 0.34;
  transform: scaleX(0.22);
  transform-origin: left center;
  z-index: 3;
  transition: opacity 0.22s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}
.news-card:hover,
.news-card:has(.news-card-primary-link:focus-visible) {
  transform: translateY(-3px);
  border-color: var(--accent-primary-border);
  box-shadow: var(--shadow-card-hover);
}
.news-card:hover::before,
.news-card:has(.news-card-primary-link:focus-visible)::before {
  opacity: 1;
  transform: scaleX(1);
}
.news-card:has(.news-card-primary-link:focus-visible) {
  outline: 3px solid var(--accent-primary);
  outline-offset: 2px;
  box-shadow: 0 0 0 5px var(--accent-primary-ring), var(--shadow-card-hover);
}
.news-card-media {
  aspect-ratio: 16 / 9;
  width: 100%;
  overflow: hidden;
  background: var(--bg-surface-muted);
  border-bottom: 1px solid var(--border-hairline);
  flex-shrink: 0;
}
.news-card-media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}
.news-card:hover .news-card-media img,
.news-card:has(.news-card-primary-link:focus-visible) .news-card-media img {
  transform: scale(1.025);
}
.news-card-body {
  padding: 22px 24px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
  min-width: 0;
}
.news-card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
}
.news-date-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: var(--radius-xs);
  background: var(--accent-primary-soft);
  border: 1px solid var(--accent-primary-border);
  color: var(--accent-primary-ink);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.77rem;
  font-weight: 800;
}
.news-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.32rem;
  font-weight: 700;
  line-height: 1.28;
  letter-spacing: -0.015em;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}
.news-card-primary-link {
  color: inherit;
  text-decoration: none;
  transition: color 0.18s ease;
}
.news-card-primary-link::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
}
.news-card-primary-link:focus-visible {
  outline: none;
}
.news-card:hover .news-card-primary-link,
.news-card-primary-link:focus-visible {
  color: var(--accent-primary-ink);
  text-decoration: none;
}
.news-summary {
  margin: 0;
  max-width: 72ch;
  font-size: 0.95rem;
  line-height: 1.66;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}
.news-card-foot {
  margin-top: auto;
  padding-top: 13px;
  border-top: 1px solid var(--border-hairline);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
}
.news-dossier-link {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  min-height: 36px;
  max-width: 100%;
  border-radius: var(--radius-sm);
  background: var(--bg-page);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  font-size: 0.8rem;
  font-weight: 700;
  text-decoration: none;
  overflow-wrap: anywhere;
  transition: border-color 0.16s ease, background-color 0.16s ease, color 0.16s ease;
}
.news-dossier-link:hover,
.news-dossier-link:focus-visible {
  background: var(--accent-primary-soft);
  border-color: var(--accent-primary);
  color: var(--accent-primary-ink);
  text-decoration: none;
}
.news-open-cue {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 13px;
  min-height: 36px;
  border-radius: var(--radius-sm);
  background: var(--accent-primary-soft);
  color: var(--accent-primary-ink);
  font-size: 0.82rem;
  font-weight: 700;
  white-space: nowrap;
  transition: background-color 0.18s ease, color 0.18s ease;
}
.news-card:hover .news-open-cue,
.news-card:has(.news-card-primary-link:focus-visible) .news-open-cue {
  background: var(--accent-primary);
  color: var(--btn-primary-text);
}
.news-card:hover .cue-arrow,
.news-card:has(.news-card-primary-link:focus-visible) .cue-arrow {
  transform: translateX(4px);
}
.news-media-gallery,
.news-videos-section {
  margin: 0 0 32px;
  padding-top: 22px;
  border-top: 1px solid var(--border-hairline);
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.news-media-figure,
.news-video-figure {
  margin: 0;
  padding: 14px;
  border-radius: var(--radius-md);
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
}
.news-media-figure.is-featured {
  margin: 0 0 28px;
}
.news-media-figure img {
  display: block;
  width: 100%;
  max-width: 100%;
  height: auto;
  max-height: 540px;
  object-fit: contain;
  border-radius: var(--radius-sm);
  background: var(--bg-surface-muted);
}
.news-video-player {
  display: block;
  width: 100%;
  max-width: 100%;
  max-height: 520px;
  border-radius: var(--radius-sm);
  background: #141210;
}
.news-media-caption {
  margin-top: 10px;
  font-size: 0.86rem;
  line-height: 1.55;
  color: var(--text-muted);
  overflow-wrap: anywhere;
}

/* Dosya Kapsamı Görselleri (Zero-JS Responsive Grid + CSS3 :target Lightbox) */
.scope-media-standalone {
  margin-top: 28px;
}
.scope-media-block {
  margin: 18px 0 26px;
}
.scope-media-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 16px;
}
.scope-media-grid.is-single {
  grid-template-columns: minmax(0, 1fr);
}
.scope-media-figure {
  margin: 0;
  padding: 12px;
  border-radius: var(--radius-md);
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.scope-media-figure.is-inline {
  margin: 20px 0 24px;
  max-width: 100%;
}
.scope-media-zoom-link {
  position: relative;
  display: block;
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: var(--bg-surface-muted);
  text-decoration: none;
  cursor: zoom-in;
}
.scope-media-zoom-link:focus-visible {
  outline: 3px solid var(--accent-primary);
  outline-offset: 2px;
}
.scope-media-img {
  display: block;
  width: 100%;
  max-width: 100%;
  height: auto;
  max-height: 460px;
  object-fit: contain;
  transition: transform 0.2s ease;
}
.scope-media-zoom-link:hover .scope-media-img {
  transform: scale(1.015);
}
.scope-media-zoom-hint {
  position: absolute;
  right: 8px;
  bottom: 8px;
  padding: 3px 8px;
  border-radius: var(--radius-xs);
  background: rgba(28, 25, 23, 0.82);
  color: #ffffff;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.02em;
}
.scope-media-caption {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.86rem;
  line-height: 1.5;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}
.scope-media-note {
  color: var(--text-secondary);
}
.scope-media-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  font-size: 0.78rem;
  color: var(--text-muted);
}
.scope-media-meta time {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
.scope-lightbox {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 1200;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.scope-lightbox:target {
  display: flex;
}
.scope-lightbox-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(28, 25, 23, 0.84);
  cursor: zoom-out;
}
.scope-lightbox-dialog {
  position: relative;
  z-index: 1;
  margin: 0;
  max-width: min(94vw, 1080px);
  max-height: 92vh;
  overflow: auto;
  padding: 16px;
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  border: 1px solid var(--border-strong);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.scope-lightbox-close {
  align-self: flex-end;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: var(--radius-xs);
  background: var(--bg-page);
  border: 1px solid var(--border-strong);
  color: var(--text-primary);
  font-size: 1.35rem;
  line-height: 1;
  text-decoration: none;
}
.scope-lightbox-close:hover,
.scope-lightbox-close:focus-visible {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: #ffffff;
  outline: 2px solid var(--accent-primary);
  outline-offset: 2px;
}
.scope-lightbox-img {
  display: block;
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: 74vh;
  margin: 0 auto;
  object-fit: contain;
  border-radius: var(--radius-sm);
  background: var(--bg-surface-muted);
}
.scope-lightbox-caption {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}
.not-found-section {
  padding: 58px 0 72px;
}
.not-found-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-top: 3px solid var(--accent-primary);
  border-radius: var(--radius-md);
  padding: 36px 34px;
  box-shadow: var(--shadow-card);
  max-width: 780px;
}
.not-found-card .view-page-lead {
  max-width: var(--measure);
  margin-bottom: 24px;
}
@media (max-width: 600px) {
  .not-found-section { padding: 34px 0 48px; }
  .not-found-card { padding: 24px 18px; }
}
@media (prefers-reduced-motion: reduce) {
  .scope-media-img { transition: none; }
  .scope-media-zoom-link:hover .scope-media-img { transform: none; }
}

.archival-figure {
  margin: 28px 0 0;
  padding: 16px;
  border-radius: var(--radius-md);
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
  max-width: 100%;
  overflow: hidden;
}
.archival-figure img {
  width: 100%;
  max-width: 100%;
  height: auto;
  aspect-ratio: 1200 / 630;
  display: block;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-hairline);
}
.archival-figcaption {
  margin-top: 10px;
  font-size: clamp(0.8rem, 2.2vw, 0.86rem);
  line-height: 1.5;
  color: var(--text-muted);
  overflow-wrap: anywhere;
  word-break: break-word;
}

.contact-theme .breadcrumb-nav a {
  color: var(--freedom-blue-ink);
}
.contact-theme .breadcrumb-nav a:focus-visible {
  outline-color: var(--freedom-blue-ink);
}
.contact-theme .section-count-note {
  background: var(--freedom-blue-soft);
  color: var(--freedom-blue-ink);
  border-color: var(--freedom-blue-border);
}
.contact-header-band {
  position: relative;
}
.contact-header-band::after {
  content: '';
  display: block;
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: var(--freedom-blue);
  opacity: 0.22;
}
.contact-address-block {
  font-style: normal;
  margin: 0;
}
.contact-channels-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
  margin-bottom: 22px;
}
@media (min-width: 720px) {
  .contact-channels-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
.contact-card {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 26px 24px 24px;
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease, box-shadow 0.22s ease;
}
.contact-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
}
.contact-card--whatsapp {
  background: var(--contact-wa-surface);
  border-color: var(--contact-wa-border);
}
.contact-card--whatsapp::before {
  background: var(--contact-wa);
}
.contact-card--whatsapp:hover {
  transform: translateY(-2px);
  border-color: var(--contact-wa);
  box-shadow: var(--contact-wa-shadow-hover);
}
.contact-card--telegram {
  background: var(--contact-tg-surface);
  border-color: var(--contact-tg-border);
}
.contact-card--telegram::before {
  background: var(--contact-tg);
}
.contact-card--telegram:hover {
  transform: translateY(-2px);
  border-color: var(--contact-tg);
  box-shadow: var(--contact-tg-shadow-hover);
}
.contact-card--signal {
  background: var(--contact-sig-surface);
  border-color: var(--contact-sig-border);
}
.contact-card--signal::before {
  background: var(--contact-sig);
}
.contact-card--signal:hover {
  transform: translateY(-2px);
  border-color: var(--contact-sig);
  box-shadow: var(--contact-sig-shadow-hover);
}
.contact-card-head {
  display: flex;
  align-items: center;
  gap: 14px;
}
.contact-icon-badge {
  width: 46px;
  height: 46px;
  border-radius: var(--radius-sm);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border: 1px solid transparent;
}
.contact-card--whatsapp .contact-icon-badge {
  background: var(--contact-wa-soft);
  border-color: var(--contact-wa-border);
  color: var(--contact-wa-ink);
}
.contact-card--telegram .contact-icon-badge {
  background: var(--contact-tg-soft);
  border-color: var(--contact-tg-border);
  color: var(--contact-tg-ink);
}
.contact-card--signal .contact-icon-badge {
  background: var(--contact-sig-soft);
  border-color: var(--contact-sig-border);
  color: var(--contact-sig-ink);
}
.contact-card-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.36rem;
  font-weight: 700;
  line-height: 1.2;
  color: var(--text-primary);
}
.contact-value-box {
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
}
.contact-card--whatsapp .contact-value-box {
  border-color: var(--contact-wa-border);
}
.contact-card--telegram .contact-value-box {
  border-color: var(--contact-tg-border);
}
.contact-card--signal .contact-value-box {
  border-color: var(--contact-sig-border);
}
.contact-value-number {
  display: block;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.98rem;
  font-weight: 800;
  color: var(--text-primary);
  letter-spacing: 0.01em;
  overflow-wrap: anywhere;
  user-select: all;
}
.contact-card-foot {
  margin-top: auto;
}
.contact-cta-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  width: 100%;
  min-height: 46px;
  padding: 11px 18px;
  border-radius: var(--radius-sm);
  font-size: 0.93rem;
  font-weight: 700;
  text-decoration: none;
  border: 1px solid transparent;
  color: #FFFFFF;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease, transform 0.16s ease, box-shadow 0.16s ease;
}
.contact-cta-btn:hover {
  text-decoration: none;
  color: #FFFFFF;
}
.contact-cta-btn:active {
  transform: translateY(1px);
}
.contact-cta-btn--whatsapp {
  background: var(--contact-wa);
  border-color: var(--contact-wa);
}
.contact-cta-btn--whatsapp:hover {
  background: var(--contact-wa-hover);
  border-color: var(--contact-wa-hover);
}
.contact-cta-btn--whatsapp:focus-visible {
  outline: 3px solid var(--contact-wa-ink);
  outline-offset: 2px;
  box-shadow: 0 0 0 5px var(--contact-wa-ring);
}
.contact-cta-btn--telegram {
  background: var(--contact-tg);
  border-color: var(--contact-tg);
}
.contact-cta-btn--telegram:hover {
  background: var(--contact-tg-hover);
  border-color: var(--contact-tg-hover);
}
.contact-cta-btn--telegram:focus-visible {
  outline: 3px solid var(--contact-tg-ink);
  outline-offset: 2px;
  box-shadow: 0 0 0 5px var(--contact-tg-ring);
}
.contact-cta-btn--signal {
  background: var(--contact-sig);
  border-color: var(--contact-sig);
}
.contact-cta-btn--signal:hover {
  background: var(--contact-sig-hover);
  border-color: var(--contact-sig-hover);
}
.contact-cta-btn--signal:focus-visible {
  outline: 3px solid var(--contact-sig-ink);
  outline-offset: 2px;
  box-shadow: 0 0 0 5px var(--contact-sig-ring);
}
.contact-email-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px 24px;
  padding: 20px 24px;
  margin-bottom: 24px;
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  box-shadow: var(--shadow-card);
}
.contact-email-lead {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  flex: 1 1 260px;
}
.contact-email-icon {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-sm);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: var(--bg-page);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
}
.contact-email-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.contact-email-label {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--text-muted);
}
.contact-email-address {
  font-family: var(--font-mono);
  font-size: 0.96rem;
  font-weight: 800;
  color: var(--freedom-blue-ink);
  text-decoration: underline;
  text-underline-offset: 3px;
  overflow-wrap: anywhere;
  word-break: break-word;
  user-select: all;
}
.contact-email-address:hover {
  color: var(--freedom-blue-hover);
}
.contact-email-address:focus-visible {
  outline: 3px solid var(--freedom-blue-ink);
  outline-offset: 2px;
}
.contact-email-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 10px 20px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-page);
  color: var(--text-primary);
  font-size: 0.9rem;
  font-weight: 700;
  text-decoration: none;
  flex-shrink: 0;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}
.contact-email-btn:hover {
  background: var(--freedom-blue);
  border-color: var(--freedom-blue);
  color: #FFFFFF;
  text-decoration: none;
}
.contact-email-btn:focus-visible {
  outline: 3px solid var(--freedom-blue-ink);
  outline-offset: 2px;
  box-shadow: 0 0 0 5px var(--freedom-blue-ring);
}
.contact-scope-note {
  margin: 0 0 24px;
  padding: 15px 20px;
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-left: 3px solid var(--freedom-blue);
  font-size: 0.92rem;
  line-height: 1.66;
  color: var(--text-secondary);
}
.contact-guidance-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
}
@media (min-width: 820px) {
  .contact-guidance-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .contact-guidance-grid--single {
    grid-template-columns: 1fr;
  }
}
.contact-guidance-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  padding: 24px;
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.contact-guidance-heading {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.2rem;
  font-weight: 700;
  line-height: 1.26;
  color: var(--text-primary);
}
.contact-purpose-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 11px;
}
.contact-purpose-list li {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  font-size: 0.92rem;
  line-height: 1.58;
  color: var(--text-secondary);
}
.contact-purpose-num {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 0.74rem;
  font-weight: 800;
  padding: 2px 7px;
  border-radius: var(--radius-xs);
  background: var(--freedom-blue-soft);
  border: 1px solid var(--freedom-blue-border);
  color: var(--freedom-blue-ink);
  flex-shrink: 0;
  margin-top: 2px;
}
.contact-disclosure {
  margin: 0;
  border-color: var(--border-subtle);
  box-shadow: none;
  background: var(--bg-page);
}
.contact-disclosure .civic-disclosure-trigger {
  color: var(--freedom-blue-ink);
}
.contact-disclosure .civic-disclosure-trigger:hover {
  background: var(--freedom-blue-soft);
  color: var(--freedom-blue-hover);
}
.contact-disclosure .civic-disclosure-trigger:focus-visible {
  outline-color: var(--freedom-blue-ink);
}
.contact-disclosure[open] .civic-disclosure-trigger {
  border-bottom-color: var(--border-hairline);
  background: var(--freedom-blue-soft);
}
.contact-internal-links {
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px solid var(--border-hairline);
  display: flex;
  flex-wrap: wrap;
  gap: 10px 16px;
  font-size: 0.86rem;
  font-weight: 700;
}
.contact-internal-link {
  color: var(--freedom-blue-ink);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.contact-internal-link:hover {
  color: var(--freedom-blue-hover);
}

.site-footer {
  border-top: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  padding: 30px 0;
  font-size: 0.85rem;
  color: var(--text-muted);
}
.footer-inner {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.footer-top-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-hairline);
}
.footer-contact-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  min-height: 36px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--freedom-blue-border);
  background: var(--freedom-blue-soft);
  color: var(--freedom-blue-ink);
  font-size: 0.84rem;
  font-weight: 700;
  text-decoration: none;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}
.footer-contact-link:hover {
  background: var(--freedom-blue);
  border-color: var(--freedom-blue);
  color: #FFFFFF;
  text-decoration: none;
}
.footer-contact-link:focus-visible {
  outline: 3px solid var(--freedom-blue-ink);
  outline-offset: 2px;
}
.footer-brand-link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--text-primary);
  border-radius: var(--radius-xs);
}
.footer-brand-link:hover {
  text-decoration: none;
  color: var(--accent-primary-ink);
}
.footer-brand-mark {
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border-radius: 6px;
  transition: transform 0.18s ease, background-color 0.18s ease;
}
.footer-brand {
  font-weight: 800;
  letter-spacing: -0.02em;
  color: inherit;
}
.footer-meta-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px 28px;
  padding-top: 2px;
  font-size: 0.82rem;
  line-height: 1.55;
}
.footer-meta-row span {
  flex: 1 1 280px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.empty-view-note,
.empty-filter-box {
  padding: 32px 24px;
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  text-align: center;
  color: var(--text-secondary);
}
.empty-filter-box { display: none; }

@media (min-width: 861px) {
  .mobile-nav-disclosure { display: none; }
}
@media (max-width: 860px) {
  .main-nav { display: none; }
  .mobile-nav-disclosure { display: block; }
  .mobile-menu-btn { display: inline-flex; min-height: 44px; }
  .mobile-nav-disclosure[open] .mobile-nav-drawer {
    display: flex;
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    z-index: 59;
    padding: 12px 18px 18px;
    border-top: 1px solid var(--border-hairline);
    border-bottom: 1px solid var(--border-subtle);
    background: var(--bg-surface);
    box-shadow: var(--shadow-card);
  }
  .mobile-nav-drawer .nav-link { min-height: 44px; display: flex; align-items: center; padding-left: 4px; }
  .mobile-nav-drawer .nav-link::after { left: 4px; right: 4px; }
}
@media (max-width: 780px) {
  .cat-filter-btn { min-height: 44px; }
  .status-filter-trigger { min-height: 44px; }
  .tone-filter-label { min-height: 40px; }
  .dossier-read-link { min-height: 44px; }
  .toc-link { min-height: 44px; align-items: center; }
  .directory-entry { padding: 20px 18px 18px; }
  .activity-card-link { padding: 20px 18px 18px; }
  .news-card-body { padding: 18px 18px 16px; }
  .contact-card { padding: 22px 18px 20px; }
  .contact-email-card { padding: 18px; }
  .contact-guidance-card { padding: 20px 18px; }
  .directory-open-cue { min-height: 36px; }
  .dossier-article { padding: 24px 20px; }
  .dossier-title-item { padding: 12px 14px; }
  .dossier-title-item .dossier-title-link { min-height: 44px; }
  .overview-hero { padding: 40px 0 38px; }
  .directory-section { padding: 42px 0 46px; }
  .monograph-opening { padding: 34px 0 40px; }
  .header-inner { padding: 13px 18px; }
  .container { padding: 0 18px; }
}
@media (max-width: 600px) {
  /* [TESPİT EDİLEN SÜRÜM: V9.28.2] -> [DÜZELTİLEN SÜRÜM: V9.29.0]
   * [HATA NEDENİ] Dar mobil görünümde üst başlık iki satıra çıktığı halde etkinlik ve ortak dilekçe
   * bölüm çapaları scroll-margin-top 126px kuralından eksik bırakılmıştı.
   * [ÇÖZÜM VE ÖNLEM] Tüm etkinlik ve hazır dilekçe bölüm çapaları 126px mobil kaydırma payına eklendi. */
  #ana-icerik,
  .dossier-article,
  #kurumsal-bilgi,
  #cozum-ve-ilerleme,
  #ilgili-baglantilar,
  #belgeler,
  #kronoloji,
  #kaynak-kodu,
  #eylem-adimlari,
  #saha-gozlemleri,
  #hazir-dilekceler,
  #hazir-dilekce-metni,
  #kurum-kanallari,
  #toplu-basvuru-etkisi,
  #ilgili-sayfa-baglantisi,
  .pdf-doc-card,
  .timeline-entry,
  .activity-card-link,
  .observation-card {
    scroll-margin-top: 126px;
  }
  .solution-hub { padding: 18px 16px; }
  .solution-hub-head { flex-direction: column; align-items: stretch; }
  .solution-hub-title { font-size: 1.24rem; }
  .pdf-archive-box { padding: 16px 14px; }
  .pdf-doc-card { padding: 14px 14px 12px; }
  .related-refs-box { padding: 18px 16px 20px; }
  .related-refs-heading { font-size: 1.3rem; }
  .related-ref-card {
    flex-direction: column;
    align-items: flex-start;
    padding: 16px;
  }
  .related-ref-cta-pill {
    width: 100%;
    justify-content: center;
  }
  .petition-related-page-section { padding: 18px 16px; }
  .petition-related-page-card {
    flex-direction: column;
    align-items: flex-start;
    padding: 16px;
  }
  .petition-related-page-cta {
    width: 100%;
    justify-content: center;
  }
  .petition-copy-toolbar {
    flex-direction: column;
    align-items: stretch;
    padding: 10px;
  }
  .petition-copy-mode-list {
    width: 100%;
  }
  .petition-mode-pill {
    flex: 1 1 auto;
    min-height: 40px;
    text-align: center;
  }
  .petition-draft-box {
    padding: 16px 15px;
    font-size: 0.92rem;
  }
  .news-media-figure,
  .news-video-figure { padding: 10px; }
  .source-code-card { padding: 22px 20px; }
  .archival-figure { padding: 10px; }
  .source-code-action { width: 100%; }
  .source-code-btn {
    width: 100%;
    white-space: normal;
    text-align: center;
  }
  .header-inner {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }
  .header-controls { justify-content: space-between; }
  .action-row .civic-btn { width: 100%; }
  .contact-email-btn { width: 100%; }
  .archive-filter-controls {
    flex-basis: 100%;
    justify-content: space-between;
  }
  .status-filter-disclosure { flex: 1; }
  .status-filter-trigger { width: 100%; min-width: 0; }
  .status-filter-panel { left: 0; right: 0; min-width: 0; }
  .timeline-body { padding-left: 12px; }
}
.not-found-section {
  padding: 58px 0 72px;
}
.not-found-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-top: 3px solid var(--accent-primary);
  border-radius: var(--radius-md);
  padding: 36px 34px;
  box-shadow: var(--shadow-card);
  max-width: 780px;
}
.not-found-card .view-page-lead {
  max-width: var(--measure);
  margin-bottom: 24px;
}
@media (max-width: 600px) {
  .not-found-section { padding: 34px 0 48px; }
  .not-found-card { padding: 24px 18px; }
}
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .dossier-title-list > .dossier-title-item {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
  *, *::before, *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
@media print {
  .skip-link,
  .site-header,
  .dossiers-header-band,
  .toc-rail,
  .dossier-pager,
  .permalink-anchor,
  .petition-copy-toolbar,
  .petition-copy-guides {
    display: none !important;
  }
  .reading-room-layout {
    display: block !important;
  }
  .dossier-article {
    border: none !important;
    box-shadow: none !important;
    padding: 0 !important;
  }
  .petition-draft-box {
    background: #ffffff !important;
    border: 1px solid #c7c3bd !important;
    border-left: 3px solid #1c1917 !important;
    color: #000000 !important;
    padding: 14px 16px !important;
    -webkit-user-select: text !important;
    user-select: text !important;
  }
  .petition-draft-block {
    background: transparent !important;
    box-shadow: none !important;
  }
}`;
    const petitionWarningCss = (KS.generator && typeof KS.generator.buildPetitionWarningCss === 'function')
      ? KS.generator.buildPetitionWarningCss()
      : '';
    return rawCss + (petitionWarningCss ? '\n' + petitionWarningCss : '') + '\n';
  }

  /**
   * Editör önizleme `iframe.srcdoc` ortamında kırık dosya yolu oluşmasını önlemek için
   * yerel SVG çıktısını UTF-8 `data:image/svg+xml` URI biçimine dönüştürür.
   * @param {string} svgMarkup - SVG kaynak metni
   * @returns {string} `data:image/svg+xml` URI dizesi
   */
  function buildInlineSvgDataUri(svgMarkup) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(String(svgMarkup || '').trim());
  }

  /**
   * Uzun SVG metinlerini satır içi taşma olmadan belirli karakter genişliğinde
   * en fazla `maxLines` satıra böler; taşan uzun kelimeleri kırar ve son satıra `…` ekler.
   * @param {*} rawText - Ham metin
   * @param {number} maxCharsPerLine - Satır başına en fazla karakter
   * @param {number} [maxLines=2] - En fazla satır sayısı
   * @returns {Array<string>} Satırlar dizisi
   */
  function wrapSvgTextLines(rawText, maxCharsPerLine, maxLines = 2) {
    const clean = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const limit = Math.max(8, Math.floor(maxCharsPerLine || 24));
    const lineCap = Math.max(1, Math.floor(maxLines || 2));
    const words = clean.split(' ');
    const lines = [];
    let current = '';
    let truncated = false;

    for (let i = 0; i < words.length; i++) {
      let word = words[i];
      while (word.length > limit) {
        if (current) {
          lines.push(current);
          current = '';
          if (lines.length >= lineCap) {
            truncated = true;
            break;
          }
        }
        if (lines.length >= lineCap - 1) {
          lines.push(word.slice(0, limit - 1) + '…');
          word = '';
          truncated = true;
          break;
        }
        lines.push(word.slice(0, limit));
        word = word.slice(limit);
      }
      if (lines.length >= lineCap) {
        if (word || i < words.length - 1) truncated = true;
        break;
      }
      if (!word) continue;
      const candidate = current ? (current + ' ' + word) : word;
      if (candidate.length <= limit) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
        if (lines.length >= lineCap) {
          truncated = true;
          break;
        }
      }
    }
    if (current) {
      if (lines.length < lineCap) {
        lines.push(current);
      } else {
        truncated = true;
      }
    }
    if (truncated && lines.length > 0 && !lines[lines.length - 1].endsWith('…')) {
      const last = lines[lines.length - 1];
      lines[lines.length - 1] = (last.length >= limit ? last.slice(0, limit - 1).trim() : last.trim()) + '…';
    }
    return lines.slice(0, lineCap);
  }

  /**
   * Open Graph / Twitter sosyal paylaşım kartı ve "Hakkında" kimlik kartı için `assets/og-card.svg` üretir.
   * `değerliler/Karapürçek.jpeg` tabanlı logoyu `<defs>` içinde tek kez gömüp
   * `<use>` ile iki konumda yeniden kullanır; kelime-sarma ve `<clipPath>` bölgeleriyle
   * her uzunluktaki Türkçe metinde sınır taşmasını engeller.
   * @param {Object} st - Güncel editör durum nesnesi
   * @returns {string} 1200x630 SVG görsel metni
   */
  function buildSiteOgCardSvg(st) {
    const site = (st && st.site) || {};
    const theme = (st && st.theme) || {};
    const { palette } = resolveActivePalette(theme);
    const accent = palette.primary || '#1277D1';
    const accentInk = palette.primaryInk || '#0B63BA';
    const accentBorder = palette.primaryBorder || 'rgba(18, 119, 209, 0.28)';
    const siteTitle = String(site.title || site.geoPlaceName || 'Karapürçek Mahallesi').trim() || 'Karapürçek Mahallesi';
    const fullPlaceLabel = [
      String(site.geoCity || 'Ankara').trim(),
      String(site.geoDistrict || 'Altındağ').trim(),
      String(site.geoPlaceName || siteTitle).trim()
    ].filter(Boolean).join(' ');
    const cardDescription = `${fullPlaceLabel} açık kaynaklı, izleyicisiz ve Javascript içermeyen yerel kent arşivi website kimlik kartı.`;
    const brandName = String(site.brandName || site.domain || 'karapurcekmahallesi.org.tr').trim() || 'karapurcekmahallesi.org.tr';
    const tagline = String(site.brandTagline || 'Kalıcı Kent Dosyaları ve Yurttaş Aktivitesi').trim();
    const eyebrow = String(site.heroEyebrow || [site.geoCity || 'Ankara', site.geoDistrict || 'Altındağ', siteTitle].join(' • ')).trim();
    const logoDataUri = (KS.assets && KS.assets.LOGO_PNG_DATA_URI) ? KS.assets.LOGO_PNG_DATA_URI : '';
    const logoDef = logoDataUri
      ? `<image id="kpm-logo" width="256" height="256" href="${escapeHtml(logoDataUri)}" preserveAspectRatio="xMidYMid meet"/>`
      : '';

    const topBrandText = wrapSvgTextLines(brandName, 36, 1)[0] || brandName;
    const topBrandSize = topBrandText.length > 30 ? 18 : 22;

    const titleLines = wrapSvgTextLines(siteTitle, 21, 2);
    const titleFontSize = titleLines.length > 1 ? 36 : (siteTitle.length > 18 ? 42 : 46);
    const titleStartY = titleLines.length > 1 ? 204 : 224;
    const titleSvg = titleLines.map((line, i) =>
      `<text x="108" y="${titleStartY + i * 44}" font-family="Georgia, serif" font-size="${titleFontSize}" font-weight="700" fill="#1C1917">${escapeHtml(line)}</text>`
    ).join('\n    ');

    const subStartY = titleLines.length > 1 ? 296 : 282;
    const subLines = wrapSvgTextLines('Kalıcı Kent Dosyaları & Yurttaş Takibi', 38, 2);
    const subSvg = subLines.map((line, i) =>
      `<text x="108" y="${subStartY + i * 30}" font-family="Georgia, serif" font-size="25" font-weight="700" fill="${escapeHtml(accentInk)}">${escapeHtml(line)}</text>`
    ).join('\n    ');

    const tagStartY = subStartY + (subLines.length > 1 ? 62 : 46);
    const tagLines = wrapSvgTextLines(tagline, 46, 2);
    const tagSvg = tagLines.map((line, i) =>
      `<text x="108" y="${tagStartY + i * 26}" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="18.5" fill="#332F2B">${escapeHtml(line)}</text>`
    ).join('\n    ');

    const badgeBrandLines = wrapSvgTextLines(brandName, 30, 2);
    const badgeBrandSize = badgeBrandLines.length > 1 ? 11 : (brandName.length > 26 ? 11 : (brandName.length > 22 ? 11.8 : 13));
    const badgeBrandStartY = badgeBrandLines.length > 1 ? 382 : 388;
    const badgeBrandSvg = badgeBrandLines.map((line, i) =>
      `<text x="960" y="${badgeBrandStartY + i * 16}" text-anchor="middle" font-family="monospace" font-size="${badgeBrandSize}" font-weight="700" fill="${escapeHtml(accentInk)}">${escapeHtml(line)}</text>`
    ).join('\n    ');

    const footFullText = `${eyebrow} • Doğrulanabilir Veri & Yurttaş Denetimi`;
    const footLines = wrapSvgTextLines(footFullText, 94, 2);
    const footStartY = footLines.length > 1 ? 492 : 504;
    const footSvg = footLines.map((line, i) =>
      `<text x="108" y="${footStartY + i * 24}" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="16" font-weight="700" fill="#57514A">${escapeHtml(line)}</text>`
    ).join('\n    ');

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630" role="img" aria-label="${escapeHtml(cardDescription)}">
  <title>${escapeHtml(siteTitle)} — Yerel Kent Arşivi Website Kimlik Kartı</title>
  <defs>
    ${logoDef}
    <clipPath id="kpm-og-left-clip"><rect x="104" y="92" width="704" height="352"/></clipPath>
    <clipPath id="kpm-og-badge-clip"><rect x="842" y="112" width="236" height="314" rx="10"/></clipPath>
    <clipPath id="kpm-og-foot-clip"><rect x="104" y="462" width="988" height="98"/></clipPath>
  </defs>
  <rect width="1200" height="630" fill="#FBF9F5"/>
  <rect x="0" y="0" width="1200" height="14" fill="${escapeHtml(accent)}"/>
  <rect x="64" y="56" width="1072" height="518" rx="14" fill="#FFFFFF" stroke="#E2DDD4" stroke-width="2"/>
  <g clip-path="url(#kpm-og-left-clip)">
    ${logoDataUri ? '<use href="#kpm-logo" transform="translate(108 104) scale(0.171875)"/>' : ''}
    <text x="164" y="133" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="${topBrandSize}" font-weight="700" fill="#57514A">${escapeHtml(topBrandText)}</text>
    ${titleSvg}
    ${subSvg}
    ${tagSvg}
  </g>
  <rect x="832" y="104" width="256" height="328" rx="14" fill="#FBF9F5" stroke="${escapeHtml(accentBorder)}" stroke-width="2"/>
  <g clip-path="url(#kpm-og-badge-clip)">
    ${logoDataUri ? '<use href="#kpm-logo" transform="translate(868 134) scale(0.71875)"/>' : ''}
    <text x="960" y="356" text-anchor="middle" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="13.5" font-weight="700" fill="#1C1917">AÇIK KAYNAK</text>
    ${badgeBrandSvg}
  </g>
  <line x1="108" y1="454" x2="1088" y2="454" stroke="#E2DDD4" stroke-width="1.5"/>
  <g clip-path="url(#kpm-og-foot-clip)">
    ${footSvg}
  </g>
</svg>
`;
  }

  /* [TESPİT EDİLEN SÜRÜM: V9.27.0] -> [DÜZELTİLEN SÜRÜM: V9.27.1]
   * [HATA NEDENİ] Yerel HTTP sunucusu (baslat.py) üzerinden açılan editör önizlemesinde (`about:srcdoc`)
   * satır içi `<style>` bloğu kullanıldığında Firefox DevTools stil sayfası temel adresini `about:srcdoc`
   * ve `sourceMapURL` değerini boş dize (`""`) olarak değerlendirip `new URL("", "about:srcdoc")`
   * çağrısında `Source map error: Error: URL constructor:  is not a valid URL.` hatası üretiyordu.
   * [ÇÖZÜM VE ÖNLEM] Yalnızca editör önizleme modunda (`isPreview: true`) doğrulanmış yerel geri döngü
   * HTTP stil adresi (`previewCssUrl`: `/api/preview/site.css?v=...`) verildiğinde `<style>` yerine
   * `<link rel="stylesheet">` ve ilgili kökenle sınırlandırılmış önizleme CSP'si kullanılır; çevrimdışı
   * `file://` kipinde satır içi `<style>` geri dönüşü ve dışa aktarılan Zero-JS sitede `assets/site.css`
   * davranışı korunur. */
  function resolveValidatedPreviewCss(rawUrl) {
    if (typeof rawUrl !== 'string') return null;
    const cleaned = rawUrl.trim();
    const match = cleaned.match(/^(https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?)\/api\/preview\/site\.css\?v=[a-f0-9]{16,64}$/i);
    if (!match) return null;
    return {
      url: cleaned,
      origin: match[1]
    };
  }

  /**
   * Dışa aktarılan statik `assets/site.css` için 8 haneli deterministik onaltılık
   * içerik özeti üretir; Nginx/Cloudflare `Cache-Control: immutable` altında
   * CSS güncellemelerinde tarayıcıların eski stil dosyasını tutmasını önler.
   *
   * [TESPİT EDİLEN SÜRÜM: V9.30.2] -> [DÜZELTİLEN SÜRÜM: V9.30.3]
   * [HATA NEDENİ] Üretilen statik HTML sayfaları `<link rel="stylesheet" href="assets/site.css">`
   * şeklinde sürümsüz yol kullanırken Nginx `/assets/` konumunda `Cache-Control: public, max-age=86400, immutable`
   * döndürdüğünden, siteyi son 24 saatte ziyaret etmiş kullanıcıların tarayıcıları Cloudflare önbelleği
   * temizlense bile eski `assets/site.css` dosyasını yerel önbellekten yüklemeye devam ediyordu.
   * [ÇÖZÜM VE ÖNLEM] Tüm dışa aktarılan statik HTML sayfalarında `assets/site.css?v=<hash8>` içerik-hash'li
   * sorgu sürümü üretildi; dosya adı diskte `assets/site.css` olarak korunup `file://`, `baslat.py`,
   * Nginx `try_files $uri =404` ve `immutable` önbellekleme ile tam uyum sağlandı.
   * @param {string} text - Derlenen statik CSS metni
   * @returns {string} 8 karakterli küçük harf onaltılık özet
   */
  function computeStaticAssetHash8(text) {
    const str = String(text || '');
    let hash = 0x811c9dc5;
    for (let i = 0; i < str.length; i += 1) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }

  function buildLiveSiteHead(st, seoMeta, seoHeadHtml, options) {
    const opts = (options && typeof options === 'object') ? options : {};
    const isPreview = Boolean(opts.isPreview);
    const inlineAssets = Boolean(opts.inlineAssets);
    const previewCss = isPreview ? resolveValidatedPreviewCss(opts.previewCssUrl) : null;
    const previewStyleSrc = previewCss ? `${previewCss.origin} 'unsafe-inline'` : "'unsafe-inline'";
    const cspContent = isPreview
      ? `default-src 'none'; script-src 'unsafe-inline'; style-src ${previewStyleSrc}; img-src 'self' data:; media-src 'self' data:; base-uri 'self'; form-action 'none'; object-src 'none';`
      : "default-src 'none'; script-src 'none'; style-src 'self'; img-src 'self' data:; media-src 'self' data:; base-uri 'self'; form-action 'none'; object-src 'none';";

    const previewFavUri = (KS.assets && KS.assets.FAVICON_PNG_DATA_URI) ? KS.assets.FAVICON_PNG_DATA_URI : '';
    const faviconSection = inlineAssets
      ? (previewFavUri ? `  <link rel="icon" type="image/png" sizes="32x32" href="${escapeHtml(previewFavUri)}">` : '')
      : `  <link rel="icon" href="assets/favicon.ico" sizes="any">
  <link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32x32.png">
  <link rel="icon" type="image/png" sizes="16x16" href="assets/favicon-16x16.png">
  <link rel="icon" type="image/png" sizes="48x48" href="assets/favicon-48x48.png">
  <link rel="apple-touch-icon" sizes="180x180" href="assets/apple-touch-icon.png">`;

    let staticCssHref = 'assets/site.css';
    if (!previewCss && !inlineAssets) {
      const rawCssVer = typeof opts.siteCssVersion === 'string' ? opts.siteCssVersion.trim() : '';
      const safeCssVer = /^[a-f0-9]{8,16}$/i.test(rawCssVer)
        ? rawCssVer.toLowerCase()
        : computeStaticAssetHash8(buildSiteCss(st));
      staticCssHref = `assets/site.css?v=${safeCssVer}`;
    }

    const styleSection = previewCss
      ? `  <link rel="stylesheet" href="${escapeHtml(previewCss.url)}">`
      : (inlineAssets
        ? `  <style>\n${buildSiteCss(st)}\n  </style>`
        : `  <link rel="stylesheet" href="${escapeHtml(staticCssHref)}">`);

    return `<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="${cspContent}">
  <meta name="color-scheme" content="light">
${seoHeadHtml}
${faviconSection ? faviconSection + '\n' : ''}${styleSection}
</head>`;
  }

  /**
   * Çok sayfalı sitenin üst gezinme çubuğunu (`<header>`) gerçek `.html` bağlantıları,
   * saf `<details>`/`<summary>` mobil menü çekmecesi ve aktif sayfada `aria-current="page"` ile oluşturur.
   */
  function buildLiveSiteHeader(st, activeFilename, options) {
    const site = st.site || {};
    const opts = (options && typeof options === 'object') ? options : {};
    const routeTable = opts.routeTable || null;
    const currentFile = String(activeFilename || 'index.html');
    const brandLogoHtml = buildBrandLogoHtml(38, Object.assign({}, opts, { site }));
    const displayBrand = site.brandName || (routeTable && routeTable.cleanDomain) || 'karapurcekmahallesi.org.tr';

    const navItems = [
      { href: 'index.html', label: site.navOverviewLabel || 'Dosya Masası' },
      { href: 'kamusal-dosyalar.html', label: site.navDossiersLabel || 'Kamusal Dosyalar' },
      { href: 'yurttas-etkinlikleri.html', label: site.navActivitiesLabel || 'Etkinlikler' },
      { href: 'haberler.html', label: site.navNewsLabel || 'Haberler' },
      { href: 'hakkinda.html', label: site.navAboutLabel || 'Hakkında' },
      { href: 'iletisim.html', label: site.navContactLabel || 'İletişim' }
    ];

    function renderNavLinks() {
      return navItems.map(item => {
        const isCurrent = item.href === currentFile;
        return `<a href="${escapeHtml(item.href)}" class="nav-link${isCurrent ? ' is-active' : ''}"${isCurrent ? ' aria-current="page"' : ''}>${escapeHtml(item.label)}</a>`;
      }).join('\n          ');
    }

    return `  <a class="skip-link" href="#ana-icerik">Ana içeriğe geç</a>
  <header class="site-header">
    <div class="header-inner">
      <a href="index.html" class="brand-link">
        <span class="brand-mark">${brandLogoHtml}</span>
        <span class="brand-text">
          <span class="brand-name">${escapeHtml(displayBrand)}</span>
          ${site.brandTagline ? `<span class="brand-tagline">${escapeHtml(site.brandTagline)}</span>` : ''}
        </span>
      </a>

      <div class="header-controls">
        <nav class="main-nav" aria-label="Ana gezinme">
          ${renderNavLinks()}
        </nav>

        <details class="mobile-nav-disclosure">
          <summary class="mobile-menu-btn" aria-label="Mobil gezinme menüsü">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
            <span>Menü</span>
          </summary>
          <nav class="mobile-nav-drawer" aria-label="Mobil gezinme">
            ${renderNavLinks()}
          </nav>
        </details>
      </div>
    </div>
  </header>`;
  }

  /**
   * Çok sayfalı sitenin alt bilgisini (`<footer>`) üretir (eski çoklu `.footer-nav` bloğu
   * kaldırılmış olup yalnızca marka bağlantısı ile `iletisim.html` dışındaki sayfalarda
   * doğrudan `iletisim.html` erişimi sunulur).
   */
  function buildLiveSiteFooter(st, options) {
    const site = st.site || {};
    const opts = (options && typeof options === 'object') ? options : {};
    const routeTable = opts.routeTable || null;
    const currentFile = String(opts.activeFilename || '');
    const isContactCurrent = currentFile === 'iletisim.html';
    const navContact = site.navContactLabel || 'İletişim';
    const footerLogoHtml = buildBrandLogoHtml(28, Object.assign({}, opts, { site }));
    const displayBrand = site.brandName || (routeTable && routeTable.cleanDomain) || 'karapurcekmahallesi.org.tr';
    const footerContactHtml = isContactCurrent ? '' : `
        <a href="iletisim.html" class="footer-contact-link">
          <span>${escapeHtml(navContact)}</span>
          <span aria-hidden="true">→</span>
        </a>`;

    return `  <footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-top-row">
        <a href="index.html" class="footer-brand-link">
          <span class="footer-brand-mark">${footerLogoHtml}</span>
          <strong class="footer-brand">${escapeHtml(displayBrand)}</strong>
        </a>${footerContactHtml}
      </div>
      <div class="footer-meta-row">
        <span>${escapeHtml(site.footerNote || displayBrand)}</span>
        <span>${escapeHtml(site.licenseNote || '')}</span>
      </div>
    </div>
  </footer>`;
  }

  KS.generator.buildSiteCss = buildSiteCss;
  KS.generator.computeStaticAssetHash8 = computeStaticAssetHash8;
  KS.generator.buildInlineSvgDataUri = buildInlineSvgDataUri;
  KS.generator.buildBrandLogoHtml = buildBrandLogoHtml;
  KS.generator.buildSiteOgCardSvg = buildSiteOgCardSvg;
  KS.generator.buildLiveSiteHead = buildLiveSiteHead;
  KS.generator.buildLiveSiteHeader = buildLiveSiteHeader;
  KS.generator.buildLiveSiteFooter = buildLiveSiteFooter;
});
