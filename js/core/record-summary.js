/**
 * @fileoverview "Açık Kayıt Özeti" bölümü için tek doğruluk kaynaklı (SSoT)
 * deterministik hesaplama ve senkronizasyon motoru (`V7.2.0`).
 *
 * Kent Dosyaları Dizini (`dossiers[]`) ile Yerel Yurttaş Aktiviteleri (`activities[]`)
 * üzerindeki tüm ekleme, düzenleme, durum değişikliği, sıralama, silme ve içe aktarım
 * işlemlerinde özet sayılarını ve son güncelleme tarihini yalnızca editör durumu ve
 * statik HTML derleme katmanında hesaplar; dışa aktarılan Zero-JS statik siteye
 * kesinlikle JavaScript eklemez.
 *
 * [V7.1.0 -> V7.2.0] Özet kartı altındaki durum dağılımı sayaç şeridi
 * (`dossierTones`, `dossierBreakdownItems`, `activityBreakdownItems`) ve yarı saydam
 * ayırıcı çizgi kalıntıları kaldırıldı.
 */
window.KarapurcekStudio.registerModule('core/record-summary', function (KS) {
  'use strict';

  const {
    escapeHtml,
    formatTurkishDate,
    parseTurkishDateToIso,
    getActiveItems,
    getValidTimelineEntries
  } = KS.utils;

  /**
   * Mevcut aktif (askıda olmayan) `dossiers[]` ve `activities[]` verilerinden tek doğruluk kaynaklı
   * "Açık Kayıt Özeti" metriklerini deterministik olarak hesaplar.
   * @param {Object} [stateObj] - Editör durum nesnesi
   * @returns {{
   *   dossierCount: number,
   *   timelineCount: number,
   *   activityCount: number,
   *   lastUpdatedIso: string,
   *   lastUpdatedDisplay: string
   * }} Özet nesnesi
   */
  function computeOpenRecordSummary(stateObj) {
    const st = (stateObj && typeof stateObj === 'object') ? stateObj : (KS.state || {});
    const dossiers = typeof getActiveItems === 'function'
      ? getActiveItems(st.dossiers)
      : (Array.isArray(st.dossiers) ? st.dossiers.filter(d => d && typeof d === 'object' && d.suspended !== true) : []);
    const activities = typeof getActiveItems === 'function'
      ? getActiveItems(st.activities)
      : (Array.isArray(st.activities) ? st.activities.filter(a => a && typeof a === 'object' && a.suspended !== true) : []);

    let timelineCount = 0;
    let newestIso = '';

    function considerIso(rawDate) {
      const iso = parseTurkishDateToIso(typeof rawDate === 'string' ? rawDate : '');
      if (iso && (!newestIso || iso > newestIso)) {
        newestIso = iso;
      }
    }

    dossiers.forEach(d => {
      considerIso(d.updatedAt);
      considerIso(d.publishedAt);
      const validTimeline = typeof getValidTimelineEntries === 'function'
        ? getValidTimelineEntries(d.timeline)
        : (Array.isArray(d.timeline) ? d.timeline : []);
      if (validTimeline.length) {
        timelineCount += validTimeline.length;
        validTimeline.forEach(tl => {
          if (tl && typeof tl === 'object') {
            considerIso(tl.date);
          }
        });
      }
    });

    activities.forEach(a => {
      considerIso(a.updatedAt);
    });

    const hasAnyRecords = dossiers.length > 0 || activities.length > 0;
    const lastUpdatedIso = hasAnyRecords ? newestIso : '';
    const lastUpdatedDisplay = lastUpdatedIso ? formatTurkishDate(lastUpdatedIso) : '—';

    return {
      dossierCount: dossiers.length,
      timelineCount,
      activityCount: activities.length,
      lastUpdatedIso,
      lastUpdatedDisplay
    };
  }

  /**
   * Durum nesnesindeki `openRecordSummary` alanını kaynak listelerden güncelleyerek döndürür.
   * @param {Object} [stateObj] - Hedef durum nesnesi (varsayılan `KS.state`)
   * @returns {Object} Güncel özet nesnesi
   */
  function syncOpenRecordSummary(stateObj) {
    const target = (stateObj && typeof stateObj === 'object') ? stateObj : KS.state;
    const summary = computeOpenRecordSummary(target);
    if (target && typeof target === 'object') {
      target.openRecordSummary = summary;
    }
    return summary;
  }

  /**
   * Editör sol paneli için salt-okunur canlı "Açık Kayıt Özeti" kartı HTML'ini üretir.
   * @param {Object} [stateObj] - Durum nesnesi
   * @returns {string} Editör özet kartı iç HTML metni
   */
  function renderEditorOpenRecordSummaryHtml(stateObj) {
    const summary = computeOpenRecordSummary(stateObj || KS.state);

    return `
      <div class="editor-summary-head">
        <span class="editor-summary-title">Açık Kayıt Özeti</span>
        <span class="editor-summary-auto-tag">Otomatik SSoT</span>
      </div>
      <div class="editor-summary-grid">
        <div class="editor-summary-cell">
          <span class="editor-summary-label">Dosya</span>
          <span class="editor-summary-val" data-summary-field="dossierCount">${String(summary.dossierCount).padStart(2, '0')}</span>
        </div>
        <div class="editor-summary-cell">
          <span class="editor-summary-label">Günlük</span>
          <span class="editor-summary-val" data-summary-field="timelineCount">${String(summary.timelineCount).padStart(2, '0')}</span>
        </div>
        <div class="editor-summary-cell">
          <span class="editor-summary-label">Etkinlik</span>
          <span class="editor-summary-val" data-summary-field="activityCount">${String(summary.activityCount).padStart(2, '0')}</span>
        </div>
        <div class="editor-summary-cell">
          <span class="editor-summary-label">Güncelleme</span>
          <span class="editor-summary-val is-date" data-summary-field="lastUpdatedDisplay">${escapeHtml(summary.lastUpdatedDisplay)}</span>
        </div>
      </div>
    `;
  }

  /**
   * Sol panelde `#editorOpenRecordSummary` görünürse tüm sekmeyi yeniden çizmeden
   * (form odağını koruyarak) yalnızca özet kartını günceller; değerler değişmediyse
   * gereksiz `innerHTML` yenilemesini atlar.
   */
  let lastSummaryDomSignature = '';
  let lastSummaryDomEl = null;

  function refreshEditorOpenRecordSummaryDom() {
    const el = document.getElementById('editorOpenRecordSummary');
    if (!el) {
      lastSummaryDomEl = null;
      lastSummaryDomSignature = '';
      return;
    }
    const summary = computeOpenRecordSummary(KS.state);
    const sig = `${summary.dossierCount}|${summary.timelineCount}|${summary.activityCount}|${summary.lastUpdatedDisplay}`;
    if (el === lastSummaryDomEl && sig === lastSummaryDomSignature && el.children.length > 0) {
      return;
    }
    el.innerHTML = renderEditorOpenRecordSummaryHtml(KS.state);
    lastSummaryDomEl = el;
    lastSummaryDomSignature = sig;
  }

  KS.utils.computeOpenRecordSummary = computeOpenRecordSummary;
  KS.utils.syncOpenRecordSummary = syncOpenRecordSummary;
  KS.utils.renderEditorOpenRecordSummaryHtml = renderEditorOpenRecordSummaryHtml;
  KS.utils.refreshEditorOpenRecordSummaryDom = refreshEditorOpenRecordSummaryDom;

  KS.exportGlobals({
    computeOpenRecordSummary,
    syncOpenRecordSummary,
    refreshEditorOpenRecordSummaryDom
  });
});
