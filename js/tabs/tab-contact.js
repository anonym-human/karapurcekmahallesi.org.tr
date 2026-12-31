/**
 * @fileoverview Sol paneldeki "İletişim" (`tab-contact`) sekmesinin form arayüzünü üretir.
 * Bağımsız `iletisim.html` sayfasındaki WhatsApp, Telegram, Signal ve doğrudan e-posta
 * (`mailto:`) kanallarını, yurttaş başvuru kapsam maddelerini, şeffaflık/gizlilik
 * ilkelerini ve isteğe bağlı SEO meta alanlarını yönetir.
 */
window.KarapurcekStudio.registerModule('tabs/tab-contact', function (KS) {
  'use strict';

  const { escapeHtml, sanitizeEmailAddress, normalizeContactPhone } = KS.utils;

  function ensureContactState() {
    if (!KS.state.contact || typeof KS.state.contact !== 'object' || Array.isArray(KS.state.contact)) {
      KS.state.contact = JSON.parse(JSON.stringify(KS.assets.DEFAULT_STATE.contact));
    }
    return KS.state.contact;
  }

  /**
   * `iletisim.html` sayfasındaki telefon ve mesajlaşma kanallarını (WhatsApp, Telegram,
   * Signal ve `itemprop="telephone"` Microdata) tek bir anahtarla etkinleştirip devre dışı
   * bırakır; kayıtlı telefon numarasını kaybetmeden canlı önizlemeyi ve statik çıktıyı günceller.
   */
  function toggleContactPhoneSection() {
    const contact = ensureContactState();
    const nextEnabled = contact.phoneEnabled !== true;
    contact.phoneEnabled = nextEnabled;
    KS.api.persistState(true);
    KS.api.renderTabContent();
    KS.api.updateLivePreview();
    if (KS.utils && typeof KS.utils.showToast === 'function') {
      KS.utils.showToast(
        nextEnabled
          ? 'Telefon ve mesajlaşma kanalları etkinleştirildi.'
          : 'Telefon ve mesajlaşma kanalları devre dışı bırakıldı.'
      );
    }
  }

  /**
   * İletişim telefon numarasını günceller, standart `wa.me` / `t.me` / `signal.me` önizleme
   * bilgisini senkronize eder ve canlı önizlemeyi yeniler.
   * @param {string} rawPhone - Kullanıcının girdiği telefon metni
   */
  function updateContactPhone(rawPhone) {
    const contact = ensureContactState();
    const cleaned = String(rawPhone || '').trim();
    const digits = cleaned.replace(/\D+/g, '');
    const isValid = digits.length >= 10 && digits.length <= 15;
    contact.phoneDisplay = cleaned;

    const errEl = document.getElementById('contactPhoneErr');
    const previewEl = document.getElementById('contactPhoneLinksPreview');
    const resolved = normalizeContactPhone(cleaned, KS.assets.DEFAULT_STATE.contact.phoneDisplay);
    if (errEl) {
      errEl.textContent = (!cleaned || isValid)
        ? ''
        : 'Uluslararası biçimde en az 10 haneli bir numara girin (ör. +90 500 000 00 00); geçersiz değerde varsayılan numara korunur.';
    }
    if (previewEl) {
      previewEl.textContent = `${resolved.whatsappHref}  ·  ${resolved.telegramHref}  ·  ${resolved.signalHref}`;
    }

    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * İletişim e-posta adresini doğrular, kaydeder ve canlı önizlemeyi yeniler.
   * @param {string} rawEmail - Kullanıcının girdiği e-posta metni
   */
  function updateContactEmail(rawEmail) {
    const contact = ensureContactState();
    const cleaned = String(rawEmail || '').trim();
    const safeEmail = sanitizeEmailAddress(cleaned, '');
    contact.email = cleaned;

    const errEl = document.getElementById('contactEmailErr');
    if (errEl) {
      errEl.textContent = (!cleaned || safeEmail)
        ? ''
        : 'Geçerli bir e-posta adresi girin (ör. iletisim@karapurcekmahallesi.org.tr); geçersiz değerde varsayılan adres kullanılır.';
    }

    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * Satır satır girilen liste alanlarını (`purposeItems` veya `privacyPrinciples`)
   * dizi olarak günceller ve canlı önizlemeyi yeniler.
   * @param {'purposeItems'|'privacyPrinciples'} fieldKey - Liste alanı anahtarı
   * @param {string} rawText - Satır sonuyla ayrılmış metin
   */
  function updateContactListField(fieldKey, rawText) {
    if (fieldKey !== 'purposeItems' && fieldKey !== 'privacyPrinciples') return;
    const contact = ensureContactState();
    contact[fieldKey] = String(rawText || '')
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(line => line.replace(/^\s*[-•*]\s*/, '').trim())
      .filter(Boolean);
    KS.api.persistState(true);
    (KS.api.scheduleLivePreview || KS.api.updateLivePreview)();
  }

  /**
   * "İletişim" sekmesi HTML'ini üretir.
   * @returns {string} Sekme içeriği HTML metni
   */
  function renderContactTab() {
    const defContact = (KS.assets.DEFAULT_STATE && KS.assets.DEFAULT_STATE.contact) || {};
    const contact = (KS.state && KS.state.contact && typeof KS.state.contact === 'object')
      ? KS.state.contact
      : defContact;

    const phoneEnabled = contact.phoneEnabled === true;
    const rawPhone = String(contact.phoneDisplay || '').trim();
    const phoneDigits = rawPhone.replace(/\D+/g, '');
    const phoneValid = !rawPhone || (phoneDigits.length >= 10 && phoneDigits.length <= 15);
    const resolvedPhone = normalizeContactPhone(rawPhone || defContact.phoneDisplay, defContact.phoneDisplay);

    const rawEmail = String(contact.email || '').trim();
    const emailValid = !rawEmail || Boolean(sanitizeEmailAddress(rawEmail, ''));

    const purposeText = Array.isArray(contact.purposeItems) ? contact.purposeItems.join('\n') : '';
    const privacyText = Array.isArray(contact.privacyPrinciples) ? contact.privacyPrinciples.join('\n') : '';

    return `
      <div class="section-title">İletişim Sayfası &amp; Doğrudan Kanallar</div>
      <div class="hint-box">
        Bu içerik bağımsız <code>iletisim.html</code> sayfasında <strong>%100 Zero-JS</strong> olarak üretilir. Doğrudan e-posta (<code>mailto:</code>) ile isteğe bağlı telefon/mesajlaşma kanalları izleyici veya üçüncü taraf form betiği olmadan çalışır.
      </div>

      <div class="form-group">
        <label class="form-label" for="contactTitleInput">Sayfa Başlığı (H1)</label>
        <input type="text" id="contactTitleInput" class="form-input" value="${escapeHtml(contact.sectionTitle || 'İletişim')}" oninput="updateState('contact.sectionTitle', this.value)">
      </div>
      <div class="form-group">
        <label class="form-label" for="contactLeadInput">Sayfa Giriş Çağrısı</label>
        <textarea id="contactLeadInput" class="form-textarea" oninput="updateState('contact.lead', this.value)">${escapeHtml(contact.lead || '')}</textarea>
      </div>

      <div class="card-box ecosystem-toggle-card">
        <div class="ecosystem-toggle-row">
          <div class="ecosystem-toggle-copy">
            <strong id="contactPhoneToggleLabel">Telefon &amp; Mesajlaşma Kanalları (WhatsApp, Telegram, Signal)</strong>
            <span>${phoneEnabled ? 'Etkin — iletisim.html sayfasında WhatsApp, Telegram, Signal kartları ve telephone Microdata yer alır.' : 'Devre dışı — iletisim.html çıktısından ve Microdata’dan telefonla ilgili tüm öğeler tamamen hariç tutulur; kayıtlı numaranız korunur.'}</span>
          </div>
          <button type="button" role="switch" aria-checked="${phoneEnabled ? 'true' : 'false'}" aria-labelledby="contactPhoneToggleLabel" id="contactPhoneToggleBtn" class="studio-switch-btn${phoneEnabled ? ' is-on' : ''}" onclick="toggleContactPhoneSection()">
            <span class="studio-switch-track" aria-hidden="true"><span class="studio-switch-thumb"></span></span>
            <span class="studio-switch-text">${phoneEnabled ? 'Etkin' : 'Devre Dışı'}</span>
          </button>
        </div>
      </div>

      <fieldset class="ecosystem-fieldset${phoneEnabled ? '' : ' is-disabled'}"${phoneEnabled ? '' : ' disabled'}>
      <div class="card-box">
        <div class="card-box-header">
          <span>WhatsApp, Telegram &amp; Signal Hattı</span>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="contactPhoneInput">Mesajlaşma Numarası (WhatsApp, Telegram, Signal)</label>
          <input type="tel" id="contactPhoneInput" class="form-input studio-mono" placeholder="+90 500 000 00 00" value="${escapeHtml(contact.phoneDisplay || '')}" oninput="updateContactPhone(this.value)">
          <div id="contactPhoneErr" class="studio-field-error">${phoneValid ? '' : 'Uluslararası biçimde en az 10 haneli bir numara girin (ör. +90 500 000 00 00); geçersiz değerde varsayılan numara korunur.'}</div>
          <div id="contactPhoneLinksPreview" class="studio-mono" style="font-size:11px; color:var(--studio-muted); margin-top:5px; line-height:1.45; overflow-wrap:anywhere;">
            ${escapeHtml(`${resolvedPhone.whatsappHref}  ·  ${resolvedPhone.telegramHref}  ·  ${resolvedPhone.signalHref}`)}
          </div>
        </div>
      </div>
      </fieldset>

      <div class="card-box">
        <div class="card-box-header">
          <span>E-Posta</span>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="contactEmailInput">E-posta Adresi</label>
          <input type="email" id="contactEmailInput" class="form-input studio-mono" placeholder="iletisim@karapurcekmahallesi.org.tr" value="${escapeHtml(contact.email || '')}" oninput="updateContactEmail(this.value)">
          <div id="contactEmailErr" class="studio-field-error">${emailValid ? '' : 'Geçerli bir e-posta adresi girin (ör. iletisim@karapurcekmahallesi.org.tr); geçersiz değerde varsayılan adres kullanılır.'}</div>
        </div>
      </div>

      <div class="card-box">
        <div class="card-box-header">
          <span>Yurttaş Rehberi &amp; Gözetimsizlik İlkeleri</span>
        </div>
        <div class="form-group">
          <label class="form-label" for="contactScopeNoteInput">İzleyicisiz / Açık Bağlantı Notu</label>
          <textarea id="contactScopeNoteInput" class="form-textarea" style="min-height:66px;" oninput="updateState('contact.scopeNote', this.value)">${escapeHtml(contact.scopeNote || '')}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label" for="contactPurposeItemsInput">Hangi Konularda Ulaşabilirsiniz? (Her satır 1 madde)</label>
          <textarea id="contactPurposeItemsInput" class="form-textarea" style="min-height:92px;" oninput="updateContactListField('purposeItems', this.value)">${escapeHtml(purposeText)}</textarea>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="contactPrivacyItemsInput">Şeffaflık ve Gizlilik İlkeleri (Her satır 1 madde)</label>
          <textarea id="contactPrivacyItemsInput" class="form-textarea" style="min-height:84px;" oninput="updateContactListField('privacyPrinciples', this.value)">${escapeHtml(privacyText)}</textarea>
        </div>
      </div>

      <details class="seo-details">
        <summary>SEO Meta Ayarları (iletisim.html — İsteğe Bağlı)</summary>
        <div class="form-group">
          <label class="form-label" for="contactSeoTitleInput">Sayfa SEO Başlığı (&lt;title&gt;)</label>
          <input type="text" id="contactSeoTitleInput" class="form-input" placeholder="Boş bırakılırsa: İletişim | Karapürçek Mahallesi" value="${escapeHtml(contact.seoTitle || '')}" oninput="updateState('contact.seoTitle', this.value)">
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="contactSeoDescInput">Meta Açıklaması</label>
          <textarea id="contactSeoDescInput" class="form-textarea" style="min-height:66px;" placeholder="Boş bırakılırsa otomatik tam cümleli yerel açıklama üretilir." oninput="updateState('contact.seoDescription', this.value)">${escapeHtml(contact.seoDescription || '')}</textarea>
        </div>
      </details>
    `;
  }

  KS.tabs['tab-contact'] = renderContactTab;
  KS.exportGlobals({ toggleContactPhoneSection, updateContactPhone, updateContactEmail, updateContactListField });
});
