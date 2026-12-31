/**
 * @fileoverview "Dosyalar" (`dossiers`), "Etkinlikler" (`activities`) ve "Haberler" (`news`)
 * sekmeleri için paylaşılan modüler askıya alma (devre dışı bırakma / etkinleştirme),
 * saf Web API tabanlı sürükle-bırak + klavye sıralama ve sıra/sayı hesaplama motoru.
 *
 * Yalnızca editör katmanında çalışır; üretilen Zero-JS statik site çıktısına kesinlikle sızmaz.
 */
window.KarapurcekStudio.registerModule('tabs/collection-controls', function (KS) {
  'use strict';

  const { escapeHtml, showToast } = KS.utils;

  const COLLECTION_META = {
    dossiers: {
      stateKey: 'dossiers',
      listPage: 'kamusal-dosyalar',
      previewPrefix: 'dossier:',
      itemLabel: 'Dosya'
    },
    activities: {
      stateKey: 'activities',
      listPage: 'yurttas-etkinlikleri',
      previewPrefix: 'activity:',
      itemLabel: 'Aktivite'
    },
    news: {
      stateKey: 'news',
      listPage: 'haberler',
      previewPrefix: 'news:',
      itemLabel: 'Haber'
    }
  };

  let activeDrag = null;
  let activeTouchDrag = null;

  function getMeta(collectionKey) {
    return Object.prototype.hasOwnProperty.call(COLLECTION_META, collectionKey)
      ? COLLECTION_META[collectionKey]
      : null;
  }

  function getCollectionList(collectionKey) {
    const meta = getMeta(collectionKey);
    if (!meta || !KS.state || !Array.isArray(KS.state[meta.stateKey])) return null;
    return KS.state[meta.stateKey];
  }

  /**
   * Koleksiyondaki toplam, aktif (yayında) ve askıda (devre dışı) kayıt sayılarını
   * ile her aktif öğenin güncel yayın sıra numarasını hesaplar.
   * @param {Array<Object>} list - Koleksiyon dizisi
   * @returns {{total: number, activeCount: number, suspendedCount: number, activeRankMap: Map<Object, number>}}
   */
  function getCollectionStats(list) {
    const arr = Array.isArray(list) ? list : [];
    const activeRankMap = new Map();
    let activeCount = 0;
    let suspendedCount = 0;

    arr.forEach(item => {
      if (!item || typeof item !== 'object') return;
      if (item.suspended === true) {
        suspendedCount += 1;
      } else {
        activeCount += 1;
        activeRankMap.set(item, activeCount);
      }
    });

    return {
      total: arr.length,
      activeCount,
      suspendedCount,
      activeRankMap
    };
  }

  /**
   * Bölüm başlığı yanındaki toplam/aktif/askıda özet metnini üretir.
   * @param {Object} stats - `getCollectionStats` çıktısı
   * @returns {string} Özet sayı metni
   */
  function buildCollectionCountSummaryText(stats) {
    if (!stats) return '0';
    if (stats.suspendedCount > 0) {
      return `${stats.total} • ${stats.activeCount} Aktif, ${stats.suspendedCount} Askıda`;
    }
    return `${stats.total}`;
  }

  /**
   * Kart özet şeridi için sıra ve askıda/yayında durum rozetini üretir.
   * @param {Object} stats - `getCollectionStats` çıktısı
   * @param {Object} item - Koleksiyon öğesi
   * @param {number} idx - Listedeki sıfır tabanlı indeks
   * @returns {string} Durum/sıra rozeti HTML metni
   */
  function buildRowOrderStatusBadgesHtml(stats, item, idx) {
    if (!item || typeof item !== 'object') return '';
    if (item.suspended === true) {
      return '<span class="dossier-row-badge is-suspended-badge">Askıda (Yayında Değil)</span>';
    }
    const activeTotal = (stats && stats.activeCount) ? stats.activeCount : 1;
    const activeRank = (stats && stats.activeRankMap && stats.activeRankMap.get(item)) || (idx + 1);
    return `<span class="dossier-row-badge is-order-badge">Yayında • Sıra ${activeRank}/${activeTotal}</span>`;
  }

  /**
   * Sürükle-bırak ve klavye ok tuşları için tutma tutamacı düğmesini üretir.
   * Form inputlarından ayrı tutularak metin seçimiyle çakışması engellenir.
   * @param {Object} item - Koleksiyon öğesi
   * @param {string} [itemLabel='Kayıt'] - Öğe türü etiketi
   * @returns {string} Tutamaç düğmesi HTML metni
   */
  function renderDragHandleHtml(item, itemLabel = 'Kayıt') {
    const id = item && item.id ? String(item.id) : '';
    const title = (item && item.title) ? String(item.title).trim() : itemLabel;
    const aria = `${title} öğesini sürükleyerek sıralayın (Klavye: Yukarı veya Aşağı ok tuşu)`;
    return `<button type="button" class="drag-handle-btn" draggable="true" data-reorder-handle="${escapeHtml(id)}" aria-label="${escapeHtml(aria)}" title="Sürükle-bırak ile sıralayın (Klavye: ↑ / ↓)"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><circle cx="5" cy="3.5" r="1.3"/><circle cx="11" cy="3.5" r="1.3"/><circle cx="5" cy="8" r="1.3"/><circle cx="11" cy="8" r="1.3"/><circle cx="5" cy="12.5" r="1.3"/><circle cx="11" cy="12.5" r="1.3"/></svg></button>`;
  }

  /**
   * Her kartın sağ tarafındaki yukarı/aşağı taşıma, askıya alma/etkinleştirme,
   * düzenle ve sil düğmelerini ortak yapıda üretir.
   * @param {Object} opts - Düğme yapılandırma seçenekleri
   * @returns {string} Eylem düğmeleri HTML metni
   */
  function renderRowActionButtonsHtml(opts) {
    const o = opts || {};
    const idx = Number(o.idx) || 0;
    const total = Number(o.total) || 0;
    const isExpanded = Boolean(o.isExpanded);
    const isSuspended = Boolean(o.item && o.item.suspended === true);
    const editFn = o.editFn || 'toggleDossierEdit';
    const deleteFn = o.deleteFn || 'deleteDossierById';
    const upTitle = isSuspended ? 'Yukarı taşı' : 'Yukarı taşı';
    const downTitle = 'Aşağı taşı';
    const suspendLabel = isSuspended ? 'Etkinleştir' : 'Askıya Al';
    const suspendTitle = isSuspended
      ? 'Kaydı silmeden yeniden yayına al (etkinleştir)'
      : 'Kaydı silmeden geçici olarak yayından gizle (askıya al)';

    return `
      <button type="button" class="btn-sm btn-secondary btn-move" ${idx === 0 ? 'disabled' : ''} onclick="moveCollectionItem(this.closest('[data-reorder-collection]').getAttribute('data-reorder-collection'), this.closest('[data-reorder-id]').getAttribute('data-reorder-id'), -1)" title="${upTitle}" aria-label="Öğeyi yukarı taşı">↑</button>
      <button type="button" class="btn-sm btn-secondary btn-move" ${idx >= total - 1 ? 'disabled' : ''} onclick="moveCollectionItem(this.closest('[data-reorder-collection]').getAttribute('data-reorder-collection'), this.closest('[data-reorder-id]').getAttribute('data-reorder-id'), 1)" title="${downTitle}" aria-label="Öğeyi aşağı taşı">↓</button>
      <button type="button" class="btn-sm ${isSuspended ? 'btn-activate' : 'btn-suspend'}" aria-pressed="${isSuspended ? 'true' : 'false'}" onclick="toggleCollectionItemSuspended(this.closest('[data-reorder-collection]').getAttribute('data-reorder-collection'), this.closest('[data-reorder-id]').getAttribute('data-reorder-id'))" title="${suspendTitle}">${suspendLabel}</button>
      <button type="button" class="btn-sm btn-edit ${isExpanded ? 'active' : ''}" onclick="${editFn}(this.closest('[data-reorder-id]').getAttribute('data-reorder-id'))">${isExpanded ? 'Kapat' : 'Düzenle'}</button>
      <button type="button" class="btn-sm btn-danger" onclick="${deleteFn}(this.closest('[data-reorder-id]').getAttribute('data-reorder-id'))">Sil</button>
    `;
  }

  /**
   * Genişletilmiş düzenleme paneli içinde kayıt askıdaysa bilgilendirici şerit üretir.
   * @param {Object} item - Koleksiyon öğesi
   * @returns {string} Bilgi bandı HTML metni veya boş dize
   */
  function renderSuspendedEditBannerHtml(item) {
    if (!item || item.suspended !== true) return '';
    return `
      <div class="dossier-suspended-banner" role="status">
        <span>Bu kayıt şu anda <strong>askıda (devre dışı)</strong>. Tüm içeriği, alanları ve sırası editörde korunur; önizleme ve dışa aktarılan statik sitede yayında değildir.</span>
        <button type="button" class="btn-sm btn-activate" onclick="toggleCollectionItemSuspended(this.closest('[data-reorder-collection]').getAttribute('data-reorder-collection'), this.closest('[data-reorder-id]').getAttribute('data-reorder-id'))">Şimdi Etkinleştir</button>
      </div>
    `;
  }

  /**
   * Belirtilen koleksiyon öğesini silmeden askıya alır veya yeniden etkinleştirir.
   * @param {'dossiers'|'activities'|'news'} collectionKey - Koleksiyon anahtarı
   * @param {string} itemId - Öğe kimliği
   */
  function toggleCollectionItemSuspended(collectionKey, itemId) {
    const meta = getMeta(collectionKey);
    const list = getCollectionList(collectionKey);
    if (!meta || !list) return;

    const item = list.find(entry => entry && entry.id === itemId);
    if (!item) return;

    const nextSuspended = !(item.suspended === true);
    item.suspended = nextSuspended;

    if (nextSuspended) {
      const slug = String(item.slug || '').trim();
      const targetPreviewId = meta.previewPrefix + slug;
      if (KS.ui && KS.ui.currentPreviewPage === targetPreviewId) {
        KS.ui.currentPreviewPage = meta.listPage;
        KS.ui.currentPreviewAnchor = '';
      }
    }

    if (typeof KS.api.persistState === 'function') KS.api.persistState(true);
    if (typeof KS.api.renderTabContent === 'function') KS.api.renderTabContent();
    if (typeof KS.api.updateLivePreview === 'function') KS.api.updateLivePreview();

    showToast(
      nextSuspended
        ? `${meta.itemLabel} askıya alındı (yayından gizlendi; verileri korundu).`
        : `${meta.itemLabel} yeniden etkinleştirildi (yayına açıldı).`
    );
  }

  /**
   * Koleksiyon içindeki bir öğeyi `fromIndex` konumundan `toIndex` konumuna taşır;
   * kalıcı kimlikleri (`id`, `recordCode`, `slug`) ve diğer alanları bozmaz.
   * @param {'dossiers'|'activities'|'news'} collectionKey - Koleksiyon anahtarı
   * @param {number} fromIndex - Kaynak indeks
   * @param {number} toIndex - Hedef indeks
   * @param {Object} [options] - `{ restoreFocusId?: string }`
   */
  function reorderCollectionItem(collectionKey, fromIndex, toIndex, options) {
    const meta = getMeta(collectionKey);
    const list = getCollectionList(collectionKey);
    if (!meta || !list || list.length < 2) return false;

    const from = Number(fromIndex);
    const to = Number(toIndex);
    if (!Number.isInteger(from) || !Number.isInteger(to)) return false;
    if (from < 0 || from >= list.length || to < 0 || to >= list.length || from === to) return false;

    const [moved] = list.splice(from, 1);
    list.splice(to, 0, moved);

    if (typeof KS.api.persistState === 'function') KS.api.persistState(true);
    if (typeof KS.api.renderTabContent === 'function') KS.api.renderTabContent();
    if (typeof KS.api.updateLivePreview === 'function') KS.api.updateLivePreview();

    const opts = (options && typeof options === 'object') ? options : {};
    if (opts.restoreFocusId) {
      const container = document.getElementById('editorTabBody');
      if (container) {
        const handles = container.querySelectorAll('[data-reorder-handle]');
        for (let i = 0; i < handles.length; i++) {
          if (handles[i].getAttribute('data-reorder-handle') === opts.restoreFocusId) {
            try { handles[i].focus(); } catch (e) {}
            break;
          }
        }
      }
    }

    showToast(`${meta.itemLabel} sırası güncellendi (#${from + 1} → #${to + 1}).`);
    return true;
  }

  /**
   * Öğeyi mevcut konumundan bir adım yukarı (`delta < 0`) veya aşağı (`delta > 0`) taşır.
   * @param {'dossiers'|'activities'|'news'} collectionKey - Koleksiyon anahtarı
   * @param {string} itemId - Öğe kimliği
   * @param {number} delta - Hareket yönü (`-1` veya `1`)
   * @param {Object} [options] - Ek seçenekler
   */
  function moveCollectionItem(collectionKey, itemId, delta, options) {
    const list = getCollectionList(collectionKey);
    if (!list || list.length < 2) return false;
    const idx = list.findIndex(entry => entry && entry.id === itemId);
    if (idx === -1) return false;
    const nextIdx = idx + (delta < 0 ? -1 : 1);
    return reorderCollectionItem(collectionKey, idx, nextIdx, options);
  }

  function clearDragVisualMarkers(rootEl) {
    const scope = rootEl || document.getElementById('editorTabBody') || document;
    scope.querySelectorAll('.is-dragging, .is-drop-before, .is-drop-after').forEach(el => {
      el.classList.remove('is-dragging', 'is-drop-before', 'is-drop-after');
    });
  }

  function computeDropPlacement(targetCard, clientY, fromIdx) {
    const targetIdx = Number(targetCard.getAttribute('data-reorder-index'));
    if (Number.isInteger(fromIdx) && Number.isInteger(targetIdx) && fromIdx !== targetIdx) {
      // Hedefteki komşu/üst-alt kart kenarlarına bırakmalarda ölü bölge oluşmaması için taşıma yönüne göre slot hedeflenir.
      return fromIdx > targetIdx ? 'before' : 'after';
    }
    const rect = targetCard.getBoundingClientRect();
    if (!rect || rect.height <= 0 || !Number.isFinite(clientY) || clientY <= 0) {
      return 'after';
    }
    return clientY <= (rect.top + rect.height / 2) ? 'before' : 'after';
  }

  function resolveCardById(listEl, itemId) {
    if (!listEl || !itemId) return null;
    const cards = listEl.querySelectorAll('[data-reorder-id]');
    for (let i = 0; i < cards.length; i++) {
      if (cards[i].getAttribute('data-reorder-id') === itemId) {
        return cards[i];
      }
    }
    return null;
  }

  /**
   * `#editorTabBody` üzerinde tek seferlik olay delegasyonuyla saf HTML5 Drag & Drop,
   * dokunmatik pointer sürükleme ve klavye ok tuşu sıralamasını bağlar.
   */
  function bindCollectionReorderDelegation() {
    const container = document.getElementById('editorTabBody');
    if (!container || container.dataset.reorderBound === '1') return;
    container.dataset.reorderBound = '1';

    container.addEventListener('dragstart', function (ev) {
      const target = ev.target;
      if (!target || typeof target.closest !== 'function') return;
      if (target.closest('input, textarea, select, .dossier-edit-panel, .dossier-row-actions, button:not([data-reorder-handle])')) {
        return;
      }
      const trigger = target.closest('[data-reorder-handle], .dossier-row-info');
      if (!trigger) return;

      const card = trigger.closest('[data-reorder-id]');
      const listEl = card ? card.closest('[data-reorder-collection]') : null;
      if (!card || !listEl) return;

      const collectionKey = listEl.getAttribute('data-reorder-collection');
      const itemId = card.getAttribute('data-reorder-id');
      const fromIdx = Number(card.getAttribute('data-reorder-index'));
      if (!getMeta(collectionKey) || !itemId || !Number.isInteger(fromIdx)) return;

      clearDragVisualMarkers(container);
      activeDrag = {
        collectionKey,
        itemId,
        fromIdx,
        lastTargetId: null,
        lastPlacement: null
      };

      if (ev.dataTransfer) {
        try {
          ev.dataTransfer.effectAllowed = 'move';
          ev.dataTransfer.setData('text/plain', itemId);
          if (typeof ev.dataTransfer.setDragImage === 'function') {
            ev.dataTransfer.setDragImage(card, 24, 24);
          }
        } catch (e) {}
      }

      setTimeout(function () {
        if (activeDrag && activeDrag.itemId === itemId) {
          card.classList.add('is-dragging');
        }
      }, 0);
    });

    container.addEventListener('dragover', function (ev) {
      if (!activeDrag) return;
      const target = ev.target;
      const listEl = target && typeof target.closest === 'function'
        ? target.closest('[data-reorder-collection]')
        : null;
      if (!listEl || listEl.getAttribute('data-reorder-collection') !== activeDrag.collectionKey) {
        return;
      }

      ev.preventDefault();
      if (ev.dataTransfer) {
        try { ev.dataTransfer.dropEffect = 'move'; } catch (e) {}
      }

      const targetCard = target.closest('[data-reorder-id]');
      listEl.querySelectorAll('.is-drop-before, .is-drop-after').forEach(el => {
        if (el !== targetCard) {
          el.classList.remove('is-drop-before', 'is-drop-after');
        }
      });

      if (!targetCard) return;
      const targetId = targetCard.getAttribute('data-reorder-id');
      if (!targetId || targetId === activeDrag.itemId) {
        targetCard.classList.remove('is-drop-before', 'is-drop-after');
        activeDrag.lastTargetId = null;
        activeDrag.lastPlacement = null;
        return;
      }

      const placement = computeDropPlacement(targetCard, ev.clientY, activeDrag.fromIdx);
      targetCard.classList.toggle('is-drop-before', placement === 'before');
      targetCard.classList.toggle('is-drop-after', placement === 'after');
      activeDrag.lastTargetId = targetId;
      activeDrag.lastPlacement = placement;
    });

    container.addEventListener('dragleave', function (ev) {
      if (!activeDrag) return;
      const target = ev.target;
      const targetCard = target && typeof target.closest === 'function'
        ? target.closest('[data-reorder-id]')
        : null;
      if (!targetCard) return;
      const rel = ev.relatedTarget;
      if (!rel || !targetCard.contains(rel)) {
        targetCard.classList.remove('is-drop-before', 'is-drop-after');
      }
    });

    container.addEventListener('drop', function (ev) {
      if (!activeDrag) return;
      const dragSnapshot = activeDrag;
      const target = ev.target;
      const listEl = target && typeof target.closest === 'function'
        ? target.closest('[data-reorder-collection]')
        : null;
      if (!listEl || listEl.getAttribute('data-reorder-collection') !== dragSnapshot.collectionKey) {
        activeDrag = null;
        clearDragVisualMarkers(container);
        return;
      }

      ev.preventDefault();
      ev.stopPropagation();

      let targetCard = target.closest('[data-reorder-id]');
      if ((!targetCard || targetCard.getAttribute('data-reorder-id') === dragSnapshot.itemId) && dragSnapshot.lastTargetId) {
        targetCard = resolveCardById(listEl, dragSnapshot.lastTargetId);
      }

      activeDrag = null;
      clearDragVisualMarkers(container);

      if (!targetCard) return;
      const targetId = targetCard.getAttribute('data-reorder-id');
      const targetIdx = Number(targetCard.getAttribute('data-reorder-index'));
      if (!targetId || targetId === dragSnapshot.itemId || !Number.isInteger(targetIdx)) return;

      const placement = (ev.clientY > 0)
        ? computeDropPlacement(targetCard, ev.clientY, dragSnapshot.fromIdx)
        : (dragSnapshot.lastPlacement || (dragSnapshot.fromIdx > targetIdx ? 'before' : 'after'));
      const rawInsertIdx = placement === 'before' ? targetIdx : (targetIdx + 1);
      const toIdx = dragSnapshot.fromIdx < rawInsertIdx ? rawInsertIdx - 1 : rawInsertIdx;
      reorderCollectionItem(dragSnapshot.collectionKey, dragSnapshot.fromIdx, toIdx);
    });

    container.addEventListener('dragend', function () {
      activeDrag = null;
      clearDragVisualMarkers(container);
    });

    // Dokunmatik (touch) cihazlarda HTML5 DnD yerine Pointer Events desteği
    container.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType !== 'touch') return;
      const handle = ev.target && typeof ev.target.closest === 'function'
        ? ev.target.closest('[data-reorder-handle]')
        : null;
      if (!handle) return;
      const card = handle.closest('[data-reorder-id]');
      const listEl = card ? card.closest('[data-reorder-collection]') : null;
      if (!card || !listEl) return;

      const collectionKey = listEl.getAttribute('data-reorder-collection');
      const itemId = card.getAttribute('data-reorder-id');
      const fromIdx = Number(card.getAttribute('data-reorder-index'));
      if (!getMeta(collectionKey) || !itemId || !Number.isInteger(fromIdx)) return;

      activeTouchDrag = {
        pointerId: ev.pointerId,
        collectionKey,
        itemId,
        fromIdx,
        lastTargetId: null,
        lastPlacement: null
      };
      card.classList.add('is-dragging');
      try { handle.setPointerCapture(ev.pointerId); } catch (e) {}
    });

    container.addEventListener('pointermove', function (ev) {
      if (!activeTouchDrag || ev.pointerId !== activeTouchDrag.pointerId) return;
      const listEl = container.querySelector('[data-reorder-collection="' + activeTouchDrag.collectionKey + '"]');
      if (!listEl) return;
      const hovered = document.elementFromPoint(ev.clientX, ev.clientY);
      const targetCard = hovered && typeof hovered.closest === 'function'
        ? hovered.closest('[data-reorder-id]')
        : null;
      listEl.querySelectorAll('.is-drop-before, .is-drop-after').forEach(el => {
        if (el !== targetCard) el.classList.remove('is-drop-before', 'is-drop-after');
      });
      if (!targetCard || !listEl.contains(targetCard)) return;
      const targetId = targetCard.getAttribute('data-reorder-id');
      if (!targetId || targetId === activeTouchDrag.itemId) return;

      const placement = computeDropPlacement(targetCard, ev.clientY, activeTouchDrag.fromIdx);
      targetCard.classList.toggle('is-drop-before', placement === 'before');
      targetCard.classList.toggle('is-drop-after', placement === 'after');
      activeTouchDrag.lastTargetId = targetId;
      activeTouchDrag.lastPlacement = placement;
    });

    function finishTouchDrag(ev, isCancel) {
      if (!activeTouchDrag || ev.pointerId !== activeTouchDrag.pointerId) return;
      const snap = activeTouchDrag;
      activeTouchDrag = null;
      const listEl = container.querySelector('[data-reorder-collection="' + snap.collectionKey + '"]');
      clearDragVisualMarkers(container);
      if (isCancel || !listEl || !snap.lastTargetId) return;
      const targetCard = resolveCardById(listEl, snap.lastTargetId);
      if (!targetCard) return;
      const targetIdx = Number(targetCard.getAttribute('data-reorder-index'));
      if (!Number.isInteger(targetIdx)) return;
      const rawInsertIdx = snap.lastPlacement === 'before' ? targetIdx : (targetIdx + 1);
      const toIdx = snap.fromIdx < rawInsertIdx ? rawInsertIdx - 1 : rawInsertIdx;
      reorderCollectionItem(snap.collectionKey, snap.fromIdx, toIdx);
    }

    container.addEventListener('pointerup', function (ev) { finishTouchDrag(ev, false); });
    container.addEventListener('pointercancel', function (ev) { finishTouchDrag(ev, true); });

    // Klavye erişilebilirliği: tutamaç üzerinde Yukarı/Aşağı ok tuşlarıyla yeniden sıralama
    container.addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
      const handle = ev.target && typeof ev.target.closest === 'function'
        ? ev.target.closest('[data-reorder-handle]')
        : null;
      if (!handle) return;
      const card = handle.closest('[data-reorder-id]');
      const listEl = card ? card.closest('[data-reorder-collection]') : null;
      if (!card || !listEl) return;
      const collectionKey = listEl.getAttribute('data-reorder-collection');
      const itemId = card.getAttribute('data-reorder-id');
      if (!getMeta(collectionKey) || !itemId) return;

      ev.preventDefault();
      moveCollectionItem(collectionKey, itemId, ev.key === 'ArrowUp' ? -1 : 1, {
        restoreFocusId: itemId
      });
    });
  }

  KS.tabs = KS.tabs || {};
  KS.tabs.collectionControls = {
    getCollectionStats,
    buildCollectionCountSummaryText,
    buildRowOrderStatusBadgesHtml,
    renderDragHandleHtml,
    renderRowActionButtonsHtml,
    renderSuspendedEditBannerHtml,
    toggleCollectionItemSuspended,
    reorderCollectionItem,
    moveCollectionItem,
    bindCollectionReorderDelegation
  };

  KS.exportGlobals({
    toggleCollectionItemSuspended,
    reorderCollectionItem,
    moveCollectionItem
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindCollectionReorderDelegation);
  } else {
    bindCollectionReorderDelegation();
  }
});
