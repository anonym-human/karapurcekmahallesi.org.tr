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
    isValidPreviewPage,
    createUniqueId,
    ensureUniqueSlug,
    normalizeSingleWordCategory,
    sanitizeStatusTone,
    getIsoDateString,
    formatTurkishDate,
    parseTurkishDateToIso,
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
   * @returns {string} Rozet HTML metni
   */
  function buildDossierSummaryMetaHtml(dossier) {
    const tone = sanitizeStatusTone(dossier.statusTone);
    const updatedDisplay = formatTurkishDate(dossier.updatedAt) || '-';
    const metricsCount = Array.isArray(dossier.keyMetrics) ? dossier.keyMetrics.length : 0;
    const timelineCount = Array.isArray(dossier.timeline) ? dossier.timeline.length : 0;
    const slugFile = (dossier.slug || 'kamusal-dosya') + '.html';
    const recordCode = dossier.recordCode || 'KPM';
    return `
      <span class="dossier-row-badge studio-mono">${escapeHtml(recordCode)}</span>
      <span class="dossier-row-badge tone-${escapeHtml(tone)}">${escapeHtml(dossier.statusBadge || 'Takipte')}</span>
      <span class="dossier-row-badge studio-mono">${escapeHtml(slugFile)}</span>
      <span class="dossier-row-badge">${escapeHtml(normalizeSingleWordCategory(dossier.category))}</span>
      <span class="dossier-row-badge">Son Güncelleme: ${escapeHtml(updatedDisplay)}</span>
      <span class="dossier-row-badge">${metricsCount} Gösterge • ${timelineCount} Günlük</span>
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
    const titleEl = cardEl.querySelector('.dossier-summary-title-text');
    if (titleEl) {
      titleEl.textContent = dossier.title || `Kamusal Dosya #${idx + 1}`;
    }
    const metaEl = cardEl.querySelector('.dossier-row-meta');
    if (metaEl) {
      metaEl.innerHTML = buildDossierSummaryMetaHtml(dossier);
    }
    const previewBtn = cardEl.querySelector('.dossier-preview-focus-btn');
    if (previewBtn) {
      previewBtn.setAttribute('data-slug', dossier.slug || '');
    }
    const filenameReadout = cardEl.querySelector('.dossier-filename-readout');
    if (filenameReadout) {
      filenameReadout.textContent = (dossier.slug || 'kamusal-dosya') + '.html';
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
      title: title,
      seoTitle: '',
      seoDescription: '',
      category: 'Genel',
      statusBadge: 'İnceleme Sürüyor',
      statusTone: 'active',
      responsibleInstitution: 'Altındağ Belediyesi / Ankara Büyükşehir Belediyesi',
      evidenceLabel: 'Resmî Kaynak veya Saha Kaydı',
      evidenceUrl: '',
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
      timeline: [
        {
          id: createUniqueId('gunluk-', []),
          date: todayIso,
          heading: 'Dosya Kaydı Açıldı',
          detail: 'Yeni kalıcı takip dosyası Karapürçek Mahallesi arşivine eklendi.',
          source: 'karapurcekmahallesi.org.tr',
          sourceUrl: ''
        }
      ]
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
      dossier.evidenceUrl = trimmed;
      const errEl = document.getElementById('dossierEvidenceErr_' + dossierId);
      if (errEl) {
        errEl.textContent = (!trimmed || sanitizeExternalUrl(trimmed, ''))
          ? ''
          : 'Yalnızca http:// veya https:// bağlantıları kabul edilir; geçersiz şema çıktıda engellenir.';
      }
    } else {
      dossier[key] = val;
    }
    if (wasPreviewingThis && KS.generator && typeof KS.generator.buildSiteRouteTable === 'function') {
      const nextEntry = KS.generator.buildSiteRouteTable(KS.state).byDossier.get(dossier);
      if (nextEntry) KS.ui.currentPreviewPage = nextEntry.id;
    }
    if (key !== 'publishedAt' && key !== 'updatedAt') {
      dossier.updatedAt = getIsoDateString(new Date());
      const cardEl = findDossierCardEl(dossier.id);
      if (cardEl) {
        const updatedAtInput = cardEl.querySelector('.dossier-updated-at-input');
        if (updatedAtInput) updatedAtInput.value = dossier.updatedAt;
      }
    }
    refreshDossierSummaryDom(dossier);
    KS.api.persistState(true);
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
    if (!Array.isArray(dossier.timeline) || !dossier.timeline.length) {
      dossier.updatedAt = parseTurkishDateToIso(dossier.publishedAt) || getIsoDateString(new Date());
      return;
    }
    dossier.timeline = sortTimelineEntriesDesc(dossier.timeline);
    const newestDate = parseTurkishDateToIso(dossier.timeline[0].date);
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
      heading: 'Yeni Gelişme Kaydı',
      detail: 'Dosyaya ilişkin doğrulanmış yeni gelişme özeti.',
      source: 'Yurttaş Takibi'
    });
    syncDossierUpdatedAtFromTimeline(dossier);
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast(`Kronolojik güncelleme (${formatTurkishDate(todayIso)}) eklendi!`);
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
        entry.sourceUrl = trimmed;
        const errEl = document.getElementById('tlSourceErr_' + entryId);
        if (errEl) {
          errEl.textContent = (!trimmed || sanitizeExternalUrl(trimmed, ''))
            ? ''
            : 'Yalnızca http:// veya https:// bağlantıları kabul edilir; geçersiz şema çıktıda engellenir.';
        }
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
    const toneOptions = KS.assets.STATUS_TONE_OPTIONS || [];
    const presetCategories = Array.isArray(KS.assets.DOSSIER_CATEGORY_OPTIONS) ? KS.assets.DOSSIER_CATEGORY_OPTIONS : [];
    const categories = Array.from(new Set(
      presetCategories.concat(dossiers.map(d => d && normalizeSingleWordCategory(d.category)).filter(Boolean))
    ));

    return `
      <div class="section-title">
        <span>Yaşayan Kamusal Dosyalar (${dossiers.length})</span>
        <button type="button" class="btn-sm action-btn primary" id="addDossierBtn" onclick="addDossier()">+ Yeni Dosya Aç</button>
      </div>
      <div class="hint-box">
        Her dosya kalıcı bir kamusal takip kaydıdır. Güncelleme günlüğüne yeni tarihli satır eklendiğinde veya dosya düzenlendiğinde <strong>Son Güncelleme</strong> ve <strong>Açık Kayıt Özeti</strong> otomatik senkronize edilir.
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
      ` : dossiers.map((dossier, idx) => {
        const isExpanded = KS.ui.expandedDossierId === dossier.id;
        const metrics = Array.isArray(dossier.keyMetrics) ? dossier.keyMetrics : [];
        const timeline = sortTimelineEntriesDesc(Array.isArray(dossier.timeline) ? dossier.timeline : []);

        return `
        <div class="dossier-row-card ${isExpanded ? 'is-expanded' : ''}" data-dossier-id="${escapeHtml(dossier.id)}">
          <div class="dossier-row-summary">
            <div class="dossier-row-info" onclick="toggleDossierEdit(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))" title="Dosyayı düzenlemek için tıklayın">
              <div class="dossier-row-title">
                <span class="dossier-row-index">#${idx + 1}</span>
                <span class="dossier-summary-title-text">${escapeHtml(dossier.title || 'İsimsiz Dosya')}</span>
              </div>
              <div class="dossier-row-meta">
                ${buildDossierSummaryMetaHtml(dossier)}
              </div>
            </div>
            <div class="dossier-row-actions">
              <button type="button" class="btn-sm btn-edit ${isExpanded ? 'active' : ''}" onclick="toggleDossierEdit(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">${isExpanded ? 'Kapat' : 'Düzenle'}</button>
              <button type="button" class="btn-sm btn-danger" onclick="deleteDossierById(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">Sil</button>
            </div>
          </div>

          ${isExpanded ? `
          <!-- [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
               (a) Hata ve Gerçek Hayat Etkisi: Dosya düzenleme formundaki 'label' etiketleri 'for'/'id' eşlemesi taşımadığı için ekran okuyucu bağlantısı ve etiket tıklama odağı çalışmıyor, "Önizlemede Göster" düğmesi ise sabit 'data-slug' ile bayat kalıyordu.
               (b) Uygulanan Çözüm: Her dosya, metrik ve günlük form alanı benzersiz 'for'/'id' çiftiyle ilişkilendirildi ve odak düğmesi 'focusPreviewDossierById' üzerinden dinamikleştirildi. -->
          <div class="dossier-edit-panel">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
              <span class="studio-mono" style="font-size:11px; color:var(--studio-muted);">ID: ${escapeHtml(dossier.id)}</span>
              <button type="button" class="btn-sm btn-secondary dossier-preview-focus-btn" data-slug="${escapeHtml(dossier.slug)}" onclick="focusPreviewDossierById(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">Önizlemede Göster</button>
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
                <label class="form-label" for="dossier-evidence-url-${escapeHtml(dossier.id)}">Doğrulama Bağlantısı URL (İsteğe Bağlı)</label>
                <input type="url" id="dossier-evidence-url-${escapeHtml(dossier.id)}" class="form-input studio-mono" placeholder="https://..." value="${escapeHtml(dossier.evidenceUrl || '')}" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'evidenceUrl', this.value)">
                <div id="dossierEvidenceErr_${escapeHtml(dossier.id)}" class="studio-field-error">${(!String(dossier.evidenceUrl || '').trim() || sanitizeExternalUrl(dossier.evidenceUrl, '')) ? '' : 'Yalnızca http:// veya https:// bağlantıları kabul edilir; geçersiz şema çıktıda engellenir.'}</div>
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
              <label class="form-label" for="dossier-body-${escapeHtml(dossier.id)}">Ana Metin (Alt başlık için "## Başlık", madde için "- Madde" kullanabilirsiniz)</label>
              <textarea id="dossier-body-${escapeHtml(dossier.id)}" class="form-textarea" style="min-height:145px;" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'body', this.value)">${escapeHtml(dossier.body)}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label" for="dossier-progress-${escapeHtml(dossier.id)}">Somut İlerleme Durumu</label>
              <input type="text" id="dossier-progress-${escapeHtml(dossier.id)}" class="form-input" value="${escapeHtml(dossier.progressStatus || '')}" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'progressStatus', this.value)">
            </div>

            <div class="form-group">
              <label class="form-label" for="dossier-solution-${escapeHtml(dossier.id)}">Çözüm Önerileri ve İyileştirme Hedefi (Alt başlık "## ...", madde "- ...")</label>
              <textarea id="dossier-solution-${escapeHtml(dossier.id)}" class="form-textarea" style="min-height:100px;" oninput="updateDossierField(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), 'solutionProposal', this.value)">${escapeHtml(dossier.solutionProposal || '')}</textarea>
            </div>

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

            <!-- Kronolojik Güncelleme Günlüğü -->
            <div class="dossier-sub-section">
              <div class="dossier-sub-header">
                <span>Kronolojik Güncelleme Günlüğü (${timeline.length})</span>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="btn-sm btn-secondary" onclick="sortDossierTimeline(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">Tarihe Göre Sırala</button>
                  <button type="button" class="btn-sm action-btn primary" onclick="addTimelineEntry(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'))">+ Güncelleme Ekle</button>
                </div>
              </div>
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
                      <input type="text" id="tl-source-${escapeHtml(entry.id)}" class="form-input" value="${escapeHtml(entry.source || '')}" oninput="updateTimelineEntry(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-timeline-id]').getAttribute('data-timeline-id'), 'source', this.value)">
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="tl-heading-${escapeHtml(entry.id)}">Gelişme Başlığı</label>
                    <input type="text" id="tl-heading-${escapeHtml(entry.id)}" class="form-input" value="${escapeHtml(entry.heading)}" oninput="updateTimelineEntry(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-timeline-id]').getAttribute('data-timeline-id'), 'heading', this.value)">
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="tl-source-url-${escapeHtml(entry.id)}">Kaynak / Kanıt Bağlantısı URL (İsteğe Bağlı)</label>
                    <input type="url" id="tl-source-url-${escapeHtml(entry.id)}" class="form-input studio-mono" placeholder="https://..." value="${escapeHtml(entry.sourceUrl || '')}" oninput="updateTimelineEntry(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-timeline-id]').getAttribute('data-timeline-id'), 'sourceUrl', this.value)">
                    <div id="tlSourceErr_${escapeHtml(entry.id)}" class="studio-field-error">${(!String(entry.sourceUrl || '').trim() || sanitizeExternalUrl(entry.sourceUrl, '')) ? '' : 'Yalnızca http:// veya https:// bağlantıları kabul edilir; geçersiz şema çıktıda engellenir.'}</div>
                  </div>
                  <div class="form-group" style="margin-bottom:0;">
                    <label class="form-label" for="tl-detail-${escapeHtml(entry.id)}">Gelişme Detayı</label>
                    <textarea id="tl-detail-${escapeHtml(entry.id)}" class="form-textarea" style="min-height:84px;" oninput="updateTimelineEntry(this.closest('[data-dossier-id]').getAttribute('data-dossier-id'), this.closest('[data-timeline-id]').getAttribute('data-timeline-id'), 'detail', this.value)">${escapeHtml(entry.detail)}</textarea>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
          ` : ''}
        </div>
        `;
      }).join('')}
    `;
  }

  KS.tabs['tab-dossiers'] = renderDossiersTab;
  KS.exportGlobals({
    toggleDossierEdit,
    addDossier,
    deleteDossierById,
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
    focusPreviewDossier,
    focusPreviewDossierById
  });
});
