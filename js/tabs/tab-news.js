/**
 * @fileoverview Sol paneldeki "Haberler" (`tab-news`) sekmesini yönetir.
 * Karapürçek Mahallesi'ne dair tüm güncel gelişmelerin, duyuruların, saha
 * gözlemlerinin, yurttaş etkinliklerinin ve doğrulanabilir mahalle haberlerinin
 * (`KS.state.news[]`) oluşturulmasını, düzenlenmesini, sıralanmasını,
 * opsiyonel görsel önizleme ve görsel/video medya eklenmesini, silinmesini
 * ve hem `haberler.html` hem bağımsız `<haber-slug>.html` detay sayfasında
 * önizlenmesini sağlar (`V9.0.0`).
 */
window.KarapurcekStudio.registerModule('tabs/tab-news', function (KS) {
  'use strict';

  const {
    escapeHtml,
    sanitizeExternalUrl,
    normalizeInternalOrExternalUrl,
    sanitizeStaticMediaSrc,
    isValidPreviewPage,
    createUniqueId,
    ensureUniqueSlug,
    getIsoDateString,
    formatTurkishDate,
    parseTurkishDateToIso,
    getNewsSummaryMaxLength,
    validateNewsSummaries,
    showToast,
    showConfirmModal
  } = KS.utils;

  /**
   * Haber önizleme özeti için karakter sayacı ve doğrulama durumunu hesaplar.
   * @param {string} rawSummary - Ham özet metni
   * @returns {{len: number, trimmedLen: number, limit: number, isOver: boolean, isNear: boolean, counterClass: string, counterText: string, errorText: string}}
   */
  function getSummaryCounterMeta(rawSummary) {
    const limit = getNewsSummaryMaxLength();
    const raw = String(rawSummary || '');
    const len = raw.length;
    const trimmedLen = raw.trim().length;
    const isOver = trimmedLen > limit || len > limit;
    const isNear = !isOver && len >= Math.max(0, limit - 30);
    const counterClass = 'studio-char-counter' + (isOver ? ' is-over' : (isNear ? ' is-near' : ''));
    const counterText = isOver
      ? `${len} / ${limit} karakter (Sınır aşıldı)`
      : `${len} / ${limit} karakter`;
    const errorText = isOver
      ? `Önizleme özeti en fazla ${limit} karakter olabilir (şu an ${len} karakter). Kartta kesilme olmaması için özeti ${limit} karakter içine sığdırın.`
      : '';
    return { len, trimmedLen, limit, isOver, isNear, counterClass, counterText, errorText };
  }

  /**
   * Editördeki canlı karakter sayacını ve doğrulama uyarısını DOM yeniden çizimi olmadan günceller.
   * @param {string} newsId - Haber kimliği
   * @param {string} rawSummary - Güncel özet metni
   */
  function refreshNewsSummaryCounterDom(newsId, rawSummary) {
    const meta = getSummaryCounterMeta(rawSummary);
    const countEl = document.getElementById('newsSummaryCount_' + newsId);
    if (countEl) {
      countEl.className = meta.counterClass;
      countEl.textContent = meta.counterText;
    }
    const errEl = document.getElementById('newsSummaryErr_' + newsId);
    if (errEl) {
      errEl.textContent = meta.errorText;
    }
  }

  /**
   * Dışa aktarım ve yayın öncesi tüm haber özetlerinin karakter sınırına uyduğunu doğrular;
   * sınırı aşan eski veya yapıştırılmış kayıt varsa ilgili haberi açıp odaklayarak işlemi durdurur.
   * @returns {boolean} Tüm özetler geçerliyse true
   */
  function ensureValidNewsSummariesForOutput() {
    const activeNews = (Array.isArray(KS.state.news) ? KS.state.news : []).filter(n => n && n.suspended !== true);
    const result = validateNewsSummaries(activeNews);
    if (result.valid) return true;
    const first = result.violations[0];
    if (first && first.id) {
      KS.ui.expandedNewsId = first.id;
      if (typeof KS.api.switchTab === 'function') {
        KS.api.switchTab('tab-news');
      } else if (typeof KS.api.renderTabContent === 'function') {
        KS.api.renderTabContent();
      }
      const textarea = document.getElementById('news-summary-' + first.id);
      if (textarea && typeof textarea.focus === 'function') {
        try { textarea.focus(); } catch (e) {}
      }
    }
    showToast(`Hata: "${first.title}" haberinin önizleme özeti ${first.length} karakter (en fazla ${first.limit} karakter). Dışa aktarım öncesi özeti kısaltın.`);
    return false;
  }

  const MAX_NEWS_IMAGE_BYTES = 3 * 1024 * 1024;
  const MAX_NEWS_VIDEO_BYTES = 5 * 1024 * 1024;
  const ALLOWED_IMAGE_MIME_MAP = {
    'image/png': 'image/png',
    'image/jpeg': 'image/jpeg',
    'image/jpg': 'image/jpeg',
    'image/webp': 'image/webp',
    'image/gif': 'image/gif'
  };
  const ALLOWED_VIDEO_MIME_MAP = {
    'video/mp4': 'video/mp4',
    'video/webm': 'video/webm'
  };

  /**
   * Mevcut tüm ortak dilekçe etkinliklerindeki hazır dilekçe seçeneklerini düz liste halinde döndürür.
   * @returns {Array<{slug: string, title: string, badge: string, activityTitle: string, suspended: boolean}>}
   */
  function listAvailableReadyPetitionOptions() {
    const activities = Array.isArray(KS.state.activities) ? KS.state.activities : [];
    const options = [];
    const seenSlugs = new Set();
    activities.forEach(act => {
      if (!act || act.activityType !== 'petition' || !act.petition || !Array.isArray(act.petition.readyPetitions)) {
        return;
      }
      const isSuspended = act.suspended === true;
      act.petition.readyPetitions.forEach((rp, rIdx) => {
        if (!rp || typeof rp !== 'object') return;
        const slug = String(rp.slug || '').trim().toLowerCase();
        if (!slug || seenSlugs.has(slug)) return;
        seenSlugs.add(slug);
        options.push({
          slug,
          title: String(rp.title || rp.draftTitle || `Hazır Dilekçe ${rIdx + 1}`).trim(),
          badge: String(rp.badge || '').trim(),
          activityTitle: String(act.title || 'Ortak Dilekçe Başvurusu').trim(),
          suspended: isSuspended
        });
      });
    });
    return options;
  }

  /**
   * Slug değerine göre editördeki hazır dilekçe seçeneğini bulur.
   * @param {string} slug - Hazır dilekçe slug değeri
   * @returns {Object|null}
   */
  function resolvePetitionOptionBySlug(slug) {
    const clean = String(slug || '').trim().toLowerCase();
    if (!clean) return null;
    return listAvailableReadyPetitionOptions().find(opt => opt.slug === clean) || null;
  }

  /**
   * Kimliğe göre haber kaydını bulur.
   * @param {string} newsId - Haber kimliği
   * @returns {Object|null} Haber nesnesi veya null
   */
  function findNewsById(newsId) {
    if (!Array.isArray(KS.state.news)) return null;
    return KS.state.news.find(n => n && n.id === newsId) || null;
  }

  /**
   * Veri özniteliği birebir eşitliğiyle haber kartı DOM elemanını bulur.
   * @param {string} newsId - Haber kimliği
   * @returns {HTMLElement|null} Kart elemanı veya null
   */
  function findNewsCardEl(newsId) {
    const expected = String(newsId || '');
    const cards = document.querySelectorAll('[data-news-id]');
    for (let i = 0; i < cards.length; i++) {
      if (cards[i].getAttribute('data-news-id') === expected) {
        return cards[i];
      }
    }
    return null;
  }

  function buildNewsSummaryMetaHtml(item, idx, stats) {
    const cc = KS.tabs && KS.tabs.collectionControls;
    const resolvedStats = stats || (cc ? cc.getCollectionStats(KS.state.news) : null);
    const resolvedIdx = Number.isInteger(idx)
      ? idx
      : (Array.isArray(KS.state.news) ? Math.max(0, KS.state.news.indexOf(item)) : 0);
    const orderBadgeHtml = cc
      ? cc.buildRowOrderStatusBadgesHtml(resolvedStats, item, resolvedIdx)
      : '';
    const slugFile = (item.slug || 'mahalle-haberi') + '.html';
    const dateTr = formatTurkishDate(parseTurkishDateToIso(item.date)) || '-';
    const hasPreview = Boolean(item.previewImage && item.previewImage.src);
    const hasPetition = Boolean(item.relatedPetitionSlug && resolvePetitionOptionBySlug(item.relatedPetitionSlug));
    const imgCount = Array.isArray(item.images) ? item.images.length : 0;
    const vidCount = Array.isArray(item.videos) ? item.videos.length : 0;
    const summaryMeta = getSummaryCounterMeta(item.summary);
    return `
      ${orderBadgeHtml}
      <span class="dossier-row-badge tone-official">${escapeHtml(dateTr)}</span>
      <span class="dossier-row-badge studio-mono">${escapeHtml(slugFile)}</span>
      ${hasPetition ? '<span class="dossier-row-badge tone-active">Dilekçe Bağlı</span>' : ''}
      ${summaryMeta.isOver ? `<span class="dossier-row-badge tone-alert">Özet Sınırı Aşıldı (${summaryMeta.len}/${summaryMeta.limit})</span>` : ''}
      ${hasPreview ? '<span class="dossier-row-badge tone-active">Önizleme Görseli</span>' : ''}
      ${imgCount > 0 ? `<span class="dossier-row-badge">${imgCount} Görsel</span>` : ''}
      ${vidCount > 0 ? `<span class="dossier-row-badge">${vidCount} Video</span>` : ''}
    `;
  }

  /**
   * Haber kartı özet satırını formu yeniden çizmeden günceller (odağı korur).
   * @param {Object} item - Güncel haber nesnesi
   */
  function refreshNewsSummaryDom(item) {
    if (!item) return;
    const cardEl = findNewsCardEl(item.id);
    if (!cardEl) return;
    const idx = Array.isArray(KS.state.news) ? Math.max(0, KS.state.news.indexOf(item)) : 0;
    const cc = KS.tabs && KS.tabs.collectionControls;
    const stats = cc ? cc.getCollectionStats(KS.state.news) : null;
    const titleEl = cardEl.querySelector('.news-summary-title-text');
    if (titleEl) {
      titleEl.textContent = item.title || 'İsimsiz Haber Kaydı';
    }
    const slugFile = (item.slug || 'mahalle-haberi') + '.html';
    const metaEl = cardEl.querySelector('.dossier-row-meta');
    if (metaEl) {
      metaEl.innerHTML = buildNewsSummaryMetaHtml(item, idx, stats);
    }
    const filenameReadout = cardEl.querySelector('.news-filename-readout');
    if (filenameReadout) {
      filenameReadout.textContent = slugFile;
    }
  }

  /**
   * Haber düzenleme akordeonunu açar veya kapatır.
   * @param {string} newsId - Haber kimliği
   */
  function toggleNewsEdit(newsId) {
    KS.ui.expandedNewsId = (KS.ui.expandedNewsId === newsId) ? null : newsId;
    KS.api.renderTabContent();
  }

  /**
   * Tüm haberlerin URL köklerini (`slug`) dışa aktarım ve kayıt öncesi tekilleştirir.
   */
  function normalizeAllNewsSlugs() {
    if (!Array.isArray(KS.state.news)) return;
    KS.state.news.forEach(item => {
      if (!item || typeof item !== 'object') return;
      item.slug = ensureUniqueSlug(item.slug, item.title, KS.state.news, item.id);
    });
  }

  /**
   * Canlı önizlemede seçili haberin bağımsız `<slug>.html` detay sayfasını açar.
   * @param {string} newsId - Haber kimliği
   */
  function focusPreviewNewsById(newsId) {
    const item = findNewsById(newsId);
    if (!item) return;
    if (item.suspended === true) {
      showToast('Bu haber şu anda askıda; önizlemede görmek için önce etkinleştirin.');
      return;
    }
    const clean = ensureUniqueSlug(item.slug, item.title, KS.state.news, item.id);
    if (clean !== item.slug) {
      item.slug = clean;
      refreshNewsSummaryDom(item);
      KS.api.persistState(true);
    }
    const pageId = 'news:' + item.slug;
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
   * Yeni bir Karapürçek Mahallesi haber kaydı ekler ve detay sayfası önizlemesini açar.
   */
  function addNewsItem() {
    if (!Array.isArray(KS.state.news)) KS.state.news = [];
    const todayIso = getIsoDateString(new Date());
    const newId = createUniqueId('haber-', KS.state.news);
    const title = 'Karapürçek Mahallesi Yeni Gelişme / Haber Kaydı';
    const slug = ensureUniqueSlug('', title, KS.state.news, newId);
    const created = {
      id: newId,
      slug,
      suspended: false,
      title,
      summary: 'Karapürçek Mahallesi sakinlerini ilgilendiren güncel gelişme, duyuru, saha gözlemi veya iyileştirme haberi.',
      body: [
        '## Gelişmenin Özeti ve Mahalle Etkisi',
        'Karapürçek Mahallesi daha iyisine layıktır ilkesiyle paylaşılan bu haber kaydının tam metnini, saha gözlemlerini ve yurttaş bilgilendirme notlarını buraya yazabilirsiniz.'
      ].join('\n'),
      date: todayIso,
      institutionOrActor: 'Karapürçek Mahallesi Yurttaş Takibi / İlgili Kurum',
      sourceLabel: 'Doğrulama / Saha Kaydı',
      sourceUrl: '',
      relatedDossierSlug: '',
      relatedPetitionSlug: '',
      relatedPageRef: '',
      previewImage: null,
      images: [],
      videos: [],
      seoTitle: '',
      seoDescription: '',
      updatedAt: todayIso
    };
    KS.state.news.unshift(created);
    KS.ui.expandedNewsId = newId;
    KS.ui.currentPreviewPage = 'news:' + slug;
    KS.ui.currentPreviewAnchor = '';
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Yeni mahalle haberi eklendi.');
  }

  /**
   * Onay aldıktan sonra belirtilen kimliğe sahip haber kaydını siler.
   * @param {string} newsId - Silinecek haber kimliği
   */
  function deleteNewsItemById(newsId) {
    const idx = Array.isArray(KS.state.news)
      ? KS.state.news.findIndex(n => n && n.id === newsId)
      : -1;
    if (idx === -1) return;
    const target = KS.state.news[idx];
    showConfirmModal(`"${target.title || 'Bu haber kaydı'}" öğesini silmek istiyor musunuz?`, function () {
      const liveIdx = Array.isArray(KS.state.news)
        ? KS.state.news.findIndex(n => n && n.id === newsId)
        : -1;
      if (liveIdx === -1) return;
      const removed = KS.state.news[liveIdx];
      if (KS.ui.expandedNewsId === newsId) KS.ui.expandedNewsId = null;
      if (removed && KS.ui.currentPreviewPage === 'news:' + removed.slug) {
        KS.ui.currentPreviewPage = 'haberler';
        KS.ui.currentPreviewAnchor = '';
      }
      KS.state.news.splice(liveIdx, 1);
      KS.api.persistState(true);
      KS.api.renderTabContent();
      KS.api.updateLivePreview();
      showToast('Haber kaydı silindi.');
    });
  }

  /**
   * Haber kaydının listedeki sırasını yukarı (`-1`) veya aşağı (`+1`) taşır.
   * @param {string} newsId - Haber kimliği
   * @param {number} delta - Hareket yönü (`-1` veya `1`)
   */
  function moveNewsItem(newsId, delta) {
    const cc = KS.tabs && KS.tabs.collectionControls;
    if (cc && typeof cc.moveCollectionItem === 'function') {
      cc.moveCollectionItem('news', newsId, delta);
      return;
    }
    if (!Array.isArray(KS.state.news) || KS.state.news.length < 2) return;
    const idx = KS.state.news.findIndex(n => n && n.id === newsId);
    if (idx === -1) return;
    const nextIdx = idx + (delta < 0 ? -1 : 1);
    if (nextIdx < 0 || nextIdx >= KS.state.news.length) return;
    const [moved] = KS.state.news.splice(idx, 1);
    KS.state.news.splice(nextIdx, 0, moved);
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast(delta < 0 ? 'Haber yukarı taşındı.' : 'Haber aşağı taşındı.');
  }

  /**
   * Haber kayıtlarını tarih damgasına göre en yeniden en eskiye sıralar.
   */
  function sortNewsByDateDesc() {
    if (!Array.isArray(KS.state.news) || KS.state.news.length < 2) return;
    KS.state.news = KS.state.news
      .map((item, idx) => ({ item, idx }))
      .sort((a, b) => {
        const isoA = parseTurkishDateToIso(a.item && a.item.date) || '0000-00-00';
        const isoB = parseTurkishDateToIso(b.item && b.item.date) || '0000-00-00';
        if (isoA !== isoB) return isoB.localeCompare(isoA);
        return a.idx - b.idx;
      })
      .map(wrap => wrap.item);
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Haberler tarihe göre en yeniden en eskiye sıralandı.');
  }

  /**
   * Haber kaydının bir alanını günceller.
   * @param {string} newsId - Haber kimliği
   * @param {string} key - Alan adı
   * @param {string} val - Yeni değer
   */
  /* [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
   * [HATA NEDENİ] Haber detay sayfası önizlenirken `slug` alanına yazıldığında `KS.ui.currentPreviewPage` güncellenmediği için önizleme ana sayfaya sıçrıyordu.
   * [ÇÖZÜM VE ÖNLEM] `slug` değişiminde önceki rota kimliği aktifse yeni rota kimliğiyle senkronize edildi. */
  function updateNewsField(newsId, key, val) {
    const item = findNewsById(newsId);
    if (!item) return;
    let wasPreviewingThis = false;
    if (key === 'slug' && KS.generator && typeof KS.generator.buildSiteRouteTable === 'function') {
      const prevEntry = KS.generator.buildSiteRouteTable(KS.state).byNews.get(item);
      if (prevEntry && KS.ui.currentPreviewPage === prevEntry.id) {
        wasPreviewingThis = true;
      }
    }
    if (key === 'date') {
      item.date = parseTurkishDateToIso(val) || item.date || getIsoDateString(new Date());
    } else if (key === 'sourceUrl' || key === 'relatedPageRef') {
      const trimmed = String(val || '').trim();
      const siteDomain = (KS.state && KS.state.site && KS.state.site.domain) || 'karapurcekmahallesi.org.tr';
      const normalized = normalizeInternalOrExternalUrl(trimmed, siteDomain);
      item[key] = normalized || trimmed;
      const errElId = key === 'sourceUrl' ? ('newsUrlErr_' + newsId) : ('newsPageRefErr_' + newsId);
      const errEl = document.getElementById(errElId);
      if (errEl) {
        errEl.textContent = (!trimmed || Boolean(normalized))
          ? ''
          : 'Geçerli bir http(s):// bağlantısı veya site içi sayfa referansı (ör. ortak-dilekce-basvurusu.html) girin.';
      }
    } else if (key === 'summary') {
      const limit = getNewsSummaryMaxLength();
      const rawVal = String(val || '');
      item.summary = rawVal;
      refreshNewsSummaryCounterDom(newsId, rawVal);
      if (rawVal.trim().length > limit) {
        item.updatedAt = getIsoDateString(new Date());
        refreshNewsSummaryDom(item);
        KS.api.persistState(true);
        return;
      }
    } else {
      item[key] = val;
    }
    if (wasPreviewingThis && KS.generator && typeof KS.generator.buildSiteRouteTable === 'function') {
      const nextEntry = KS.generator.buildSiteRouteTable(KS.state).byNews.get(item);
      if (nextEntry) KS.ui.currentPreviewPage = nextEntry.id;
    }
    item.updatedAt = getIsoDateString(new Date());
    refreshNewsSummaryDom(item);
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * Haberin URL kökünü (`slug`) odaktan çıkıldığında benzersiz ASCII biçime normalleştirir.
   * @param {string} newsId - Haber kimliği
   * @param {string} rawSlug - Ham slug
   */
  function normalizeNewsSlug(newsId, rawSlug) {
    const item = findNewsById(newsId);
    if (!item) return;
    const oldSlug = item.slug;
    const uniqueSlug = ensureUniqueSlug(rawSlug, item.title, KS.state.news, item.id);
    item.slug = uniqueSlug;
    if (KS.ui.currentPreviewPage === 'news:' + oldSlug) {
      KS.ui.currentPreviewPage = 'news:' + uniqueSlug;
    }
    const cardEl = findNewsCardEl(item.id);
    if (cardEl) {
      const slugInput = cardEl.querySelector('.news-slug-input');
      if (slugInput && slugInput.value !== uniqueSlug) slugInput.value = uniqueSlug;
    }
    refreshNewsSummaryDom(item);
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * Başlıktan haber URL kökü (`slug`) üretir.
   * @param {string} newsId - Haber kimliği
   */
  function regenerateNewsSlugFromTitle(newsId) {
    const item = findNewsById(newsId);
    if (!item) return;
    const oldSlug = item.slug;
    item.slug = ensureUniqueSlug('', item.title, KS.state.news, item.id);
    if (KS.ui.currentPreviewPage === 'news:' + oldSlug) {
      KS.ui.currentPreviewPage = 'news:' + item.slug;
    }
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Haber URL kökü (slug) başlıktan yenilendi.');
  }

  /**
   * Dosya uzantısı veya MIME türünden güvenli görsel/video MIME değerini çözer.
   */
  function resolveAllowedMediaMime(file, kind) {
    if (!file) return '';
    const map = kind === 'video' ? ALLOWED_VIDEO_MIME_MAP : ALLOWED_IMAGE_MIME_MAP;
    const rawMime = String(file.type || '').trim().toLowerCase();
    if (rawMime && Object.prototype.hasOwnProperty.call(map, rawMime)) {
      return map[rawMime];
    }
    const name = String(file.name || '').toLowerCase();
    if (kind === 'video') {
      if (name.endsWith('.mp4')) return 'video/mp4';
      if (name.endsWith('.webm')) return 'video/webm';
      return '';
    }
    if (name.endsWith('.png')) return 'image/png';
    if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
    if (name.endsWith('.webp')) return 'image/webp';
    if (name.endsWith('.gif')) return 'image/gif';
    return '';
  }

  /**
   * Seçilen yerel görsel veya video dosyasını Data URI ve doğal boyutlarıyla okur.
   */
  function readLocalMediaFile(file, kind, onReady) {
    if (!file) return;
    const maxBytes = kind === 'video' ? MAX_NEWS_VIDEO_BYTES : MAX_NEWS_IMAGE_BYTES;
    const maxLabel = kind === 'video' ? '5 MB' : '3 MB';
    if (typeof file.size === 'number' && file.size > maxBytes) {
      showToast(`Hata: Seçilen ${kind === 'video' ? 'video' : 'görsel'} dosyası ${maxLabel} sınırını aşıyor.`);
      return;
    }
    const targetMime = resolveAllowedMediaMime(file, kind);
    if (!targetMime) {
      showToast(kind === 'video'
        ? 'Desteklenen video biçimleri: MP4 veya WebM.'
        : 'Desteklenen görsel biçimleri: PNG, JPEG, WebP veya GIF.');
      return;
    }

    const reader = new FileReader();
    reader.onload = function (ev) {
      let dataUrl = String((ev && ev.target && ev.target.result) || '');
      if (dataUrl.startsWith('data:;base64,')) {
        dataUrl = 'data:' + targetMime + ';base64,' + dataUrl.slice('data:;base64,'.length);
      }
      const cleanSrc = sanitizeStaticMediaSrc(dataUrl, kind);
      if (!cleanSrc) {
        showToast('Seçilen medya dosyası güvenlik doğrulamasından geçemedi.');
        return;
      }

      if (kind === 'image') {
        const probeImg = new Image();
        probeImg.onload = function () {
          onReady({
            src: cleanSrc,
            width: Number(probeImg.naturalWidth) || 0,
            height: Number(probeImg.naturalHeight) || 0
          });
        };
        /* [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
         * [HATA NEDENİ] Bozuk veya uzantısı değiştirilmiş geçersiz görsel dosyalarında `probeImg.onerror` yine de `onReady` çağırıp bozuk görseli ekliyordu.
         * [ÇÖZÜM VE ÖNLEM] Hata durumunda bozuk görsel reddedilerek kullanıcıya uyarı gösterildi. */
        probeImg.onerror = function () {
          showToast('Seçilen görsel bozuk veya geçerli bir resim dosyası değil; eklenmedi.');
        };
        probeImg.src = cleanSrc;
        return;
      }

      const probeVid = document.createElement('video');
      let settled = false;
      const finishVideo = (w, h) => {
        if (settled) return;
        settled = true;
        probeVid.removeAttribute('src');
        onReady({ src: cleanSrc, width: w || 0, height: h || 0 });
      };
      probeVid.preload = 'metadata';
      probeVid.onloadedmetadata = function () {
        finishVideo(Number(probeVid.videoWidth) || 0, Number(probeVid.videoHeight) || 0);
      };
      probeVid.onerror = function () {
        finishVideo(0, 0);
      };
      probeVid.src = cleanSrc;
    };
    reader.onerror = function () {
      showToast('Medya dosyası okunamadı.');
    };
    reader.readAsDataURL(file);
  }

  /**
   * İsteğe bağlı haber önizleme görselini yerel dosyadan yükler.
   */
  function uploadNewsPreviewImage(newsId, inputEl) {
    const item = findNewsById(newsId);
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (!item || !file) return;
    readLocalMediaFile(file, 'image', function (res) {
      const existingAlt = (item.previewImage && item.previewImage.alt) ? item.previewImage.alt : '';
      item.previewImage = {
        src: res.src,
        alt: existingAlt || (item.title ? `${item.title} önizleme görseli` : ''),
        width: res.width,
        height: res.height
      };
      item.updatedAt = getIsoDateString(new Date());
      KS.api.persistState(true);
      KS.api.renderTabContent();
      KS.api.updateLivePreview();
      showToast('Haber önizleme görseli eklendi.');
    });
    inputEl.value = '';
  }

  /**
   * Haber önizleme görselinin alternatif açıklamasını günceller.
   */
  function updateNewsPreviewAlt(newsId, val) {
    const item = findNewsById(newsId);
    if (!item || !item.previewImage || typeof item.previewImage !== 'object') return;
    item.previewImage.alt = val;
    item.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * İsteğe bağlı haber önizleme görselini kaldırır (hatasız görselsiz düzene döner).
   */
  function clearNewsPreviewImage(newsId) {
    const item = findNewsById(newsId);
    if (!item) return;
    item.previewImage = null;
    item.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Haber önizleme görseli kaldırıldı.');
  }

  /**
   * Haber detay sayfasına yeni görsel ekler.
   */
  function addNewsGalleryImage(newsId, inputEl) {
    const item = findNewsById(newsId);
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (!item || !file) return;
    if (!Array.isArray(item.images)) item.images = [];
    readLocalMediaFile(file, 'image', function (res) {
      const imgId = createUniqueId('haber-gorsel-', item.images);
      const baseName = String(file.name || '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      item.images.push({
        id: imgId,
        src: res.src,
        alt: baseName || (item.title ? `${item.title} görseli` : 'Haber görseli'),
        caption: '',
        width: res.width,
        height: res.height
      });
      item.updatedAt = getIsoDateString(new Date());
      KS.api.persistState(true);
      KS.api.renderTabContent();
      KS.api.updateLivePreview();
      showToast('Habere görsel eklendi.');
    });
    inputEl.value = '';
  }

  /**
   * Haber detay görselinin alanını (`alt` veya `caption`) günceller.
   */
  function updateNewsGalleryImageField(newsId, imgId, fieldKey, val) {
    const item = findNewsById(newsId);
    if (!item || !Array.isArray(item.images)) return;
    const target = item.images.find(img => img && img.id === imgId);
    if (!target) return;
    target[fieldKey] = val;
    item.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * Haber detay görselini kaldırır.
   */
  function deleteNewsGalleryImage(newsId, imgId) {
    const item = findNewsById(newsId);
    if (!item || !Array.isArray(item.images)) return;
    const idx = item.images.findIndex(img => img && img.id === imgId);
    if (idx === -1) return;
    item.images.splice(idx, 1);
    item.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Haber görseli kaldırıldı.');
  }

  /**
   * Haber detay sayfasına yeni video (MP4/WebM) ekler.
   */
  function addNewsVideo(newsId, inputEl) {
    const item = findNewsById(newsId);
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (!item || !file) return;
    if (!Array.isArray(item.videos)) item.videos = [];
    readLocalMediaFile(file, 'video', function (res) {
      const vidId = createUniqueId('haber-video-', item.videos);
      const baseName = String(file.name || '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      item.videos.push({
        id: vidId,
        src: res.src,
        title: baseName || 'Mahalle Saha Videosu',
        caption: '',
        width: res.width,
        height: res.height
      });
      item.updatedAt = getIsoDateString(new Date());
      KS.api.persistState(true);
      KS.api.renderTabContent();
      KS.api.updateLivePreview();
      showToast('Habere video eklendi.');
    });
    inputEl.value = '';
  }

  /**
   * Haber videosunun başlık veya açıklama bilgisini günceller.
   */
  function updateNewsVideoField(newsId, vidId, fieldKey, val) {
    const item = findNewsById(newsId);
    if (!item || !Array.isArray(item.videos)) return;
    const target = item.videos.find(vid => vid && vid.id === vidId);
    if (!target) return;
    target[fieldKey] = val;
    item.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * Haber videosunu kaldırır.
   */
  function deleteNewsVideo(newsId, vidId) {
    const item = findNewsById(newsId);
    if (!item || !Array.isArray(item.videos)) return;
    const idx = item.videos.findIndex(vid => vid && vid.id === vidId);
    if (idx === -1) return;
    item.videos.splice(idx, 1);
    item.updatedAt = getIsoDateString(new Date());
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    showToast('Haber videosu kaldırıldı.');
  }

  /**
   * "Haberler" sekmesi HTML'ini üretir.
   * @returns {string} Sekme içeriği HTML metni
   */
  function renderNewsTab() {
    const newsList = Array.isArray(KS.state.news) ? KS.state.news : [];
    const cc = KS.tabs && KS.tabs.collectionControls;
    const stats = cc ? cc.getCollectionStats(newsList) : { total: newsList.length, activeCount: newsList.length, suspendedCount: 0 };
    const countLabel = cc ? cc.buildCollectionCountSummaryText(stats) : String(newsList.length);
    const dossiers = Array.isArray(KS.state.dossiers) ? KS.state.dossiers : [];
    const petitionOptions = listAvailableReadyPetitionOptions();
    const site = KS.state.site || {};
    const siteDomain = site.domain || 'karapurcekmahallesi.org.tr';
    const refPicker = KS.tabs && KS.tabs.pageRefPicker;

    return `
      <div class="section-title">
        <span>Karapürçek Haberler (${escapeHtml(countLabel)})</span>
        <div style="display:flex; gap:6px; align-items:center;">
          ${newsList.length > 1 ? `<button type="button" class="btn-sm btn-secondary" onclick="sortNewsByDateDesc()" title="Haberleri tarihe göre en yeniden en eskiye sıralar">Tarihe Göre Sırala</button>` : ''}
          <button type="button" class="btn-sm action-btn primary" id="addNewsItemBtn" onclick="addNewsItem()">+ Yeni Haber Ekle</button>
        </div>
      </div>
      <div class="hint-box">
        Karapürçek Mahallesi’ne dair güncel gelişmeleri, duyuruları ve doğrulanabilir mahalle haberlerini burada yönetebilir, sürükle-bırak tutamacı (veya ↑ / ↓) ile sıralayabilir ve <strong>Askıya Al</strong> ile silmeden yayından gizleyebilirsiniz.
      </div>

      ${newsList.length === 0 ? `
        <div class="hint-box warn" style="text-align:center;">
          Henüz mahalle haberi kaydı bulunmuyor. Başlamak için <strong>+ Yeni Haber Ekle</strong> düğmesini kullanın.
        </div>
      ` : `<div class="dossier-reorder-list" data-reorder-collection="news">${newsList.map((item, idx) => {
        const isExpanded = KS.ui.expandedNewsId === item.id;
        const isSuspended = item.suspended === true;
        const slugFile = (item.slug || 'mahalle-haberi') + '.html';
        const images = Array.isArray(item.images) ? item.images : [];
        const videos = Array.isArray(item.videos) ? item.videos : [];
        const srcValid = !String(item.sourceUrl || '').trim() || Boolean(normalizeInternalOrExternalUrl(item.sourceUrl, siteDomain));
        const pageRefValid = !String(item.relatedPageRef || '').trim() || Boolean(normalizeInternalOrExternalUrl(item.relatedPageRef, siteDomain));
        const summaryMeta = getSummaryCounterMeta(item.summary);
        const hasPreview = Boolean(item.previewImage && item.previewImage.src);

        return `
        <div class="dossier-row-card ${isExpanded ? 'is-expanded' : ''} ${isSuspended ? 'is-suspended' : ''}" data-news-id="${escapeHtml(item.id)}" data-reorder-id="${escapeHtml(item.id)}" data-reorder-index="${idx}">
          <div class="dossier-row-summary">
            ${cc ? cc.renderDragHandleHtml(item, 'Haber') : ''}
            <div class="dossier-row-info" draggable="true" onclick="toggleNewsEdit(this.closest('[data-news-id]').getAttribute('data-news-id'))" title="Haberi düzenlemek için tıklayın veya sürükleyerek sıralayın">
              <div class="dossier-row-title">
                <span class="dossier-row-index">#${idx + 1}</span>
                <span class="news-summary-title-text">${escapeHtml(item.title || 'İsimsiz Haber Kaydı')}</span>
              </div>
              <div class="dossier-row-meta">
                ${buildNewsSummaryMetaHtml(item, idx, stats)}
              </div>
            </div>
            <div class="dossier-row-actions">
              ${cc ? cc.renderRowActionButtonsHtml({
                idx,
                total: newsList.length,
                isExpanded,
                item,
                editFn: 'toggleNewsEdit',
                deleteFn: 'deleteNewsItemById'
              }) : `
              <button type="button" class="btn-sm btn-secondary" ${idx === 0 ? 'disabled' : ''} onclick="moveNewsItem(this.closest('[data-news-id]').getAttribute('data-news-id'), -1)" title="Yukarı taşı" aria-label="Haberi yukarı taşı">↑</button>
              <button type="button" class="btn-sm btn-secondary" ${idx === newsList.length - 1 ? 'disabled' : ''} onclick="moveNewsItem(this.closest('[data-news-id]').getAttribute('data-news-id'), 1)" title="Aşağı taşı" aria-label="Haberi aşağı taşı">↓</button>
              <button type="button" class="btn-sm btn-edit ${isExpanded ? 'active' : ''}" onclick="toggleNewsEdit(this.closest('[data-news-id]').getAttribute('data-news-id'))">${isExpanded ? 'Kapat' : 'Düzenle'}</button>
              <button type="button" class="btn-sm btn-danger" onclick="deleteNewsItemById(this.closest('[data-news-id]').getAttribute('data-news-id'))">Sil</button>
              `}
            </div>
          </div>

          ${isExpanded ? `
          <div class="dossier-edit-panel">
            ${cc ? cc.renderSuspendedEditBannerHtml(item) : ''}
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
              <span class="studio-mono" style="font-size:11px; color:var(--studio-muted);">Detay Sayfası: <span class="news-filename-readout">${escapeHtml(slugFile)}</span></span>
              <button type="button" class="btn-sm btn-secondary" ${isSuspended ? 'disabled title="Askıdaki kayıt önizlemede gizlidir"' : ''} onclick="focusPreviewNewsById(this.closest('[data-news-id]').getAttribute('data-news-id'))">Detay Sayfasını Önizle</button>
            </div>

            <div class="form-group">
              <label class="form-label" for="news-title-${escapeHtml(item.id)}">Haber Başlığı</label>
              <input type="text" id="news-title-${escapeHtml(item.id)}" class="form-input" value="${escapeHtml(item.title || '')}" oninput="updateNewsField(this.closest('[data-news-id]').getAttribute('data-news-id'), 'title', this.value)">
            </div>

            <div class="form-group">
              <label class="form-label" for="news-slug-${escapeHtml(item.id)}">URL Kökü (Slug)</label>
              <div style="display:flex; gap:6px;">
                <input type="text" id="news-slug-${escapeHtml(item.id)}" class="form-input studio-mono news-slug-input" value="${escapeHtml(item.slug || '')}" oninput="updateNewsField(this.closest('[data-news-id]').getAttribute('data-news-id'), 'slug', this.value)" onblur="normalizeNewsSlug(this.closest('[data-news-id]').getAttribute('data-news-id'), this.value)">
                <button type="button" class="btn-sm btn-secondary" onclick="regenerateNewsSlugFromTitle(this.closest('[data-news-id]').getAttribute('data-news-id'))">Üret</button>
              </div>
              <div style="font-size:11px; color:var(--studio-muted); margin-top:4px;">
                Bağımsız HTML Dosyası: <code class="news-filename-readout studio-mono">${escapeHtml(slugFile)}</code>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="news-summary-${escapeHtml(item.id)}">Önizleme Özeti (Haberler Kartı &amp; Giriş — En Fazla ${summaryMeta.limit} Karakter)</label>
              <textarea id="news-summary-${escapeHtml(item.id)}" class="form-textarea" style="min-height:84px;" maxlength="${summaryMeta.limit}" placeholder="Karapürçek Mahallesi haber özeti (en fazla ${summaryMeta.limit} karakter; Haberler sayfasındaki kartta kırpılmadan tam görünür)." oninput="updateNewsField(this.closest('[data-news-id]').getAttribute('data-news-id'), 'summary', this.value)">${escapeHtml(item.summary || '')}</textarea>
              <div class="studio-summary-meta-row">
                <span>Haberler kartında sonuna “...” konmadan eksiksiz gösterilir.</span>
                <span id="newsSummaryCount_${escapeHtml(item.id)}" class="${escapeHtml(summaryMeta.counterClass)}">${escapeHtml(summaryMeta.counterText)}</span>
              </div>
              <div id="newsSummaryErr_${escapeHtml(item.id)}" class="studio-field-error">${escapeHtml(summaryMeta.errorText)}</div>
            </div>

            <div class="form-group">
              <label class="form-label" for="news-body-${escapeHtml(item.id)}">Tam Haber Metni (Alt başlık "## ...", madde "- ...", bağlantı "[Etiket](sayfa.html)")</label>
              <textarea id="news-body-${escapeHtml(item.id)}" class="form-textarea" style="min-height:130px;" oninput="updateNewsField(this.closest('[data-news-id]').getAttribute('data-news-id'), 'body', this.value)">${escapeHtml(item.body || '')}</textarea>
              ${refPicker ? refPicker.renderInlineRefToolbarHtml({
                textareaId: 'news-body-' + item.id,
                pickerPrefix: 'news-body-ref-' + item.id,
                collection: 'news',
                itemId: item.id,
                fieldKey: 'body'
              }) : ''}
            </div>

            <div class="form-group">
              <label class="form-label" for="news-date-${escapeHtml(item.id)}">Tarih Damgası (&lt;time&gt;)</label>
              <input type="date" id="news-date-${escapeHtml(item.id)}" class="form-input" value="${escapeHtml(parseTurkishDateToIso(item.date))}" onchange="updateNewsField(this.closest('[data-news-id]').getAttribute('data-news-id'), 'date', this.value)">
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="news-dossier-${escapeHtml(item.id)}">İlgili Kalıcı Kent Dosyası (Opsiyonel)</label>
                <select id="news-dossier-${escapeHtml(item.id)}" class="form-select" onchange="updateNewsField(this.closest('[data-news-id]').getAttribute('data-news-id'), 'relatedDossierSlug', this.value)">
                  <option value="">Bağlı dosya seçilmedi</option>
                  ${dossiers.map(d => `<option value="${escapeHtml(d.slug)}" ${item.relatedDossierSlug === d.slug ? 'selected' : ''}>${escapeHtml((d.recordCode ? d.recordCode + ' — ' : '') + d.title + (d.suspended ? ' (Askıda)' : ''))}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="news-petition-${escapeHtml(item.id)}">Konu ile İlgili Hazır Dilekçe (Opsiyonel)</label>
                <select id="news-petition-${escapeHtml(item.id)}" class="form-select" onchange="updateNewsField(this.closest('[data-news-id]').getAttribute('data-news-id'), 'relatedPetitionSlug', this.value)">
                  <option value="">Hazır Dilekçe Seçiniz (İsteğe bağlı)</option>
                  ${petitionOptions.map(opt => `<option value="${escapeHtml(opt.slug)}" ${item.relatedPetitionSlug === opt.slug ? 'selected' : ''}>${escapeHtml(opt.title + (opt.suspended ? ' (Askıda)' : ''))}</option>`).join('')}
                </select>
                ${(item.relatedPetitionSlug && !petitionOptions.some(opt => opt.slug === item.relatedPetitionSlug))
                  ? `<div style="font-size:11px; color:var(--studio-muted); margin-top:4px;">Önceki seçili hazır dilekçe (<code>${escapeHtml(item.relatedPetitionSlug)}</code>) artık listede yok; statik çıktıda bağlantı üretilmeyecek.</div>`
                  : ''}
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="news-pageref-pick-${escapeHtml(item.id)}">Genel İlgili Sayfa Referansı (İsteğe Bağlı — Ortam-Bağımsız)</label>
              <div class="form-row">
                <select id="news-pageref-pick-${escapeHtml(item.id)}" class="form-select" onchange="updateNewsField(this.closest('[data-news-id]').getAttribute('data-news-id'), 'relatedPageRef', this.value)">
                  ${refPicker ? refPicker.buildPageRefSelectOptionsHtml(item.relatedPageRef || '', 'İsteğe bağlı iç sayfa seçin...') : '<option value="">Sayfa seçici yok</option>'}
                </select>
                <input type="text" id="news-pageref-input-${escapeHtml(item.id)}" class="form-input studio-mono" placeholder="sayfa.html#capa veya URL" value="${escapeHtml(item.relatedPageRef || '')}" oninput="updateNewsField(this.closest('[data-news-id]').getAttribute('data-news-id'), 'relatedPageRef', this.value)">
              </div>
              <div id="newsPageRefErr_${escapeHtml(item.id)}" class="studio-field-error">${pageRefValid ? '' : 'Geçerli bir iç sayfa (sayfa.html#capa) veya http(s):// adresi girin.'}</div>
            </div>

            <div class="form-group">
              <label class="form-label" for="news-actor-${escapeHtml(item.id)}">İlgili Kurum veya Aktör (Detay Sayfasında Gösterilir)</label>
              <input type="text" id="news-actor-${escapeHtml(item.id)}" class="form-input" placeholder="Örn: Karapürçek Mahalle Muhtarlığı / Yurttaş Takibi" value="${escapeHtml(item.institutionOrActor || '')}" oninput="updateNewsField(this.closest('[data-news-id]').getAttribute('data-news-id'), 'institutionOrActor', this.value)">
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="news-source-label-${escapeHtml(item.id)}">Kaynak / Kanıt Etiketi</label>
                <input type="text" id="news-source-label-${escapeHtml(item.id)}" class="form-input" placeholder="Örn: Saha Gözlemi / Resmî Duyuru" value="${escapeHtml(item.sourceLabel || '')}" oninput="updateNewsField(this.closest('[data-news-id]').getAttribute('data-news-id'), 'sourceLabel', this.value)">
              </div>
              <div class="form-group">
                <label class="form-label" for="news-source-url-${escapeHtml(item.id)}">Kaynak / Kanıt URL veya İç Sayfa (İsteğe Bağlı)</label>
                <input type="text" id="news-source-url-${escapeHtml(item.id)}" class="form-input studio-mono" placeholder="https://... veya sayfa.html" value="${escapeHtml(item.sourceUrl || '')}" oninput="updateNewsField(this.closest('[data-news-id]').getAttribute('data-news-id'), 'sourceUrl', this.value)">
              </div>
            </div>
            <div id="newsUrlErr_${escapeHtml(item.id)}" class="studio-field-error" style="margin-top:-6px; margin-bottom:6px;">${srcValid ? '' : 'Geçerli bir http(s):// bağlantısı veya site içi sayfa referansı girin.'}</div>

            <!-- Opsiyonel Haber Görsel Önizlemesi Bölümü -->
            <div class="dossier-sub-section">
              <div class="dossier-sub-header">
                <span>Haber Görsel Önizlemesi Ekle (İsteğe Bağlı)</span>
                ${hasPreview ? `<button type="button" class="btn-sm btn-danger" onclick="clearNewsPreviewImage(this.closest('[data-news-id]').getAttribute('data-news-id'))">Önizlemeyi Kaldır</button>` : '<span class="dossier-row-badge">Opsiyonel</span>'}
              </div>
              <div class="subblock-panel news-media-editor-box">
                <div class="form-group">
                  <label class="form-label" for="news-preview-img-${escapeHtml(item.id)}">Kart Önizleme Görseli Seç (PNG, JPEG, WebP, GIF — boş bırakılabilir)</label>
                  <input type="file" id="news-preview-img-${escapeHtml(item.id)}" class="form-input" accept="image/png,image/jpeg,image/webp,image/gif" onchange="uploadNewsPreviewImage(this.closest('[data-news-id]').getAttribute('data-news-id'), this)">
                </div>
                ${hasPreview ? `
                <div class="news-media-preview-row">
                  <img class="news-media-thumb" src="${escapeHtml(item.previewImage.src)}" alt="${escapeHtml(item.previewImage.alt || item.title || 'Önizleme')}">
                  <div style="flex:1; min-width:0;">
                    ${(item.previewImage.width > 0 && item.previewImage.height > 0) ? `<div class="studio-mono" style="font-size:11px; color:var(--studio-muted); margin-bottom:6px;">Boyut: ${item.previewImage.width} × ${item.previewImage.height} px</div>` : ''}
                    <div class="form-group" style="margin-bottom:0;">
                      <label class="form-label" for="news-preview-alt-${escapeHtml(item.id)}">Önizleme Görseli Alternatif Metni (alt)</label>
                      <input type="text" id="news-preview-alt-${escapeHtml(item.id)}" class="form-input" placeholder="Karapürçek Mahallesi..." value="${escapeHtml(item.previewImage.alt || '')}" oninput="updateNewsPreviewAlt(this.closest('[data-news-id]').getAttribute('data-news-id'), this.value)">
                    </div>
                  </div>
                </div>
                ` : '<div style="font-size:11.5px; color:var(--studio-muted);">Önizleme görseli seçilmediğinde haber kartı görselsiz, dengeli tipografik düzende gösterilir.</div>'}
              </div>
            </div>

            <!-- Haber Detay Sayfası Görselleri -->
            <div class="dossier-sub-section">
              <div class="dossier-sub-header">
                <span>Haber Görselleri — Detay Sayfası (${images.length})</span>
                <label class="btn-sm btn-edit" for="news-add-img-${escapeHtml(item.id)}" style="cursor:pointer; margin:0;">+ Görsel Ekle</label>
                <input type="file" id="news-add-img-${escapeHtml(item.id)}" accept="image/png,image/jpeg,image/webp,image/gif" style="display:none;" onchange="addNewsGalleryImage(this.closest('[data-news-id]').getAttribute('data-news-id'), this)">
              </div>
              ${images.length === 0 ? '<div style="font-size:11.5px; color:var(--studio-muted);">Detay sayfasına eklenecek fotoğraf veya belge görseli yok.</div>' : images.map((img, iIdx) => `
              <div class="subblock-panel" data-news-img-id="${escapeHtml(img.id)}">
                <div class="subblock-panel-header">
                  <span>Görsel ${iIdx + 1}${(img.width > 0 && img.height > 0) ? ` (${img.width}×${img.height})` : ''}</span>
                  <button type="button" class="btn-sm btn-danger" onclick="deleteNewsGalleryImage(this.closest('[data-news-id]').getAttribute('data-news-id'), this.closest('[data-news-img-id]').getAttribute('data-news-img-id'))">Sil</button>
                </div>
                <div class="news-media-preview-row">
                  <img class="news-media-thumb" src="${escapeHtml(img.src)}" alt="${escapeHtml(img.alt || 'Görsel')}">
                  <div style="flex:1; min-width:0;">
                    <div class="form-group">
                      <label class="form-label">Alternatif Metin (SEO alt)</label>
                      <input type="text" class="form-input" value="${escapeHtml(img.alt || '')}" oninput="updateNewsGalleryImageField(this.closest('[data-news-id]').getAttribute('data-news-id'), this.closest('[data-news-img-id]').getAttribute('data-news-img-id'), 'alt', this.value)">
                    </div>
                    <div class="form-group" style="margin-bottom:0;">
                      <label class="form-label">Görsel Alt Yazısı (İsteğe Bağlı)</label>
                      <input type="text" class="form-input" placeholder="Fotoğraf açıklaması..." value="${escapeHtml(img.caption || '')}" oninput="updateNewsGalleryImageField(this.closest('[data-news-id]').getAttribute('data-news-id'), this.closest('[data-news-img-id]').getAttribute('data-news-img-id'), 'caption', this.value)">
                    </div>
                  </div>
                </div>
              </div>
              `).join('')}
            </div>

            <!-- Haber Detay Sayfası Videoları -->
            <div class="dossier-sub-section">
              <div class="dossier-sub-header">
                <span>Haber Videoları — Detay Sayfası (${videos.length})</span>
                <label class="btn-sm btn-edit" for="news-add-vid-${escapeHtml(item.id)}" style="cursor:pointer; margin:0;">+ Video Ekle</label>
                <input type="file" id="news-add-vid-${escapeHtml(item.id)}" accept="video/mp4,video/webm" style="display:none;" onchange="addNewsVideo(this.closest('[data-news-id]').getAttribute('data-news-id'), this)">
              </div>
              ${videos.length === 0 ? '<div style="font-size:11.5px; color:var(--studio-muted);">İzleyicisiz HTML5 video (MP4/WebM, en fazla 5 MB) ekleyebilirsiniz.</div>' : videos.map((vid, vIdx) => `
              <div class="subblock-panel" data-news-vid-id="${escapeHtml(vid.id)}">
                <div class="subblock-panel-header">
                  <span>Video ${vIdx + 1}${(vid.width > 0 && vid.height > 0) ? ` (${vid.width}×${vid.height})` : ''}</span>
                  <button type="button" class="btn-sm btn-danger" onclick="deleteNewsVideo(this.closest('[data-news-id]').getAttribute('data-news-id'), this.closest('[data-news-vid-id]').getAttribute('data-news-vid-id'))">Sil</button>
                </div>
                <video class="news-video-editor-preview" controls preload="metadata" src="${escapeHtml(vid.src)}"></video>
                <div class="form-group" style="margin-top:8px;">
                  <label class="form-label">Video Başlığı</label>
                  <input type="text" class="form-input" value="${escapeHtml(vid.title || '')}" oninput="updateNewsVideoField(this.closest('[data-news-id]').getAttribute('data-news-id'), this.closest('[data-news-vid-id]').getAttribute('data-news-vid-id'), 'title', this.value)">
                </div>
                <div class="form-group" style="margin-bottom:0;">
                  <label class="form-label">Video Açıklaması (İsteğe Bağlı)</label>
                  <input type="text" class="form-input" placeholder="Saha videosu açıklaması..." value="${escapeHtml(vid.caption || '')}" oninput="updateNewsVideoField(this.closest('[data-news-id]').getAttribute('data-news-id'), this.closest('[data-news-vid-id]').getAttribute('data-news-vid-id'), 'caption', this.value)">
                </div>
              </div>
              `).join('')}
            </div>

            <details class="seo-details" style="margin-top:10px;">
              <summary>Detay Sayfası SEO Ayarları (${escapeHtml(slugFile)})</summary>
              <div class="form-group">
                <label class="form-label" for="news-seo-title-${escapeHtml(item.id)}">Özel SEO Başlığı (&lt;title&gt;)</label>
                <input type="text" id="news-seo-title-${escapeHtml(item.id)}" class="form-input" placeholder="Boş bırakılırsa başlıktan üretilir" value="${escapeHtml(item.seoTitle || '')}" oninput="updateNewsField(this.closest('[data-news-id]').getAttribute('data-news-id'), 'seoTitle', this.value)">
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label" for="news-seo-desc-${escapeHtml(item.id)}">Özel Meta Açıklaması</label>
                <textarea id="news-seo-desc-${escapeHtml(item.id)}" class="form-textarea" style="min-height:62px;" placeholder="Boş bırakılırsa haber özetinden otomatik üretilir." oninput="updateNewsField(this.closest('[data-news-id]').getAttribute('data-news-id'), 'seoDescription', this.value)">${escapeHtml(item.seoDescription || '')}</textarea>
              </div>
            </details>
          </div>
          ` : ''}
        </div>
        `;
      }).join('')}</div>`}

      <details class="seo-details" style="margin-top:12px;">
        <summary>SEO Meta Ayarları (haberler.html — İsteğe Bağlı)</summary>
        <div class="form-group">
          <label class="form-label" for="newsSeoTitleInput">Sayfa SEO Başlığı (&lt;title&gt;)</label>
          <input type="text" id="newsSeoTitleInput" class="form-input" placeholder="Boş bırakılırsa: Haberler | Karapürçek Mahallesi" value="${escapeHtml(site.newsSeoTitle || '')}" oninput="updateState('site.newsSeoTitle', this.value)">
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="newsSeoDescInput">Meta Açıklaması</label>
          <textarea id="newsSeoDescInput" class="form-textarea" style="min-height:66px;" placeholder="Boş bırakılırsa haber sayısına göre otomatik üretilir." oninput="updateState('site.newsSeoDescription', this.value)">${escapeHtml(site.newsSeoDescription || '')}</textarea>
        </div>
      </details>
    `;
  }

  KS.tabs['tab-news'] = renderNewsTab;
  KS.exportGlobals({
    toggleNewsEdit,
    normalizeAllNewsSlugs,
    ensureValidNewsSummariesForOutput,
    focusPreviewNewsById,
    addNewsItem,
    deleteNewsItemById,
    moveNewsItem,
    sortNewsByDateDesc,
    updateNewsField,
    normalizeNewsSlug,
    regenerateNewsSlugFromTitle,
    uploadNewsPreviewImage,
    updateNewsPreviewAlt,
    clearNewsPreviewImage,
    addNewsGalleryImage,
    updateNewsGalleryImageField,
    deleteNewsGalleryImage,
    addNewsVideo,
    updateNewsVideoField,
    deleteNewsVideo
  });
});
