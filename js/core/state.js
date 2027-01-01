/**
 * @fileoverview Editör durum nesnesinin (`KS.state`) yüklenmesi, eski/sarmallı kayıtların
 * açılması (`extractRawStateFromSaveObject`, `deepMerge`, `normalizeLoadedState`),
 * meta veri güncellemesi ve alan bazlı durum değişikliklerini yönetir.
 */
window.KarapurcekStudio.registerModule('core/state', function (KS) {
  'use strict';

  const {
    createUniqueId,
    ensureUniqueSlug,
    normalizeSingleWordCategory,
    sanitizeStatusTone,
    sanitizeStaticMediaSrc,
    sanitizeExternalUrl,
    normalizeInternalOrExternalUrl,
    sanitizePublicRepoUrl,
    sanitizeEmailAddress,
    normalizeContactPhone,
    isDossierPreviewPage,
    isActivityPreviewPage,
    isPetitionPreviewPage,
    isNewsPreviewPage,
    isValidPreviewPage,
    resolveRouteTokenToPreviewTarget,
    toTrLower,
    getIsoDateString,
    parseTurkishDateToIso,
    isValidTimelineEntry,
    sortTimelineEntriesDesc,
    computeOpenRecordSummary
  } = KS.utils;

  /* [TESPİT EDİLEN SÜRÜM: V2.0.0] -> [DÜZELTİLEN SÜRÜM: V3.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: `V3.0.0` ile yeni özgün vurgu paletlerine (`agora-vermilion`, `aegean-teal`, `olive-charcoal`) geçildiğinde eski `V2.0.0`/`V1.0.4` kayıtlarındaki `civic-blue`, `slate-teal` ve `forest-ink` değerleri eşleştirilmezse tema seçici boş veya tanımsız palete düşebilirdi.
   * (b) Uygulanan Çözüm: Yeni geçerli palet kümesi (`VALID_ACCENT_TONES`) ve eski kayıtlar için kayıpsız göç tablosu (`LEGACY_ACCENT_MIGRATION`) eklendi. */
  /* [TESPİT EDİLEN SÜRÜM: V3.0.0] -> [DÜZELTİLEN SÜRÜM: V3.1.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Özgürlük mavisi (`freedom-blue`) varsayılan tasarım paleti olarak sisteme eklendiğinde durum normalizasyon beyaz listesi ve varsayılan geri dönüş değeri bu paleti kabul etmeliydi.
   * (b) Uygulanan Çözüm: `VALID_ACCENT_TONES` kümesine `freedom-blue` eklendi, `civic-blue` göç hedefi ve yedek palet `freedom-blue` olarak güncellendi. */
  const VALID_ACCENT_TONES = new Set(['freedom-blue', 'agora-vermilion', 'aegean-teal', 'olive-charcoal']);
  const LEGACY_ACCENT_MIGRATION = {
    'civic-blue': 'freedom-blue',
    'slate-teal': 'aegean-teal',
    'forest-ink': 'olive-charcoal'
  };
  const VALID_FONT_SCALES = new Set(['normal', 'large']);
  const VALID_TAB_IDS = new Set([
    'tab-site',
    'tab-dossiers',
    'tab-activities',
    'tab-news',
    'tab-about',
    'tab-contact',
    'tab-appearance',
    'tab-archive',
    'tab-publish'
  ]);
  const LEGACY_SITE_TITLE = 'Karapürçek Mahallesi — Kamusal Dosya ve Takip Platformu';
  const LEGACY_LICENSE_NOTE = 'Açık kaynaklı, izleyicisiz (tracker-free) ve JavaScript’siz statik web standardıyla üretilir; herkesçe özgürce okunabilir, kopyalanabilir ve başka mahallelerce uyarlanabilir.';
  const LEGACY_SOURCE_CODE_DESC = 'Bu sitenin perde arkası yok; tek bir satır gizli kod, izleyici ya da kapalı kutu barındırmaz! Debian 13 sunucumuzda site her güncellendiğinde herkese açık GitHub deposu da otomatik olarak tazelenir. İstersen satır satır incele, istersen geliştirme öner, istersen alıp kendi mahallen için yepyeni bir yurttaş arşivi kur!';
  const LEGACY_NEWS_SEO_DESCRIPTION = 'Ankara Altındağ Karapürçek Mahallesi haberleri: muhtarlık başvuruları, EGO otobüs hatları girişimleri ve TBMM metro soru önergesi gelişmeleri.';
  const LEGACY_ACTIVITIES_SEO_DESCRIPTION = 'Ankara Altındağ Karapürçek Mahallesi açık katılımlı yerel yurttaş etkinlikleri, saha gözlemleri, bilgi edinme çalışmaları ve mahalle buluşma takvimi.';
  const VALID_VIEWPORTS = new Set(['desktop', 'tablet', 'mobile']);
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const MAX_JSON_DEPTH = 32;

  /**
   * Değerin dizi, `null` veya özel prototip olmayan düz bir nesne olup olmadığını denetler.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: Özyinelemeli kopyalamada iç içe nesne/dizilerdeki `__proto__`, `constructor`, `prototype` anahtarları temizlenmiyor, hatalı tip (`{}`/`[]`) gelen metin alanları `[object Object]` bozulmasına yol açıyor, yüklenen/dışa aktarılan durumlarda bilinmeyen anahtarlar ile `deployConfig.token` korunabiliyor ve yalnız `proto === Object.prototype` kontrolü farklı JavaScript bağlamlarından (`realm`) gelen düz nesneleri reddedebiliyordu.
   * (b) Uygulanan Çözüm: Bağlamlar-arası güvenli prototip kontrolü (`isPlainObject`), derinlik sınırlı `sanitizeJsonTree`, `coerceSafeString`, `sanitizeRecordId`, `cloneStateWithoutSecrets` ve beyaz-listeli `normalizeLoadedState` eklendi.
   * @param {*} val - İncelenecek değer
   * @returns {boolean} Düz nesneyse true
   */
  function isPlainObject(val) {
    if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
    if (Object.prototype.toString.call(val) !== '[object Object]') return false;
    const proto = Object.getPrototypeOf(val);
    return proto === null || proto === Object.prototype || Object.getPrototypeOf(proto) === null;
  }

  /**
   * JSON veri ağacını derinlik sınırı ve yasak prototip anahtarlarıyla güvenli biçimde kopyalar.
   * @param {*} val - Temizlenecek değer
   * @param {number} [depth=0] - Mevcut özyineleme derinliği
   * @returns {*} Güvenli klon
   */
  function sanitizeJsonTree(val, depth = 0) {
    if (depth > MAX_JSON_DEPTH) return undefined;
    if (val === null || typeof val === 'string' || typeof val === 'boolean') return val;
    if (typeof val === 'number') return Number.isFinite(val) ? val : null;
    if (Array.isArray(val)) {
      const arr = [];
      for (let i = 0; i < val.length; i++) {
        const cleaned = sanitizeJsonTree(val[i], depth + 1);
        if (cleaned !== undefined) arr.push(cleaned);
      }
      return arr;
    }
    if (isPlainObject(val)) {
      const out = {};
      Object.keys(val).forEach(key => {
        if (FORBIDDEN_KEYS.has(key)) return;
        const cleaned = sanitizeJsonTree(val[key], depth + 1);
        if (cleaned !== undefined) out[key] = cleaned;
      });
      return out;
    }
    return undefined;
  }

  /**
   * Metin beklenen alanlarda nesne/dizi gibi tiplerin `[object Object]` metnine dönüşmesini engeller.
   * @param {*} val - Ham alan değeri
   * @param {string} [fallback=''] - Geçersiz tipte kullanılacak yedek metin
   * @returns {string} Güvenli metin
   */
  function coerceSafeString(val, fallback = '') {
    if (typeof val === 'string') return val;
    if (typeof val === 'number' && Number.isFinite(val)) return String(val);
    return fallback;
  }

  /**
   * İçe aktarılan kayıt kimliklerinin güvenli tanımlayıcı karakterlerinden oluşmasını sağlar.
   * @param {*} rawId - Ham kimlik
   * @returns {string} Güvenli kimlik veya geçersizse boş string
   */
  function sanitizeRecordId(rawId) {
    if (typeof rawId !== 'string') return '';
    const trimmed = rawId.trim();
    return /^[A-Za-z0-9._-]{1,80}$/.test(trimmed) ? trimmed : '';
  }

  /**
   * Okunan bir JSON kayıt veya yedek nesnesinden ham editör `state` verisini çıkarır.
   * Hem `kayıtlar/kayit_*.json` sarmalını (`{ format, version, state }`) hem doğrudan
   * ham `state` yedeklerini destekler; alan dışı veya bozuk JSON nesnelerini reddeder.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: `k in parsed` kontrolü prototip zincirine açık kalıyor ve çıkarılan ham nesnedeki iç içe `__proto__`/`constructor`/`prototype` anahtarları ayrıştırma anında temizlenmiyordu.
   * (b) Uygulanan Çözüm: `isPlainObject`, `Object.prototype.hasOwnProperty.call` ve `sanitizeJsonTree` korumaları uygulandı.
   * @param {Object} parsed - `JSON.parse` çıktısı
   * @returns {Object|null} Geçerli ham `state` nesnesi veya null
   */
  function extractRawStateFromSaveObject(parsed) {
    if (!isPlainObject(parsed)) return null;
    if (Object.prototype.hasOwnProperty.call(parsed, 'state') && isPlainObject(parsed.state)) {
      return sanitizeJsonTree(parsed.state) || null;
    }
    const knownKeys = ['site', 'dossiers', 'activities', 'news', 'about', 'contact', 'theme', '__editorMeta'];
    if (knownKeys.some(k => Object.prototype.hasOwnProperty.call(parsed, k))) {
      return sanitizeJsonTree(parsed) || null;
    }
    return null;
  }

  /**
   * İki nesneyi özyinelemeli (derin) olarak birleştirir.
   * Eksik olan yeni varsayılan alanları korurken, dizileri doğrudan kaynakla değiştirir.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: Bozuk veya elle düzenlenmiş bir JSON kaydında nesne alanları (`about`, `relatedSites`, `personalBio`, `site`, `__editorMeta`) yerine `null` veya dizi (`[]`) geldiğinde `deepMerge` hedef nesneyi `null`/`[]` ile eziyor ve `normalizeLoadedState` açılışta `TypeError` vererek editörü kilitliyordu; ayrıca `__proto__` anahtarları filtrelenmiyordu.
   * (b) Uygulanan Çözüm: `isPlainObject` kontrolü ile nesne alanlarının `null`/dizi/ilkel değerlerle ezilmesi engellendi ve `FORBIDDEN_KEYS` ile prototip kirlenmesi koruması eklendi.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: `tgtVal` tanımlı değilken `output[key] = srcVal` iç içe nesne/dizilerdeki prototip anahtarlarını temizlemiyor; `tgtVal` metin iken gelen nesne/dizi alanı metni bozabiliyordu.
   * (b) Uygulanan Çözüm: Tüm dallarda `sanitizeJsonTree` ve ilkel hedef tip uyumluluğu uygulandı.
   * @param {Object} target - Varsayılan hedef nesne
   * @param {Object} source - Yüklenecek kaynak nesne
   * @param {number} [depth=0] - Özyineleme derinliği
   * @returns {Object} Birleştirilmiş yeni nesne
   */
  function deepMerge(target, source, depth = 0) {
    if (depth > MAX_JSON_DEPTH) {
      return isPlainObject(target) ? sanitizeJsonTree(target) : {};
    }
    if (!isPlainObject(source)) {
      if (isPlainObject(target)) return sanitizeJsonTree(target);
      return Array.isArray(target) ? sanitizeJsonTree(target) : target;
    }
    const output = isPlainObject(target) ? sanitizeJsonTree(target) : {};
    Object.keys(source).forEach(key => {
      if (FORBIDDEN_KEYS.has(key)) return;
      const srcVal = source[key];
      const tgtVal = isPlainObject(target) && Object.prototype.hasOwnProperty.call(target, key)
        ? target[key]
        : undefined;
      if (isPlainObject(srcVal) && isPlainObject(tgtVal)) {
        output[key] = deepMerge(tgtVal, srcVal, depth + 1);
      } else if (isPlainObject(tgtVal) && srcVal !== undefined && !isPlainObject(srcVal)) {
        output[key] = deepMerge(tgtVal, {}, depth + 1);
      } else if (typeof tgtVal === 'string') {
        if (typeof srcVal === 'string') output[key] = srcVal;
      } else if (typeof tgtVal === 'boolean') {
        if (typeof srcVal === 'boolean') output[key] = srcVal;
      } else if (typeof tgtVal === 'number') {
        if (typeof srcVal === 'number' && Number.isFinite(srcVal)) output[key] = srcVal;
      } else if (Array.isArray(tgtVal)) {
        if (Array.isArray(srcVal)) {
          const cleanArr = sanitizeJsonTree(srcVal, depth + 1);
          if (Array.isArray(cleanArr)) output[key] = cleanArr;
        }
      } else if (srcVal !== undefined) {
        const cleanVal = sanitizeJsonTree(srcVal, depth + 1);
        if (cleanVal !== undefined) output[key] = cleanVal;
      }
    });
    return output;
  }

  /**
   * Tek bir yaşayan kamusal dosya kaydını 9 zorunlu alan ve güvenlik kuralları
   * çerçevesinde normalleştirir.
   * @param {Object} rawDossier - Ham dosya nesnesi
   * @param {number} idx - Liste sırası
   * @param {Array<Object>} normalizedSoFar - Slug tekilliği kontrolü için önceki dosyalar
   * @returns {Object} Normalleştirilmiş dosya nesnesi
   */
  /* [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: Yüklenen JSON dosyalarında yinelenen `id` değerleri varsa dosya/metrik/günlük düzenleme ve silme işlemleri daima ilk kaydı vuruyor; `about.relatedSites` veya `about.personalBio` `null` geldiğinde `TypeError` editörü çökertiyor; `__editorMeta` geçersiz sekme veya görünüm modu içerdiğinde arayüz bozuluyordu.
   * (b) Uygulanan Çözüm: Dosya, metrik ve günlük `id` değerleri yükleme sırasında tekilleştirildi; tüm alt nesneler `isPlainObject` ile güvenceye alındı ve `__editorMeta` alanları beyaz listeyle normalleştirildi. */
  const VALID_PDF_DOC_TYPES = new Set(['dilekce', 'cevap', 'tutanak', 'rapor', 'ek']);
  const VALID_PDF_SOURCE_KINDS = new Set(['local', 'url']);

  function normalizeDossierRelatedLinks(rawLinks, seedLinks, siteDomain) {
    const srcList = Array.isArray(rawLinks)
      ? rawLinks
      : (Array.isArray(seedLinks) ? seedLinks : []);
    const out = [];
    const usedIds = new Set();
    srcList
      .filter(item => isPlainObject(item))
      .forEach((item, idx) => {
        let refId = sanitizeRecordId(item.id) || `ref-${idx + 1}`;
        if (usedIds.has(refId)) {
          refId = createUniqueId('ref-', out);
        }
        usedIds.add(refId);
        const target = normalizeInternalOrExternalUrl(coerceSafeString(item.target, ''), siteDomain);
        const label = coerceSafeString(item.label, '').trim();
        const note = coerceSafeString(item.note, '').trim();
        if (!target && !label) return;
        out.push({
          id: refId,
          label: label || target,
          target,
          note
        });
      });
    return out;
  }

  function normalizeDossierPdfDocuments(rawDocs, seedDocs) {
    const srcList = Array.isArray(rawDocs)
      ? rawDocs
      : (Array.isArray(seedDocs) ? seedDocs : []);
    const out = [];
    const usedIds = new Set();
    srcList
      .filter(item => isPlainObject(item))
      .forEach((item, idx) => {
        let docId = sanitizeRecordId(item.id) || `belge-${idx + 1}`;
        if (usedIds.has(docId)) {
          docId = createUniqueId('belge-', out);
        }
        usedIds.add(docId);
        const rawType = coerceSafeString(item.docType, 'dilekce').trim().toLowerCase();
        const docType = VALID_PDF_DOC_TYPES.has(rawType) ? rawType : 'dilekce';
        const pdfSrc = sanitizeStaticMediaSrc(coerceSafeString(item.pdfSrc, ''), 'pdf');
        const externalUrl = sanitizeExternalUrl(coerceSafeString(item.externalUrl, ''), '');
        const rawSourceKind = coerceSafeString(item.sourceKind, '').trim().toLowerCase();
        const sourceKind = VALID_PDF_SOURCE_KINDS.has(rawSourceKind)
          ? rawSourceKind
          : (pdfSrc ? 'local' : (externalUrl ? 'url' : 'local'));
        const rawSize = Number(item.fileSizeBytes);
        const fileSizeBytes = (Number.isFinite(rawSize) && rawSize > 0) ? Math.round(rawSize) : 0;
        const rawDate = coerceSafeString(item.docDate, '').trim();
        const docDate = rawDate ? (parseTurkishDateToIso(rawDate) || '') : '';

        out.push({
          id: docId,
          docType,
          title: coerceSafeString(item.title, '').trim(),
          institution: coerceSafeString(item.institution, '').trim(),
          docDate,
          docNumber: coerceSafeString(item.docNumber, '').trim(),
          summary: coerceSafeString(item.summary, '').trim(),
          sourceKind,
          pdfSrc,
          externalUrl,
          fileName: coerceSafeString(item.fileName, '').trim().slice(0, 140),
          fileSizeBytes
        });
      });
    return out;
  }

  function sanitizeScopeImageDimension(rawDim) {
    const num = Number(rawDim);
    return (Number.isFinite(num) && num > 0 && num <= 10000) ? Math.round(num) : 0;
  }

  function normalizeDossierScopeImages(rawImages, seedImages) {
    const srcList = Array.isArray(rawImages)
      ? rawImages
      : (Array.isArray(seedImages) ? seedImages : []);
    const out = [];
    const usedIds = new Set();
    const imgResolver = (KS.generator && KS.generator.inlineImage) || null;
    srcList
      .filter(item => isPlainObject(item))
      .forEach((item, idx) => {
        const src = sanitizeStaticMediaSrc(coerceSafeString(item.src, ''), 'image');
        if (!src) return;
        let imgId = sanitizeRecordId(item.id) || `kapsam-gorsel-${idx + 1}`;
        if (usedIds.has(imgId)) {
          imgId = createUniqueId('kapsam-gorsel-', out);
        }
        usedIds.add(imgId);
        const rawDate = coerceSafeString(item.takenAt, '').trim();
        const takenAt = rawDate ? (parseTurkishDateToIso(rawDate) || '') : '';
        const alt = coerceSafeString(item.alt, '').trim();
        const caption = coerceSafeString(item.caption, '').trim();
        const rawName = coerceSafeString(item.name, '').trim();
        const nameSeed = rawName ||
          alt.split(/\s+/).slice(0, 4).join(' ') ||
          caption.split(/\s+/).slice(0, 4).join(' ') ||
          `gorsel-${idx + 1}`;
        let name = '';
        if (imgResolver && typeof imgResolver.ensureUniqueImageKey === 'function') {
          name = imgResolver.ensureUniqueImageKey(nameSeed, out, null, `gorsel-${idx + 1}`);
        } else {
          const baseName = (KS.utils && typeof KS.utils.slugifyTurkish === 'function')
            ? KS.utils.slugifyTurkish(nameSeed)
            : `gorsel-${idx + 1}`;
          const usedNames = new Set(out.map(item => item && item.name).filter(Boolean));
          name = baseName || `gorsel-${idx + 1}`;
          let sfx = 2;
          while (usedNames.has(name)) {
            name = `${baseName || 'gorsel'}-${sfx}`;
            sfx += 1;
          }
        }
        out.push({
          id: imgId,
          name,
          src,
          alt,
          caption,
          takenAt,
          source: coerceSafeString(item.source, '').trim(),
          width: sanitizeScopeImageDimension(item.width),
          height: sanitizeScopeImageDimension(item.height)
        });
      });
    if (imgResolver && typeof imgResolver.ensureAllScopeImageKeys === 'function') {
      imgResolver.ensureAllScopeImageKeys(out);
    }
    return out;
  }

  function normalizeSingleDossier(rawDossier, idx, normalizedSoFar, siteDomain) {
    const todayIso = getIsoDateString(new Date());
    const d = isPlainObject(rawDossier) ? rawDossier : {};
    const defDossiers = (KS.assets.DEFAULT_STATE && Array.isArray(KS.assets.DEFAULT_STATE.dossiers))
      ? KS.assets.DEFAULT_STATE.dossiers
      : [];
    const existingIds = new Set(
      (Array.isArray(normalizedSoFar) ? normalizedSoFar : [])
        .map(item => item && item.id)
        .filter(Boolean)
    );
    const rawId = sanitizeRecordId(d.id);
    const id = (rawId && !existingIds.has(rawId)) ? rawId : createUniqueId('dosya-', normalizedSoFar);
    const seedMatch = defDossiers.find(item => item && item.id === id) || null;
    const defaultCode = (seedMatch && seedMatch.recordCode)
      ? seedMatch.recordCode
      : ('KPM-' + String(idx + 1).padStart(2, '0'));
    const rawCode = coerceSafeString(d.recordCode, '').trim();
    const recordCode = rawCode || defaultCode;
    const title = coerceSafeString(d.title, '').trim() || `Kamusal Dosya #${idx + 1}`;
    const slug = ensureUniqueSlug(coerceSafeString(d.slug, ''), title, normalizedSoFar, id);
    const category = normalizeSingleWordCategory(coerceSafeString(d.category, ''));
    const statusBadge = coerceSafeString(d.statusBadge, '').trim() || 'Takipte';
    const statusTone = sanitizeStatusTone(coerceSafeString(d.statusTone, ''));
    const responsibleInstitution = d.responsibleInstitution !== undefined
      ? coerceSafeString(d.responsibleInstitution, '').trim()
      : coerceSafeString(seedMatch && seedMatch.responsibleInstitution, '').trim();
    const evidenceLabel = d.evidenceLabel !== undefined
      ? coerceSafeString(d.evidenceLabel, '').trim()
      : coerceSafeString(seedMatch && seedMatch.evidenceLabel, '').trim();
    const rawEvidenceUrl = d.evidenceUrl !== undefined
      ? coerceSafeString(d.evidenceUrl, '').trim()
      : coerceSafeString(seedMatch && seedMatch.evidenceUrl, '').trim();
    const evidenceUrl = normalizeInternalOrExternalUrl(rawEvidenceUrl, siteDomain);
    const progressStatus = d.progressStatus !== undefined
      ? coerceSafeString(d.progressStatus, '').trim()
      : coerceSafeString(seedMatch && seedMatch.progressStatus, '').trim();
    const solutionProposal = d.solutionProposal !== undefined
      ? coerceSafeString(d.solutionProposal, '')
      : coerceSafeString(seedMatch && seedMatch.solutionProposal, '');
    // Geriye dönük uyumluluk: eski kayıtlarda alan yoksa (undefined) bölüm varsayılan olarak etkindir.
    const solutionSectionEnabled = d.solutionSectionEnabled !== false;
    const publishedAt = parseTurkishDateToIso(coerceSafeString(d.publishedAt, '')) || todayIso;

    const rawMetrics = Array.isArray(d.keyMetrics) ? d.keyMetrics : [];
    const keyMetrics = [];
    const usedMetricIds = new Set();
    rawMetrics
      .filter(m => isPlainObject(m))
      .forEach((m, mIdx) => {
        let metricId = sanitizeRecordId(m.id) || `metrik-${idx + 1}-${mIdx + 1}`;
        if (usedMetricIds.has(metricId)) {
          metricId = createUniqueId('metrik-', keyMetrics);
        }
        usedMetricIds.add(metricId);
        keyMetrics.push({
          id: metricId,
          label: coerceSafeString(m.label, '').trim(),
          value: coerceSafeString(m.value, '').trim(),
          note: coerceSafeString(m.note, '').trim()
        });
      });

    const seedTimeline = (seedMatch && Array.isArray(seedMatch.timeline)) ? seedMatch.timeline : [];
    const rawTimeline = Array.isArray(d.timeline) ? d.timeline : [];
    const dedupedTimeline = [];
    const usedTimelineIds = new Set();
    rawTimeline
      .filter(t => isPlainObject(t))
      .forEach((t, tIdx) => {
        let entryId = sanitizeRecordId(t.id) || `gunluk-${idx + 1}-${tIdx + 1}`;
        if (usedTimelineIds.has(entryId)) {
          entryId = createUniqueId('gunluk-', dedupedTimeline);
        }
        usedTimelineIds.add(entryId);
        const seedTlMatch = seedTimeline.find(st => st && st.id === entryId) || null;
        const rawSourceUrl = t.sourceUrl !== undefined
          ? coerceSafeString(t.sourceUrl, '').trim()
          : coerceSafeString(seedTlMatch && seedTlMatch.sourceUrl, '').trim();
        const normalizedEntry = {
          id: entryId,
          date: parseTurkishDateToIso(coerceSafeString(t.date, '')) || publishedAt,
          heading: coerceSafeString(t.heading, '').trim(),
          detail: coerceSafeString(t.detail, '').trim(),
          source: coerceSafeString(t.source, '').trim(),
          sourceUrl: normalizeInternalOrExternalUrl(rawSourceUrl, siteDomain)
        };
        if (isValidTimelineEntry(normalizedEntry)) {
          dedupedTimeline.push(normalizedEntry);
        }
      });
    const timeline = sortTimelineEntriesDesc(dedupedTimeline);

    const parsedUpdated = parseTurkishDateToIso(coerceSafeString(d.updatedAt, ''));
    const updatedAt = parsedUpdated || (timeline[0] && timeline[0].date) || publishedAt;
    const relatedLinks = normalizeDossierRelatedLinks(
      d.relatedLinks,
      seedMatch && seedMatch.relatedLinks,
      siteDomain
    );
    const pdfDocuments = normalizeDossierPdfDocuments(
      d.pdfDocuments,
      seedMatch && seedMatch.pdfDocuments
    );
    const scopeImages = normalizeDossierScopeImages(
      d.scopeImages,
      seedMatch && seedMatch.scopeImages
    );

    return {
      id,
      recordCode,
      slug,
      suspended: d.suspended === true,
      title,
      seoTitle: coerceSafeString(d.seoTitle, '').trim(),
      seoDescription: coerceSafeString(d.seoDescription, '').trim(),
      category,
      statusBadge,
      statusTone,
      responsibleInstitution,
      evidenceLabel,
      evidenceUrl,
      solutionSectionEnabled,
      progressStatus,
      solutionProposal,
      publishedAt,
      updatedAt,
      summary: coerceSafeString(d.summary, ''),
      keyMetrics,
      body: coerceSafeString(d.body, ''),
      scopeImages,
      relatedLinks,
      pdfDocuments,
      timeline
    };
  }

  const VALID_ACTIVITY_TYPES = new Set(['standard', 'bus-observations', 'petition']);
  const LEGACY_REMOVED_ACTIVITY_IDS = new Set(['etkinlik-yurttas-forumu']);
  const LEGACY_HOSPITAL_PETITION_TITLE = 'Karapürçek Devlet Hastanesi Açılış Takvimi İçin Ortak Bilgi Edinme Başvurusu';

  function sanitizeObservationEntry(rawObs, idx, usedObsIds) {
    const o = isPlainObject(rawObs) ? rawObs : {};
    let obsId = sanitizeRecordId(o.id) || `obs-${idx + 1}`;
    if (usedObsIds.has(obsId)) {
      obsId = `${obsId}-${idx + 1}`;
    }
    usedObsIds.add(obsId);
    const redact = (KS.utils && typeof KS.utils.redactInlinePii === 'function')
      ? KS.utils.redactInlinePii
      : (v => String(v || '').replace(/\s+/g, ' ').trim());
    const rawTime = coerceSafeString(o.observedTime, '').trim();
    const observedTime = /^([01]\d|2[0-3]):([0-5]\d)$/.test(rawTime) ? rawTime : '';
    const observedAt = parseTurkishDateToIso(coerceSafeString(o.observedAt, '')) || getIsoDateString(new Date());
    const routeOrStop = redact(coerceSafeString(o.routeOrStop, '')).slice(0, 140) || 'Karapürçek Güzergâhı';
    const note = redact(coerceSafeString(o.note, '')).slice(0, 600);
    const reporterAlias = redact(coerceSafeString(o.reporterAlias, '')).slice(0, 60) || 'Karapürçek Sakini';
    return {
      id: obsId,
      observedAt,
      observedTime,
      routeOrStop,
      note: note || routeOrStop,
      reporterAlias
    };
  }

  function normalizeReadyPetitionItem(rawItem, idx, normalizedSoFar, fallbackSeed) {
    const item = isPlainObject(rawItem) ? rawItem : {};
    const seed = isPlainObject(fallbackSeed) ? fallbackSeed : {};
    const existingIds = new Set(
      (Array.isArray(normalizedSoFar) ? normalizedSoFar : [])
        .map(entry => entry && entry.id)
        .filter(Boolean)
    );
    const rawId = sanitizeRecordId(item.id);
    const id = (rawId && !existingIds.has(rawId))
      ? rawId
      : (seed.id && !existingIds.has(seed.id) ? seed.id : createUniqueId('dilekce-', normalizedSoFar));
    const title = coerceSafeString(item.title, '').trim() ||
      coerceSafeString(seed.title, '').trim() ||
      `Hazır Dilekçe ${idx + 1}`;
    const rawSlug = coerceSafeString(item.slug, '').trim() ||
      coerceSafeString(seed.slug, '').trim() ||
      `hazir-dilekce-${idx + 1}`;
    const slug = ensureUniqueSlug(rawSlug, `hazir-dilekce-${idx + 1}`, normalizedSoFar, id);
    const badge = coerceSafeString(item.badge, coerceSafeString(seed.badge, `Dilekçe ${idx + 1}`)).trim();
    const summary = coerceSafeString(item.summary, coerceSafeString(seed.summary, '')).trim();
    const targetInstitution = coerceSafeString(item.targetInstitution, coerceSafeString(seed.targetInstitution, '')).trim();
    const draftTitle = coerceSafeString(item.draftTitle, coerceSafeString(seed.draftTitle, title)).trim();
    const draftBody = coerceSafeString(item.draftBody, coerceSafeString(seed.draftBody, ''));
    return {
      id,
      slug,
      badge,
      title,
      summary,
      targetInstitution,
      draftTitle,
      draftBody,
      seoTitle: coerceSafeString(item.seoTitle, '').trim(),
      seoDescription: coerceSafeString(item.seoDescription, '').trim()
    };
  }

  function normalizePetitionBlock(rawPetition, seedPetition) {
    const p = isPlainObject(rawPetition) ? rawPetition : {};
    const seed = isPlainObject(seedPetition) ? seedPetition : {};
    const rawChannels = Array.isArray(p.channels)
      ? p.channels
      : (Array.isArray(seed.channels) ? seed.channels : []);
    const channels = rawChannels
      .filter(ch => isPlainObject(ch))
      .map(ch => ({
        name: coerceSafeString(ch.name, '').trim(),
        url: sanitizeExternalUrl(coerceSafeString(ch.url, ''), ''),
        note: coerceSafeString(ch.note, '').trim()
      }))
      .filter(ch => ch.name);

    const seedReadyList = Array.isArray(seed.readyPetitions)
      ? seed.readyPetitions
      : (typeof KS.assets.createDefaultReadyPetitions === 'function' ? KS.assets.createDefaultReadyPetitions() : []);
    const sourceReadyList = Array.isArray(p.readyPetitions)
      ? p.readyPetitions
      : seedReadyList;
    const readyPetitions = [];
    sourceReadyList
      .filter(item => isPlainObject(item))
      .forEach((item, rIdx) => {
        readyPetitions.push(normalizeReadyPetitionItem(item, rIdx, readyPetitions, seedReadyList[rIdx]));
      });

    return {
      draftTitle: coerceSafeString(p.draftTitle, coerceSafeString(seed.draftTitle, 'Ortak Dilekçe Taslağı')).trim(),
      draftBody: coerceSafeString(p.draftBody, coerceSafeString(seed.draftBody, '')),
      readyPetitions,
      targetInstitutionsIntro: coerceSafeString(
        p.targetInstitutionsIntro,
        coerceSafeString(seed.targetInstitutionsIntro, '')
      ).trim(),
      channels,
      collectiveImpactTitle: coerceSafeString(
        p.collectiveImpactTitle,
        coerceSafeString(seed.collectiveImpactTitle, 'Aynı veya Benzer Dilekçeyi Çok Kişinin Göndermesinin Etkisi')
      ).trim(),
      collectiveImpactText: coerceSafeString(
        p.collectiveImpactText,
        coerceSafeString(seed.collectiveImpactText, '')
      ).trim()
    };
  }

  /**
   * Tek bir yerel yurttaş aktivitesi / etkinlik kaydını V8.0.0 şemasına göre normalleştirir.
   * @param {Object} rawAct - Ham etkinlik nesnesi
   * @param {number} idx - Liste sırası
   * @param {Array<Object>} normalizedSoFar - Kimlik tekilleştirme dizisi
   * @param {string} [geoFallback] - Varsayılan konum kapsamı
   * @returns {Object} Normalleştirilmiş etkinlik kaydı
   */
  function normalizeSingleActivity(rawAct, idx, normalizedSoFar, geoFallback, siteDomain) {
    const todayIso = getIsoDateString(new Date());
    const a = isPlainObject(rawAct) ? rawAct : {};
    const defActivities = (KS.assets.DEFAULT_STATE && Array.isArray(KS.assets.DEFAULT_STATE.activities))
      ? KS.assets.DEFAULT_STATE.activities
      : [];
    const existingIds = new Set(
      (Array.isArray(normalizedSoFar) ? normalizedSoFar : [])
        .map(item => item && item.id)
        .filter(Boolean)
    );
    const rawId = sanitizeRecordId(a.id);
    const id = (rawId && !existingIds.has(rawId)) ? rawId : createUniqueId('etkinlik-', normalizedSoFar);
    const seedMatch = defActivities.find(item => item && item.id === id) || null;

    const rawTitle = coerceSafeString(a.title, '').trim();
    const title = rawTitle || (seedMatch && seedMatch.title) || `Yerel Yurttaş Aktivitesi #${idx + 1}`;
    const rawSlug = coerceSafeString(a.slug, '').trim() || (seedMatch && seedMatch.slug) || '';
    const slug = ensureUniqueSlug(rawSlug, title, normalizedSoFar, id);

    const rawType = coerceSafeString(a.activityType, '').trim();
    const activityType = VALID_ACTIVITY_TYPES.has(rawType)
      ? rawType
      : ((seedMatch && seedMatch.activityType) || 'standard');

    const category = normalizeSingleWordCategory(
      coerceSafeString(a.category, (seedMatch && seedMatch.category) || 'Yurttaş')
    );

    const rawTime = coerceSafeString(a.time, '').trim();
    const time = /^([01]\d|2[0-3]):([0-5]\d)$/.test(rawTime) ? rawTime : '';
    const rawRelated = coerceSafeString(a.relatedDossierSlug, '').trim().toLowerCase();
    const relatedDossierSlug = /^[a-z0-9-]+$/.test(rawRelated) ? rawRelated : '';
    const relatedPageRef = normalizeInternalOrExternalUrl(coerceSafeString(a.relatedPageRef, ''), siteDomain);
    const defaultLoc = geoFallback || 'Karapürçek Mahallesi, Altındağ / Ankara';
    const purpose = coerceSafeString(a.purpose, (seedMatch && seedMatch.purpose) || '').trim();
    const summary = coerceSafeString(a.summary, '').trim() ||
      (seedMatch && seedMatch.summary) ||
      purpose;
    const rawActionSteps = coerceSafeString(
      a.actionSteps,
      (seedMatch && seedMatch.actionSteps) || ''
    );
    const actionSteps = rawActionSteps.replace(
      've KPM-04 ulaşım dosyasını besler.',
      've ilgili ulaşım dosyasını besler.'
    );

    const out = {
      id,
      slug,
      suspended: a.suspended === true,
      title,
      activityType,
      category,
      date: parseTurkishDateToIso(coerceSafeString(a.date, '')) || todayIso,
      time,
      updatedAt: parseTurkishDateToIso(coerceSafeString(a.updatedAt, '')) || todayIso,
      location: coerceSafeString(a.location, '').trim() || defaultLoc,
      status: coerceSafeString(a.status, '').trim() || 'Düzenli Çağrı',
      summary,
      purpose,
      actionSteps,
      participationInfo: coerceSafeString(a.participationInfo, '').trim() || 'Tüm Karapürçek Mahallesi sakinlerinin ücretsiz ve açık katılımına uygundur.',
      relatedDossierSlug,
      relatedPageRef,
      sourceUrl: normalizeInternalOrExternalUrl(coerceSafeString(a.sourceUrl, ''), siteDomain),
      seoTitle: coerceSafeString(a.seoTitle, '').trim(),
      seoDescription: coerceSafeString(a.seoDescription, '').trim()
    };

    if (activityType === 'bus-observations') {
      // Eski kayıtlardan gelebilecek kullanılmayan alanlar geriye dönük güvenle yoksayılır;
      // yalnızca PII-filtreli anonim gözlem kayıtları korunur.
      const rawObsList = Array.isArray(a.observations) ? a.observations : [];
      const usedObsIds = new Set();
      out.observations = rawObsList
        .filter(item => isPlainObject(item))
        .map((item, oIdx) => sanitizeObservationEntry(item, oIdx, usedObsIds));
    }

    if (activityType === 'petition') {
      const seedPet = (defActivities.find(item => item && item.activityType === 'petition') || {}).petition || {};
      out.petition = normalizePetitionBlock(a.petition, seedPet);
    }

    return out;
  }

  function sanitizeNewsDimension(rawDim) {
    const num = Number(rawDim);
    return (Number.isFinite(num) && num > 0 && num <= 10000) ? Math.round(num) : 0;
  }

  function normalizeNewsMediaImage(rawImg, idx, usedIds) {
    if (!isPlainObject(rawImg)) return null;
    const src = sanitizeStaticMediaSrc(coerceSafeString(rawImg.src, ''), 'image');
    if (!src) return null;
    let imgId = sanitizeRecordId(rawImg.id) || `haber-gorsel-${idx + 1}`;
    if (usedIds && usedIds.has(imgId)) {
      imgId = `${imgId}-${idx + 1}`;
    }
    if (usedIds) usedIds.add(imgId);
    return {
      id: imgId,
      src,
      alt: coerceSafeString(rawImg.alt, '').trim(),
      caption: coerceSafeString(rawImg.caption, '').trim(),
      width: sanitizeNewsDimension(rawImg.width),
      height: sanitizeNewsDimension(rawImg.height)
    };
  }

  function normalizeNewsMediaVideo(rawVid, idx, usedIds) {
    if (!isPlainObject(rawVid)) return null;
    const src = sanitizeStaticMediaSrc(coerceSafeString(rawVid.src, ''), 'video');
    if (!src) return null;
    let vidId = sanitizeRecordId(rawVid.id) || `haber-video-${idx + 1}`;
    if (usedIds && usedIds.has(vidId)) {
      vidId = `${vidId}-${idx + 1}`;
    }
    if (usedIds) usedIds.add(vidId);
    return {
      id: vidId,
      src,
      title: coerceSafeString(rawVid.title, '').trim(),
      caption: coerceSafeString(rawVid.caption, '').trim(),
      width: sanitizeNewsDimension(rawVid.width),
      height: sanitizeNewsDimension(rawVid.height)
    };
  }

  /**
   * Tek bir Karapürçek Mahallesi haber kaydını V9.0.0 şemasına göre normalleştirir.
   * Eski kayıtlardaki `category` veya `#` önekleri temizlenir; `slug`, `body`,
   * isteğe bağlı `previewImage`, `images[]` ve `videos[]` alanları doğrulanır.
   * @param {Object} rawItem - Ham haber nesnesi
   * @param {number} idx - Liste sırası
   * @param {Array<Object>} normalizedSoFar - Kimlik ve slug tekilleştirme dizisi
   * @returns {Object} Normalleştirilmiş haber kaydı
   */
  function normalizeSingleNewsItem(rawItem, idx, normalizedSoFar, siteDomain) {
    const todayIso = getIsoDateString(new Date());
    const n = isPlainObject(rawItem) ? rawItem : {};
    const defNews = (KS.assets.DEFAULT_STATE && Array.isArray(KS.assets.DEFAULT_STATE.news))
      ? KS.assets.DEFAULT_STATE.news
      : [];
    const existingIds = new Set(
      (Array.isArray(normalizedSoFar) ? normalizedSoFar : [])
        .map(item => item && item.id)
        .filter(Boolean)
    );
    const rawId = sanitizeRecordId(n.id);
    const id = (rawId && !existingIds.has(rawId)) ? rawId : createUniqueId('haber-', normalizedSoFar);
    const seedMatch = defNews.find(item => item && item.id === id) || null;

    const rawTitle = coerceSafeString(n.title, '').trim();
    const title = rawTitle ||
      (seedMatch && seedMatch.title) ||
      `Karapürçek Mahallesi Haber Kaydı ${idx + 1}`;
    const rawSlug = coerceSafeString(n.slug, '').trim() || (seedMatch && seedMatch.slug) || '';
    const slug = ensureUniqueSlug(rawSlug, title, normalizedSoFar, id);
    const summary = n.summary !== undefined
      ? coerceSafeString(n.summary, '').trim()
      : coerceSafeString(seedMatch && seedMatch.summary, '').trim();
    const body = n.body !== undefined
      ? coerceSafeString(n.body, '')
      : coerceSafeString(seedMatch && seedMatch.body, '');
    const date = parseTurkishDateToIso(coerceSafeString(n.date, '')) ||
      (seedMatch && seedMatch.date) ||
      todayIso;
    const institutionOrActor = n.institutionOrActor !== undefined
      ? coerceSafeString(n.institutionOrActor, '').trim()
      : coerceSafeString(seedMatch && seedMatch.institutionOrActor, '').trim();
    const sourceLabel = n.sourceLabel !== undefined
      ? coerceSafeString(n.sourceLabel, '').trim()
      : coerceSafeString(seedMatch && seedMatch.sourceLabel, '').trim();
    const rawSourceUrl = n.sourceUrl !== undefined
      ? coerceSafeString(n.sourceUrl, '').trim()
      : coerceSafeString(seedMatch && seedMatch.sourceUrl, '').trim();
    const sourceUrl = normalizeInternalOrExternalUrl(rawSourceUrl, siteDomain);
    const rawRelated = coerceSafeString(n.relatedDossierSlug, '').trim().toLowerCase();
    const relatedDossierSlug = /^[a-z0-9-]+$/.test(rawRelated) ? rawRelated : '';
    const rawRelatedPetition = coerceSafeString(n.relatedPetitionSlug, '').trim().toLowerCase();
    const relatedPetitionSlug = /^[a-z0-9-]+$/.test(rawRelatedPetition) ? rawRelatedPetition : '';
    const relatedPageRef = normalizeInternalOrExternalUrl(coerceSafeString(n.relatedPageRef, ''), siteDomain);
    const updatedAt = parseTurkishDateToIso(coerceSafeString(n.updatedAt, '')) || date;

    const previewImgNorm = normalizeNewsMediaImage(n.previewImage, 0, null);
    const previewImage = previewImgNorm
      ? {
          src: previewImgNorm.src,
          alt: previewImgNorm.alt,
          width: previewImgNorm.width,
          height: previewImgNorm.height
        }
      : null;

    const usedImgIds = new Set();
    const images = [];
    if (Array.isArray(n.images)) {
      n.images.forEach((rawImg, imgIdx) => {
        const clean = normalizeNewsMediaImage(rawImg, imgIdx, usedImgIds);
        if (clean) images.push(clean);
      });
    }

    const usedVidIds = new Set();
    const videos = [];
    if (Array.isArray(n.videos)) {
      n.videos.forEach((rawVid, vidIdx) => {
        const clean = normalizeNewsMediaVideo(rawVid, vidIdx, usedVidIds);
        if (clean) videos.push(clean);
      });
    }

    return {
      id,
      slug,
      suspended: n.suspended === true,
      title,
      summary,
      body,
      date,
      institutionOrActor,
      sourceLabel,
      sourceUrl,
      relatedDossierSlug,
      relatedPetitionSlug,
      relatedPageRef,
      previewImage,
      images,
      videos,
      seoTitle: coerceSafeString(n.seoTitle, '').trim(),
      seoDescription: coerceSafeString(n.seoDescription, '').trim(),
      updatedAt
    };
  }

  /**
   * Yüklenen durum nesnesini (`site`, `dossiers`, `about`, `theme`, `deployConfig`)
   * şema sözleşmesine göre doğrular ve eksikleri varsayılanlarla tamamlar.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: `normalizeLoadedState` bilinmeyen anahtarları ve yanlış tipteki (`site.*`, `about.*`) alanları süzmeden bırakabiliyor ve `deployConfig.token` gizli anahtarını kayıtlardan içeri alabiliyordu.
   * (b) Uygulanan Çözüm: Yalnızca şemada tanımlı anahtarlar ve güvenli ilkel tiplerle yeni kök nesne kuruldu; yükleme sırasında `deployConfig.token` daima `''` olarak sıfırlandı.
   * @param {Object} merged - Birleştirilmiş durum nesnesi
   * @returns {Object} Doğrulanmış durum nesnesi
   */
  function normalizeLoadedState(merged) {
    const def = KS.assets.DEFAULT_STATE;
    const src = isPlainObject(merged) ? merged : {};

    const rawSite = isPlainObject(src.site) ? src.site : {};
    const site = {};
    Object.keys(def.site).forEach(key => {
      site[key] = coerceSafeString(rawSite[key], def.site[key]);
    });
    if (typeof site.title === 'string' && (!site.title.trim() || site.title.trim() === LEGACY_SITE_TITLE)) {
      site.title = def.site.title;
    }
    if (typeof site.newsSeoDescription === 'string' && site.newsSeoDescription.trim() === LEGACY_NEWS_SEO_DESCRIPTION) {
      site.newsSeoDescription = def.site.newsSeoDescription;
    }
    /* [TESPİT EDİLEN SÜRÜM: V9.28.2] -> [DÜZELTİLEN SÜRÜM: V9.29.0]
     * [HATA NEDENİ] Eski kayıtlardan taşınan `site.activitiesSeoDescription` alanı kaldırılmış
     * "mahalle buluşma takvimi" ifadesini üreterek `contract.md` yüz yüze buluşma yasağıyla çelişiyordu.
     * [ÇÖZÜM VE ÖNLEM] Eski varsayılan değer yükleme sırasında güncel varsayılan açıklamaya göç ettirildi. */
    if (typeof site.activitiesSeoDescription === 'string' && site.activitiesSeoDescription.trim() === LEGACY_ACTIVITIES_SEO_DESCRIPTION) {
      site.activitiesSeoDescription = def.site.activitiesSeoDescription;
    }
    if (typeof site.licenseNote === 'string' && site.licenseNote.trim() === LEGACY_LICENSE_NOTE) {
      site.licenseNote = def.site.licenseNote;
    }
    if (toTrLower(site.navAboutLabel).trim() === 'hakkimda') {
      site.navAboutLabel = 'Hakkında';
    }

    const rawDossiers = Array.isArray(src.dossiers) ? src.dossiers : def.dossiers;
    const dossiers = [];
    rawDossiers.forEach((rawDossier, idx) => {
      if (!isPlainObject(rawDossier)) return;
      dossiers.push(normalizeSingleDossier(rawDossier, idx, dossiers, site.domain));
    });

    const defaultLocFallback = `${site.geoPlaceName}, ${site.geoDistrict} / ${site.geoCity}`;
    const rawActivities = Array.isArray(src.activities) ? src.activities : (Array.isArray(def.activities) ? def.activities : []);
    const activities = [];
    rawActivities.forEach((rawAct, idx) => {
      if (!isPlainObject(rawAct)) return;
      const actId = sanitizeRecordId(rawAct.id);
      if (LEGACY_REMOVED_ACTIVITY_IDS.has(actId)) return;
      if (actId === 'etkinlik-hastane-bilgi-edinme' && coerceSafeString(rawAct.title, '').trim() === LEGACY_HOSPITAL_PETITION_TITLE) {
        const seedPetitionAct = (def.activities || []).find(item => item && item.id === 'etkinlik-ortak-dilekce');
        if (seedPetitionAct) {
          activities.push(normalizeSingleActivity(seedPetitionAct, idx, activities, defaultLocFallback, site.domain));
          return;
        }
      }
      activities.push(normalizeSingleActivity(rawAct, idx, activities, defaultLocFallback, site.domain));
    });

    const rawNews = Array.isArray(src.news) ? src.news : (Array.isArray(def.news) ? def.news : []);
    const news = [];
    rawNews.forEach((rawItem, idx) => {
      if (!isPlainObject(rawItem)) return;
      news.push(normalizeSingleNewsItem(rawItem, idx, news, site.domain));
    });

    const rawAbout = isPlainObject(src.about) ? src.about : {};
    const rawSourceCode = isPlainObject(rawAbout.sourceCode) ? rawAbout.sourceCode : {};
    const rawMetaForMigration = isPlainObject(src.__editorMeta) ? src.__editorMeta : {};
    const savedVersionStr = coerceSafeString(rawMetaForMigration.version, '').trim();
    const isPreV950 = Boolean(savedVersionStr) && /^V([1-8]\.|9\.[0-4]\.)/i.test(savedVersionStr);
    const rawRel = isPlainObject(rawAbout.relatedSites) ? rawAbout.relatedSites : {};
    const rawBio = isPlainObject(rawAbout.personalBio) ? rawAbout.personalBio : {};
    const rawRepoUrlVal = rawSourceCode.repoUrl !== undefined
      ? coerceSafeString(rawSourceCode.repoUrl, '').trim()
      : coerceSafeString(def.about.sourceCode.repoUrl, '').trim();
    const migratedRepoUrl = (!rawRepoUrlVal && isPreV950 && String(site.domain || '').trim().toLowerCase() === 'karapurcekmahallesi.org.tr')
      ? coerceSafeString(def.about.sourceCode.repoUrl, '')
      : rawRepoUrlVal;
    const rawSourceDescVal = coerceSafeString(rawSourceCode.description, def.about.sourceCode.description);
    const migratedSourceDesc = (rawSourceDescVal.trim() === LEGACY_SOURCE_CODE_DESC)
      ? def.about.sourceCode.description
      : rawSourceDescVal;
    const about = {
      sectionTitle: coerceSafeString(rawAbout.sectionTitle, def.about.sectionTitle),
      seoTitle: coerceSafeString(rawAbout.seoTitle, def.about.seoTitle),
      seoDescription: coerceSafeString(rawAbout.seoDescription, def.about.seoDescription),
      platformSummary: coerceSafeString(rawAbout.platformSummary, def.about.platformSummary),
      sourceCode: {
        sectionTitle: coerceSafeString(rawSourceCode.sectionTitle, def.about.sourceCode.sectionTitle),
        description: migratedSourceDesc,
        buttonLabel: coerceSafeString(rawSourceCode.buttonLabel, def.about.sourceCode.buttonLabel),
        repoUrl: sanitizePublicRepoUrl(migratedRepoUrl, '')
      },
      relatedSites: {
        enabled: (typeof rawRel.enabled === 'boolean') ? rawRel.enabled : false,
        blockTitle: coerceSafeString(rawRel.blockTitle, def.about.relatedSites.blockTitle),
        label: coerceSafeString(rawRel.label, def.about.relatedSites.label),
        url: sanitizeExternalUrl(rawRel.url, def.about.relatedSites.url),
        description: coerceSafeString(rawRel.description, def.about.relatedSites.description)
      },
      personalBio: {
        enabled: (typeof rawBio.enabled === 'boolean') ? rawBio.enabled : false,
        blockTitle: coerceSafeString(rawBio.blockTitle, def.about.personalBio.blockTitle),
        label: coerceSafeString(rawBio.label, def.about.personalBio.label),
        url: sanitizeExternalUrl(rawBio.url, def.about.personalBio.url),
        description: coerceSafeString(rawBio.description, def.about.personalBio.description)
      }
    };
    if (toTrLower(about.sectionTitle).trim() === 'hakkimda') {
      about.sectionTitle = 'Hakkında';
    }
    if (toTrLower(about.personalBio.blockTitle).trim() === 'benim hakkimda') {
      about.personalBio.blockTitle = 'Hazırlayan Hakkında';
    }
    if (/^hakk[\u0131i]mda(?:\s*\||$)/i.test(about.seoTitle)) {
      about.seoTitle = about.seoTitle.replace(/^hakk[\u0131i]mda/i, 'Hakkında');
    }

    const defContact = isPlainObject(def.contact) ? def.contact : {};
    const rawContact = isPlainObject(src.contact) ? src.contact : {};
    const phoneEnabled = (typeof rawContact.phoneEnabled === 'boolean')
      ? rawContact.phoneEnabled
      : false;
    const phoneInfo = normalizeContactPhone(
      coerceSafeString(rawContact.phoneDisplay, defContact.phoneDisplay || '+90 500 000 00 00'),
      defContact.phoneDisplay || '+90 500 000 00 00'
    );
    const emailClean = sanitizeEmailAddress(
      coerceSafeString(rawContact.email, defContact.email || 'iletisim@karapurcekmahallesi.org.tr'),
      defContact.email || 'iletisim@karapurcekmahallesi.org.tr'
    );
    const normalizeContactStringList = (rawList, fallbackList) => {
      if (Array.isArray(rawList)) {
        return rawList
          .map(item => coerceSafeString(item, '').replace(/\s+/g, ' ').trim())
          .filter(Boolean);
      }
      return Array.isArray(fallbackList) ? fallbackList.slice() : [];
    };
    const LEGACY_CONTACT_LEAD = 'Karapürçek Mahallesi kent sorunlarına ilişkin belge ve kanıt iletmek, yayımlanan dosyalardaki verileri doğrulamak veya düzeltme bildirmek, çözüm önerisi paylaşmak ve yerel yurttaş aktivitelerine katılmak için aşağıdaki açık kanallardan doğrudan ulaşabilirsiniz.';
    const LEGACY_CONTACT_SEO_DESC = 'Ankara Altındağ Karapürçek Mahallesi kent sorunları için belge iletimi, veri doğrulama, çözüm önerisi ve yurttaş katılımı iletişim kanalları.';
    const LEGACY_CONTACT_SEO_DESC_WITH_PHONE = 'Ankara Altındağ Karapürçek Mahallesi için fikir, gözlem ve katkılarını paylaş; WhatsApp, Telegram, Signal veya e-posta üzerinden hemen bize ulaş.';
    const REMOVED_CONTACT_PRIVACY_ITEM = 'mahalle gözlemleri ve kamusal belge katkıları kişisel verilerden arındırılarak tarih ve kaynak notuyla ilgili kalıcı dosyaya işlenir.';
    const rawContactLead = coerceSafeString(rawContact.lead, defContact.lead || '').trim();
    const migratedContactLead = (rawContactLead === LEGACY_CONTACT_LEAD)
      ? (defContact.lead || '')
      : rawContactLead;
    const rawContactSeoDesc = coerceSafeString(rawContact.seoDescription, defContact.seoDescription || '').trim();
    const migratedContactSeoDesc = (
      rawContactSeoDesc === LEGACY_CONTACT_SEO_DESC ||
      (!phoneEnabled && rawContactSeoDesc === LEGACY_CONTACT_SEO_DESC_WITH_PHONE)
    )
      ? (defContact.seoDescription || '')
      : rawContactSeoDesc;
    const normalizedPrivacyPrinciples = normalizeContactStringList(rawContact.privacyPrinciples, defContact.privacyPrinciples)
      .filter(item => toTrLower(item) !== REMOVED_CONTACT_PRIVACY_ITEM);
    const contact = {
      sectionTitle: coerceSafeString(rawContact.sectionTitle, defContact.sectionTitle || 'İletişim').trim() || 'İletişim',
      seoTitle: coerceSafeString(rawContact.seoTitle, defContact.seoTitle || '').trim(),
      seoDescription: migratedContactSeoDesc,
      lead: migratedContactLead,
      phoneEnabled,
      phoneDisplay: phoneInfo.display,
      email: emailClean,
      scopeNote: coerceSafeString(rawContact.scopeNote, defContact.scopeNote || '').trim(),
      purposeItems: normalizeContactStringList(rawContact.purposeItems, defContact.purposeItems),
      privacyPrinciples: normalizedPrivacyPrinciples
    };

    const rawTheme = isPlainObject(src.theme) ? src.theme : {};
    const rawAccent = typeof rawTheme.accentTone === 'string' ? rawTheme.accentTone.trim() : '';
    const migratedAccent = Object.prototype.hasOwnProperty.call(LEGACY_ACCENT_MIGRATION, rawAccent)
      ? LEGACY_ACCENT_MIGRATION[rawAccent]
      : rawAccent;
    const theme = {
      accentTone: VALID_ACCENT_TONES.has(migratedAccent) ? migratedAccent : 'freedom-blue',
      fontScale: VALID_FONT_SCALES.has(rawTheme.fontScale) ? rawTheme.fontScale : 'normal'
    };

    const rawDeploy = isPlainObject(src.deployConfig) ? src.deployConfig : {};
    const deployConfig = {
      url: sanitizeExternalUrl(rawDeploy.url, def.deployConfig.url),
      token: ''
    };

    /* [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
     * (a) Hata ve Gerçek Hayat Etkisi: Eski tek-sayfa `V1.0.4` kayıtları (`currentPreviewAnchor: 'ana-sayfa' | 'dosyalar' | 'hakkimda'`) yüklendiğinde `currentPreviewPage` alanı eksik kalıp önizleme yanlış sayfada takılabiliyordu.
     * (b) Uygulanan Çözüm: `currentPreviewPage` alanı doğrulandı, eksik olduğunda eski çapa değerleri `resolveRouteTokenToPreviewTarget` ile karşılık gelen bağımsız sayfaya göç ettirildi ve `currentPreviewAnchor` yalnız geçerli dosya çapalarıyla sınırlandırıldı.
     *
     * [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
     * (a) Hata ve Gerçek Hayat Etkisi: Çok sayfalı mimaride `dossier:<slug>` önizleme sayfaları ve eski `V3.1.0` kayıtlarındaki `kamusal-dosyalar` + `dosya-<slug>` odak durumu uyumlu göç gerektiriyordu.
     * (b) Uygulanan Çözüm: `dossier:<slug>` geçerli dosya listesiyle doğrulandı; eski `dosya-<slug>` odak çapası mevcut dosya listesinde eşleşiyorsa doğrudan `dossier:<slug>` bağımsız sayfasına taşındı. */
    const rawMeta = isPlainObject(src.__editorMeta) ? src.__editorMeta : {};
    const savedAtNum = Number(rawMeta.savedAt);
    const revNum = Number(rawMeta.revision);
    const rawPage = typeof rawMeta.currentPreviewPage === 'string' ? rawMeta.currentPreviewPage.trim() : '';
    const rawAnchor = typeof rawMeta.currentPreviewAnchor === 'string' ? rawMeta.currentPreviewAnchor.trim() : '';
    const migratedFromAnchor = resolveRouteTokenToPreviewTarget(rawAnchor);
    const migratedFromPage = resolveRouteTokenToPreviewTarget(rawPage);
    const validDossierPages = new Set(dossiers.filter(item => item && item.suspended !== true).map(item => 'dossier:' + item.slug));
    const validActivityPages = new Set(activities.filter(item => item && item.suspended !== true).map(item => 'activity:' + item.slug));
    const validPetitionPages = new Set();
    activities
      .filter(item => item && item.suspended !== true && item.activityType === 'petition' && item.petition && Array.isArray(item.petition.readyPetitions))
      .forEach(item => {
        item.petition.readyPetitions.forEach(rp => {
          if (rp && rp.slug) validPetitionPages.add('petition:' + rp.slug);
        });
      });
    const validNewsPages = new Set(news.filter(item => item && item.suspended !== true).map(item => 'news:' + item.slug));
    let resolvedPage = 'dosya-masasi';
    if (rawPage === 'kamusal-dosyalar' && migratedFromAnchor && isDossierPreviewPage(migratedFromAnchor.page) && validDossierPages.has(migratedFromAnchor.page)) {
      resolvedPage = migratedFromAnchor.page;
    } else if (isValidPreviewPage(rawPage)) {
      if (isDossierPreviewPage(rawPage)) {
        resolvedPage = validDossierPages.has(rawPage) ? rawPage : 'kamusal-dosyalar';
      } else if (isActivityPreviewPage(rawPage)) {
        resolvedPage = validActivityPages.has(rawPage) ? rawPage : 'yurttas-etkinlikleri';
      } else if (isPetitionPreviewPage(rawPage)) {
        resolvedPage = validPetitionPages.has(rawPage) ? rawPage : 'yurttas-etkinlikleri';
      } else if (isNewsPreviewPage(rawPage)) {
        resolvedPage = validNewsPages.has(rawPage) ? rawPage : 'haberler';
      } else {
        resolvedPage = rawPage;
      }
    } else if (migratedFromPage && isValidPreviewPage(migratedFromPage.page)) {
      if (isDossierPreviewPage(migratedFromPage.page)) {
        resolvedPage = validDossierPages.has(migratedFromPage.page) ? migratedFromPage.page : 'kamusal-dosyalar';
      } else if (isActivityPreviewPage(migratedFromPage.page)) {
        resolvedPage = validActivityPages.has(migratedFromPage.page) ? migratedFromPage.page : 'yurttas-etkinlikleri';
      } else if (isPetitionPreviewPage(migratedFromPage.page)) {
        resolvedPage = validPetitionPages.has(migratedFromPage.page) ? migratedFromPage.page : 'yurttas-etkinlikleri';
      } else if (isNewsPreviewPage(migratedFromPage.page)) {
        resolvedPage = validNewsPages.has(migratedFromPage.page) ? migratedFromPage.page : 'haberler';
      } else {
        resolvedPage = migratedFromPage.page;
      }
    } else if (migratedFromAnchor) {
      resolvedPage = isDossierPreviewPage(migratedFromAnchor.page)
        ? (validDossierPages.has(migratedFromAnchor.page) ? migratedFromAnchor.page : 'kamusal-dosyalar')
        : migratedFromAnchor.page;
    }
    const resolvedAnchor = '';
    const __editorMeta = {
      version: typeof rawMeta.version === 'string' && rawMeta.version.trim()
        ? rawMeta.version.trim().slice(0, 32)
        : KS.config.EDITOR_VERSION,
      savedAt: (Number.isFinite(savedAtNum) && savedAtNum >= 0) ? savedAtNum : 0,
      revision: (Number.isFinite(revNum) && revNum >= 0) ? Math.floor(revNum) : 0,
      activeTab: VALID_TAB_IDS.has(rawMeta.activeTab) ? rawMeta.activeTab : 'tab-dossiers',
      currentPreviewPage: resolvedPage,
      currentPreviewAnchor: resolvedAnchor,
      viewport: VALID_VIEWPORTS.has(rawMeta.viewport) ? rawMeta.viewport : 'desktop'
    };

    const openRecordSummary = computeOpenRecordSummary({ dossiers, activities });

    return {
      __editorMeta,
      site,
      dossiers,
      activities,
      news,
      openRecordSummary,
      about,
      contact,
      theme,
      deployConfig
    };
  }

  /**
   * Durum nesnesinin kalıcı depolama ve dışa aktarım için gizli kimlik bilgilerinden arındırılmış kopyasını üretir.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: `localStorage`, `kayıtlar/*.json` ve indirilen `.json` yedekleri `deployConfig.token` gizli anahtarını düz metin olarak sızdırabiliyordu.
   * (b) Uygulanan Çözüm: Serileştirme öncesi tüm kalıcı kayıt ve yedek kanallarının kullanacağı `cloneStateWithoutSecrets` yardımcısı eklendi.
   * @param {Object} [stateObj] - Klonlanacak durum nesnesi
   * @returns {Object} Gizli bilgiden arındırılmış durum kopyası
   */
  function cloneStateWithoutSecrets(stateObj) {
    const clean = sanitizeJsonTree(stateObj || KS.state) || {};
    if (!isPlainObject(clean.deployConfig)) {
      clean.deployConfig = {
        url: KS.assets.DEFAULT_STATE.deployConfig.url,
        token: ''
      };
    } else {
      clean.deployConfig.token = '';
    }
    return clean;
  }

  /**
   * Editör açıldığında ilk veriyi tarayıcı `localStorage` alanından (`KS.config.STORAGE_KEY`)
   * yükleyip varsayılan şemayla birleştirir.
   * @returns {Object} Başlangıç durum nesnesi
   */
  function loadInitialState() {
    const defaults = sanitizeJsonTree(KS.assets.DEFAULT_STATE);
    let local = null;
    try {
      const raw = localStorage.getItem(KS.config.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const extracted = extractRawStateFromSaveObject(parsed);
        if (extracted) local = extracted;
      }
    } catch (e) {}

    if (local) {
      return normalizeLoadedState(deepMerge(defaults, local));
    }
    return normalizeLoadedState(defaults);
  }

  /**
   * Editörün çalışma konumu, aktif sürüm ve zaman damgası/revizyon (`__editorMeta`) bilgilerini günceller.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: Açılışta `localStorage` boşken `kayıtlar/` taraması sürerken kullanıcının sekme veya ekran boyutu değiştirmesi (`isContentEdit=false`) `__editorMeta.savedAt` alanına sahte `Date.now()` yazıyor ve `loadLatestSaveFromActiveSource(false)` işlevinin diskteki en son kaydı otomatik yüklemesini kalıcı olarak engelliyordu.
   * (b) Uygulanan Çözüm: `savedAt` ve `revision` güncellemeleri yalnızca gerçek içerik değişiklikleriyle (`isContentEdit === true`) sınırlandırıldı; `updateState` içine `FORBIDDEN_KEYS` koruması eklendi.
   * @param {boolean} isContentEdit - İçerik değişikliği ise true (`savedAt` ve `revision` artırılır)
   */
  function updateEditorMeta(isContentEdit) {
    if (!isPlainObject(KS.state.__editorMeta)) {
      KS.state.__editorMeta = {};
    }
    KS.state.__editorMeta.version = KS.config.EDITOR_VERSION;
    KS.state.__editorMeta.activeTab = KS.ui.activeTab;
    KS.state.__editorMeta.currentPreviewPage = isValidPreviewPage(KS.ui.currentPreviewPage)
      ? KS.ui.currentPreviewPage
      : 'dosya-masasi';
    KS.state.__editorMeta.currentPreviewAnchor = KS.ui.currentPreviewAnchor || '';
    KS.state.__editorMeta.viewport = KS.ui.currentViewport;
    if (isContentEdit) {
      KS.state.__editorMeta.savedAt = Date.now();
      KS.state.__editorMeta.revision = (Number(KS.state.__editorMeta.revision) || 0) + 1;
    }
  }

  /**
   * Nokta notasyonuyla belirtilen (örn. 'site.title', 'theme.accentTone') editör durum alanını günceller,
   * değişikliği kaydeder ve canlı önizlemeyi yeniler.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: `updateState` çağrısı `deployConfig.token` yoluna yazmaya veya yol üzerinde kendi özelliği dışı prototip erişimine izin verebiliyordu.
   * (b) Uygulanan Çözüm: `deployConfig.token` yazımı engellendi ve her segmentte `Object.prototype.hasOwnProperty.call` kontrolü eklendi.
   * @param {string} path - Güncellenecek durum yolu
   * @param {*} val - Yeni değer
   */
  function updateState(path, val) {
    const cleanPath = String(path || '').trim();
    if (!cleanPath || cleanPath === 'deployConfig.token') return;
    const parts = cleanPath.split('.').filter(Boolean);
    if (!parts.length || parts.some(p => FORBIDDEN_KEYS.has(p))) return;
    let obj = KS.state;
    for (let i = 0; i < parts.length - 1; i++) {
      const key = parts[i];
      if (!Object.prototype.hasOwnProperty.call(obj, key) || !isPlainObject(obj[key])) {
        obj[key] = {};
      }
      obj = obj[key];
    }
    obj[parts[parts.length - 1]] = val;
    if (typeof KS.api.persistState === 'function') KS.api.persistState(true);
    if (typeof KS.api.scheduleLivePreview === 'function') {
      KS.api.scheduleLivePreview();
    } else if (typeof KS.api.updateLivePreview === 'function') {
      KS.api.updateLivePreview();
    }
  }

  // Başlangıç durumunu ve arayüz konumunu yükle
  KS.state = loadInitialState();
  KS.ui.activeTab = (KS.state.__editorMeta && KS.state.__editorMeta.activeTab) || 'tab-dossiers';
  KS.ui.currentPreviewPage = (KS.state.__editorMeta && KS.state.__editorMeta.currentPreviewPage) || 'dosya-masasi';
  KS.ui.currentPreviewAnchor = (KS.state.__editorMeta && KS.state.__editorMeta.currentPreviewAnchor) || '';
  KS.ui.currentViewport = (KS.state.__editorMeta && KS.state.__editorMeta.viewport) || 'desktop';
  KS.ui.expandedDossierId = null;

  // Global `window.state` erişimini her zaman canlı `KS.state` örneğine yönlendir
  try {
    Object.defineProperty(window, 'state', {
      get: function () { return KS.state; },
      set: function (nextState) { KS.state = nextState; },
      configurable: true
    });
  } catch (e) {
    window.state = KS.state;
  }

  KS.exportGlobals({
    deepMerge,
    extractRawStateFromSaveObject,
    normalizeSingleDossier,
    normalizeSingleActivity,
    normalizeSingleNewsItem,
    normalizeLoadedState,
    cloneStateWithoutSecrets,
    loadInitialState,
    updateEditorMeta,
    updateState
  });
});
