/**
 * @fileoverview Sol paneldeki "Dosyalar" (`tab-dossiers`) sekmesini yönetir.
 * Yaşayan kamusal dosyalar için kompakt akordeon listesi, dosya ekleme/düzenleme/silme,
 * Veri Vurgu Kutusu (`keyMetrics[]`) CRUD ve Kronolojik Güncelleme Günlüğü (`timeline[]`)
 * ekleme/düzenleme/silme/sıralama işlevlerini sağlar.
 *
 * [MİMARİ HATA ÖNLEM KAYDI - ŞASİDEN AKTARILDI]
 * - [ŞASİ ÖNLEMİ - V1.0.0]: Dinamik akordeon butonlarında ham kimlik dizesi yerine
 *   `data-dossier-id`, `data-metric-id` ve `data-timeline-id` öznitelikleri kullanılır;
 *   metin alanları güncellenirken panel yeniden çizilmez, böylece yazma odağı korunur.
 */
window.KarapurcekStudio.registerModule('tabs/tab-dossiers', function (KS) {
  'use strict';

  const {
    escapeHtml,
    sanitizeExternalUrl,
    normalizeInternalOrExternalUrl,
    isValidPreviewPage,
    createUniqueId,
    ensureUniqueSlug,
    normalizeSingleWordCategory,
    sanitizeStatusTone,
    getIsoDateString,
    formatTurkishDate,
    parseTurkishDateToIso,
    getValidTimelineEntries,
    sortTimelineEntriesDesc,
    showToast,
    showConfirmModal
  } = KS.utils;

  /**
   * Kimliğe göre aktif dosyayı bulur.
   * @param {string} dossierId - Dosya kimliği
   * @returns {Object|null} Dosya nesnesi veya null
   */
  function findDossierById(dossierId) {
    if (!Array.isArray(KS.state.dossiers)) return null;
    return KS.state.dossiers.find(d => d && d.id === dossierId) || null;
  }

  /**
   * Akordeon özet satırındaki durum rozetleri, kategori, tarih ve sayaçları üretir.
   * @param {Object} dossier - Dosya nesnesi
   * @param {number} [idx=0] - Listedeki sıfır tabanlı indeks
   * @param {Object} [stats] - `getCollectionStats` çıktısı
   * @returns {string} Rozet HTML metni
   */
  function buildDossierSummaryMetaHtml(dossier, idx, stats) {
    const cc = KS.tabs && KS.tabs.collectionControls;
    const resolvedStats = stats || (cc ? cc.getCollectionStats(KS.state.dossiers) : null);
    const resolvedIdx = Number.isInteger(idx)
      ? idx
      : (Array.isArray(KS.state.dossiers) ? Math.max(0, KS.state.dossiers.indexOf(dossier)) : 0);
    const orderBadgeHtml = cc
      ? cc.buildRowOrderStatusBadgesHtml(resolvedStats, dossier, resolvedIdx)
      : '';
    const tone = sanitizeStatusTone(dossier.statusTone);
    const updatedDisplay = formatTurkishDate(dossier.updatedAt) || '-';
    const metricsCount = Array.isArray(dossier.keyMetrics) ? dossier.keyMetrics.length : 0;
    const scopeImgCount = Array.isArray(dossier.scopeImages)
      ? dossier.scopeImages.filter(img => img && img.src).length
      : 0;
    const pdfCount = Array.isArray(dossier.pdfDocuments)
      ? dossier.pdfDocuments.filter(doc => doc && (doc.title || doc.pdfSrc || doc.externalUrl)).length
      : 0;
    const timelineCount = getValidTimelineEntries(dossier.timeline).length;
    const slugFile = (dossier.slug || 'kamusal-dosya') + '.html';
    const recordCode = dossier.recordCode || 'KPM';
    const solutionDisabledBadge = dossier.solutionSectionEnabled === false
      ? '<span class="dossier-row-badge">Çözüm Bölümü Kapalı</span>'
      : '';
    return `
      ${orderBadgeHtml}
      <span class="dossier-row-badge studio-mono">${escapeHtml(recordCode)}</span>
      <span class="dossier-row-badge tone-${escapeHtml(tone)}">${escapeHtml(dossier.statusBadge || 'Takipte')}</span>
      ${solutionDisabledBadge}
      <span class="dossier-row-badge studio-mono">${escapeHtml(slugFile)}</span>
      <span class="dossier-row-badge">${escapeHtml(normalizeSingleWordCategory(dossier.category))}</span>
      <span class="dossier-row-badge">Son Güncelleme: ${escapeHtml(updatedDisplay)}</span>
      <span class="dossier-row-badge">${metricsCount} Gösterge${scopeImgCount > 0 ? ` • ${scopeImgCount} Görsel` : ''} • ${pdfCount} Belge • ${timelineCount} Günlük</span>
    `;
  }

  /**
   * CSS seçici interpolasyonu kullanmadan veri özniteliği birebir eşitliğiyle DOM elemanını bulur.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: `CSS.escape` bulunmayan ortamlarda `replace(/"/g, '\\"')` ters eğik çizgi (`\`) ve kontrol karakterlerini kaçırmadığı için CSS seçici enjeksiyonuna/sözdizimi hatasına yol açabiliyordu.
   * (b) Uygulanan Çözüm: Seçici içine kimlik gömmek yerine `getAttribute(attrName) === expected` birebir metin karşılaştırması yapan `findByDataAttr` eklendi.
   * @param {Document|HTMLElement} root - Arama kökü
   * @param {string} attrName - Öznitelik adı
   * @param {string} targetValue - Aranan değer
   * @returns {HTMLElement|null} Eşleşen eleman veya null
   */
  function findByDataAttr(root, attrName, targetValue) {
    const scope = root || document;
    const expected = String(targetValue || '');
    const candidates = scope.querySelectorAll('[' + attrName + ']');
    for (let i = 0; i < candidates.length; i++) {
      if (candidates[i].getAttribute(attrName) === expected) {
        return candidates[i];
      }
    }
    return null;
  }

  /**
   * Kimliğe göre kart DOM elemanını güvenli biçimde bulur.
   * @param {string} dossierId - Dosya kimliği
   * @returns {HTMLElement|null} Kart elemanı veya null
   */
  function findDossierCardEl(dossierId) {
    return findByDataAttr(document, 'data-dossier-id', dossierId);
  }

  /**
   * Özet satırı DOM elemanlarını formu yeniden çizmeden günceller (odak kaybını önler).
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: `CSS.escape` varlığı sınanmadan doğrudan çağrılıyor ve `slug` değiştiğinde akordeon içindeki "Önizlemede Göster" düğmesinin `data-slug` değeri güncellenmediği için önizleme odaklaması eski geçersiz bağlantıya yönleniyordu.
   * (b) Uygulanan Çözüm: Güvenli `findDossierCardEl` yardımcısı eklendi ve özet yenilemede `data-slug` özniteliği de eşzamanlı güncellendi.
   * @param {Object} dossier - Güncel dosya nesnesi
   */
  function refreshDossierSummaryDom(dossier) {
    if (!dossier) return;
    const cardEl = findDossierCardEl(dossier.id);
    if (!cardEl) return;
    const idx = KS.state.dossiers.indexOf(dossier);
    const cc = KS.tabs && KS.tabs.collectionControls;
    const stats = cc ? cc.getCollectionStats(KS.state.dossiers) : null;
    const titleEl = cardEl.querySelector('.dossier-summary-title-text');
    if (titleEl) {
      titleEl.textContent = dossier.title || `Kamusal Dosya #${idx + 1}`;
    }
    const metaEl = cardEl.querySelector('.dossier-row-meta');
    if (metaEl) {
      metaEl.innerHTML = buildDossierSummaryMetaHtml(dossier, idx, stats);
    }
    const previewBtn = cardEl.querySelector('.dossier-preview-focus-btn');
    if (previewBtn) {
      previewBtn.setAttribute('data-slug', dossier.slug || '');
    }
    const filenameReadout = cardEl.querySelector('.dossier-filename-readout');
    if (filenameReadout) {
      filenameReadout.textContent = (dossier.slug || 'kamusal-dosya') + '.html';
    }
    const timelineCountEl = cardEl.querySelector('.dossier-timeline-valid-count');
    if (timelineCountEl) {
      timelineCountEl.textContent = String(getValidTimelineEntries(dossier.timeline).length);
    }
  }

  /**
   * Dosya düzenleme akordeonunu açar veya kapatır.
   * @param {string} dossierId - Dosya kimliği
   */
  function toggleDossierEdit(dossierId) {
    KS.ui.expandedDossierId = (KS.ui.expandedDossierId === dossierId) ? null : dossierId;
    KS.api.renderTabContent();
  }

  /**
   * Yeni bir yaşayan kamusal dosya oluşturur, listeye ekler ve düzenleme panelini açar.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Kullanıcı `Dosya Masası` veya `Hakkımda` sayfası önizlemedeyken yeni dosya oluşturduğunda `currentPreviewPage` değişmediği için yeni eklenen dosya canlı önizlemede görünmüyordu.
   * (b) Uygulanan Çözüm: Yeni dosya eklenirken `KS.ui.currentPreviewPage = 'kamusal-dosyalar'` ve `KS.ui.currentPreviewAnchor = 'dosya-' + slug` birlikte ayarlandı.
   */
  function addDossier() {
    if (!Array.isArray(KS.state.dossiers)) KS.state.dossiers = [];
    const todayIso = getIsoDateString(new Date());
    const newId = createUniqueId('dosya-', KS.state.dossiers);
    const title = 'Yeni Kamusal Takip Dosyası';
    const slug = ensureUniqueSlug('', title, KS.state.dossiers, newId);
    /* [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
     * [HATA NEDENİ] Ara sıradaki bir dosya silindikten sonra `dossiers.length + 1` formülü mevcut bir `KPM-XX` arşiv koduyla çakışan yinelenen kod üretiyordu.
     * [ÇÖZÜM VE ÖNLEM] Mevcut en yüksek `KPM-<sayı>` kodu taranarak `max + 1` üretildi. */
    let maxCodeNum = KS.state.dossiers.length;
    KS.state.dossiers.forEach(d => {
      const m = String((d && d.recordCode) || '').match(/^KPM-(\d+)$/i);
      if (m) {
        const n = parseInt(m[1], 10);
        if (Number.isFinite(n) && n > maxCodeNum) maxCodeNum = n;
      }
    });
    const recordCode = 'KPM-' + String(maxCodeNum + 1).padStart(2, '0');
    const created = {
      id: newId,
      recordCode: recordCode,
      slug: slug,
      suspended: false,
      title: title,
      seoTitle: '',
      seoDescription: '',
      category: 'Genel',
      statusBadge: 'İnceleme Sürüyor',
      statusTone: 'active',
      responsibleInstitution: 'Altındağ Belediyesi / Ankara Büyükşehir Belediyesi',
      evidenceLabel: 'Resmî Kaynak veya Saha Kaydı',
      evidenceUrl: '',
      solutionSectionEnabled: true,
      progressStatus: 'İlk saha tespiti kayda alındı; kurum yanıtı ve ölçülebilir takvim bekleniyor.',
      solutionProposal: '- Sorunun çözümüne yönelik ölçülebilir iyileştirme hedefi.\n- İlgili kamu kurumunun açık takvim yayımlaması.',
      publishedAt: todayIso,
      updatedAt: todayIso,
      summary: 'Ankara Altındağ Karapürçek Mahallesi kent sorununa ilişkin olguları, sorumlu kurumu ve çözüm hedefini özetleyen kalıcı takip dosyası.',
      keyMetrics: [
        {
          id: createUniqueId('metrik-', []),
          label: 'Temel Gösterge',
          value: 'Doğrulanmış Veri',
          note: 'Resmî kaynak veya saha kaydı'
        }
      ],
      body: '## Dosya Kapsamı\nBu alana dosyanın olgusal çerçevesini ve belgelenmiş tespitlerini yazabilirsiniz.\n\n## Kamusal Talep\n- Somut izleme ve şeffaflık talebi maddesi.',
      scopeImages: [],
      relatedLinks: [],
      pdfDocuments: [],
      timeline: []
    };
    KS.state.dossiers.push(created);
    KS.ui.expandedDossierId = newId;
    KS.ui.currentPreviewPage = 'dossier:' + slug;
    KS.ui.currentPreviewAnchor = '';
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Yeni kamusal dosya oluşturuldu.');
  }

  /**
   * Onay aldıktan sonra belirtilen kimliğe sahip dosyayı siler.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: Onay penceresi açıkken dizi sırası değişirse yakalanan eski `idx` ile yanlış dosya silinebiliyor ve silinen dosyanın `#dosya-<slug>` çapası `currentPreviewAnchor` içinde yetim kalarak sonraki önizlemelerde bozuk konuma yol açıyordu.
   * (b) Uygulanan Çözüm: Onay geri çağrımı içinde dosya kimliği yeniden arandı (`liveIdx`) ve silinen dosya aktif önizleme çapasıysa çapa sıfırlandı.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Silinen dosya sonrası `currentPreviewAnchor` eski tek-sayfa `'dosyalar'` değerine çekildiğinde çoklu sayfa doğrulamasında geçersiz dosya çapası kalıyordu.
   * (b) Uygulanan Çözüm: Silinen dosya hedefli çapaysa `KS.ui.currentPreviewAnchor = ''` olarak temizlendi.
   * @param {string} dossierId - Silinecek dosya kimliği
   */
  function deleteDossierById(dossierId) {
    const idx = Array.isArray(KS.state.dossiers)
      ? KS.state.dossiers.findIndex(d => d && d.id === dossierId)
      : -1;
    if (idx === -1) return;
    const target = KS.state.dossiers[idx];
    showConfirmModal(`"${target.title || 'Bu dosya'}" kaydını kalıcı olarak silmek istiyor musunuz?`, function () {
      const liveIdx = Array.isArray(KS.state.dossiers)
        ? KS.state.dossiers.findIndex(d => d && d.id === dossierId)
        : -1;
      if (liveIdx === -1) return;
      const removed = KS.state.dossiers[liveIdx];
      if (KS.ui.expandedDossierId === dossierId) KS.ui.expandedDossierId = null;
      if (removed && (KS.ui.currentPreviewPage === 'dossier:' + removed.slug || KS.ui.currentPreviewAnchor === 'dosya-' + removed.slug)) {
        KS.ui.currentPreviewPage = 'kamusal-dosyalar';
        KS.ui.currentPreviewAnchor = '';
      }
      KS.state.dossiers.splice(liveIdx, 1);
      KS.api.persistState(true);
      KS.api.renderTabContent();
      KS.api.updateLivePreview();
      showToast('Dosya silindi.');
    });
  }

  /**
   * Kamusal dosyada "Çözüm Önerileri ve İyileştirme Hedefi" bölümünü dosya bazında
   * yıkıcı olmayan biçimde etkinleştirir veya devre dışı bırakır; mevcut
   * `progressStatus` ve `solutionProposal` verilerini korur ve odağı anahtara geri verir.
   * @param {string} dossierId - Dosya kimliği
   */
  function toggleDossierSolutionSection(dossierId) {
    const dossier = findDossierById(dossierId);
    if (!dossier) return;
    const nextEnabled = dossier.solutionSectionEnabled === false;
    dossier.solutionSectionEnabled = nextEnabled;
    dossier.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    const toggleBtn = document.getElementById('solutionToggleBtn-' + dossier.id);
    if (toggleBtn && typeof toggleBtn.focus === 'function') {
      toggleBtn.focus();
    }
    showToast(
      nextEnabled
        ? '"Çözüm Önerileri ve İyileştirme Hedefi" bölümü etkinleştirildi.'
        : '"Çözüm Önerileri ve İyileştirme Hedefi" bölümü devre dışı bırakıldı; mevcut içerik korundu.'
    );
  }

  /**
   * Dosyanın temel alanlarından birini günceller.
   * @param {string} dossierId - Dosya kimliği
   * @param {string} key - Güncellenecek alan adı
   * @param {string} val - Yeni değer
   */
  /* [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
   * [HATA NEDENİ] Kullanıcı bir dosyanın detay sayfasını önizlerken `slug` alanına yazarken `KS.ui.currentPreviewPage` güncellenmediği için canlı önizleme ana sayfaya (`index.html`) sıçrıyordu.
   * [ÇÖZÜM VE ÖNLEM] `slug` değişiminde önceki rota kimliği mevcut önizleme sayfasıyla eşleşiyorsa yeni rota kimliğiyle senkronize edildi. */
  function updateDossierField(dossierId, key, val) {
    const dossier = findDossierById(dossierId);
    if (!dossier) return;
    let wasPreviewingThis = false;
    if (key === 'slug' && KS.generator && typeof KS.generator.buildSiteRouteTable === 'function') {
      const prevEntry = KS.generator.buildSiteRouteTable(KS.state).byDossier.get(dossier);
      if (prevEntry && KS.ui.currentPreviewPage === prevEntry.id) {
        wasPreviewingThis = true;
      }
    }
    if (key === 'statusTone') {
      dossier.statusTone = sanitizeStatusTone(val);
    } else if (key === 'publishedAt' || key === 'updatedAt') {
      dossier[key] = parseTurkishDateToIso(val) || '';
    } else if (key === 'evidenceUrl') {
      const trimmed = String(val || '').trim();
      const siteDomain = (KS.state && KS.state.site && KS.state.site.domain) || 'karapurcekmahallesi.org.tr';
      const normalized = normalizeInternalOrExternalUrl(trimmed, siteDomain);
      dossier.evidenceUrl = normalized || trimmed;
      const errEl = document.getElementById('dossierEvidenceErr_' + dossierId);
      if (errEl) {
        errEl.textContent = (!trimmed || Boolean(normalized))
          ? ''
          : 'Geçerli bir http(s):// bağlantısı veya site içi sayfa referansı (ör. ortak-dilekce-basvurusu.html) girin.';
      }
    } else {
      dossier[key] = val;
    }
    if (wasPreviewingThis && KS.generator && typeof KS.generator.buildSiteRouteTable === 'function') {
      const nextEntry = KS.generator.buildSiteRouteTable(KS.state).byDossier.get(dossier);
      if (nextEntry) KS.ui.currentPreviewPage = nextEntry.id;
    }
    let updatedAtChanged = false;
    if (key !== 'publishedAt' && key !== 'updatedAt') {
      const nextUpdatedAt = getIsoDateString(new Date());
      if (dossier.updatedAt !== nextUpdatedAt) {
        dossier.updatedAt = nextUpdatedAt;
        updatedAtChanged = true;
        const cardEl = findDossierCardEl(dossier.id);
        if (cardEl) {
          const updatedAtInput = cardEl.querySelector('.dossier-updated-at-input');
          if (updatedAtInput) updatedAtInput.value = dossier.updatedAt;
        }
      }
    }
    if (key !== 'summary' || updatedAtChanged) {
      refreshDossierSummaryDom(dossier);
    }
    if ((key === 'body' || key === 'solutionProposal') &&
        KS.tabs && KS.tabs.dossierScopeMedia &&
        typeof KS.tabs.dossierScopeMedia.refreshDossierImageTokenIndicators === 'function') {
      KS.tabs.dossierScopeMedia.refreshDossierImageTokenIndicators(dossier);
    }
    KS.api.persistState(true, { deferLocalWrite: true });
    if (key === 'summary' &&
        typeof KS.api.patchLivePreviewDossierSummary === 'function' &&
        KS.api.patchLivePreviewDossierSummary(dossier)) {
      return;
    }
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * Dosyanın kategori alanını odaktan çıkıldığında (`onblur`) tek kelimelik
   * yalın kategori etiketine normalleştirir.
   * @param {string} dossierId - Dosya kimliği
   * @param {string} rawCategory - Girilen ham kategori metni
   */
  function normalizeDossierCategory(dossierId, rawCategory) {
    const dossier = findDossierById(dossierId);
    if (!dossier) return;
    const clean = normalizeSingleWordCategory(rawCategory);
    dossier.category = clean;
    const cardEl = findDossierCardEl(dossier.id);
    if (cardEl) {
      const catInput = cardEl.querySelector('.dossier-category-input');
      if (catInput && catInput.value !== clean) {
        catInput.value = clean;
      }
    }
    refreshDossierSummaryDom(dossier);
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * Dosyanın slug alanını odaktan çıkıldığında (`onblur`) benzersiz ve URL-güvenli biçime normalleştirir.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: `slug` değiştiğinde eski `currentPreviewAnchor` güncellenmiyor, butonun `data-slug` değeri bayat kalıyor ve kullanıcı `onblur` tetiklemeden kayıt aldığında ham/çakışan slug diske yazılabiliyordu.
   * (b) Uygulanan Çözüm: Aktif önizleme çapası ile özet/buton DOM öznitelikleri yeni tekil slug ile eşitlendi ve toplu normalizasyon yardımcısı (`normalizeAllDossierSlugs`) eklendi.
   * @param {string} dossierId - Dosya kimliği
   * @param {string} rawSlug - Girilen slug metni
   */
  function normalizeDossierSlug(dossierId, rawSlug) {
    const dossier = findDossierById(dossierId);
    if (!dossier) return;
    const oldSlug = dossier.slug;
    const uniqueSlug = ensureUniqueSlug(rawSlug, dossier.title, KS.state.dossiers, dossier.id);
    dossier.slug = uniqueSlug;
    if (KS.ui.currentPreviewPage === 'dossier:' + oldSlug) {
      KS.ui.currentPreviewPage = 'dossier:' + uniqueSlug;
    }
    if (KS.ui.currentPreviewAnchor === 'dosya-' + oldSlug) {
      KS.ui.currentPreviewAnchor = '';
    }
    const cardEl = findDossierCardEl(dossier.id);
    if (cardEl) {
      const slugInput = cardEl.querySelector('.dossier-slug-input');
      if (slugInput && slugInput.value !== uniqueSlug) {
        slugInput.value = uniqueSlug;
      }
    }
    refreshDossierSummaryDom(dossier);
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * Başlıktan otomatik URL slug üretir.
   * @param {string} dossierId - Dosya kimliği
   */
  function regenerateDossierSlugFromTitle(dossierId) {
    const dossier = findDossierById(dossierId);
    if (!dossier) return;
    const oldSlug = dossier.slug;
    dossier.slug = ensureUniqueSlug('', dossier.title, KS.state.dossiers, dossier.id);
    if (KS.ui.currentPreviewPage === 'dossier:' + oldSlug) {
      KS.ui.currentPreviewPage = 'dossier:' + dossier.slug;
    }
    if (KS.ui.currentPreviewAnchor === 'dosya-' + oldSlug) {
      KS.ui.currentPreviewAnchor = '';
    }
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('URL kökü (slug) başlıktan yenilendi.');
  }

  /**
   * Tüm dosyaların slug alanlarını kayıt/indirme öncesi tekil ve URL-güvenli biçimde eşitler.
   */
  function normalizeAllDossierSlugs() {
    if (!Array.isArray(KS.state.dossiers)) return;
    KS.state.dossiers.forEach(dossier => {
      if (!dossier) return;
      const oldSlug = dossier.slug;
      const clean = ensureUniqueSlug(dossier.slug, dossier.title, KS.state.dossiers, dossier.id);
      if (clean !== oldSlug) {
        dossier.slug = clean;
        if (KS.ui.currentPreviewPage === 'dossier:' + oldSlug) {
          KS.ui.currentPreviewPage = 'dossier:' + clean;
        }
        if (KS.ui.currentPreviewAnchor === 'dosya-' + oldSlug) {
          KS.ui.currentPreviewAnchor = '';
        }
        const cardEl = findDossierCardEl(dossier.id);
        if (cardEl) {
          const slugInput = cardEl.querySelector('.dossier-slug-input');
          if (slugInput) slugInput.value = clean;
        }
        refreshDossierSummaryDom(dossier);
      }
    });
  }

  /**
   * Dosyanın Veri Vurgu Kutusuna yeni bir sayısal/olgusal metrik ekler.
   * @param {string} dossierId - Dosya kimliği
   */
  function addDossierMetric(dossierId) {
    const dossier = findDossierById(dossierId);
    if (!dossier) return;
    if (!Array.isArray(dossier.keyMetrics)) dossier.keyMetrics = [];
    dossier.keyMetrics.push({
      id: createUniqueId('metrik-', dossier.keyMetrics),
      label: 'Yeni Gösterge',
      value: 'Veri Değeri',
      note: ''
    });
    dossier.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Veri vurgu göstergesi eklendi.');
  }

  /**
   * Dosyadaki belirli bir metrik alanını günceller.
   * @param {string} dossierId - Dosya kimliği
   * @param {string} metricId - Metrik kimliği
   * @param {'label'|'value'|'note'} key - Alan adı
   * @param {string} val - Yeni değer
   */
  function updateDossierMetric(dossierId, metricId, key, val) {
    const dossier = findDossierById(dossierId);
    if (!dossier || !Array.isArray(dossier.keyMetrics)) return;
    const metric = dossier.keyMetrics.find(m => m && m.id === metricId);
    if (!metric) return;
    metric[key] = val;
    dossier.updatedAt = getIsoDateString(new Date());
    const cardEl = findDossierCardEl(dossier.id);
    if (cardEl) {
      const updatedAtInput = cardEl.querySelector('.dossier-updated-at-input');
      if (updatedAtInput) updatedAtInput.value = dossier.updatedAt;
    }
    refreshDossierSummaryDom(dossier);
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * Dosyadaki belirli bir metriği kaldırır.
   * @param {string} dossierId - Dosya kimliği
   * @param {string} metricId - Silinecek metrik kimliği
   */
  function deleteDossierMetric(dossierId, metricId) {
    const dossier = findDossierById(dossierId);
    if (!dossier || !Array.isArray(dossier.keyMetrics)) return;
    const idx = dossier.keyMetrics.findIndex(m => m && m.id === metricId);
    if (idx === -1) return;
    dossier.keyMetrics.splice(idx, 1);
    dossier.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Gösterge kaldırıldı.');
  }

  /**
   * Kronolojik güncelleme günlüğünün en güncel tarihini dosyanın `updatedAt` alanıyla eşitler.
   * @param {Object} dossier - Dosya nesnesi
   */
  function syncDossierUpdatedAtFromTimeline(dossier) {
    if (!dossier) return;
    const validTimeline = sortTimelineEntriesDesc(getValidTimelineEntries(dossier.timeline));
    if (Array.isArray(dossier.timeline) && dossier.timeline.length) {
      dossier.timeline = sortTimelineEntriesDesc(dossier.timeline);
    }
    if (!validTimeline.length) {
      dossier.updatedAt = parseTurkishDateToIso(dossier.publishedAt) || getIsoDateString(new Date());
      return;
    }
    const newestDate = parseTurkishDateToIso(validTimeline[0].date);
    if (newestDate) {
      dossier.updatedAt = newestDate;
    }
  }

  /**
   * Dosyanın kronolojik güncelleme günlüğüne yeni bir gelişme satırı ekler ve `updatedAt` tarihini günceller.
   * @param {string} dossierId - Dosya kimliği
   */
  function addTimelineEntry(dossierId) {
    const dossier = findDossierById(dossierId);
    if (!dossier) return;
    if (!Array.isArray(dossier.timeline)) dossier.timeline = [];
    const todayIso = getIsoDateString(new Date());
    dossier.timeline.unshift({
      id: createUniqueId('gunluk-', dossier.timeline),
      date: todayIso,
      heading: '',
      detail: '',
      source: '',
      sourceUrl: ''
    });
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast(`Kronolojik günlük satırı (${formatTurkishDate(todayIso)}) eklendi.`);
  }

  /**
   * Kronolojik günlük satırındaki bir alanı günceller; tarih değiştiyse listeyi yeniden sıralar ve `updatedAt` tarihini eşitler.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: Tarih alanı boşaltıldığında veya geçersiz ara değer girildiğinde tarihi zorla bugüne çevirip tüm sekmeyi baştan çiziyor ve kullanıcının klavye odağını/kaydırma konumunu kaybediyordu.
   * (b) Uygulanan Çözüm: Geçersiz/boş tarihlerde eski geçerli tarih korundu; sıra değişmediğinde yalnızca satır başlığı ve `updatedAt` DOM üzerinde güncellendi, sıra değiştiğinde yeniden çizim sonrası odak geri yüklendi.
   * @param {string} dossierId - Dosya kimliği
   * @param {string} entryId - Günlük satırı kimliği
   * @param {'date'|'heading'|'detail'|'source'} key - Alan adı
   * @param {string} val - Yeni değer
   */
  function updateTimelineEntry(dossierId, entryId, key, val) {
    const dossier = findDossierById(dossierId);
    if (!dossier || !Array.isArray(dossier.timeline)) return;
    const entry = dossier.timeline.find(t => t && t.id === entryId);
    if (!entry) return;
    if (key === 'date') {
      const parsedDate = parseTurkishDateToIso(val);
      const cardEl = findDossierCardEl(dossier.id);
      if (!parsedDate) {
        if (cardEl) {
          const tlRow = findByDataAttr(cardEl, 'data-timeline-id', entryId);
          const dateInput = tlRow ? tlRow.querySelector('input[type="date"]') : null;
          if (dateInput) dateInput.value = entry.date || '';
        }
        return;
      }
      const prevOrder = dossier.timeline.map(t => t && t.id).join('|');
      entry.date = parsedDate;
      syncDossierUpdatedAtFromTimeline(dossier);
      const nextOrder = dossier.timeline.map(t => t && t.id).join('|');
      KS.api.persistState(true);
      if (prevOrder === nextOrder) {
        if (cardEl) {
          const tlRow = findByDataAttr(cardEl, 'data-timeline-id', entryId);
          const headerSpan = tlRow ? tlRow.querySelector('.subblock-panel-header span') : null;
          const idxInSorted = dossier.timeline.findIndex(t => t && t.id === entryId);
          if (headerSpan) {
            headerSpan.textContent = `Kayıt #${idxInSorted + 1} • ${formatTurkishDate(entry.date) || entry.date}`;
          }
          const updatedAtInput = cardEl.querySelector('.dossier-updated-at-input');
          if (updatedAtInput) updatedAtInput.value = parseTurkishDateToIso(dossier.updatedAt);
        }
        refreshDossierSummaryDom(dossier);
      } else {
        KS.api.renderTabContent();
        const freshCard = findDossierCardEl(dossier.id);
        if (freshCard) {
          const tlRow = findByDataAttr(freshCard, 'data-timeline-id', entryId);
          const freshInput = tlRow ? tlRow.querySelector('input[type="date"]') : null;
          if (freshInput && typeof freshInput.focus === 'function') {
            freshInput.focus();
          }
        }
      }
      (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
      return;
    }
      entry[key] = val;
      if (key === 'sourceUrl') {
        const trimmed = String(val || '').trim();
        const siteDomain = (KS.state && KS.state.site && KS.state.site.domain) || 'karapurcekmahallesi.org.tr';
        const normalized = normalizeInternalOrExternalUrl(trimmed, siteDomain);
        entry.sourceUrl = normalized || trimmed;
        const errEl = document.getElementById('tlSourceErr_' + entryId);
        if (errEl) {
          errEl.textContent = (!trimmed || Boolean(normalized))
            ? ''
            : 'Geçerli bir http(s):// bağlantısı veya site içi sayfa referansı girin.';
        }
      } else if (key === 'heading' || key === 'detail') {
        syncDossierUpdatedAtFromTimeline(dossier);
        const cardEl = findDossierCardEl(dossier.id);
        if (cardEl) {
          const updatedAtInput = cardEl.querySelector('.dossier-updated-at-input');
          if (updatedAtInput) updatedAtInput.value = parseTurkishDateToIso(dossier.updatedAt);
        }
        refreshDossierSummaryDom(dossier);
      }
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * Dosyanın kronolojik günlüğünü manuel olarak yeniden tarihe göre sıralar.
   * @param {string} dossierId - Dosya kimliği
   */
  function sortDossierTimeline(dossierId) {
    const dossier = findDossierById(dossierId);
    if (!dossier) return;
    syncDossierUpdatedAtFromTimeline(dossier);
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Zaman çizelgesi en yeniden en eskiye sıralandı.');
  }

  /**
   * Belirtilen kronolojik günlük satırını siler ve kalan en yeni kayda göre `updatedAt` tarihini günceller.
   * @param {string} dossierId - Dosya kimliği
   * @param {string} entryId - Silinecek günlük satırı kimliği
   */
  function deleteTimelineEntry(dossierId, entryId) {
    const dossier = findDossierById(dossierId);
    if (!dossier || !Array.isArray(dossier.timeline)) return;
    const idx = dossier.timeline.findIndex(t => t && t.id === entryId);
    if (idx === -1) return;
    dossier.timeline.splice(idx, 1);
    syncDossierUpdatedAtFromTimeline(dossier);
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Günlük satırı silindi.');
  }

  const MAX_PDF_FILE_BYTES = 8 * 1024 * 1024;

  function formatPdfEditorSize(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return Math.round(n / 1024) + ' KB';
    return (n / (1024 * 1024)).toFixed(1).replace('.', ',') + ' MB';
  }

  function addDossierRelatedLink(dossierId) {
    const dossier = findDossierById(dossierId);
    if (!dossier) return;
    if (!Array.isArray(dossier.relatedLinks)) dossier.relatedLinks = [];
    const refs = (KS.generator && typeof KS.generator.listSitePageReferences === 'function')
      ? KS.generator.listSitePageReferences(KS.state)
      : [];
    const defaultRef = refs.find(r => r.filename === 'ortak-dilekce-basvurusu.html') ||
      refs.find(r => r.kind === 'activity') ||
      refs[0];
    dossier.relatedLinks.push({
      id: createUniqueId('ref-', dossier.relatedLinks),
      label: defaultRef ? defaultRef.label : 'İlgili Sayfa',
      target: defaultRef ? defaultRef.filename : 'yurttas-etkinlikleri.html',
      note: ''
    });
    dossier.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('İlgili sayfa referansı eklendi.');
  }

  function updateDossierRelatedLink(dossierId, refId, key, val) {
    const dossier = findDossierById(dossierId);
    if (!dossier || !Array.isArray(dossier.relatedLinks)) return;
    const item = dossier.relatedLinks.find(r => r && r.id === refId);
    if (!item) return;
    const siteDomain = (KS.state && KS.state.site && KS.state.site.domain) || 'karapurcekmahallesi.org.tr';
    if (key === 'target') {
      const trimmed = String(val || '').trim();
      const norm = normalizeInternalOrExternalUrl(trimmed, siteDomain);
      item.target = norm || trimmed;
      const errEl = document.getElementById('refTargetErr_' + refId);
      if (errEl) {
        errEl.textContent = (!trimmed || Boolean(norm))
          ? ''
          : 'Geçerli bir iç sayfa (ör. ortak-dilekce-basvurusu.html#taslak-dilekce) veya http(s):// adresi girin.';
      }
      const inputEl = document.getElementById('ref-target-' + refId);
      if (inputEl && norm && norm !== trimmed) {
        inputEl.value = norm;
      }
    } else {
      item[key] = val;
    }
    dossier.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  function pickDossierRelatedPage(dossierId, refId, selectedFilename) {
    const dossier = findDossierById(dossierId);
    if (!dossier || !Array.isArray(dossier.relatedLinks)) return;
    const item = dossier.relatedLinks.find(r => r && r.id === refId);
    if (!item || !selectedFilename) return;
    const currentAnchor = (String(item.target || '').indexOf('#') !== -1)
      ? ('#' + String(item.target || '').split('#')[1])
      : '';
    item.target = selectedFilename + currentAnchor;
    if (!item.label || item.label === 'İlgili Sayfa') {
      const refs = (KS.generator && typeof KS.generator.listSitePageReferences === 'function')
        ? KS.generator.listSitePageReferences(KS.state)
        : [];
      const found = refs.find(r => r.filename === selectedFilename);
      if (found && found.label) item.label = found.label;
    }
    dossier.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
  }

  function deleteDossierRelatedLink(dossierId, refId) {
    const dossier = findDossierById(dossierId);
    if (!dossier || !Array.isArray(dossier.relatedLinks)) return;
    const idx = dossier.relatedLinks.findIndex(r => r && r.id === refId);
    if (idx === -1) return;
    dossier.relatedLinks.splice(idx, 1);
    dossier.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('İlgili sayfa bağlantısı kaldırıldı.');
  }

  function addDossierPdfDoc(dossierId) {
    const dossier = findDossierById(dossierId);
    if (!dossier) return;
    if (!Array.isArray(dossier.pdfDocuments)) dossier.pdfDocuments = [];
    const todayIso = getIsoDateString(new Date());
    dossier.pdfDocuments.unshift({
      id: createUniqueId('belge-', dossier.pdfDocuments),
      docType: 'dilekce',
      title: '',
      institution: dossier.responsibleInstitution || '',
      docDate: todayIso,
      docNumber: '',
      summary: '',
      sourceKind: 'local',
      pdfSrc: '',
      externalUrl: '',
      fileName: '',
      fileSizeBytes: 0
    });
    dossier.updatedAt = todayIso;
    refreshDossierSummaryDom(dossier);
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Yeni PDF belge kaydı açıldı.');
  }

  function updateDossierPdfDoc(dossierId, docId, key, val) {
    const dossier = findDossierById(dossierId);
    if (!dossier || !Array.isArray(dossier.pdfDocuments)) return;
    const doc = dossier.pdfDocuments.find(item => item && item.id === docId);
    if (!doc) return;
    if (key === 'docDate') {
      doc.docDate = parseTurkishDateToIso(val) || '';
    } else if (key === 'externalUrl') {
      const trimmed = String(val || '').trim();
      doc.externalUrl = trimmed;
      const errEl = document.getElementById('pdfUrlErr_' + docId);
      if (errEl) {
        errEl.textContent = (!trimmed || sanitizeExternalUrl(trimmed, ''))
          ? ''
          : 'Yalnızca http:// veya https:// belge bağlantıları kabul edilir.';
      }
    } else if (key === 'sourceKind') {
      doc.sourceKind = val === 'url' ? 'url' : 'local';
      dossier.updatedAt = getIsoDateString(new Date());
      KS.api.persistState(true);
      KS.api.renderTabContent();
      KS.api.updateLivePreview();
      return;
    } else {
      doc[key] = val;
    }
    dossier.updatedAt = getIsoDateString(new Date());
    refreshDossierSummaryDom(dossier);
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  function deleteDossierPdfDoc(dossierId, docId) {
    const dossier = findDossierById(dossierId);
    if (!dossier || !Array.isArray(dossier.pdfDocuments)) return;
    const idx = dossier.pdfDocuments.findIndex(item => item && item.id === docId);
    if (idx === -1) return;
    dossier.pdfDocuments.splice(idx, 1);
    dossier.updatedAt = getIsoDateString(new Date());
    refreshDossierSummaryDom(dossier);
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('PDF belge kaydı silindi.');
  }

  function clearDossierPdfFile(dossierId, docId) {
    const dossier = findDossierById(dossierId);
    if (!dossier || !Array.isArray(dossier.pdfDocuments)) return;
    const doc = dossier.pdfDocuments.find(item => item && item.id === docId);
    if (!doc) return;
    doc.pdfSrc = '';
    doc.fileName = '';
    doc.fileSizeBytes = 0;
    dossier.updatedAt = getIsoDateString(new Date());
    refreshDossierSummaryDom(dossier);
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Ekli PDF dosyası kaldırıldı.');
  }

  function handleDossierPdfFileUpload(dossierId, docId, inputEl) {
    const dossier = findDossierById(dossierId);
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (!dossier || !Array.isArray(dossier.pdfDocuments) || !file) return;
    const doc = dossier.pdfDocuments.find(item => item && item.id === docId);
    if (!doc) return;

    const lowerName = String(file.name || '').toLowerCase();
    const isPdfType = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
    if (!isPdfType) {
      inputEl.value = '';
      showToast('Hata: Yalnızca .pdf uzantılı PDF belgeleri yüklenebilir.');
      return;
    }
    if (file.size > MAX_PDF_FILE_BYTES) {
      inputEl.value = '';
      showToast('Hata: PDF dosyası 8 MB sınırını aşıyor (512 MB RAM ve önbellek koruması).');
      return;
    }

    const headerReader = new FileReader();
    headerReader.onload = function () {
      try {
        const bytes = new Uint8Array(headerReader.result);
        const sig = String.fromCharCode(bytes[0] || 0, bytes[1] || 0, bytes[2] || 0, bytes[3] || 0, bytes[4] || 0);
        if (sig !== '%PDF-') {
          inputEl.value = '';
          showToast('Hata: Seçilen dosya geçerli bir %PDF- başlığı taşımıyor.');
          return;
        }
        const dataReader = new FileReader();
        dataReader.onload = function (ev) {
          let dataUrl = typeof (ev && ev.target && ev.target.result) === 'string' ? ev.target.result : '';
          dataUrl = dataUrl.replace(/^data:[^;]*;base64,/i, 'data:application/pdf;base64,');
          if (!/^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i.test(dataUrl)) {
            showToast('Hata: PDF verisi okunamadı.');
            return;
          }
          doc.sourceKind = 'local';
          doc.pdfSrc = dataUrl;
          doc.fileName = String(file.name || 'belge.pdf').slice(0, 140);
          doc.fileSizeBytes = Number(file.size) || 0;
          if (!doc.title) {
            doc.title = String(file.name || '').replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
          }
          dossier.updatedAt = getIsoDateString(new Date());
          refreshDossierSummaryDom(dossier);
          KS.api.persistState(true);
          KS.api.renderTabContent();
          KS.api.updateLivePreview();
          if (file.size > 2 * 1024 * 1024) {
            showToast('PDF eklendi. Büyük belgeleri diske kalıcı yazmak için Editörü Kaydet (Ctrl+S) kullanın.');
          } else {
            showToast(`PDF belgesi eklendi (${doc.fileName}).`);
          }
        };
        dataReader.onerror = function () {
          showToast('Hata: PDF dosyası okunamadı.');
        };
        dataReader.readAsDataURL(file);
      } catch (e) {
        showToast('Hata: PDF başlığı doğrulanamadı.');
      } finally {
        inputEl.value = '';
      }
    };
    headerReader.readAsArrayBuffer(file.slice(0, 8));
  }

  /**
   * Editör formundan ekli yerel PDF belgesini (`Blob` URL) veya resmî dış PDF
   * bağlantısını doğrudan yeni tarayıcı sekmesinde açar.
   */
  function openDossierPdfPreview(dossierId, docId) {
    const dossier = findDossierById(dossierId);
    if (!dossier || !Array.isArray(dossier.pdfDocuments)) return;
    const doc = dossier.pdfDocuments.find(item => item && item.id === docId);
    if (!doc) return;
    const srcKind = doc.sourceKind === 'url' ? 'url' : 'local';
    const rawHref = srcKind === 'local' ? (doc.pdfSrc || '') : (doc.externalUrl || '');
    const openFn = KS.utils && KS.utils.openStaticPdfOrUrlInNewTab;
    if (!rawHref || typeof openFn !== 'function' || !openFn(rawHref, 'open', doc.fileName || 'belge.pdf')) {
      showToast('Geçerli bir PDF belgesi veya URL bulunamadı.');
    }
  }

  /**
   * Sağdaki canlı önizlemede seçili kamusal dosyanın bağımsız `<slug>.html`
   * sayfasını (`dossier:<slug>`) doğrudan açar.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: `focusPreviewDossier` ham slug değerini doğrulamadan alıyor ve `srcdoc` çerçevesini her tıklamada baştan kurarak geçici filtre/tema durumunu sıfırlıyordu.
   * (b) Uygulanan Çözüm: `isValidPreviewAnchor` doğrulaması ve `postMessage` ile sarsıntısız çapa kaydırması eklendi.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Önizleme `Dosya Masası` veya `Hakkımda` sayfasındayken `"Önizlemede Göster"` tıklandığında eski `kpm-navigate-anchor` mesajı ilgili dosyayı bulamıyordu.
   * (b) Uygulanan Çözüm: `navigatePreviewPage('kamusal-dosyalar', anchor, forceReload)` köprüsüyle önce bağımsız `kamusal-dosyalar.html` belgesi yüklenip ardından ilgili dosya hedeflendi.
   *
   * [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Her dosyanın kendi `<slug>.html` sayfasına ayrılmasıyla odaklama akışı doğrudan bağımsız dosya sayfasını göstermeliydi.
   * (b) Uygulanan Çözüm: `focusPreviewDossier` doğrudan `dossier:<slug>` bağımsız sayfasını açacak şekilde güncellendi.
   * @param {string} slug - Dosya URL kökü
   */
  function focusPreviewDossier(slug) {
    const cleanSlug = String(slug || '').trim().replace(/^dosya-/, '');
    const pageId = 'dossier:' + cleanSlug;
    if (!isValidPreviewPage(pageId)) return;
    if (typeof KS.api.navigatePreviewPage === 'function') {
      KS.api.navigatePreviewPage(pageId);
      return;
    }
    KS.ui.currentPreviewPage = pageId;
    KS.ui.currentPreviewAnchor = '';
    KS.api.persistState(false);
    KS.api.updateLivePreview();
  }

  /**
   * Dosya kimliğine göre güncel slug değerini normalize ederek canlı önizlemede odaklar.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: "Önizlemede Göster" düğmesi statik `data-slug` özniteliğini okuduğundan slug değiştirildikten sonra eski çapaya yönleniyordu.
   * (b) Uygulanan Çözüm: Düğme doğrudan güncel dosya nesnesinden slug okuyup gerekirse normalize eden `focusPreviewDossierById` işlevine bağlandı.
   * @param {string} dossierId - Dosya kimliği
   */
  function focusPreviewDossierById(dossierId) {
    const dossier = findDossierById(dossierId);
    if (!dossier) return;
    if (dossier.suspended === true) {
      showToast('Bu dosya şu anda askıda; önizlemede görmek için önce etkinleştirin.');
      return;
    }
    const clean = ensureUniqueSlug(dossier.slug, dossier.title, KS.state.dossiers, dossier.id);
    const slugChanged = clean !== dossier.slug;
    if (slugChanged) {
      dossier.slug = clean;
      const cardEl = findDossierCardEl(dossier.id);
      if (cardEl) {
        const slugInput = cardEl.querySelector('.dossier-slug-input');
        if (slugInput) slugInput.value = clean;
      }
      refreshDossierSummaryDom(dossier);
      KS.api.persistState(true);
    }
    focusPreviewDossier(dossier.slug);
  }

  /**
   * "Dosyalar" sekmesi HTML'ini üretir.
   * @returns {string} Sekme içeriği HTML metni
   */
  function renderDossiersTab() {
    const dossiers = Array.isArray(KS.state.dossiers) ? KS.state.dossiers : [];
    const cc = KS.tabs && KS.tabs.collectionControls;
    const stats = cc ? cc.getCollectionStats(dossiers) : { total: dossiers.length, activeCount: dossiers.length, suspendedCount: 0 };
    const countLabel = cc ? cc.buildCollectionCountSummaryText(stats) : String(dossiers.length);
    const toneOptions = KS.assets.STATUS_TONE_OPTIONS || [];
    const pdfDocTypeOptions = KS.assets.PDF_DOC_TYPE_OPTIONS || [
      { value: 'dilekce', label: 'Verilen Dilekçe' },
      { value: 'cevap', label: 'Resmî Kurum Cevabı' },
      { value: 'tutanak', label: 'Tutanak / Başvuru Kaydı' },
      { value: 'rapor', label: 'Teknik Rapor / Resmî Belge' },
      { value: 'ek', label: 'Ek Kaynakça Belgesi' }
    ];
    const refPicker = KS.tabs && KS.tabs.pageRefPicker;
    const siteDomain = (KS.state && KS.state.site && KS.state.site.domain) || 'karapurcekmahallesi.org.tr';
    const presetCategories = Array.isArray(KS.assets.DOSSIER_CATEGORY_OPTIONS) ? KS.assets.DOSSIER_CATEGORY_OPTIONS : [];
    const categories = Array.from(new Set(
      presetCategories.concat(dossiers.map(d => d && normalizeSingleWordCategory(d.category)).filter(Boolean))
    ));

    return `
      <div class="section-title">
        <span>Yaşayan Kamusal Dosyalar (${escapeHtml(countLabel)})</span>
        <button type="button" class="btn-sm action-btn primary" id="addDossierBtn" onclick="addDossier()">+ Yeni Dosya Aç</button>
      </div>
      <div class="hint-box">
        Her dosya kalıcı bir kamusal takip kaydıdır. Sürükle-bırak tutamacı (veya ↑ / ↓) ile sıralayabilir, yayında olmamasını istediğiniz kayıtları silmeden <strong>Askıya Al</strong> ile gizleyebilirsiniz.
      </div>
      <div id="editorOpenRecordSummary" class="editor-summary-card" aria-live="polite">
        ${typeof KS.utils.renderEditorOpenRecordSummaryHtml === 'function' ? KS.utils.renderEditorOpenRecordSummaryHtml(KS.state) : ''}
      </div>
      <datalist id="dossierCategorySuggestions">
        ${categories.map(cat => `<option value="${escapeHtml(cat)}">`).join('')}
      </datalist>

      ${dossiers.length === 0 ? `
        <div class="hint-box warn" style="text-align:center;">
          Henüz açık kamusal dosya bulunmuyor. Başlamak için <strong>+ Yeni Dosya Aç</strong> düğmesini kullanın.
        </div>
      ` : `<div class="dossier-reorder-list" data-reorder-collection="dossiers">${dossiers.map((dossier, idx) => {
        const isExpanded = KS.ui.expandedDossierId === dossier.id;
        const isSuspended = dossier.suspended === true;
        const solutionEnabled = dossier.solutionSectionEnabled !== false;
        const metrics = Array.isArray(dossier.keyMetrics) ? dossier.keyMetrics : [];
        const relatedLinks = Array.isArray(dossier.relatedLinks) ? dossier.relatedLinks : [];
        const pdfDocuments = Array.isArray(dossier.pdfDocuments) ? dossier.pdfDocuments : [];
        const timeline = sortTimelineEntriesDesc(Array.isArray(dossier.timeline) ? dossier.timeline : []);
        const validTimelineCount = getValidTimelineEntries(timeline).length;

        return `
        <div class="dossier-row-card ${isExpanded ? 'is-expanded' : ''} ${isSuspended ? 'is-suspended' : ''}" data-dossier-id="${escapeHtml(dossier.id)}" data-reorder-id="${escapeHtml(dossier.id)}" data-reorder-index="${idx}">
          <div class="dossier-row-summary">
            ${cc ? cc.renderDragHandleHtml(dossier, 'Dosya') : ''}
            <div class="dossier-row-info" draggable="true" onclick="toggleDossierEdit(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))" title="Dosyayı düzenlemek için tıklayın veya sürükleyerek sıralayın">
              <div class="dossier-row-title">
                <span class="dossier-row-index">#${idx + 1}</span>
                <span class="dossier-summary-title-text">${escapeHtml(dossier.title || 'İsimsiz Dosya')}</span>
              </div>
              <div class="dossier-row-meta">
                ${buildDossierSummaryMetaHtml(dossier, idx, stats)}
              </div>
            </div>
            <div class="dossier-row-actions">
              ${cc ? cc.renderRowActionButtonsHtml({
                idx,
                total: dossiers.length,
                isExpanded,
                item: dossier,
                editFn: 'toggleDossierEdit',
                deleteFn: 'deleteDossierById'
              }) : `
              <button type="button" class="btn-sm btn-edit ${isExpanded ? 'active' : ''}" onclick="toggleDossierEdit(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">${isExpanded ? 'Kapat' : 'Düzenle'}</button>
              <button type="button" class="btn-sm btn-danger" onclick="deleteDossierById(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">Sil</button>
              `}
            </div>
          </div>

          ${isExpanded ? `
          <!-- [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
               (a) Hata ve Gerçek Hayat Etkisi: Dosya düzenleme formundaki 'label' etiketleri 'for'/'id' eşlemesi taşımadığı için ekran okuyucu bağlantısı ve etiket tıklama odağı çalışmıyor, "Önizlemede Göster" düğmesi ise sabit 'data-slug' ile bayat kalıyordu.
               (b) Uygulanan Çözüm: Her dosya, metrik ve günlük form alanı benzersiz 'for'/'id' çiftiyle ilişkilendirildi ve odak düğmesi 'focusPreviewDossierById' üzerinden dinamikleştirildi. -->
          <div class="dossier-edit-panel">
            ${cc ? cc.renderSuspendedEditBannerHtml(dossier) : ''}
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
              <span class="studio-mono" style="font-size:11px; color:var(--studio-muted);">ID: ${escapeHtml(dossier.id)}</span>
              <button type="button" class="btn-sm btn-secondary dossier-preview-focus-btn" data-slug="${escapeHtml(dossier.slug)}" ${isSuspended ? 'disabled title="Askıdaki kayıt önizlemede gizlidir"' : ''} onclick="focusPreviewDossierById(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">Önizlemede Göster</button>
            </div>

            <div class="form-group">
              <label class="form-label" for="dossier-title-${escapeHtml(dossier.id)}">Dosya Başlığı</label>
              <input type="text" id="dossier-title-${escapeHtml(dossier.id)}" class="form-input dossier-title-input" value="${escapeHtml(dossier.title)}" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'title', this.value)">
            </div>

            <!-- [GEÇMİŞE YÖNELİK HATA KAYDI]
                 - [TESPİT EDİLEN SÜRÜM: V1.0.0] -> [DÜZELTİLEN SÜRÜM: V1.0.1]
                 - [HATA NEDENİ]: 'URL Kökü (Slug)' + 'Üret' düğmesi ile 'Güncel Durum Rozeti'
                   alanlarının 530px kenar çubuğunda yarı genişlikli '.form-row' içine konması,
                   uzun metinlerin sağ kenarda kırpılmasına yol açıyordu.
                 - [ÇÖZÜM VE ÖNLEM]: Bu iki alan tam genişlikli satırlara taşındı; özet ve gelişme
                   detayı metin alanlarının varsayılan yüksekliği rahat okunacak biçimde artırıldı. -->
            <div class="form-group">
              <label class="form-label" for="dossier-slug-${escapeHtml(dossier.id)}">URL Kökü (Slug)</label>
              <div style="display:flex; gap:6px;">
                <input type="text" id="dossier-slug-${escapeHtml(dossier.id)}" class="form-input studio-mono dossier-slug-input" value="${escapeHtml(dossier.slug)}" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'slug', this.value)" onblur="normalizeDossierSlug(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.value)">
                <button type="button" class="btn-sm btn-secondary" title="Başlıktan slug üret" onclick="regenerateDossierSlugFromTitle(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">Üret</button>
              </div>
              <div style="font-size:11px; color:var(--studio-muted); margin-top:4px;">
                Bağımsız HTML Dosyası: <code class="dossier-filename-readout studio-mono">${escapeHtml((dossier.slug || 'kamusal-dosya') + '.html')}</code>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="dossier-code-${escapeHtml(dossier.id)}">Dosya Arşiv Kodu</label>
                <input type="text" id="dossier-code-${escapeHtml(dossier.id)}" class="form-input studio-mono" placeholder="KPM-01" value="${escapeHtml(dossier.recordCode || '')}" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'recordCode', this.value)">
              </div>
              <div class="form-group">
                <label class="form-label" for="dossier-institution-${escapeHtml(dossier.id)}">İlgili Kamu Kurumu / Sorumlu İdare</label>
                <input type="text" id="dossier-institution-${escapeHtml(dossier.id)}" class="form-input" value="${escapeHtml(dossier.responsibleInstitution || '')}" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'responsibleInstitution', this.value)">
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="dossier-status-badge-${escapeHtml(dossier.id)}">Güncel Durum Rozeti</label>
              <input type="text" id="dossier-status-badge-${escapeHtml(dossier.id)}" class="form-input" value="${escapeHtml(dossier.statusBadge)}" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'statusBadge', this.value)">
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="dossier-evidence-label-${escapeHtml(dossier.id)}">Ana Kaynak / Kanıt Etiketi</label>
                <input type="text" id="dossier-evidence-label-${escapeHtml(dossier.id)}" class="form-input" value="${escapeHtml(dossier.evidenceLabel || '')}" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'evidenceLabel', this.value)">
              </div>
              <div class="form-group">
                <label class="form-label" for="dossier-evidence-url-${escapeHtml(dossier.id)}">Doğrulama Bağlantısı veya İç Sayfa (İsteğe Bağlı)</label>
                <input type="text" id="dossier-evidence-url-${escapeHtml(dossier.id)}" class="form-input studio-mono" placeholder="https://... veya sayfa.html" value="${escapeHtml(dossier.evidenceUrl || '')}" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'evidenceUrl', this.value)">
                <div id="dossierEvidenceErr_${escapeHtml(dossier.id)}" class="studio-field-error">${(!String(dossier.evidenceUrl || '').trim() || normalizeInternalOrExternalUrl(dossier.evidenceUrl, siteDomain)) ? '' : 'Geçerli bir http(s):// bağlantısı veya site içi sayfa referansı girin.'}</div>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="dossier-category-${escapeHtml(dossier.id)}">Kategori (Tek Kelime)</label>
                <input type="text" id="dossier-category-${escapeHtml(dossier.id)}" class="form-input dossier-category-input" list="dossierCategorySuggestions" value="${escapeHtml(normalizeSingleWordCategory(dossier.category))}" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'category', this.value)" onblur="normalizeDossierCategory(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.value)">
              </div>
              <div class="form-group">
                <label class="form-label" for="dossier-status-tone-${escapeHtml(dossier.id)}">Rozet Semantik Tonu</label>
                <select id="dossier-status-tone-${escapeHtml(dossier.id)}" class="form-select" onchange="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'statusTone', this.value)">
                  ${toneOptions.map(opt => `<option value="${escapeHtml(opt.value)}" ${dossier.statusTone === opt.value ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="dossier-pub-${escapeHtml(dossier.id)}">İlk Yayın Tarihi</label>
                <input type="date" id="dossier-pub-${escapeHtml(dossier.id)}" class="form-input" value="${escapeHtml(parseTurkishDateToIso(dossier.publishedAt))}" onchange="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'publishedAt', this.value)">
              </div>
              <div class="form-group">
                <label class="form-label" for="dossier-upd-${escapeHtml(dossier.id)}">Son Güncelleme Tarihi</label>
                <input type="date" id="dossier-upd-${escapeHtml(dossier.id)}" class="form-input dossier-updated-at-input" value="${escapeHtml(parseTurkishDateToIso(dossier.updatedAt))}" onchange="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'updatedAt', this.value)">
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="dossier-summary-${escapeHtml(dossier.id)}">Özet (Yönetici Özeti)</label>
              <textarea id="dossier-summary-${escapeHtml(dossier.id)}" class="form-textarea" style="min-height:94px;" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'summary', this.value)">${escapeHtml(dossier.summary)}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label" for="dossier-body-${escapeHtml(dossier.id)}">Ana Metin (Alt başlık "## ...", madde "- ...", bağlantı "[Etiket](sayfa.html)", görsel "#kaldirim-onarimi#")</label>
              <textarea id="dossier-body-${escapeHtml(dossier.id)}" class="form-textarea" style="min-height:145px;" placeholder="Metne görsel eklemek için #kaldirim-onarimi# şeklinde yazın..." oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'body', this.value)">${escapeHtml(dossier.body)}</textarea>
              ${(KS.tabs && KS.tabs.dossierScopeMedia && typeof KS.tabs.dossierScopeMedia.renderUnmatchedTokenWarningHtml === 'function')
                ? KS.tabs.dossierScopeMedia.renderUnmatchedTokenWarningHtml('dossierBodyTokenWarn_' + dossier.id, dossier.body, dossier.scopeImages)
                : ''}
              ${refPicker ? refPicker.renderInlineRefToolbarHtml({
                textareaId: 'dossier-body-' + dossier.id,
                pickerPrefix: 'dossier-body-ref-' + dossier.id,
                collection: 'dossiers',
                itemId: dossier.id,
                fieldKey: 'body'
              }) : ''}
            </div>

            ${(KS.tabs && KS.tabs.dossierScopeMedia && typeof KS.tabs.dossierScopeMedia.renderDossierScopeImagesEditorHtml === 'function')
              ? KS.tabs.dossierScopeMedia.renderDossierScopeImagesEditorHtml(dossier)
              : ''}

            <div class="card-box ecosystem-toggle-card" style="margin-bottom:10px;">
              <div class="ecosystem-toggle-row">
                <div class="ecosystem-toggle-copy">
                  <strong id="solutionToggleLabel-${escapeHtml(dossier.id)}">"Çözüm Önerileri ve İyileştirme Hedefi" Bölümü</strong>
                  <span>${solutionEnabled ? 'Etkin — canlı önizlemede ve dışa aktarılan kamusal dosya sayfasında görünür.' : 'Devre dışı — önizlemeden ve dışa aktarılan HTML çıktısından tamamen hariç tutulur; kayıtlı içerik korunur.'}</span>
                </div>
                <button type="button" role="switch" aria-checked="${solutionEnabled ? 'true' : 'false'}" aria-labelledby="solutionToggleLabel-${escapeHtml(dossier.id)}" id="solutionToggleBtn-${escapeHtml(dossier.id)}" class="studio-switch-btn${solutionEnabled ? ' is-on' : ''}" onclick="toggleDossierSolutionSection(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">
                  <span class="studio-switch-track" aria-hidden="true"><span class="studio-switch-thumb"></span></span>
                  <span class="studio-switch-text">${solutionEnabled ? 'Etkin' : 'Devre Dışı'}</span>
                </button>
              </div>
            </div>

            <fieldset class="ecosystem-fieldset${solutionEnabled ? '' : ' is-disabled'}"${solutionEnabled ? '' : ' disabled'}>
              <div class="form-group">
                <label class="form-label" for="dossier-progress-${escapeHtml(dossier.id)}">Somut İlerleme Durumu</label>
                <input type="text" id="dossier-progress-${escapeHtml(dossier.id)}" class="form-input" value="${escapeHtml(dossier.progressStatus || '')}" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'progressStatus', this.value)">
              </div>

              <div class="form-group">
                <label class="form-label" for="dossier-solution-${escapeHtml(dossier.id)}">Çözüm Önerileri ve İyileştirme Hedefi (Alt başlık "## ...", madde "- ...", görsel "#kaldirim-onarimi#")</label>
                <textarea id="dossier-solution-${escapeHtml(dossier.id)}" class="form-textarea" style="min-height:100px;" placeholder="Çözüm metnine görsel eklemek için #kaldirim-onarimi# şeklinde yazın..." oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'solutionProposal', this.value)">${escapeHtml(dossier.solutionProposal || '')}</textarea>
                ${(solutionEnabled && KS.tabs && KS.tabs.dossierScopeMedia && typeof KS.tabs.dossierScopeMedia.renderUnmatchedTokenWarningHtml === 'function')
                  ? KS.tabs.dossierScopeMedia.renderUnmatchedTokenWarningHtml('dossierSolutionTokenWarn_' + dossier.id, dossier.solutionProposal || '', dossier.scopeImages)
                  : `<div id="dossierSolutionTokenWarn_${escapeHtml(dossier.id)}" class="scope-token-warning" role="status" style="display:none;"></div>`}
                ${refPicker ? refPicker.renderInlineRefToolbarHtml({
                  textareaId: 'dossier-solution-' + dossier.id,
                  pickerPrefix: 'dossier-solution-ref-' + dossier.id,
                  collection: 'dossiers',
                  itemId: dossier.id,
                  fieldKey: 'solutionProposal'
                }) : ''}
              </div>
            </fieldset>

            <details class="seo-details" style="margin-bottom:10px;">
              <summary>SEO Meta Ayarları (İsteğe Bağlı — Boşsa Akıllı Varsayılan Üretilir)</summary>
              <div class="form-group">
                <label class="form-label" for="dossier-seo-title-${escapeHtml(dossier.id)}">Özel SEO Başlığı (&lt;title&gt;)</label>
                <input type="text" id="dossier-seo-title-${escapeHtml(dossier.id)}" class="form-input" placeholder="Boş bırakılırsa: ${escapeHtml(dossier.title)} | Karapürçek Mahallesi" value="${escapeHtml(dossier.seoTitle || '')}" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'seoTitle', this.value)">
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label" for="dossier-seo-desc-${escapeHtml(dossier.id)}">Özel Meta Açıklaması</label>
                <textarea id="dossier-seo-desc-${escapeHtml(dossier.id)}" class="form-textarea" style="min-height:66px;" placeholder="Boş bırakılırsa yönetici özetinden otomatik üretilir." oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'seoDescription', this.value)">${escapeHtml(dossier.seoDescription || '')}</textarea>
              </div>
            </details>

            <!-- Veri Vurgu Kutusu (Key Metrics) -->
            <div class="dossier-sub-section">
              <div class="dossier-sub-header">
                <span>Temel Veri Göstergeleri (${metrics.length})</span>
                <button type="button" class="btn-sm btn-edit" onclick="addDossierMetric(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">+ Gösterge Ekle</button>
              </div>
              ${metrics.map((metric, mIdx) => `
                <div class="subblock-panel" data-metric-id="${escapeHtml(metric.id)}">
                  <div class="subblock-panel-header">
                    <span>Gösterge #${mIdx + 1}</span>
                    <button type="button" class="btn-sm btn-danger" onclick="deleteDossierMetric(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-metric-id]').getAttribute('data-metric-id'))">Sil</button>
                  </div>
                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="metric-label-${escapeHtml(metric.id)}">Etiket</label>
                      <input type="text" id="metric-label-${escapeHtml(metric.id)}" class="form-input" value="${escapeHtml(metric.label)}" oninput="updateDossierMetric(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-metric-id]').getAttribute('data-metric-id'), 'label', this.value)">
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="metric-value-${escapeHtml(metric.id)}">Değer</label>
                      <input type="text" id="metric-value-${escapeHtml(metric.id)}" class="form-input" value="${escapeHtml(metric.value)}" oninput="updateDossierMetric(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-metric-id]').getAttribute('data-metric-id'), 'value', this.value)">
                    </div>
                  </div>
                  <div class="form-group" style="margin-bottom:0;">
                    <label class="form-label" for="metric-note-${escapeHtml(metric.id)}">Açıklama Notu (İsteğe Bağlı)</label>
                    <input type="text" id="metric-note-${escapeHtml(metric.id)}" class="form-input" value="${escapeHtml(metric.note || '')}" oninput="updateDossierMetric(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-metric-id]').getAttribute('data-metric-id'), 'note', this.value)">
                  </div>
                </div>
              `).join('')}
            </div>

            <!-- İlgili Sayfa ve Eylem Bağlantıları (Ortam-Bağımsız Genel Referanslar) -->
            <div class="dossier-sub-section">
              <div class="dossier-sub-header">
                <span>İlgili Sayfa ve Eylem Bağlantıları (${relatedLinks.length})</span>
                <button type="button" class="btn-sm btn-edit" onclick="addDossierRelatedLink(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">+ İç Sayfa / Link Ekle</button>
              </div>
              <p style="font-size:11px; color:var(--studio-muted); margin:0 0 8px;">İsteğe bağlıdır. Sitedeki herhangi bir dosyayı, etkinliği (ör. Ortak Dilekçe Başvurusu), haberi veya dış URL'yi ortam-bağımsız olarak bağlayabilirsiniz; 127.0.0.1 / localhost ön ekleri otomatik temizlenir.</p>
              ${relatedLinks.map((refItem, rIdx) => {
                const targetVal = String(refItem.target || '');
                const refValid = !targetVal.trim() || Boolean(normalizeInternalOrExternalUrl(targetVal, siteDomain));
                return `
                <div class="subblock-panel" data-ref-id="${escapeHtml(refItem.id)}">
                  <div class="subblock-panel-header">
                    <span>Referans #${rIdx + 1}</span>
                    <button type="button" class="btn-sm btn-danger" onclick="deleteDossierRelatedLink(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-ref-id]').getAttribute('data-ref-id'))">Sil</button>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="ref-pick-${escapeHtml(refItem.id)}">Siteden Hedef Sayfa Seç</label>
                    <select id="ref-pick-${escapeHtml(refItem.id)}" class="form-select" onchange="pickDossierRelatedPage(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-ref-id]').getAttribute('data-ref-id'), this.value)">
                      ${refPicker ? refPicker.buildPageRefSelectOptionsHtml(targetVal, 'Site içi hedef sayfa seçin...') : '<option value="">Sayfa seçici yüklenemedi</option>'}
                    </select>
                  </div>
                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="ref-label-${escapeHtml(refItem.id)}">Bağlantı Başlığı</label>
                      <input type="text" id="ref-label-${escapeHtml(refItem.id)}" class="form-input" value="${escapeHtml(refItem.label || '')}" oninput="updateDossierRelatedLink(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-ref-id]').getAttribute('data-ref-id'), 'label', this.value)">
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="ref-target-${escapeHtml(refItem.id)}">Hedef Yol / Çapa veya URL</label>
                      <input type="text" id="ref-target-${escapeHtml(refItem.id)}" class="form-input studio-mono" placeholder="sayfa.html#capa veya https://..." value="${escapeHtml(targetVal)}" oninput="updateDossierRelatedLink(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-ref-id]').getAttribute('data-ref-id'), 'target', this.value)">
                      <div id="refTargetErr_${escapeHtml(refItem.id)}" class="studio-field-error">${refValid ? '' : 'Geçerli bir iç sayfa (sayfa.html#capa) veya http(s):// adresi girin.'}</div>
                    </div>
                  </div>
                  <div class="form-group" style="margin-bottom:0;">
                    <label class="form-label" for="ref-note-${escapeHtml(refItem.id)}">Kısa Açıklama (İsteğe Bağlı)</label>
                    <input type="text" id="ref-note-${escapeHtml(refItem.id)}" class="form-input" value="${escapeHtml(refItem.note || '')}" oninput="updateDossierRelatedLink(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-ref-id]').getAttribute('data-ref-id'), 'note', this.value)">
                  </div>
                </div>`;
              }).join('')}
            </div>

            <!-- Resmî Belgeler ve PDF Kaynakça Arşivi (İsteğe Bağlı) -->
            <div class="dossier-sub-section">
              <div class="dossier-sub-header">
                <span>Resmî Belgeler ve PDF Kaynakça (${pdfDocuments.length}) <small style="font-weight:400; color:var(--studio-muted);">(İsteğe Bağlı)</small></span>
                <button type="button" class="btn-sm action-btn primary" onclick="addDossierPdfDoc(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">+ PDF Belge Ekle</button>
              </div>
              <p style="font-size:11px; color:var(--studio-muted); margin:0 0 8px;">Verilen dilekçeleri ve resmî kurum cevaplarını şeffaf kaynakça olarak ekleyebilirsiniz. Yerel PDF dosyaları dışa aktarımda HTML içine gömülmez; içerik-hash'li statik <code>assets/...pdf</code> dosyası olarak üretilir (Cloudflare Cache uyumlu, en fazla 8 MB).</p>
              ${pdfDocuments.map((doc, pIdx) => {
                const srcKind = doc.sourceKind === 'url' ? 'url' : 'local';
                const hasLocalPdf = Boolean(doc.pdfSrc);
                const extValid = !String(doc.externalUrl || '').trim() || Boolean(sanitizeExternalUrl(doc.externalUrl, ''));
                const sizeText = formatPdfEditorSize(doc.fileSizeBytes);
                return `
                <div class="subblock-panel" data-pdf-id="${escapeHtml(doc.id)}">
                  <div class="subblock-panel-header">
                    <span>Belge #${pIdx + 1}${doc.docDate ? ' • ' + escapeHtml(formatTurkishDate(doc.docDate) || doc.docDate) : ''}</span>
                    <button type="button" class="btn-sm btn-danger" onclick="deleteDossierPdfDoc(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-pdf-id]').getAttribute('data-pdf-id'))">Sil</button>
                  </div>
                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="pdf-type-${escapeHtml(doc.id)}">Belge Türü</label>
                      <select id="pdf-type-${escapeHtml(doc.id)}" class="form-select" onchange="updateDossierPdfDoc(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-pdf-id]').getAttribute('data-pdf-id'), 'docType', this.value)">
                        ${pdfDocTypeOptions.map(opt => `<option value="${escapeHtml(opt.value)}" ${doc.docType === opt.value ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`).join('')}
                      </select>
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="pdf-date-${escapeHtml(doc.id)}">Belge Tarihi</label>
                      <input type="date" id="pdf-date-${escapeHtml(doc.id)}" class="form-input" value="${escapeHtml(parseTurkishDateToIso(doc.docDate))}" onchange="updateDossierPdfDoc(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-pdf-id]').getAttribute('data-pdf-id'), 'docDate', this.value)">
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="pdf-title-${escapeHtml(doc.id)}">Belge Başlığı</label>
                    <input type="text" id="pdf-title-${escapeHtml(doc.id)}" class="form-input" placeholder="Örn. EGO Genel Müdürlüğüne Verilen Ring Hattı Dilekçesi" value="${escapeHtml(doc.title || '')}" oninput="updateDossierPdfDoc(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-pdf-id]').getAttribute('data-pdf-id'), 'title', this.value)">
                  </div>
                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="pdf-inst-${escapeHtml(doc.id)}">İlgili Kurum / Makam</label>
                      <input type="text" id="pdf-inst-${escapeHtml(doc.id)}" class="form-input" placeholder="Örn. EGO Genel Müdürlüğü" value="${escapeHtml(doc.institution || '')}" oninput="updateDossierPdfDoc(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-pdf-id]').getAttribute('data-pdf-id'), 'institution', this.value)">
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="pdf-num-${escapeHtml(doc.id)}">Evrak / Başvuru Sayı No (İsteğe Bağlı)</label>
                      <input type="text" id="pdf-num-${escapeHtml(doc.id)}" class="form-input studio-mono" placeholder="Örn. 2026/E-12345" value="${escapeHtml(doc.docNumber || '')}" oninput="updateDossierPdfDoc(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-pdf-id]').getAttribute('data-pdf-id'), 'docNumber', this.value)">
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="pdf-summary-${escapeHtml(doc.id)}">Doğrulama Notu / Kısa Özet</label>
                    <textarea id="pdf-summary-${escapeHtml(doc.id)}" class="form-textarea" style="min-height:66px;" placeholder="Belgenin konusunu, talep veya kurum yanıtının özetini yazın..." oninput="updateDossierPdfDoc(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-pdf-id]').getAttribute('data-pdf-id'), 'summary', this.value)">${escapeHtml(doc.summary || '')}</textarea>
                  </div>
                  <div class="form-group" style="margin-bottom:8px;">
                    <label class="form-label" for="pdf-srckind-${escapeHtml(doc.id)}">PDF Kaynağı</label>
                    <select id="pdf-srckind-${escapeHtml(doc.id)}" class="form-select" onchange="updateDossierPdfDoc(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-pdf-id]').getAttribute('data-pdf-id'), 'sourceKind', this.value)">
                      <option value="local" ${srcKind === 'local' ? 'selected' : ''}>Yerel PDF Dosyası Yükle (İçerik-Hash'li Statik Varlık)</option>
                      <option value="url" ${srcKind === 'url' ? 'selected' : ''}>Resmî Dış PDF Bağlantısı (https://...)</option>
                    </select>
                  </div>
                  ${srcKind === 'local' ? `
                    <div class="pdf-upload-row">
                      <input type="file" id="pdf-file-${escapeHtml(doc.id)}" class="form-input" accept="application/pdf,.pdf" onchange="handleDossierPdfFileUpload(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-pdf-id]').getAttribute('data-pdf-id'), this)">
                      ${hasLocalPdf ? `
                        <div class="pdf-uploaded-meta">
                          <span class="studio-mono">${escapeHtml(doc.fileName || 'belge.pdf')}${sizeText ? ' (' + escapeHtml(sizeText) + ')' : ''}</span>
                          <button type="button" class="btn-sm btn-secondary" onclick="openDossierPdfPreview(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-pdf-id]').getAttribute('data-pdf-id'))">Yeni Sekmede Aç ↗</button>
                          <button type="button" class="btn-sm btn-secondary" onclick="clearDossierPdfFile(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-pdf-id]').getAttribute('data-pdf-id'))">Dosyayı Kaldır</button>
                        </div>
                      ` : '<div class="pdf-uploaded-hint">Henüz PDF dosyası seçilmedi.</div>'}
                    </div>
                  ` : `
                    <div class="form-group" style="margin-bottom:0;">
                      <label class="form-label" for="pdf-exturl-${escapeHtml(doc.id)}">Resmî PDF URL (https://...)</label>
                      <div class="pdf-upload-row">
                        <input type="url" id="pdf-exturl-${escapeHtml(doc.id)}" class="form-input studio-mono" style="flex:1 1 240px;" placeholder="https://..." value="${escapeHtml(doc.externalUrl || '')}" oninput="updateDossierPdfDoc(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-pdf-id]').getAttribute('data-pdf-id'), 'externalUrl', this.value)">
                        ${(doc.externalUrl && extValid) ? `<button type="button" class="btn-sm btn-secondary" onclick="openDossierPdfPreview(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-pdf-id]').getAttribute('data-pdf-id'))">Yeni Sekmede Aç ↗</button>` : ''}
                      </div>
                      <div id="pdfUrlErr_${escapeHtml(doc.id)}" class="studio-field-error">${extValid ? '' : 'Yalnızca http:// veya https:// bağlantıları kabul edilir.'}</div>
                    </div>
                  `}
                </div>`;
              }).join('')}
            </div>

            <!-- Kronolojik Güncelleme Günlüğü (İsteğe Bağlı) -->
            <div class="dossier-sub-section">
              <div class="dossier-sub-header">
                <span>Kronolojik Güncelleme Günlüğü (<span class="dossier-timeline-valid-count">${validTimelineCount}</span>) <small style="font-weight:400; color:var(--studio-muted);">(İsteğe Bağlı)</small></span>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="btn-sm btn-secondary" ${timeline.length < 2 ? 'disabled' : ''} onclick="sortDossierTimeline(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">Tarihe Göre Sırala</button>
                  <button type="button" class="btn-sm action-btn primary" onclick="addTimelineEntry(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">+ Güncelleme Ekle</button>
                </div>
              </div>
              <p style="font-size:11px; color:var(--studio-muted); margin:0 0 8px;">İsteğe bağlıdır. Geçerli bir kayıt eklenmezse (veya satırlar boş bırakılırsa) ziyaretçi sayfasında bu bölüm gizlenir.</p>
              ${timeline.map((entry, tIdx) => `
                <div class="subblock-panel" data-timeline-id="${escapeHtml(entry.id)}">
                  <div class="subblock-panel-header">
                    <span>Kayıt #${tIdx + 1} • ${escapeHtml(formatTurkishDate(entry.date) || entry.date)}</span>
                    <button type="button" class="btn-sm btn-danger" onclick="deleteTimelineEntry(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-timeline-id]').getAttribute('data-timeline-id'))">Sil</button>
                  </div>
                  <div class="form-row">
                    <div class="form-group">
                      <label class="form-label" for="tl-date-${escapeHtml(entry.id)}">Tarih</label>
                      <input type="date" id="tl-date-${escapeHtml(entry.id)}" class="form-input" value="${escapeHtml(parseTurkishDateToIso(entry.date))}" onchange="updateTimelineEntry(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-timeline-id]').getAttribute('data-timeline-id'), 'date', this.value)">
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="tl-source-${escapeHtml(entry.id)}">Kaynak / Dayanak (İsteğe Bağlı)</label>
                      <input type="text" id="tl-source-${escapeHtml(entry.id)}" class="form-input" placeholder="Örn. Resmî Açıklama / Yurttaş Takibi" value="${escapeHtml(entry.source || '')}" oninput="updateTimelineEntry(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-timeline-id]').getAttribute('data-timeline-id'), 'source', this.value)">
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="tl-heading-${escapeHtml(entry.id)}">Gelişme Başlığı</label>
                    <input type="text" id="tl-heading-${escapeHtml(entry.id)}" class="form-input" placeholder="Örn. TBMM soru önergesi veya kurum yanıtı" value="${escapeHtml(entry.heading)}" oninput="updateTimelineEntry(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-timeline-id]').getAttribute('data-timeline-id'), 'heading', this.value)">
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="tl-source-url-${escapeHtml(entry.id)}">Kaynak / Kanıt Bağlantısı veya İç Sayfa (İsteğe Bağlı)</label>
                    <input type="text" id="tl-source-url-${escapeHtml(entry.id)}" class="form-input studio-mono" placeholder="https://... veya sayfa.html" value="${escapeHtml(entry.sourceUrl || '')}" oninput="updateTimelineEntry(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-timeline-id]').getAttribute('data-timeline-id'), 'sourceUrl', this.value)">
                    <div id="tlSourceErr_${escapeHtml(entry.id)}" class="studio-field-error">${(!String(entry.sourceUrl || '').trim() || normalizeInternalOrExternalUrl(entry.sourceUrl, siteDomain)) ? '' : 'Geçerli bir http(s):// bağlantısı veya site içi sayfa referansı girin.'}</div>
                  </div>
                  <div class="form-group" style="margin-bottom:0;">
                    <label class="form-label" for="tl-detail-${escapeHtml(entry.id)}">Gelişme Detayı</label>
                    <textarea id="tl-detail-${escapeHtml(entry.id)}" class="form-textarea" style="min-height:84px;" placeholder="Doğrulanmış gelişmenin kısa ve olgusal özeti..." oninput="updateTimelineEntry(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-timeline-id]').getAttribute('data-timeline-id'), 'detail', this.value)">${escapeHtml(entry.detail)}</textarea>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
          ` : ''}
        </div>
        `;
      }).join('')}</div>`}
    `;
  }

  KS.tabs['tab-dossiers'] = renderDossiersTab;
  KS.exportGlobals({
    toggleDossierEdit,
    addDossier,
    deleteDossierById,
    toggleDossierSolutionSection,
    updateDossierField,
    normalizeDossierCategory,
    normalizeDossierSlug,
    normalizeAllDossierSlugs,
    regenerateDossierSlugFromTitle,
    addDossierMetric,
    updateDossierMetric,
    deleteDossierMetric,
    addTimelineEntry,
    updateTimelineEntry,
    sortDossierTimeline,
    deleteTimelineEntry,
    addDossierRelatedLink,
    updateDossierRelatedLink,
    pickDossierRelatedPage,
    deleteDossierRelatedLink,
    addDossierPdfDoc,
    updateDossierPdfDoc,
    deleteDossierPdfDoc,
    clearDossierPdfFile,
    handleDossierPdfFileUpload,
    openDossierPdfPreview,
    refreshDossierSummaryDom,
    focusPreviewDossier,
    focusPreviewDossierById
  });
});
