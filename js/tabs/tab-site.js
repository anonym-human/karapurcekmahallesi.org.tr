/**
 * @fileoverview Sol paneldeki "Platform" (`tab-site`) sekmesinin form arayüzünü üretir.
 * Alan adı, başlık, editoryal çerçeve/manifesto, çok sayfalı statik `.html`
 * gezinme etiketleri (`index.html`, `kamusal-dosyalar.html`, `hakkinda.html`),
 * isteğe bağlı SEO meta ayarları ve alt bilgi alanlarını yönetir.
 */
window.KarapurcekStudio.registerModule('tabs/tab-site', function (KS) {
  'use strict';

  const { escapeHtml } = KS.utils;

  /**
   * "Platform" sekmesi HTML'ini döndürür.
   *
   * [TESPİT EDİLEN SÜRÜM: V2.0.0] -> [DÜZELTİLEN SÜRÜM: V3.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Platform sekmesi etiketleri hâlâ 3 ayrı `.html` dosyası (`kamusal-dosyalar.html`, `hakkimda.html`) üretildiğini bildirerek kullanıcıyı yanıltıyordu; ayrıca şablon dizgisi içine gömülen HTML yorumundaki kaçırılmamış ters tırnak `SyntaxError` ile sekmeyi kırabiliyordu.
   * (b) Uygulanan Çözüm: Yorum bloğu şablon dışına taşındı; etiketler ve bilgi kutusu tek `index.html` içindeki 3 ayrık görünüm rotasıyla (`#dosya-masasi`, `#kamusal-dosyalar`, `#hakkimda`) eşitlendi.
   *
   * [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Çok sayfalı `.zip` çıktısına geçildiğinde gezinme etiket açıklamaları tek `index.html` hash rotalarını gösteriyor ve site/arşiv için özelleştirilebilir SEO alanları bulunmuyordu.
   * (b) Uygulanan Çözüm: Sayfa etiketleri `index.html`, `kamusal-dosyalar.html`, `hakkimda.html` ile güncellendi ve isteğe bağlı `<details class="seo-details">` SEO meta alanları eklendi.
   * @returns {string} Sekme içeriği HTML metni
   */
  function renderSiteTab() {
    const site = KS.state.site;
    const logoPreviewUri = (KS.assets && KS.assets.LOGO_PNG_DATA_URI)
      ? KS.assets.LOGO_PNG_DATA_URI
      : 'assets/logo.png';
    return `
      <div class="section-title">Platform Kimliği &amp; Alan Adı</div>
      <div class="studio-logo-preview" id="studioLogoPreview">
        <img class="studio-logo-preview-img" src="${escapeHtml(logoPreviewUri)}" alt="Karapürçek Mahallesi sınır çizgisi ve büyüteç logosu" width="52" height="52">
        <div class="studio-logo-preview-meta">
          <strong>Aktif Site Logosu &amp; Favicon (assets/logo.png · assets/logo.webp · assets/favicon.ico)</strong>
          <span>değerliler/Karapürçek.webp tabanlı uyarlanmış amblem — favicon, üst/alt bilgi, Open Graph kartı ve Microdata çıktısında aktif.</span>
        </div>
      </div>
      <div id="editorOpenRecordSummary" class="editor-summary-card" aria-live="polite">
        ${typeof KS.utils.renderEditorOpenRecordSummaryHtml === 'function' ? KS.utils.renderEditorOpenRecordSummaryHtml(KS.state) : ''}
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="siteDomainInput">Alan Adı (Canonical &amp; Sitemap)</label>
          <input type="text" id="siteDomainInput" class="form-input studio-mono" value="${escapeHtml(site.domain)}" oninput="updateState('site.domain', this.value)">
        </div>
        <div class="form-group">
          <label class="form-label" for="siteBrandInput">Üst Logo / Marka Adı</label>
          <input type="text" id="siteBrandInput" class="form-input" value="${escapeHtml(site.brandName)}" oninput="updateState('site.brandName', this.value)">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label" for="siteTitleInput">Ana Sayfa Sekme Başlığı (&lt;title&gt; — index.html)</label>
        <input type="text" id="siteTitleInput" class="form-input" placeholder="Karapürçek Mahallesi" value="${escapeHtml(site.title)}" oninput="updateState('site.title', this.value)">
      </div>
      <div class="form-group">
        <label class="form-label" for="siteTaglineInput">Platform Alt Başlığı</label>
        <input type="text" id="siteTaglineInput" class="form-input" value="${escapeHtml(site.brandTagline)}" oninput="updateState('site.brandTagline', this.value)">
      </div>

      <div class="section-title" style="margin-top:16px;">Editoryal Çerçeve &amp; Dosya Masası</div>
      <div class="form-group">
        <label class="form-label" for="heroEyebrowInput">Üst Etiket</label>
        <input type="text" id="heroEyebrowInput" class="form-input" value="${escapeHtml(site.heroEyebrow)}" oninput="updateState('site.heroEyebrow', this.value)">
      </div>
      <div class="form-group">
        <label class="form-label" for="heroTitleInput">Ana Sayfa Başlığı (H1)</label>
        <input type="text" id="heroTitleInput" class="form-input" value="${escapeHtml(site.heroTitle)}" oninput="updateState('site.heroTitle', this.value)">
      </div>
      <div class="form-group">
        <label class="form-label" for="heroLeadInput">Kurumsal Değer Çerçevesi / Özet</label>
        <textarea id="heroLeadInput" class="form-textarea" oninput="updateState('site.heroLead', this.value)">${escapeHtml(site.heroLead)}</textarea>
      </div>
      <div class="form-group">
        <label class="form-label" for="manifestoInput">Yaşayan Dosya İlke Notu</label>
        <textarea id="manifestoInput" class="form-textarea" oninput="updateState('site.manifesto', this.value)">${escapeHtml(site.manifesto)}</textarea>
      </div>

      <div class="section-title" style="margin-top:16px;">Çok Sayfalı Menü Etiketleri &amp; Alt Bilgi</div>
      <div class="hint-box">
        Her menü bağlantısı kendi bağımsız HTML5 belgesini açar: <code>index.html</code>, <code>kamusal-dosyalar.html</code>, <code>yurttas-etkinlikleri.html</code>, <code>haberler.html</code>, <code>hakkinda.html</code> ve <code>iletisim.html</code>.
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="navOverviewInput">1. Sayfa (index.html)</label>
          <input type="text" id="navOverviewInput" class="form-input" value="${escapeHtml(site.navOverviewLabel)}" oninput="updateState('site.navOverviewLabel', this.value)">
        </div>
        <div class="form-group">
          <label class="form-label" for="navDossiersInput">2. Sayfa (kamusal-dosyalar.html)</label>
          <input type="text" id="navDossiersInput" class="form-input" value="${escapeHtml(site.navDossiersLabel)}" oninput="updateState('site.navDossiersLabel', this.value)">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="navActivitiesInput">3. Sayfa (yurttas-etkinlikleri.html)</label>
          <input type="text" id="navActivitiesInput" class="form-input" value="${escapeHtml(site.navActivitiesLabel || 'Etkinlikler')}" oninput="updateState('site.navActivitiesLabel', this.value)">
        </div>
        <div class="form-group">
          <label class="form-label" for="navNewsInput">4. Sayfa (haberler.html)</label>
          <input type="text" id="navNewsInput" class="form-input" value="${escapeHtml(site.navNewsLabel || 'Haberler')}" oninput="updateState('site.navNewsLabel', this.value)">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label" for="navAboutInput">5. Sayfa (hakkinda.html)</label>
          <input type="text" id="navAboutInput" class="form-input" value="${escapeHtml(site.navAboutLabel)}" oninput="updateState('site.navAboutLabel', this.value)">
        </div>
        <div class="form-group">
          <label class="form-label" for="navContactInput">6. Sayfa (iletisim.html)</label>
          <input type="text" id="navContactInput" class="form-input" value="${escapeHtml(site.navContactLabel || 'İletişim')}" oninput="updateState('site.navContactLabel', this.value)">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label" for="footerNoteInput">Alt Bilgi Notu</label>
        <input type="text" id="footerNoteInput" class="form-input" value="${escapeHtml(site.footerNote)}" oninput="updateState('site.footerNote', this.value)">
      </div>
      <div class="form-group">
        <label class="form-label" for="licenseNoteInput">Doğrulama ve Yayın İlkesi Notu</label>
        <input type="text" id="licenseNoteInput" class="form-input" value="${escapeHtml(site.licenseNote)}" oninput="updateState('site.licenseNote', this.value)">
      </div>

      <details class="seo-details">
        <summary>SEO Meta &amp; Yerel Coğrafya Ayarları (Çoklu Alan Adı / Çatallama)</summary>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="siteGeoPlaceInput">Mahalle / Yer Adı (Geo Place)</label>
            <input type="text" id="siteGeoPlaceInput" class="form-input" placeholder="Karapürçek Mahallesi" value="${escapeHtml(site.geoPlaceName || '')}" oninput="updateState('site.geoPlaceName', this.value)">
          </div>
          <div class="form-group">
            <label class="form-label" for="siteGeoDistrictInput">İlçe</label>
            <input type="text" id="siteGeoDistrictInput" class="form-input" placeholder="Altındağ" value="${escapeHtml(site.geoDistrict || '')}" oninput="updateState('site.geoDistrict', this.value)">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="siteGeoCityInput">İl / Şehir</label>
            <input type="text" id="siteGeoCityInput" class="form-input" placeholder="Ankara" value="${escapeHtml(site.geoCity || '')}" oninput="updateState('site.geoCity', this.value)">
          </div>
          <div class="form-group">
            <label class="form-label" for="siteGeoCountryInput">Ülke</label>
            <input type="text" id="siteGeoCountryInput" class="form-input" placeholder="Türkiye" value="${escapeHtml(site.geoCountry || '')}" oninput="updateState('site.geoCountry', this.value)">
          </div>
          <div class="form-group" style="max-width:96px;">
            <label class="form-label" for="siteGeoCodeInput">Kod</label>
            <input type="text" id="siteGeoCodeInput" class="form-input studio-mono" maxlength="2" placeholder="TR" value="${escapeHtml(site.geoCountryCode || '')}" oninput="updateState('site.geoCountryCode', this.value.toUpperCase())">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="siteSeoDescInput">Ana Sayfa Meta Açıklaması (index.html)</label>
          <textarea id="siteSeoDescInput" class="form-textarea" style="min-height:68px;" placeholder="Boş bırakılırsa kurumsal özet metninden otomatik üretilir." oninput="updateState('site.seoDescription', this.value)">${escapeHtml(site.seoDescription || '')}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label" for="dossiersSeoTitleInput">Kamusal Dosyalar SEO Başlığı (kamusal-dosyalar.html)</label>
          <input type="text" id="dossiersSeoTitleInput" class="form-input" placeholder="Boş bırakılırsa otomatik üretilir." value="${escapeHtml(site.dossiersSeoTitle || '')}" oninput="updateState('site.dossiersSeoTitle', this.value)">
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="dossiersSeoDescInput">Kamusal Dosyalar Meta Açıklaması</label>
          <textarea id="dossiersSeoDescInput" class="form-textarea" style="min-height:68px;" placeholder="Boş bırakılırsa dosya sayısına göre otomatik üretilir." oninput="updateState('site.dossiersSeoDescription', this.value)">${escapeHtml(site.dossiersSeoDescription || '')}</textarea>
        </div>
      </details>
    `;
  }

  KS.tabs['tab-site'] = renderSiteTab;
});
