/**
 * @fileoverview Kamusal dosyalardaki isimlendirilmiş görseller (`scopeImages[].name`)
 * için deterministik Türkçe slug normalizasyonu, dosya içi çakışma önleme (`-2`, `-3`),
 * Markdown bağlantı hedeflerini koruyan güvenli `#görsel-ismi#` belirteç ayrıştırması,
 * eşleşmeyen belirteç tespiti, yeniden adlandırmada referans güncelleme ve
 * tekrar önlemeli / geçerli HTML5 `ImageObject` figür bağlamı sağlar.
 *
 * Yalnızca editör ve statik site derleyicisi katmanında çalışır; dışa aktarılan
 * Zero-JS statik site çıktısına kesinlikle sızmaz.
 */
window.KarapurcekStudio.registerModule('generator/inline-image-resolver', function (KS) {
  'use strict';

  const {
    escapeHtml,
    sanitizeStaticMediaSrc,
    formatTurkishDate,
    parseTurkishDateToIso
  } = KS.utils;

  const MAX_IMAGE_KEY_LENGTH = 64;
  // Başta alfanümerik/altçizgi/& olmamalı (HTML entity veya kelime ortasını atlar)
  const TOKEN_CORE_RE = /^#([A-Za-z0-9\u00C7\u00E7\u011E\u011F\u0130I\u0131\u00D6\u00F6\u015E\u015F\u00DC\u00FC][A-Za-z0-9\u00C7\u00E7\u011E\u011F\u0130I\u0131\u00D6\u00F6\u015E\u015F\u00DC\u00FC_-]{0,79})#/;
  const PREV_WORD_RE = /[A-Za-z0-9_&\u00C7\u00E7\u011E\u011F\u0130I\u0131\u00D6\u00F6\u015E\u015F\u00DC\u00FC]/;
  const NEXT_WORD_RE = /[A-Za-z0-9_\u00C7\u00E7\u011E\u011F\u0130I\u0131\u00D6\u00F6\u015E\u015F\u00DC\u00FC]/;

  /**
   * Verilen ham metni görsel anahtarı (ASCII küçük harf tireli slug) biçimine indirger.
   * @param {*} rawName - Ham görsel adı veya dosya adı
   * @param {string} [fallback='gorsel'] - Boş sonuçta kullanılacak yedek anahtar
   * @returns {string} Normalleştirilmiş güvenli anahtar
   */
  function normalizeImageKey(rawName, fallback = 'gorsel') {
    const safeFallback = String(fallback || 'gorsel').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'gorsel';
    const raw = String(rawName || '').trim();
    if (!raw) return safeFallback;
    const slug = (KS.generator && typeof KS.generator.normalizeTurkishSlug === 'function')
      ? KS.generator.normalizeTurkishSlug(raw, safeFallback)
      : (KS.utils && typeof KS.utils.slugifyTurkish === 'function'
          ? KS.utils.slugifyTurkish(raw)
          : raw.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''));
    const trimmed = String(slug || safeFallback).slice(0, MAX_IMAGE_KEY_LENGTH).replace(/-+$/g, '');
    return trimmed || safeFallback;
  }

  /**
   * Dosya adından (uzantıyı temizleyerek) deterministik görsel anahtarı türetir.
   * @param {string} fileName - Yüklenen dosya adı (ör. `Kaldırım Onarımı.PNG`)
   * @param {string} [fallback='gorsel'] - Boş sonuç yedeği
   * @returns {string} Temiz görsel anahtarı
   */
  function deriveImageKeyFromFilename(fileName, fallback = 'gorsel') {
    const baseName = String(fileName || '')
      .replace(/^.*[\\/]/, '')
      .replace(/\.[A-Za-z0-9]{1,8}$/, '')
      .trim();
    return normalizeImageKey(baseName, fallback);
  }

  /**
   * Aynı kamusal dosya içindeki görseller arasında benzersiz bir anahtar üretir.
   * Çakışma varsa `-2`, `-3`, ... sonekini deterministik biçimde ekler.
   * @param {*} rawKey - Aday görsel adı
   * @param {Array<Object>} existingImages - Aynı dosyanın mevcut `scopeImages` dizisi
   * @param {string} [ignoreId] - Yeniden adlandırılan görselin kendi `id` değeri
   * @param {string} [fallback='gorsel'] - Boş aday yedeği
   * @returns {string} Benzersiz görsel anahtarı
   */
  function ensureUniqueImageKey(rawKey, existingImages, ignoreId, fallback = 'gorsel') {
    const base = normalizeImageKey(rawKey, fallback);
    const used = new Set();
    (Array.isArray(existingImages) ? existingImages : []).forEach(item => {
      if (!item || typeof item !== 'object') return;
      if (ignoreId && item.id === ignoreId) return;
      if (item.name) {
        used.add(normalizeImageKey(item.name, 'gorsel'));
      }
    });
    if (!used.has(base)) return base;
    let suffix = 2;
    while (suffix < 10000) {
      const prefix = base.slice(0, MAX_IMAGE_KEY_LENGTH - String(suffix).length - 1).replace(/-+$/g, '') || 'gorsel';
      const candidate = `${prefix}-${suffix}`;
      if (!used.has(candidate)) return candidate;
      suffix += 1;
    }
    return `${base.slice(0, 48)}-${Date.now()}`;
  }

  /**
   * Dizideki tüm görsellerin geçerli ve benzersiz `name` alanına sahip olmasını sağlar.
   * Eski kayıtların görsellerinde `name` yoksa `alt`, `caption` veya `gorsel-N` üzerinden üretir.
   * @param {Array<Object>} images - Görsel listesi
   */
  function ensureAllScopeImageKeys(images) {
    if (!Array.isArray(images)) return;
    const used = new Set();
    images.forEach((img, idx) => {
      if (!img || typeof img !== 'object') return;
      const seed = String(img.name || '').trim() ||
        String(img.alt || '').trim().split(/\s+/).slice(0, 4).join(' ') ||
        String(img.caption || '').trim().split(/\s+/).slice(0, 4).join(' ') ||
        `gorsel-${idx + 1}`;
      let base = normalizeImageKey(seed, `gorsel-${idx + 1}`);
      let candidate = base;
      let suffix = 2;
      while (used.has(candidate)) {
        const prefix = base.slice(0, MAX_IMAGE_KEY_LENGTH - String(suffix).length - 1).replace(/-+$/g, '') || 'gorsel';
        candidate = `${prefix}-${suffix}`;
        suffix += 1;
      }
      used.add(candidate);
      img.name = candidate;
    });
  }

  /**
   * Tek satırlık veya çok satırlı metni Markdown `[Etiket](hedef)` bağlantı hedeflerini
   * bozmadan `text` ve `image-token` (`#görsel-ismi#`) parçalarına ayırır.
   * @param {string} text - Ayrıştırılacak ham metin
   * @returns {Array<{type: 'text'|'image-token', value?: string, raw?: string, key?: string}>}
   */
  function splitTextByImageTokens(text) {
    const src = String(text || '');
    if (!src || src.indexOf('#') === -1) {
      return src ? [{ type: 'text', value: src }] : [];
    }

    const parts = [];
    let buffer = '';
    let i = 0;

    function flushBuffer() {
      if (!buffer) return;
      parts.push({ type: 'text', value: buffer });
      buffer = '';
    }

    while (i < src.length) {
      // Markdown bağlantı yapısını ([etiket](hedef)) koru — URL içindeki #...# belirteç sayılmaz
      if (src.charAt(i) === '[') {
        const closeBracket = src.indexOf(']', i + 1);
        if (closeBracket > i + 1 && src.charAt(closeBracket + 1) === '(') {
          const closeParen = src.indexOf(')', closeBracket + 2);
          if (closeParen !== -1 && (closeParen - i) <= 680) {
            buffer += src.slice(i, closeParen + 1);
            i = closeParen + 1;
            continue;
          }
        }
      }

      if (src.charAt(i) === '#') {
        const prevChar = i > 0 ? src.charAt(i - 1) : '';
        if (!prevChar || !PREV_WORD_RE.test(prevChar)) {
          const slice = src.slice(i, i + 84);
          const m = slice.match(TOKEN_CORE_RE);
          if (m) {
            const fullToken = m[0];
            const nextIdx = i + fullToken.length;
            const nextChar = nextIdx < src.length ? src.charAt(nextIdx) : '';
            if (!nextChar || !NEXT_WORD_RE.test(nextChar)) {
              const normKey = normalizeImageKey(m[1], '');
              if (normKey) {
                flushBuffer();
                parts.push({
                  type: 'image-token',
                  raw: fullToken,
                  key: normKey
                });
                i = nextIdx;
                continue;
              }
            }
          }
        }
      }

      buffer += src.charAt(i);
      i += 1;
    }

    flushBuffer();
    return parts;
  }

  /**
   * Metindeki `#...#` belirteçlerinden görsel listesinde karşılığı olmayanları döner.
   * @param {string} text - Denetlenecek metin
   * @param {Array<Object>} scopeImages - Dosyanın mevcut görselleri
   * @returns {Array<string>} Eşleşmeyen ham belirteç listesi (benzersiz)
   */
  function findUnmatchedImageTokens(text, scopeImages) {
    const src = String(text || '');
    if (!src || src.indexOf('#') === -1) return [];
    const knownKeys = new Set();
    (Array.isArray(scopeImages) ? scopeImages : []).forEach(img => {
      if (!img || !img.src || !img.name) return;
      knownKeys.add(normalizeImageKey(img.name, ''));
    });

    const missing = [];
    const seen = new Set();
    splitTextByImageTokens(src).forEach(part => {
      if (part.type !== 'image-token') return;
      if (!knownKeys.has(part.key) && !seen.has(part.raw)) {
        seen.add(part.raw);
        missing.push(part.raw);
      }
    });
    return missing;
  }

  /**
   * Bir görselin anahtarı değiştirildiğinde metin içindeki eşleşen `#eski-isim#`
   * belirteçlerini (Markdown link hedeflerini bozmadan) `#yeni-isim#` ile değiştirir.
   * @param {string} text - Güncellenecek metin
   * @param {string} oldKey - Eski anahtar
   * @param {string} newKey - Yeni anahtar
   * @returns {{text: string, replacedCount: number}}
   */
  function replaceImageTokenInText(text, oldKey, newKey) {
    const src = String(text || '');
    const normOld = normalizeImageKey(oldKey, '');
    const normNew = normalizeImageKey(newKey, '');
    if (!src || !normOld || !normNew || normOld === normNew || src.indexOf('#') === -1) {
      return { text: src, replacedCount: 0 };
    }

    let replacedCount = 0;
    const out = splitTextByImageTokens(src).map(part => {
      if (part.type === 'image-token' && part.key === normOld) {
        replacedCount += 1;
        return `#${normNew}#`;
      }
      return part.type === 'text' ? part.value : part.raw;
    }).join('');

    return { text: out, replacedCount };
  }

  /**
   * Bir kamusal dosyadaki `#görsel-ismi#` belirteçlerini HTML çıktısında güvenle
   * çözümlemek ve metinde kullanılan / kullanılmayan görselleri ayırmak üzere
   * bağlam nesnesi oluşturur.
   * @param {Object} d - Kamusal dosya nesnesi
   * @param {Object} pageEntry - Rota kaydı
   * @param {Object} routeTable - Site rota tablosu
   * @param {Object} st - Editör durumu
   * @param {Object} [options] - `{ inlineAssets?: boolean, scopeMediaPlan?: Object }`
   * @returns {Object} Inline görsel çözümleme bağlamı
   */
  function createInlineImageContext(d, pageEntry, routeTable, st, options) {
    const opts = (options && typeof options === 'object') ? options : {};
    const inlineAssets = Boolean(opts.inlineAssets);
    const scopeMediaPlan = opts.scopeMediaPlan || null;
    const rawImages = Array.isArray(d && d.scopeImages) ? d.scopeImages : [];
    const geo = KS.generator.resolveGeoContext((st && st.site) || {});

    const prepared = [];
    const byKey = new Map();
    const usedKeys = new Set();
    const usedImageIds = new Set();
    const occurrenceCountById = new Map();

    rawImages.forEach((img, idx) => {
      if (!img || typeof img !== 'object') return;
      const mappedPath = (scopeMediaPlan && scopeMediaPlan.imageSrcMap) ? scopeMediaPlan.imageSrcMap.get(img) : '';
      const mappedMime = (scopeMediaPlan && scopeMediaPlan.imageMimeMap) ? scopeMediaPlan.imageMimeMap.get(img) : '';
      let src = '';
      let canonicalImgUrl = '';
      let encodingFormat = mappedMime || 'image/jpeg';

      if (inlineAssets) {
        src = sanitizeStaticMediaSrc(img.src, 'image');
        const mimeMatch = String(src || '').match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));/i);
        if (mimeMatch) {
          encodingFormat = mimeMatch[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : mimeMatch[1].toLowerCase();
        }
      } else {
        const candidatePath = mappedPath || (/^assets\/[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.(?:png|jpe?g|webp|gif)$/i.test(String(img.src || '').trim()) ? String(img.src).trim() : '');
        if (candidatePath) {
          const fromPath = String((pageEntry && pageEntry.canonicalPath) || '/index.html').replace(/^\/+/, '');
          const depth = Math.max(0, fromPath.split('/').length - 1);
          src = (depth > 0 ? '../'.repeat(depth) : '') + candidatePath;
          canonicalImgUrl = (routeTable && routeTable.baseUrl ? routeTable.baseUrl : '') + '/' + candidatePath;
          if (!mappedMime) {
            const lowerCand = candidatePath.toLowerCase();
            if (lowerCand.endsWith('.png')) encodingFormat = 'image/png';
            else if (lowerCand.endsWith('.webp')) encodingFormat = 'image/webp';
            else if (lowerCand.endsWith('.gif')) encodingFormat = 'image/gif';
            else encodingFormat = 'image/jpeg';
          }
        }
      }
      if (!src) return;

      const rawId = String(img.id || `g-${idx + 1}`).replace(/[^A-Za-z0-9_-]/g, '-');
      const safeId = rawId || `g-${idx + 1}`;

      const seedKey = String(img.name || '').trim() ||
        String(img.alt || '').trim().split(/\s+/).slice(0, 4).join(' ') ||
        String(img.caption || '').trim().split(/\s+/).slice(0, 4).join(' ') ||
        `gorsel-${idx + 1}`;
      let key = normalizeImageKey(seedKey, `gorsel-${idx + 1}`);
      let suffix = 2;
      while (usedKeys.has(key)) {
        const prefix = key.slice(0, MAX_IMAGE_KEY_LENGTH - String(suffix).length - 1).replace(/-+$/g, '') || 'gorsel';
        key = `${prefix}-${suffix}`;
        suffix += 1;
      }
      usedKeys.add(key);

      const altText = String(img.alt || '').trim() ||
        String(img.caption || '').trim() ||
        `${geo.placeName} — ${(d && d.title) || 'Kamusal dosya'} kapsam görseli ${idx + 1}`;
      const caption = String(img.caption || '').trim();
      const source = String(img.source || '').trim();
      const takenIso = parseTurkishDateToIso(img.takenAt);
      const takenTr = takenIso ? (formatTurkishDate(takenIso) || takenIso) : '';
      const width = Number(img.width) > 0 ? Math.round(Number(img.width)) : 0;
      const height = Number(img.height) > 0 ? Math.round(Number(img.height)) : 0;

      const item = {
        rawImg: img,
        safeId,
        key,
        src,
        canonicalImgUrl,
        encodingFormat,
        altText,
        caption,
        source,
        takenIso,
        takenTr,
        width,
        height
      };
      prepared.push(item);
      byKey.set(key, item);
    });

    function buildFigureWithLightbox(item, isInline) {
      const prevCount = occurrenceCountById.get(item.safeId) || 0;
      const nextCount = prevCount + 1;
      occurrenceCountById.set(item.safeId, nextCount);
      const instanceSuffix = nextCount > 1 ? `-${nextCount}` : '';
      const wAttr = item.width > 0 ? ` width="${item.width}"` : '';
      const hAttr = item.height > 0 ? ` height="${item.height}"` : '';
      const cardAnchorId = `kapsam-kart-${item.safeId}${instanceSuffix}`;
      const zoomId = `kapsam-buyut-${item.safeId}${instanceSuffix}`;
      const hasMetaRow = Boolean(item.takenIso || item.source);
      const hasCaptionBlock = Boolean(item.caption || hasMetaRow);
      const figClass = isInline ? 'scope-media-figure is-inline' : 'scope-media-figure';
      const dataKeyAttr = isInline ? ` data-image-key="${escapeHtml(item.key)}"` : '';
      const escapedSrc = escapeHtml(item.src);
      const escapedAlt = escapeHtml(item.altText);

      return `
              <figure id="${escapeHtml(cardAnchorId)}" class="${figClass}"${dataKeyAttr} itemprop="image" itemscope itemtype="https://schema.org/ImageObject">
                <meta itemprop="name" content="${escapedAlt}">
                <meta itemprop="encodingFormat" content="${escapeHtml(item.encodingFormat)}">
                ${item.width > 0 ? `<meta itemprop="width" content="${item.width}">` : ''}
                ${item.height > 0 ? `<meta itemprop="height" content="${item.height}">` : ''}
                ${item.canonicalImgUrl ? `<link itemprop="url" href="${escapeHtml(item.canonicalImgUrl)}">` : ''}
                <a class="scope-media-zoom-link" href="#${escapeHtml(zoomId)}" aria-label="${escapeHtml('Görseli büyüt: ' + item.altText)}">
                  <img class="scope-media-img" src="${escapedSrc}" alt="${escapedAlt}"${wAttr}${hAttr} loading="lazy" decoding="async" itemprop="contentUrl">
                  <span class="scope-media-zoom-hint" aria-hidden="true">Büyüt</span>
                </a>
                ${hasCaptionBlock ? `
                <figcaption class="scope-media-caption">
                  ${item.caption ? `<span class="scope-media-note" itemprop="caption description">${escapeHtml(item.caption)}</span>` : ''}
                  ${hasMetaRow ? `
                  <span class="scope-media-meta">
                    ${item.takenIso ? `<time itemprop="dateCreated" datetime="${escapeHtml(item.takenIso)}">${escapeHtml(item.takenTr)}</time>` : ''}
                    ${item.source ? `<span class="scope-media-source" itemprop="creditText">Kaynak: ${escapeHtml(item.source)}</span>` : ''}
                  </span>` : ''}
                </figcaption>` : ''}
              </figure>
              <div id="${escapeHtml(zoomId)}" class="scope-lightbox" role="dialog" aria-modal="true" aria-label="${escapeHtml('Büyütülmüş görsel: ' + item.altText)}">
                <a class="scope-lightbox-backdrop" href="#${escapeHtml(cardAnchorId)}" aria-label="Büyütülmüş görseli kapat"></a>
                <figure class="scope-lightbox-dialog">
                  <a class="scope-lightbox-close" href="#${escapeHtml(cardAnchorId)}" aria-label="Kapat">×</a>
                  <img class="scope-lightbox-img" src="${escapedSrc}" alt="${escapedAlt}"${wAttr}${hAttr} loading="lazy" decoding="async">
                  ${(item.caption || item.altText || hasMetaRow) ? `
                  <figcaption class="scope-lightbox-caption">
                    <span class="scope-media-note">${escapeHtml(item.caption || item.altText)}</span>
                    ${hasMetaRow ? `<span class="scope-media-meta">${item.takenIso ? `<time datetime="${escapeHtml(item.takenIso)}">${escapeHtml(item.takenTr)}</time>` : ''}${item.source ? `<span class="scope-media-source">Kaynak: ${escapeHtml(item.source)}</span>` : ''}</span>` : ''}
                  </figcaption>` : ''}
                </figure>
              </div>`;
    }

    function hasImageKey(normKey) {
      return Boolean(normKey && byKey.has(normKey));
    }

    function consumeInlineFigure(normKey) {
      const item = byKey.get(normKey);
      if (!item) return '';
      usedImageIds.add(item.safeId);
      return buildFigureWithLightbox(item, true);
    }

    function getUnusedImages() {
      return prepared.filter(item => !usedImageIds.has(item.safeId));
    }

    function getUsedKeySet() {
      const keys = new Set();
      prepared.forEach(item => {
        if (usedImageIds.has(item.safeId)) keys.add(item.key);
      });
      return keys;
    }

    function renderUnusedGallery() {
      const unused = getUnusedImages();
      if (!unused.length) return { inlineHtml: '', standaloneHtml: '' };
      const gridClass = unused.length === 1 ? 'scope-media-grid is-single' : 'scope-media-grid';
      const figuresHtml = unused.map(item => buildFigureWithLightbox(item, false)).join('');
      const innerBlock = `<div class="scope-media-block" role="region" aria-label="Dosya kapsamı görselleri">
              <div class="${gridClass}">${figuresHtml}
              </div>
            </div>`;
      return {
        inlineHtml: innerBlock,
        standaloneHtml: `<div class="scope-media-standalone">
              <h2 class="dossier-subheading">Dosya Kapsamı Görselleri</h2>
              ${innerBlock}
            </div>`
      };
    }

    /**
     * Bir düz metin parçasını `#görsel-ismi#` belirteçlerine göre bölüp,
     * metin parçalarını `textRenderer` ile `<p>` olarak, eşleşen görselleri ise
     * `<p>` dışında geçerli HTML5 `<figure>` + lightbox olarak döndürür.
     */
    function splitTextIntoParagraphAndFigureBlocks(rawText, paragraphClass, textRenderer) {
      const tokens = splitTextByImageTokens(rawText);
      const out = [];
      let textAccum = '';
      const cls = paragraphClass || 'dossier-paragraph';

      function flushText() {
        const cleaned = textAccum.trim();
        if (cleaned) {
          out.push(`<p class="${escapeHtml(cls)}">${textRenderer(cleaned)}</p>`);
        }
        textAccum = '';
      }

      tokens.forEach(part => {
        if (part.type === 'image-token' && hasImageKey(part.key)) {
          flushText();
          out.push(consumeInlineFigure(part.key));
          return;
        }
        textAccum += part.type === 'text' ? part.value : part.raw;
      });

      flushText();
      return out;
    }

    return {
      prepared,
      byKey,
      hasImageKey,
      consumeInlineFigure,
      getUnusedImages,
      getUsedKeySet,
      renderUnusedGallery,
      splitTextIntoParagraphAndFigureBlocks,
      hasAnyImage: prepared.length > 0
    };
  }

  /**
   * Bir kamusal dosyanın metin alanlarında (`body`, `solutionProposal`) hangi
   * görsel anahtarlarının fiilen referanslandığını hesaplar (editör rozetleri için).
   * @param {Object} dossier - Dosya nesnesi
   * @returns {Set<string>} Kullanılan normalleştirilmiş anahtar kümesi
   */
  function collectReferencedImageKeysInDossier(dossier) {
    const used = new Set();
    if (!dossier || typeof dossier !== 'object') return used;
    const knownKeys = new Set();
    (Array.isArray(dossier.scopeImages) ? dossier.scopeImages : []).forEach(img => {
      if (img && img.name) knownKeys.add(normalizeImageKey(img.name, ''));
    });
    if (!knownKeys.size) return used;

    const activeFields = dossier.solutionSectionEnabled === false
      ? [dossier.body]
      : [dossier.body, dossier.solutionProposal];
    activeFields.forEach(fieldText => {
      splitTextByImageTokens(fieldText).forEach(part => {
        if (part.type === 'image-token' && knownKeys.has(part.key)) {
          used.add(part.key);
        }
      });
    });
    return used;
  }

  KS.generator.inlineImage = {
    MAX_IMAGE_KEY_LENGTH,
    normalizeImageKey,
    deriveImageKeyFromFilename,
    ensureUniqueImageKey,
    ensureAllScopeImageKeys,
    splitTextByImageTokens,
    findUnmatchedImageTokens,
    replaceImageTokenInText,
    createInlineImageContext,
    collectReferencedImageKeysInDossier
  };
});
