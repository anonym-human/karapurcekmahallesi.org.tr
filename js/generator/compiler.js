/**
 * @fileoverview Çok sayfalı statik site şablon parçalarını birleştirerek her sayfa
 * (`index.html`, `kamusal-dosyalar.html`, `hakkinda.html`, `<slug>.html`) için
 * sıfır-JS bağımsız HTML5 belgesi (`generatePageHtml`), tam `.zip` dağıtım paketi
 * (`buildStaticSiteBundle`) ve editör-içi önizleme köprülü canlı önizleme (`updateLivePreview`) üretir.
 */
window.KarapurcekStudio.registerModule('generator/compiler', function (KS) {
  'use strict';

  const { safeJsonForScript } = KS.utils;

  /* [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Eski tek-HTML `generateLiveSiteHtml()` derleyicisi tüm görünümleri tek `index.html` belgesine yığıyor, `sitemap.xml`, `robots.txt` ve dosya bazlı SEO HTML sayfalarını üretmiyordu.
   * (b) Uygulanan Çözüm: Tekil SPA derleyicisi kaldırıldı; her sayfa için bağımsız HTML5 + JSON-LD derleyen `generatePageHtml` ve tüm HTML + `assets/*` + `sitemap.xml` + `robots.txt` dosyalarını üreten `buildStaticSiteBundle` kuruldu. */
  /* [TESPİT EDİLEN SÜRÜM: V4.0.0] -> [DÜZELTİLEN SÜRÜM: V5.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: `generatePageHtml` ve `buildStaticSiteBundle`, üretilen statik siteye `<script defer src="assets/site.js">`, `<script>` tema bloğu ve `<script type="application/ld+json">` enjekte ediyordu.
   * (b) Uygulanan Çözüm: Üretilen statik site çıktısından (`generatePageHtml` ve `buildStaticSiteBundle`) tüm JS ve `<script>` etiketleri %100 kaldırıldı; `.html` tıklama önizleme köprüsü yalnızca `updateLivePreview()` katmanına izole edildi. */

  let livePreviewTimer = null;
  let previewScrollState = {
    entityKey: '',
    x: 0,
    y: 0,
    renderToken: 0
  };
  let activePreviewMeta = {
    pageId: '',
    kind: '',
    dossierId: '',
    slug: '',
    renderToken: 0,
    readyToken: 0
  };
  let previewCssCache = {
    hash: '',
    url: '',
    inflightHash: '',
    inflightPromise: null,
    endpointUnavailable: false
  };

  /**
   * Yalnızca editör önizleme stil sayfası önbelleği için hızlı ve tahsissiz içerik özeti üretir.
   * @param {string} text - Derlenen `assets/site.css` metni
   * @returns {string} Kısa özet dizesi
   */
  function computePreviewCssHash(text) {
    const str = String(text || '');
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < str.length; i += 1) {
      const code = str.charCodeAt(i);
      h1 ^= code;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= (code + i) & 0xffff;
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return str.length.toString(16) + '-' + (h1 >>> 0).toString(16) + '-' + (h2 >>> 0).toString(16);
  }

  /**
   * Editörün yerel geri döngü HTTP sunucusu (`baslat.py`) üzerinden açılıp açılmadığını döndürür.
   * @returns {boolean}
   */
  function isLocalHttpEditorOrigin() {
    if (typeof window === 'undefined' || !window.location) return false;
    const proto = String(window.location.protocol || '').toLowerCase();
    if (proto !== 'http:' && proto !== 'https:') return false;
    const host = String(window.location.hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
    return host === '127.0.0.1' || host === 'localhost' || host === '::1';
  }

  /**
   * Yerel HTTP sunucusu (`baslat.py`) üzerinden çalışırken güncel `buildSiteCss(st)` çıktısını
   * `/api/preview/site.css` bellek içi uç noktasına eşitleyip geçerli HTTP stil URL'sini döndürür.
   * Böylece `iframe#livePreviewFrame` (`about:srcdoc`) içinde satır içi `<style>` yerine gerçek
   * HTTP `<link rel="stylesheet">` kullanılır ve Firefox DevTools `about:srcdoc` boş source map
   * URL hatası kök nedeninden ortadan kalkar. Çevrimdışı `file://` modunda sessizce boş dize döner.
   *
   * [TESPİT EDİLEN SÜRÜM: V9.27.0] -> [DÜZELTİLEN SÜRÜM: V9.27.1]
   * [HATA NEDENİ] Önizleme `iframe.srcdoc` içindeki satır içi `<style>` öğesi Firefox DevTools'ta
   * `sourceMapBaseURL: "about:srcdoc"` ve `sourceMapURL: ""` üreterek `URL constructor:  is not a valid URL.`
   * hatasına yol açıyordu.
   * [ÇÖZÜM VE ÖNLEM] Yerel HTTP sunucusunda stil yalnızca değiştiğinde `/api/preview/site.css`
   * ucuna eşitlenip `<link rel="stylesheet">` ile yüklenir; `file://` ve statik dışa aktarım etkilenmez.
   * @param {Object} [state] - Editör durum nesnesi
   * @returns {Promise<string>} Doğrulanmış yerel HTTP stil URL'si veya boş dize
   */
  async function syncPreviewStylesheet(state) {
    if (!isLocalHttpEditorOrigin() || previewCssCache.endpointUnavailable || typeof fetch !== 'function') {
      return '';
    }
    const st = state || KS.state;
    const gen = KS.generator;
    if (!gen || typeof gen.buildSiteCss !== 'function') return '';
    const cssText = gen.buildSiteCss(st);
    const hash = computePreviewCssHash(cssText);
    if (previewCssCache.hash === hash && previewCssCache.url) {
      return previewCssCache.url;
    }
    if (previewCssCache.inflightHash === hash && previewCssCache.inflightPromise) {
      return previewCssCache.inflightPromise;
    }
    previewCssCache.inflightHash = hash;
    const reqPromise = (async () => {
      try {
        const res = await fetch('/api/preview/site.css', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({ css: cssText })
        });
        if (!res.ok) {
          if (res.status === 404 || res.status === 405) {
            previewCssCache.endpointUnavailable = true;
          }
          return '';
        }
        const data = await res.json();
        if (data && data.ok && typeof data.url === 'string' && /^\/api\/preview\/site\.css\?v=[a-f0-9]{16,64}$/i.test(data.url)) {
          const fullUrl = window.location.origin + data.url;
          previewCssCache.hash = hash;
          previewCssCache.url = fullUrl;
          return fullUrl;
        }
      } catch (e) {
        previewCssCache.endpointUnavailable = true;
      } finally {
        if (previewCssCache.inflightHash === hash) {
          previewCssCache.inflightHash = '';
          previewCssCache.inflightPromise = null;
        }
      }
      return '';
    })();
    previewCssCache.inflightPromise = reqPromise;
    return reqPromise;
  }

  /**
   * Önizleme sayfası için kalıcı öğe kimliği (`slug` değişimlerinden etkilenmeyen
   * dosya/aktivite/haber ID'si veya çekirdek sayfa ID'si) üretir.
   * @param {Object} entry - `buildSiteRouteTable` sayfa girdisi
   * @returns {string} Kararlı önizleme kimliği
   */
  function getPreviewEntityKey(entry) {
    if (!entry || typeof entry !== 'object') return '';
    if (entry.dossier && entry.dossier.id) return 'dossier-id:' + String(entry.dossier.id);
    if (entry.kind === 'petition-draft' && entry.petitionDraft && entry.petitionDraft.id) {
      return 'petition-id:' + String(entry.petitionDraft.id);
    }
    if (entry.activity && entry.activity.id) return 'activity-id:' + String(entry.activity.id);
    if (entry.newsItem && entry.newsItem.id) return 'news-id:' + String(entry.newsItem.id);
    return String(entry.id || '');
  }

  /**
   * Kayıtlı önizleme kaydırma konumunu sıfırlar (sayfa geçişleri, çapa hedefleme veya yeni kayıt yüklemede).
   */
  function resetPreviewScroll() {
    previewScrollState.x = 0;
    previewScrollState.y = 0;
  }

  /**
   * Aktif `#livePreviewFrame` belgesinden gelen kaydırma konumunu yalnızca güncel render belirteciyle eşleşirse kaydeder.
   * @param {number} scrollX - Yatay kaydırma konumu
   * @param {number} scrollY - Dikey kaydırma konumu
   * @param {number} renderToken - Güncel önizleme çizim belirteci
   */
  function recordPreviewScroll(scrollX, scrollY, renderToken) {
    if (!Number.isInteger(renderToken) || renderToken !== previewScrollState.renderToken) return;
    if (Number.isFinite(scrollX) && scrollX >= 0) {
      previewScrollState.x = Math.round(scrollX);
    }
    if (Number.isFinite(scrollY) && scrollY >= 0) {
      previewScrollState.y = Math.round(scrollY);
    }
  }

  /**
   * Belirtilen sayfa rota kaydı için tam, sıfır-JS bağımsız HTML5 belgesini üretir.
   * @param {Object} pageEntry - `buildSiteRouteTable` sayfa girdisi
   * @param {Object} [state] - Editör durum nesnesi
   * @param {Object} [routeTable] - Önceden hesaplanmış rota tablosu
   * @param {Object} [options] - `{ isPreview?: boolean, inlineAssets?: boolean }`
   * @returns {string} Tam HTML5 belgesi metni
   */
  function generatePageHtml(pageEntry, state, routeTable, options) {
    const st = state || KS.state;
    const gen = KS.generator;
    const table = routeTable || gen.buildSiteRouteTable(st);
    const entry = pageEntry || table.corePages['dosya-masasi'];
    const opts = (options && typeof options === 'object') ? options : {};
    const isPreview = Boolean(opts.isPreview);
    const inlineAssets = Boolean(opts.inlineAssets);

    const { seoMeta, headMarkup } = gen.buildSeoHeadMarkup(st, entry, table);
    const headHtml = gen.buildLiveSiteHead(st, seoMeta, headMarkup, {
      isPreview,
      inlineAssets,
      previewCssUrl: isPreview ? (opts.previewCssUrl || '') : '',
      siteCssVersion: (!isPreview && !inlineAssets) ? (opts.siteCssVersion || '') : ''
    });
    const pageSchemaType = gen.getPageSchemaType(entry);
    const microdataBlock = gen.buildPageMicrodataBlock(st, entry, seoMeta, table);
    const headerHtml = gen.buildLiveSiteHeader(st, entry.filename, {
      inlineAssets,
      routeTable: table
    });
    const footerHtml = gen.buildLiveSiteFooter(st, {
      inlineAssets,
      routeTable: table,
      activeFilename: entry.filename
    });

    const mediaPlan = opts.mediaPlan || (
      (!inlineAssets && typeof gen.collectNewsMediaAssets === 'function')
        ? gen.collectNewsMediaAssets(st, table)
        : null
    );
    const pdfPlan = opts.pdfPlan || (
      (!inlineAssets && typeof gen.collectDossierPdfAssets === 'function')
        ? gen.collectDossierPdfAssets(st, table, mediaPlan && mediaPlan.usedAssetPaths)
        : null
    );
    const scopeMediaPlan = opts.scopeMediaPlan || (
      (!inlineAssets && typeof gen.collectDossierScopeMediaAssets === 'function')
        ? gen.collectDossierScopeMediaAssets(st, table, (pdfPlan && pdfPlan.usedAssetPaths) || (mediaPlan && mediaPlan.usedAssetPaths))
        : null
    );
    const pageRenderOpts = {
      inlineAssets,
      mediaPlan,
      pdfPlan,
      scopeMediaPlan
    };
    let mainHtml = '';
    if (entry.kind === 'dossiers') {
      mainHtml = gen.buildDossiersPage(st, table, pageRenderOpts);
    } else if (entry.kind === 'activities') {
      mainHtml = gen.buildActivitiesPage(st, table, pageRenderOpts);
    } else if (entry.kind === 'activity') {
      mainHtml = gen.buildSingleActivityPage(st, entry, table, pageRenderOpts);
    } else if (entry.kind === 'petition-draft') {
      mainHtml = gen.buildSinglePetitionDraftPage(st, entry, table, pageRenderOpts);
    } else if (entry.kind === 'dossier') {
      mainHtml = gen.buildSingleDossierPage(st, entry, table, pageRenderOpts);
    } else if (entry.kind === 'news') {
      mainHtml = gen.buildNewsPage(st, table, pageRenderOpts);
    } else if (entry.kind === 'news-item') {
      mainHtml = gen.buildSingleNewsPage(st, entry, table, pageRenderOpts);
    } else if (entry.kind === 'about') {
      mainHtml = gen.buildAboutPage(st, table, pageRenderOpts);
    } else if (entry.kind === 'contact') {
      mainHtml = gen.buildContactPage(st, table, pageRenderOpts);
    } else if (entry.kind === 'not-found') {
      mainHtml = typeof gen.buildNotFoundPage === 'function'
        ? gen.buildNotFoundPage(st, table, pageRenderOpts)
        : gen.buildOverviewPage(st, table, pageRenderOpts);
    } else {
      mainHtml = gen.buildOverviewPage(st, table, pageRenderOpts);
    }

    return `<!DOCTYPE html>
<html lang="tr">
${headHtml}
<body itemscope itemtype="https://schema.org/${pageSchemaType}">
${microdataBlock}
${headerHtml}

  <main id="ana-icerik" tabindex="-1">
${mainHtml}
  </main>

${footerHtml}
</body>
</html>
`;
  }

  /**
   * Çok sayfalı statik site için sıfır-JS tüm HTML5 belgelerini, paylaşılan yerel varlıkları
   * (`assets/site.css`, `assets/logo.png`, `assets/logo.webp`, `assets/favicon.ico`,
   * `assets/favicon-*.png`, `assets/apple-touch-icon.png`, `assets/og-card.svg`),
   * `sitemap.xml` ve `robots.txt` dosyalarını tek seferde derler.
   * @param {Object} [options] - `{ state?: Object }`
   * @returns {{routeTable: Object, manifest: Array<Object>, pages: Object.<string, string>, files: Array<{path: string, content: string, encoding?: string}>, baseUrl: string}}
   */
  function buildStaticSiteBundle(options) {
    const opts = (options && typeof options === 'object') ? options : {};
    const st = opts.state || KS.state;
    const gen = KS.generator;
    const routeTable = gen.buildSiteRouteTable(st);
    const mediaPlan = (typeof gen.collectNewsMediaAssets === 'function')
      ? gen.collectNewsMediaAssets(st, routeTable)
      : { files: [] };
    const pdfPlan = (typeof gen.collectDossierPdfAssets === 'function')
      ? gen.collectDossierPdfAssets(st, routeTable, mediaPlan.usedAssetPaths)
      : { files: [] };
    const scopeMediaPlan = (typeof gen.collectDossierScopeMediaAssets === 'function')
      ? gen.collectDossierScopeMediaAssets(st, routeTable, pdfPlan.usedAssetPaths || mediaPlan.usedAssetPaths)
      : { files: [] };

    const siteCssText = gen.buildSiteCss(st);
    const siteCssVersion = (typeof gen.computeStaticAssetHash8 === 'function')
      ? gen.computeStaticAssetHash8(siteCssText)
      : '';
    const manifest = [];
    const pages = {};
    const files = [];

    routeTable.allPages.forEach(entry => {
      const seoMeta = gen.resolvePageSeoMeta(st, entry, routeTable);
      const html = generatePageHtml(entry, st, routeTable, {
        isPreview: false,
        inlineAssets: false,
        siteCssVersion,
        mediaPlan,
        pdfPlan,
        scopeMediaPlan
      });
      pages[entry.filename] = html;
      files.push({
        path: entry.filename,
        content: html
      });
      manifest.push({
        id: entry.id,
        kind: entry.kind,
        filename: entry.filename,
        title: seoMeta.title,
        loc: seoMeta.canonicalUrl,
        lastmod: seoMeta.lastmod,
        changefreq: seoMeta.changefreq,
        priority: seoMeta.priority
      });
    });

    // Özel Zero-JS 404 hata sayfası (noindex; sitemap.xml manifestine eklenmez)
    const notFoundEntry = {
      id: 'not-found',
      kind: 'not-found',
      slug: '404',
      filename: '404.html',
      canonicalPath: '/404.html',
      canonicalUrl: routeTable.baseUrl + '/404.html'
    };
    const notFoundHtml = generatePageHtml(notFoundEntry, st, routeTable, {
      isPreview: false,
      inlineAssets: false,
      siteCssVersion,
      mediaPlan,
      pdfPlan,
      scopeMediaPlan
    });
    pages['404.html'] = notFoundHtml;
    files.push({
      path: '404.html',
      content: notFoundHtml
    });

    files.push({
      path: 'assets/site.css',
      content: siteCssText
    });
    const media = KS.assets && KS.assets.BRAND_MEDIA;
    if (media && typeof media === 'object') {
      const binaryAssets = [
        ['assets/logo.png', media.logoPng],
        ['assets/logo.webp', media.logoWebp],
        ['assets/favicon.ico', media.faviconIco],
        ['assets/favicon-16x16.png', media.favicon16Png],
        ['assets/favicon-32x32.png', media.favicon32Png],
        ['assets/favicon-48x48.png', media.favicon48Png],
        ['assets/apple-touch-icon.png', media.appleTouchIconPng]
      ];
      binaryAssets.forEach(([assetPath, b64]) => {
        if (typeof b64 === 'string' && b64) {
          files.push({
            path: assetPath,
            content: b64,
            encoding: 'base64'
          });
        }
      });
    }
    files.push({
      path: 'assets/og-card.svg',
      content: gen.buildSiteOgCardSvg(st)
    });
    if (Array.isArray(mediaPlan.files)) {
      mediaPlan.files.forEach(mediaFile => {
        files.push({
          path: mediaFile.path,
          content: mediaFile.content,
          encoding: 'base64'
        });
      });
    }
    if (Array.isArray(pdfPlan.files)) {
      pdfPlan.files.forEach(pdfFile => {
        files.push({
          path: pdfFile.path,
          content: pdfFile.content,
          encoding: 'base64'
        });
      });
    }
    if (Array.isArray(scopeMediaPlan.files)) {
      scopeMediaPlan.files.forEach(scopeFile => {
        files.push({
          path: scopeFile.path,
          content: scopeFile.content,
          encoding: 'base64'
        });
      });
    }
    files.push({
      path: 'sitemap.xml',
      content: gen.buildSitemapXml(manifest)
    });
    files.push({
      path: 'robots.txt',
      content: gen.buildRobotsTxt(routeTable.baseUrl)
    });

    return {
      routeTable,
      manifest,
      pages,
      files,
      baseUrl: routeTable.baseUrl
    };
  }

  /**
   * Yalnız editör önizleme çerçevesi (`iframe#livePreviewFrame.srcdoc`) içinde
   * `.html` bağlantı tıklamalarını üst editör penceresine ileten köprü betiğini üretir.
   * Dışa aktarılan statik site çıktısına kesinlikle eklenmez.
   * @param {string} parentOrigin - Üst editör penceresinin `origin` değeri
   * @returns {string} Önizleme navigasyon betiği etiketi
   */
  /* [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
   * [HATA NEDENİ] Önizleme köprüsündeki çapa regex deseni `sanitizeRecordId` tarafından izin verilen `.` karakterini eşlemiyordu.
   * [ÇÖZÜM VE ÖNLEM] Çapa grubuna `.` eklendi. */
  /* [TESPİT EDİLEN SÜRÜM: V9.15.0] -> [DÜZELTİLEN SÜRÜM: V9.15.1]
   * [HATA NEDENİ] KPM-02 veya diğer dosyalarda `"Ana Metin"` ve benzeri alanlar düzenlenirken `updateLivePreview()` her `60 ms` debounce sonunda `iframe.srcdoc` içeriğini sıfırdan yeniden yazdığı için önizleme kaydırma konumu `scrollTop = 0` konumuna atıyordu (`sandbox="allow-scripts"` yalıtımı nedeniyle üst pencere `contentWindow.scrollY` okuyamıyordu).
   * [ÇÖZÜM VE ÖNLEM] Önizleme köprüsüne render belirteçli `kpm-preview-scroll` `postMessage` takibi, `scroll-behavior: smooth` ezilmesini önleyen anlık (`behavior: 'instant'` + geçici `scrollBehavior = 'auto'`) geri yükleme ve kararlı öğe kimliği (`getPreviewEntityKey`) eklendi; üretilen statik site çıktısına hiçbir JS veya kanca sızdırılmadı. */
  function buildEditorPreviewNavBridge(parentOrigin, initialAnchor, scrollOptions) {
    const safeOrigin = safeJsonForScript(typeof parentOrigin === 'string' ? parentOrigin : '');
    const safeAnchor = safeJsonForScript(typeof initialAnchor === 'string' ? initialAnchor : '');
    const opts = (scrollOptions && typeof scrollOptions === 'object') ? scrollOptions : {};
    const safeScrollX = (Number.isFinite(opts.x) && opts.x > 0) ? Math.round(opts.x) : 0;
    const safeScrollY = (Number.isFinite(opts.y) && opts.y > 0) ? Math.round(opts.y) : 0;
    const safeToken = (Number.isInteger(opts.renderToken) && opts.renderToken >= 0) ? opts.renderToken : 0;
    return `  <script>
    (function () {
      var EXPECTED_PARENT_ORIGIN = ${safeOrigin};
      var INITIAL_ANCHOR = ${safeAnchor};
      var INITIAL_SCROLL_X = ${safeScrollX};
      var INITIAL_SCROLL_Y = ${safeScrollY};
      var RENDER_TOKEN = ${safeToken};
      var targetOrigin = (EXPECTED_PARENT_ORIGIN && EXPECTED_PARENT_ORIGIN !== 'null') ? EXPECTED_PARENT_ORIGIN : '*';
      var userHasInteracted = false;
      var suppressScrollUntil = 0;
      var scrollRafPending = false;
      var activeLightboxEl = null;

      function closeActiveLightbox() {
        if (!activeLightboxEl) return;
        activeLightboxEl.style.display = 'none';
        activeLightboxEl = null;
      }

      function openLightboxById(targetId) {
        var el = targetId ? document.getElementById(targetId) : null;
        if (!el || !el.classList || !el.classList.contains('scope-lightbox')) return false;
        closeActiveLightbox();
        el.style.display = 'flex';
        activeLightboxEl = el;
        var closeBtn = el.querySelector('.scope-lightbox-close');
        if (closeBtn && typeof closeBtn.focus === 'function') {
          try { closeBtn.focus({ preventScroll: true }); } catch (e) {}
        }
        return true;
      }

      window.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && activeLightboxEl) {
          ev.preventDefault();
          closeActiveLightbox();
        }
      });

      function getScrollX() {
        return Math.max(0, Math.round(window.scrollX || (document.documentElement && document.documentElement.scrollLeft) || 0));
      }

      function getScrollY() {
        return Math.max(0, Math.round(window.scrollY || (document.documentElement && document.documentElement.scrollTop) || 0));
      }

      function postScrollState() {
        try {
          if (!window.parent || window.parent === window) return;
          window.parent.postMessage({
            type: 'kpm-preview-scroll',
            renderToken: RENDER_TOKEN,
            scrollX: getScrollX(),
            scrollY: getScrollY()
          }, targetOrigin);
        } catch (e) {}
      }

      function applyInstantScroll(x, y) {
        var root = document.documentElement;
        var prevBehavior = root ? root.style.scrollBehavior : '';
        if (root) root.style.scrollBehavior = 'auto';
        suppressScrollUntil = Date.now() + 80;
        try {
          window.scrollTo({ left: x, top: y, behavior: 'instant' });
        } catch (e) {
          try { window.scrollTo(x, y); } catch (e2) {}
        }
        if (root) root.style.scrollBehavior = prevBehavior;
      }

      function markUserInteraction() {
        userHasInteracted = true;
      }

      function applyTextOrAttrPatch(data) {
        if (!data || data.kind !== 'dossier-summary') return;
        var nextSummary = typeof data.summary === 'string' ? data.summary : '';
        var nextSeoDesc = typeof data.seoDescription === 'string' ? data.seoDescription : '';
        var nextUpdatedIso = typeof data.updatedAtIso === 'string' ? data.updatedAtIso : '';
        var nextUpdatedDisplay = typeof data.updatedAtDisplay === 'string' ? data.updatedAtDisplay : '';
        var pageKind = String(data.pageKind || '');

        if (pageKind === 'dossier') {
          var summaryEl = document.querySelector('p.dossier-summary[itemprop="description"]');
          if (summaryEl) {
            summaryEl.textContent = nextSummary;
          }
          if (nextSeoDesc) {
            var metaDesc = document.querySelector('meta[name="description"]');
            if (metaDesc) metaDesc.setAttribute('content', nextSeoDesc);
            var ogDesc = document.querySelector('meta[property="og:description"]');
            if (ogDesc) ogDesc.setAttribute('content', nextSeoDesc);
            var twDesc = document.querySelector('meta[name="twitter:description"]');
            if (twDesc) twDesc.setAttribute('content', nextSeoDesc);
          }
          if (nextUpdatedIso && nextUpdatedDisplay) {
            var modEl = document.querySelector('time[itemprop="dateModified"]');
            if (modEl) {
              modEl.setAttribute('datetime', nextUpdatedIso);
              modEl.textContent = nextUpdatedDisplay;
            }
          }
        } else if (pageKind === 'overview') {
          var slug = typeof data.slug === 'string' ? data.slug.trim() : '';
          if (slug) {
            var expectedHref = slug + '.html';
            var cards = document.querySelectorAll('a.directory-entry[href]');
            for (var c = 0; c < cards.length; c++) {
              if (cards[c].getAttribute('href') === expectedHref) {
                var excerptEl = cards[c].querySelector('p.directory-excerpt');
                var nextExcerpt = typeof data.shortExcerpt === 'string' ? data.shortExcerpt : '';
                if (nextExcerpt) {
                  if (excerptEl) {
                    excerptEl.textContent = nextExcerpt;
                  } else {
                    var titleEl = cards[c].querySelector('.directory-title');
                    if (titleEl && titleEl.parentNode) {
                      var newExcerpt = document.createElement('p');
                      newExcerpt.className = 'directory-excerpt';
                      newExcerpt.textContent = nextExcerpt;
                      titleEl.parentNode.insertBefore(newExcerpt, titleEl.nextSibling);
                    }
                  }
                } else if (excerptEl && excerptEl.parentNode) {
                  excerptEl.parentNode.removeChild(excerptEl);
                }
                if (nextUpdatedIso && nextUpdatedDisplay) {
                  var cardTime = cards[c].querySelector('.directory-updated time');
                  if (cardTime) {
                    cardTime.setAttribute('datetime', nextUpdatedIso);
                    cardTime.textContent = nextUpdatedDisplay;
                  }
                }
                break;
              }
            }
          }
          if (data.tallyLastUpdatedIso && data.tallyLastUpdatedDisplay) {
            var tallyTime = document.querySelector('.civic-tally .tally-date time[itemprop="dateModified"]');
            if (tallyTime) {
              tallyTime.setAttribute('datetime', data.tallyLastUpdatedIso);
              tallyTime.textContent = data.tallyLastUpdatedDisplay;
            }
          }
        }
      }

      window.addEventListener('message', function (ev) {
        if (ev.source !== window.parent) return;
        if (EXPECTED_PARENT_ORIGIN && EXPECTED_PARENT_ORIGIN !== 'null' && ev.origin !== EXPECTED_PARENT_ORIGIN) return;
        var data = ev.data;
        if (!data || typeof data !== 'object' || data.type !== 'kpm-preview-patch') return;
        if (data.renderToken !== RENDER_TOKEN) return;
        applyTextOrAttrPatch(data);
      });

      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({
            type: 'kpm-preview-ready',
            renderToken: RENDER_TOKEN
          }, targetOrigin);
        }
      } catch (e) {}

      if (INITIAL_ANCHOR) {
        var initEl = document.getElementById(INITIAL_ANCHOR);
        if (initEl) {
          var rootEl = document.documentElement;
          var prevAnchorBehavior = rootEl ? rootEl.style.scrollBehavior : '';
          if (rootEl) rootEl.style.scrollBehavior = 'auto';
          suppressScrollUntil = Date.now() + 80;
          try { initEl.scrollIntoView({ behavior: 'auto' }); } catch (e) {}
          if (rootEl) rootEl.style.scrollBehavior = prevAnchorBehavior;
          if (typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(postScrollState);
          } else {
            postScrollState();
          }
        }
      } else if (INITIAL_SCROLL_X > 0 || INITIAL_SCROLL_Y > 0) {
        applyInstantScroll(INITIAL_SCROLL_X, INITIAL_SCROLL_Y);
        var verifyRestore = function () {
          if (userHasInteracted) return;
          if (Math.abs(getScrollY() - INITIAL_SCROLL_Y) > 2 || Math.abs(getScrollX() - INITIAL_SCROLL_X) > 2) {
            applyInstantScroll(INITIAL_SCROLL_X, INITIAL_SCROLL_Y);
          }
        };
        if (typeof window.requestAnimationFrame === 'function') {
          window.requestAnimationFrame(verifyRestore);
        }
        window.addEventListener('load', verifyRestore, { once: true });
      }

      window.addEventListener('wheel', markUserInteraction, { passive: true });
      window.addEventListener('touchstart', markUserInteraction, { passive: true });
      window.addEventListener('pointerdown', markUserInteraction, { passive: true });
      window.addEventListener('keydown', markUserInteraction, { passive: true });

      window.addEventListener('scroll', function () {
        if (!userHasInteracted && Date.now() < suppressScrollUntil) return;
        if (typeof window.requestAnimationFrame === 'function') {
          if (scrollRafPending) return;
          scrollRafPending = true;
          window.requestAnimationFrame(function () {
            scrollRafPending = false;
            postScrollState();
          });
        } else {
          postScrollState();
        }
      }, { passive: true });

      document.addEventListener('click', function (ev) {
        var target = ev.target;
        var link = target && typeof target.closest === 'function' ? target.closest('a[href]') : null;
        if (!link) return;
        var href = String(link.getAttribute('href') || '').trim();
        if (!href) return;
        if (href.charAt(0) === '#') {
          /* [TESPİT EDİLEN SÜRÜM: V9.21.0] -> [DÜZELTİLEN SÜRÜM: V9.21.1]
           * [HATA NEDENİ] Önizleme iframe'i srcdoc ve allow-same-origin olmadan çalıştığı için
           * #kapsam-buyut-* / #kapsam-kart-* bağlantılarında ev.preventDefault() atlandığında
           * tarayıcı fragmanı üst Editör.html URL'sine çözümleyip editör içinde editör açıyordu.
           * [ÇÖZÜM VE ÖNLEM] Tüm '#' bağlantılarında ev.preventDefault() zorunlu tutuldu;
           * lightbox açma/kapama yalnızca editör önizleme köprüsünde display geçişiyle yönetildi
           * (dışa aktarılan Zero-JS statik sitede saf CSS3 :target çalışmaya devam eder). */
          var targetId = href.slice(1);
          ev.preventDefault();
          if (targetId && targetId.indexOf('kapsam-buyut-') === 0) {
            userHasInteracted = true;
            openLightboxById(targetId);
            return;
          }
          if (targetId && targetId.indexOf('kapsam-kart-') === 0) {
            userHasInteracted = true;
            closeActiveLightbox();
            var cardEl = document.getElementById(targetId);
            var opener = cardEl ? cardEl.querySelector('.scope-media-zoom-link') : null;
            if (opener && typeof opener.focus === 'function') {
              try { opener.focus({ preventScroll: true }); } catch (e) {}
            }
            return;
          }
          userHasInteracted = true;
          var el = targetId ? document.getElementById(targetId) : null;
          if (el) {
            try { el.scrollIntoView({ behavior: 'smooth' }); } catch (e) {}
            if (typeof el.focus === 'function') {
              try { el.focus({ preventScroll: true }); } catch (e) {}
            }
          }
          return;
        }
        var pdfAction = link.getAttribute('data-preview-pdf-action') || '';
        if (pdfAction || href.indexOf('data:application/pdf') === 0) {
          ev.preventDefault();
          try {
            if (!window.parent || window.parent === window) return;
            window.parent.postMessage({
              type: 'kpm-preview-pdf',
              action: pdfAction === 'download' ? 'download' : 'open',
              dossierId: link.getAttribute('data-dossier-id') || '',
              pdfId: link.getAttribute('data-pdf-id') || '',
              downloadName: link.getAttribute('data-pdf-download') || link.getAttribute('download') || 'belge.pdf',
              href: href.indexOf('data:application/pdf') === 0 ? '' : href
            }, targetOrigin);
          } catch (e) {}
          return;
        }
        var fileMatch = href.match(/^([a-z0-9-]+\\.html)(#[a-z0-9._-]+)?$/i);
        if (fileMatch) {
          ev.preventDefault();
          try {
            if (!window.parent || window.parent === window) return;
            window.parent.postMessage({
              type: 'kpm-preview-navigate',
              filename: fileMatch[1].toLowerCase(),
              anchor: fileMatch[2] ? fileMatch[2].slice(1) : ''
            }, targetOrigin);
          } catch (e) {}
        }
      });
    })();
  <\/script>`;
  }

  /**
   * Sağ taraftaki canlı önizleme çerçevesini seçili bağımsız sayfa belgesiyle
   * (`index.html`, `kamusal-dosyalar.html`, `hakkinda.html` veya `<slug>.html`)
   * yeniler ve üst önizleme rota/başlık çubuğunu senkronize eder.
   */
  function updateLivePreview() {
    if (livePreviewTimer !== null) {
      clearTimeout(livePreviewTimer);
      livePreviewTimer = null;
    }
    const iframe = document.getElementById('livePreviewFrame');
    const gen = KS.generator;
    const parentOrigin = (typeof window !== 'undefined' && window.location && window.location.origin)
      ? window.location.origin
      : '';
    const routeTable = gen.buildSiteRouteTable(KS.state);
    const activeEntry = routeTable.byId.get(KS.ui.currentPreviewPage) ||
      routeTable.corePages['dosya-masasi'];
    const rawPendingAnchor = typeof KS.ui.currentPreviewAnchor === 'string' ? KS.ui.currentPreviewAnchor.trim() : '';
    const pendingAnchor = /^[A-Za-z0-9._-]{1,120}$/.test(rawPendingAnchor) ? rawPendingAnchor : '';
    const entityKey = getPreviewEntityKey(activeEntry);

    if (pendingAnchor || (previewScrollState.entityKey && previewScrollState.entityKey !== entityKey)) {
      resetPreviewScroll();
    }
    previewScrollState.entityKey = entityKey;
    previewScrollState.renderToken += 1;
    activePreviewMeta = {
      pageId: activeEntry.id,
      kind: activeEntry.kind,
      dossierId: (activeEntry.dossier && activeEntry.dossier.id) ? String(activeEntry.dossier.id) : '',
      slug: activeEntry.slug || '',
      renderToken: previewScrollState.renderToken,
      readyToken: 0
    };

    KS.ui.currentPreviewPage = activeEntry.id;
    KS.ui.currentPreviewAnchor = '';

    if (typeof KS.api.syncPreviewPageBarUI === 'function') {
      KS.api.syncPreviewPageBarUI();
    }
    if (iframe) {
      let previewCssUrl = '';
      if (isLocalHttpEditorOrigin() && !previewCssCache.endpointUnavailable && typeof gen.buildSiteCss === 'function') {
        const cssHash = computePreviewCssHash(gen.buildSiteCss(KS.state));
        if (previewCssCache.hash === cssHash && previewCssCache.url) {
          previewCssUrl = previewCssCache.url;
        } else {
          const hadUrl = Boolean(previewCssCache.url);
          if (hadUrl) {
            previewCssUrl = previewCssCache.url;
          }
          const alreadyInflight = previewCssCache.inflightHash === cssHash && Boolean(previewCssCache.inflightPromise);
          const pendingSync = syncPreviewStylesheet(KS.state);
          if (!alreadyInflight) {
            pendingSync.then(nextUrl => {
              if (nextUrl || !hadUrl) {
                updateLivePreview();
              }
            });
          }
          if (!hadUrl) {
            return;
          }
        }
      }
      const baseHtml = generatePageHtml(activeEntry, KS.state, routeTable, {
        isPreview: true,
        inlineAssets: true,
        previewCssUrl
      });
      const bridgeTag = buildEditorPreviewNavBridge(parentOrigin, pendingAnchor, {
        x: pendingAnchor ? 0 : previewScrollState.x,
        y: pendingAnchor ? 0 : previewScrollState.y,
        renderToken: previewScrollState.renderToken
      });
      /* [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
       * [HATA NEDENİ] `String.prototype.replace('</body>', bridgeTag + ...)` metin içinde `$&`/`$'` gibi özel değiştirme belirteçlerini yorumlayabiliyordu.
       * [ÇÖZÜM VE ÖNLEM] Fonksiyon değiştirici (`() => ...`) ve beyaz listeli `pendingAnchor` kullanıldı. */
      iframe.srcdoc = baseHtml.replace('</body>', () => bridgeTag + '\n</body>');
    }
  }

  /**
   * Önizleme iframe köprüsünün güncel render belirteciyle mesaj almaya hazır olduğunu işaretler.
   * @param {number} renderToken - Hazır olan çizimin belirteci
   */
  function markPreviewBridgeReady(renderToken) {
    if (!Number.isInteger(renderToken) || renderToken !== activePreviewMeta.renderToken) return;
    activePreviewMeta.readyToken = renderToken;
  }

  /**
   * Görselli bir kamusal dosyanın yönetici özeti (`summary`) düzenlenirken
   * 3+ MB `iframe.srcdoc` yeniden derlemesi ve görsel decode maliyetini tamamen
   * atlayarak yalnızca editör önizleme köprüsüne güvenli `textContent` yaması gönderir.
   *
   * [TESPİT EDİLEN SÜRÜM: V9.22.0] -> [DÜZELTİLEN SÜRÜM: V9.22.1]
   * [HATA NEDENİ] `updateDossierField(id, 'summary', val)` her düzenleme duraklamasında (`60 ms`)
   * `iframe.srcdoc` belgesini yıkıp çok MB base64 görselleri ikişer kez yeniden serileştirip decode ediyordu.
   * [ÇÖZÜM VE ÖNLEM] Yalnız editör katmanına izole `kpm-preview-patch` `postMessage` hızlı yolu
   * eklendi; üretilen Zero-JS statik site çıktısına hiçbir JS veya kanca sızdırılmadı.
   * @param {Object} dossier - Güncel kamusal dosya nesnesi
   * @returns {boolean} Hızlı yama uygulandıysa veya mevcut önizleme sayfası `summary` göstermiyorsa `true`
   */
  function patchLivePreviewDossierSummary(dossier) {
    if (!dossier) return false;
    const iframe = document.getElementById('livePreviewFrame');
    if (!iframe || !iframe.contentWindow) return false;
    if (!activePreviewMeta.renderToken) return false;

    const kind = activePreviewMeta.kind;
    if (kind === 'dossier' && activePreviewMeta.dossierId !== String(dossier.id || '')) {
      return true;
    }
    if (kind !== 'dossier' && kind !== 'overview') {
      return true;
    }
    if (activePreviewMeta.readyToken !== activePreviewMeta.renderToken) {
      return false;
    }

    const gen = KS.generator;
    const utils = KS.utils || {};
    const formatTr = typeof utils.formatTurkishDate === 'function' ? utils.formatTurkishDate : (v => v || '');
    const parseIso = typeof utils.parseTurkishDateToIso === 'function' ? utils.parseTurkishDateToIso : (v => v || '');
    const updatedIso = parseIso(dossier.updatedAt || '');
    const updatedDisplay = updatedIso ? (formatTr(updatedIso) || updatedIso) : '';
    const rawSummary = String(dossier.summary || '');
    if (rawSummary.indexOf('*') !== -1) {
      return false;
    }

    const payload = {
      type: 'kpm-preview-patch',
      kind: 'dossier-summary',
      pageKind: kind,
      renderToken: activePreviewMeta.renderToken,
      dossierId: String(dossier.id || ''),
      slug: String(dossier.slug || ''),
      summary: rawSummary,
      updatedAtIso: updatedIso,
      updatedAtDisplay: updatedDisplay
    };

    if (kind === 'dossier') {
      if (gen && typeof gen.resolvePageSeoMeta === 'function' && typeof gen.buildSiteRouteTable === 'function') {
        const routeTable = gen.buildSiteRouteTable(KS.state);
        const activeEntry = routeTable.byId.get(activePreviewMeta.pageId);
        if (activeEntry) {
          const seoMeta = gen.resolvePageSeoMeta(KS.state, activeEntry, routeTable);
          payload.seoDescription = (seoMeta && typeof seoMeta.description === 'string') ? seoMeta.description : '';
        }
      }
    } else if (kind === 'overview') {
      const trimmed = rawSummary.replace(/\s+/g, ' ').trim();
      if (trimmed.length > 165) {
        const sliced = trimmed.slice(0, 164).trim();
        const lastSpace = sliced.lastIndexOf(' ');
        const cut = (lastSpace >= Math.floor(164 * 0.55)) ? sliced.slice(0, lastSpace) : sliced;
        payload.shortExcerpt = cut.replace(/[,;:\-–—]+$/g, '').trim() + '…';
      } else {
        payload.shortExcerpt = trimmed;
      }
      if (typeof utils.computeOpenRecordSummary === 'function') {
        const openSum = utils.computeOpenRecordSummary(KS.state);
        payload.tallyLastUpdatedIso = (openSum && openSum.lastUpdatedIso) || '';
        payload.tallyLastUpdatedDisplay = (openSum && openSum.lastUpdatedDisplay) || '';
      }
    }

    try {
      iframe.contentWindow.postMessage(payload, '*');
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * 512 MB RAM ve tek çekirdek/düşük CPU ortamlarda yazım sırasında gereksiz tam HTML
   * derlemelerini birleştirmek için canlı önizleme yenilemesini 60 ms geciktirir.
   */
  function scheduleLivePreview() {
    if (typeof setTimeout !== 'function') {
      updateLivePreview();
      return;
    }
    if (livePreviewTimer !== null) {
      clearTimeout(livePreviewTimer);
    }
    livePreviewTimer = setTimeout(() => {
      livePreviewTimer = null;
      updateLivePreview();
    }, 60);
  }

  KS.generator.generatePageHtml = generatePageHtml;
  KS.generator.buildStaticSiteBundle = buildStaticSiteBundle;

  KS.exportGlobals({
    generatePageHtml,
    buildStaticSiteBundle,
    updateLivePreview,
    scheduleLivePreview,
    syncPreviewStylesheet,
    markPreviewBridgeReady,
    patchLivePreviewDossierSummary,
    resetPreviewScroll,
    recordPreviewScroll
  });
});
