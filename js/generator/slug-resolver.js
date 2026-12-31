/**
 * @fileoverview Çok sayfalı statik site çıktısı için alan adı temizleme, Türkçe karakter
 * normalizasyonu, ayrılmış dosya adı koruması ve deterministik sayfa rota tablosu
 * (`buildSiteRouteTable`) üretimini sağlar.
 */
window.KarapurcekStudio.registerModule('generator/slug-resolver', function (KS) {
  'use strict';

  const { toTrLower, sanitizeStatusTone, normalizeSingleWordCategory, getActiveItems } = KS.utils;

  const STATUS_TONE_LABELS = {
    alert: 'Kritik / İptal',
    warning: 'Uyarı / Çağrı',
    official: 'Resmî Veri',
    active: 'Takipte',
    neutral: 'Arşiv'
  };
  const CANONICAL_TONE_ORDER = ['alert', 'warning', 'official', 'active', 'neutral'];

  const RESERVED_PAGE_SLUGS = new Set([
    'index',
    '404',
    'kamusal-dosyalar',
    'yurttas-etkinlikleri',
    'haberler',
    'hakkinda',
    'hakkimda',
    'iletisim',
    'sitemap',
    'robots',
    'assets'
  ]);

  /**
   * Alan adını protokol, yol ve geçersiz karakterlerden arındırır.
   * @param {*} raw - Ham alan adı metni
   * @returns {string} Temiz alan adı
   */
  function normalizeSiteDomain(raw) {
    const stripped = String(raw || 'karapurcekmahallesi.org.tr')
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/\/.*$/, '');
    return stripped
      .replace(/[^a-zA-Z0-9.-]/g, '')
      .replace(/\.{2,}/g, '.')
      .replace(/^[.-]+|[.-]+$/g, '') || 'karapurcekmahallesi.org.tr';
  }

  /**
   * Türkçe karakterleri (`ç, ğ, ı, İ, ö, ş, ü`) ASCII karşılıklarına dönüştürerek
   * URL ve dosya adı güvenli küçük harfli tireli slug üretir.
   * @param {*} rawText - Dönüştürülecek başlık veya ham slug
   * @param {string} [fallback='kamusal-dosya'] - Boş sonuçta kullanılacak yedek slug
   * @returns {string} SEO-dostu ASCII slug
   */
  function normalizeTurkishSlug(rawText, fallback = 'kamusal-dosya') {
    const trMapped = String(rawText || '')
      .replace(/[Çç]/g, 'c')
      .replace(/[Ğğ]/g, 'g')
      .replace(/[İIı]/g, 'i')
      .replace(/[Öö]/g, 'o')
      .replace(/[Şş]/g, 's')
      .replace(/[Üü]/g, 'u');
    const folded = (typeof trMapped.normalize === 'function')
      ? trMapped.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      : trMapped;
    const cleaned = folded
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return cleaned || fallback;
  }

  /**
   * Güncel editör durumundan tüm kök ve dosya `.html` sayfalarının çakışmasız
   * deterministik rota tablosunu oluşturur.
   *
   * Ayrılmış çekirdek dosya adlarıyla (`index`, `kamusal-dosyalar`, `hakkimda`,
   * `sitemap`, `robots`, `assets`) çakışan veya yinelenen dosya slugları otomatik
   * ön ek / sayısal sonek (`-2`, `-3`, ...) ile benzersizleştirilir.
   *
   * [TESPİT EDİLEN SÜRÜM: V6.6.0] -> [DÜZELTİLEN SÜRÜM: V6.6.1]
   * (a) Hata ve Gerçek Hayat Etkisi: Statik site çıktısında tema tercihi yalnızca tek sayfa DOM checkbox durumuna bağlı olduğundan sayfa geçişlerinde karanlık/aydınlık seçimi kayboluyordu.
   * (b) Uygulanan Çözüm: `baslat.py` ve `github_sync.py` pozitif izin listeleriyle uyumlu düz köklü tema varyantı rotaları (`-karanlik.html` / `-aydinlik.html`), çakışma koruması ve `resolvePageHref` yardımcısı eklendi.
   *
   * [V6.6.1 -> V7.0.0] Karanlık mod ve tema varyantı sayfaları (`-karanlik.html` / `-aydinlik.html`)
   * tamamen kaldırılarak tek açık tema kanonik rota tablosuna sadeleştirildi; ölü `buildSiteBaseUrl` tasfiye edildi.
   * @param {Object} [state] - Editör durum nesnesi
   * @returns {{cleanDomain: string, baseUrl: string, corePages: Object, dossierPages: Array, allPages: Array, byDossier: Map, byId: Map, byFilename: Map}}
   */
  function buildSiteRouteTable(state) {
    const st = state || KS.state || {};
    const site = st.site || {};
    const cleanDomain = normalizeSiteDomain(site.domain);
    const baseUrl = 'https://' + cleanDomain;

    const corePages = {
      'dosya-masasi': {
        id: 'dosya-masasi',
        kind: 'overview',
        slug: 'index',
        filename: 'index.html',
        canonicalPath: '/',
        canonicalUrl: baseUrl + '/'
      },
      'kamusal-dosyalar': {
        id: 'kamusal-dosyalar',
        kind: 'dossiers',
        slug: 'kamusal-dosyalar',
        filename: 'kamusal-dosyalar.html',
        canonicalPath: '/kamusal-dosyalar.html',
        canonicalUrl: baseUrl + '/kamusal-dosyalar.html'
      },
      'yurttas-etkinlikleri': {
        id: 'yurttas-etkinlikleri',
        kind: 'activities',
        slug: 'yurttas-etkinlikleri',
        filename: 'yurttas-etkinlikleri.html',
        canonicalPath: '/yurttas-etkinlikleri.html',
        canonicalUrl: baseUrl + '/yurttas-etkinlikleri.html'
      },
      'haberler': {
        id: 'haberler',
        kind: 'news',
        slug: 'haberler',
        filename: 'haberler.html',
        canonicalPath: '/haberler.html',
        canonicalUrl: baseUrl + '/haberler.html'
      },
      'hakkinda': {
        id: 'hakkinda',
        kind: 'about',
        slug: 'hakkinda',
        filename: 'hakkinda.html',
        canonicalPath: '/hakkinda.html',
        canonicalUrl: baseUrl + '/hakkinda.html'
      },
      'iletisim': {
        id: 'iletisim',
        kind: 'contact',
        slug: 'iletisim',
        filename: 'iletisim.html',
        canonicalPath: '/iletisim.html',
        canonicalUrl: baseUrl + '/iletisim.html'
      }
    };

    const byId = new Map();
    const byFilename = new Map();
    Object.keys(corePages).forEach(key => {
      const entry = corePages[key];
      byId.set(entry.id, entry);
      byFilename.set(entry.filename, entry);
    });

    const usedSlugs = new Set(RESERVED_PAGE_SLUGS);
    const dossierPages = [];
    const byDossier = new Map();
    const dossiers = typeof getActiveItems === 'function'
      ? getActiveItems(st.dossiers)
      : (Array.isArray(st.dossiers) ? st.dossiers.filter(d => d && d.suspended !== true) : []);

    dossiers.forEach((dossier, idx) => {
      if (!dossier || typeof dossier !== 'object') return;
      const rawInput = String(dossier.slug || '').trim() || String(dossier.title || '').trim();
      let baseSlug = normalizeTurkishSlug(rawInput, 'kamusal-dosya').slice(0, 96).replace(/-+$/g, '') || 'kamusal-dosya';
      if (RESERVED_PAGE_SLUGS.has(baseSlug)) {
        baseSlug = 'dosya-' + baseSlug;
      }

      let uniqueSlug = baseSlug;
      let suffix = 2;
      while (usedSlugs.has(uniqueSlug)) {
        const prefix = baseSlug.slice(0, 88).replace(/-+$/g, '') || 'kamusal-dosya';
        uniqueSlug = prefix + '-' + suffix;
        suffix += 1;
      }
      usedSlugs.add(uniqueSlug);

      const filename = uniqueSlug + '.html';
      const entry = {
        id: 'dossier:' + uniqueSlug,
        kind: 'dossier',
        slug: uniqueSlug,
        filename: filename,
        canonicalPath: '/' + filename,
        canonicalUrl: baseUrl + '/' + filename,
        dossier: dossier,
        index: idx
      };

      dossierPages.push(entry);
      byDossier.set(dossier, entry);
      byId.set(entry.id, entry);
      byFilename.set(entry.filename, entry);
    });

    const activityPages = [];
    const byActivity = new Map();
    const petitionPages = [];
    const byPetition = new Map();
    const petitionPagesByActivity = new Map();
    const activities = typeof getActiveItems === 'function'
      ? getActiveItems(st.activities)
      : (Array.isArray(st.activities) ? st.activities.filter(a => a && a.suspended !== true) : []);

    activities.forEach((activity, idx) => {
      if (!activity || typeof activity !== 'object') return;
      const rawInput = String(activity.slug || '').trim() || String(activity.title || '').trim();
      let baseSlug = normalizeTurkishSlug(rawInput, 'yurttas-aktivitesi').slice(0, 96).replace(/-+$/g, '') || 'yurttas-aktivitesi';
      if (RESERVED_PAGE_SLUGS.has(baseSlug)) {
        baseSlug = 'aktivite-' + baseSlug;
      }

      let uniqueSlug = baseSlug;
      let suffix = 2;
      while (usedSlugs.has(uniqueSlug)) {
        const prefix = baseSlug.slice(0, 88).replace(/-+$/g, '') || 'yurttas-aktivitesi';
        uniqueSlug = prefix + '-' + suffix;
        suffix += 1;
      }
      usedSlugs.add(uniqueSlug);

      const filename = uniqueSlug + '.html';
      const entry = {
        id: 'activity:' + uniqueSlug,
        kind: 'activity',
        slug: uniqueSlug,
        filename: filename,
        canonicalPath: '/' + filename,
        canonicalUrl: baseUrl + '/' + filename,
        activity: activity,
        index: idx
      };

      activityPages.push(entry);
      byActivity.set(activity, entry);
      byId.set(entry.id, entry);
      byFilename.set(entry.filename, entry);

      if (activity.activityType === 'petition' && activity.petition && Array.isArray(activity.petition.readyPetitions)) {
        const childEntries = [];
        activity.petition.readyPetitions.forEach((draftItem, dIdx) => {
          if (!draftItem || typeof draftItem !== 'object') return;
          const rawDraftInput = String(draftItem.slug || '').trim() ||
            (`hazir-dilekce-${dIdx + 1}-` + String(draftItem.title || '').trim());
          let baseDraftSlug = normalizeTurkishSlug(rawDraftInput, `hazir-dilekce-${dIdx + 1}`).slice(0, 96).replace(/-+$/g, '') || `hazir-dilekce-${dIdx + 1}`;
          if (RESERVED_PAGE_SLUGS.has(baseDraftSlug)) {
            baseDraftSlug = 'hazir-dilekce-' + baseDraftSlug;
          }

          let uniqueDraftSlug = baseDraftSlug;
          let draftSuffix = 2;
          while (usedSlugs.has(uniqueDraftSlug)) {
            const draftPrefix = baseDraftSlug.slice(0, 88).replace(/-+$/g, '') || `hazir-dilekce-${dIdx + 1}`;
            uniqueDraftSlug = draftPrefix + '-' + draftSuffix;
            draftSuffix += 1;
          }
          usedSlugs.add(uniqueDraftSlug);

          const draftFilename = uniqueDraftSlug + '.html';
          const draftEntry = {
            id: 'petition:' + uniqueDraftSlug,
            kind: 'petition-draft',
            slug: uniqueDraftSlug,
            filename: draftFilename,
            canonicalPath: '/' + draftFilename,
            canonicalUrl: baseUrl + '/' + draftFilename,
            activity: activity,
            activityEntry: entry,
            petitionDraft: draftItem,
            index: dIdx
          };

          childEntries.push(draftEntry);
          petitionPages.push(draftEntry);
          byPetition.set(draftItem, draftEntry);
          byId.set(draftEntry.id, draftEntry);
          byFilename.set(draftEntry.filename, draftEntry);
        });
        petitionPagesByActivity.set(activity, childEntries);
      }
    });

    const newsPages = [];
    const byNews = new Map();
    const newsList = typeof getActiveItems === 'function'
      ? getActiveItems(st.news)
      : (Array.isArray(st.news) ? st.news.filter(n => n && n.suspended !== true) : []);

    newsList.forEach((newsItem, idx) => {
      if (!newsItem || typeof newsItem !== 'object') return;
      const rawInput = String(newsItem.slug || '').trim() || String(newsItem.title || '').trim();
      let baseSlug = normalizeTurkishSlug(rawInput, 'mahalle-haberi').slice(0, 96).replace(/-+$/g, '') || 'mahalle-haberi';
      if (RESERVED_PAGE_SLUGS.has(baseSlug)) {
        baseSlug = 'haber-' + baseSlug;
      }

      let uniqueSlug = baseSlug;
      let suffix = 2;
      while (usedSlugs.has(uniqueSlug)) {
        const prefix = baseSlug.slice(0, 88).replace(/-+$/g, '') || 'mahalle-haberi';
        uniqueSlug = prefix + '-' + suffix;
        suffix += 1;
      }
      usedSlugs.add(uniqueSlug);

      const filename = uniqueSlug + '.html';
      const entry = {
        id: 'news:' + uniqueSlug,
        kind: 'news-item',
        slug: uniqueSlug,
        filename: filename,
        canonicalPath: '/' + filename,
        canonicalUrl: baseUrl + '/' + filename,
        newsItem: newsItem,
        index: idx
      };

      newsPages.push(entry);
      byNews.set(newsItem, entry);
      byId.set(entry.id, entry);
      byFilename.set(entry.filename, entry);
    });

    const allPages = [
      corePages['dosya-masasi'],
      corePages['kamusal-dosyalar'],
      ...dossierPages,
      corePages['yurttas-etkinlikleri'],
      ...activityPages,
      ...petitionPages,
      corePages['haberler'],
      ...newsPages,
      corePages['hakkinda'],
      corePages['iletisim']
    ];

    return {
      cleanDomain,
      baseUrl,
      corePages,
      dossierPages,
      activityPages,
      petitionPages,
      newsPages,
      byDossier,
      byActivity,
      byPetition,
      petitionPagesByActivity,
      byNews,
      byId,
      byFilename,
      allPages
    };
  }

  /**
   * Haber kayıtlarına eklenen gömülü `data:` görsel ve video dosyalarını
   * statik site çıktısında `assets/<slug>-...` ikili varlık dosyalarına dönüştürmek
   * üzere deterministik dışa aktarım planı üretir.
   * @param {Object} [state] - Editör durum nesnesi
   * @param {Object} [routeTable] - Önceden çözümlenmiş rota tablosu
   * @returns {{files: Array, previewSrcMap: Map, imageSrcMap: Map, videoSrcMap: Map}}
   */
  function collectNewsMediaAssets(state, routeTable) {
    const st = state || KS.state || {};
    const table = routeTable || buildSiteRouteTable(st);
    const newsPages = Array.isArray(table.newsPages) ? table.newsPages : [];
    const files = [];
    const previewSrcMap = new Map();
    const imageSrcMap = new Map();
    const videoSrcMap = new Map();
    const usedAssetPaths = new Set([
      'assets/site.css',
      'assets/logo.png',
      'assets/logo.webp',
      'assets/favicon.ico',
      'assets/favicon-16x16.png',
      'assets/favicon-32x32.png',
      'assets/favicon-48x48.png',
      'assets/apple-touch-icon.png',
      'assets/og-card.svg'
    ]);

    function parseMediaDataUri(rawSrc, kind) {
      if (typeof rawSrc !== 'string') return null;
      const trimmed = rawSrc.trim();
      if (kind === 'video') {
        const m = trimmed.match(/^data:video\/(mp4|webm);base64,([A-Za-z0-9+/=]+)$/i);
        if (!m) return null;
        const subtype = m[1].toLowerCase();
        return {
          ext: subtype === 'webm' ? 'webm' : 'mp4',
          mimeType: subtype === 'webm' ? 'video/webm' : 'video/mp4',
          b64: m[2]
        };
      }
      const m = trimmed.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i);
      if (!m) return null;
      const subtype = m[1].toLowerCase();
      const ext = subtype === 'jpeg' || subtype === 'jpg' ? 'jpg' : subtype;
      const mimeType = ext === 'jpg' ? 'image/jpeg' : ('image/' + ext);
      return { ext, mimeType, b64: m[2] };
    }

    function reserveAssetPath(slugPart, rolePart, ext) {
      const safeSlug = String(slugPart || 'haber').replace(/[^a-z0-9-]/g, '-').slice(0, 64).replace(/-+$/g, '') || 'haber';
      let candidate = `assets/${safeSlug}-${rolePart}.${ext}`;
      let counter = 2;
      while (usedAssetPaths.has(candidate)) {
        candidate = `assets/${safeSlug}-${rolePart}-${counter}.${ext}`;
        counter += 1;
      }
      usedAssetPaths.add(candidate);
      return candidate;
    }

    newsPages.forEach(entry => {
      const item = entry && entry.newsItem;
      if (!item || typeof item !== 'object') return;

      if (item.previewImage && typeof item.previewImage === 'object' && item.previewImage.src) {
        const parsed = parseMediaDataUri(item.previewImage.src, 'image');
        if (parsed) {
          const assetPath = reserveAssetPath(entry.slug, 'onizleme', parsed.ext);
          files.push({
            path: assetPath,
            content: parsed.b64,
            encoding: 'base64',
            mimeType: parsed.mimeType
          });
          previewSrcMap.set(item, assetPath);
        } else if (/^assets\/[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.(?:png|jpe?g|webp|gif)$/i.test(item.previewImage.src)) {
          previewSrcMap.set(item, item.previewImage.src);
        }
      }

      if (Array.isArray(item.images)) {
        item.images.forEach((img, iIdx) => {
          if (!img || typeof img !== 'object' || !img.src) return;
          const parsed = parseMediaDataUri(img.src, 'image');
          if (parsed) {
            const assetPath = reserveAssetPath(entry.slug, `gorsel-${iIdx + 1}`, parsed.ext);
            files.push({
              path: assetPath,
              content: parsed.b64,
              encoding: 'base64',
              mimeType: parsed.mimeType
            });
            imageSrcMap.set(img, assetPath);
          } else if (/^assets\/[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.(?:png|jpe?g|webp|gif)$/i.test(img.src)) {
            imageSrcMap.set(img, img.src);
          }
        });
      }

      if (Array.isArray(item.videos)) {
        item.videos.forEach((vid, vIdx) => {
          if (!vid || typeof vid !== 'object' || !vid.src) return;
          const parsed = parseMediaDataUri(vid.src, 'video');
          if (parsed) {
            const assetPath = reserveAssetPath(entry.slug, `video-${vIdx + 1}`, parsed.ext);
            files.push({
              path: assetPath,
              content: parsed.b64,
              encoding: 'base64',
              mimeType: parsed.mimeType
            });
            videoSrcMap.set(vid, { src: assetPath, mimeType: parsed.mimeType });
          } else if (/^assets\/[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.(?:mp4|webm)$/i.test(vid.src)) {
            const mimeType = vid.src.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4';
            videoSrcMap.set(vid, { src: vid.src, mimeType });
          }
        });
      }
    });

    return {
      files,
      previewSrcMap,
      imageSrcMap,
      videoSrcMap,
      usedAssetPaths
    };
  }

  function computePdfContentHash8(b64) {
    const clean = String(b64 || '');
    if (KS.zip && typeof KS.zip.computeCrc32 === 'function') {
      try {
        const bytes = (KS.assets && typeof KS.assets.base64ToUint8Array === 'function')
          ? KS.assets.base64ToUint8Array(clean)
          : Uint8Array.from(atob(clean), c => c.charCodeAt(0));
        return (KS.zip.computeCrc32(bytes) >>> 0).toString(16).padStart(8, '0');
      } catch (e) {}
    }
    let h = 0x811c9dc5;
    for (let i = 0; i < clean.length; i++) {
      h ^= clean.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  /**
   * Kamusal dosyalara eklenen yerel PDF kaynakça belgelerini (`data:application/pdf;base64,...`)
   * Cloudflare Cache `immutable` uyumlu içerik-hash'li `assets/<slug>-belge-<n>-<hash8>.pdf`
   * statik ikili dosyalarına dönüştürmek üzere deterministik dışa aktarım planı üretir.
   * @param {Object} [state] - Editör durum nesnesi
   * @param {Object} [routeTable] - Önceden çözümlenmiş rota tablosu
   * @param {Set<string>} [seedUsedPaths] - Çakışma kontrolü için önceden ayrılmış varlık yolları
   * @returns {{files: Array, pdfSrcMap: Map}}
   */
  function collectDossierPdfAssets(state, routeTable, seedUsedPaths) {
    const st = state || KS.state || {};
    const table = routeTable || buildSiteRouteTable(st);
    const dossierPages = Array.isArray(table.dossierPages) ? table.dossierPages : [];
    const files = [];
    const pdfSrcMap = new Map();
    const usedAssetPaths = new Set(seedUsedPaths || [
      'assets/site.css',
      'assets/logo.png',
      'assets/logo.webp',
      'assets/favicon.ico',
      'assets/favicon-16x16.png',
      'assets/favicon-32x32.png',
      'assets/favicon-48x48.png',
      'assets/apple-touch-icon.png',
      'assets/og-card.svg'
    ]);

    function reservePdfAssetPath(slugPart, docIdx, hash8) {
      const safeSlug = String(slugPart || 'dosya').replace(/[^a-z0-9-]/g, '-').slice(0, 56).replace(/-+$/g, '') || 'dosya';
      let candidate = `assets/${safeSlug}-belge-${docIdx + 1}-${hash8}.pdf`;
      let counter = 2;
      while (usedAssetPaths.has(candidate)) {
        candidate = `assets/${safeSlug}-belge-${docIdx + 1}-${hash8}-${counter}.pdf`;
        counter += 1;
      }
      usedAssetPaths.add(candidate);
      return candidate;
    }

    dossierPages.forEach(entry => {
      const d = entry && entry.dossier;
      if (!d || !Array.isArray(d.pdfDocuments)) return;
      d.pdfDocuments.forEach((doc, docIdx) => {
        if (!doc || typeof doc !== 'object') return;
        const srcKind = doc.sourceKind || (doc.pdfSrc ? 'local' : 'url');
        if (srcKind !== 'local' || typeof doc.pdfSrc !== 'string') return;
        const trimmed = doc.pdfSrc.trim();
        const m = trimmed.match(/^data:application\/pdf;base64,([A-Za-z0-9+/=]+)$/i);
        if (m) {
          const hash8 = computePdfContentHash8(m[1]);
          const assetPath = reservePdfAssetPath(entry.slug, docIdx, hash8);
          files.push({
            path: assetPath,
            content: m[1],
            encoding: 'base64',
            mimeType: 'application/pdf'
          });
          pdfSrcMap.set(doc, assetPath);
        } else if (/^assets\/[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.pdf$/i.test(trimmed)) {
          usedAssetPaths.add(trimmed);
          pdfSrcMap.set(doc, trimmed);
        }
      });
    });

    return {
      files,
      pdfSrcMap,
      usedAssetPaths
    };
  }

  /**
   * Kamusal dosyaların "Dosya Kapsamı" bölümüne eklenen yerel görselleri
   * (`data:image/*;base64,...`) içerik-hash'li `assets/<slug>-kapsam-<n>-<hash8>.<ext>`
   * statik ikili dosyalarına dönüştürmek üzere dışa aktarım planı üretir.
   * @param {Object} [state] - Editör durum nesnesi
   * @param {Object} [routeTable] - Önceden çözümlenmiş rota tablosu
   * @param {Set<string>} [seedUsedPaths] - Çakışma kontrolü için önceden ayrılmış varlık yolları
   * @returns {{files: Array, imageSrcMap: Map, imageMimeMap: Map, usedAssetPaths: Set<string>}}
   */
  function collectDossierScopeMediaAssets(state, routeTable, seedUsedPaths) {
    const st = state || KS.state || {};
    const table = routeTable || buildSiteRouteTable(st);
    const dossierPages = Array.isArray(table.dossierPages) ? table.dossierPages : [];
    const files = [];
    const imageSrcMap = new Map();
    const imageMimeMap = new Map();
    const usedAssetPaths = new Set(seedUsedPaths || [
      'assets/site.css',
      'assets/logo.png',
      'assets/logo.webp',
      'assets/favicon.ico',
      'assets/favicon-16x16.png',
      'assets/favicon-32x32.png',
      'assets/favicon-48x48.png',
      'assets/apple-touch-icon.png',
      'assets/og-card.svg'
    ]);

    function reserveScopeAssetPath(slugPart, imgIdx, hash8, ext) {
      const safeSlug = String(slugPart || 'dosya').replace(/[^a-z0-9-]/g, '-').slice(0, 56).replace(/-+$/g, '') || 'dosya';
      let candidate = `assets/${safeSlug}-kapsam-${imgIdx + 1}-${hash8}.${ext}`;
      let counter = 2;
      while (usedAssetPaths.has(candidate)) {
        candidate = `assets/${safeSlug}-kapsam-${imgIdx + 1}-${hash8}-${counter}.${ext}`;
        counter += 1;
      }
      usedAssetPaths.add(candidate);
      return candidate;
    }

    dossierPages.forEach(entry => {
      const d = entry && entry.dossier;
      if (!d || !Array.isArray(d.scopeImages)) return;
      d.scopeImages.forEach((img, imgIdx) => {
        if (!img || typeof img !== 'object' || typeof img.src !== 'string') return;
        const trimmed = img.src.trim();
        const m = trimmed.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i);
        if (m) {
          const subtype = m[1].toLowerCase();
          const ext = (subtype === 'jpeg' || subtype === 'jpg') ? 'jpg' : subtype;
          const mimeType = ext === 'jpg' ? 'image/jpeg' : ('image/' + ext);
          const hash8 = computePdfContentHash8(m[2]);
          const assetPath = reserveScopeAssetPath(entry.slug, imgIdx, hash8, ext);
          files.push({
            path: assetPath,
            content: m[2],
            encoding: 'base64',
            mimeType
          });
          imageSrcMap.set(img, assetPath);
          imageMimeMap.set(img, mimeType);
        } else if (/^assets\/[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.(?:png|jpe?g|webp|gif)$/i.test(trimmed)) {
          const extMatch = trimmed.toLowerCase().match(/\.([a-z0-9]+)$/);
          const ext = extMatch ? extMatch[1] : 'png';
          const mimeType = (ext === 'jpg' || ext === 'jpeg') ? 'image/jpeg' : ('image/' + ext);
          usedAssetPaths.add(trimmed);
          imageSrcMap.set(img, trimmed);
          imageMimeMap.set(img, mimeType);
        }
      });
    });

    return {
      files,
      imageSrcMap,
      imageMimeMap,
      usedAssetPaths
    };
  }

  /**
   * Kamusal dosyaların kategori ve durum tonu süzgeci için hem CSS3 kurallarının
   * hem HTML5 arşiv bileşenlerinin paylaşacağı deterministik filtre modelini üretir.
   *
   * [TESPİT EDİLEN SÜRÜM: V4.0.0] -> [DÜZELTİLEN SÜRÜM: V5.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: `kamusal-dosyalar.html` arşivindeki kategori ve arama filtrelemesi istemci JS koduna (`assets/site.js`) bağımlıydı.
   * (b) Uygulanan Çözüm: Saf CSS3 `:has()` seçicileri ve HTML5 radyo/disclosure kontrollerinin birebir aynı kimlik ve sayaçları paylaşması için `buildDossierFilterModel` eklendi.
   * @param {Array<Object>} [dossiers] - Dosya nesneleri dizisi
   * @returns {{total: number, categories: Array<Object>, tones: Array<Object>, dossierMetaByIndex: Array<Object>, byDossier: Map, pairCounts: Map}} Filtre modeli
   */
  function buildDossierFilterModel(dossiers) {
    const list = (Array.isArray(dossiers) ? dossiers : []).filter(d => d && typeof d === 'object');
    const categoryMap = new Map();
    const toneCounts = new Map();
    const pairCounts = new Map();
    const dossierMetaByIndex = [];
    const byDossier = new Map();

    list.forEach((d, idx) => {
      const displayCat = normalizeSingleWordCategory(d.category);
      const catKey = toTrLower(displayCat);
      let catEntry = categoryMap.get(catKey);
      if (!catEntry) {
        catEntry = {
          id: 'cat-' + (categoryMap.size + 1),
          key: catKey,
          label: displayCat,
          count: 0
        };
        categoryMap.set(catKey, catEntry);
      }
      catEntry.count += 1;

      const tone = sanitizeStatusTone(d.statusTone);
      toneCounts.set(tone, (toneCounts.get(tone) || 0) + 1);

      const pairKey = catEntry.id + '|' + tone;
      pairCounts.set(pairKey, (pairCounts.get(pairKey) || 0) + 1);

      const meta = {
        index: idx,
        catId: catEntry.id,
        catLabel: catEntry.label,
        tone: tone
      };
      dossierMetaByIndex.push(meta);
      byDossier.set(d, meta);
    });

    const categories = Array.from(categoryMap.values());
    const tones = [];
    CANONICAL_TONE_ORDER.forEach(tone => {
      const count = toneCounts.get(tone) || 0;
      if (count > 0) {
        tones.push({
          tone: tone,
          label: STATUS_TONE_LABELS[tone] || tone,
          count: count
        });
      }
    });

    return {
      total: list.length,
      categories,
      tones,
      dossierMetaByIndex,
      byDossier,
      pairCounts
    };
  }

  KS.generator.normalizeSiteDomain = normalizeSiteDomain;
  KS.generator.normalizeTurkishSlug = normalizeTurkishSlug;
  KS.generator.buildSiteRouteTable = buildSiteRouteTable;
  KS.generator.collectNewsMediaAssets = collectNewsMediaAssets;
  KS.generator.collectDossierPdfAssets = collectDossierPdfAssets;
  KS.generator.collectDossierScopeMediaAssets = collectDossierScopeMediaAssets;
  KS.generator.buildDossierFilterModel = buildDossierFilterModel;
});
