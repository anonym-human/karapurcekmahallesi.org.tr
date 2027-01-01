/**
 * @fileoverview Sol paneldeki "Etkinlikler" (`tab-activities`) sekmesini yönetir.
 * Ankara Altındağ Karapürçek Mahallesi yerel yurttaş aktivitelerinin
 * (`KS.state.activities[]`) eklenmesi, düzenlenmesi, bağımsız `<slug>.html`
 * önizlemesi, Otobüs Saha Gözlemleri için çevrimdışı CSV/TSV ve PII-filtreli
 * içe aktarım paneli ile Ortak Dilekçe Başvurusu düzenleme alanlarını sağlar.
 */
window.KarapurcekStudio.registerModule('tabs/tab-activities', function (KS) {
  'use strict';

  const observationImportNotes = Object.create(null);

  const {
    escapeHtml,
    sanitizeExternalUrl,
    normalizeInternalOrExternalUrl,
    isValidPreviewPage,
    createUniqueId,
    ensureUniqueSlug,
    normalizeSingleWordCategory,
    getIsoDateString,
    formatTurkishDate,
    parseTurkishDateToIso,
    showToast,
    showConfirmModal
  } = KS.utils;

  /**
   * Kimliğe göre etkinlik/aktivite kaydını bulur.
   * @param {string} activityId - Aktivite kimliği
   * @returns {Object|null} Aktivite nesnesi veya null
   */
  function findActivityById(activityId) {
    if (!Array.isArray(KS.state.activities)) return null;
    return KS.state.activities.find(a => a && a.id === activityId) || null;
  }

  /**
   * Veri özniteliğine göre aktivite kartı DOM elemanını bulur.
   * @param {string} activityId - Aktivite kimliği
   * @returns {HTMLElement|null} Kart elemanı
   */
  function findActivityCardEl(activityId) {
    const expected = String(activityId || '');
    const cards = document.querySelectorAll('[data-activity-id]');
    for (let i = 0; i < cards.length; i++) {
      if (cards[i].getAttribute('data-activity-id') === expected) {
        return cards[i];
      }
    }
    return null;
  }

  /* [TESPİT EDİLEN SÜRÜM: V9.28.2] -> [DÜZELTİLEN SÜRÜM: V9.29.0]
   * [HATA NEDENİ] `querySelector('[data-ready-petition-id="' + draftId + '"]')` ham kimlik
   * birleştirmesi tırnak/köşeli parantez içeren içe aktarılmış kimliklerde CSS seçici hatasına yol açabiliyordu.
   * [ÇÖZÜM VE ÖNLEM] `findActivityCardEl` ile uyumlu birebir `getAttribute` karşılaştırması eklendi. */
  function findReadyPetitionRowEl(draftId) {
    const expected = String(draftId || '');
    const rows = document.querySelectorAll('[data-ready-petition-id]');
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].getAttribute('data-ready-petition-id') === expected) {
        return rows[i];
      }
    }
    return null;
  }

  function buildActivitySummaryMetaHtml(act, idx, stats) {
    const cc = KS.tabs && KS.tabs.collectionControls;
    const resolvedStats = stats || (cc ? cc.getCollectionStats(KS.state.activities) : null);
    const resolvedIdx = Number.isInteger(idx)
      ? idx
      : (Array.isArray(KS.state.activities) ? Math.max(0, KS.state.activities.indexOf(act)) : 0);
    const orderBadgeHtml = cc
      ? cc.buildRowOrderStatusBadgesHtml(resolvedStats, act, resolvedIdx)
      : '';
    const slugFile = (act.slug || 'yurttas-aktivitesi') + '.html';
    const updatedTr = formatTurkishDate(act.updatedAt || act.date) || '-';
    const catLabel = normalizeSingleWordCategory(act.category || 'Yurttaş');
    let obsBadge = '';
    if (act.activityType === 'bus-observations') {
      obsBadge = `<span class="dossier-row-badge">${(Array.isArray(act.observations) ? act.observations.length : 0)} Gözlem</span>`;
    } else if (act.activityType === 'petition') {
      const gen = KS.generator || {};
      const chSummary = typeof gen.summarizeEffectivePetitionChannels === 'function'
        ? gen.summarizeEffectivePetitionChannels(act.petition)
        : null;
      const readyCount = chSummary
        ? chSummary.readyCount
        : ((act.petition && Array.isArray(act.petition.readyPetitions)) ? act.petition.readyPetitions.length : 0);
      const effChCount = chSummary
        ? chSummary.visibleCount
        : ((act.petition && Array.isArray(act.petition.channels)) ? act.petition.channels.length : 0);
      obsBadge = `<span class="dossier-row-badge">${readyCount} Hazır Dilekçe</span>` +
        (effChCount > 0 ? `<span class="dossier-row-badge">${effChCount} Kurum Kanalı</span>` : '');
    }
    return `
      ${orderBadgeHtml}
      <span class="dossier-row-badge tone-active">${escapeHtml(act.status || 'Düzenli Çağrı')}</span>
      <span class="dossier-row-badge">${escapeHtml(catLabel)}</span>
      <span class="dossier-row-badge studio-mono">${escapeHtml(slugFile)}</span>
      <span class="dossier-row-badge">Güncelleme: ${escapeHtml(updatedTr)}</span>
      ${obsBadge}
    `;
  }

  /**
   * Aktivite kartı özet satırını formu yeniden çizmeden günceller (odağı korur).
   * @param {Object} act - Güncel aktivite nesnesi
   */
  function refreshActivitySummaryDom(act) {
    if (!act) return;
    const cardEl = findActivityCardEl(act.id);
    if (!cardEl) return;
    const idx = Array.isArray(KS.state.activities) ? Math.max(0, KS.state.activities.indexOf(act)) : 0;
    const cc = KS.tabs && KS.tabs.collectionControls;
    const stats = cc ? cc.getCollectionStats(KS.state.activities) : null;
    const titleEl = cardEl.querySelector('.activity-summary-title-text');
    if (titleEl) {
      titleEl.textContent = act.title || 'İsimsiz Aktivite';
    }
    const metaEl = cardEl.querySelector('.dossier-row-meta');
    if (metaEl) {
      metaEl.innerHTML = buildActivitySummaryMetaHtml(act, idx, stats);
    }
    const filenameReadout = cardEl.querySelector('.activity-filename-readout');
    if (filenameReadout) {
      filenameReadout.textContent = (act.slug || 'yurttas-aktivitesi') + '.html';
    }
  }

  /**
   * Aktivite düzenleme akordeonunu açar veya kapatır.
   * @param {string} activityId - Aktivite kimliği
   */
  function toggleActivityEdit(activityId) {
    KS.ui.expandedActivityId = (KS.ui.expandedActivityId === activityId) ? null : activityId;
    KS.api.renderTabContent();
  }

  /**
   * Canlı önizlemede seçili aktivitenin bağımsız `<slug>.html` detay sayfasını açar.
   * @param {string} activityId - Aktivite kimliği
   */
  function focusPreviewActivityById(activityId) {
    const act = findActivityById(activityId);
    if (!act) return;
    if (act.suspended === true) {
      showToast('Bu aktivite şu anda askıda; önizlemede görmek için önce etkinleştirin.');
      return;
    }
    const clean = ensureUniqueSlug(act.slug, act.title, KS.state.activities, act.id);
    if (clean !== act.slug) {
      act.slug = clean;
      refreshActivitySummaryDom(act);
      KS.api.persistState(true);
    }
    const pageId = 'activity:' + act.slug;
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

  function createDefaultPetitionPayload() {
    const defActs = (KS.assets && KS.assets.DEFAULT_STATE && Array.isArray(KS.assets.DEFAULT_STATE.activities))
      ? KS.assets.DEFAULT_STATE.activities
      : [];
    const seedAct = defActs.find(item => item && item.activityType === 'petition');
    const seedPet = (seedAct && seedAct.petition && typeof seedAct.petition === 'object') ? seedAct.petition : {};
    const readyPetitions = (typeof KS.assets.createDefaultReadyPetitions === 'function')
      ? KS.assets.createDefaultReadyPetitions()
      : [];
    const channels = Array.isArray(seedPet.channels)
      ? seedPet.channels.map(ch => ({ name: ch.name || '', url: ch.url || '', note: ch.note || '' }))
      : [];
    return {
      draftTitle: seedPet.draftTitle || 'Ortak Dilekçe Taslağı',
      draftBody: seedPet.draftBody || '',
      readyPetitions,
      targetInstitutionsIntro: seedPet.targetInstitutionsIntro || 'Hazırladığınız dilekçeyi tek bir merkezi kurumla sınırlı kalmadan, talebinizin konusuna göre aşağıdaki resmi başvuru kanallarından bireysel olarak iletebilirsiniz:',
      channels,
      collectiveImpactTitle: seedPet.collectiveImpactTitle || 'Aynı veya Benzer Dilekçeyi Çok Kişinin Göndermesinin Etkisi',
      collectiveImpactText: seedPet.collectiveImpactText || 'Dilekçeler aynı taslaktan veya benzer içerikten oluşsa bile her yurttaşın kendi adına yaptığı bireysel başvuru ayrı bir resmi kayıt numarası üretir.'
    };
  }

  /**
   * Yeni bir yerel yurttaş aktivitesi veya ortak dilekçe başvurusu ekler ve bağımsız
   * detay sayfası önizlemesini açar.
   * @param {'standard'|'petition'|'bus-observations'} [requestedType='standard']
   */
  function addActivity(requestedType) {
    if (!Array.isArray(KS.state.activities)) KS.state.activities = [];
    const actType = (requestedType === 'petition' || requestedType === 'bus-observations')
      ? requestedType
      : 'standard';
    const todayIso = getIsoDateString(new Date());
    const newId = createUniqueId('etkinlik-', KS.state.activities);
    const title = actType === 'petition'
      ? 'Yeni Karapürçek Ortak Dilekçe Başvurusu'
      : 'Yeni Karapürçek Yurttaş Aktivitesi';
    const slug = ensureUniqueSlug('', title, KS.state.activities, newId);
    const created = {
      id: newId,
      slug,
      suspended: false,
      title,
      activityType: actType,
      category: actType === 'petition' ? 'Başvuru' : 'Yurttaş',
      date: todayIso,
      time: '',
      updatedAt: todayIso,
      location: 'Karapürçek Mahallesi, Altındağ / Ankara',
      status: 'Düzenli Çağrı',
      summary: actType === 'petition'
        ? 'Karapürçek Mahallesi kent sorununa yönelik kopyalanabilir hazır dilekçe alt sayfaları ve resmî kurum başvuru yönlendirmesi.'
        : 'Karapürçek Mahallesi kent sorununun çözümü için açık katılımlı yurttaş çalışması ve kamusal takip adımları.',
      purpose: actType === 'petition'
        ? 'Karapürçek Mahallesi sakinlerinin taleplerini Anayasa madde 74 ve 3071 sayılı Dilekçe Hakkının Kullanılmasına Dair Kanun çerçevesinde doğrudan yetkili kurumlara iletmesini kolaylaştırmak.'
        : 'Mahalle sakinlerinin ortak kent sorununa ilişkin doğrulanabilir veri ve kurumsal başvuru adımlarını ortaklaştırması.',
      actionSteps: actType === 'petition'
        ? '- **Kişiselleştirme Kuralı:** Başvurunuzu göndermeden önce hazır dilekçedeki köşeli parantezli alanlara kendi durak, saat veya mahalle deneyiminizi 1–2 cümleyle ekleyin.\n- **Ayrı Başvuru Stratejisi:** Aşağıdaki hazır dilekçelerden her birini ayrı başvuru numarasıyla kayda geçirin ve takip numaranızı saklayın.'
        : '- İlgili kent dosyasındaki verileri inceleyin.\n- Kendi gözleminizi veya bireysel başvurunuzu kayda geçirin.',
      participationInfo: 'Tüm Karapürçek Mahallesi sakinlerinin ücretsiz ve açık katılımına uygundur.',
      relatedDossierSlug: '',
      relatedPageRef: '',
      sourceUrl: '',
      seoTitle: '',
      seoDescription: ''
    };
    if (actType === 'petition') {
      created.petition = createDefaultPetitionPayload();
    } else if (actType === 'bus-observations') {
      created.observations = [];
    }
    KS.state.activities.unshift(created);
    KS.ui.expandedActivityId = newId;
    KS.ui.currentPreviewPage = 'activity:' + slug;
    KS.ui.currentPreviewAnchor = '';
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast(actType === 'petition'
      ? 'Yeni ortak dilekçe başvurusu (hazır dilekçe alt sayfalarıyla) eklendi.'
      : 'Yeni yerel yurttaş aktivitesi eklendi.');
  }

  /**
   * Aktivitenin türünü (`petition` | `bus-observations` | `standard`) değiştirir ve
   * gerekli varsayılan alt veri yapısını hazırlar.
   * @param {string} activityId - Aktivite kimliği
   * @param {string} nextType - Yeni aktivite türü
   */
  function updateActivityType(activityId, nextType) {
    const act = findActivityById(activityId);
    if (!act) return;
    const validType = (nextType === 'petition' || nextType === 'bus-observations') ? nextType : 'standard';
    act.activityType = validType;
    if (validType === 'petition' && (!act.petition || typeof act.petition !== 'object')) {
      act.petition = createDefaultPetitionPayload();
    } else if (validType === 'petition' && !Array.isArray(act.petition.readyPetitions)) {
      act.petition.readyPetitions = (typeof KS.assets.createDefaultReadyPetitions === 'function')
        ? KS.assets.createDefaultReadyPetitions()
        : [];
    } else if (validType === 'bus-observations' && !Array.isArray(act.observations)) {
      act.observations = [];
    }
    act.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
  }

  /**
   * Onay aldıktan sonra belirtilen kimliğe sahip aktiviteyi siler.
   * @param {string} activityId - Silinecek aktivite kimliği
   */
  function deleteActivityById(activityId) {
    const idx = Array.isArray(KS.state.activities)
      ? KS.state.activities.findIndex(a => a && a.id === activityId)
      : -1;
    if (idx === -1) return;
    const target = KS.state.activities[idx];
    showConfirmModal(`"${target.title || 'Bu aktivite'}" kaydını silmek istiyor musunuz?`, function () {
      const liveIdx = Array.isArray(KS.state.activities)
        ? KS.state.activities.findIndex(a => a && a.id === activityId)
        : -1;
      if (liveIdx === -1) return;
      const removed = KS.state.activities[liveIdx];
      if (KS.ui.expandedActivityId === activityId) KS.ui.expandedActivityId = null;
      if (removed && KS.ui.currentPreviewPage === 'activity:' + removed.slug) {
        KS.ui.currentPreviewPage = 'yurttas-etkinlikleri';
        KS.ui.currentPreviewAnchor = '';
      }
      KS.state.activities.splice(liveIdx, 1);
      KS.api.persistState(true);
      KS.api.renderTabContent();
      KS.api.updateLivePreview();
      showToast('Aktivite silindi.');
    });
  }

  /**
   * Aktivitenin temel bir alanını günceller.
   * @param {string} activityId - Aktivite kimliği
   * @param {string} key - Güncellenecek alan adı
   * @param {string} val - Yeni değer
   */
  /* [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
   * [HATA NEDENİ] Aktivite detay sayfası önizlenirken `slug` alanına yazıldığında `KS.ui.currentPreviewPage` senkronize edilmediği için önizleme ana sayfaya sıçrıyordu.
   * [ÇÖZÜM VE ÖNLEM] `slug` düzenlenirken önceki rota eşleşmesi aktifse yeni rota kimliği canlı olarak güncellendi. */
  function updateActivityField(activityId, key, val) {
    const act = findActivityById(activityId);
    if (!act) return;
    let wasPreviewingThis = false;
    if (key === 'slug' && KS.generator && typeof KS.generator.buildSiteRouteTable === 'function') {
      const prevEntry = KS.generator.buildSiteRouteTable(KS.state).byActivity.get(act);
      if (prevEntry && KS.ui.currentPreviewPage === prevEntry.id) {
        wasPreviewingThis = true;
      }
    }
    if (key === 'date') {
      act.date = parseTurkishDateToIso(val) || act.date || getIsoDateString(new Date());
    } else if (key === 'sourceUrl' || key === 'relatedPageRef') {
      const trimmed = String(val || '').trim();
      const siteDomain = (KS.state && KS.state.site && KS.state.site.domain) || 'karapurcekmahallesi.org.tr';
      const normalized = normalizeInternalOrExternalUrl(trimmed, siteDomain);
      act[key] = normalized || trimmed;
      const errElId = key === 'sourceUrl' ? ('actUrlErr_' + activityId) : ('actPageRefErr_' + activityId);
      const errEl = document.getElementById(errElId);
      if (errEl) {
        errEl.textContent = (!trimmed || Boolean(normalized))
          ? ''
          : 'Geçerli bir http(s):// bağlantısı veya site içi sayfa referansı (ör. ortak-dilekce-basvurusu.html) girin.';
      }
    } else {
      act[key] = val;
    }
    if (wasPreviewingThis && KS.generator && typeof KS.generator.buildSiteRouteTable === 'function') {
      const nextEntry = KS.generator.buildSiteRouteTable(KS.state).byActivity.get(act);
      if (nextEntry) KS.ui.currentPreviewPage = nextEntry.id;
    }
    act.updatedAt = getIsoDateString(new Date());
    refreshActivitySummaryDom(act);
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * Aktivitenin URL kökünü (`slug`) odaktan çıkıldığında benzersiz ASCII biçime normalleştirir.
   * @param {string} activityId - Aktivite kimliği
   * @param {string} rawSlug - Ham slug
   */
  function normalizeActivitySlug(activityId, rawSlug) {
    const act = findActivityById(activityId);
    if (!act) return;
    const oldSlug = act.slug;
    const uniqueSlug = ensureUniqueSlug(rawSlug, act.title, KS.state.activities, act.id);
    act.slug = uniqueSlug;
    if (KS.ui.currentPreviewPage === 'activity:' + oldSlug) {
      KS.ui.currentPreviewPage = 'activity:' + uniqueSlug;
    }
    const cardEl = findActivityCardEl(act.id);
    if (cardEl) {
      const slugInput = cardEl.querySelector('.activity-slug-input');
      if (slugInput && slugInput.value !== uniqueSlug) slugInput.value = uniqueSlug;
    }
    refreshActivitySummaryDom(act);
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * Başlıktan aktivite URL kökü (`slug`) üretir.
   * @param {string} activityId - Aktivite kimliği
   */
  function regenerateActivitySlugFromTitle(activityId) {
    const act = findActivityById(activityId);
    if (!act) return;
    const oldSlug = act.slug;
    act.slug = ensureUniqueSlug('', act.title, KS.state.activities, act.id);
    if (KS.ui.currentPreviewPage === 'activity:' + oldSlug) {
      KS.ui.currentPreviewPage = 'activity:' + act.slug;
    }
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Aktivite URL kökü (slug) başlıktan yenilendi.');
  }

  /**
   * Ayrıştırılmış ve PII-filtrelenmiş saha gözlemi listesini aktiviteye uygular.
   * @param {Object} act - Hedef aktivite
   * @param {{observations: Array<Object>, skippedPiiHeaders: Array<string>, skippedEmptyCount: number}} parsed
   * @param {string} sourceLabel - Kaynak açıklaması
   */
  function applyImportedObservations(act, parsed, sourceLabel) {
    const list = (parsed && Array.isArray(parsed.observations)) ? parsed.observations : [];
    const todayIso = getIsoDateString(new Date());
    act.observations = list;
    const piiSkipped = (parsed && Array.isArray(parsed.skippedPiiHeaders)) ? parsed.skippedPiiHeaders : [];
    observationImportNotes[act.id] = piiSkipped.length
      ? `${sourceLabel}: ${list.length} gözlem aktarıldı; PII sütunları dışlandı (${piiSkipped.join(', ')}).`
      : `${sourceLabel}: ${list.length} gözlem anonim olarak aktarıldı.`;
    act.updatedAt = todayIso;

    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast(`${list.length} otobüs saha gözlemi aktarıldı.`);
  }

  /**
   * Editördeki yapıştırma alanından CSV/TSV saha gözlemi metnini içe aktarır.
   * @param {string} activityId - Aktivite kimliği
   */
  function importObservationsFromPaste(activityId) {
    const act = findActivityById(activityId);
    if (!act || typeof KS.utils.parseAndFilterObservationsFromTable !== 'function') return;
    const textarea = document.getElementById('obsPasteInput_' + activityId);
    const rawText = textarea ? textarea.value : '';
    const statusEl = document.getElementById('obsSyncStatus_' + activityId);
    if (!rawText || !rawText.trim()) {
      if (statusEl) {
        statusEl.className = 'son-hal-inline-status is-warning';
        statusEl.textContent = 'İçe aktarmak için CSV veya TSV satırlarını yapıştırın.';
      }
      return;
    }
    const parsed = KS.utils.parseAndFilterObservationsFromTable(rawText);
    if (!parsed.observations.length) {
      if (statusEl) {
        statusEl.className = 'son-hal-inline-status is-warning';
        statusEl.textContent = 'Geçerli gözlem satırı bulunamadı. En az Hat/Durak ve Gözlem sütunlarını ekleyin.';
      }
      return;
    }
    applyImportedObservations(act, parsed, 'CSV/TSV Yapıştırma');
  }

  /**
   * Kullanıcının seçtiği yerel `.csv`/`.tsv`/`.txt` dosyasından gözlemleri içe aktarır.
   * @param {string} activityId - Aktivite kimliği
   * @param {HTMLInputElement} inputEl - Dosya input elemanı
   */
  function importObservationsFile(activityId, inputEl) {
    const act = findActivityById(activityId);
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (!act || !file) return;
    if (typeof file.size === 'number' && file.size > 5 * 1024 * 1024) {
      inputEl.value = '';
      showToast('Hata: Seçilen CSV/TSV dosyası 5 MB sınırını aşıyor.');
      return;
    }
    const reader = new FileReader();
    reader.onload = function (ev) {
      const text = String((ev && ev.target && ev.target.result) || '');
      const parsed = KS.utils.parseAndFilterObservationsFromTable(text);
      if (!parsed.observations.length) {
        showToast('Dosyada geçerli gözlem satırı bulunamadı.');
        return;
      }
      applyImportedObservations(act, parsed, 'CSV Dosyası');
    };
    reader.readAsText(file, 'UTF-8');
    inputEl.value = '';
  }

  /**
   * Tek bir saha gözlemi kaydını aktiviteden siler.
   * @param {string} activityId - Aktivite kimliği
   * @param {string} obsId - Gözlem kimliği
   */
  function deleteObservationEntry(activityId, obsId) {
    const act = findActivityById(activityId);
    if (!act || !Array.isArray(act.observations)) return;
    const idx = act.observations.findIndex(o => o && o.id === obsId);
    if (idx === -1) return;
    act.observations.splice(idx, 1);
    act.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Saha gözlemi kaydı kaldırıldı.');
  }

  /**
   * Aktivitedeki tüm saha gözlemlerini onay sonrası temizler.
   * @param {string} activityId - Aktivite kimliği
   */
  function clearActivityObservations(activityId) {
    const act = findActivityById(activityId);
    if (!act || !Array.isArray(act.observations) || !act.observations.length) return;
    showConfirmModal('Tüm içe aktarılmış otobüs saha gözlemlerini temizlemek istiyor musunuz?', function () {
      act.observations = [];
      observationImportNotes[act.id] = 'Gözlem listesi temizlendi.';
      act.updatedAt = getIsoDateString(new Date());
      KS.api.persistState(true);
      KS.api.renderTabContent();
      KS.api.updateLivePreview();
      showToast('Saha gözlemi listesi temizlendi.');
    });
  }

  /**
   * Ortak Dilekçe Başvurusu aktivitesinin alanlarını günceller.
   * @param {string} activityId - Aktivite kimliği
   * @param {string} fieldKey - Alan adı
   * @param {string} val - Yeni değer
   */
  function updatePetitionField(activityId, fieldKey, val) {
    const act = findActivityById(activityId);
    if (!act) return;
    if (!act.petition || typeof act.petition !== 'object') {
      act.petition = createDefaultPetitionPayload();
    }
    act.petition[fieldKey] = val;
    act.updatedAt = getIsoDateString(new Date());
    refreshActivitySummaryDom(act);
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  function ensureReadyPetitionsArray(act) {
    if (!act.petition || typeof act.petition !== 'object') {
      act.petition = createDefaultPetitionPayload();
    }
    if (!Array.isArray(act.petition.readyPetitions)) {
      act.petition.readyPetitions = [];
    }
    return act.petition.readyPetitions;
  }

  /**
   * Tüm ortak dilekçe aktivitelerindeki hazır dilekçeleri toplayarak
   * kimlik (`id`) ve dosya adı (`slug`) çakışmalarını kampanyalar arası engeller.
   * @returns {Array<Object>} Tüm mevcut hazır dilekçe kayıtları
   */
  function collectAllReadyPetitions() {
    const out = [];
    const activities = Array.isArray(KS.state && KS.state.activities) ? KS.state.activities : [];
    activities.forEach(item => {
      if (!item || !item.petition || !Array.isArray(item.petition.readyPetitions)) return;
      item.petition.readyPetitions.forEach(draft => {
        if (draft && typeof draft === 'object') out.push(draft);
      });
    });
    return out;
  }

  /**
   * Kampanyadaki mevcut hazır dilekçelerde en sık kullanılan muhatap kurumu belirler.
   * @param {Array<Object>} list - Mevcut hazır dilekçeler
   * @returns {string} Varsayılan muhatap kurum adı
   */
  function resolveDominantTargetInstitution(list) {
    const counts = new Map();
    let bestName = '';
    let bestCount = 0;
    (Array.isArray(list) ? list : []).forEach(entry => {
      const name = String((entry && entry.targetInstitution) || '').trim();
      if (!name) return;
      const next = (counts.get(name) || 0) + 1;
      counts.set(name, next);
      if (next > bestCount) {
        bestName = name;
        bestCount = next;
      }
    });
    return bestName || 'EGO Genel Müdürlüğü / Başkent 153 / CİMER';
  }

  /**
   * Mevcut hazır dilekçe şemasına %100 uyumlu, çakışmasız kimlik/slug ve
   * Karapürçek Mahallesi yurttaş başvurusu bağlamına uygun yeni dilekçe nesnesi üretir.
   * @param {Object} act - Ebeveyn ortak dilekçe aktivitesi
   * @param {Array<Object>} list - Mevcut hazır dilekçeler dizisi
   * @returns {Object} Yeni hazır dilekçe nesnesi
   */
  function createReadyPetitionDraft(act, list) {
    const safeList = Array.isArray(list) ? list : [];
    const nextNum = safeList.length + 1;
    const allReady = collectAllReadyPetitions();
    const newId = createUniqueId('dilekce-', allReady);
    const slugSeed = `hazir-dilekce-${nextNum}`;
    const slug = ensureUniqueSlug(slugSeed, slugSeed, allReady, newId);
    const targetInstitution = resolveDominantTargetInstitution(safeList);
    const site = (KS.state && KS.state.site) || {};
    const placeName = String(site.geoPlaceName || 'Karapürçek Mahallesi').trim() || 'Karapürçek Mahallesi';
    const district = String(site.geoDistrict || 'Altındağ').trim() || 'Altındağ';
    const city = String(site.geoCity || 'Ankara').trim() || 'Ankara';
    const campaignTitle = String((act && act.title) || 'Ortak Dilekçe Başvurusu').trim();
    const headerInstitution = targetInstitution
      ? `${targetInstitution.toLocaleUpperCase('tr-TR')}NE`
      : '[İLGİLİ KURUM ADINA]';

    return {
      id: newId,
      slug,
      badge: `Dilekçe ${nextNum}`,
      title: `Hazır Dilekçe ${nextNum} — ${placeName} Yeni Talep`,
      summary: `${placeName} sakinlerinin ${campaignTitle} kapsamındaki doğrulanabilir kamu hizmeti ve iyileştirme talebi için kopyalanabilir bireysel başvuru dilekçesi.`,
      targetInstitution,
      draftTitle: `Hazır Dilekçe ${nextNum} — ${campaignTitle}`,
      draftBody: [
        headerInstitution,
        '',
        'Tarih: [GG.AA.YYYY]',
        `Konu: ${city} İli, ${district} İlçesi, ${placeName} — ${campaignTitle} Kapsamında İyileştirme Talebi`,
        '',
        `${city} ili ${district} ilçesi ${placeName} sakinlerinden biriyim. Mahallemizde günlük yaşamı doğrudan etkileyen bu konuda doğrulanabilir ve kalıcı bir iyileştirme yapılmasına ihtiyaç bulunmaktadır.`,
        '',
        '[OPSİYONEL KİŞİSEL DENEYİM: Bindiğiniz durak, saat aralığı veya mahallede yaşadığınız somut durumu 1–2 cümleyle ekleyin.]',
        '',
        'Anayasa’nın 74. maddesi, 3071 sayılı Dilekçe Hakkının Kullanılmasına Dair Kanun ve 4982 sayılı Bilgi Edinme Hakkı Kanunu çerçevesinde; gerekli teknik değerlendirmenin yapılmasını, somut çözüm takviminin belirlenmesini ve tarafıma yazılı veya elektronik ortamda bilgi verilmesini arz ve talep ederim.',
        '',
        'Ad Soyad: [Adınız Soyadınız]',
        `Adres: ${placeName}, [Sokak / Cadde / Kapı No], ${district} / ${city}`,
        'İletişim (Telefon / E-posta): [İletişim Bilginiz]'
      ].join('\n'),
      seoTitle: '',
      seoDescription: ''
    };
  }

  /**
   * Hazır dilekçe kartının `<details>` açık/kapalı durumunu `KS.ui.expandedReadyPetitionId`
   * üzerinde eşitler; böylece yeniden çizimlerde kullanıcının çalıştığı kart açık kalır.
   * @param {string} draftId - Hazır dilekçe kimliği
   * @param {boolean} isOpen - Güncel açık durumu
   */
  function toggleReadyPetitionOpen(draftId, isOpen) {
    const cleanId = String(draftId || '');
    if (!cleanId) return;
    if (isOpen) {
      KS.ui.expandedReadyPetitionId = cleanId;
    } else if (KS.ui.expandedReadyPetitionId === cleanId) {
      KS.ui.expandedReadyPetitionId = '__none__';
    }
  }

  /**
   * Ortak Dilekçe Başvurusu aktivitesine tek tuşla yeni hazır dilekçe ekler,
   * kampanyayı ve yeni dilekçe kartını otomatik açar, görünür alana kaydırır,
   * başlık alanına odaklanır ve canlı önizlemeyi anında senkronize eder.
   * @param {string} activityId - Ortak dilekçe aktivite kimliği
   */
  function addReadyPetitionDraft(activityId) {
    const act = findActivityById(activityId);
    if (!act || act.activityType !== 'petition') return;
    const list = ensureReadyPetitionsArray(act);
    const created = createReadyPetitionDraft(act, list);
    list.push(created);
    const nextNum = list.length;

    act.updatedAt = getIsoDateString(new Date());
    KS.ui.expandedActivityId = act.id;
    KS.ui.expandedReadyPetitionId = created.id;

    if (act.suspended !== true) {
      const cleanActSlug = ensureUniqueSlug(act.slug, act.title, KS.state.activities, act.id);
      if (cleanActSlug !== act.slug) act.slug = cleanActSlug;
      const activityPageId = 'activity:' + act.slug;
      if (isValidPreviewPage(activityPageId)) {
        KS.ui.currentPreviewPage = activityPageId;
        KS.ui.currentPreviewAnchor = 'hazir-dilekceler';
      }
    }

    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();

    const focusNewCard = function () {
      const rowEl = findReadyPetitionRowEl(created.id);
      if (!rowEl) return;
      rowEl.open = true;
      try {
        rowEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } catch (e) {}
      const titleInput = rowEl.querySelector('.ready-petition-title-input');
      if (titleInput && typeof titleInput.focus === 'function') {
        try {
          titleInput.focus({ preventScroll: true });
          if (typeof titleInput.select === 'function') titleInput.select();
        } catch (e) {}
      }
    };
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(focusNewCard);
    } else {
      focusNewCard();
    }

    showToast(`${nextNum}. hazır dilekçe eklendi (${created.slug}.html).`);
  }

  /**
   * Ortak dilekçe içindeki bir hazır dilekçeyi kimlik ve verisini bozmadan
   * yukarı (`delta < 0`) veya aşağı (`delta > 0`) taşır.
   * @param {string} activityId - Aktivite kimliği
   * @param {string} draftId - Taşınacak hazır dilekçe kimliği
   * @param {number} delta - Hareket yönü (`-1` veya `1`)
   */
  function moveReadyPetitionDraft(activityId, draftId, delta) {
    const act = findActivityById(activityId);
    if (!act || !act.petition || !Array.isArray(act.petition.readyPetitions)) return;
    const list = act.petition.readyPetitions;
    if (list.length < 2) return;
    const idx = list.findIndex(entry => entry && entry.id === draftId);
    if (idx === -1) return;
    const nextIdx = idx + (delta < 0 ? -1 : 1);
    if (nextIdx < 0 || nextIdx >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(nextIdx, 0, moved);
    act.updatedAt = getIsoDateString(new Date());
    KS.ui.expandedReadyPetitionId = draftId;
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast(`Hazır dilekçe sırası güncellendi (#${idx + 1} → #${nextIdx + 1}).`);
  }

  function getReadyPetitionCharCounterMeta(rawDraftBody) {
    const gen = KS.generator || {};
    const limit = typeof gen.getPetitionCimerCharLimit === 'function'
      ? gen.getPetitionCimerCharLimit()
      : 3000;
    const count = typeof gen.countPetitionDraftCharacters === 'function'
      ? gen.countPetitionDraftCharacters(rawDraftBody)
      : String(rawDraftBody || '').replace(/\r\n?/g, '\n').trim().length;
    const isCimerExcluded = typeof gen.shouldExcludeCimerChannel === 'function'
      ? gen.shouldExcludeCimerChannel(count)
      : (count > limit);
    const isNear = !isCimerExcluded && count >= Math.max(0, limit - 200);
    const counterClass = 'studio-char-counter' + (isCimerExcluded ? ' is-over' : (isNear ? ' is-near' : ''));
    const counterText = isCimerExcluded
      ? `${count} karakter · CİMER gizlendi (> ${limit})`
      : `${count} / ${limit} karakter (CİMER görünür)`;
    const badgeText = isCimerExcluded
      ? `${count} krk · CİMER yok`
      : `${count} krk`;
    return { count, limit, isCimerExcluded, isNear, counterClass, counterText, badgeText };
  }

  function refreshReadyPetitionCharCounterDom(draftId, rawDraftBody) {
    const meta = getReadyPetitionCharCounterMeta(rawDraftBody);
    const countEl = document.getElementById('readyPetitionCharCount_' + draftId);
    if (countEl) {
      countEl.className = meta.counterClass;
      countEl.textContent = meta.counterText;
    }
    const rowEl = findReadyPetitionRowEl(draftId);
    if (rowEl) {
      const badgeEl = rowEl.querySelector('.ready-petition-char-badge');
      if (badgeEl) {
        badgeEl.textContent = meta.badgeText;
        badgeEl.classList.toggle('tone-alert', meta.isCimerExcluded);
      }
    }
  }

  function refreshPetitionChannelsSummaryBadge(act) {
    if (!act) return;
    const cardEl = findActivityCardEl(act.id);
    if (!cardEl) return;
    const headerCountEl = cardEl.querySelector('.petition-channels-effective-summary');
    if (!headerCountEl) return;
    const gen = KS.generator || {};
    const chSummary = typeof gen.summarizeEffectivePetitionChannels === 'function'
      ? gen.summarizeEffectivePetitionChannels(act.petition)
      : null;
    const channelsLen = (act.petition && Array.isArray(act.petition.channels)) ? act.petition.channels.length : 0;
    if (!chSummary) {
      headerCountEl.textContent = `Resmî Başvuru Kanalları (${channelsLen})`;
      return;
    }
    const cimerNote = chSummary.allCimerHidden ? ' · CİMER tüm dilekçelerde gizli' : '';
    headerCountEl.textContent = `Resmî Başvuru Kanalları (${channelsLen} kayıtlı · ${chSummary.visibleCount} görünür${cimerNote})`;
  }

  function updateReadyPetitionField(activityId, draftId, fieldKey, val) {
    const act = findActivityById(activityId);
    if (!act || !act.petition || !Array.isArray(act.petition.readyPetitions)) return;
    const item = act.petition.readyPetitions.find(entry => entry && entry.id === draftId);
    if (!item) return;
    let wasPreviewing = false;
    if (fieldKey === 'slug' && KS.generator && typeof KS.generator.buildSiteRouteTable === 'function') {
      const prevEntry = KS.generator.buildSiteRouteTable(KS.state).byPetition.get(item);
      if (prevEntry && KS.ui.currentPreviewPage === prevEntry.id) {
        wasPreviewing = true;
      }
    }
    item[fieldKey] = val;
    if (fieldKey === 'draftBody') {
      refreshReadyPetitionCharCounterDom(draftId, val);
      refreshPetitionChannelsSummaryBadge(act);
    } else if (fieldKey === 'title' || fieldKey === 'slug') {
      const rowEl = findReadyPetitionRowEl(draftId);
      if (rowEl) {
        if (fieldKey === 'title') {
          const summaryTitleEl = rowEl.querySelector('.ready-petition-summary-title');
          if (summaryTitleEl) {
            const idx = act.petition.readyPetitions.indexOf(item);
            summaryTitleEl.textContent = String(val || '').trim() || `Hazır Dilekçe ${idx + 1}`;
          }
        } else if (fieldKey === 'slug') {
          const fileBadgeEl = rowEl.querySelector('.ready-petition-filename-badge');
          if (fileBadgeEl) {
            const idx = act.petition.readyPetitions.indexOf(item);
            fileBadgeEl.textContent = (String(val || '').trim() || `hazir-dilekce-${idx + 1}`) + '.html';
          }
        }
      }
    }
    if (wasPreviewing && KS.generator && typeof KS.generator.buildSiteRouteTable === 'function') {
      const nextEntry = KS.generator.buildSiteRouteTable(KS.state).byPetition.get(item);
      if (nextEntry) KS.ui.currentPreviewPage = nextEntry.id;
    }
    act.updatedAt = getIsoDateString(new Date());
    refreshActivitySummaryDom(act);
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  function normalizeReadyPetitionSlug(activityId, draftId, rawSlug) {
    const act = findActivityById(activityId);
    if (!act || !act.petition || !Array.isArray(act.petition.readyPetitions)) return;
    const list = act.petition.readyPetitions;
    const idx = list.findIndex(entry => entry && entry.id === draftId);
    if (idx === -1) return;
    const item = list[idx];
    const oldSlug = item.slug;
    const candidate = String(rawSlug || '').trim() || (`hazir-dilekce-${idx + 1}`);
    const uniqueSlug = ensureUniqueSlug(candidate, `hazir-dilekce-${idx + 1}`, list, item.id);
    item.slug = uniqueSlug;
    if (KS.ui.currentPreviewPage === 'petition:' + oldSlug) {
      KS.ui.currentPreviewPage = 'petition:' + uniqueSlug;
    }
    const rowEl = findReadyPetitionRowEl(draftId);
    if (rowEl) {
      const slugInput = rowEl.querySelector('.ready-petition-slug-input');
      if (slugInput && slugInput.value !== uniqueSlug) slugInput.value = uniqueSlug;
      const fileBadge = rowEl.querySelector('.ready-petition-filename-badge');
      if (fileBadge) fileBadge.textContent = uniqueSlug + '.html';
    }
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  function regenerateReadyPetitionSlug(activityId, draftId) {
    const act = findActivityById(activityId);
    if (!act || !act.petition || !Array.isArray(act.petition.readyPetitions)) return;
    const list = act.petition.readyPetitions;
    const idx = list.findIndex(entry => entry && entry.id === draftId);
    if (idx === -1) return;
    const item = list[idx];
    const oldSlug = item.slug;
    const seed = 'hazir-dilekce-' + (item.title || String(idx + 1));
    item.slug = ensureUniqueSlug(seed, `hazir-dilekce-${idx + 1}`, list, item.id);
    if (KS.ui.currentPreviewPage === 'petition:' + oldSlug) {
      KS.ui.currentPreviewPage = 'petition:' + item.slug;
    }
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast(`Hazır dilekçe URL'si yenilendi (${item.slug}.html).`);
  }

  function deleteReadyPetitionDraft(activityId, draftId) {
    const act = findActivityById(activityId);
    if (!act || !act.petition || !Array.isArray(act.petition.readyPetitions)) return;
    const list = act.petition.readyPetitions;
    const idx = list.findIndex(entry => entry && entry.id === draftId);
    if (idx === -1) return;
    const target = list[idx];
    showConfirmModal(`"${target.title || 'Bu hazır dilekçe'}" alt sayfasını silmek istiyor musunuz?`, function () {
      const liveIdx = list.findIndex(entry => entry && entry.id === draftId);
      if (liveIdx === -1) return;
      const removed = list[liveIdx];
      if (removed && KS.ui.expandedReadyPetitionId === draftId) {
        KS.ui.expandedReadyPetitionId = null;
      }
      if (removed && KS.ui.currentPreviewPage === 'petition:' + removed.slug) {
        KS.ui.currentPreviewPage = 'activity:' + act.slug;
        KS.ui.currentPreviewAnchor = '';
      }
      list.splice(liveIdx, 1);
      act.updatedAt = getIsoDateString(new Date());
      KS.api.persistState(true);
      KS.api.renderTabContent();
      KS.api.updateLivePreview();
      showToast('Hazır dilekçe alt sayfası silindi.');
    });
  }

  function focusPreviewPetitionDraft(activityId, draftId) {
    const act = findActivityById(activityId);
    if (!act || !act.petition || !Array.isArray(act.petition.readyPetitions)) return;
    if (act.suspended === true) {
      showToast('Bu ortak dilekçe kampanyası askıda; önizlemek için önce etkinleştirin.');
      return;
    }
    const item = act.petition.readyPetitions.find(entry => entry && entry.id === draftId);
    if (!item) return;
    const table = KS.generator && typeof KS.generator.buildSiteRouteTable === 'function'
      ? KS.generator.buildSiteRouteTable(KS.state)
      : null;
    const draftEntry = table && table.byPetition ? table.byPetition.get(item) : null;
    const pageId = draftEntry ? draftEntry.id : ('petition:' + item.slug);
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
   * Ortak Dilekçe Başvurusu kurum kanalı alanını günceller.
   * @param {string} activityId - Aktivite kimliği
   * @param {number} chIdx - Kanal indeksi
   * @param {'name'|'url'|'note'} key - Alan adı
   * @param {string} val - Yeni değer
   */
  function updatePetitionChannel(activityId, chIdx, key, val) {
    const act = findActivityById(activityId);
    if (!act || !act.petition || !Array.isArray(act.petition.channels)) return;
    const ch = act.petition.channels[chIdx];
    if (!ch) return;
    if (key === 'url') {
      const trimmed = String(val || '').trim();
      ch.url = trimmed;
      const errEl = document.getElementById(`petChUrlErr_${activityId}_${chIdx}`);
      if (errEl) {
        errEl.textContent = (!trimmed || Boolean(sanitizeExternalUrl(trimmed, '')))
          ? ''
          : 'Yalnızca http:// veya https:// bağlantıları kabul edilir; geçersiz veya tehlikeli protokol statik çıktıda engellenir.';
      }
    } else {
      ch[key] = val;
    }
    act.updatedAt = getIsoDateString(new Date());
    refreshActivitySummaryDom(act);
    refreshPetitionChannelsSummaryBadge(act);
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * Ortak Dilekçe Başvurusu listesine yeni kurum kanalı ekler.
   * @param {string} activityId - Aktivite kimliği
   */
  function addPetitionChannel(activityId) {
    const act = findActivityById(activityId);
    if (!act) return;
    if (!act.petition || typeof act.petition !== 'object') act.petition = { channels: [] };
    if (!Array.isArray(act.petition.channels)) act.petition.channels = [];
    act.petition.channels.push({
      name: 'Yeni Başvuru Kanalı',
      url: 'https://www.cimer.gov.tr',
      note: 'Resmî başvuru kapsamı açıklaması.'
    });
    act.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
  }

  /**
   * Ortak Dilekçe Başvurusu kurum kanalını siler.
   * @param {string} activityId - Aktivite kimliği
   * @param {number} chIdx - Silinecek kanal indeksi
   */
  function deletePetitionChannel(activityId, chIdx) {
    const act = findActivityById(activityId);
    if (!act || !act.petition || !Array.isArray(act.petition.channels)) return;
    if (chIdx < 0 || chIdx >= act.petition.channels.length) return;
    act.petition.channels.splice(chIdx, 1);
    act.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
  }

  function renderBusObservationEditorPanel(act) {
    const observations = Array.isArray(act.observations) ? act.observations : [];
    const importNote = observationImportNotes[act.id] || '';

    return `
      <div class="dossier-sub-section" data-obs-panel="${escapeHtml(act.id)}">
        <div class="dossier-sub-header">
          <span>Otobüs Saha Gözlemleri — Yerel CSV / TSV Arşivi</span>
          <span class="dossier-row-badge studio-mono">${observations.length} Kayıt</span>
        </div>

        <div class="subblock-panel">
          <div class="subblock-panel-header">
            <span>Açık Kaynak CSV / TSV İçe Aktarma (Yerel &amp; İzleyicisiz)</span>
          </div>
          <div id="obsSyncStatus_${escapeHtml(act.id)}" class="son-hal-inline-status ${importNote ? 'is-success' : ''}" role="status" aria-live="polite" style="margin-bottom:10px;">
            ${escapeHtml(importNote || 'Kişisel veriler (e-posta, telefon, T.C. kimlik, adres) içe aktarma sırasında otomatik filtrelenir; yalnızca anonim gözlemler statik sayfaya yazılır.')}
          </div>
          <div class="form-group">
            <label class="form-label" for="obs-file-${escapeHtml(act.id)}">CSV veya TSV Dosyası Yükle</label>
            <input type="file" id="obs-file-${escapeHtml(act.id)}" class="form-input" accept=".csv,.tsv,.txt" onchange="importObservationsFile(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this)">
          </div>
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label" for="obsPasteInput_${escapeHtml(act.id)}">Veya CSV / TSV Satırlarını Yapıştırın (Örn: Tarih, Hat/Durak, Gözlem, Rumuz)</label>
            <textarea id="obsPasteInput_${escapeHtml(act.id)}" class="form-textarea studio-mono" style="min-height:82px;" placeholder="Zaman Damgası,Hat / Durak,Gözlem,Rumuz,E-posta&#10;2026-12-06 08:15,340 Karapürçek Son Durak,Sabah 07:45-08:15 arası 30 dk araç gelmedi,Mahalle Sakini,ornek@mail.com"></textarea>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:space-between;">
            <button type="button" class="btn-sm btn-edit" onclick="importObservationsFromPaste(this.closest('[data-activity-id]').getAttribute('data-activity-id'))">CSV / TSV Metnini İçe Aktar</button>
            ${observations.length ? `<button type="button" class="btn-sm btn-danger" onclick="clearActivityObservations(this.closest('[data-activity-id]').getAttribute('data-activity-id'))">Tüm Gözlemleri Temizle</button>` : ''}
          </div>
        </div>

        ${observations.length ? `
        <div class="subblock-panel" style="margin-top:10px; margin-bottom:0;">
          <div class="subblock-panel-header">
            <span>Statik Siteye Gömülecek Anonim Gözlemler (${observations.length})</span>
          </div>
          <div style="display:flex; flex-direction:column; gap:7px; max-height:240px; overflow-y:auto;">
            ${observations.map(obs => `
              <div style="padding:8px 10px; background:var(--studio-input); border:1px solid var(--studio-border); border-radius:4px; display:flex; justify-content:space-between; gap:8px; align-items:flex-start;" data-obs-id="${escapeHtml(obs.id)}">
                <div style="min-width:0; flex:1;">
                  <div style="font-size:11.5px; font-weight:700; color:var(--studio-accent-ink);">${escapeHtml(obs.routeOrStop)} <span class="studio-mono" style="color:var(--studio-muted); font-weight:600;">(${escapeHtml(formatTurkishDate(obs.observedAt) || obs.observedAt)}${obs.observedTime ? ' ' + escapeHtml(obs.observedTime) : ''})</span></div>
                  <div style="font-size:12px; color:var(--studio-text); line-height:1.45; margin-top:3px;">${escapeHtml(obs.note)}</div>
                  <div style="font-size:10.5px; color:var(--studio-muted); margin-top:2px;">Gözlemci: ${escapeHtml(obs.reporterAlias)}</div>
                </div>
                <button type="button" class="btn-sm btn-danger" onclick="deleteObservationEntry(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-obs-id]').getAttribute('data-obs-id'))">Sil</button>
              </div>
            `).join('')}
          </div>
        </div>
        ` : ''}
      </div>
    `;
  }

  function renderPetitionEditorPanel(act) {
    const pet = (act.petition && typeof act.petition === 'object') ? act.petition : {};
    const readyPetitions = Array.isArray(pet.readyPetitions) ? pet.readyPetitions : [];
    const channels = Array.isArray(pet.channels) ? pet.channels : [];
    const isSuspended = act.suspended === true;
    const expandedDraftId = KS.ui.expandedReadyPetitionId;
    const hasExplicitExpanded = Boolean(
      expandedDraftId &&
      expandedDraftId !== '__none__' &&
      readyPetitions.some(entry => entry && entry.id === expandedDraftId)
    );

    return `
      <div class="dossier-sub-section" data-petition-panel="${escapeHtml(act.id)}">
        <div class="dossier-sub-header">
          <span>Ortak Dilekçe Başvurusu — Hazır Dilekçe Alt Sayfaları (${readyPetitions.length})</span>
          <button type="button" class="btn-sm btn-add-petition" data-action="add-ready-petition" onclick="addReadyPetitionDraft(this.closest('[data-activity-id]').getAttribute('data-activity-id'))">+ Yeni Dilekçe Ekle</button>
        </div>

        <div class="hint-box" style="margin-bottom:10px;">
          Her hazır dilekçe ana ortak dilekçe sayfasında tıklanabilir bir çapa kartı olarak görünür ve kendi bağımsız Zero-JS <code>hazir-dilekce-*.html</code> alt sayfasını üretir. Ziyaretçi sayfanın her yerini serbestçe seçebilir; dilekçe kutusuna sol tık otomatik seçim veya boyama yapmaz ve kutu içinde <strong>Tümünü Seç</strong> (<code>Ctrl+A</code> / <code>⌘+A</code> / mobil uzun basma) kullanıldığında yalnızca dilekçe metni seçilir. Dilekçe metninin gerçek kopyalanabilir karakter sayısı adacığın hemen altında gösterilir; <strong>3000 karakteri aşan (3001+)</strong> dilekçelerde aşağıdaki <strong>İlgili Kurumlardan Gönderim Yönlendirmesi</strong> bölümünde CİMER seçeneği otomatik çıkarılır (kayıt editörde korunur, metin 3000 ve altına indiğinde yeniden görünür).
        </div>

        ${readyPetitions.length === 0 ? `
          <div class="hint-box warn" style="margin-bottom:12px;">
            Henüz hazır dilekçe eklenmemiş. Başlamak için <strong>+ Yeni Dilekçe Ekle</strong> düğmesini kullanın.
          </div>
        ` : readyPetitions.map((draft, dIdx) => {
          const draftFile = (draft.slug || `hazir-dilekce-${dIdx + 1}`) + '.html';
          const charMeta = getReadyPetitionCharCounterMeta(draft.draftBody || '');
          const isDraftOpen = expandedDraftId === '__none__'
            ? false
            : (hasExplicitExpanded ? (expandedDraftId === draft.id) : (dIdx === 0));
          return `
          <details class="subblock-panel ready-petition-card${isDraftOpen ? ' is-active-draft' : ''}" data-ready-petition-id="${escapeHtml(draft.id)}" ${isDraftOpen ? 'open' : ''} ontoggle="toggleReadyPetitionOpen(this.getAttribute('data-ready-petition-id'), this.open)">
            <summary class="ready-petition-summary">
              <div class="ready-petition-summary-main">
                <span class="dossier-row-index">#${dIdx + 1}</span>
                <span class="ready-petition-summary-title">${escapeHtml(draft.title || `Hazır Dilekçe ${dIdx + 1}`)}</span>
                <span class="dossier-row-badge studio-mono ready-petition-filename-badge">${escapeHtml(draftFile)}</span>
                <span class="dossier-row-badge studio-mono ready-petition-char-badge${charMeta.isCimerExcluded ? ' tone-alert' : ''}">${escapeHtml(charMeta.badgeText)}</span>
              </div>
            </summary>
            <div class="ready-petition-body">
              <div class="ready-petition-toolbar">
                <div class="ready-petition-toolbar-group">
                  <button type="button" class="btn-sm btn-secondary" ${isSuspended ? 'disabled title="Askıdaki kampanya önizlemede gizlidir"' : ''} onclick="focusPreviewPetitionDraft(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'))">Alt Sayfayı Önizle (${escapeHtml(draftFile)})</button>
                </div>
                <div class="ready-petition-toolbar-group">
                  <button type="button" class="btn-sm btn-secondary btn-move" ${dIdx === 0 ? 'disabled' : ''} onclick="moveReadyPetitionDraft(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'), -1)" title="Hazır dilekçeyi yukarı taşı" aria-label="Hazır dilekçeyi yukarı taşı">↑</button>
                  <button type="button" class="btn-sm btn-secondary btn-move" ${dIdx >= readyPetitions.length - 1 ? 'disabled' : ''} onclick="moveReadyPetitionDraft(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'), 1)" title="Hazır dilekçeyi aşağı taşı" aria-label="Hazır dilekçeyi aşağı taşı">↓</button>
                  <button type="button" class="btn-sm btn-danger" onclick="deleteReadyPetitionDraft(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'))">Sil</button>
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Hazır Dilekçe Başlığı (Çapa Kartı &amp; Alt Sayfa H1)</label>
                  <input type="text" class="form-input ready-petition-title-input" placeholder="Örn: 308 Hattında Akşam ve Hafta Sonu Düzenli Sefer Talebi" value="${escapeHtml(draft.title || '')}" oninput="updateReadyPetitionField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'), 'title', this.value)">
                </div>
                <div class="form-group">
                  <label class="form-label">Kısa Rozet / Etiket</label>
                  <input type="text" class="form-input" placeholder="Örn: Dilekçe ${dIdx + 1} · Düzenli Sefer" value="${escapeHtml(draft.badge || '')}" oninput="updateReadyPetitionField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'), 'badge', this.value)">
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Alt Sayfa URL Kökü (Slug — Örn: hazir-dilekce-${dIdx + 1})</label>
                <div style="display:flex; gap:6px;">
                  <input type="text" class="form-input studio-mono ready-petition-slug-input" placeholder="hazir-dilekce-${dIdx + 1}" value="${escapeHtml(draft.slug || '')}" oninput="updateReadyPetitionField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'), 'slug', this.value)" onblur="normalizeReadyPetitionSlug(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'), this.value)">
                  <button type="button" class="btn-sm btn-secondary" onclick="regenerateReadyPetitionSlug(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'))">Üret</button>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Muhatap Kurum (Örn: EGO Genel Müdürlüğü / Başkent 153)</label>
                <input type="text" class="form-input" placeholder="EGO Genel Müdürlüğü" value="${escapeHtml(draft.targetInstitution || '')}" oninput="updateReadyPetitionField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'), 'targetInstitution', this.value)">
              </div>

              <div class="form-group">
                <label class="form-label">Çapa Kartı Kısa Özeti</label>
                <textarea class="form-textarea" style="min-height:66px;" placeholder="Karapürçek Mahallesi sakinleri için bu dilekçenin somut talebini 1–2 cümleyle özetleyin." oninput="updateReadyPetitionField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'), 'summary', this.value)">${escapeHtml(draft.summary || '')}</textarea>
              </div>

              <div class="form-group">
                <label class="form-label">Dilekçe Metni Bölüm Başlığı</label>
                <input type="text" class="form-input" placeholder="Hazır Dilekçe ${dIdx + 1} — Karapürçek Talebi" value="${escapeHtml(draft.draftTitle || '')}" oninput="updateReadyPetitionField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'), 'draftTitle', this.value)">
              </div>

              <div class="form-group" style="margin-bottom:8px;">
                <label class="form-label">Hazır Dilekçe Metni (*kalın metin* görünür, yıldızsız kopyalanır)</label>
                <textarea class="form-textarea ready-petition-draft-textarea" style="min-height:190px;" placeholder="İlgili kurum hitabı, tarih, konu, doğrulanabilir mahalle talebi, [OPSİYONEL KİŞİSEL DENEYİM] ve imza bloğunu yazın." oninput="updateReadyPetitionField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'), 'draftBody', this.value)">${escapeHtml(draft.draftBody || '')}</textarea>
                <div class="studio-summary-meta-row">
                  <span>Boş satırla ayrılan paragraflar Zero-JS bölüm seçimine ayrılır; yıldızsız metin üzerinden sayılır (${charMeta.limit} krk sınırı: CİMER).</span>
                  <span id="readyPetitionCharCount_${escapeHtml(draft.id)}" class="${escapeHtml(charMeta.counterClass)}" role="status" aria-live="polite">${escapeHtml(charMeta.counterText)}</span>
                </div>
              </div>

              <details class="seo-details" style="margin-top:6px;">
                <summary>Alt Sayfa SEO Ayarları (${escapeHtml(draftFile)} — İsteğe Bağlı)</summary>
                <div class="form-group">
                  <label class="form-label">Özel SEO Başlığı</label>
                  <input type="text" class="form-input" placeholder="Boş bırakılırsa dilekçe başlığından otomatik üretilir" value="${escapeHtml(draft.seoTitle || '')}" oninput="updateReadyPetitionField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'), 'seoTitle', this.value)">
                </div>
                <div class="form-group" style="margin-bottom:0;">
                  <label class="form-label">Özel Meta Açıklaması</label>
                  <textarea class="form-textarea" style="min-height:58px;" placeholder="Boş bırakılırsa özetten tam cümleyle otomatik üretilir" oninput="updateReadyPetitionField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.closest('[data-ready-petition-id]').getAttribute('data-ready-petition-id'), 'seoDescription', this.value)">${escapeHtml(draft.seoDescription || '')}</textarea>
                </div>
              </details>
            </div>
          </details>`;
        }).join('')}

        <div class="ready-petition-add-footer">
          <button type="button" class="btn-sm btn-add-petition ready-petition-add-footer-btn" data-action="add-ready-petition-footer" onclick="addReadyPetitionDraft(this.closest('[data-activity-id]').getAttribute('data-activity-id'))">+ Yeni Dilekçe Ekle (${readyPetitions.length + 1}. Hazır Dilekçe)</button>
        </div>

        <div class="dossier-sub-header" style="margin-top:14px;">
          <span>İlgili Kurumlardan Gönderim Yönlendirmesi (Hazır Dilekçe Alt Sayfalarının En Altında)</span>
        </div>

        <div class="form-group">
          <label class="form-label" for="pet-inst-intro-${escapeHtml(act.id)}">Kurum Yönlendirme Açıklaması</label>
          <textarea id="pet-inst-intro-${escapeHtml(act.id)}" class="form-textarea" style="min-height:66px;" oninput="updatePetitionField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'targetInstitutionsIntro', this.value)">${escapeHtml(pet.targetInstitutionsIntro || '')}</textarea>
        </div>

        <div class="subblock-panel">
          <div class="subblock-panel-header">
            <span class="petition-channels-effective-summary">${(() => {
              const gen = KS.generator || {};
              const chSummary = typeof gen.summarizeEffectivePetitionChannels === 'function'
                ? gen.summarizeEffectivePetitionChannels(pet)
                : null;
              if (!chSummary) return `Resmî Başvuru Kanalları (${channels.length})`;
              const cimerNote = chSummary.allCimerHidden ? ' · CİMER tüm dilekçelerde gizli' : '';
              return escapeHtml(`Resmî Başvuru Kanalları (${channels.length} kayıtlı · ${chSummary.visibleCount} görünür${cimerNote})`);
            })()}</span>
            <button type="button" class="btn-sm btn-edit" onclick="addPetitionChannel(this.closest('[data-activity-id]').getAttribute('data-activity-id'))">+ Kanal Ekle</button>
          </div>
          ${channels.map((ch, cIdx) => {
            const chUrlTrimmed = String(ch.url || '').trim();
            const chUrlValid = !chUrlTrimmed || Boolean(sanitizeExternalUrl(chUrlTrimmed, ''));
            return `
            <div class="subblock-panel" style="margin-bottom:8px;" data-channel-idx="${cIdx}">
              <div class="subblock-panel-header">
                <span>Kanal #${cIdx + 1}</span>
                <button type="button" class="btn-sm btn-danger" onclick="deletePetitionChannel(this.closest('[data-activity-id]').getAttribute('data-activity-id'), Number(this.closest('[data-channel-idx]').getAttribute('data-channel-idx')))">Sil</button>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Kurum / Kanal Adı</label>
                  <input type="text" class="form-input" value="${escapeHtml(ch.name || '')}" oninput="updatePetitionChannel(this.closest('[data-activity-id]').getAttribute('data-activity-id'), Number(this.closest('[data-channel-idx]').getAttribute('data-channel-idx')), 'name', this.value)">
                </div>
                <div class="form-group">
                  <label class="form-label">Resmî URL</label>
                  <input type="url" class="form-input studio-mono" value="${escapeHtml(ch.url || '')}" oninput="updatePetitionChannel(this.closest('[data-activity-id]').getAttribute('data-activity-id'), Number(this.closest('[data-channel-idx]').getAttribute('data-channel-idx')), 'url', this.value)">
                  <div id="petChUrlErr_${escapeHtml(act.id)}_${cIdx}" class="studio-field-error">${chUrlValid ? '' : 'Yalnızca http:// veya https:// bağlantıları kabul edilir; geçersiz veya tehlikeli protokol statik çıktıda engellenir.'}</div>
                </div>
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Kapsam Notu</label>
                <input type="text" class="form-input" value="${escapeHtml(ch.note || '')}" oninput="updatePetitionChannel(this.closest('[data-activity-id]').getAttribute('data-activity-id'), Number(this.closest('[data-channel-idx]').getAttribute('data-channel-idx')), 'note', this.value)">
              </div>
            </div>
          `;
          }).join('')}
        </div>

        <div class="form-group">
          <label class="form-label" for="pet-impact-title-${escapeHtml(act.id)}">Çoklu Başvuru Etkisi Başlığı</label>
          <input type="text" id="pet-impact-title-${escapeHtml(act.id)}" class="form-input" value="${escapeHtml(pet.collectiveImpactTitle || '')}" oninput="updatePetitionField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'collectiveImpactTitle', this.value)">
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="pet-impact-text-${escapeHtml(act.id)}">Aynı / Benzer Dilekçeyi Çok Kişinin Göndermesinin Etkisi Açıklaması</label>
          <textarea id="pet-impact-text-${escapeHtml(act.id)}" class="form-textarea" style="min-height:94px;" oninput="updatePetitionField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'collectiveImpactText', this.value)">${escapeHtml(pet.collectiveImpactText || '')}</textarea>
        </div>
      </div>
    `;
  }

  /**
   * "Etkinlikler" sekmesi HTML'ini üretir.
   * @returns {string} Sekme içeriği HTML metni
   */
  function renderActivitiesTab() {
    const activities = Array.isArray(KS.state.activities) ? KS.state.activities : [];
    const cc = KS.tabs && KS.tabs.collectionControls;
    const stats = cc ? cc.getCollectionStats(activities) : { total: activities.length, activeCount: activities.length, suspendedCount: 0 };
    const countLabel = cc ? cc.buildCollectionCountSummaryText(stats) : String(activities.length);
    const dossiers = Array.isArray(KS.state.dossiers) ? KS.state.dossiers : [];
    const statusOptions = KS.assets.ACTIVITY_STATUS_OPTIONS || [];
    const typeOptions = KS.assets.ACTIVITY_TYPE_OPTIONS || [
      { value: 'petition', label: 'Ortak Dilekçe Başvurusu (Çoklu Hazır Dilekçe Alt Sayfalı)' },
      { value: 'bus-observations', label: 'Otobüs Saha Gözlemleri (CSV/TSV Arşivli)' },
      { value: 'standard', label: 'Standart Yerel Yurttaş Aktivitesi' }
    ];
    const site = KS.state.site || {};
    const siteDomain = site.domain || 'karapurcekmahallesi.org.tr';
    const refPicker = KS.tabs && KS.tabs.pageRefPicker;

    return `
      <div class="section-title">
        <span>Yerel Yurttaş Aktiviteleri (${escapeHtml(countLabel)})</span>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn-sm action-btn primary" id="addPetitionActivityBtn" onclick="addActivity('petition')">+ Ortak Dilekçe Ekle</button>
          <button type="button" class="btn-sm btn-secondary" id="addActivityBtn" onclick="addActivity('standard')">+ Yeni Aktivite</button>
        </div>
      </div>
      <div class="hint-box">
        Buradaki her aktif aktivite <code>index.html</code> ve <code>yurttas-etkinlikleri.html</code> üzerinde gösterilir ve kendi Zero-JS detay sayfasını üretir. Sürükle-bırak tutamacı ile sıralayabilir, <strong>Askıya Al</strong> ile silmeden gizleyebilirsiniz.
      </div>
      <div id="editorOpenRecordSummary" class="editor-summary-card" aria-live="polite">
        ${typeof KS.utils.renderEditorOpenRecordSummaryHtml === 'function' ? KS.utils.renderEditorOpenRecordSummaryHtml(KS.state) : ''}
      </div>

      ${activities.length === 0 ? `
        <div class="hint-box warn" style="text-align:center;">
          Henüz aktivite kaydı bulunmuyor. Başlamak için <strong>+ Yeni Aktivite Ekle</strong> düğmesini kullanın.
        </div>
      ` : `<div class="dossier-reorder-list" data-reorder-collection="activities">${activities.map((act, idx) => {
        const isExpanded = KS.ui.expandedActivityId === act.id;
        const isSuspended = act.suspended === true;
        const slugFile = (act.slug || 'yurttas-aktivitesi') + '.html';
        const catLabel = normalizeSingleWordCategory(act.category || 'Yurttaş');
        const srcValid = !String(act.sourceUrl || '').trim() || Boolean(normalizeInternalOrExternalUrl(act.sourceUrl, siteDomain));
        const pageRefValid = !String(act.relatedPageRef || '').trim() || Boolean(normalizeInternalOrExternalUrl(act.relatedPageRef, siteDomain));

        return `
        <div class="dossier-row-card ${isExpanded ? 'is-expanded' : ''} ${isSuspended ? 'is-suspended' : ''}" data-activity-id="${escapeHtml(act.id)}" data-reorder-id="${escapeHtml(act.id)}" data-reorder-index="${idx}">
          <div class="dossier-row-summary">
            ${cc ? cc.renderDragHandleHtml(act, 'Aktivite') : ''}
            <div class="dossier-row-info" draggable="true" onclick="toggleActivityEdit(this.closest('[data-activity-id]').getAttribute('data-activity-id'))" title="Aktiviteyi düzenlemek için tıklayın veya sürükleyerek sıralayın">
              <div class="dossier-row-title">
                <span class="dossier-row-index">#${idx + 1}</span>
                <span class="activity-summary-title-text">${escapeHtml(act.title || 'İsimsiz Aktivite')}</span>
              </div>
              <div class="dossier-row-meta">
                ${buildActivitySummaryMetaHtml(act, idx, stats)}
              </div>
            </div>
            <div class="dossier-row-actions">
              ${act.activityType === 'petition' ? `<button type="button" class="btn-sm btn-add-petition" data-action="add-ready-petition-quick" onclick="addReadyPetitionDraft(this.closest('[data-activity-id]').getAttribute('data-activity-id'))" title="Bu ortak dilekçe başvurusu için tek tuşla yeni hazır dilekçe ekle" aria-label="${escapeHtml((act.title || 'Ortak Dilekçe Başvurusu') + ' için yeni hazır dilekçe ekle')}">+ Yeni Dilekçe Ekle</button>` : ''}
              ${cc ? cc.renderRowActionButtonsHtml({
                idx,
                total: activities.length,
                isExpanded,
                item: act,
                editFn: 'toggleActivityEdit',
                deleteFn: 'deleteActivityById'
              }) : `
              <button type="button" class="btn-sm btn-edit ${isExpanded ? 'active' : ''}" onclick="toggleActivityEdit(this.closest('[data-activity-id]').getAttribute('data-activity-id'))">${isExpanded ? 'Kapat' : 'Düzenle'}</button>
              <button type="button" class="btn-sm btn-danger" onclick="deleteActivityById(this.closest('[data-activity-id]').getAttribute('data-activity-id'))">Sil</button>
              `}
            </div>
          </div>

          ${isExpanded ? `
          <div class="dossier-edit-panel">
            ${cc ? cc.renderSuspendedEditBannerHtml(act) : ''}
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
              <span class="studio-mono" style="font-size:11px; color:var(--studio-muted);">ID: ${escapeHtml(act.id)}</span>
              <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                ${act.activityType === 'petition' ? `<button type="button" class="btn-sm btn-add-petition" data-action="add-ready-petition-top" onclick="addReadyPetitionDraft(this.closest('[data-activity-id]').getAttribute('data-activity-id'))">+ Yeni Dilekçe Ekle</button>` : ''}
                <button type="button" class="btn-sm btn-secondary" ${isSuspended ? 'disabled title="Askıdaki kayıt önizlemede gizlidir"' : ''} onclick="focusPreviewActivityById(this.closest('[data-activity-id]').getAttribute('data-activity-id'))">Detay Sayfasını Önizle</button>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="act-type-${escapeHtml(act.id)}">Aktivite Türü</label>
              <select id="act-type-${escapeHtml(act.id)}" class="form-select" onchange="updateActivityType(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.value)">
                ${typeOptions.map(opt => `<option value="${escapeHtml(opt.value)}" ${act.activityType === opt.value ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`).join('')}
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="act-title-${escapeHtml(act.id)}">Aktivite Başlığı</label>
              <input type="text" id="act-title-${escapeHtml(act.id)}" class="form-input" value="${escapeHtml(act.title)}" oninput="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'title', this.value)">
            </div>

            <div class="form-group">
              <label class="form-label" for="act-slug-${escapeHtml(act.id)}">URL Kökü (Slug)</label>
              <div style="display:flex; gap:6px;">
                <input type="text" id="act-slug-${escapeHtml(act.id)}" class="form-input studio-mono activity-slug-input" value="${escapeHtml(act.slug || '')}" oninput="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'slug', this.value)" onblur="normalizeActivitySlug(this.closest('[data-activity-id]').getAttribute('data-activity-id'), this.value)">
                <button type="button" class="btn-sm btn-secondary" onclick="regenerateActivitySlugFromTitle(this.closest('[data-activity-id]').getAttribute('data-activity-id'))">Üret</button>
              </div>
              <div style="font-size:11px; color:var(--studio-muted); margin-top:4px;">
                Bağımsız HTML Dosyası: <code class="activity-filename-readout studio-mono">${escapeHtml(slugFile)}</code>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="act-category-${escapeHtml(act.id)}">Kategori (Tek Kelime)</label>
                <input type="text" id="act-category-${escapeHtml(act.id)}" class="form-input" value="${escapeHtml(catLabel)}" oninput="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'category', this.value)">
              </div>
              <div class="form-group">
                <label class="form-label" for="act-status-${escapeHtml(act.id)}">Durum</label>
                <select id="act-status-${escapeHtml(act.id)}" class="form-select" onchange="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'status', this.value)">
                  ${statusOptions.map(opt => `<option value="${escapeHtml(opt.value)}" ${act.status === opt.value ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="act-date-${escapeHtml(act.id)}">Kayıt Tarihi</label>
                <input type="date" id="act-date-${escapeHtml(act.id)}" class="form-input" value="${escapeHtml(parseTurkishDateToIso(act.date))}" onchange="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'date', this.value)">
              </div>
              <div class="form-group">
                <label class="form-label" for="act-dossier-${escapeHtml(act.id)}">Bağlı Kent Dosyası</label>
                <select id="act-dossier-${escapeHtml(act.id)}" class="form-select" onchange="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'relatedDossierSlug', this.value)">
                  <option value="">Bağlı dosya seçilmedi</option>
                  ${dossiers.map(d => `<option value="${escapeHtml(d.slug)}" ${act.relatedDossierSlug === d.slug ? 'selected' : ''}>${escapeHtml((d.recordCode ? d.recordCode + ' — ' : '') + d.title + (d.suspended ? ' (Askıda)' : ''))}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="act-pageref-pick-${escapeHtml(act.id)}">Genel İlgili Sayfa Referansı (İsteğe Bağlı — Ortam-Bağımsız)</label>
              <div class="form-row">
                <select id="act-pageref-pick-${escapeHtml(act.id)}" class="form-select" onchange="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'relatedPageRef', this.value)">
                  ${refPicker ? refPicker.buildPageRefSelectOptionsHtml(act.relatedPageRef || '', 'İsteğe bağlı iç sayfa seçin...') : '<option value="">Sayfa seçici yok</option>'}
                </select>
                <input type="text" id="act-pageref-input-${escapeHtml(act.id)}" class="form-input studio-mono" placeholder="sayfa.html#capa veya URL" value="${escapeHtml(act.relatedPageRef || '')}" oninput="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'relatedPageRef', this.value)">
              </div>
              <div id="actPageRefErr_${escapeHtml(act.id)}" class="studio-field-error">${pageRefValid ? '' : 'Geçerli bir iç sayfa (sayfa.html#capa) veya http(s):// adresi girin.'}</div>
            </div>

            ${act.activityType !== 'petition' ? `
            <div class="form-group">
              <label class="form-label" for="act-location-${escapeHtml(act.id)}">Kapsam / Uygulama Alanı (Karapürçek, Altındağ, Ankara)</label>
              <input type="text" id="act-location-${escapeHtml(act.id)}" class="form-input" value="${escapeHtml(act.location)}" oninput="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'location', this.value)">
            </div>
            ` : ''}

            <div class="form-group">
              <label class="form-label" for="act-summary-${escapeHtml(act.id)}">Kart Kısa Özeti</label>
              <textarea id="act-summary-${escapeHtml(act.id)}" class="form-textarea" style="min-height:66px;" oninput="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'summary', this.value)">${escapeHtml(act.summary || '')}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label" for="act-purpose-${escapeHtml(act.id)}">Amaç ve Karapürçek Bağlamı</label>
              <textarea id="act-purpose-${escapeHtml(act.id)}" class="form-textarea" style="min-height:84px;" oninput="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'purpose', this.value)">${escapeHtml(act.purpose)}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label" for="act-steps-${escapeHtml(act.id)}">Önemli Noktalar (- Madde biçiminde, **kalın** / *kalın*, bağlantı "[Etiket](sayfa.html)")</label>
              <textarea id="act-steps-${escapeHtml(act.id)}" class="form-textarea form-textarea--action-steps" rows="9" oninput="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'actionSteps', this.value)">${escapeHtml(act.actionSteps || '')}</textarea>
              ${refPicker ? refPicker.renderInlineRefToolbarHtml({
                textareaId: 'act-steps-' + act.id,
                pickerPrefix: 'act-steps-ref-' + act.id,
                collection: 'activities',
                itemId: act.id,
                fieldKey: 'actionSteps'
              }) : ''}
            </div>

            ${act.activityType !== 'petition' ? `
            <div class="form-group">
              <label class="form-label" for="act-participation-${escapeHtml(act.id)}">Açık Katılım İlkeleri</label>
              <textarea id="act-participation-${escapeHtml(act.id)}" class="form-textarea" style="min-height:66px;" oninput="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'participationInfo', this.value)">${escapeHtml(act.participationInfo)}</textarea>
            </div>
            ` : ''}

            <div class="form-group">
              <label class="form-label" for="act-source-url-${escapeHtml(act.id)}">Ek Kaynak Bağlantısı veya İç Sayfa (İsteğe Bağlı)</label>
              <input type="text" id="act-source-url-${escapeHtml(act.id)}" class="form-input studio-mono" placeholder="https://... veya sayfa.html" value="${escapeHtml(act.sourceUrl || '')}" oninput="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'sourceUrl', this.value)">
              <div id="actUrlErr_${escapeHtml(act.id)}" class="studio-field-error">${srcValid ? '' : 'Geçerli bir http(s):// bağlantısı veya site içi sayfa referansı girin.'}</div>
            </div>

            ${act.activityType === 'bus-observations' ? renderBusObservationEditorPanel(act) : ''}
            ${act.activityType === 'petition' ? renderPetitionEditorPanel(act) : ''}

            <details class="seo-details" style="margin-top:10px;">
              <summary>Detay Sayfası SEO Ayarları (${escapeHtml(slugFile)})</summary>
              <div class="form-group">
                <label class="form-label" for="act-seo-title-${escapeHtml(act.id)}">Özel SEO Başlığı</label>
                <input type="text" id="act-seo-title-${escapeHtml(act.id)}" class="form-input" placeholder="Boş bırakılırsa başlıktan üretilir" value="${escapeHtml(act.seoTitle || '')}" oninput="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'seoTitle', this.value)">
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label" for="act-seo-desc-${escapeHtml(act.id)}">Özel Meta Açıklaması</label>
                <textarea id="act-seo-desc-${escapeHtml(act.id)}" class="form-textarea" style="min-height:62px;" placeholder="Boş bırakılırsa özetten otomatik üretilir" oninput="updateActivityField(this.closest('[data-activity-id]').getAttribute('data-activity-id'), 'seoDescription', this.value)">${escapeHtml(act.seoDescription || '')}</textarea>
              </div>
            </details>
          </div>
          ` : ''}
        </div>
        `;
      }).join('')}</div>`}

      <details class="seo-details" style="margin-top:12px;">
        <summary>SEO Meta Ayarları (yurttas-etkinlikleri.html — İsteğe Bağlı)</summary>
        <div class="form-group">
          <label class="form-label" for="activitiesSeoTitleInput">Sayfa SEO Başlığı (&lt;title&gt;)</label>
          <input type="text" id="activitiesSeoTitleInput" class="form-input" placeholder="Boş bırakılırsa: Yerel Yurttaş Aktiviteleri | Karapürçek Mahallesi" value="${escapeHtml(site.activitiesSeoTitle || '')}" oninput="updateState('site.activitiesSeoTitle', this.value)">
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="activitiesSeoDescInput">Meta Açıklaması</label>
          <textarea id="activitiesSeoDescInput" class="form-textarea" style="min-height:66px;" placeholder="Boş bırakılırsa aktivite sayısına göre otomatik üretilir." oninput="updateState('site.activitiesSeoDescription', this.value)">${escapeHtml(site.activitiesSeoDescription || '')}</textarea>
        </div>
      </details>
    `;
  }

  /**
   * Tüm yerel yurttaş aktivitelerinin URL köklerini (`slug`) dışa aktarım ve kayıt öncesi tekilleştirir.
   *
   * [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
   * [HATA NEDENİ] Kayıt, `.zip` ve `son-hal/` dışa aktarımı öncesi yalnızca dosya ve haber slug'ları normalize ediliyor, etkinlik slug'ları eksik kalıyordu.
   * [ÇÖZÜM VE ÖNLEM] `normalizeAllActivitySlugs` eklendi ve tüm kayıt/yayın/dışa aktarım akışlarına bağlandı.
   */
  function normalizeAllActivitySlugs() {
    if (!Array.isArray(KS.state.activities)) return;
    KS.state.activities.forEach(act => {
      if (!act || typeof act !== 'object') return;
      act.slug = ensureUniqueSlug(act.slug, act.title, KS.state.activities, act.id);
      if (act.activityType === 'petition' && act.petition && Array.isArray(act.petition.readyPetitions)) {
        act.petition.readyPetitions.forEach((draft, dIdx) => {
          if (!draft || typeof draft !== 'object') return;
          draft.slug = ensureUniqueSlug(
            draft.slug || `hazir-dilekce-${dIdx + 1}`,
            `hazir-dilekce-${dIdx + 1}`,
            act.petition.readyPetitions,
            draft.id
          );
        });
      }
    });
  }

  KS.tabs['tab-activities'] = renderActivitiesTab;
  KS.exportGlobals({
    toggleActivityEdit,
    focusPreviewActivityById,
    focusPreviewPetitionDraft,
    normalizeAllActivitySlugs,
    addActivity,
    updateActivityType,
    deleteActivityById,
    updateActivityField,
    normalizeActivitySlug,
    regenerateActivitySlugFromTitle,
    importObservationsFromPaste,
    importObservationsFile,
    deleteObservationEntry,
    clearActivityObservations,
    updatePetitionField,
    addReadyPetitionDraft,
    moveReadyPetitionDraft,
    toggleReadyPetitionOpen,
    updateReadyPetitionField,
    normalizeReadyPetitionSlug,
    regenerateReadyPetitionSlug,
    deleteReadyPetitionDraft,
    updatePetitionChannel,
    addPetitionChannel,
    deletePetitionChannel
  });
});
