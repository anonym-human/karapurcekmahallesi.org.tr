/**
 * @fileoverview Kamusal Dosyalar (`tab-dossiers`) modülündeki her dosyanın
 * "Dosya Kapsamı" bölümüne isteğe bağlı saha/kanıt görselleri (`scopeImages[]`)
 * ekleme, çoklu seçim, doğal boyut (`width`, `height`) algılama, alternatif metin (`alt`),
 * açıklama/kanıt notu (`caption`), isteğe bağlı tarih (`takenAt`) ve kaynak (`source`)
 * düzenleme, sıralama ve silme işlevlerini sağlar.
 *
 * Yalnızca editör katmanında çalışır; dışa aktarılan statik siteye sızmaz.
 */
window.KarapurcekStudio.registerModule('tabs/dossier-scope-media', function (KS) {
  'use strict';

  const {
    escapeHtml,
    sanitizeStaticMediaSrc,
    createUniqueId,
    getIsoDateString,
    parseTurkishDateToIso,
    showToast
  } = KS.utils;

  const MAX_SCOPE_IMAGE_BYTES = 3 * 1024 * 1024;
  const ALLOWED_SCOPE_IMAGE_MIMES = {
    'image/png': 'image/png',
    'image/jpeg': 'image/jpeg',
    'image/jpg': 'image/jpeg',
    'image/webp': 'image/webp',
    'image/gif': 'image/gif'
  };

  function getImgApi() {
    return (KS.generator && KS.generator.inlineImage) || null;
  }

  function findDossierById(dossierId) {
    if (!Array.isArray(KS.state && KS.state.dossiers)) return null;
    return KS.state.dossiers.find(d => d && d.id === dossierId) || null;
  }

  function findDossierCardEl(dossierId) {
    const cards = document.querySelectorAll('[data-dossier-id]');
    const expected = String(dossierId || '');
    for (let i = 0; i < cards.length; i++) {
      if (cards[i].getAttribute('data-dossier-id') === expected) return cards[i];
    }
    return null;
  }

  function findScopeImageEl(dossierId, imgId) {
    const cards = document.querySelectorAll('[data-dossier-id]');
    const expectedDossier = String(dossierId || '');
    const expectedImg = String(imgId || '');
    for (let i = 0; i < cards.length; i++) {
      if (cards[i].getAttribute('data-dossier-id') !== expectedDossier) continue;
      const rows = cards[i].querySelectorAll('[data-scope-img-id]');
      for (let j = 0; j < rows.length; j++) {
        if (rows[j].getAttribute('data-scope-img-id') === expectedImg) {
          return rows[j];
        }
      }
    }
    return null;
  }

  function resolveAllowedImageMime(file) {
    if (!file) return '';
    const rawMime = String(file.type || '').trim().toLowerCase();
    if (rawMime && Object.prototype.hasOwnProperty.call(ALLOWED_SCOPE_IMAGE_MIMES, rawMime)) {
      return ALLOWED_SCOPE_IMAGE_MIMES[rawMime];
    }
    const lowerName = String(file.name || '').toLowerCase();
    if (lowerName.endsWith('.png')) return 'image/png';
    if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
    if (lowerName.endsWith('.webp')) return 'image/webp';
    if (lowerName.endsWith('.gif')) return 'image/gif';
    return '';
  }

  function syncDossierScopeSummary(dossier) {
    if (!dossier) return;
    if (typeof KS.api.refreshDossierSummaryDom === 'function') {
      KS.api.refreshDossierSummaryDom(dossier);
    }
  }

  /**
   * Tek bir yerel görsel dosyasını MIME, boyut (<= 3 MB), güvenlik şeması ve
   * doğal piksel boyutu (`Image.naturalWidth/Height`) yönünden doğrulayarak okur.
   */
  function readValidatedScopeImage(file) {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error('Geçerli bir dosya seçilmedi.'));
        return;
      }
      const targetMime = resolveAllowedImageMime(file);
      if (!targetMime) {
        reject(new Error(`"${file.name || 'Dosya'}" desteklenmeyen biçimde. Yalnızca PNG, JPEG, WebP veya GIF yüklenebilir.`));
        return;
      }
      if (typeof file.size === 'number' && file.size > MAX_SCOPE_IMAGE_BYTES) {
        reject(new Error(`"${file.name || 'Görsel'}" 3 MB sınırını aşıyor.`));
        return;
      }
      const reader = new FileReader();
      reader.onload = function (ev) {
        let dataUrl = String((ev && ev.target && ev.target.result) || '');
        if (dataUrl.startsWith('data:;base64,')) {
          dataUrl = 'data:' + targetMime + ';base64,' + dataUrl.slice('data:;base64,'.length);
        }
        const cleanSrc = sanitizeStaticMediaSrc(dataUrl, 'image');
        if (!cleanSrc) {
          reject(new Error(`"${file.name || 'Görsel'}" güvenlik doğrulamasından geçemedi.`));
          return;
        }
        const probeImg = new Image();
        probeImg.onload = function () {
          const w = Number(probeImg.naturalWidth) || 0;
          const h = Number(probeImg.naturalHeight) || 0;
          if (w <= 0 || h <= 0) {
            reject(new Error(`"${file.name || 'Görsel'}" geçerli piksel boyutları taşımıyor.`));
            return;
          }
          resolve({
            src: cleanSrc,
            width: Math.min(10000, Math.round(w)),
            height: Math.min(10000, Math.round(h)),
            fileName: String(file.name || '').trim()
          });
        };
        probeImg.onerror = function () {
          reject(new Error(`"${file.name || 'Görsel'}" bozuk veya geçerli bir resim dosyası değil.`));
        };
        probeImg.src = cleanSrc;
      };
      reader.onerror = function () {
        reject(new Error(`"${file.name || 'Görsel'}" okunamadı.`));
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Metin alanlarındaki (`body`, `solutionProposal`) eşleşmeyen `#...#` belirteç
   * uyarılarını ve her görsel kartındaki "Metinde kullanıldı / Sabit alanda" rozetlerini
   * odak kaybı olmadan canlı günceller.
   * @param {Object} dossier - Dosya nesnesi
   */
  function refreshDossierImageTokenIndicators(dossier) {
    if (!dossier) return;
    const imgApi = getImgApi();
    if (!imgApi) return;

    const images = Array.isArray(dossier.scopeImages) ? dossier.scopeImages : [];
    const usedKeys = imgApi.collectReferencedImageKeysInDossier(dossier);

    const bodyWarnEl = document.getElementById('dossierBodyTokenWarn_' + dossier.id);
    if (bodyWarnEl) {
      const missingBody = imgApi.findUnmatchedImageTokens(dossier.body, images);
      if (missingBody.length) {
        bodyWarnEl.style.display = 'block';
        bodyWarnEl.textContent = `Uyarı: Bu metinde eşleşmeyen görsel belirteci var (${missingBody.join(', ')}). Kırık görsel üretilmez; belirteç düz metin olarak bırakılır.`;
      } else {
        bodyWarnEl.style.display = 'none';
        bodyWarnEl.textContent = '';
      }
    }

    const solWarnEl = document.getElementById('dossierSolutionTokenWarn_' + dossier.id);
    if (solWarnEl) {
      if (dossier.solutionSectionEnabled === false) {
        solWarnEl.style.display = 'none';
        solWarnEl.textContent = '';
      } else {
        const missingSol = imgApi.findUnmatchedImageTokens(dossier.solutionProposal, images);
        if (missingSol.length) {
          solWarnEl.style.display = 'block';
          solWarnEl.textContent = `Uyarı: Bu alanda eşleşmeyen görsel belirteci var (${missingSol.join(', ')}). Kırık görsel üretilmez; belirteç düz metin olarak bırakılır.`;
        } else {
          solWarnEl.style.display = 'none';
          solWarnEl.textContent = '';
        }
      }
    }

    const cardEl = findDossierCardEl(dossier.id);
    if (!cardEl) return;
    images.forEach(img => {
      if (!img || !img.id) return;
      const rowEl = findScopeImageEl(dossier.id, img.id);
      if (!rowEl) return;
      const badgeEl = rowEl.querySelector('.scope-placement-badge');
      if (!badgeEl) return;
      const normKey = imgApi.normalizeImageKey(img.name, '');
      const isInline = Boolean(normKey && usedKeys.has(normKey));
      badgeEl.classList.toggle('is-inline', isInline);
      badgeEl.textContent = isInline ? 'Metinde kullanıldı' : 'Sabit alanda gösteriliyor';
    });
  }

  function renderUnmatchedTokenWarningHtml(elementId, text, scopeImages) {
    const imgApi = getImgApi();
    const missing = imgApi ? imgApi.findUnmatchedImageTokens(text, scopeImages) : [];
    const safeId = escapeHtml(elementId);
    if (!missing.length) {
      return `<div id="${safeId}" class="scope-token-warning" role="status" style="display:none;"></div>`;
    }
    return `<div id="${safeId}" class="scope-token-warning" role="status">Uyarı: Bu metinde eşleşmeyen görsel belirteci var (${escapeHtml(missing.join(', '))}). Kırık görsel üretilmez; belirteç düz metin olarak bırakılır.</div>`;
  }

  /**
   * "Dosya Kapsamı" alanına bir veya birden fazla yerel görsel ekler ve
   * her görsele dosya içinde benzersiz, temiz Türkçe-uyumlu anahtar (`name`) atar.
   */
  function addDossierScopeImages(dossierId, inputEl) {
    const dossier = findDossierById(dossierId);
    const fileList = inputEl && inputEl.files ? Array.from(inputEl.files) : [];
    if (!dossier || !fileList.length) return;
    if (!Array.isArray(dossier.scopeImages)) dossier.scopeImages = [];

    const imgApi = getImgApi();
    const todayIso = getIsoDateString(new Date());
    let addedCount = 0;
    const assignedNames = [];
    const errors = [];

    Promise.all(
      fileList.map(file =>
        readValidatedScopeImage(file)
          .then(res => ({ ok: true, res }))
          .catch(err => ({ ok: false, error: (err && err.message) || 'Görsel eklenemedi.' }))
      )
    ).then(results => {
      results.forEach(outcome => {
        if (!outcome.ok) {
          errors.push(outcome.error);
          return;
        }
        const imgId = createUniqueId('kapsam-gorsel-', dossier.scopeImages);
        const derivedBase = imgApi
          ? imgApi.deriveImageKeyFromFilename(outcome.res.fileName, 'gorsel')
          : 'gorsel';
        const uniqueName = imgApi
          ? imgApi.ensureUniqueImageKey(derivedBase, dossier.scopeImages, null, 'gorsel')
          : `gorsel-${dossier.scopeImages.length + 1}`;
        dossier.scopeImages.push({
          id: imgId,
          name: uniqueName,
          src: outcome.res.src,
          alt: '',
          caption: '',
          takenAt: todayIso,
          source: '',
          width: outcome.res.width,
          height: outcome.res.height
        });
        assignedNames.push(`#${uniqueName}#`);
        addedCount += 1;
      });

      if (addedCount > 0) {
        dossier.updatedAt = todayIso;
        syncDossierScopeSummary(dossier);
        KS.api.persistState(true);
        KS.api.renderTabContent();
        KS.api.updateLivePreview();
      }

      if (addedCount > 0 && errors.length === 0) {
        showToast(addedCount === 1
          ? `Görsel eklendi. Metne eklemek için ${assignedNames[0]} yazabilirsiniz.`
          : `${addedCount} görsel eklendi (${assignedNames.slice(0, 3).join(', ')}${assignedNames.length > 3 ? '…' : ''}).`);
      } else if (addedCount > 0 && errors.length > 0) {
        showToast(`${addedCount} görsel eklendi; ${errors.length} dosya atlandı: ${errors[0]}`);
      } else if (errors.length > 0) {
        showToast('Hata: ' + errors[0]);
      }
    }).finally(() => {
      if (inputEl) inputEl.value = '';
    });
  }

  /**
   * Görsel adı düzenlenirken odak kaybetmeden aday `#belirtec#` önizlemesini ve
   * çakışma bilgisini canlı gösterir; asıl kayıt `onblur`/Enter anında yapılır.
   */
  function previewDossierScopeImageName(dossierId, imgId, rawVal) {
    const dossier = findDossierById(dossierId);
    const imgApi = getImgApi();
    if (!dossier || !Array.isArray(dossier.scopeImages) || !imgApi) return;
    const rowEl = findScopeImageEl(dossierId, imgId);
    if (!rowEl) return;
    const candidate = imgApi.ensureUniqueImageKey(rawVal, dossier.scopeImages, imgId, 'gorsel');
    const normalizedRaw = imgApi.normalizeImageKey(rawVal, 'gorsel');
    const pillEl = rowEl.querySelector('.scope-token-pill');
    if (pillEl) {
      pillEl.textContent = `#${candidate}#`;
    }
    const hintEl = rowEl.querySelector('.scope-key-hint');
    if (hintEl) {
      if (normalizedRaw && candidate !== normalizedRaw) {
        hintEl.textContent = `Bu isim başka bir görselde kullanılıyor; kaydedildiğinde otomatik #${candidate}# olarak atanır.`;
      } else {
        hintEl.textContent = `Metinde #${candidate}# şeklinde kullanın. İsim değişirse metindeki eşleşen referanslar da otomatik güncellenir.`;
      }
    }
  }

  /**
   * Görselin benzersiz anahtarını (`name`) çakışma kontrolüyle günceller ve
   * `body` / `solutionProposal` içindeki `#eski-isim#` referanslarını tutarlı eşitler.
   */
  function renameDossierScopeImage(dossierId, imgId, rawVal) {
    const dossier = findDossierById(dossierId);
    const imgApi = getImgApi();
    if (!dossier || !Array.isArray(dossier.scopeImages) || !imgApi) return;
    const img = dossier.scopeImages.find(item => item && item.id === imgId);
    if (!img) return;

    const oldName = imgApi.normalizeImageKey(img.name, 'gorsel');
    const normalizedRaw = imgApi.normalizeImageKey(rawVal, 'gorsel');
    const nextName = imgApi.ensureUniqueImageKey(rawVal, dossier.scopeImages, imgId, 'gorsel');
    const hadCollision = Boolean(normalizedRaw && nextName !== normalizedRaw);

    if (nextName === oldName) {
      const rowEl = findScopeImageEl(dossierId, imgId);
      const inputEl = rowEl ? rowEl.querySelector('.scope-name-input') : null;
      if (inputEl && inputEl.value !== nextName) inputEl.value = nextName;
      previewDossierScopeImageName(dossierId, imgId, nextName);
      return;
    }

    img.name = nextName;
    let totalReplaced = 0;

    const bodyRes = imgApi.replaceImageTokenInText(dossier.body || '', oldName, nextName);
    if (bodyRes.replacedCount > 0) {
      dossier.body = bodyRes.text;
      totalReplaced += bodyRes.replacedCount;
    }

    const solRes = imgApi.replaceImageTokenInText(dossier.solutionProposal || '', oldName, nextName);
    if (solRes.replacedCount > 0) {
      dossier.solutionProposal = solRes.text;
      totalReplaced += solRes.replacedCount;
    }

    dossier.updatedAt = getIsoDateString(new Date());
    syncDossierScopeSummary(dossier);
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();

    const parts = [`Görsel adı #${nextName}# olarak güncellendi.`];
    if (hadCollision) parts.push('Çakışma nedeniyle benzersiz sonek eklendi.');
    if (totalReplaced > 0) parts.push(`Metindeki ${totalReplaced} referans otomatik eşitlendi.`);
    showToast(parts.join(' '));
  }

  /**
   * `#<görsel-ismi>#` belirtecini panoya kopyalar.
   */
  function copyDossierScopeImageToken(dossierId, imgId) {
    const dossier = findDossierById(dossierId);
    const imgApi = getImgApi();
    if (!dossier || !Array.isArray(dossier.scopeImages)) return;
    const img = dossier.scopeImages.find(item => item && item.id === imgId);
    if (!img) return;
    const key = imgApi ? imgApi.normalizeImageKey(img.name, 'gorsel') : (img.name || 'gorsel');
    const token = `#${key}#`;

    function fallbackCopy() {
      try {
        const temp = document.createElement('textarea');
        temp.value = token;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
        showToast(`${token} panoya kopyalandı.`);
      } catch (e) {
        showToast(`Belirteç: ${token}`);
      }
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(token)
        .then(() => showToast(`${token} panoya kopyalandı.`))
        .catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  /**
   * `#<görsel-ismi>#` belirtecini dosyanın Ana Metin (`body`) alanındaki imleç
   * konumuna tek tıkla ekler ve canlı önizlemeyi günceller.
   */
  function insertDossierScopeImageToken(dossierId, imgId) {
    const dossier = findDossierById(dossierId);
    const imgApi = getImgApi();
    if (!dossier || !Array.isArray(dossier.scopeImages)) return;
    const img = dossier.scopeImages.find(item => item && item.id === imgId);
    if (!img) return;
    const key = imgApi ? imgApi.normalizeImageKey(img.name, 'gorsel') : (img.name || 'gorsel');
    const token = `#${key}#`;

    const textarea = document.getElementById('dossier-body-' + dossier.id);
    if (!textarea) {
      const current = String(dossier.body || '');
      const next = current ? `${current}\n\n${token}` : token;
      if (typeof KS.api.updateDossierField === 'function') {
        KS.api.updateDossierField(dossier.id, 'body', next);
      }
      refreshDossierImageTokenIndicators(dossier);
      showToast(`${token} Ana Metin sonuna eklendi.`);
      return;
    }

    const start = Number.isInteger(textarea.selectionStart) ? textarea.selectionStart : textarea.value.length;
    const end = Number.isInteger(textarea.selectionEnd) ? textarea.selectionEnd : start;
    const before = textarea.value.slice(0, start);
    const after = textarea.value.slice(end);
    const padBefore = before && !/\n\n$/.test(before)
      ? (/\n$/.test(before) ? '\n' : '\n\n')
      : '';
    const padAfter = after && !/^\n\n/.test(after)
      ? (/^\n/.test(after) ? '\n' : '\n\n')
      : '';
    const nextVal = before + padBefore + token + padAfter + after;
    textarea.value = nextVal;
    const caret = (before + padBefore + token).length;
    try {
      textarea.focus();
      textarea.setSelectionRange(caret, caret);
    } catch (e) {}

    if (typeof KS.api.updateDossierField === 'function') {
      KS.api.updateDossierField(dossier.id, 'body', nextVal);
    } else {
      dossier.body = nextVal;
      KS.api.persistState(true);
      KS.api.updateLivePreview();
    }
    refreshDossierImageTokenIndicators(dossier);
    showToast(`${token} Ana Metin içine eklendi.`);
  }

  /**
   * Kapsam görselinin metin/tarih alanını (`alt`, `caption`, `takenAt`, `source`)
   * odak kaybı yaratmadan günceller.
   */
  function updateDossierScopeImageField(dossierId, imgId, fieldKey, val) {
    const dossier = findDossierById(dossierId);
    if (!dossier || !Array.isArray(dossier.scopeImages)) return;
    const img = dossier.scopeImages.find(item => item && item.id === imgId);
    if (!img) return;

    if (fieldKey === 'takenAt') {
      const trimmed = String(val || '').trim();
      img.takenAt = trimmed ? (parseTurkishDateToIso(trimmed) || '') : '';
    } else if (fieldKey === 'alt' || fieldKey === 'caption' || fieldKey === 'source') {
      img[fieldKey] = String(val || '');
    } else {
      return;
    }

    if (fieldKey === 'alt') {
      const rowEl = findScopeImageEl(dossierId, imgId);
      const warnEl = rowEl ? rowEl.querySelector('.scope-alt-warning') : null;
      if (warnEl) {
        warnEl.style.display = String(img.alt || '').trim() ? 'none' : 'block';
      }
    }

    dossier.updatedAt = getIsoDateString(new Date());
    syncDossierScopeSummary(dossier);
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * Kapsam görselinin sırasını yukarı (`-1`) veya aşağı (`+1`) taşır.
   */
  function moveDossierScopeImage(dossierId, imgId, delta) {
    const dossier = findDossierById(dossierId);
    if (!dossier || !Array.isArray(dossier.scopeImages) || dossier.scopeImages.length < 2) return;
    const idx = dossier.scopeImages.findIndex(item => item && item.id === imgId);
    if (idx === -1) return;
    const nextIdx = idx + (delta < 0 ? -1 : 1);
    if (nextIdx < 0 || nextIdx >= dossier.scopeImages.length) return;
    const [moved] = dossier.scopeImages.splice(idx, 1);
    dossier.scopeImages.splice(nextIdx, 0, moved);
    dossier.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast(delta < 0 ? 'Görsel yukarı taşındı.' : 'Görsel aşağı taşındı.');
  }

  /**
   * Belirtilen kapsam görselini dosyadan kaldırır.
   */
  function deleteDossierScopeImage(dossierId, imgId) {
    const dossier = findDossierById(dossierId);
    if (!dossier || !Array.isArray(dossier.scopeImages)) return;
    const idx = dossier.scopeImages.findIndex(item => item && item.id === imgId);
    if (idx === -1) return;
    dossier.scopeImages.splice(idx, 1);
    dossier.updatedAt = getIsoDateString(new Date());
    syncDossierScopeSummary(dossier);
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Dosya kapsamı görseli kaldırıldı.');
  }

  /**
   * Editör içinde "Dosya Kapsamı Görselleri" alt bölümünün HTML'ini üretir.
   * @param {Object} dossier - Dosya nesnesi
   * @returns {string} HTML parçası
   */
  function renderDossierScopeImagesEditorHtml(dossier) {
    const d = dossier || {};
    const dossierId = escapeHtml(d.id || '');
    const images = Array.isArray(d.scopeImages) ? d.scopeImages : [];
    const imgApi = getImgApi();
    if (imgApi && typeof imgApi.ensureAllScopeImageKeys === 'function') {
      imgApi.ensureAllScopeImageKeys(images);
    }
    const usedKeys = (imgApi && typeof imgApi.collectReferencedImageKeysInDossier === 'function')
      ? imgApi.collectReferencedImageKeysInDossier(d)
      : new Set();

    return `
            <!-- Dosya Kapsamı Görselleri (İsteğe Bağlı — Saha ve Kanıt Fotoğrafları) -->
            <div class="dossier-sub-section" data-scope-images-section="${dossierId}">
              <div class="dossier-sub-header">
                <span>Dosya Kapsamı Görselleri (<span class="dossier-scope-img-count">${images.length}</span>) <small style="font-weight:400; color:var(--studio-muted);">(İsteğe Bağlı)</small></span>
                <label class="btn-sm action-btn primary" for="scope-add-img-${dossierId}" style="cursor:pointer; margin:0;">+ Görsel Ekle</label>
                <input type="file" id="scope-add-img-${dossierId}" accept="image/png,image/jpeg,image/webp,image/gif" multiple style="display:none;" onchange="addDossierScopeImages(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this)">
              </div>
              <p class="scope-media-editor-hint">Karapürçek Mahallesi’ndeki mevcut durumu, saha kanıtını veya iyileştirme önerisini belgeleyen görseller (PNG, JPEG, WebP, GIF — en fazla 3 MB). Her görsele otomatik benzersiz bir isim atanır; metin içinde istediğiniz yere <code>#kaldirim-onarimi#</code> şeklinde yazarak yerleştirebilirsiniz. Metinde kullanılmayan görseller <code>## Dosya Kapsamı</code> altında veya metnin sonunda geriye dönük uyumlu biçimde gösterilmeye devam eder.</p>
              ${images.length === 0 ? '<div class="scope-media-empty-note">Henüz dosya kapsamı görseli eklenmedi. Görsel eklenmediğinde ziyaretçi sayfasında boş bir çerçeve gösterilmez.</div>' : images.map((img, iIdx) => {
                const imgId = escapeHtml(img.id || '');
                const imgKey = imgApi ? imgApi.normalizeImageKey(img.name, `gorsel-${iIdx + 1}`) : (img.name || `gorsel-${iIdx + 1}`);
                const tokenText = `#${imgKey}#`;
                const isInlineUsed = usedKeys.has(imgKey);
                const hasAlt = Boolean(String(img.alt || '').trim());
                const dimsLabel = (img.width > 0 && img.height > 0) ? ` (${img.width} × ${img.height} px)` : '';
                const safePreviewSrc = sanitizeStaticMediaSrc(img.src, 'image');
                return `
              <div class="subblock-panel scope-media-editor-card" data-scope-img-id="${imgId}">
                <div class="subblock-panel-header">
                  <span>Görsel #${iIdx + 1}${escapeHtml(dimsLabel)}</span>
                  <div style="display:flex; gap:4px; align-items:center;">
                    <button type="button" class="btn-sm btn-secondary btn-move" ${iIdx === 0 ? 'disabled' : ''} title="Yukarı taşı" aria-label="Görseli yukarı taşı" onclick="moveDossierScopeImage(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-scope-img-id]').getAttribute('data-scope-img-id'), -1)">↑</button>
                    <button type="button" class="btn-sm btn-secondary btn-move" ${iIdx === images.length - 1 ? 'disabled' : ''} title="Aşağı taşı" aria-label="Görseli aşağı taşı" onclick="moveDossierScopeImage(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-scope-img-id]').getAttribute('data-scope-img-id'), 1)">↓</button>
                    <button type="button" class="btn-sm btn-danger" onclick="deleteDossierScopeImage(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-scope-img-id]').getAttribute('data-scope-img-id'))">Sil</button>
                  </div>
                </div>
                <div class="scope-key-box">
                  <div class="scope-key-header">
                    <span class="scope-token-pill" title="Metinde kullanılacak görsel belirteci">${escapeHtml(tokenText)}</span>
                    <span class="scope-placement-badge ${isInlineUsed ? 'is-inline' : ''}">${isInlineUsed ? 'Metinde kullanıldı' : 'Sabit alanda gösteriliyor'}</span>
                  </div>
                  <div class="scope-key-controls">
                    <label class="sr-only" for="scope-name-${imgId}">Görsel Anahtarı (İsim)</label>
                    <input type="text" id="scope-name-${imgId}" class="form-input studio-mono scope-name-input" value="${escapeHtml(imgKey)}" placeholder="kaldirim-onarimi" aria-label="Görsel ismi" oninput="previewDossierScopeImageName(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-scope-img-id]').getAttribute('data-scope-img-id'), this.value)" onblur="renameDossierScopeImage(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-scope-img-id]').getAttribute('data-scope-img-id'), this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur();}">
                    <button type="button" class="btn-sm btn-secondary" title="Belirteci panoya kopyala" onclick="copyDossierScopeImageToken(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-scope-img-id]').getAttribute('data-scope-img-id'))">Kopyala</button>
                    <button type="button" class="btn-sm btn-edit" title="Belirteci Ana Metin içindeki imleç konumuna ekle" onclick="insertDossierScopeImageToken(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-scope-img-id]').getAttribute('data-scope-img-id'))">Metne Ekle</button>
                  </div>
                  <p class="scope-key-hint">Metinde ${escapeHtml(tokenText)} şeklinde kullanın. İsim değişirse metindeki eşleşen referanslar da otomatik güncellenir.</p>
                </div>
                <div class="news-media-preview-row">
                  ${safePreviewSrc ? `<img class="news-media-thumb scope-media-thumb" src="${escapeHtml(safePreviewSrc)}" alt="${escapeHtml(img.alt || 'Dosya kapsamı önizleme görseli')}">` : '<div class="scope-media-thumb-broken">Önizleme yok</div>'}
                  <div style="flex:1; min-width:0;">
                    <div class="form-group">
                      <label class="form-label" for="scope-alt-${imgId}">Alternatif Metin (SEO &amp; Erişilebilirlik — alt)</label>
                      <input type="text" id="scope-alt-${imgId}" class="form-input" placeholder="Karapürçek Mahallesi ... Caddesi üzerindeki kaldırım erişilebilirlik sorununun saha fotoğrafı" value="${escapeHtml(img.alt || '')}" oninput="updateDossierScopeImageField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-scope-img-id]').getAttribute('data-scope-img-id'), 'alt', this.value)">
                      <div class="scope-alt-warning" style="display:${hasAlt ? 'none' : 'block'};">Açıklayıcı alt metni girmeniz önerilir (ör. Karapürçek Mahallesi saha fotoğrafı).</div>
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="scope-caption-${imgId}">Görsel Açıklaması / Kanıt Notu (İsteğe Bağlı)</label>
                      <textarea id="scope-caption-${imgId}" class="form-textarea" style="min-height:60px;" placeholder="Sahadaki mevcut durumu veya çözüm önerisini doğrulayan kısa açıklama..." oninput="updateDossierScopeImageField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-scope-img-id]').getAttribute('data-scope-img-id'), 'caption', this.value)">${escapeHtml(img.caption || '')}</textarea>
                    </div>
                    <div class="form-row" style="margin-bottom:0;">
                      <div class="form-group" style="margin-bottom:0;">
                        <label class="form-label" for="scope-date-${imgId}">Çekim / Kayıt Tarihi (İsteğe Bağlı)</label>
                        <input type="date" id="scope-date-${imgId}" class="form-input" value="${escapeHtml(parseTurkishDateToIso(img.takenAt))}" onchange="updateDossierScopeImageField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-scope-img-id]').getAttribute('data-scope-img-id'), 'takenAt', this.value)">
                      </div>
                      <div class="form-group" style="margin-bottom:0;">
                        <label class="form-label" for="scope-source-${imgId}">Kaynak / Çeken Bilgisi (İsteğe Bağlı)</label>
                        <input type="text" id="scope-source-${imgId}" class="form-input" placeholder="Örn. Saha Gözlemi / Yurttaş Fotoğrafı" value="${escapeHtml(img.source || '')}" oninput="updateDossierScopeImageField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-scope-img-id]').getAttribute('data-scope-img-id'), 'source', this.value)">
                      </div>
                    </div>
                  </div>
                </div>
              </div>`;
              }).join('')}
            </div>`;
  }

  KS.tabs.dossierScopeMedia = {
    renderDossierScopeImagesEditorHtml,
    refreshDossierImageTokenIndicators,
    renderUnmatchedTokenWarningHtml
  };

  KS.exportGlobals({
    addDossierScopeImages,
    previewDossierScopeImageName,
    renameDossierScopeImage,
    copyDossierScopeImageToken,
    insertDossierScopeImageToken,
    updateDossierScopeImageField,
    moveDossierScopeImage,
    deleteDossierScopeImage
  });
});
