/**
 * @fileoverview Hazır dilekçe alt sayfaları (`hazir-dilekce-*.html`) için:
 * 1) Seçim kipi açıklamasının hemen altında yer alan kalıcı, yüksek kontrastlı
 *    "OPSİYONEL KİŞİSEL DENEYİM" uyarı kutusunu (`.petition-personal-warning`),
 * 2) Üretilen statik sitede %100 Zero-JS kuralını koruyarak kullanıcının dilekçeyi
 *    kopyalamak üzere odaklandığı/tıkladığı/seçim kipiyle etkileşime geçtiği anda
 *    CLS yaratmadan öne çıkan saf CSS3 hatırlatma kutucuğunu (`.petition-copy-reminder`)
 *    ve bu bileşenlerin izole CSS3 kurallarını üretir.
 *
 * ÖNEMLİ PARSER KURALI: Bu dosyadaki ters tırnaklı şablon dizgileri içinde
 * asla kaçırılmamış ters tırnak (backtick) veya ham kapanış script etiketi kullanmayın.
 */
window.KarapurcekStudio.registerModule('generator/petition-warning', function (KS) {
  'use strict';

  const { escapeHtml } = KS.utils;

  /* [TESPİT EDİLEN SÜRÜM: V9.30.0] -> [DÜZELTİLEN SÜRÜM: V9.30.1]
   * [HATA NEDENİ] Kalıcı uyarı kutusu (`.petition-personal-warning`) ve etkileşimli hatırlatma
   * kutucuğu (`.petition-copy-reminder`) `user-select: none` (ve kutucuk gövdesinde `pointer-events: none`)
   * taşıdığından ziyaretçiler kutucuklardaki uyarı metinlerini seçemiyordu; ayrıca ilk cümlede
   * "doldurmayı" yerine "düzenlemeyi" ifadesi gerekiyordu.
   * [ÇÖZÜM VE ÖNLEM] Uyarı metni "kısmını düzenlemeyi unutmayın!" olarak güncellendi; her iki
   * kutucuk metni `user-select: text` ve `cursor: text` ile serbest seçime açıldı, `.petition-copy-reminder`
   * görünürken `pointer-events: auto` + `tabindex="-1"` (`:focus`/`:focus-within`) ile seçim sırasında
   * kapanmadan kopyalanabilir hâle getirildi (`Kapat ×` düğmesi ve dekoratif ikon `user-select: none` korundu). */
  const PETITION_PERSONAL_EXP_LABEL = 'OPSİYONEL KİŞİSEL DENEYİM';
  const PETITION_PERSONAL_EXP_SUFFIX = ' kısmını düzenlemeyi unutmayın! Eğer bu kısmı doldurmayı tercih etmiyorsanız dilekçenizi gönderirken dilekçeden bu kısmı silmeniz önerilir.';
  const PETITION_PERSONAL_WARNING_TEXT = PETITION_PERSONAL_EXP_LABEL + PETITION_PERSONAL_EXP_SUFFIX;

  /**
   * Kardeş seçiciler (`for`/`id`) için güvenli ASCII kontrol anahtarı üretir.
   * @param {string} rawKey - Ham sayfa/dilekçe anahtarı
   * @returns {string} Temizlenmiş kimlik eki
   */
  function normalizeControlKey(rawKey) {
    return String(rawKey || 'dilekce')
      .replace(/[^a-z0-9_-]+/gi, '-')
      .replace(/^-+|-+$/g, '') || 'dilekce';
  }

  /**
   * Zorunlu uyarı metnini birebir koruyarak "OPSİYONEL KİŞİSEL DENEYİM" ifadesini
   * semantik `<strong>` vurgusuyla döndürür (`textContent` tam metinle birebir eşittir).
   * @returns {string} Kaçışlanmış satır içi HTML metni
   */
  function buildWarningParagraphInnerHtml() {
    return `<strong>${escapeHtml(PETITION_PERSONAL_EXP_LABEL)}</strong>${escapeHtml(PETITION_PERSONAL_EXP_SUFFIX)}`;
  }

  /**
   * Hazır dilekçe sayfalarında seçim kipi açıklamasının (`.petition-copy-guides`)
   * hemen altına ve `<pre class="petition-draft-box">` dışına konumlanan kalıcı,
   * yüksek kontrastlı ve metni serbestçe seçilebilen (`user-select: text`) uyarı kutusunu üretir.
   * Başlık hiyerarşisini (`h1`–`h6`) bozmamak için başlık etiketi yerine `<span>` kullanır.
   * @returns {string} Kalıcı uyarı kutusu HTML işaretlemesi
   */
  function buildPetitionPersonalWarningHtml() {
    return `<div class="petition-personal-warning" role="note" aria-label="Opsiyonel kişisel deneyim hatırlatması">
                <span class="petition-personal-warning-icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></span>
                <div class="petition-personal-warning-body">
                  <span class="petition-personal-warning-badge">Göndermeden Önce Dikkat</span>
                  <p class="petition-personal-warning-text">${buildWarningParagraphInnerHtml()}</p>
                </div>
              </div>`;
  }

  /**
   * Hazır dilekçe kutusu (`<pre class="petition-draft-box">`) ile aynı kapsayıcıda
   * (`.petition-copy-workspace`), ancak dilekçe metni bloğunun dışında konumlanan
   * saf HTML5 + CSS3 (Zero-JS) kopyalama/seçim etkileşimi hatırlatma kutucuğunu üretir.
   * @param {string} copyControlKey - Dilekçe sayfasına özgü kontrol anahtarı
   * @returns {string} Saf HTML5 kapatma denetimi + hatırlatma kutucuğu işaretlemesi
   */
  function buildPetitionCopyReminderHtml(copyControlKey) {
    const safeKey = normalizeControlKey(copyControlKey);
    const dismissId = `petition-reminder-dismiss-${safeKey}`;
    return `<input type="checkbox" class="sr-only petition-reminder-dismiss" id="${escapeHtml(dismissId)}" aria-label="Kopyalama hatırlatma kutucuğunu kapat">
              <div class="petition-copy-reminder" tabindex="-1" role="note" aria-label="Kopyalama sırasında kişisel deneyim hatırlatması">
                <div class="petition-copy-reminder-head">
                  <span class="petition-copy-reminder-label"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg><span>Kopyalarken Unutmayın</span></span>
                  <label class="petition-copy-reminder-close" for="${escapeHtml(dismissId)}" title="Hatırlatma kutucuğunu kapat">Kapat ×</label>
                </div>
                <p class="petition-copy-reminder-text">${buildWarningParagraphInnerHtml()}</p>
              </div>`;
  }

  /**
   * Hazır dilekçe kalıcı uyarı kutusu ve Zero-JS saf CSS3 kopyalama/seçim
   * hatırlatma kutucuğu için izole stil kurallarını (`assets/site.css` eki) döndürür.
   * @returns {string} Saf CSS3 stil metni
   */
  function buildPetitionWarningCss() {
    return `/* [V9.30.0 -> V9.30.1] Hazir dilekce "OPSIYONEL KISISEL DENEYIM" kalici uyari kutusu ve Zero-JS CSS3 kopyalama hatirlatma kutucugu (metin secilebilirligi acik) */
.petition-personal-warning {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin: 0 0 14px;
  padding: 14px 16px;
  border-radius: var(--radius-sm);
  border: 2px solid var(--tone-warning-border);
  border-left: 6px solid var(--tone-warning-border);
  background: var(--tone-warning-bg);
  color: #4A2802;
  box-shadow: 0 3px 12px rgba(166, 101, 11, 0.14);
  -webkit-user-select: text;
  user-select: text;
}
.petition-personal-warning-icon {
  flex: 0 0 auto;
  width: 32px;
  height: 32px;
  margin-top: 1px;
  border-radius: var(--radius-xs);
  background: #8A4800;
  color: #FFFFFF;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  -webkit-user-select: none;
  user-select: none;
}
.petition-personal-warning-body {
  min-width: 0;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.petition-personal-warning-badge {
  display: inline-block;
  font-size: 0.74rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--tone-warning-text);
  line-height: 1.3;
  -webkit-user-select: text;
  user-select: text;
  cursor: text;
}
.petition-personal-warning-text {
  margin: 0;
  font-size: 0.94rem;
  line-height: 1.56;
  color: #4A2802;
  overflow-wrap: anywhere;
  -webkit-user-select: text;
  user-select: text;
  cursor: text;
}
.petition-personal-warning-text strong {
  font-weight: 800;
  color: #361C00;
  text-decoration: underline;
  text-decoration-color: var(--tone-warning-border);
  text-decoration-thickness: 2px;
  text-underline-offset: 2px;
}
/* [TESPIT EDILEN SURUM: V9.30.1] -> [DUZELTILEN SURUM: V9.30.2]
 * [HATA NEDENI] .sr-only sinifinin position: absolute kurali dilekce kutusunun sonrasindaki
 * .petition-reminder-dismiss onay kutusunu sayfanin en altina yerlestirdiginden, Kapat X
 * tiklandiginda veya Tab ile odaklanildiginda tarayici sayfayi en asagiya kaydiriyordu.
 * [COZUM VE ONLEM] .petition-reminder-dismiss position: fixed; right: 24px; bottom: 24px;
 * ile her kaydirma konumunda gorunur pencere icinde tutularak 0px sayfa kaymasi saglandi. */
.petition-reminder-dismiss {
  position: fixed;
  right: 24px;
  bottom: 24px;
  visibility: hidden;
  transition: visibility 0s linear 0.18s;
}
.petition-copy-reminder {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 150;
  width: min(460px, calc(100vw - 40px));
  max-width: calc(100vw - 24px);
  padding: 14px 16px;
  border-radius: var(--radius-md);
  border: 2px solid #8A4800;
  border-left: 6px solid var(--tyrant-red);
  background: #FFF9EB;
  color: #361C00;
  box-shadow: 0 14px 36px rgba(28, 25, 23, 0.24), 0 0 0 3px rgba(184, 20, 34, 0.16);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateY(14px);
  transition: opacity 0.18s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.18s ease;
  -webkit-user-select: text;
  user-select: text;
}
.petition-copy-reminder:focus {
  outline: none;
}
.petition-copy-reminder:focus-visible {
  outline: 3px solid var(--tyrant-red);
  outline-offset: 2px;
}
.petition-copy-reminder-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 10px;
  margin-bottom: 6px;
}
.petition-copy-reminder-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--tyrant-red-ink);
  line-height: 1.3;
  -webkit-user-select: text;
  user-select: text;
  cursor: text;
}
.petition-copy-reminder-label svg {
  -webkit-user-select: none;
  user-select: none;
}
.petition-copy-reminder-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 30px;
  padding: 3px 10px;
  border-radius: var(--radius-xs);
  border: 1px solid #8A4800;
  background: #FDF0D5;
  color: #4A2802;
  font-size: 0.78rem;
  font-weight: 700;
  line-height: 1.2;
  cursor: pointer;
  pointer-events: none;
  -webkit-user-select: none;
  user-select: none;
  transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}
.petition-copy-reminder-close:hover {
  background: #8A4800;
  border-color: #8A4800;
  color: #FFFFFF;
}
.petition-copy-reminder-text {
  margin: 0;
  font-size: 0.91rem;
  line-height: 1.54;
  color: #361C00;
  overflow-wrap: anywhere;
  -webkit-user-select: text;
  user-select: text;
  cursor: text;
}
.petition-copy-reminder-text strong {
  font-weight: 800;
  color: var(--tyrant-red-ink);
}
.petition-copy-workspace:focus-within > .petition-reminder-dismiss,
.petition-draft-box:focus ~ .petition-reminder-dismiss,
.petition-draft-box:focus-within ~ .petition-reminder-dismiss,
.petition-draft-box:active ~ .petition-reminder-dismiss,
.petition-mode-radio--section:checked ~ .petition-reminder-dismiss,
.petition-mode-radio--free:checked ~ .petition-reminder-dismiss,
.petition-mode-radio:focus ~ .petition-reminder-dismiss,
.petition-reminder-dismiss:focus {
  visibility: visible;
  transition: visibility 0s linear 0s;
}
.petition-draft-box:focus ~ .petition-copy-reminder,
.petition-draft-box:focus-within ~ .petition-copy-reminder,
.petition-draft-box:active ~ .petition-copy-reminder,
.petition-mode-radio--section:checked ~ .petition-copy-reminder,
.petition-mode-radio--free:checked ~ .petition-copy-reminder,
.petition-mode-radio:focus ~ .petition-copy-reminder,
.petition-reminder-dismiss:focus ~ .petition-copy-reminder,
.petition-copy-reminder:focus,
.petition-copy-reminder:focus-within,
.petition-copy-reminder:active {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translateY(0);
}
.petition-draft-box:focus ~ .petition-copy-reminder .petition-copy-reminder-close,
.petition-draft-box:focus-within ~ .petition-copy-reminder .petition-copy-reminder-close,
.petition-draft-box:active ~ .petition-copy-reminder .petition-copy-reminder-close,
.petition-mode-radio--section:checked ~ .petition-copy-reminder .petition-copy-reminder-close,
.petition-mode-radio--free:checked ~ .petition-copy-reminder .petition-copy-reminder-close,
.petition-mode-radio:focus ~ .petition-copy-reminder .petition-copy-reminder-close,
.petition-reminder-dismiss:focus ~ .petition-copy-reminder .petition-copy-reminder-close,
.petition-copy-reminder:focus .petition-copy-reminder-close,
.petition-copy-reminder:focus-within .petition-copy-reminder-close,
.petition-copy-reminder:active .petition-copy-reminder-close {
  pointer-events: auto;
}
.petition-reminder-dismiss:focus-visible ~ .petition-copy-reminder .petition-copy-reminder-close {
  outline: 3px solid var(--tyrant-red);
  outline-offset: 2px;
}
.petition-copy-workspace > .petition-reminder-dismiss:checked {
  visibility: hidden;
  transition: visibility 0s linear 0s;
}
.petition-reminder-dismiss:checked ~ .petition-copy-reminder,
.petition-copy-workspace > .petition-reminder-dismiss:checked ~ .petition-copy-reminder {
  display: none;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateY(14px);
}
.petition-reminder-dismiss:checked ~ .petition-copy-reminder .petition-copy-reminder-close,
.petition-copy-workspace > .petition-reminder-dismiss:checked ~ .petition-copy-reminder .petition-copy-reminder-close {
  pointer-events: none;
}
@media (max-width: 600px) {
  .petition-personal-warning {
    padding: 12px 13px;
    gap: 10px;
  }
  .petition-personal-warning-icon {
    width: 28px;
    height: 28px;
  }
  .petition-personal-warning-text {
    font-size: 0.9rem;
  }
  .petition-copy-reminder {
    left: 10px;
    right: 10px;
    bottom: 10px;
    bottom: max(10px, env(safe-area-inset-bottom));
    width: auto;
    max-width: none;
    padding: 12px 13px;
  }
  .petition-copy-reminder-text {
    font-size: 0.87rem;
    line-height: 1.48;
  }
}
@media (prefers-reduced-motion: reduce) {
  .petition-copy-reminder {
    transform: none;
  }
  .petition-copy-workspace > .petition-reminder-dismiss:checked ~ .petition-copy-reminder {
    transform: none;
  }
}
@media print {
  .petition-personal-warning,
  .petition-copy-reminder,
  .petition-reminder-dismiss {
    display: none !important;
  }
}`;
  }

  KS.generator.PETITION_PERSONAL_WARNING_TEXT = PETITION_PERSONAL_WARNING_TEXT;
  KS.generator.buildPetitionPersonalWarningHtml = buildPetitionPersonalWarningHtml;
  KS.generator.buildPetitionCopyReminderHtml = buildPetitionCopyReminderHtml;
  KS.generator.buildPetitionWarningCss = buildPetitionWarningCss;
});
