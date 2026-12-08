/**
 * @fileoverview Tek tıkla tam otomatik "Yayınla" hattını (`publishAllOneClick` ->
 * `/api/publish`: Zero-JS derleme -> sunucu yükleme -> Cloudflare Purge -> otomatik
 * sürüm numaralı ve açıklamalı GitHub gönderimi) ve isteğe bağlı gelişmiş
 * `deploy-agent.py` modalını yönetir.
 *
 * Yalnızca editör katmanında çalışır; dışa aktarılan statik site çıktısına sızmaz.
 */
window.KarapurcekStudio.registerModule('storage/deploy', function (KS) {
  'use strict';

  const { escapeHtml, sanitizeExternalUrl, showToast } = KS.utils;

  let isPublishingAll = false;
  let isManualDeploying = false;

  /**
   * Yayın hedefinin güvenlik kuralını denetler: `https:` her zaman geçerlidir;
   * `http:` yalnızca yerel loopback (`127.0.0.1`, `localhost`, `[::1]`) hedeflerinde kabul edilir.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: `DEPLOY_TOKEN` gizli anahtarı `KS.state` içine yazılıp `localStorage`/yedeklere sızabiliyor, uzak `http://` uç noktalarına şifresiz Bearer token gönderilebiliyor ve token içindeki kontrol karakterleri ile sınırsız sunucu hata çıktısı denetlenmiyordu.
   * (b) Uygulanan Çözüm: Token `KS.state` dışına (`KS.persistence.sessionDeployToken`) taşındı, uzak hedeflerde `https://` zorunlu tutuldu, kontrol karakterleri temizlendi ve hata metni 200 karakterle sınırlandı.
   * @param {string} safeUrl - `sanitizeExternalUrl` çıktısı
   * @returns {boolean} Yayın için güvenli hedefse true
   */
  function isAllowedDeployTarget(safeUrl) {
    if (!safeUrl) return false;
    try {
      const parsed = new URL(safeUrl);
      const proto = String(parsed.protocol || '').toLowerCase();
      if (proto === 'https:') return true;
      if (proto !== 'http:') return false;
      const host = String(parsed.hostname || '').toLowerCase();
      return host === '127.0.0.1' || host === 'localhost' || host === '[::1]' || host === '::1';
    } catch (e) {
      return false;
    }
  }

  /**
   * Otomatik sürüm artışı sonrası editör sürüm etiketini ve belge başlığını canlı günceller.
   * @param {string} nextVersion - Yeni semantik sürüm (`VX.Y.Z`)
   */
  function syncLiveEditorVersionUi(nextVersion) {
    const cleanVer = String(nextVersion || '').trim();
    if (!/^V\d+\.\d+\.\d+$/.test(cleanVer)) return;
    if (KS.config.EDITOR_VERSION === cleanVer) return;
    KS.config.EDITOR_VERSION = cleanVer;
    if (KS.state && KS.state.__editorMeta) {
      KS.state.__editorMeta.version = cleanVer;
    }
    const badge = document.getElementById('editorVersionBadge');
    if (badge) {
      badge.textContent = 'Kamusal Dosya Editörü • ' + cleanVer;
    }
    if (document.title && /\(V\d+\.\d+\.\d+\)/.test(document.title)) {
      document.title = document.title.replace(/\(V\d+\.\d+\.\d+\)/, '(' + cleanVer + ')');
    }
  }

  /**
   * Üst durum çubuğunu ve (açıksa) "Çıktı & Yayın" sekmesindeki aşamalı yayın panelini günceller.
   * @param {'working'|'success'|'warning'|'error'} tone - Geri bildirim tonu
   * @param {string} message - Sade Türkçe durum özeti
   * @param {Object} [extra] - İsteğe bağlı `{ previewUrl?: string, stagesHtml?: string }`
   */
  function updatePublishLiveFeedback(tone, message, extra) {
    const opts = (extra && typeof extra === 'object') ? extra : {};
    const bar = document.getElementById('sonHalFeedbackBar');
    const textEl = document.getElementById('sonHalFeedbackText');
    const linkEl = document.getElementById('sonHalOpenLink');

    if (bar && textEl) {
      bar.className = 'son-hal-feedback-bar is-' + tone;
      bar.style.display = 'flex';
      textEl.textContent = String(message || '');
      if (linkEl) {
        if (opts.previewUrl && (tone === 'success' || tone === 'warning')) {
          linkEl.setAttribute('href', opts.previewUrl);
          linkEl.style.display = 'inline-flex';
        } else {
          linkEl.style.display = 'none';
        }
      }
    }

    const panelStatus = document.getElementById('publishPipelineStatus');
    if (panelStatus) {
      panelStatus.className = 'son-hal-inline-status is-' + tone;
      panelStatus.textContent = String(message || '');
    }

    const stagesBox = document.getElementById('publishPipelineStages');
    if (stagesBox && typeof opts.stagesHtml === 'string') {
      stagesBox.innerHTML = opts.stagesHtml;
    }
  }

  /**
   * Yayınlama düğmelerinin çalışma (disabled / etiket) durumunu yarış koşulunu önleyecek biçimde eşitler.
   * @param {boolean} busy - Aktif yayın sürüyorsa true
   */
  function setPublishButtonsBusy(busy, isDryRun) {
    const topBtn = document.getElementById('topPublishBtn');
    const tabBtn = document.getElementById('tabPublishAllBtn');
    const dryBtn = document.getElementById('tabPublishDryRunBtn');
    if (topBtn) {
      topBtn.disabled = busy;
      topBtn.textContent = busy ? (isDryRun ? 'Doğrulanıyor...' : 'Yayınlanıyor...') : 'Yayınla';
    }
    if (tabBtn) {
      tabBtn.disabled = busy;
      tabBtn.textContent = busy
        ? (isDryRun ? 'Deneme Doğrulaması Sürüyor...' : 'Yayınlanıyor (Güvenlik → Derleme → Sunucu → GitHub)...')
        : 'Tek Tıkla Yayınla (Sunucu + GitHub)';
    }
    if (dryBtn) {
      dryBtn.disabled = busy;
      dryBtn.textContent = (busy && isDryRun)
        ? 'Doğrulanıyor...'
        : 'Ayarları Doğrula (Deneme / Dry-Run)';
    }
  }

  /**
   * Tek tıkla tam otomatik "Yayınla" hattını (veya güvenli `dryRun` deneme doğrulamasını) yürütür.
   * Manuel ara adım, zorunlu sürüm/yorum girişi veya komut çalıştırma gerektirmez:
   * 0) Yapılandırma doğrulama, arındırılmış kamusal eşitleme ve fail-closed sızıntı kapısı
   * 1) Doğrulama + Zero-JS/SEO statik site derleme (`son-hal/`)
   * 2) Otomatik sunucu dağıtımı (`otomasyon-ayarlari.yerel.json` / `.env`: SSH/rsync, HTTP agent veya yerel web kökü)
   * 3) Otomatik Cloudflare `Purge Everything` (yapılandırılmışsa)
   * 4) Otomatik sürüm numarası (`VX.Y.Z`) + anlamlı Türkçe değişiklik özeti ile GitHub yüklemesi
   *
   * [TESPİT EDİLEN SÜRÜM: V9.5.0] -> [DÜZELTİLEN SÜRÜM: V9.6.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Üst çubuktaki "Yayınla" düğmesi her seferinde manuel `deploy-agent.py` modalı açıyor, `.env` tabanlı otomatik sunucu dağıtımını ve bekleyen günlük kaydı olmadan otomatik sürüm numaralı GitHub yüklemesini tek tıkla yürütmüyordu.
   * (b) Uygulanan Çözüm: Çift tıklama korumalı `publishAllOneClick()` ve sunucu tarafı `/api/publish` (`publish_pipeline.py`) kurularak tek tıkla aşamalı tam otomasyon ve şeffaf durum geri bildirimi sağlandı.
   * @param {Object} [options] - İsteğe bağlı seçenekler (`{ publishNote?: string, dryRun?: boolean }`)
   * @returns {Promise<Object|null>} Sunucu yayın yanıtı veya hata durumunda null
   */
  async function publishAllOneClick(options) {
    if (isPublishingAll) return null;
    const opts = (options && typeof options === 'object') ? options : {};
    const isDryRun = Boolean(opts.dryRun);
    isPublishingAll = true;
    setPublishButtonsBusy(true, isDryRun);

    const noteInput = document.getElementById('publishOptionalNote');
    const optionalNote = typeof opts.publishNote === 'string'
      ? opts.publishNote.trim().slice(0, 160)
      : (noteInput ? String(noteInput.value || '').trim().slice(0, 160) : '');

    try {
      // Aşama 0 & 1: Yapılandırma Güvenlik Kapısı & Zero-JS Derleme
      updatePublishLiveFeedback(
        'working',
        isDryRun
          ? 'Deneme doğrulaması: Yapılandırma güvenlik kapısı ve Zero-JS + yerel SEO bütünlüğü kontrol ediliyor...'
          : '1/4 Yapılandırma güvenlik kapısı, Zero-JS ve yerel SEO bütünlüğü doğrulanıyor...',
        {
          stagesHtml: '<div class="publish-stage-grid">'
            + '<span class="publish-stage-pill is-working">0. Yapılandırma: Kontrol ediliyor...</span>'
            + '<span class="publish-stage-pill is-working">1. Derleme: Hazırlanıyor...</span>'
            + '<span class="publish-stage-pill is-skipped">2. Sunucu: Bekliyor</span>'
            + '<span class="publish-stage-pill is-skipped">3. Cloudflare: Bekliyor</span>'
            + '<span class="publish-stage-pill is-skipped">4. GitHub: Bekliyor</span>'
            + '</div>'
        }
      );

      if (typeof KS.api.ensureValidNewsSummariesForOutput === 'function' && !KS.api.ensureValidNewsSummariesForOutput()) {
        updatePublishLiveFeedback('error', 'Yayın durduruldu: 300 karakter sınırını aşan haber önizleme özeti var.');
        return null;
      }
      if (typeof KS.api.normalizeAllDossierSlugs === 'function') {
        KS.api.normalizeAllDossierSlugs();
      }
      if (typeof KS.api.normalizeAllActivitySlugs === 'function') {
        KS.api.normalizeAllActivitySlugs();
      }
      if (typeof KS.api.normalizeAllNewsSlugs === 'function') {
        KS.api.normalizeAllNewsSlugs();
      }
      const bundle = KS.api.buildStaticSiteBundle();

      if (KS.persistence.serverSonHalAvailable === null && typeof KS.api.detectSonHalEndpoint === 'function') {
        await KS.api.detectSonHalEndpoint();
      }
      if (!KS.persistence.serverSonHalAvailable) {
        const offlineMsg = 'Tek tıkla otomatik Sunucu + GitHub yayını için editörü yerel sunucuyla (python3 baslat.py) açın; çevrimdışı modda "Siteyi İndir (.zip)" kullanabilirsiniz.';
        updatePublishLiveFeedback('error', offlineMsg);
        showToast('Yerel sunucu (baslat.py) aktif değil.');
        return null;
      }

      const pubStat = KS.persistence.publishStatus || {};
      const nextVerLabel = pubStat.nextPublishVersion || KS.config.EDITOR_VERSION || 'V9.10.0';
      updatePublishLiveFeedback(
        'working',
        isDryRun
          ? `Deneme doğrulaması sürüyor (${bundle.files.length} dosya; uzak sunucu ve GitHub değiştirilmez)...`
          : `2/4 Sızıntı kapısı, sunucu yüklemesi ve GitHub ${nextVerLabel} senkronizasyonu yürütülüyor (${bundle.files.length} dosya)...`,
        {
          stagesHtml: '<div class="publish-stage-grid">'
            + '<span class="publish-stage-pill is-working">0. Güvenlik Kapısı: Taranıyor...</span>'
            + `<span class="publish-stage-pill is-ok">1. Derleme: Hazır (${bundle.files.length} dosya)</span>`
            + `<span class="publish-stage-pill is-working">2. Sunucu: ${isDryRun ? 'Doğrulanıyor...' : 'Yükleniyor...'}</span>`
            + `<span class="publish-stage-pill is-working">3. Cloudflare: ${isDryRun ? 'Doğrulanıyor...' : 'Bekliyor'}</span>`
            + `<span class="publish-stage-pill is-working">4. GitHub (${escapeHtml(nextVerLabel)}): ${isDryRun ? 'Deneme...' : 'Gönderiliyor...'}</span>`
            + '</div>'
        }
      );

      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          files: bundle.files,
          publishNote: optionalNote,
          dryRun: isDryRun
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data && (data.message || data.error)) || ('HTTP ' + res.status));
      }

      KS.persistence.lastPublishResult = data;
      const stages = data.stages || {};

      if (!data.ok) {
        const blockMsg = (data && (data.message || data.error)) || 'Yayın güvenlik kapısı veya doğrulama nedeniyle durduruldu.';
        updatePublishLiveFeedback('error', blockMsg);
        if (typeof KS.api.detectPublishPipelineStatus === 'function') {
          KS.api.detectPublishPipelineStatus().catch(() => null);
        }
        if (KS.ui && KS.ui.activeTab === 'tab-publish' && typeof KS.api.renderTabContent === 'function') {
          KS.api.renderTabContent();
        }
        showToast(data.overallStatus === 'secret_blocked'
          ? 'Güvenlik kapısı yayını durdurdu; detaylar panelde.'
          : 'Yayın doğrulama hatasıyla durduruldu.');
        return data;
      }

      if (!isDryRun && stages.build && stages.build.ok) {
        KS.persistence.lastSonHalExport = {
          exportedAt: data.publishedAt || Date.now(),
          fileCount: data.fileCount || bundle.files.length,
          indexPath: data.indexPath || 'son-hal/index.html',
          previewUrl: data.previewUrl || '/son-hal/index.html',
          channel: 'publish',
          cloudflarePurge: stages.cloudflare || null,
          githubSync: stages.github || null
        };
      }
      if (!isDryRun && stages.cloudflare) KS.persistence.lastCloudflarePurge = stages.cloudflare;
      if (!isDryRun && stages.github) KS.persistence.lastGithubSync = stages.github;

      if (!isDryRun && data.version) {
        syncLiveEditorVersionUi(data.version);
      }
      if (!isDryRun && noteInput && data.overallStatus === 'success') {
        noteInput.value = '';
      }

      const tone = data.overallStatus === 'success' ? 'success' : 'warning';
      const commitInfo = data.commitSubject ? (` • Commit: ${data.commitSubject}`) : '';
      const tagInfo = (data.tagName && (data.tagStatus === 'pushed' || data.tagStatus === 'exists'))
        ? (` • Etiket: ${data.tagName}`)
        : '';
      const finalMsg = (data.message || (isDryRun ? 'Deneme doğrulaması tamamlandı.' : 'Yayın tamamlandı.')) + commitInfo + tagInfo;
      updatePublishLiveFeedback(tone, finalMsg, {
        previewUrl: !isDryRun ? (data.previewUrl || '/son-hal/index.html') : ''
      });

      if (typeof KS.api.detectPublishPipelineStatus === 'function') {
        KS.api.detectPublishPipelineStatus().catch(() => null);
      }
      if (KS.ui && KS.ui.activeTab === 'tab-publish' && typeof KS.api.renderTabContent === 'function') {
        KS.api.renderTabContent();
      }

      const ghStage = stages.github || {};
      const srvStage = stages.server || {};
      if (isDryRun) {
        showToast(
          data.overallStatus === 'success'
            ? 'Deneme doğrulaması temiz: güvenlik kapısı ve tüm kanallar hazır.'
            : 'Deneme doğrulaması tamamlandı: eksik/uyarı alanları Çıktı & Yayın sekmesinde.'
        );
      } else if (data.overallStatus === 'success') {
        showToast(
          ghStage.status === 'synced'
            ? `Yayın tamamlandı (${data.version}): Sunucu ve GitHub güncellendi.`
            : `Yayın tamamlandı (${data.version}).`
        );
      } else if (srvStage.status === 'error' || ghStage.status === 'auth_required' || ghStage.status === 'conflict' || ghStage.status === 'error' || ghStage.status === 'secret_blocked') {
        showToast('Yayın kısmi uyarıyla tamamlandı; detaylar üst durum çubuğunda.');
      } else {
        showToast(`Derleme hazır (${data.version}); eksik alanlar için Çıktı & Yayın sekmesine bakın.`);
      }

      return data;
    } catch (err) {
      const errMsg = (err && err.message) ? err.message : String(err);
      updatePublishLiveFeedback('error', 'Yayın hatası: ' + errMsg);
      showToast('Yayın hatası: ' + errMsg);
      return null;
    } finally {
      setPublishButtonsBusy(false, false);
      isPublishingAll = false;
    }
  }

  /**
   * Uzak sunucu veya canlı GitHub deposunu değiştirmeden yapılandırma, sızıntı kapısı ve
   * Zero-JS derleme hattını uçtan uca deneme (`dryRun`) modunda doğrular.
   * @returns {Promise<Object|null>} Deneme doğrulama yanıtı
   */
  function verifyPublishConfigDryRun() {
    return publishAllOneClick({ dryRun: true });
  }

  /**
   * İsteğe bağlı gelişmiş HTTP `deploy-agent.py` modal penceresini kayıtlı ayarlarla açar.
   */
  function openDeployModal() {
    const cfg = KS.state.deployConfig || {};
    const urlInput = document.getElementById('deployUrl');
    const tokenInput = document.getElementById('deployToken');
    const statusEl = document.getElementById('deployStatus');
    if (urlInput) urlInput.value = cfg.url || 'http://127.0.0.1:8765/deploy';
    if (tokenInput) tokenInput.value = KS.persistence.sessionDeployToken || '';
    if (statusEl) statusEl.textContent = '';
    const modal = document.getElementById('deployModal');
    if (modal) modal.style.display = 'flex';
  }

  /**
   * İsteğe bağlı gelişmiş deploy modal penceresini kapatır.
   */
  function closeDeployModal() {
    const modal = document.getElementById('deployModal');
    if (modal) modal.style.display = 'none';
  }

  /**
   * İsteğe bağlı özel HTTP `deploy-agent.py` uç noktasına paket gönderir; yerel sunucu
   * aktifse aynı anda `son-hal/`, Cloudflare Purge ve sürüm numaralı GitHub senkronunu da yürütür.
   */
  async function executeDeploy() {
    if (isManualDeploying) return;
    const urlInput = document.getElementById('deployUrl');
    const tokenInput = document.getElementById('deployToken');
    const statusEl = document.getElementById('deployStatus');
    const btn = document.getElementById('deploySubmitBtn');
    const rawUrl = urlInput ? urlInput.value.trim() : '';
    const safeUrl = sanitizeExternalUrl(rawUrl, '');
    const rawToken = tokenInput ? tokenInput.value : '';
    const token = String(rawToken).replace(/[\r\n\u0000-\u001f\u007f]/g, '').trim();

    if (!safeUrl || !isAllowedDeployTarget(safeUrl)) {
      if (statusEl) {
        statusEl.style.color = 'var(--studio-danger-ink)';
        statusEl.textContent = !safeUrl
          ? 'Lütfen geçerli bir deploy endpoint URL girin.'
          : 'Güvenlik gereği uzak sunucular için yalnızca https:// kabul edilir (http:// yalnız localhost/127.0.0.1 içindir).';
      }
      return;
    }

    isManualDeploying = true;
    KS.persistence.sessionDeployToken = token;
    KS.state.deployConfig = { url: safeUrl, token: '' };
    KS.api.persistState(true);
    if (btn) btn.disabled = true;

    try {
      /* [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
       * (a) Hata ve Gerçek Hayat Etkisi: Yayınlama isteği yalnızca tek bir `html` dizesi gönderdiğinden 3 bağımsız sayfa (`index.html`, `kamusal-dosyalar.html`, `hakkimda.html`) sunucuya toplu aktarılamıyordu.
       * (b) Uygulanan Çözüm: Slug normalizasyonu sonrası `generateLiveSiteBundle()` ile tüm 3 sayfa `pages` nesnesinde ve geriye dönük uyumluluk için `index.html` içeriği `html` alanında birlikte gönderildi. */
      /* [TESPİT EDİLEN SÜRÜM: V2.0.0] -> [DÜZELTİLEN SÜRÜM: V3.0.0]
       * (a) Hata ve Gerçek Hayat Etkisi: Sunucu yayını 3 ayrı `.html` belgesi üreterek `pages` alanında gönderdiği için tek `.html` dışa aktarım sözleşmesini ihlal ediyordu.
       * (b) Uygulanan Çözüm: Çoklu-sayfa paket çağrısı kaldırıldı; yalnızca 3 ayrık görünümü kendi içinde barındıran tek `index.html` çıktısı (`{ html: builtHtml }`) gönderilir. */
      /* [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
       * (a) Hata ve Gerçek Hayat Etkisi: Sunucu yayınında yalnızca tek `index.html` üretildiği için çok sayfalı `.html` sayfaları, `assets/*`, `sitemap.xml` ve `robots.txt` gönderilemiyordu.
       * (b) Uygulanan Çözüm: `buildStaticSiteBundle()` ile tüm sayfalar (`pages`), varlıklar + SEO dosyaları (`files`) ve geriye dönük uyumluluk için `html` (`index.html`) gönderilir. */
      /* [TESPİT EDİLEN SÜRÜM: V9.4.0] -> [DÜZELTİLEN SÜRÜM: V9.5.0]
       * (a) Hata ve Gerçek Hayat Etkisi: `executeDeploy` canlı sunucuya paket gönderimi sonrası Cloudflare önbelleğini temizliyor ancak GitHub otomatik senkronizasyonunu (`/api/github-sync/run`) tetiklemiyordu.
       * (b) Uygulanan Çözüm: Başarılı sunucu güncellemesi sonrasında yerel sunucu aktifse `son-hal/` eşitlenip `/api/github-sync/run` tetiklendi; yetki/ağ/çakışma durumunda sunucu yayını bozulmadan jargonsuz durum bildirimi eklendi. */
      if (typeof KS.api.ensureValidNewsSummariesForOutput === 'function' && !KS.api.ensureValidNewsSummariesForOutput()) {
        if (statusEl) {
          statusEl.style.color = 'var(--studio-danger-ink)';
          statusEl.textContent = 'Yayın durduruldu: Karakter sınırını aşan haber önizleme özeti var.';
        }
        return;
      }
      if (typeof KS.api.normalizeAllDossierSlugs === 'function') {
        KS.api.normalizeAllDossierSlugs();
      }
      if (typeof KS.api.normalizeAllActivitySlugs === 'function') {
        KS.api.normalizeAllActivitySlugs();
      }
      if (typeof KS.api.normalizeAllNewsSlugs === 'function') {
        KS.api.normalizeAllNewsSlugs();
      }
      const bundle = KS.api.buildStaticSiteBundle();
      if (statusEl) {
        statusEl.style.color = 'var(--studio-amber-ink)';
        statusEl.textContent = `Çok sayfalı site paketi (${bundle.files.length} dosya) sunucuya ve GitHub hattına gönderiliyor...`;
      }

      if (KS.persistence.serverSonHalAvailable) {
        const res = await fetch('/api/publish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            files: bundle.files,
            deployOverride: { url: safeUrl, token }
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data || !data.ok) {
          throw new Error((data && (data.message || data.error)) || ('HTTP ' + res.status));
        }
        KS.persistence.lastPublishResult = data;
        const stages = data.stages || {};
        if (stages.cloudflare) KS.persistence.lastCloudflarePurge = stages.cloudflare;
        if (stages.github) KS.persistence.lastGithubSync = stages.github;
        if (data.version) syncLiveEditorVersionUi(data.version);

        const srvOk = Boolean(stages.server && stages.server.ok);
        if (statusEl) {
          statusEl.style.color = !srvOk
            ? 'var(--studio-danger-ink)'
            : (data.overallStatus === 'success' ? 'var(--studio-emerald-ink)' : 'var(--studio-amber-ink)');
          statusEl.textContent = (stages.server && stages.server.message ? stages.server.message + ' ' : '')
            + (stages.github && stages.github.message ? stages.github.message : '');
        }
        if (typeof KS.api.detectPublishPipelineStatus === 'function') {
          KS.api.detectPublishPipelineStatus().catch(() => null);
        }
        if (KS.ui && KS.ui.activeTab === 'tab-publish' && typeof KS.api.renderTabContent === 'function') {
          KS.api.renderTabContent();
        }
        showToast(srvOk ? 'Özel uç nokta yayını tamamlandı.' : 'Özel uç nokta yayını başarısız oldu.');
        return;
      }

      const res = await fetch(safeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({
          html: bundle.pages['index.html'] || '',
          pages: bundle.pages,
          files: bundle.files
        })
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        const shortErr = String(errText || '').replace(/\s+/g, ' ').trim().slice(0, 200);
        throw new Error('HTTP ' + res.status + (shortErr ? ' ' + shortErr : ''));
      }
      if (statusEl) {
        statusEl.style.color = 'var(--studio-emerald-ink)';
        statusEl.textContent = `Site başarıyla yayına alındı (${bundle.manifest.length} HTML sayfası + sitemap/robots).`;
      }
      showToast('Çok sayfalı site paketi sunucuda güncellendi.');
    } catch (err) {
      if (statusEl) {
        statusEl.style.color = 'var(--studio-danger-ink)';
        statusEl.textContent = 'Bağlantı Hatası: ' + ((err && err.message) ? err.message : String(err));
      }
    } finally {
      if (btn) btn.disabled = false;
      isManualDeploying = false;
    }
  }

  KS.exportGlobals({
    publishAllOneClick,
    verifyPublishConfigDryRun,
    openDeployModal,
    closeDeployModal,
    executeDeploy
  });
});
