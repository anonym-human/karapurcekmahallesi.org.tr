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
      inlineAssets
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
    const pageRenderOpts = {
      inlineAssets,
      mediaPlan
    };
    let mainHtml = '';
    if (entry.kind === 'dossiers') {
      mainHtml = gen.buildDossiersPage(st, table, pageRenderOpts);
    } else if (entry.kind === 'activities') {
      mainHtml = gen.buildActivitiesPage(st, table, pageRenderOpts);
    } else if (entry.kind === 'activity') {
      mainHtml = gen.buildSingleActivityPage(st, entry, table, pageRenderOpts);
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

    const manifest = [];
    const pages = {};
    const files = [];

    routeTable.allPages.forEach(entry => {
      const seoMeta = gen.resolvePageSeoMeta(st, entry, routeTable);
      const html = generatePageHtml(entry, st, routeTable, {
        isPreview: false,
        inlineAssets: false,
        mediaPlan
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

    files.push({
      path: 'assets/site.css',
      content: gen.buildSiteCss(st)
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
  function buildEditorPreviewNavBridge(parentOrigin, initialAnchor) {
    const safeOrigin = safeJsonForScript(typeof parentOrigin === 'string' ? parentOrigin : '');
    const safeAnchor = safeJsonForScript(typeof initialAnchor === 'string' ? initialAnchor : '');
    return `  <script>
    (function () {
      var EXPECTED_PARENT_ORIGIN = ${safeOrigin};
      var INITIAL_ANCHOR = ${safeAnchor};
      if (INITIAL_ANCHOR) {
        var initEl = document.getElementById(INITIAL_ANCHOR);
        if (initEl) {
          try { initEl.scrollIntoView({ behavior: 'auto' }); } catch (e) {}
        }
      }
      document.addEventListener('click', function (ev) {
        var target = ev.target;
        var link = target && typeof target.closest === 'function' ? target.closest('a[href]') : null;
        if (!link) return;
        var href = String(link.getAttribute('href') || '').trim();
        if (!href) return;
        if (href.charAt(0) === '#') {
          ev.preventDefault();
          var targetId = href.slice(1);
          var el = targetId ? document.getElementById(targetId) : null;
          if (el) {
            try { el.scrollIntoView({ behavior: 'smooth' }); } catch (e) {}
            if (typeof el.focus === 'function') {
              try { el.focus({ preventScroll: true }); } catch (e) {}
            }
          }
          return;
        }
        var fileMatch = href.match(/^([a-z0-9-]+\\.html)(#[a-z0-9._-]+)?$/i);
        if (fileMatch) {
          ev.preventDefault();
          try {
            if (!window.parent || window.parent === window) return;
            var targetOrigin = (EXPECTED_PARENT_ORIGIN && EXPECTED_PARENT_ORIGIN !== 'null') ? EXPECTED_PARENT_ORIGIN : '*';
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

    KS.ui.currentPreviewPage = activeEntry.id;
    KS.ui.currentPreviewAnchor = '';

    if (typeof KS.api.syncPreviewPageBarUI === 'function') {
      KS.api.syncPreviewPageBarUI();
    }
    if (iframe) {
      const baseHtml = generatePageHtml(activeEntry, KS.state, routeTable, {
        isPreview: true,
        inlineAssets: true
      });
      const bridgeTag = buildEditorPreviewNavBridge(parentOrigin, pendingAnchor);
      /* [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
       * [HATA NEDENİ] `String.prototype.replace('</body>', bridgeTag + ...)` metin içinde `$&`/`$'` gibi özel değiştirme belirteçlerini yorumlayabiliyordu.
       * [ÇÖZÜM VE ÖNLEM] Fonksiyon değiştirici (`() => ...`) ve beyaz listeli `pendingAnchor` kullanıldı. */
      iframe.srcdoc = baseHtml.replace('</body>', () => bridgeTag + '\n</body>');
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
    scheduleLivePreview
  });
});
