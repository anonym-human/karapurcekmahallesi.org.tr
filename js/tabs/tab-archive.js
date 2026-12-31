/**
 * @fileoverview Sol paneldeki "Kayıt & Yedek" (`tab-archive`) sekmesini üretir.
 * `kayıtlar/` klasör bağlantısını, hafif JSON anlık kaydı, Geçmiş Kayıtlar modalını,
 * taşınabilir JSON yedekleme/geri yükleme ve varsayılana sıfırlamayı yönetir.
 */
window.KarapurcekStudio.registerModule('tabs/tab-archive', function (KS) {
  'use strict';

  const { escapeHtml } = KS.utils;

  /**
   * "Kayıt & Yedek" sekmesi HTML'ini üretir.
   * @returns {string} Sekme içeriği HTML metni
   */
  function renderArchiveTab() {
    const p = KS.persistence;
    const supportsDir = KS.config.supportsDirectoryPicker;
    const dirHandle = p.savesDirHandle;

    let dirInfoHtml = '';
    if (p.serverSavesAvailable) {
      dirInfoHtml = `<div class="hint-box">
        <strong>Sunucu Klasör Kaydı Aktif:</strong> Yerel servis (<code>/api/saves</code>) üzerinden <strong>Editörü Kaydet</strong> dediğinizde verileriniz doğrudan <code>kayıtlar/</code> klasörüne hafif <code>.json</code> dosyası olarak kaydedilir ve açılışta en son kayıt otomatik yüklenir.
      </div>`;
    } else if (supportsDir) {
      dirInfoHtml = `<div class="hint-box">
        <strong><code>kayıtlar/</code> Klasörüne Hafif JSON Kayıt:</strong> <em>kayıtlar/ Klasörü Seç</em> ile proje içindeki <code>kayıtlar/</code> klasörünü bir kez seçtiğinizde tüm <strong>Editörü Kaydet (Ctrl+S)</strong> işlemleri doğrudan bu klasöre zaman damgalı <code>.json</code> olarak yazılır.<br>
        <strong>Bağlı Klasör:</strong> <code>${dirHandle ? escapeHtml(dirHandle.name + '/') : 'Henüz bağlı değil'}</code>
        ${dirHandle && !p.savesDirPermissionGranted ? ' <span style="color:var(--studio-amber-ink);">(İzin yenilemesi bekleniyor)</span>' : ''}
      </div>`;
    } else {
      dirInfoHtml = `<div class="hint-box">
        <strong>Tarayıcı İçi Geçmiş &amp; Hafif JSON Kayıt:</strong> Bu tarayıcıda <code>showDirectoryPicker</code> kullanılmadığı için kayıtlar tarayıcı içi geçmişe (<strong>Geçmiş Kayıtlar</strong>) eklenir ve hafif <code>.json</code> dosyası indirilir. Doğrudan klasöre yazım için <code>python3 baslat.py</code> çalıştırabilirsiniz.
      </div>`;
    }

    return `
      <div class="section-title">kayıtlar/ Klasörü &amp; Hafif JSON Kayıt</div>
      ${dirInfoHtml}

      ${supportsDir && !p.serverSavesAvailable ? `
        <div class="form-row" style="margin-bottom:10px;">
          <button type="button" class="action-btn linked" style="flex:1;justify-content:center;" onclick="linkSavesDirectory(true)">kayıtlar/ Klasörü Seç / Değiştir</button>
          ${dirHandle ? `<button type="button" class="action-btn" style="flex:1;justify-content:center;" onclick="unlinkSavesDirectory()">Bağlantıyı Kes</button>` : ''}
        </div>
      ` : (!p.serverSavesAvailable ? `
        <div style="margin-bottom:10px;">
          <button type="button" class="action-btn linked" style="width:100%;justify-content:center;" onclick="linkSavesDirectory(false)">kayıtlar/ Klasöründen Kayıtları İçeri Aktar</button>
        </div>
      ` : '')}

      <div class="form-row" style="margin-bottom:10px;">
        <button type="button" class="action-btn amber" style="flex:1;justify-content:center;" onclick="saveEditorSnapshot()">Editörü Kaydet (Ctrl+S)</button>
        <button type="button" class="action-btn" style="flex:1;justify-content:center;" onclick="openSavesHistoryModal()">Geçmiş Kayıtlar</button>
      </div>

      <div class="section-title" style="margin-top:18px;">Tam JSON Yedek &amp; Sıfırlama</div>
      <div class="form-row" style="margin-bottom:12px;">
        <button type="button" class="action-btn" style="flex:1;justify-content:center;" onclick="exportJsonBackup()">JSON Yedek İndir</button>
        <button type="button" class="action-btn" style="flex:1;justify-content:center;" onclick="document.getElementById('importFile').click()">JSON Yedek Yükle</button>
        <input type="file" id="importFile" style="display:none" accept=".json,application/json" onchange="importJsonBackup(event)">
      </div>

      <button type="button" class="btn-sm btn-danger" style="width:100%; padding:10px;" onclick="resetStateToDefault()">Varsayılan Karapürçek Verilerine Sıfırla</button>
    `;
  }

  KS.tabs['tab-archive'] = renderArchiveTab;
});
