/**
 * @fileoverview Sol paneldeki 10 editör sekmesi arasında geçiş (`switchTab`) ve
 * aktif sekme içeriğinin ekrana çizilmesi (`renderTabContent`) işlemlerini yönetir.
 */
window.KarapurcekStudio.registerModule('tabs/tab-router', function (KS) {
  'use strict';

  /* [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Eski `TAB_ANCHOR_MAP` sekmeleri tek-sayfa çapalarına (`ana-sayfa`, `dosyalar`, `hakkimda`) bağlıyordu ve `kpm-navigate-anchor` mesajıyla yalnızca kaydırma yapıyordu.
   * (b) Uygulanan Çözüm: Sekmeler doğrudan 3 bağımsız sayfaya (`TAB_PAGE_MAP`: `dosya-masasi`, `kamusal-dosyalar`, `hakkimda`) eşlendi ve ilgili sayfaya geçildiğinde `navigatePreviewPage` üzerinden ayrı HTML belgesi yüklenir. */
  /* [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Sekme geçişleri tek `.html` içindeki görünüm değişimi varsayımını yansıtıyordu.
   * (b) Uygulanan Çözüm: `TAB_PAGE_MAP`, çok sayfalı `index.html`, `kamusal-dosyalar.html` ve `hakkimda.html` önizleme sayfalarını `navigatePreviewPage` üzerinden doğrudan açar. */
  const TAB_PAGE_MAP = {
    'tab-site': 'dosya-masasi',
    'tab-dossiers': 'kamusal-dosyalar',
    'tab-activities': 'yurttas-etkinlikleri',
    'tab-news': 'haberler',
    'tab-about': 'hakkinda',
    'tab-contact': 'iletisim',
    'tab-appearance': null,
    'tab-archive': null,
    'tab-publish': null,
    'tab-secrets': null
  };

  /**
   * Sol paneldeki aktif düzenleme sekmesini değiştirir ve ilgili bağımsız sayfayı önizlemede açar.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: Bilinmeyen `tabId` verildiğinde sol panel boşalıyor, `role="tab"` `aria-selected` özniteliği güncellenmiyor, `renderTabContent()` aynı sekme içi yeniden çizimlerde kaydırma konumunu sıfırlıyor ve önizlemeyle ilgisiz sekmelere (`Görünüm`, `Kayıt & Yedek`, `Çıktı & Yayın`) geçişte dahi `#livePreviewFrame.srcdoc` baştan yıkılıp kurularak ziyaretçi arama/filtre/kaydırma durumunu siliyordu.
   * (b) Uygulanan Çözüm: `tabId` doğrulaması ve `aria-selected` senkronizasyonu eklendi; aynı sekme yeniden çiziminde `scrollTop` korundu; önizleme yalnızca ilgili sayfa değiştiğinde güncellendi.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: `#livePreviewFrame` `sandbox="allow-scripts"` ile yalıtıldığında doğrudan `frame.contentWindow` çağrısı köken sınırından takılır ve sekme anahtarı prototip özellikleriyle çakışabilirdi.
   * (b) Uygulanan Çözüm: `Object.prototype.hasOwnProperty.call` kontrolü eklendi.
   * @param {string} tabId - Geçiş yapılacak sekme ID'si (örn. 'tab-dossiers')
   */
  function switchTab(tabId) {
    if (typeof KS.api.flushPendingPersist === 'function') {
      KS.api.flushPendingPersist();
    }
    const safeTabId = (Object.prototype.hasOwnProperty.call(KS.tabs, tabId) && typeof KS.tabs[tabId] === 'function')
      ? tabId
      : 'tab-dossiers';
    if (KS.ui.activeTab === 'tab-secrets' && safeTabId !== 'tab-secrets' && typeof KS.api.scrubSensitiveFormMemory === 'function') {
      KS.api.scrubSensitiveFormMemory(false);
    }
    KS.ui.activeTab = safeTabId;
    document.querySelectorAll('.tab-btn').forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    const targetBtn = document.getElementById('btn-' + safeTabId);
    if (targetBtn) {
      targetBtn.classList.add('active');
      targetBtn.setAttribute('aria-selected', 'true');
    }

    const nextPage = TAB_PAGE_MAP[safeTabId];
    renderTabContent();

    if (nextPage && nextPage !== KS.ui.currentPreviewPage) {
      if (typeof KS.api.navigatePreviewPage === 'function') {
        KS.api.navigatePreviewPage(nextPage);
        return;
      }
      KS.ui.currentPreviewPage = nextPage;
      KS.ui.currentPreviewAnchor = '';
      KS.api.persistState(false);
      KS.api.updateLivePreview();
      return;
    }

    KS.api.persistState(false);
  }

  /**
   * Aktif sekmeye (`KS.ui.activeTab`) göre sol paneldeki form bileşenlerini ekrana çizer.
   */
  function renderTabContent() {
    const container = document.getElementById('editorTabBody');
    if (!container) return;
    const isSameTab = KS.ui.__lastRenderedTab === KS.ui.activeTab;
    const prevScrollTop = isSameTab ? container.scrollTop : 0;
    const renderer = Object.prototype.hasOwnProperty.call(KS.tabs, KS.ui.activeTab)
      ? KS.tabs[KS.ui.activeTab]
      : null;
    container.innerHTML = typeof renderer === 'function' ? renderer() : '';
    KS.ui.__lastRenderedTab = KS.ui.activeTab;
    container.scrollTop = isSameTab ? prevScrollTop : 0;
  }

  KS.exportGlobals({ switchTab, renderTabContent });
});
