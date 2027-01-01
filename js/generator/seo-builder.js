/**
 * @fileoverview Her HTML5 sayfası için Karapürçek Mahallesi yerel kimliğini yansıtan
 * özgün `<title>`, `<meta name="description">`, `robots`, `canonical`, Türkçe Open Graph,
 * Twitter Card etiketlerini ve sıfır-JS Schema.org HTML5 Microdata işaretlemesini üretir.
 *
 * ÖNEMLİ PARSER KURALI: Bu dosyadaki şablon dizgileri içinde asla kaçırılmamış
 * ters tırnak (backtick) veya ham kapanış script etiketi kullanmayın.
 */
window.KarapurcekStudio.registerModule('generator/seo-builder', function (KS) {
  'use strict';

  const {
    escapeHtml,
    sanitizeExternalUrl,
    sanitizePublicRepoUrl,
    toTrLower,
    normalizeSingleWordCategory,
    getActiveItems,
    getIsoDateString,
    parseTurkishDateToIso,
    getValidTimelineEntries
  } = KS.utils;

  /**
   * Verilen metin içinde `maxLen` sınırını aşmayan ve noktalama ile biten
   * tam bir cümle (veya metnin tamamı sığıyorsa metnin kendisi) varsa döndürür.
   *
   * [TESPİT EDİLEN SÜRÜM: V6.3.0] -> [DÜZELTİLEN SÜRÜM: V6.3.1]
   * (a) Hata ve Gerçek Hayat Etkisi: `trimSeoDescription` uzun `heroLead`/`platformSummary`/`summary` metinlerini 160 karakter sınırında kelime ortası/yan tümce sonunda keserek `<head>` içindeki `<meta name="description">`, `og:description`, `twitter:description` ve Microdata `description` etiketlerinde yarıda kalmış anlamsız cümleler üretiyordu.
   * (b) Uygulanan Çözüm: Cümle sınırı duyarlı `findCompleteSentenceWithin` ve `selectCompleteSeoDescription` eklendi; tek cümlesi `maxLen` sınırını aşan otomatik özetlerde yarıda kesme yerine tam ve yerel SEO odaklı yedek açıklamaya geçildi.
   * @param {*} rawText - Kaynak açıklama metni
   * @param {number} [maxLen=160] - Azami karakter sınırı
   * @returns {string} Sınır içinde tam cümle veya boş dize
   */
  const TURKISH_NON_TERMINAL_ABBREVS = new Set([
    'vb', 'vs', 'orn', 'örn', 'bkz', 'dr', 'prof', 'doc', 'doç', 'av',
    'cad', 'mah', 'sok', 'sk', 'bulv', 'blv', 'no', 'apt', 'tel', 'm', 'md', 'yy', 'st'
  ]);

  function normalizeSeoSourceText(rawText) {
    const raw = String(rawText || '');
    const plain = (KS.generator && typeof KS.generator.stripInlineBoldMarkers === 'function')
      ? KS.generator.stripInlineBoldMarkers(raw)
      : raw;
    return plain.replace(/\s+/g, ' ').trim();
  }

  function isNonSentencePeriod(text, dotIdx) {
    if (text.charAt(dotIdx) !== '.') return false;
    const before = text.slice(0, dotIdx);
    const after = text.slice(dotIdx + 1);
    // Türkçe sıra sayıları ("397. Cadde", "74. madde", "1. Etap") cümle sonu değildir
    if (/\d$/.test(before) && /^\s+[A-Za-z\u00C0-\u024F]/.test(after)) {
      return true;
    }
    const wordMatch = before.match(/(?:^|[\s([{"'“‘-])([A-Za-z\u00C0-\u024F]{1,6})$/);
    if (wordMatch && TURKISH_NON_TERMINAL_ABBREVS.has(toTrLower(wordMatch[1]))) {
      return true;
    }
    return false;
  }

  /* [TESPİT EDİLEN SÜRÜM: V9.28.2] -> [DÜZELTİLEN SÜRÜM: V9.29.0]
   * [HATA NEDENİ] `findCompleteSentenceWithin` rakam sonrası Türkçe sıra sayılarını
   * (`397. Cadde`, `74. madde`) ve kısaltmaları (`vb.`, `Cad.`, `No.`) cümle sonu sanarak
   * `<meta name="description">` içeriğini cümle ortasında kesiyor; ayrıca `**kalın**`
   * işaretleyicilerini temizlemiyordu.
   * [ÇÖZÜM VE ÖNLEM] `normalizeSeoSourceText` + `isNonSentencePeriod` eklendi; sıra sayısı
   * ve kısaltma noktaları cümle sonu olarak değerlendirilmez. */
  function findCompleteSentenceWithin(rawText, maxLen = 160) {
    const clean = normalizeSeoSourceText(rawText);
    if (!clean) return '';
    if (clean.length <= maxLen) return clean;
    const withinLimit = clean.slice(0, maxLen);
    const minLen = Math.floor(maxLen * 0.45);
    let bestEnd = -1;
    const regex = /[.!?](?=\s|$)/g;
    let match;
    while ((match = regex.exec(withinLimit)) !== null) {
      const idx = match.index;
      if (isNonSentencePeriod(clean, idx)) {
        continue;
      }
      if (idx + 1 >= minLen) {
        bestEnd = idx + 1;
      }
    }
    return bestEnd > 0 ? withinLimit.slice(0, bestEnd).trim() : '';
  }

  /**
   * SEO meta açıklaması için metni boşluklardan arındırır; mümkünse cümle sınırında,
   * değilse kelime sınırında kısaltır.
   * @param {*} rawText - Kaynak açıklama metni
   * @param {number} [maxLen=160] - Azami karakter sınırı
   * @returns {string} Temizlenmiş açıklama
   */
  function trimSeoDescription(rawText, maxLen = 160) {
    const clean = normalizeSeoSourceText(rawText);
    if (!clean) return '';
    const completeSentence = findCompleteSentenceWithin(clean, maxLen);
    if (completeSentence) return completeSentence;
    const sliced = clean.slice(0, maxLen).trim();
    const lastSpace = sliced.lastIndexOf(' ');
    const cut = (lastSpace >= Math.floor(maxLen * 0.55)) ? sliced.slice(0, lastSpace) : sliced;
    return cut.replace(/[,;:\-–—]+$/g, '').trim();
  }

  /**
   * Aday açıklama dizisinden `maxLen` içinde tam cümle oluşturan ilk metni seçer;
   * özel kullanıcı girdisi varsa onu korur, aksi halde tam `fallbackText` döndürür.
   * @param {string} explicitSeoText - Kullanıcının girdiği özel SEO açıklaması
   * @param {Array<string>} autoCandidates - Otomatik türetim adayları (`summary`, `heroLead` vb.)
   * @param {string} fallbackText - Tam cümleli yerel SEO yedek açıklaması
   * @param {number} [maxLen=160] - Azami karakter sınırı
   * @returns {string} Dilbilgisel olarak tam SEO açıklaması
   */
  function selectCompleteSeoDescription(explicitSeoText, autoCandidates, fallbackText, maxLen = 160) {
    const explicit = normalizeSeoSourceText(explicitSeoText);
    if (explicit) {
      return trimSeoDescription(explicit, maxLen);
    }
    const candidates = Array.isArray(autoCandidates) ? autoCandidates : [];
    for (let i = 0; i < candidates.length; i++) {
      const complete = findCompleteSentenceWithin(candidates[i], maxLen);
      if (complete) return complete;
    }
    return trimSeoDescription(fallbackText, maxLen);
  }

  /**
   * Çoklu alan adı ve başka mahalle uyarlamaları için site coğrafi bağlamını çözümler.
   * @param {Object} [site] - `state.site` nesnesi
   * @returns {{placeName: string, district: string, city: string, country: string, countryCode: string, fullPlaceLabel: string}}
   */
  function resolveGeoContext(site) {
    const s = (site && typeof site === 'object') ? site : {};
    const placeName = String(s.geoPlaceName || '').replace(/\s+/g, ' ').trim() || 'Karapürçek Mahallesi';
    const district = String(s.geoDistrict || '').replace(/\s+/g, ' ').trim() || 'Altındağ';
    const city = String(s.geoCity || '').replace(/\s+/g, ' ').trim() || 'Ankara';
    const country = String(s.geoCountry || '').replace(/\s+/g, ' ').trim() || 'Türkiye';
    const rawCode = String(s.geoCountryCode || '').replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 2);
    const countryCode = rawCode || 'TR';
    const fullPlaceLabel = [city, district, placeName].filter(Boolean).join(' ');
    return { placeName, district, city, country, countryCode, fullPlaceLabel };
  }

  /**
   * Alt sayfa başlığında yerel site adı yoksa sonuna `| <siteName>` ekini tutarlı biçimde ekler.
   *
   * [TESPİT EDİLEN SÜRÜM: V5.0.0] -> [DÜZELTİLEN SÜRÜM: V6.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Ana sayfa `<title>` değeri "Karapürçek Mahallesi — Kamusal Dosya ve Takip Platformu" olarak üretiliyor ve dosya başlığında "Karapürçek" kelimesi geçtiğinde alt sayfa başlıkları `| Karapürçek Mahallesi` son ekini almıyordu.
   * (b) Uygulanan Çözüm: Ana sayfa `<title>`, `og:title` ve `twitter:title` varsayılanı kesin olarak `Karapürçek Mahallesi` yapıldı; alt sayfalarda tam `Karapürçek Mahallesi` eşleşmesi yoksa `| Karapürçek Mahallesi` soneki uygulandı.
   * @param {*} titleText - Ham sayfa başlığı
   * @param {string} [siteName='Karapürçek Mahallesi'] - Yerel site adı
   * @returns {string} Yerel kimlikli alt sayfa başlığı
   */
  function ensureSubpageLocalTitle(titleText, siteName = 'Karapürçek Mahallesi') {
    const localSiteName = String(siteName || '').replace(/\s+/g, ' ').trim() || 'Karapürçek Mahallesi';
    const clean = String(titleText || '').replace(/\s+/g, ' ').trim() || localSiteName;
    const lowered = toTrLower(clean);
    const targetLower = toTrLower(localSiteName);
    const asciiTarget = (KS.generator && typeof KS.generator.normalizeTurkishSlug === 'function')
      ? KS.generator.normalizeTurkishSlug(localSiteName, '').replace(/-/g, ' ')
      : '';
    if (
      (targetLower && lowered.indexOf(targetLower) !== -1) ||
      (asciiTarget && lowered.indexOf(asciiTarget) !== -1)
    ) {
      return clean;
    }
    return `${clean} | ${localSiteName}`;
  }

  /**
   * Dosya listesi içindeki en güncel geçerli ISO tarihini (`YYYY-AA-GG`) döndürür.
   * @param {Array<Object>} dossiers - Dosyalar listesi
   * @returns {string} En güncel ISO tarih veya bugünün ISO tarihi
   */
  function resolveLatestIsoDate(dossiers, activities) {
    const activeDossiers = typeof getActiveItems === 'function'
      ? getActiveItems(dossiers)
      : (Array.isArray(dossiers) ? dossiers.filter(d => d && typeof d === 'object' && d.suspended !== true) : []);
    const activeActivities = typeof getActiveItems === 'function'
      ? getActiveItems(activities)
      : (Array.isArray(activities) ? activities.filter(a => a && typeof a === 'object' && a.suspended !== true) : []);
    if (KS.utils && typeof KS.utils.computeOpenRecordSummary === 'function') {
      const summary = KS.utils.computeOpenRecordSummary({ dossiers: activeDossiers, activities: activeActivities });
      if (summary && summary.lastUpdatedIso) {
        return summary.lastUpdatedIso;
      }
    }
    let newest = '';
    activeDossiers.forEach(d => {
      const upd = parseTurkishDateToIso(d.updatedAt);
      const pub = parseTurkishDateToIso(d.publishedAt);
      if (upd && upd > newest) newest = upd;
      if (pub && pub > newest) newest = pub;
    });
    return newest || getIsoDateString(new Date());
  }

  /**
   * Verilen sayfa kaydı için özgün SEO başlık, açıklama, kanonik URL, Open Graph
   * ve sitemap meta verilerini hesaplar.
   * @param {Object} state - Güncel editör durum nesnesi
   * @param {Object} pageEntry - `buildSiteRouteTable` sayfa girdisi
   * @param {Object} routeTable - Tam site rota tablosu
   * @returns {Object} Sayfa SEO meta nesnesi
   */
  function resolvePageSeoMeta(state, pageEntry, routeTable) {
    const st = state || KS.state || {};
    const site = st.site || {};
    const about = st.about || {};
    const geo = resolveGeoContext(site);
    const dossiers = typeof getActiveItems === 'function'
      ? getActiveItems(st.dossiers)
      : (Array.isArray(st.dossiers) ? st.dossiers.filter(d => d && d.suspended !== true) : []);
    const latestIso = resolveLatestIsoDate(dossiers, st.activities);
    const baseUrl = routeTable.baseUrl;
    const ogImageUrl = baseUrl + '/assets/og-card.svg';
    const siteName = String(site.title || '').replace(/\s+/g, ' ').trim() || geo.placeName;
    const navOverview = String(site.navOverviewLabel || 'Dosya Masası').trim() || 'Dosya Masası';
    const navDossiers = String(site.navDossiersLabel || 'Kamusal Dosyalar').trim() || 'Kamusal Dosyalar';
    const navActivities = String(site.navActivitiesLabel || 'Etkinlikler').trim() || 'Etkinlikler';
    const navNews = String(site.navNewsLabel || 'Haberler').trim() || 'Haberler';
    const navAbout = String(site.navAboutLabel || 'Hakkında').trim() || 'Hakkında';
    const navContact = String(site.navContactLabel || 'İletişim').trim() || 'İletişim';

    if (pageEntry.kind === 'dossiers') {
      const customTitle = String(site.dossiersSeoTitle || '').trim();
      const title = ensureSubpageLocalTitle(customTitle || navDossiers, siteName);
      const fallbackDesc = `${geo.fullPlaceLabel} kalıcı kent dosyaları (${dossiers.length} aktif kayıt): doğrulanabilir veriler, çözüm önerileri ve kurumsal takip arşivi.`;
      const description = selectCompleteSeoDescription(site.dossiersSeoDescription, [], fallbackDesc);
      return {
        id: pageEntry.id,
        kind: pageEntry.kind,
        filename: pageEntry.filename,
        label: navDossiers,
        siteName,
        title,
        description,
        canonicalUrl: pageEntry.canonicalUrl,
        ogType: 'website',
        ogImageUrl,
        ogImageAlt: `${siteName} — ${navDossiers}`,
        lastmod: latestIso,
        changefreq: 'weekly',
        priority: '0.9'
      };
    }

    if (pageEntry.kind === 'activities') {
      const activities = typeof getActiveItems === 'function'
        ? getActiveItems(st.activities)
        : (Array.isArray(st.activities) ? st.activities.filter(a => a && a.suspended !== true) : []);
      const customTitle = String(site.activitiesSeoTitle || '').trim();
      const title = ensureSubpageLocalTitle(customTitle || 'Yerel Yurttaş Aktiviteleri', siteName);
      const fallbackDesc = `${geo.fullPlaceLabel} açık katılımlı yerel yurttaş aktiviteleri, otobüs saha gözlemleri ve ortak dilekçe çalışmaları (${activities.length} kayıt).`;
      const description = selectCompleteSeoDescription(site.activitiesSeoDescription, [], fallbackDesc);
      return {
        id: pageEntry.id,
        kind: pageEntry.kind,
        filename: pageEntry.filename,
        label: navActivities,
        siteName,
        title,
        description,
        canonicalUrl: pageEntry.canonicalUrl,
        ogType: 'website',
        ogImageUrl,
        ogImageAlt: `${siteName} — Yerel Yurttaş Aktiviteleri`,
        lastmod: latestIso,
        changefreq: 'weekly',
        priority: '0.85'
      };
    }

    if (pageEntry.kind === 'activity') {
      const act = pageEntry.activity || {};
      const actTitle = String(act.title || 'Yerel Yurttaş Aktivitesi').trim() || 'Yerel Yurttaş Aktivitesi';
      const customTitle = String(act.seoTitle || '').trim();
      const title = ensureSubpageLocalTitle(customTitle || actTitle, siteName);
      const fallbackDesc = `${geo.fullPlaceLabel} ${actTitle}: yurttaş katılımı, somut eylem adımları ve açık kamusal takip.`;
      const description = selectCompleteSeoDescription(act.seoDescription, [act.summary, act.purpose], fallbackDesc);
      const publishedTime = parseTurkishDateToIso(act.date) || latestIso;
      const modifiedTime = parseTurkishDateToIso(act.updatedAt) || publishedTime;
      const articleSection = normalizeSingleWordCategory(act.category || 'Yurttaş');
      return {
        id: pageEntry.id,
        kind: pageEntry.kind,
        filename: pageEntry.filename,
        label: actTitle,
        siteName,
        title,
        description,
        canonicalUrl: pageEntry.canonicalUrl,
        ogType: 'article',
        ogImageUrl,
        ogImageAlt: title,
        publishedTime,
        modifiedTime,
        articleSection,
        lastmod: modifiedTime,
        changefreq: 'weekly',
        priority: '0.8'
      };
    }

    if (pageEntry.kind === 'petition-draft') {
      const act = pageEntry.activity || {};
      const draft = pageEntry.petitionDraft || {};
      const draftTitle = String(draft.title || 'Hazır Dilekçe').trim() || 'Hazır Dilekçe';
      const customTitle = String(draft.seoTitle || '').trim();
      const title = ensureSubpageLocalTitle(customTitle || `${draftTitle} — Hazır Dilekçe`, siteName);
      const draftTitleLower = toTrLower(draftTitle);
      const placeLower = toTrLower(geo.placeName);
      const geoPrefix = (placeLower && draftTitleLower.indexOf(placeLower) !== -1)
        ? `${geo.city} ${geo.district}`
        : geo.fullPlaceLabel;
      const detailedFallback = `${geoPrefix} ${draftTitle}: kopyalanabilir hazır dilekçe taslağı ve resmî kurum başvuru yönlendirmesi.`;
      const compactFallback = `${geo.fullPlaceLabel} için kopyalanabilir hazır dilekçe taslağı, karakter sayımı ve resmî kurum başvuru yönlendirmesi.`;
      const fallbackDesc = detailedFallback.length <= 160 ? detailedFallback : compactFallback;
      /* [TESPİT EDİLEN SÜRÜM: V9.28.2] -> [DÜZELTİLEN SÜRÜM: V9.29.0]
       * [HATA NEDENİ] `draft.summary` 160 karakteri aştığında `act.summary` ebeveyn özetine düşülmesi,
       * alt sayfada ilgisiz/küçük harfle başlayan yarım özetlerin meta açıklamasına basılmasına; uzun
       * başlıklarda ise `geo.fullPlaceLabel` + başlık birleşiminin 160 karakterde yarıda kesilmesine yol açıyordu.
       * [ÇÖZÜM VE ÖNLEM] Yalnızca `draft.summary` aday alınır; sığmazsa 160 karakter içinde tam cümle
       * garantili yerel SEO yedeği seçilir ve `geo.placeName` yinelenmez. */
      const description = selectCompleteSeoDescription(draft.seoDescription, [draft.summary], fallbackDesc);
      const publishedTime = parseTurkishDateToIso(act.date) || latestIso;
      const modifiedTime = parseTurkishDateToIso(act.updatedAt) || publishedTime;
      const articleSection = normalizeSingleWordCategory(act.category || 'Başvuru');
      return {
        id: pageEntry.id,
        kind: pageEntry.kind,
        filename: pageEntry.filename,
        label: draftTitle,
        siteName,
        title,
        description,
        canonicalUrl: pageEntry.canonicalUrl,
        ogType: 'article',
        ogImageUrl,
        ogImageAlt: title,
        publishedTime,
        modifiedTime,
        articleSection,
        lastmod: modifiedTime,
        changefreq: 'weekly',
        priority: '0.78'
      };
    }

    if (pageEntry.kind === 'news') {
      const newsList = typeof getActiveItems === 'function'
        ? getActiveItems(st.news)
        : (Array.isArray(st.news) ? st.news.filter(n => n && n.suspended !== true) : []);
      const customTitle = String(site.newsSeoTitle || '').trim();
      const title = ensureSubpageLocalTitle(customTitle || navNews, siteName);
      const fallbackDesc = `${geo.fullPlaceLabel} haberleri: güncel gelişmeler, duyurular, saha gözlemleri, yurttaş etkinlikleri ve şeffaf mahalle haberleri (${newsList.length} kayıt).`;
      const description = selectCompleteSeoDescription(site.newsSeoDescription, [], fallbackDesc);
      let newsLastmod = '';
      newsList.forEach(item => {
        if (!item || typeof item !== 'object') return;
        const dIso = parseTurkishDateToIso(item.updatedAt) || parseTurkishDateToIso(item.date);
        if (dIso && dIso > newsLastmod) newsLastmod = dIso;
      });
      return {
        id: pageEntry.id,
        kind: pageEntry.kind,
        filename: pageEntry.filename,
        label: navNews,
        siteName,
        title,
        description,
        canonicalUrl: pageEntry.canonicalUrl,
        ogType: 'website',
        ogImageUrl,
        ogImageAlt: `${siteName} — ${navNews}`,
        lastmod: newsLastmod || latestIso,
        changefreq: 'daily',
        priority: '0.85'
      };
    }

    if (pageEntry.kind === 'news-item') {
      const item = pageEntry.newsItem || {};
      const newsTitle = String(item.title || 'Mahalle Haberi').trim() || 'Mahalle Haberi';
      const customTitle = String(item.seoTitle || '').trim();
      const title = ensureSubpageLocalTitle(customTitle || newsTitle, siteName);
      const fallbackDesc = `${geo.fullPlaceLabel} mahalle haberi: ${newsTitle}.`;
      const description = selectCompleteSeoDescription(item.seoDescription, [item.summary], fallbackDesc);
      const publishedTime = parseTurkishDateToIso(item.date) || latestIso;
      const modifiedTime = parseTurkishDateToIso(item.updatedAt) || publishedTime;
      let itemOgImage = ogImageUrl;
      let itemOgWidth = '1200';
      let itemOgHeight = '630';
      let itemOgAlt = title;
      if (typeof KS.generator.collectNewsMediaAssets === 'function') {
        const mediaPlan = KS.generator.collectNewsMediaAssets(st, routeTable);
        const exportedPreview = mediaPlan.previewSrcMap.get(item);
        const firstImgObj = Array.isArray(item.images) && item.images.length ? item.images[0] : null;
        const exportedFirstImg = firstImgObj ? mediaPlan.imageSrcMap.get(firstImgObj) : '';
        if (exportedPreview) {
          itemOgImage = baseUrl + '/' + exportedPreview;
          if (item.previewImage && item.previewImage.width && item.previewImage.height) {
            itemOgWidth = String(item.previewImage.width);
            itemOgHeight = String(item.previewImage.height);
          }
          if (item.previewImage && item.previewImage.alt) {
            itemOgAlt = item.previewImage.alt;
          }
        } else if (exportedFirstImg) {
          itemOgImage = baseUrl + '/' + exportedFirstImg;
          if (firstImgObj.width && firstImgObj.height) {
            itemOgWidth = String(firstImgObj.width);
            itemOgHeight = String(firstImgObj.height);
          }
          if (firstImgObj.alt) {
            itemOgAlt = firstImgObj.alt;
          }
        }
      }
      return {
        id: pageEntry.id,
        kind: pageEntry.kind,
        filename: pageEntry.filename,
        label: newsTitle,
        siteName,
        title,
        description,
        canonicalUrl: pageEntry.canonicalUrl,
        ogType: 'article',
        ogImageUrl: itemOgImage,
        ogImageWidth: itemOgWidth,
        ogImageHeight: itemOgHeight,
        ogImageAlt: itemOgAlt,
        publishedTime,
        modifiedTime,
        articleSection: navNews,
        lastmod: modifiedTime,
        changefreq: 'weekly',
        priority: '0.8'
      };
    }

    if (pageEntry.kind === 'about') {
      const aboutHeading = String(about.sectionTitle || navAbout).trim() || navAbout;
      const customTitle = String(about.seoTitle || '').trim();
      const title = ensureSubpageLocalTitle(customTitle || aboutHeading, siteName);
      const fallbackDesc = `${geo.fullPlaceLabel} açık kaynaklı, izleyicisiz, Zero-JS yerel şeffaflık ve kalıcı dosya takip platformu hakkında.`;
      const description = selectCompleteSeoDescription(about.seoDescription, [about.platformSummary, site.heroLead], fallbackDesc);
      return {
        id: pageEntry.id,
        kind: pageEntry.kind,
        filename: pageEntry.filename,
        label: aboutHeading,
        siteName,
        title,
        description,
        canonicalUrl: pageEntry.canonicalUrl,
        ogType: 'website',
        ogImageUrl,
        ogImageAlt: `${geo.fullPlaceLabel} açık kaynaklı, izleyicisiz ve Javascript içermeyen yerel kent arşivi website kimlik kartı.`,
        lastmod: latestIso,
        changefreq: 'monthly',
        priority: '0.6'
      };
    }

    if (pageEntry.kind === 'contact') {
      const contact = (st.contact && typeof st.contact === 'object') ? st.contact : {};
      const contactHeading = String(contact.sectionTitle || navContact).trim() || navContact;
      const customTitle = String(contact.seoTitle || '').trim();
      const title = ensureSubpageLocalTitle(customTitle || contactHeading, siteName);
      const phoneEnabled = contact.phoneEnabled === true;
      const fallbackDesc = phoneEnabled
        ? `${geo.fullPlaceLabel} için fikir, gözlem ve katkılarını paylaş; WhatsApp, Telegram, Signal veya e-posta üzerinden hemen bize ulaş.`
        : `${geo.fullPlaceLabel} için fikir, gözlem ve katkılarını paylaş; e-posta üzerinden doğrudan bize ulaş.`;
      const description = selectCompleteSeoDescription(contact.seoDescription, [contact.lead], fallbackDesc);
      return {
        id: pageEntry.id,
        kind: pageEntry.kind,
        filename: pageEntry.filename,
        label: contactHeading,
        siteName,
        title,
        description,
        canonicalUrl: pageEntry.canonicalUrl,
        ogType: 'website',
        ogImageUrl,
        ogImageAlt: `${siteName} — ${contactHeading}`,
        lastmod: latestIso,
        changefreq: 'monthly',
        priority: '0.7'
      };
    }

    if (pageEntry.kind === 'dossier') {
      const d = pageEntry.dossier || {};
      const dossierTitle = String(d.title || 'Kamusal Dosya').trim() || 'Kamusal Dosya';
      const customTitle = String(d.seoTitle || '').trim();
      const title = ensureSubpageLocalTitle(customTitle || dossierTitle, siteName);
      const hasTimeline = typeof getValidTimelineEntries === 'function'
        ? getValidTimelineEntries(d.timeline).length > 0
        : (Array.isArray(d.timeline) && d.timeline.length > 0);
      const fallbackDesc = hasTimeline
        ? `${geo.fullPlaceLabel} ${dossierTitle}: doğrulanabilir veriler, çözüm önerileri ve kronolojik takip günlüğü.`
        : `${geo.fullPlaceLabel} ${dossierTitle}: doğrulanabilir veriler ve çözüm önerileri arşivi.`;
      const description = selectCompleteSeoDescription(d.seoDescription, [d.summary], fallbackDesc);
      const publishedTime = parseTurkishDateToIso(d.publishedAt) || latestIso;
      const modifiedTime = parseTurkishDateToIso(d.updatedAt) || publishedTime;
      const articleSection = normalizeSingleWordCategory(d.category);
      return {
        id: pageEntry.id,
        kind: pageEntry.kind,
        filename: pageEntry.filename,
        label: dossierTitle,
        siteName,
        title,
        description,
        canonicalUrl: pageEntry.canonicalUrl,
        ogType: 'article',
        ogImageUrl,
        ogImageAlt: title,
        publishedTime,
        modifiedTime,
        articleSection,
        lastmod: modifiedTime,
        changefreq: 'weekly',
        priority: '0.8'
      };
    }

    if (pageEntry.kind === 'not-found') {
      const title = ensureSubpageLocalTitle('Sayfa Bulunamadı (404)', siteName);
      const description = `${geo.fullPlaceLabel} arşivinde aradığınız sayfa bulunamadı; Dosya Masası ve Kamusal Dosyalar dizininden devam edebilirsiniz.`;
      return {
        id: 'not-found',
        kind: 'not-found',
        filename: '404.html',
        label: 'Sayfa Bulunamadı',
        siteName,
        title,
        description,
        canonicalUrl: baseUrl + '/404.html',
        includeCanonical: false,
        robots: 'noindex, follow',
        ogType: 'website',
        ogImageUrl,
        ogImageAlt: `${siteName} — Sayfa Bulunamadı`,
        lastmod: latestIso,
        changefreq: 'monthly',
        priority: '0.1'
      };
    }

    const homeTitle = siteName;
    const homeFallbackDesc = `${geo.fullPlaceLabel} kent sorunları kalıcı dosyaları, doğrulanabilir veriler, çözüm önerileri ve yerel yurttaş aktiviteleri arşivi.`;
    const homeDescription = selectCompleteSeoDescription(site.seoDescription, [site.heroLead, site.manifesto], homeFallbackDesc);
    return {
      id: pageEntry.id,
      kind: 'overview',
      filename: pageEntry.filename,
      label: navOverview,
      siteName,
      title: homeTitle,
      description: homeDescription,
      canonicalUrl: pageEntry.canonicalUrl,
      ogType: 'website',
      ogImageUrl,
      ogImageAlt: homeTitle,
      lastmod: latestIso,
      changefreq: 'weekly',
      priority: '1.0'
    };
  }

  /* [TESPİT EDİLEN SÜRÜM: V4.0.0] -> [DÜZELTİLEN SÜRÜM: V5.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Schema.org yapısal verisi `<script type="application/ld+json">` etiketiyle üretildiğinden statik site çıktısında Zero-JS ilkesini bozuyordu.
   * (b) Uygulanan Çözüm: `buildPageJsonLd` ve tüm `<script>` blokları kaldırıldı; yerine `itemscope`/`itemtype`/`itemprop` tabanlı saf HTML5 Microdata üreticileri kuruldu. */

  /**
   * Sayfa türüne karşılık gelen Schema.org HTML5 Microdata gövde tipini döndürür.
   * @param {Object} pageEntry - Sayfa rota girdisi
   * @returns {'CollectionPage'|'AboutPage'|'ContactPage'|'WebPage'} Schema.org tipi
   */
  function getPageSchemaType(pageEntry) {
    const kind = pageEntry && pageEntry.kind;
    if (kind === 'dossiers' || kind === 'activities' || kind === 'news') return 'CollectionPage';
    if (kind === 'about') return 'AboutPage';
    if (kind === 'contact') return 'ContactPage';
    return 'WebPage';
  }

  /**
   * Karapürçek Mahallesi, Altındağ, Ankara coğrafi hiyerarşisi için `AdministrativeArea` + `Place`
   * + `PostalAddress` HTML5 Microdata bloğu üretir.
   * @param {string} [itemPropName] - Üst şemadaki `itemprop` adı
   * @returns {string} HTML5 Microdata metni
   */
  function buildPlaceMicrodata(itemPropName, site) {
    const geo = resolveGeoContext(site);
    const propAttr = itemPropName ? ` itemprop="${escapeHtml(itemPropName)}"` : '';
    return `<span${propAttr} itemscope itemtype="https://schema.org/AdministrativeArea"><link itemprop="additionalType" href="https://schema.org/Place"><meta itemprop="name" content="${escapeHtml(geo.placeName)}"><meta itemprop="description" content="${escapeHtml(`${geo.city} ili ${geo.district} ilçesine bağlı ${geo.placeName} yerel kamusal takip alanı`)}"><span itemprop="address" itemscope itemtype="https://schema.org/PostalAddress"><meta itemprop="streetAddress" content="${escapeHtml(geo.placeName)}"><meta itemprop="addressLocality" content="${escapeHtml(geo.district)}"><meta itemprop="addressRegion" content="${escapeHtml(geo.city)}"><meta itemprop="addressCountry" content="${escapeHtml(geo.countryCode)}"></span><span itemprop="containedInPlace" itemscope itemtype="https://schema.org/AdministrativeArea"><meta itemprop="name" content="${escapeHtml(geo.district)}"><span itemprop="containedInPlace" itemscope itemtype="https://schema.org/AdministrativeArea"><meta itemprop="name" content="${escapeHtml(geo.city)}"><span itemprop="containedInPlace" itemscope itemtype="https://schema.org/Country"><meta itemprop="name" content="${escapeHtml(geo.country)}"></span></span></span></span>`;
  }

  /**
   * Platform yayıncısı için `Organization` HTML5 Microdata bloğu üretir.
   * @param {Object} state - Editör durum nesnesi
   * @param {Object} routeTable - Tam site rota tablosu
   * @param {Object} seoMeta - `resolvePageSeoMeta` çıktısı
   * @param {string} [itemPropName] - Üst şemadaki `itemprop` adı
   * @returns {string} HTML5 Microdata metni
   */
  function buildOrganizationMicrodata(state, routeTable, seoMeta, itemPropName) {
    const st = state || KS.state || {};
    const site = st.site || {};
    const about = st.about || {};
    const geo = resolveGeoContext(site);
    const baseUrl = routeTable.baseUrl;
    const propAttr = itemPropName ? ` itemprop="${escapeHtml(itemPropName)}"` : '';
    const orgName = String(site.brandName || routeTable.cleanDomain || 'karapurcekmahallesi.org.tr').trim();
    const orgFallback = `${geo.fullPlaceLabel} kent sorunlarını doğrulanabilir veriler ve kamusal hesap verebilirlik ilkesiyle izleyen açık kaynaklı yurttaş platformu.`;
    const orgDesc = selectCompleteSeoDescription(site.seoDescription, [site.heroLead, seoMeta && seoMeta.description], orgFallback, 220);

    const sameAsUrls = [];
    if (about.relatedSites && about.relatedSites.enabled === true) {
      const relUrl = sanitizeExternalUrl(about.relatedSites.url, '');
      if (relUrl) sameAsUrls.push(relUrl);
    }
    if (about.personalBio && about.personalBio.enabled === true) {
      const bioUrl = sanitizeExternalUrl(about.personalBio.url, '');
      if (bioUrl && sameAsUrls.indexOf(bioUrl) === -1) sameAsUrls.push(bioUrl);
    }
    const repoUrl = sanitizePublicRepoUrl(about.sourceCode && about.sourceCode.repoUrl, '');
    if (repoUrl && sameAsUrls.indexOf(repoUrl) === -1) {
      sameAsUrls.push(repoUrl);
    }
    const sameAsLinks = sameAsUrls
      .map(url => `<link itemprop="sameAs" href="${escapeHtml(url)}">`)
      .join('');

    const logoUrl = baseUrl + '/assets/logo.png';
    const logoCaption = `${geo.placeName} Sınır Çizgisi ve Büyüteç Logosu`;

    return `<span${propAttr} itemscope itemtype="https://schema.org/Organization"><meta itemprop="name" content="${escapeHtml(orgName)}"><link itemprop="url" href="${escapeHtml(baseUrl + '/')}"><span itemprop="logo" itemscope itemtype="https://schema.org/ImageObject"><link itemprop="url" href="${escapeHtml(logoUrl)}"><link itemprop="contentUrl" href="${escapeHtml(logoUrl)}"><meta itemprop="width" content="256"><meta itemprop="height" content="256"><meta itemprop="encodingFormat" content="image/png"><meta itemprop="caption" content="${escapeHtml(logoCaption)}"></span><meta itemprop="description" content="${escapeHtml(orgDesc)}">${sameAsLinks}${buildPlaceMicrodata('areaServed', site)}</span>`;
  }

  /**
   * Sayfa gövdesinin başına yerleştirilecek görsel olarak gizli HTML5 Microdata meta bloğunu üretir.
   * @param {Object} state - Editör durum nesnesi
   * @param {Object} pageEntry - Sayfa rota girdisi
   * @param {Object} seoMeta - `resolvePageSeoMeta` çıktısı
   * @param {Object} routeTable - Tam site rota tablosu
   * @returns {string} `.microdata-meta` HTML bloğu
   */
  function buildPageMicrodataBlock(state, pageEntry, seoMeta, routeTable) {
    const st = state || KS.state || {};
    const site = st.site || {};
    const geo = resolveGeoContext(site);
    const baseUrl = routeTable.baseUrl;
    const homeFallbackDesc = `${geo.fullPlaceLabel} kent sorunları kalıcı dosyaları, doğrulanabilir veriler, çözüm önerileri ve yerel yurttaş aktiviteleri arşivi.`;
    const websiteDesc = selectCompleteSeoDescription(site.seoDescription, [site.heroLead, site.manifesto], homeFallbackDesc);

    let extraNodes = '';
    if (pageEntry.kind === 'overview' || pageEntry.kind === 'dossiers' || pageEntry.kind === 'activities' || pageEntry.kind === 'activity' || pageEntry.kind === 'petition-draft' || pageEntry.kind === 'news' || pageEntry.kind === 'news-item' || pageEntry.kind === 'contact') {
      extraNodes = `\n    ${buildPlaceMicrodata('about', site)}`;
    } else if (pageEntry.kind === 'about') {
      extraNodes = `\n    ${buildOrganizationMicrodata(st, routeTable, seoMeta, 'mainEntity')}`;
    }

    return `  <div class="microdata-meta">
    <link itemprop="url" href="${escapeHtml(seoMeta.canonicalUrl)}">
    <meta itemprop="name" content="${escapeHtml(seoMeta.title)}">
    <meta itemprop="description" content="${escapeHtml(seoMeta.description)}">
    <meta itemprop="inLanguage" content="tr-TR">
    <span itemprop="isPartOf" itemscope itemtype="https://schema.org/WebSite"><link itemprop="url" href="${escapeHtml(baseUrl + '/')}"><meta itemprop="name" content="${escapeHtml(seoMeta.siteName)}"><meta itemprop="alternateName" content="${escapeHtml(routeTable.cleanDomain)}"><meta itemprop="description" content="${escapeHtml(websiteDesc)}"><meta itemprop="inLanguage" content="tr-TR">${buildOrganizationMicrodata(st, routeTable, seoMeta, 'publisher')}${buildPlaceMicrodata('about', site)}</span>${extraNodes}
  </div>`;
  }

  /**
   * Mevcut görsel `.breadcrumb-nav` tasarımını koruyarak Schema.org `BreadcrumbList`
   * HTML5 Microdata yapısını üretir.
   * @param {Array<{label: string, href?: string, canonicalUrl?: string, isCurrent?: boolean}>} items - Konum adımları
   * @returns {string} Microdata işaretlemeli `<nav class="breadcrumb-nav">` HTML metni
   */
  function buildBreadcrumbMicrodataHtml(items) {
    const list = Array.isArray(items) ? items : [];
    const parts = list.map((item, idx) => {
      const pos = idx + 1;
      const isCurrent = Boolean(item.isCurrent);
      const sepHtml = idx > 0 ? '<span class="breadcrumb-sep" aria-hidden="true">/</span>\n        ' : '';
      const inner = isCurrent
        ? `<span itemprop="name" aria-current="page">${escapeHtml(item.label)}</span>${item.canonicalUrl ? `<link itemprop="item" href="${escapeHtml(item.canonicalUrl)}">` : ''}`
        : `<a itemprop="item" href="${escapeHtml(item.href || 'index.html')}"><span itemprop="name">${escapeHtml(item.label)}</span></a>`;
      return `${sepHtml}<span itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">${inner}<meta itemprop="position" content="${pos}"></span>`;
    });

    return `<nav class="breadcrumb-nav" aria-label="Sayfa konumu" itemprop="breadcrumb" itemscope itemtype="https://schema.org/BreadcrumbList">
        ${parts.join('\n        ')}
      </nav>`;
  }

  /**
   * Sayfanın `<head>` bölümüne yerleştirilecek tüm SEO, Open Graph ve Twitter Card
   * etiketlerini sıfır `<script>` ile HTML metni olarak üretir.
   * @param {Object} state - Editör durum nesnesi
   * @param {Object} pageEntry - Sayfa rota girdisi
   * @param {Object} routeTable - Tam site rota tablosu
   * @returns {{seoMeta: Object, headMarkup: string}} Meta nesnesi ve `<head>` parçası
   */
  function buildSeoHeadMarkup(state, pageEntry, routeTable) {
    const seoMeta = resolvePageSeoMeta(state, pageEntry, routeTable);

    const articleOgTags = seoMeta.ogType === 'article' ? `
  <meta property="article:published_time" content="${escapeHtml(seoMeta.publishedTime)}">
  <meta property="article:modified_time" content="${escapeHtml(seoMeta.modifiedTime)}">
  <meta property="article:section" content="${escapeHtml(seoMeta.articleSection)}">` : '';

    const robotsContent = String(seoMeta.robots || 'index, follow, max-image-preview:large');
    const canonicalTag = seoMeta.includeCanonical === false
      ? ''
      : `\n  <link rel="canonical" href="${escapeHtml(seoMeta.canonicalUrl)}">`;

    const headMarkup = `  <title>${escapeHtml(seoMeta.title)}</title>
  <meta name="description" content="${escapeHtml(seoMeta.description)}">
  <meta name="robots" content="${escapeHtml(robotsContent)}">${canonicalTag}
  <meta property="og:locale" content="tr_TR">
  <meta property="og:type" content="${escapeHtml(seoMeta.ogType)}">
  <meta property="og:site_name" content="${escapeHtml(seoMeta.siteName)}">
  <meta property="og:title" content="${escapeHtml(seoMeta.title)}">
  <meta property="og:description" content="${escapeHtml(seoMeta.description)}">
  <meta property="og:url" content="${escapeHtml(seoMeta.canonicalUrl)}">
  <meta property="og:image" content="${escapeHtml(seoMeta.ogImageUrl)}">
  <meta property="og:image:width" content="${escapeHtml(seoMeta.ogImageWidth || '1200')}">
  <meta property="og:image:height" content="${escapeHtml(seoMeta.ogImageHeight || '630')}">
  <meta property="og:image:alt" content="${escapeHtml(seoMeta.ogImageAlt)}">${articleOgTags}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(seoMeta.title)}">
  <meta name="twitter:description" content="${escapeHtml(seoMeta.description)}">
  <meta name="twitter:image" content="${escapeHtml(seoMeta.ogImageUrl)}">
  <meta name="twitter:image:alt" content="${escapeHtml(seoMeta.ogImageAlt)}">`;

    return {
      seoMeta,
      headMarkup
    };
  }

  /**
   * Hakkında sayfasındaki "Sitenin Kaynak Kodu" yönlendirme düğmesi için
   * kimlik bilgisiz, herkese açık `https://` GitHub depo bilgisini çözümler.
   * Özel URL girilmediyse kırık 404 oluşturmayan güvenli açık kaynak arama
   * bağlantısı döndürür.
   * @param {Object} state - Güncel editör durum nesnesi
   * @param {Object} [routeTable] - Tam site rota tablosu
   * @returns {{url: string, isCustom: boolean, displayPath: string}} Repo bağlantı bilgisi
   */
  function resolvePublicSourceRepoInfo(state, routeTable) {
    const st = state || KS.state || {};
    const about = st.about || {};
    const src = (about && typeof about.sourceCode === 'object' && about.sourceCode) ? about.sourceCode : {};
    const customUrl = sanitizePublicRepoUrl(src.repoUrl, '');
    if (customUrl) {
      let displayPath = customUrl;
      try {
        const parsed = new URL(customUrl);
        displayPath = (parsed.hostname + parsed.pathname).replace(/\/+$/, '');
      } catch (e) {}
      return {
        url: customUrl,
        isCustom: true,
        displayPath
      };
    }
    const cleanDomain = (routeTable && routeTable.cleanDomain) || 'karapurcekmahallesi.org.tr';
    return {
      url: 'https://github.com/search?q=' + encodeURIComponent(cleanDomain) + '&type=repositories',
      isCustom: false,
      displayPath: 'github.com'
    };
  }

  KS.generator.findCompleteSentenceWithin = findCompleteSentenceWithin;
  KS.generator.trimSeoDescription = trimSeoDescription;
  KS.generator.selectCompleteSeoDescription = selectCompleteSeoDescription;
  KS.generator.resolveGeoContext = resolveGeoContext;
  KS.generator.resolvePageSeoMeta = resolvePageSeoMeta;
  KS.generator.resolvePublicSourceRepoInfo = resolvePublicSourceRepoInfo;
  KS.generator.getPageSchemaType = getPageSchemaType;
  KS.generator.buildPlaceMicrodata = buildPlaceMicrodata;
  KS.generator.buildOrganizationMicrodata = buildOrganizationMicrodata;
  KS.generator.buildPageMicrodataBlock = buildPageMicrodataBlock;
  KS.generator.buildBreadcrumbMicrodataHtml = buildBreadcrumbMicrodataHtml;
  KS.generator.buildSeoHeadMarkup = buildSeoHeadMarkup;
});
