/**
 * @fileoverview Sol paneldeki "Görünüm" (`tab-appearance`) sekmesini üretir.
 * Tek açık tema (Açık Matbaa + Dark Reader uyumlu) altında WCAG AA/AAA onaylı
 * editoryal vurgu renk paletini ve okuma ölçeğini yönetir.
 */
window.KarapurcekStudio.registerModule('tabs/tab-appearance', function (KS) {
  'use strict';

  const { escapeHtml } = KS.utils;

  /* [TESPİT EDİLEN SÜRÜM: V2.0.0] -> [DÜZELTİLEN SÜRÜM: V3.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Görünüm sekmesindeki palet ve tema açıklamaları eski soğuk lacivert tasarıma ve 3 ayrı `.html` sayfasına atıf yapıyordu.
   * (b) Uygulanan Çözüm: Yeni sıcak "Açık Matbaa" / "Gece Okuma Odası" temaları ve özgün WCAG AA/AAA vurgu paletleriyle tutarlı, slogansız etiketler güncellendi. */
  /* [TESPİT EDİLEN SÜRÜM: V6.6.1] -> [DÜZELTİLEN SÜRÜM: V7.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Karanlık mod seçenekleri (`setSiteThemeMode`, `setVisitorThemeToggle`) iki kat HTML sayfası (`*-karanlik.html`) üretimine yol açıyor ve bakım/depolama maliyetini büyütüyordu.
   * (b) Uygulanan Çözüm: Tek açık tema mimarisine geçildi; karanlık mod kontrolleri kaldırılarak yalnızca WCAG AA/AAA vurgu paleti, okuma ölçeği ve Dark Reader uyumlu sivil-açık tema bilgilendirmesi bırakıldı. */

  /* [TESPİT EDİLEN SÜRÜM: V7.0.0] -> [DÜZELTİLEN SÜRÜM: V7.1.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Görünüm sekmesi açıklaması editörün de açık temada çalıştığını belirtiyordu; karanlık editör / aydınlık statik site zıt ayrımı anlatılmıyordu.
   * (b) Uygulanan Çözüm: Editörün göz yorgunluğunu azaltan karanlık temada, dışa aktarılan statik sitenin ise tamamen yalıtılmış tek aydınlık (Açık Matbaa) temada üretildiği açıkça belirtildi. */

  /**
   * "Görünüm" sekmesi HTML'ini üretir.
   * @returns {string} Sekme içeriği HTML metni
   */
  function renderAppearanceTab() {
    const theme = KS.state.theme || KS.assets.DEFAULT_STATE.theme;
    const accentOptions = KS.assets.ACCENT_TONE_OPTIONS || [];

    return `
      <div class="section-title">Editör–Site Tema Ayrımı &amp; Erişilebilirlik</div>
      <div class="hint-box">
        <strong>Zıt Tema Ayrımı (Karanlık Editör / Aydınlık Statik Site):</strong> Uzun düzenleme oturumları için editör arayüzü dengeli karanlık temada çalışır. Üretilen ve dışa aktarılan Zero-JS statik site ise editöre zıt biçimde tek yüksek kontrastlı <strong>Açık Matbaa</strong> (<code>color-scheme: light</code>) temasıyla derlenir; editör karanlık teması site çıktısına kesinlikle sızmaz.
      </div>

      <div class="section-title" style="margin-top:16px;">Renk Paleti &amp; Okuma Ölçeği</div>
      <div class="card-box">
        <div class="form-group">
          <label class="form-label" for="accentToneSelect">Editoryal Vurgu Paleti (WCAG AA/AAA)</label>
          <select id="accentToneSelect" class="form-select" onchange="updateState('theme.accentTone', this.value)">
            ${accentOptions.map(opt => `<option value="${escapeHtml(opt.value)}" ${theme.accentTone === opt.value ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label" for="fontScaleSelect">Metin Okuma Boyutu</label>
          <select id="fontScaleSelect" class="form-select" onchange="updateState('theme.fontScale', this.value)">
            <option value="normal" ${theme.fontScale !== 'large' ? 'selected' : ''}>Standart Okuma Ölçeği (16px)</option>
            <option value="large" ${theme.fontScale === 'large' ? 'selected' : ''}>Geniş Okuma Ölçeği (18px)</option>
          </select>
        </div>
      </div>

      <div class="hint-box">
        Tüm renk, yüzey ve durum etiketi değerleri yüksek okunabilirlik (WCAG AA/AAA) ve 64ch satır ergonomisi koruyacak şekilde tek <code>assets/site.css</code> üzerinden sunulur.
      </div>
    `;
  }

  KS.tabs['tab-appearance'] = renderAppearanceTab;
});
