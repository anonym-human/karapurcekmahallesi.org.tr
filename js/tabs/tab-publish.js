/**
 * @fileoverview Sol paneldeki "Çıktı & Yayın" (`tab-publish`) sekmesini üretir.
 * Tek tıkla tam otomatik "Yayınla" (Zero-JS derleme -> sunucu yükleme -> Cloudflare Purge ->
 * sürüm numaralı ve açıklamalı GitHub gönderimi), `son-hal/` test aktarımı, `.zip` paketi
 * ve sayfa önizleme kısayollarını sunar.
 */
window.KarapurcekStudio.registerModule('tabs/tab-publish', function (KS) {
  'use strict';

  const { escapeHtml, formatTimeShort } = KS.utils;

  function renderPublishStagePills(lastPub) {
    if (!lastPub || !lastPub.stages) return '';
    const st = lastPub.stages;
    const cfg = st.config || null;
    const b = st.build || {};
    const s = st.server || {};
    const c = st.cloudflare || {};
    const g = st.github || {};

    const cls = (status) => {
      if (status === 'running') return 'is-working';
      if (status === 'pending') return 'is-skipped';
      if (status === 'ok' || status === 'deployed' || status === 'purged' || status === 'synced' || status === 'noop' || status === 'dry_run') return 'is-ok';
      if (status === 'skipped') return 'is-skipped';
      if (status === 'partial' || status === 'auth_required' || status === 'conflict' || status === 'mode_branch_conflict') return 'is-warn';
      return 'is-error';
    };

    const cfgLabel = !cfg
      ? ''
      : (cfg.status === 'running'
          ? 'Denetleniyor...'
          : (cfg.status === 'pending'
              ? 'Bekliyor'
              : (cfg.status === 'secret_blocked'
                  ? 'Sızıntı Engeli'
                  : (cfg.status === 'synced'
                      ? 'Temiz + Senkron'
                      : (cfg.status === 'dry_run'
                          ? 'Temiz (Deneme)'
                          : (cfg.ok ? 'Güvenlik Temiz' : 'Hata'))))));
    const bLabel = b.status === 'running'
      ? 'Derleniyor...'
      : (b.status === 'pending'
          ? 'Bekliyor'
          : (b.status === 'secret_blocked'
              ? 'Sızıntı Engeli'
              : (b.status === 'dry_run'
                  ? (b.fileCount ? b.fileCount + ' dosya (Deneme)' : 'Deneme Temiz')
                  : (b.ok ? (b.fileCount ? b.fileCount + ' dosya' : 'Hazır') : 'Hata'))));
    const sLabel = s.status === 'running'
      ? 'Yükleniyor...'
      : (s.status === 'pending'
          ? 'Bekliyor'
          : (s.status === 'deployed'
              ? 'Yüklendi'
              : (s.status === 'dry_run'
                  ? 'Hazır (Deneme)'
                  : (s.status === 'skipped'
                      ? (s.blockedBy === 'github_preflight' ? 'Durduruldu (Ön Kontrol)' : (s.configured ? 'Atlandı' : 'Tanımlı Değil'))
                      : 'Hata'))));
    const cLabel = c.status === 'running'
      ? 'Temizleniyor...'
      : (c.status === 'pending'
          ? 'Bekliyor'
          : (c.status === 'purged'
              ? 'Temizlendi'
              : (c.status === 'dry_run'
                  ? 'Hazır (Deneme)'
                  : (c.status === 'skipped'
                      ? (c.blockedBy === 'github_preflight'
                          ? 'Durduruldu (Ön Kontrol)'
                          : (c.blockedBy === 'server_not_deployed' ? 'Atlandı (Sunucu)' : 'Atlandı'))
                      : 'Uyarı'))));
    const resolveGithubStageLabel = () => {
      if (g.status === 'running') return 'Gönderiliyor...';
      if (g.status === 'pending') return 'Bekliyor';
      if (g.status === 'synced') return `${lastPub.version || ''} Güncellendi`.trim();
      if (g.status === 'partial') return 'Kısmi (Etiket Uyarısı)';
      if (g.status === 'dry_run') return 'Deneme Temiz';
      if (g.status === 'noop') return 'Zaten Güncel';
      if (g.status === 'auth_required') return 'Yetki Gerekli';
      if (g.errorCode === 'mode_branch_conflict') return 'Dal Çakışması';
      if (g.errorCode === 'remote_url_mismatch') return 'Uzak Depo Uyuşmazlığı';
      if (g.errorCode === 'dirty_source_publish_blocked') return 'Kirli Kaynak Engeli';
      if (g.status === 'conflict') return 'Çakışma';
      if (g.errorCode === 'timeout' || g.status === 'timeout') return 'Zaman Aşımı';
      if (g.status === 'secret_blocked') return 'Güvenlik Engeli';
      if (g.status === 'skipped') {
        return g.blockedBy === 'server_error' ? 'Durduruldu (Sunucu Hatası)' : 'Atlandı';
      }
      return 'Uyarı';
    };
    const gLabel = resolveGithubStageLabel();

    const detailLines = [];
    if (lastPub.syncScope) {
      const scopeMode = lastPub.syncScope === 'publish' ? 'publish' : 'all';
      const scopeLabel = scopeMode === 'all'
        ? "Tam Kapsam (syncScope: 'all' — tüm kalıcı dosyalar, sayfalar, varlıklar ve kaynak)"
        : "Yalnızca Çıktı Paketi (publish)";
      const counts = [];
      if (b.fileCount) counts.push(`${b.fileCount} derlenen çıktı`);
      if (g.includedCount) counts.push(`${g.includedCount} eşitlenen proje dosyası`);
      detailLines.push(`Kapsam: ${scopeLabel}${counts.length ? ' • ' + counts.join(' • ') : ''}`);
    }
    if (cfg && cfg.message && (!cfg.ok || cfg.publicSynced || cfg.wouldSyncPublic) && cfg.status !== 'running' && cfg.status !== 'pending') {
      detailLines.push(`Yapılandırma: ${cfg.message}`);
    }
    if (b.message && !b.ok && b.status !== 'running' && b.status !== 'pending') detailLines.push(`Derleme: ${b.message}`);
    if (s.message && s.status !== 'deployed' && s.status !== 'running' && s.status !== 'pending') detailLines.push(`Sunucu: ${s.message}`);
    if (c.message && (c.status === 'error' || c.blockedBy === 'server_not_deployed')) detailLines.push(`Cloudflare: ${c.message}`);
    /* [TESPİT EDİLEN SÜRÜM: V9.29.0] -> [DÜZELTİLEN SÜRÜM: V9.29.1]
     * [HATA NEDENİ] `g.commitSubject` doluyken `else if` dalı atlandığı için `git push` reddi (ör. `without 'workflow' scope`) gibi hatalarda `g.message` satırı "Çıktı & Yayın" arayüzünde gizleniyordu.
     * [ÇÖZÜM VE ÖNLEM] `g.message` koşulu bağımsız `if` yapılarak başarısız/uyarılı GitHub adımlarında maskeli hata nedeninin arayüzde daima görünmesi sağlandı (`V9.29.1`). */
    if (g.commitSubject) {
      const pushedTags = Array.isArray(g.pushedTags) ? g.pushedTags.filter(Boolean) : [];
      const tagNote = pushedTags.length
        ? ` • Etiketler: ${pushedTags.join(', ')}`
        : (g.tagName && (g.tagStatus === 'pushed' || g.tagStatus === 'exists')
            ? ` • Etiket: ${g.tagName}`
            : '');
      detailLines.push(`GitHub Commit: ${g.commitSubject}${g.commitHash ? ' (' + g.commitHash + ')' : ''}${tagNote}`);
    }
    if (g.message && g.status !== 'synced' && g.status !== 'noop' && g.status !== 'running' && g.status !== 'pending') {
      detailLines.push(`GitHub: ${g.message}`);
    }
    if (Array.isArray(g.preservedLocalFiles) && g.preservedLocalFiles.length) {
      const sample = g.preservedLocalFiles.slice(0, 4).join(', ');
      const extra = g.preservedLocalFiles.length > 4 ? ` (+${g.preservedLocalFiles.length - 4})` : '';
      detailLines.push(`Korunan yerel geliştirme dosyaları (yayın dışı): ${g.preservedLocalFiles.length} dosya (${sample}${extra})`);
    }
    if (g.tagMessage && g.tagOk === false) {
      detailLines.push(`Git Etiketi Uyarısı: ${g.tagMessage}`);
    }

    return `
      <div class="publish-stage-grid">
        ${cfg ? `<span class="publish-stage-pill ${cls(cfg.status)}">0. Güvenlik Kapısı: ${escapeHtml(cfgLabel)}</span>` : ''}
        <span class="publish-stage-pill ${cls(b.status)}">1. Derleme: ${escapeHtml(bLabel)}</span>
        <span class="publish-stage-pill ${cls(s.status)}">2. Sunucu: ${escapeHtml(sLabel)}</span>
        <span class="publish-stage-pill ${cls(c.status)}">3. Cloudflare: ${escapeHtml(cLabel)}</span>
        <span class="publish-stage-pill ${cls(g.status)}">4. GitHub: ${escapeHtml(gLabel)}</span>
      </div>
      ${detailLines.length ? `<div class="publish-stage-details">${detailLines.map(line => `<div>${escapeHtml(line)}</div>`).join('')}</div>` : ''}
    `;
  }

  function renderPublicAutomationSettingsEditor(ac) {
    const ps = (ac && ac.publicSummary) || {};
    const deployMethod = String(ps.deployMethod || 'auto');
    const sshUser = String(ps.sshUser || 'yayinci');
    const sshPort = Number(ps.sshPort || 22);
    const webRoot = String(ps.webRoot || '/var/www/karapurcekmahallesi.org.tr/html');
    const ghEnabled = ps.githubEnabled !== false;
    const ghRemoteUrl = String(ps.githubRemoteUrl || '');
    const ghBranch = String(ps.githubBranch || 'main');
    const ghAutoTag = ps.autoTagReleases !== false;
    const ghAutoSyncOnExport = Boolean(ps.autoSyncOnExport);
    const cfPurgeOnPublish = ps.purgeOnPublish !== false;
    const cfAutoPurgeOnExport = Boolean(ps.autoPurgeOnExport);
    const autoBumpPatch = ps.autoBumpPatchIfNoChangelog !== false;
    const maxReqMb = Number(ps.editorMaxRequestMb || 32);
    const isOpen = Boolean(KS.ui && KS.ui.publicConfigPanelOpen);
    const lastPubCfgMsg = KS.persistence.lastPublicConfigMessage || '';

    const methodOpt = (v, label) => `<option value="${escapeHtml(v)}"${deployMethod === v ? ' selected' : ''}>${escapeHtml(label)}</option>`;

    return `
      <details class="public-config-details" id="publicConfigDetails"${isOpen ? ' open' : ''} ontoggle="window.KarapurcekStudio.ui.publicConfigPanelOpen = this.open">
        <summary class="public-config-summary">Kamusal Otomasyon Ayarlarını Düzenle (<code>otomasyon-ayarlari.json</code>)</summary>
        <div class="public-config-body">
          <div class="hint-box" style="margin-bottom:10px;">
            Bu form yalnızca <strong>hassas olmayan kamusal ayarları</strong> <code>otomasyon-ayarlari.json</code> dosyasına yazar.
            Sunucu IP, SSH özel anahtarı, Cloudflare API Token veya GitHub PAT gibi gizli bilgileri buraya <strong>yazmayın</strong>; onlar için
            <button type="button" class="btn-sm btn-edit" onclick="switchTab('tab-secrets')" style="margin-left:4px; padding:2px 7px;">Hassas Bilgiler</button> sekmesini kullanın.
          </div>
          <form id="publicAutomationConfigForm" onsubmit="submitPublicAutomationConfig(event)">
            <div class="public-config-grid">
              <div class="form-group">
                <label class="form-label" for="pubCfgDeployMethod">Dağıtım Yöntemi</label>
                <select id="pubCfgDeployMethod" class="form-input">
                  ${methodOpt('auto', 'Otomatik (auto)')}
                  ${methodOpt('ssh_rsync', 'SSH / rsync')}
                  ${methodOpt('http_agent', 'HTTP Deploy Agent')}
                  ${methodOpt('local_copy', 'Yerel Web Kökü (local_copy)')}
                  ${methodOpt('none', 'Kapalı (none)')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="pubCfgSshUser">SSH Kullanıcısı</label>
                <input type="text" id="pubCfgSshUser" class="form-input" value="${escapeHtml(sshUser)}" maxlength="64" required>
              </div>
              <div class="form-group">
                <label class="form-label" for="pubCfgSshPort">SSH Portu</label>
                <input type="number" id="pubCfgSshPort" class="form-input" value="${escapeHtml(String(sshPort))}" min="1" max="65535" required>
              </div>
              <div class="form-group">
                <label class="form-label" for="pubCfgMaxRequestMb">Medya / İstek Sınırı (MB)</label>
                <input type="number" id="pubCfgMaxRequestMb" class="form-input" value="${escapeHtml(String(maxReqMb))}" min="1" max="100" required>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="pubCfgWebRoot">Sunucu Web Kök Dizini (<code>webRoot</code>)</label>
              <input type="text" id="pubCfgWebRoot" class="form-input" value="${escapeHtml(webRoot)}" maxlength="256" required>
            </div>
            <div class="public-config-grid">
              <div class="form-group">
                <label class="form-label" for="pubCfgGhRemoteUrl">GitHub Uzak Depo URL (Şifresiz)</label>
                <input type="text" id="pubCfgGhRemoteUrl" class="form-input" value="${escapeHtml(ghRemoteUrl)}" maxlength="256" placeholder="https://github.com/kullanici/depo.git">
              </div>
              <div class="form-group">
                <label class="form-label" for="pubCfgGhBranch">GitHub Hedef Dalı (<code>branch</code>)</label>
                <input type="text" id="pubCfgGhBranch" class="form-input" value="${escapeHtml(ghBranch)}" maxlength="64" required>
              </div>
            </div>
            <div class="public-config-checks">
              <label class="public-config-check">
                <input type="checkbox" id="pubCfgGhEnabled"${ghEnabled ? ' checked' : ''}>
                <span>GitHub otomatik senkronizasyonu etkin (<code>githubSync.enabled</code>)</span>
              </label>
              <label class="public-config-check">
                <input type="checkbox" id="pubCfgGhAutoTag"${ghAutoTag ? ' checked' : ''}>
                <span>Sürüm yayınında semantik <code>vX.Y.Z</code> Git etiketi ve GitHub Release oluştur (<code>autoTagReleases</code>)</span>
              </label>
              <label class="public-config-check">
                <input type="checkbox" id="pubCfgAutoBumpPatch"${autoBumpPatch ? ' checked' : ''}>
                <span>Bekleyen <code>DEGISIKLIKLER.md</code> kaydı yoksa patch sürümü otomatik artır (<code>autoBumpPatchIfNoChangelog</code>)</span>
              </label>
              <label class="public-config-check">
                <input type="checkbox" id="pubCfgCfPurgeOnPublish"${cfPurgeOnPublish ? ' checked' : ''}>
                <span>Sunucu yayını başarılı olunca Cloudflare önbelleğini temizle (<code>purgeOnPublish</code>)</span>
              </label>
              <label class="public-config-check">
                <input type="checkbox" id="pubCfgCfAutoPurgeOnExport"${cfAutoPurgeOnExport ? ' checked' : ''}>
                <span>"Son Hal Test" sonrası canlı Cloudflare temizliği yap (önerilen: kapalı)</span>
              </label>
              <label class="public-config-check">
                <input type="checkbox" id="pubCfgGhAutoSyncOnExport"${ghAutoSyncOnExport ? ' checked' : ''}>
                <span>"Son Hal Test" sonrası canlı GitHub push yap (önerilen: kapalı)</span>
              </label>
            </div>
            <div style="display:flex; gap:8px; margin-top:10px;">
              <button type="submit" class="btn-sm btn-edit" id="savePublicConfigBtn" style="flex:1; padding:8px;">
                Kamusal Ayarları Kaydet
              </button>
            </div>
            <div id="publicConfigStatus" class="son-hal-inline-status${lastPubCfgMsg ? ' is-success' : ''}" role="status" aria-live="polite" style="margin-top:8px;">${escapeHtml(lastPubCfgMsg || 'Değişiklikler yalnızca otomasyon-ayarlari.json (hassas bölüm boş) dosyasına yazılır.')}</div>
          </form>
        </div>
      </details>
    `;
  }

  function renderAutomationConfigCard(serverAvailable, autoCfg) {
    if (!serverAvailable) {
      return `
        <div class="section-title" style="margin-top:16px;">Otomasyon Yapılandırması ve Sızıntı Koruması</div>
        <div class="card-box">
          <div class="card-box-header">
            <span>otomasyon-ayarlari.json + yerel katman</span>
            <span class="history-badge">Yerel Sunucu Gerekli</span>
          </div>
          <p style="font-size:12px; color:var(--studio-muted); line-height:1.5; margin-bottom:8px;">
            Hassas olmayan ayarlar GitHub ile senkronize edilen <code>otomasyon-ayarlari.json</code> dosyasında; gizli anahtar ve belirteçler ise yalnızca bilgisayarınızda kalan <code>otomasyon-ayarlari.yerel.json</code> (<code>.gitignore</code> + <code>0600</code>) dosyasında tutulur. Canlı doğrulama için editörü <code>python3 baslat.py</code> ile başlatın.
          </p>
          <button type="button" class="btn-sm btn-secondary" onclick="openPublishGuide('otomasyon-yapilandirma')" style="width:100%;">
            Otomasyon Yapılandırma Kılavuzunu Aç
          </button>
        </div>
      `;
    }

    const ac = autoCfg || {};
    const guardOk = ac.secretGuardOk !== false && ac.ok !== false;
    const hasLocal = Boolean(ac.hasLocalConfigFile);
    const findings = Array.isArray(ac.securityFindings) ? ac.securityFindings : [];
    const errors = Array.isArray(ac.configErrors) ? ac.configErrors : [];
    const missing = Array.isArray(ac.missingFields) ? ac.missingFields : [];
    const badgeClass = guardOk ? 'latest' : '';
    const badgeLabel = guardOk
      ? (hasLocal ? 'Güvenlik Kapısı Temiz' : 'Yerel Dosya Bekliyor')
      : 'GÜVENLİK ENGELİ';

    const findingsHtml = (findings.length || errors.length)
      ? `<div class="son-hal-inline-status is-error" role="alert">
          ${findings.map(f => `<div>${escapeHtml(f.message || 'Güvenlik engeli tespit edildi (***).')}</div>`).join('')}
          ${errors.map(err => `<div>${escapeHtml(err)}</div>`).join('')}
        </div>`
      : '';

    const missingHtml = missing.length
      ? `<div class="automation-guidance-list" id="automationMissingGuidance">
          <div class="automation-guidance-title">Tam Otomasyon İçin Doldurulabilecek Yerel Alanlar:</div>
          ${missing.map(item => `
            <div class="automation-guidance-item is-${escapeHtml(item.severity || 'info')}">
              <div><code>${escapeHtml(item.file || 'otomasyon-ayarlari.yerel.json')}</code> → <strong>${escapeHtml(item.field || '')}</strong></div>
              <div class="automation-guidance-desc">${escapeHtml(item.guidance || '')}</div>
            </div>
          `).join('')}
        </div>`
      : `<div class="son-hal-inline-status is-success" id="automationMissingGuidance">Tüm otomasyon kanalları yapılandırıldı ve sızıntı güvenlik kapısı temiz (0 ihlal).</div>`;

    return `
      <div class="section-title" style="margin-top:16px;">Otomasyon Yapılandırması ve Sızıntı Koruması</div>
      <div class="card-box" id="automationConfigCard">
        <div class="card-box-header">
          <span>Sızıntısız Katmanlı Yapılandırma</span>
          <span class="history-badge ${badgeClass}" id="automationGuardBadge">${escapeHtml(badgeLabel)}</span>
        </div>
        <div class="automation-config-files">
          <div><strong>GitHub ile senkron (hassas olmayan):</strong> <code>${escapeHtml(ac.publicConfigFile || 'otomasyon-ayarlari.json')}</code></div>
          <div><strong>Gizli bilgilerinizi yazacağınız yerel dosya:</strong> <code>${escapeHtml(ac.localConfigFile || 'otomasyon-ayarlari.yerel.json')}</code> <span style="color:var(--studio-muted);">(${hasLocal ? (ac.localConfigPermsOk ? 'hazır • chmod 600 • .gitignore' : 'hazır • izin sıkılaştırma önerilir') : 'henüz yok'})</span></div>
        </div>
        ${findingsHtml}
        ${missingHtml}
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:10px;">
          <button type="button" class="btn-sm btn-edit" id="openSecretsTabFromPublishBtn" onclick="switchTab('tab-secrets')" style="flex:1;">Hassas Bilgiler Sayfası</button>
          ${!hasLocal ? `<button type="button" class="btn-sm btn-edit" id="initLocalConfigBtn" onclick="initLocalAutomationConfig()" style="flex:1;">Yerel Dosyayı Oluştur</button>` : ''}
          <button type="button" class="btn-sm btn-secondary" id="refreshConfigStatusBtn" onclick="detectPublishPipelineStatus()" style="flex:1;">Durumu Yenile</button>
          <button type="button" class="btn-sm btn-secondary" id="syncPublicConfigBtn" onclick="syncPublicAutomationConfig()" style="flex:1;">Kamusal Ayarları Eşitle</button>
          <button type="button" class="btn-sm btn-secondary" onclick="openPublishGuide('otomasyon-yapilandirma')" style="flex:1;">Yapılandırma Kılavuzu</button>
        </div>
        ${renderPublicAutomationSettingsEditor(ac)}
      </div>
    `;
  }

  /**
   * "Çıktı & Yayın" sekmesi HTML'ini üretir.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Yayın sekmesi yalnızca tek bir `index.html` indirmesini sunduğundan çoklu sayfa mimarisindeki 3 bağımsız dosya kullanıcıya toplu veya tekil indirilemiyordu.
   * (b) Uygulanan Çözüm: 3 bağımsız sayfanın dosya/rota özeti, tek tıkla `.zip` paket indirme (`downloadBuiltSiteBundle`) ve her sayfa için ayrı `.html` indirme düğmeleri (`downloadBuiltPage`) eklendi.
   *
   * [TESPİT EDİLEN SÜRÜM: V2.0.0] -> [DÜZELTİLEN SÜRÜM: V3.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: `.zip` paketi ve 3 ayrı `.html` indirme düğmesi sunucuya tek dosya yükleme kolaylığını bozuyor ve kaldırılan çoklu-HTML üreticilerine bağımlı kalıyordu.
   * (b) Uygulanan Çözüm: `.zip` ve 3 tekil sayfa indirme düğmeleri tamamen kaldırıldı; 3 ayrık görünümü (`#dosya-masasi`, `#kamusal-dosyalar`, `#hakkimda`) kendi içinde taşıyan tek `index.html` çıktısı doğrudan indirme düğmesiyle sunuldu.
   *
   * [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Eski yayın sekmesi tekil `index.html` (`downloadBuiltIndex`) sunduğu için arama motorlarına yönelik çok sayfalı `.html` + `sitemap.xml` + `robots.txt` + `.zip` paketi üretilemiyordu.
   * (b) Uygulanan Çözüm: `buildStaticSiteBundle()` ile canlı paket dosya listesi (`.html`, `assets/*`, `sitemap.xml`, `robots.txt`) ve `downloadBuiltSiteZip()` eylemi kuruldu.
   *
   * [TESPİT EDİLEN SÜRÜM: V5.0.0] -> [DÜZELTİLEN SÜRÜM: V6.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: "Çıktı & Yayın" sekmesinde sitenin güncel son halini `son-hal/` klasörüne temiz aktaran ve durumunu gösteren bir kontrol yoktu.
   * (b) Uygulanan Çözüm: `Son Hal Test (son-hal/)` kartı, `#publishSonHalTestBtn` düğmesi ve `#sonHalExportStatus` durum göstergesi eklendi.
   * @returns {string} Sekme içeriği HTML metni
   */
  function renderPublishTab() {
    const st = KS.state;
    const gen = KS.generator;
    const routeTable = gen.buildSiteRouteTable(st);
    const htmlPages = (routeTable.allPages || []).map(entry => {
      const seoMeta = gen.resolvePageSeoMeta(st, entry, routeTable);
      return {
        id: entry.id,
        filename: entry.filename,
        title: seoMeta.title
      };
    });
    const media = (KS.assets && KS.assets.BRAND_MEDIA) || null;
    const binaryAssetCount = media && typeof media === 'object'
      ? ['logoPng', 'logoWebp', 'faviconIco', 'favicon16Png', 'favicon32Png', 'favicon48Png', 'appleTouchIconPng']
          .filter(k => Boolean(media[k])).length
      : 0;
    const newsMediaCount = (typeof gen.collectNewsMediaAssets === 'function')
      ? gen.collectNewsMediaAssets(st, routeTable).files.length
      : 0;
    const totalFiles = htmlPages.length + binaryAssetCount + newsMediaCount + 4;

    const serverAvailable = Boolean(KS.persistence.serverSonHalAvailable);
    const pubStatus = KS.persistence.publishStatus || null;
    const autoCfg = (pubStatus && pubStatus.automationConfig) || KS.persistence.automationConfigStatus || null;
    const lastPub = KS.persistence.lastPublishResult || null;
    const serverDeployInfo = (pubStatus && pubStatus.serverDeploy) ? pubStatus.serverDeploy : null;
    const currentVer = (pubStatus && pubStatus.currentVersion) || KS.config.EDITOR_VERSION || 'V9.15.0';
    const nextVer = (pubStatus && pubStatus.nextPublishVersion) || currentVer;
    const selectedMode = (KS.ui && KS.ui.publishMode === 'content_only') ? 'content_only' : 'release';
    const selectedScope = (KS.ui && KS.ui.syncScope === 'publish') ? 'publish' : 'all';
    const pubSumForHint = (autoCfg && autoCfg.publicSummary) || {};
    const autoBumpFlag = pubSumForHint.autoBumpPatchIfNoChangelog !== false;
    const autoTagFlag = pubSumForHint.autoTagReleases !== false;
    const modeHintText = selectedMode === 'content_only'
      ? 'İçerik Yayını kipi: Yalnızca site derlenip sunucuya yüklenir ve GitHub\'a sürüm numarası artırılmadan, yeni Git etiketi/Release açılmadan gönderilir. Küçük haber, yazım veya veri düzeltmeleri için idealdir.'
      : `Tam Sürüm Yayını kipi: ${autoBumpFlag ? 'bekleyen günlük kaydı yoksa patch sürüm otomatik artırılır' : 'autoBumpPatchIfNoChangelog=false nedeniyle sürüm yalnızca DEGISIKLIKLER.md kaydı varsa değişir'} ${autoTagFlag ? 've semantik vX.Y.Z Git etiketi / Release açılır' : '(autoTagReleases=false nedeniyle etiketleme kapalı)'}.`;
    const scopeHintText = selectedScope === 'all'
      ? "Tam Kapsam (syncScope: 'all'): Tüm kalıcı kent sorunu dosyaları, etkinlik sayfaları, haberler, ana dizinler, varlıklar, meta veriler ve proje dosyaları tek tıkla otomatik derlenip eşitlenir; terminal gerekmez."
      : "Yalnızca Çıktı Paketi (publish): Sadece üretilen statik site (son-hal/), değişiklik günlüğü ve sürüm dosyaları eşitlenir; diğer yerel geliştirme dosyaları yayın dışında tutulur.";
    const verBadgeText = selectedMode === 'content_only'
      ? `${currentVer} (Sürüm Sabit)`
      : (nextVer !== currentVer ? `${currentVer} → ${nextVer}` : currentVer);

    const pubToneClass = !lastPub
      ? 'son-hal-inline-status'
      : (lastPub.overallStatus === 'success'
          ? 'son-hal-inline-status is-success'
          : (lastPub.overallStatus === 'partial' ? 'son-hal-inline-status is-warning' : 'son-hal-inline-status is-error'));
    const pubStatusText = lastPub
      ? `${lastPub.message}${lastPub.publishedAt ? ' (' + formatTimeShort(new Date(lastPub.publishedAt)) + ')' : ''}`
      : (serverAvailable
          ? `Hazır (${currentVer}): "Yayınla" düğmesine tek tıkla bastığınızda terminal gerekmeden tüm site (syncScope: 'all') derlenir, sunucuya yüklenir ve sürüm numarası + otomatik değişiklik özetiyle GitHub'a gönderilir.`
          : 'Tam otomatik "Yayınla" hattı için editörü yerel sunucu (baslat.py) üzerinden açın; çevrimdışı ortamda aşağıdan .zip paketi indirebilirsiniz.');

    const lastExport = KS.persistence.lastSonHalExport;
    const lastExportGh = (lastExport && typeof lastExport.githubSync === 'object') ? lastExport.githubSync : null;
    const lastExportHasWarn = Boolean(
      lastExport && (
        (lastExport.cloudflarePurge && lastExport.cloudflarePurge.status === 'error') ||
        (lastExportGh && (
          lastExportGh.status === 'error' ||
          lastExportGh.status === 'auth_required' ||
          lastExportGh.status === 'conflict' ||
          lastExportGh.status === 'secret_blocked' ||
          lastExportGh.status === 'lock_timeout'
        ))
      )
    );
    const statusClass = lastExport
      ? (lastExportHasWarn ? 'son-hal-inline-status is-warning' : 'son-hal-inline-status is-success')
      : 'son-hal-inline-status';
    const lastExportGhSuffix = !lastExportGh
      ? ''
      : (lastExportGh.status === 'synced'
          ? ' GitHub deposu otomatik güncellendi.'
          : (lastExportGh.status === 'noop'
              ? ' GitHub deposu zaten güncel.'
              : (lastExportHasWarn && lastExportGh.status !== 'skipped'
                  ? ' GitHub UYARI: ' + (lastExportGh.message || 'Senkronizasyon tamamlanamadı.')
                  : '')));
    const statusText = lastExport
      ? (
          `Son aktarım hazır: ${lastExport.indexPath} (${lastExport.fileCount} dosya • ${formatTimeShort(new Date(lastExport.exportedAt))}).` +
          (lastExport.cloudflarePurge && lastExport.cloudflarePurge.status === 'purged'
            ? ' Cloudflare önbelleği otomatik temizlendi.'
            : (lastExport.cloudflarePurge && lastExport.cloudflarePurge.status === 'error'
                ? ' UYARI: ' + (lastExport.cloudflarePurge.message || 'Cloudflare önbelleği temizlenemedi.')
                : '')) +
          lastExportGhSuffix
        )
      : 'Henüz son-hal/ klasörüne aktarım yapılmadı. Başlatmak için "Son Hal Test" düğmesine basın.';

    const cfStatus = KS.persistence.cloudflareStatus;
    const lastPurge = KS.persistence.lastCloudflarePurge;
    const cfConfigured = Boolean(cfStatus && cfStatus.configured);
    const cfBadge = !serverAvailable
      ? 'Yerel Sunucu Gerekli'
      : (cfConfigured
          ? ('Hazır (' + (cfStatus.zoneHint || 'Zone ID') + ')')
          : 'Yapılandırılmadı');

    let cfStatusClass = 'son-hal-inline-status';
    let cfStatusText = '';
    if (!serverAvailable) {
      cfStatusText = 'Otomatik Cloudflare Purge Everything için editörü yerel sunucu (baslat.py) üzerinden açın.';
    } else if (!cfConfigured) {
      cfStatusText = 'Otomatik temizleme henüz etkin değil: otomasyon-ayarlari.yerel.json dosyasında sensitive.cloudflare.zoneId ve sensitive.cloudflare.apiToken alanlarını doldurun (isteğe bağlı .env de desteklenir).';
    } else if (lastPurge && lastPurge.status === 'purged') {
      cfStatusClass = 'son-hal-inline-status is-success';
      cfStatusText = `Son temizleme başarılı (${lastPurge.timestamp || 'az önce'}${lastPurge.cfRay ? ' • CF-RAY: ' + lastPurge.cfRay : ''}).`;
    } else if (lastPurge && lastPurge.status === 'error') {
      cfStatusClass = 'son-hal-inline-status is-error';
      cfStatusText = lastPurge.message || 'Cloudflare önbellek temizleme başarısız oldu.';
    } else {
      cfStatusClass = 'son-hal-inline-status is-success';
      cfStatusText = cfStatus.autoPurgeOnExport
        ? 'Cloudflare bağlantısı hazır: her Yayınla, Son Hal Test ve ./yayinla.sh sonrasında Purge Everything otomatik çalışır.'
        : 'Cloudflare bağlantısı hazır (CLOUDFLARE_AUTO_PURGE_ON_EXPORT=false; Yayınla, ./yayinla.sh veya aşağıdaki düğmeyle temizlenir).';
    }

    const ghStatus = KS.persistence.githubSyncStatus;
    const lastGhSync = KS.persistence.lastGithubSync;
    const ghConfigured = Boolean(ghStatus && ghStatus.enabled && ghStatus.configured);
    const ghModeLabel = (ghStatus && ghStatus.syncMode === 'static-site') ? 'Statik Site' : 'Tam Proje';
    const ghChangelog = (ghStatus && typeof ghStatus.changelog === 'object' && ghStatus.changelog) ? ghStatus.changelog : null;
    const ghBadge = !serverAvailable
      ? 'Yerel Sunucu Gerekli'
      : (ghConfigured
          ? ('Hazır (' + ghModeLabel + ' • ' + (ghStatus.branch || 'main') + ')')
          : ('Yapılandırılmadı (' + ghModeLabel + ')'));

    /* [TESPİT EDİLEN SÜRÜM: V9.3.0] -> [DÜZELTİLEN SÜRÜM: V9.4.0]
     * (a) Hata ve Gerçek Hayat Etkisi: GitHub senkronizasyon kartı eski `/etc/karapurcek/github-sync.env` yolunu gösteriyor ve aktif değişiklik günlüğü (`DEGISIKLIKLER.md`) boyutu, `Arşiv/Değişiklikler/` sayısı ile bekleyen yorum bilgisini yansıtmıyordu.
     * (b) Uygulanan Çözüm: Çoklu alan adlı `/etc/static-sites/<alan-adi>/github-sync.env` yolu düzeltildi; `syncMode` ve `/api/github-sync/status` üzerinden gelen sızıntısız değişiklik günlüğü özeti eklendi. */
    let ghStatusClass = 'son-hal-inline-status';
    let ghStatusText = '';
    if (!serverAvailable) {
      ghStatusText = 'Otomatik GitHub senkronizasyonu için editörü python3 baslat.py ile başlatın veya Debian 13 üzerinde systemd path izleyiciyi kurun.';
    } else if (!ghConfigured) {
      ghStatusText = `Henüz etkin değil: otomasyon-ayarlari.json (public.githubSync) ve otomasyon-ayarlari.yerel.json (sensitive.githubSync.token veya sshKeyPath) alanlarını tamamlayın.`;
    } else if (lastGhSync && (lastGhSync.status === 'partial' || lastGhSync.tagOk === false || lastGhSync.status === 'auth_required' || lastGhSync.status === 'conflict')) {
      ghStatusClass = 'son-hal-inline-status is-warning';
      ghStatusText = lastGhSync.message || 'GitHub push kısmi uyarıyla tamamlandı veya kimlik/geçmiş kontrolü gerekiyor.';
    } else if (lastGhSync && (lastGhSync.status === 'error' || lastGhSync.status === 'secret_blocked' || lastGhSync.status === 'lock_timeout' || lastGhSync.status === 'timeout')) {
      ghStatusClass = 'son-hal-inline-status is-error';
      ghStatusText = lastGhSync.message || 'GitHub senkronizasyonu güvenlik kapısı veya ağ hatası nedeniyle durduruldu.';
    } else if (lastGhSync && (lastGhSync.status === 'synced' || lastGhSync.status === 'noop')) {
      ghStatusClass = 'son-hal-inline-status is-success';
      const commitTag = lastGhSync.commitHash ? (' • ' + lastGhSync.commitHash) : '';
      ghStatusText = (lastGhSync.message || 'GitHub deposu güncel.') + commitTag;
    } else {
      ghStatusClass = 'son-hal-inline-status is-success';
      ghStatusText = 'Sürüm numaralı otomatik commit + 100 KB arşiv rotasyonu + pre-commit/pre-push sızıntı kapısı etkin; güncellenen her dosya sürüm numarası ve değişiklik özetiyle GitHub\'a aktarılır.';
    }

    const ghPublicRepoUrl = (ghStatus && ghStatus.publicRepoUrl) ? String(ghStatus.publicRepoUrl) : '';
    const ghStrategyLabel = (ghStatus && ghStatus.repoStrategy === 'root_git') ? 'Tek Kök .git' : 'İzole Çalışma';
    const ghTagLabel = (ghStatus && ghStatus.latestTag) ? String(ghStatus.latestTag) : 'yok';
    const ghHooksLabel = (ghStatus && ghStatus.hooksPath) ? String(ghStatus.hooksPath) : '.git/hooks';
    const ghSshSigning = (ghStatus && typeof ghStatus.sshSigning === 'object' && ghStatus.sshSigning) ? ghStatus.sshSigning : null;
    const ghSshLabel = ghSshSigning
      ? (ghSshSigning.active ? `SSH (${ghSshSigning.keyName || 'ed25519'})` : 'Pasif (otomatik geri dönüş)')
      : 'Pasif';
    const ghUnpushedCommits = Number((ghStatus && ghStatus.unpushedCommitsCount) || 0);
    const ghUnpushedTags = (ghStatus && Array.isArray(ghStatus.unpushedTags)) ? ghStatus.unpushedTags.filter(Boolean) : [];
    const ghRepoMetaHtml = ghPublicRepoUrl
      ? `<div style="font-size:11.5px; color:var(--studio-muted); margin-bottom:6px; line-height:1.45;">
          Depo: <code class="studio-mono">${escapeHtml(ghPublicRepoUrl)}</code> •
          Strateji: <strong>${escapeHtml(ghStrategyLabel)}</strong> •
          Etiket: <code class="studio-mono">${escapeHtml(ghTagLabel)}</code> •
          Kanca: <code class="studio-mono">${escapeHtml(ghHooksLabel)}</code> •
          İmza: <strong>${escapeHtml(ghSshLabel)}</strong> •
          Hash: <strong>${escapeHtml((ghStatus.repoObjectFormat || 'sha1').toUpperCase())}</strong>${ghStatus.licenseSpdx ? ` • Lisans: <strong>${escapeHtml(ghStatus.licenseSpdx)}</strong>` : ''}
        </div>`
      : '';

    const ghChangelogSummaryHtml = ghChangelog
      ? `<div style="font-size:11.5px; color:var(--studio-muted); margin-bottom:10px; line-height:1.45;">
          Günlük: <code>${escapeHtml(ghChangelog.activeFile || 'DEGISIKLIKLER.md')}</code>
          (<strong>${(Number(ghChangelog.activeBytes || 0) / 1024).toFixed(1)} / ${(Number(ghChangelog.maxBytes || 102400) / 1024).toFixed(0)} KB</strong>) •
          Arşiv: <strong>${Number(ghChangelog.archiveCount || 0)}</strong> •
          Bekleyen yorum: <strong>${Number(ghChangelog.pendingCount || 0)}</strong> •
          GitHub'a son eşitlenen: <code>${escapeHtml(ghChangelog.lastSyncedId || 'yok')}</code> •
          Push bekleyen commit: <strong>${ghUnpushedCommits}</strong>${ghUnpushedTags.length ? ` • Bekleyen etiket: <code class="studio-mono">${escapeHtml(ghUnpushedTags.join(', '))}</code>` : ''}
        </div>`
      : '';

    const serverBadgeText = !serverAvailable
      ? 'Yerel Sunucu Gerekli'
      : (serverDeployInfo && serverDeployInfo.configured
          ? (serverDeployInfo.targetHint || serverDeployInfo.mode)
          : 'Yerel Ayar Bekliyor');

    return `
      <div class="section-title">Tek Tıkla Tam Otomatik Yayın (Sunucu + GitHub)</div>
      <div class="card-box">
        <div class="card-box-header">
          <span>Sıfır Angarya Otomatik Yayın Hattı</span>
          <span class="history-badge latest studio-mono" id="publishVersionBadge">${escapeHtml(verBadgeText)}</span>
        </div>
        <p style="font-size:12px; color:var(--studio-muted); line-height:1.5; margin-bottom:8px;">
          Tek tıkla (sıfır terminal): <strong>0)</strong> sızıntı güvenlik kapısı &amp; kamusal ayar eşitlemesi çalışır, <strong>1)</strong> Zero-JS + SEO statik site derlenir (<code>son-hal/</code>), <strong>2)</strong> yapılandırılan sunucuya yüklenir, <strong>3)</strong> sunucu dağıtımı başarılıysa Cloudflare önbelleği temizlenir, <strong>4)</strong> seçilen kapsamla (varsayılan <code>syncScope: 'all'</code>) GitHub'a gönderilir ve <code>kayıtlar/</code> yedeği otomatik alınır.
        </p>
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
          <span class="history-badge ${serverDeployInfo && serverDeployInfo.configured ? 'latest' : ''}">Sunucu: ${escapeHtml(serverBadgeText)}</span>
          <span class="history-badge ${ghConfigured ? 'latest' : ''}">GitHub: ${escapeHtml(ghBadge)}</span>
          <span class="history-badge ${cfConfigured ? 'latest' : ''}">Cloudflare: ${escapeHtml(cfBadge)}</span>
        </div>
        <div class="publish-mode-box">
          <label class="form-label" for="publishModeSelect">Yayın Kipi (İçerik Düzeltmesi / Sürüm Yayını)</label>
          <select id="publishModeSelect" class="form-input" onchange="setSelectedPublishMode(this.value)">
            <option value="release"${selectedMode === 'release' ? ' selected' : ''}>Tam Sürüm &amp; GitHub Release Yayını (Varsayılan)</option>
            <option value="content_only"${selectedMode === 'content_only' ? ' selected' : ''}>Yalnızca İçerik Yayını — Sürüm/Etiket Artırma</option>
          </select>
          <div class="publish-mode-hint" id="publishModeHint">${escapeHtml(modeHintText)}</div>
        </div>
        <div class="publish-mode-box">
          <label class="form-label" for="publishSyncScopeSelect">Senkronizasyon Kapsamı (<code>syncScope</code>)</label>
          <select id="publishSyncScopeSelect" class="form-input" onchange="setSelectedSyncScope(this.value)">
            <option value="all"${selectedScope === 'all' ? ' selected' : ''}>Tam Kapsam (syncScope: 'all' — Tüm dosyalar, sayfalar, varlıklar ve kaynak) [Varsayılan]</option>
            <option value="publish"${selectedScope === 'publish' ? ' selected' : ''}>Yalnızca Çıktı Paketi (publish — Sadece son-hal/, günlük ve sürüm dosyaları)</option>
          </select>
          <div class="publish-mode-hint" id="publishSyncScopeHint">${escapeHtml(scopeHintText)}</div>
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label class="form-label" for="publishOptionalNote">İsteğe Bağlı Kısa Yayın Notu (Zorunlu Değildir)</label>
          <input type="text" id="publishOptionalNote" class="form-input" maxlength="160" placeholder="Boş bırakılırsa sürüm numarası ve değişiklik özeti otomatik üretilir">
        </div>
        <button type="button" class="action-btn publish-primary-btn" id="tabPublishAllBtn" style="width:100%; justify-content:center; padding:11px;" onclick="publishAllOneClick()">
          ${selectedMode === 'content_only' ? 'Yalnızca İçerik Yayınla (Sürüm Artırmadan)' : 'Tek Tıkla Yayınla (Sunucu + GitHub)'}
        </button>
        <button type="button" class="btn-sm btn-secondary" id="tabPublishDryRunBtn" style="width:100%; justify-content:center; margin-top:7px; padding:8px;" onclick="verifyPublishConfigDryRun()">
          Ayarları Doğrula (Deneme / Dry-Run)
        </button>
        <div id="publishPipelineStatus" class="${pubToneClass}" role="status" aria-live="polite">${escapeHtml(pubStatusText)}</div>
        <div id="publishPipelineStages">${renderPublishStagePills(lastPub)}</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">
          <button type="button" class="btn-sm btn-secondary" onclick="openPublishGuide('tek-tik-yayinla')" style="flex:1;">
            Tek Tık Yayın Kılavuzu
          </button>
          <button type="button" class="btn-sm btn-secondary" onclick="openDeployModal()" style="flex:1;">
            Özel Deploy Uç Noktası
          </button>
        </div>
      </div>

      ${renderAutomationConfigCard(serverAvailable, autoCfg)}

      <div class="section-title" style="margin-top:16px;">Son Hal Test (son-hal/ Klasörüne Aktarım)</div>
      <div class="card-box">
        <div class="card-box-header">
          <span>Yalnızca Yerel Test Çıktısı</span>
          <span class="history-badge latest">son-hal/index.html</span>
        </div>
        <p style="font-size:12px; color:var(--studio-muted); line-height:1.5; margin-bottom:10px;">
          Tüm Zero-JS HTML5 sayfalarını ve göreli yerel varlıkları proje kökündeki <code>son-hal/</code> klasörüne temiz biçimde yazar; varsayılan olarak canlı sunucuya, Cloudflare'e veya GitHub'a hiçbir istek göndermez.
        </p>
        <button type="button" class="action-btn son-hal-btn" id="publishSonHalTestBtn" style="width:100%; justify-content:center; padding:10px;" onclick="exportSonHalTest()">
          Son Hal Test — son-hal/ Klasörüne Aktar
        </button>
        <div id="sonHalExportStatus" class="${statusClass}" role="status" aria-live="polite">${escapeHtml(statusText)}</div>
      </div>

      <div class="section-title" style="margin-top:16px;">Cloudflare Otomatik Önbellek Temizleme</div>
      <div class="card-box">
        <div class="card-box-header">
          <span>Purge Everything (API v4)</span>
          <span class="history-badge ${cfConfigured ? 'latest' : ''}">${escapeHtml(cfBadge)}</span>
        </div>
        <p style="font-size:12px; color:var(--studio-muted); line-height:1.5; margin-bottom:10px;">
          Anahtarlar yalnızca yerel <code>otomasyon-ayarlari.yerel.json</code> (veya <code>.env</code>) dosyasında tutulur; GitHub'a, tarayıcıya veya dışa aktarılan statik siteye asla sızmaz.
        </p>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="action-btn" id="cloudflarePurgeNowBtn" style="flex:1; justify-content:center; padding:9px;" onclick="triggerCloudflarePurgeNow()">
            Önbelleği Şimdi Temizle
          </button>
          <button type="button" class="btn-sm btn-secondary" onclick="openPublishGuide('edge-cache')" style="padding:8px 10px;">
            Kurulum Kılavuzu
          </button>
        </div>
        <div id="cloudflarePurgeStatus" class="${cfStatusClass}" role="status" aria-live="polite">${escapeHtml(cfStatusText)}</div>
      </div>

      <div class="section-title" style="margin-top:16px;">GitHub Otomatik Senkronizasyon ve Değişiklik Günlüğü</div>
      <div class="card-box">
        <div class="card-box-header">
          <span>Sızıntısız Otomatik GitHub Senkronizasyonu</span>
          <span class="history-badge ${ghConfigured ? 'latest' : ''}">${escapeHtml(ghBadge)}</span>
        </div>
        <p style="font-size:12px; color:var(--studio-muted); line-height:1.5; margin-bottom:8px;">
          Hassas bilgiler (<code>.env</code>, token, özel anahtar, çerez/oturum) dışındaki tüm açık kaynak proje dosyalarını tarar; <code>DEGISIKLIKLER.md</code> ve 100 KB <code>Arşiv/Değişiklikler/</code> arşivlerinden yalnızca son eşitlenen işaretçiden sonraki kayıtları alıp her güncellenen dosyada sürüm numarası + açıklama görünecek biçimde eşitler.
        </p>
        ${ghRepoMetaHtml}
        ${ghChangelogSummaryHtml}
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="action-btn" id="githubSyncNowBtn" style="flex:1; justify-content:center; padding:9px;" onclick="triggerGithubSyncNow()">
            GitHub ile Şimdi Eşitle
          </button>
          <button type="button" class="btn-sm btn-secondary" id="checkRepoProtectionBtn" onclick="triggerRepoProtectionCheck()" style="padding:8px 10px;">
            Depo Korumasını Denetle
          </button>
          <button type="button" class="btn-sm btn-secondary" onclick="openPublishGuide('github-sync')" style="padding:8px 10px;">
            Kurulum Kılavuzu
          </button>
        </div>
        <div id="repoProtectionStatus" class="son-hal-inline-status" role="status" aria-live="polite" style="display:none; margin-top:6px;"></div>
        <div id="githubSyncStatus" class="${ghStatusClass}" role="status" aria-live="polite">${escapeHtml(ghStatusText)}</div>
      </div>

      <div class="section-title" style="margin-top:16px;">Çok Sayfalı Statik Site Paketi (.zip)</div>
      <div class="card-box">
        <div class="card-box-header">
          <span>${escapeHtml(routeTable.cleanDomain)}</span>
          <span class="history-badge latest">${htmlPages.length} HTML • ${totalFiles} Toplam Dosya</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:6px; font-size:12.5px; color:var(--studio-text);">
          <div>Kök URL: <strong class="studio-mono">${escapeHtml(routeTable.baseUrl)}/</strong></div>
          <div>SEO &amp; Tarama: <strong>HTML5 Semantik • Canonical • OG/Twitter • HTML5 Microdata • Zero-JS • sitemap.xml • robots.txt</strong></div>
          <div>Varlıklar: <strong class="studio-mono">assets/site.css · assets/logo.webp · assets/logo.png · assets/favicon.ico · assets/favicon-*.png · assets/apple-touch-icon.png · assets/og-card.svg</strong></div>
        </div>
      </div>

      <button type="button" class="action-btn primary" id="publishDownloadZipBtn" style="width:100%; justify-content:center; padding:11px; margin-bottom:14px;" onclick="downloadBuiltSiteZip()">
        Siteyi İndir (.zip)
      </button>

      <div class="section-title">Pakette Üretilen Sayfalar (${htmlPages.length})</div>
      <div class="publish-file-list">
        ${htmlPages.map(page => `
          <div class="publish-file-row">
            <span class="publish-file-name" title="${escapeHtml(page.title)}">${escapeHtml(page.filename)}</span>
            <button type="button" class="btn-sm btn-secondary" data-page-id="${escapeHtml(page.id)}" onclick="navigatePreviewPage(this.getAttribute('data-page-id'))">Önizle</button>
          </div>
        `).join('')}
        <div class="publish-file-row">
          <span class="publish-file-name">sitemap.xml</span>
          <span class="dossier-row-badge">XML Sitemap</span>
        </div>
        <div class="publish-file-row">
          <span class="publish-file-name">robots.txt</span>
          <span class="dossier-row-badge">Bot İzni</span>
        </div>
      </div>

      <div class="hint-box" style="margin-top:14px;">
        İndirilen <code>.zip</code> arşivini veya <code>son-hal/</code> çıktısını doğrudan web sunucusu kök dizinine yükleyebilir ya da <code>son-hal/index.html</code> dosyasını tarayıcıda açabilirsiniz. Çıktı <strong>%100 Zero-JS (saf HTML5 + CSS3)</strong> üretilir; izleyici, CDN veya harici bağımlılık içermez.
      </div>
    `;
  }

  KS.exportGlobals({
    renderPublishStagePillsHtml: renderPublishStagePills
  });

  KS.tabs['tab-publish'] = renderPublishTab;
});
