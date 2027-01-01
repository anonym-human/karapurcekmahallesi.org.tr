/**
 * @fileoverview Sol paneldeki "Hakkında" (`tab-about`) sekmesinin form arayüzünü üretir.
 * Bağımsız `hakkinda.html` sayfasında yer alan isteğe bağlı ve birbirinden bağımsız
 * yönetilebilen "İlişkili Diğer Siteler" (`https://sosyalliberal.org.tr`) ve
 * "Hazırlayan Hakkında" (`https://salihberatyercel.info.tr`) harici site bağlantı
 * blokları ile isteğe bağlı SEO meta alanlarını yönetir.
 */
window.KarapurcekStudio.registerModule('tabs/tab-about', function (KS) {
  'use strict';

  const { escapeHtml, sanitizeExternalUrl, sanitizePublicRepoUrl } = KS.utils;

  /**
   * Hakkımda alt bloklarının URL giriş alanlarını `http:` / `https:` açısından doğrular,
   * durumu kaydeder, uyarı metnini günceller ve canlı önizlemeyi yeniler.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: `KS.state.about[blockKey]` alt nesnesi eksikse işlev sessizce erken çıkıp kullanıcı düzenlemesini kaybediyordu; ayrıca ilk çizim ve `oninput` hata mesajları farklıydı.
   * (b) Uygulanan Çözüm: Alt blok eksikse varsayılandan otomatik ilklendirildi ve doğrulama hata metni tutarlı hale getirildi.
   * @param {'relatedSites'|'personalBio'} blockKey - Alt blok anahtarı
   * @param {string} rawUrl - Girilen ham URL
   */
  function updateAboutLinkUrl(blockKey, rawUrl) {
    if (blockKey !== 'relatedSites' && blockKey !== 'personalBio') return;
    if (!KS.state.about || typeof KS.state.about !== 'object' || Array.isArray(KS.state.about)) {
      KS.state.about = JSON.parse(JSON.stringify(KS.assets.DEFAULT_STATE.about));
    }
    if (!KS.state.about[blockKey] || typeof KS.state.about[blockKey] !== 'object' || Array.isArray(KS.state.about[blockKey])) {
      KS.state.about[blockKey] = JSON.parse(JSON.stringify(KS.assets.DEFAULT_STATE.about[blockKey]));
    }
    const block = KS.state.about[blockKey];

    const trimmed = String(rawUrl || '').trim();
    const safeUrl = sanitizeExternalUrl(trimmed, '');
    block.url = trimmed;

    const errEl = document.getElementById('aboutUrlErr_' + blockKey);
    if (errEl) {
      if (!trimmed || safeUrl) {
        errEl.textContent = '';
      } else {
        errEl.textContent = 'Yalnızca http:// veya https:// bağlantıları kabul edilir; tehlikeli veya geçersiz şema çıktıda engellenir.';
      }
    }

    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * "Sitenin Kaynak Kodu" alanındaki herkese açık GitHub depo bağlantısını
   * doğrular (yalnızca kimlik bilgisiz genel `https://` URL'leri kabul eder),
   * kaydeder ve canlı önizlemeyi yeniler.
   * @param {string} rawUrl - Girilen ham depo URL'si
   */
  function updateSourceCodeRepoUrl(rawUrl) {
    if (!KS.state.about || typeof KS.state.about !== 'object' || Array.isArray(KS.state.about)) {
      KS.state.about = JSON.parse(JSON.stringify(KS.assets.DEFAULT_STATE.about));
    }
    if (!KS.state.about.sourceCode || typeof KS.state.about.sourceCode !== 'object' || Array.isArray(KS.state.about.sourceCode)) {
      KS.state.about.sourceCode = JSON.parse(JSON.stringify(KS.assets.DEFAULT_STATE.about.sourceCode));
    }
    const trimmed = String(rawUrl || '').trim();
    const safeUrl = sanitizePublicRepoUrl(trimmed, '');
    KS.state.about.sourceCode.repoUrl = trimmed;

    const errEl = document.getElementById('aboutUrlErr_sourceCode');
    if (errEl) {
      if (!trimmed || safeUrl) {
        errEl.textContent = '';
      } else {
        errEl.textContent = 'Yalnızca kimlik bilgisiz, herkese açık https:// depo bağlantıları (ör. https://github.com/kullanici/depo) kabul edilir; yerel/özel IP veya parola içeren adresler engellenir.';
      }
    }

    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * `hakkinda.html` sayfasındaki iki harici site bağlantısından (`relatedSites` veya
   * `personalBio`) yalnızca seçilenini bağımsız olarak etkinleştirip devre dışı bırakır;
   * diğer sitenin durumunu etkilemeden ve kayıtlı verileri koruyarak canlı önizleme ile
   * statik site çıktısını günceller.
   * @param {'relatedSites'|'personalBio'} blockKey - Bağımsız harici site bloğu anahtarı
   */
  function toggleAboutExternalSite(blockKey) {
    if (blockKey !== 'relatedSites' && blockKey !== 'personalBio') return;
    if (!KS.state.about || typeof KS.state.about !== 'object' || Array.isArray(KS.state.about)) {
      KS.state.about = JSON.parse(JSON.stringify(KS.assets.DEFAULT_STATE.about));
    }
    if (!KS.state.about[blockKey] || typeof KS.state.about[blockKey] !== 'object' || Array.isArray(KS.state.about[blockKey])) {
      KS.state.about[blockKey] = JSON.parse(JSON.stringify(KS.assets.DEFAULT_STATE.about[blockKey]));
    }
    const block = KS.state.about[blockKey];
    const nextEnabled = block.enabled !== true;
    block.enabled = nextEnabled;
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    if (KS.utils && typeof KS.utils.showToast === 'function') {
      const siteLabel = String(block.label || (blockKey === 'relatedSites' ? 'sosyalliberal.org.tr' : 'salihberatyercel.info.tr')).trim();
      KS.utils.showToast(
        nextEnabled
          ? `"${siteLabel}" bağlantısı etkinleştirildi.`
          : `"${siteLabel}" bağlantısı devre dışı bırakıldı.`
      );
    }
  }

  /**
   * "Hakkımda" sekmesi HTML'ini üretir.
   *
   * [TESPİT EDİLEN SÜRÜM: V2.0.0] -> [DÜZELTİLEN SÜRÜM: V3.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Hakkımda sekmesi bilgi notu ayrı bir `hakkimda.html` dosyası üretildiğini belirterek tek `.html` çıktısıyla çelişiyordu; ayrıca ters tırnaklı şablon dizgisi içine gömülen HTML yorumunda kaçırılmamış ters tırnak kullanımı `SyntaxError` ile sekmenin yüklenmesini kırabiliyordu.
   * (b) Uygulanan Çözüm: Yorum bloğu şablon dizgisi dışına alındı ve bilgi metni tek `index.html` içindeki ayrık `#hakkimda` görünüm rotasına güncellendi.
   * @returns {string} Sekme içeriği HTML metni
   */
  function renderAboutTab() {
    const about = KS.state.about || KS.assets.DEFAULT_STATE.about;
    const defSource = (KS.assets.DEFAULT_STATE.about && KS.assets.DEFAULT_STATE.about.sourceCode) || {};
    const srcCode = (about && typeof about.sourceCode === 'object' && about.sourceCode) ? about.sourceCode : defSource;
    const srcUrlValid = !String(srcCode.repoUrl || '').trim() || Boolean(sanitizePublicRepoUrl(srcCode.repoUrl, ''));
    const rel = about.relatedSites || {};
    const bio = about.personalBio || {};
    const relEnabled = rel.enabled === true;
    const bioEnabled = bio.enabled === true;
    const relDisplayLabel = String(rel.label || 'sosyalliberal.org.tr').trim() || 'sosyalliberal.org.tr';
    const bioDisplayLabel = String(bio.label || 'salihberatyercel.info.tr').trim() || 'salihberatyercel.info.tr';
    const relValid = !String(rel.url || '').trim() || Boolean(sanitizeExternalUrl(rel.url, ''));
    const bioValid = !String(bio.url || '').trim() || Boolean(sanitizeExternalUrl(bio.url, ''));

    return `
      <div class="section-title">Hakkında &amp; Bağlantılı Ekosistem</div>
      <div class="hint-box">
        Bu içerik bağımsız <code>hakkinda.html</code> sayfasında sunulur. Dış bağlantılar yalnızca <code>http:</code> / <code>https:</code> protokolüyle ve <code>rel="noopener noreferrer"</code> niteliğiyle derlenir.
      </div>

      <div class="form-group">
        <label class="form-label" for="aboutSectionTitleInput">Sayfa Başlığı (H1)</label>
        <input type="text" id="aboutSectionTitleInput" class="form-input" value="${escapeHtml(about.sectionTitle)}" oninput="updateState('about.sectionTitle', this.value)">
      </div>
      <div class="form-group">
        <label class="form-label" for="aboutPlatformSummaryInput">Platform Hakkında Kısa Tanıtım</label>
        <textarea id="aboutPlatformSummaryInput" class="form-textarea" oninput="updateState('about.platformSummary', this.value)">${escapeHtml(about.platformSummary)}</textarea>
      </div>

      <details class="seo-details" style="margin-bottom:12px;">
        <summary>SEO Meta Ayarları (hakkinda.html — İsteğe Bağlı)</summary>
        <div class="form-group">
          <label class="form-label" for="aboutSeoTitleInput">Sayfa SEO Başlığı (&lt;title&gt;)</label>
          <input type="text" id="aboutSeoTitleInput" class="form-input" placeholder="Boş bırakılırsa: Hakkında | Karapürçek Mahallesi" value="${escapeHtml(about.seoTitle || '')}" oninput="updateState('about.seoTitle', this.value)">
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="aboutSeoDescInput">Meta Açıklaması</label>
          <textarea id="aboutSeoDescInput" class="form-textarea" style="min-height:66px;" placeholder="Boş bırakılırsa platform tanıtımından otomatik üretilir." oninput="updateState('about.seoDescription', this.value)">${escapeHtml(about.seoDescription || '')}</textarea>
        </div>
      </details>

      <div class="card-box">
        <div class="card-box-header">
          <span>Sitenin Kaynak Kodu (Herkese Açık GitHub Deposu)</span>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="sourceCodeTitleInput">Bölüm Başlığı</label>
            <input type="text" id="sourceCodeTitleInput" class="form-input" value="${escapeHtml(srcCode.sectionTitle || defSource.sectionTitle || 'Sitenin Kaynak Kodu')}" oninput="updateState('about.sourceCode.sectionTitle', this.value)">
          </div>
          <div class="form-group">
            <label class="form-label" for="sourceCodeBtnLabelInput">Buton Etiketi</label>
            <input type="text" id="sourceCodeBtnLabelInput" class="form-input" value="${escapeHtml(srcCode.buttonLabel || defSource.buttonLabel || 'GitHub Deposunu İncele')}" oninput="updateState('about.sourceCode.buttonLabel', this.value)">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="sourceCodeRepoUrlInput">Herkese Açık GitHub Repository URL (https://)</label>
          <input type="url" id="sourceCodeRepoUrlInput" class="form-input studio-mono" placeholder="https://github.com/anonym-human/karapurcekmahallesi.org.tr" value="${escapeHtml(srcCode.repoUrl || '')}" oninput="updateSourceCodeRepoUrl(this.value)">
          <div id="aboutUrlErr_sourceCode" class="studio-field-error">${srcUrlValid ? '' : 'Yalnızca kimlik bilgisiz, herkese açık https:// depo bağlantıları (ör. https://github.com/kullanici/depo) kabul edilir; yerel/özel IP veya parola içeren adresler engellenir.'}</div>
          <div style="font-size:11px; color:var(--studio-muted); margin-top:4px; line-height:1.45;">
            Boş bırakılırsa güvenli genel GitHub arama bağlantısı kullanılır. Asla parola, token veya gizli sunucu adresi girmeyin.
          </div>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="sourceCodeDescInput">Bölüm Açıklaması</label>
          <textarea id="sourceCodeDescInput" class="form-textarea" oninput="updateState('about.sourceCode.description', this.value)">${escapeHtml(srcCode.description || defSource.description || '')}</textarea>
        </div>
      </div>

      <div class="card-box ecosystem-toggle-card">
        <div class="ecosystem-toggle-row">
          <div class="ecosystem-toggle-copy">
            <strong id="relatedSitesToggleLabel">${escapeHtml(relDisplayLabel)} Bağlantısı (İlişkili Diğer Siteler)</strong>
            <span>${relEnabled ? 'Etkin — hakkinda.html sayfasında, önizlemede ve Microdata çıktısında yer alır.' : 'Devre dışı — statik site çıktısından ve önizlemeden hariç tutulur; kayıtlı bilgileriniz korunur.'}</span>
          </div>
          <button type="button" role="switch" aria-checked="${relEnabled ? 'true' : 'false'}" aria-labelledby="relatedSitesToggleLabel" id="relatedSitesToggleBtn" data-about-site-block="relatedSites" class="studio-switch-btn${relEnabled ? ' is-on' : ''}" onclick="toggleAboutExternalSite(this.dataset.aboutSiteBlock)">
            <span class="studio-switch-track" aria-hidden="true"><span class="studio-switch-thumb"></span></span>
            <span class="studio-switch-text">${relEnabled ? 'Etkin' : 'Devre Dışı'}</span>
          </button>
        </div>
      </div>

      <fieldset class="ecosystem-fieldset${relEnabled ? '' : ' is-disabled'}"${relEnabled ? '' : ' disabled'}>
      <div class="card-box">
        <div class="card-box-header">
          <span>1. Harici Site: İlişkili Diğer Siteler (${escapeHtml(relDisplayLabel)})</span>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="relTitleInput">Alt Başlık</label>
            <input type="text" id="relTitleInput" class="form-input" value="${escapeHtml(rel.blockTitle)}" oninput="updateState('about.relatedSites.blockTitle', this.value)">
          </div>
          <div class="form-group">
            <label class="form-label" for="relLabelInput">Görünen Alan Adı / Etiket</label>
            <input type="text" id="relLabelInput" class="form-input studio-mono" value="${escapeHtml(rel.label)}" oninput="updateState('about.relatedSites.label', this.value)">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="relUrlInput">Bağlantı Adresi (URL)</label>
          <input type="url" id="relUrlInput" class="form-input studio-mono" value="${escapeHtml(rel.url)}" oninput="updateAboutLinkUrl('relatedSites', this.value)">
          <div id="aboutUrlErr_relatedSites" class="studio-field-error">${relValid ? '' : 'Yalnızca http:// veya https:// bağlantıları kabul edilir; tehlikeli veya geçersiz şema çıktıda engellenir.'}</div>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="relDescInput">Kısa Açıklama (Sosyal Liberal Ekosistem)</label>
          <textarea id="relDescInput" class="form-textarea" oninput="updateState('about.relatedSites.description', this.value)">${escapeHtml(rel.description)}</textarea>
        </div>
      </div>
      </fieldset>

      <div class="card-box ecosystem-toggle-card">
        <div class="ecosystem-toggle-row">
          <div class="ecosystem-toggle-copy">
            <strong id="personalBioToggleLabel">${escapeHtml(bioDisplayLabel)} Bağlantısı (Hazırlayan Hakkında)</strong>
            <span>${bioEnabled ? 'Etkin — hakkinda.html sayfasında, önizlemede ve Microdata çıktısında yer alır.' : 'Devre dışı — statik site çıktısından ve önizlemeden hariç tutulur; kayıtlı bilgileriniz korunur.'}</span>
          </div>
          <button type="button" role="switch" aria-checked="${bioEnabled ? 'true' : 'false'}" aria-labelledby="personalBioToggleLabel" id="personalBioToggleBtn" data-about-site-block="personalBio" class="studio-switch-btn${bioEnabled ? ' is-on' : ''}" onclick="toggleAboutExternalSite(this.dataset.aboutSiteBlock)">
            <span class="studio-switch-track" aria-hidden="true"><span class="studio-switch-thumb"></span></span>
            <span class="studio-switch-text">${bioEnabled ? 'Etkin' : 'Devre Dışı'}</span>
          </button>
        </div>
      </div>

      <fieldset class="ecosystem-fieldset${bioEnabled ? '' : ' is-disabled'}"${bioEnabled ? '' : ' disabled'}>
      <div class="card-box">
        <div class="card-box-header">
          <span>2. Harici Site: Hazırlayan Hakkında (${escapeHtml(bioDisplayLabel)})</span>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="bioTitleInput">Alt Başlık</label>
            <input type="text" id="bioTitleInput" class="form-input" value="${escapeHtml(bio.blockTitle)}" oninput="updateState('about.personalBio.blockTitle', this.value)">
          </div>
          <div class="form-group">
            <label class="form-label" for="bioLabelInput">Görünen Alan Adı / Etiket</label>
            <input type="text" id="bioLabelInput" class="form-input studio-mono" value="${escapeHtml(bio.label)}" oninput="updateState('about.personalBio.label', this.value)">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="bioUrlInput">Bağlantı Adresi (URL)</label>
          <input type="url" id="bioUrlInput" class="form-input studio-mono" value="${escapeHtml(bio.url)}" oninput="updateAboutLinkUrl('personalBio', this.value)">
          <div id="aboutUrlErr_personalBio" class="studio-field-error">${bioValid ? '' : 'Yalnızca http:// veya https:// bağlantıları kabul edilir; tehlikeli veya geçersiz şema çıktıda engellenir.'}</div>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="bioDescInput">Kısa Tanıtım (Yerel İnisiyatif Perspektifi)</label>
          <textarea id="bioDescInput" class="form-textarea" oninput="updateState('about.personalBio.description', this.value)">${escapeHtml(bio.description)}</textarea>
        </div>
      </div>
      </fieldset>
    `;
  }

  KS.tabs['tab-about'] = renderAboutTab;
  KS.exportGlobals({ updateAboutLinkUrl, updateSourceCodeRepoUrl, toggleAboutExternalSite });
});
