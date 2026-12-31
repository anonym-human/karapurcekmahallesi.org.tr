/**
 * @fileoverview Stüdyo yaşam döngüsünü, çok sayfalı önizleme köprüsünü
 * (`navigatePreviewPage`, `syncPreviewPageBarUI`, `kpm-preview-navigate` `postMessage`),
 * görünüm boyutu (Masaüstü/Tablet/Mobil) yönetimini, klavye kısayollarını (`Ctrl+S` / `Cmd+S`),
 * sayfa kapatma korumasını ve açılış başlatmasını yönetir.
 */
window.KarapurcekStudio.registerModule('app', function (KS) {
  'use strict';

  const {
    showToast,
    bindConfirmModal,
    resolveRouteTokenToPreviewTarget
  } = KS.utils;

  /**
   * Sağdaki canlı önizleme çerçevesinin genişliğini seçilen cihaza göre ayarlar.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: Geçersiz veya bozuk kayıtlı `viewport` değeri geldiğinde hiçbir ekran boyutu düğmesi aktif olmuyor ve önizleme genişliği ayarlanamıyordu.
   * (b) Uygulanan Çözüm: Geçerli modlar `'desktop' | 'tablet' | 'mobile'` kümesiyle sınırlandırılıp geçersiz değerler `'desktop'` moduna düşürüldü.
   * @param {'desktop'|'tablet'|'mobile'} mode - Ekran boyutu modu
   */
  function applyViewportUI(mode) {
    const safeMode = (mode === 'tablet' || mode === 'mobile') ? mode : 'desktop';
    KS.ui.currentViewport = safeMode;
    document.querySelectorAll('.vp-btn').forEach(b => b.classList.remove('active'));
    const btn = document.getElementById('vp-' + safeMode);
    if (btn) btn.classList.add('active');
    const wrapper = document.getElementById('previewWrapper');
    if (wrapper) {
      if (safeMode === 'desktop') wrapper.style.width = '100%';
      else if (safeMode === 'tablet') wrapper.style.width = '820px';
      else if (safeMode === 'mobile') wrapper.style.width = '395px';
    }
  }

  /**
   * Önizleme ekran boyutunu değiştirir ve seçimi editör meta verisine kaydeder.
   * @param {'desktop'|'tablet'|'mobile'} mode - Ekran boyutu modu
   */
  function setViewport(mode) {
    applyViewportUI(mode);
    KS.api.persistState(false);
  }

  /**
   * Önizleme çerçevesi üzerindeki çoklu sayfa çubuğunu (`.preview-page-bar`),
   * aktif sayfa düğmelerini (`aria-current="page"`) ve canlı dosya adı + `<title>`
   * göstergesini güncel editör durumuna göre eşitler.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Editör önizleme alanında hangi bağımsız HTML dosyasının ve `<title>` başlığının açık olduğunu gösteren bir sayfa/rota göstergesi yoktu.
   * (b) Uygulanan Çözüm: 3 bağımsız sayfa düğmesi (`index.html`, `kamusal-dosyalar.html`, `hakkimda.html`) ile canlı rota ve `<title>` okumasını eşitleyen `syncPreviewPageBarUI` eklendi.
   *
   * [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Önizleme üst çubuğu tek `index.html#...` hash göstergesi basıyordu.
   * (b) Uygulanan Çözüm: Rota tablosu ve `resolvePageSeoMeta` ile gerçek aktif `.html` dosya adı (`index.html`, `kamusal-dosyalar.html`, `hakkimda.html`, `<slug>.html`) ve SEO `<title>` değeri senkronize edildi.
   */
  function syncPreviewPageBarUI() {
    const gen = KS.generator;
    const routeTable = gen.buildSiteRouteTable(KS.state);
    const activeEntry = routeTable.byId.get(KS.ui.currentPreviewPage) ||
      routeTable.corePages['dosya-masasi'];
    const site = (KS.state && KS.state.site) || {};
    const labelMap = {
      'dosya-masasi': site.navOverviewLabel || 'Dosya Masası',
      'kamusal-dosyalar': site.navDossiersLabel || 'Kamusal Dosyalar',
      'yurttas-etkinlikleri': site.navActivitiesLabel || 'Etkinlikler',
      'haberler': site.navNewsLabel || 'Haberler',
      'hakkinda': site.navAboutLabel || 'Hakkında',
      'iletisim': site.navContactLabel || 'İletişim'
    };

    document.querySelectorAll('.preview-page-btn').forEach(btn => {
      const pid = btn.getAttribute('data-preview-page') || '';
      const isCurrent = pid === activeEntry.id;
      btn.classList.toggle('active', isCurrent);
      if (isCurrent) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
      const labelEl = btn.querySelector('.preview-page-btn-label');
      if (labelEl && Object.prototype.hasOwnProperty.call(labelMap, pid)) {
        labelEl.textContent = labelMap[pid];
      }
    });

    const routeEl = document.getElementById('previewRouteReadout');
    const titleEl = document.getElementById('previewTitleReadout');
    const seoMeta = gen.resolvePageSeoMeta(KS.state, activeEntry, routeTable);

    if (routeEl) {
      routeEl.textContent = activeEntry.filename;
    }
    if (titleEl) {
      titleEl.textContent = seoMeta.title || '';
      titleEl.title = seoMeta.title || '';
    }
  }

  /**
   * Canlı önizlemeyi hedef bağımsız `.html` sayfasına (`dosya-masasi`,
   * `kamusal-dosyalar`, `hakkimda`, `dossier:<slug>` veya `<slug>.html`) geçirir
   * ve önizleme çerçevesini ilgili HTML5 belgesiyle yeniden derler.
   *
   * [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Eski `navigatePreviewPage` tek `index.html` çerçevesine `kpm-set-view` `postMessage` göndererek sahte görünüm değiştiriyordu.
   * (b) Uygulanan Çözüm: Hedef sayfa rota tablosundan (`byId` / `byFilename` / `resolveRouteTokenToPreviewTarget`) doğrulanır ve `updateLivePreview()` ile gerçek bağımsız HTML5 belgesi yüklenir.
   * @param {string} pageTarget - Hedef sayfa kimliği veya `.html` dosya adı
   */
  function navigatePreviewPage(pageTarget, anchorTarget) {
    const gen = KS.generator;
    const routeTable = gen.buildSiteRouteTable(KS.state);
    const raw = String(pageTarget || '').trim();
    const byFilenameMatch = routeTable.byFilename.get(raw.toLowerCase());
    let resolved = routeTable.byId.get(raw);
    if (!resolved && byFilenameMatch) {
      resolved = byFilenameMatch;
    }
    if (!resolved) {
      const parsed = resolveRouteTokenToPreviewTarget(raw);
      if (parsed) {
        resolved = routeTable.byId.get(parsed.page);
      }
    }
    if (!resolved) {
      resolved = routeTable.corePages['dosya-masasi'];
    }

    KS.ui.currentPreviewPage = resolved.id;
    KS.ui.currentPreviewAnchor = typeof anchorTarget === 'string' ? anchorTarget.trim() : '';
    if (typeof KS.api.resetPreviewScroll === 'function') {
      KS.api.resetPreviewScroll();
    }
    KS.api.persistState(false);
    KS.api.updateLivePreview();
  }

  /**
   * Stüdyo genelindeki klavye kısayolu (`Ctrl+S`/`Cmd+S`), `beforeunload` veri kaybı uyarısı,
   * çoklu sayfa önizleme `postMessage` köprüsü, `hashchange` eşitlemesi ve onay modalını bağlar.
   */
  function bindStudioEvents() {
    bindConfirmModal();

    if (window.__karapurcekStudioEventsBound) return;
    window.__karapurcekStudioEventsBound = true;

    /* [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
     * (a) Hata ve Gerçek Hayat Etkisi: Açık modal pencereler (`#confirmModal`, `#savesHistoryModal`, `#deployModal`) klavyeden `Escape` tuşuyla kapatılamıyor ve klavye erişilebilirliği eksik kalıyordu.
     * (b) Uygulanan Çözüm: Katman sırasına göre en üstteki açık modalı kapatan `Escape` tuşu dinleyicisi eklendi. */
    window.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        KS.api.saveEditorSnapshot();
        return;
      }
      if (e.key === 'Escape') {
        const confirmEl = document.getElementById('confirmModal');
        if (confirmEl && confirmEl.style.display === 'flex') {
          KS.utils.closeConfirmModal();
          return;
        }
        const historyEl = document.getElementById('savesHistoryModal');
        if (historyEl && historyEl.style.display === 'flex' && typeof KS.api.closeSavesHistoryModal === 'function') {
          KS.api.closeSavesHistoryModal();
          return;
        }
        const deployEl = document.getElementById('deployModal');
        if (deployEl && deployEl.style.display === 'flex' && typeof KS.api.closeDeployModal === 'function') {
          KS.api.closeDeployModal();
        }
      }
    });

    window.addEventListener('beforeunload', function (e) {
      if (typeof KS.api.flushPendingPersist === 'function') {
        KS.api.flushPendingPersist();
      }
      if (typeof KS.api.scrubSensitiveFormMemory === 'function') {
        KS.api.scrubSensitiveFormMemory(false);
      }
      if (KS.persistence.hasUnsavedFileChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    });

    window.addEventListener('pagehide', function () {
      if (typeof KS.api.flushPendingPersist === 'function') {
        KS.api.flushPendingPersist();
      }
      if (typeof KS.api.scrubSensitiveFormMemory === 'function') {
        KS.api.scrubSensitiveFormMemory(false);
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && typeof KS.api.flushPendingPersist === 'function') {
        KS.api.flushPendingPersist();
      }
    });

    document.addEventListener('focusout', function () {
      if (typeof KS.api.flushPendingPersist === 'function') {
        KS.api.flushPendingPersist();
      }
    }, true);

    /* [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
     * (a) Hata ve Gerçek Hayat Etkisi: Önizleme içi tıklama `kpm-preview-view-change` protokolünü bekliyordu.
     * (b) Uygulanan Çözüm: Yalnızca `ev.source === frame.contentWindow`, `ev.origin === 'null'` ve rota tablosundaki geçerli `.html` dosya adları beyaz listesiyle doğrulanan `kpm-preview-navigate` köprüsü bağlandı. */
    /* [TESPİT EDİLEN SÜRÜM: V9.15.0] -> [DÜZELTİLEN SÜRÜM: V9.15.1]
     * (a) Hata ve Gerçek Hayat Etkisi: `#livePreviewFrame` yeniden derlenirken önizleme kaydırma konumu üst pencereye aktarılmadığı için sıfırlanıyordu.
     * (b) Uygulanan Çözüm: Aynı `ev.source`/`ev.origin === 'null'` doğrulaması altında `kpm-preview-scroll` mesajı dinlenerek kaydırma konumu güvenli biçimde kaydedildi. */
    window.addEventListener('message', function (ev) {
      const frame = document.getElementById('livePreviewFrame');
      if (!frame || !frame.contentWindow || ev.source !== frame.contentWindow) return;
      if (ev.origin !== 'null') return;
      const data = ev.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'kpm-preview-ready') {
        if (typeof KS.api.markPreviewBridgeReady === 'function') {
          KS.api.markPreviewBridgeReady(data.renderToken);
        }
        return;
      }
      if (data.type === 'kpm-preview-scroll') {
        if (typeof KS.api.recordPreviewScroll === 'function') {
          KS.api.recordPreviewScroll(data.scrollX, data.scrollY, data.renderToken);
        }
        return;
      }
      if (data.type === 'kpm-preview-pdf') {
        const dId = typeof data.dossierId === 'string' ? data.dossierId.trim() : '';
        const pId = typeof data.pdfId === 'string' ? data.pdfId.trim() : '';
        const action = data.action === 'download' ? 'download' : 'open';
        const dossiers = (KS.state && Array.isArray(KS.state.dossiers)) ? KS.state.dossiers : [];
        const targetDossier = dId ? dossiers.find(item => item && item.id === dId) : null;
        const pdfDocs = (targetDossier && Array.isArray(targetDossier.pdfDocuments)) ? targetDossier.pdfDocuments : [];
        const targetDoc = pId ? pdfDocs.find(item => item && item.id === pId) : null;
        let resolvedHref = '';
        let downloadName = typeof data.downloadName === 'string' ? data.downloadName : 'belge.pdf';
        if (targetDoc) {
          const srcKind = targetDoc.sourceKind === 'url' ? 'url' : 'local';
          resolvedHref = srcKind === 'local'
            ? (targetDoc.pdfSrc || '')
            : (targetDoc.externalUrl || '');
          if (targetDoc.fileName) downloadName = targetDoc.fileName;
        } else if (typeof data.href === 'string') {
          resolvedHref = data.href;
        }
        if (resolvedHref && typeof KS.utils.openStaticPdfOrUrlInNewTab === 'function') {
          KS.utils.openStaticPdfOrUrlInNewTab(resolvedHref, action, downloadName);
        }
        return;
      }
      if (data.type !== 'kpm-preview-navigate') return;
      const filename = typeof data.filename === 'string' ? data.filename.trim().toLowerCase() : '';
      if (!filename) return;
      const routeTable = KS.generator.buildSiteRouteTable(KS.state);
      if (!routeTable.byFilename.has(filename)) return;
      const rawAnchor = typeof data.anchor === 'string' ? data.anchor.trim() : '';
      const anchor = /^[A-Za-z0-9._-]{1,120}$/.test(rawAnchor) ? rawAnchor : '';
      navigatePreviewPage(filename, anchor);
    });

    window.addEventListener('hashchange', function () {
      const h = (window.location && window.location.hash) ? window.location.hash.slice(1).trim() : '';
      const target = resolveRouteTokenToPreviewTarget(h);
      if (!target) return;
      navigatePreviewPage(target.page);
    });
  }

  /**
   * Editörün halihazırda başka bir `KarapurcekStudio` editör örneğinin önizleme çerçevesi
   * içinde yeniden başlatılıp başlatılmadığını denetler (yapısal yeniden-giriş koruması).
   *
   * [GEÇMİŞE YÖNELİK HATA KAYDI]
   * - [TESPİT EDİLEN SÜRÜM: V1.0.1] -> [DÜZELTİLEN SÜRÜM: V1.0.2]
   * - [HATA NEDENİ]: Editör önizleme `iframe` içinde yanlışlıkla `Editör.html` yüklendiğinde
   *   `boot()` durdurulmadığı için iç içe ikinci, üçüncü editör kabukları oluşabiliyordu.
   * - [ÇÖZÜM VE ÖNLEM]: Üst pencerede `KarapurcekStudio` varlığı saptandığında iç içe
   *   editör başlatmasını durduran ve ebeveyn önizlemeyi kurtaran `isNestedInsideEditorStudio()` eklendi.
   * @returns {boolean} İç içe editör çerçevesindeyse true
   */
  function isNestedInsideEditorStudio() {
    try {
      return (window.self !== window.top) &&
        Boolean(window.parent && window.parent.KarapurcekStudio);
    } catch (e) {
      return false;
    }
  }

  /**
   * DOM hazır olduğunda çalışır; sürüm etiketini, kayıtlı sekmeyi, bağımsız önizleme sayfasını
   * ve ekran boyutunu geri yükler, sol paneli ve canlı önizlemeyi çizer, otomatik kayıt sistemini başlatır.
   */
  function boot() {
    if (KS.__hasBooted) return;
    KS.__hasBooted = true;

    if (isNestedInsideEditorStudio()) {
      document.body.innerHTML = '<div style="padding:24px;font-family:system-ui,sans-serif;color:#e6edf5;background:#11161d;">İç içe editör başlatması güvenlik nedeniyle engellendi; önizleme yenileniyor.</div>';
      try {
        if (typeof window.parent.updateLivePreview === 'function') {
          window.parent.updateLivePreview();
        }
      } catch (e) {}
      return;
    }

    bindStudioEvents();

    const verBadge = document.getElementById('editorVersionBadge');
    if (verBadge) verBadge.textContent = 'Kamusal Dosya Editörü • ' + KS.config.EDITOR_VERSION;

    // Doğrudan Editör.html#<sayfa-veya-dosya> adresiyle açıldığında ilgili bağımsız sayfayı eşitle
    const rawHash = (window.location && window.location.hash) ? window.location.hash.slice(1).trim() : '';
    const hashTarget = resolveRouteTokenToPreviewTarget(rawHash);
    if (hashTarget) {
      KS.ui.currentPreviewPage = hashTarget.page;
      KS.ui.currentPreviewAnchor = hashTarget.anchor;
    }

    /* [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
     * (a) Hata ve Gerçek Hayat Etkisi: Açılışta aktif sekme geri yüklenirken yalnızca `.active` sınıfı değiştiriliyor, `aria-selected` özniteliği güncellenmiyordu.
     * (b) Uygulanan Çözüm: Aktif sekme ve yedek sekme ayarlarında `aria-selected` eşzamanlı olarak güncellendi. */
    document.querySelectorAll('.tab-btn').forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    const activeBtn = document.getElementById('btn-' + KS.ui.activeTab);
    if (activeBtn && KS.tabs && typeof KS.tabs[KS.ui.activeTab] === 'function') {
      activeBtn.classList.add('active');
      activeBtn.setAttribute('aria-selected', 'true');
    } else {
      KS.ui.activeTab = 'tab-dossiers';
      const fallbackBtn = document.getElementById('btn-tab-dossiers');
      if (fallbackBtn) {
        fallbackBtn.classList.add('active');
        fallbackBtn.setAttribute('aria-selected', 'true');
      }
    }

    applyViewportUI(KS.ui.currentViewport);
    KS.api.renderTabContent();

    const isHttpBoot = typeof window !== 'undefined' &&
      window.location &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:');

    if (isHttpBoot && typeof KS.api.syncPreviewStylesheet === 'function') {
      KS.api.syncPreviewStylesheet(KS.state).finally(() => {
        KS.api.updateLivePreview();
      });
    } else {
      KS.api.updateLivePreview();
    }

    (async function runStartupPersistencePipeline() {
      try {
        if (typeof KS.api.initAutoSaveSystem === 'function') {
          await KS.api.initAutoSaveSystem();
        }
        if (typeof KS.api.detectSonHalEndpoint === 'function') {
          await KS.api.detectSonHalEndpoint();
        }
      } catch (e) {}
    })();
  }

  KS.boot = boot;
  KS.exportGlobals({
    applyViewportUI,
    setViewport,
    syncPreviewPageBarUI,
    navigatePreviewPage
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
});
