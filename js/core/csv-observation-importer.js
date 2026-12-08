/**
 * @fileoverview Yalnızca editör katmanında çalışan çevrimdışı ve açık kaynak
 * RFC-4180 uyumlu CSV/TSV ayrıştırma, sütun eşleştirme ve kişisel veri (PII)
 * filtreleme motoru (`V9.6.0`).
 *
 * Üretilen statik site çıktısına kesinlikle sızmaz; yerel dosya veya yapıştırma
 * ile aktarılan otobüs saha gözlemi satırlarını anonimleştirip HTML-kaçışlı
 * Zero-JS statik derleme için hazırlar.
 */
window.KarapurcekStudio.registerModule('core/csv-observation-importer', function (KS) {
  'use strict';

  const {
    parseTurkishDateToIso,
    getIsoDateString,
    toTrLower
  } = KS.utils;

  /* [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
   * [HATA NEDENİ] Kısa anahtar sözcükler (`ip`, `tc`) düz alt dize (`indexOf`) ile arandığı için "Hat Tipi", "Araç Tipi" veya "Takip" gibi meşru Türkçe sütunlar yanlışlıkla PII sayılarak atlanıyordu.
   * [ÇÖZÜM VE ÖNLEM] Kısa PII belirteçleri (`ip`, `tc`) bağımsız kelime sınırıyla (`PII_EXACT_TOKEN_KEYWORDS`) ayrıldı. */
  const PII_HEADER_KEYWORDS = [
    'e-posta', 'eposta', 'email', 'e-mail', 'mail',
    'telefon', 'tel', 'cep', 'gsm', 'phone', 'numara',
    't.c', 'kimlik', 'tckn', 'adres', 'address',
    'iletisim', 'iletişim', 'soyad', 'imza', 'ip adresi', 'ip_adresi'
  ];
  const PII_EXACT_TOKEN_KEYWORDS = new Set(['ip', 'tc']);

  const TIMESTAMP_HEADER_KEYWORDS = [
    'zaman damgasi', 'zaman damgası', 'timestamp', 'tarih', 'date', 'gun', 'gün', 'olusturulma'
  ];
  const ROUTE_HEADER_KEYWORDS = [
    'hat', 'guzergah', 'güzergah', 'durak', 'istasyon', 'sefer', 'bolge', 'bölge', 'route', 'stop', 'line'
  ];
  const OBSERVATION_HEADER_KEYWORDS = [
    'gozlem', 'gözlem', 'aciklama', 'açıklama', 'not', 'detay', 'yorum', 'mesaj', 'sorun', 'durum', 'observation', 'note', 'comment', 'detail', 'description'
  ];
  const ALIAS_HEADER_KEYWORDS = [
    'rumuz', 'takma ad', 'mahlas', 'kaynak', 'alias', 'nickname', 'source', 'katilimci', 'katılımcı'
  ];

  /**
   * İlk satıra bakarak ayırıcı karakteri (sekme, noktalı virgül veya virgül) otomatik saptar.
   * @param {string} text - Ham tablo metni
   * @returns {string} Ayırıcı karakter
   */
  function detectDelimiter(text) {
    const firstLine = String(text || '').replace(/\r\n/g, '\n').split('\n')[0] || '';
    const tabCount = (firstLine.match(/\t/g) || []).length;
    const semiCount = (firstLine.match(/;/g) || []).length;
    const commaCount = (firstLine.match(/,/g) || []).length;
    if (tabCount >= semiCount && tabCount >= commaCount && tabCount > 0) return '\t';
    if (semiCount > commaCount && semiCount > 0) return ';';
    return ',';
  }

  /**
   * RFC-4180 uyumlu CSV/TSV metnini satır ve hücre dizilerine ayrıştırır.
   * Tırnak içi satır sonlarını ve kaçırılmış çift tırnakları (`""`) destekler.
   * @param {string} rawText - Ham CSV veya TSV metni
   * @param {string} [forcedDelimiter] - İsteğe bağlı sabit ayırıcı
   * @returns {Array<Array<string>>} Hücre matrisi
   */
  function parseDelimitedTable(rawText, forcedDelimiter) {
    const clean = String(rawText || '').replace(/^\uFEFF/, '');
    if (!clean.trim()) return [];
    const delimiter = forcedDelimiter || detectDelimiter(clean);
    const rows = [];
    let currentRow = [];
    let currentCell = '';
    let inQuotes = false;

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const next = clean[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          currentCell += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          currentCell += ch;
        }
        continue;
      }

      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentCell.trim());
        if (currentRow.some(cell => cell !== '')) rows.push(currentRow);
        currentRow = [];
        currentCell = '';
        i += 1;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentCell.trim());
        if (currentRow.some(cell => cell !== '')) rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }

    currentRow.push(currentCell.trim());
    if (currentRow.some(cell => cell !== '')) rows.push(currentRow);
    return rows;
  }

  /**
   * Serbest metin içinde yanlışlıkla paylaşılmış e-posta, telefon veya 11 haneli
   * kimlik numarası varsa kamusal dışa aktarım öncesi maskeleyerek yurttaş mahremiyetini korur.
   * @param {*} rawText - Ham hücre metni
   * @returns {string} Kişisel veriden arındırılmış metin
   */
  function redactInlinePii(rawText) {
    return String(rawText || '')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[e-posta gizlendi]')
      .replace(/(?:\+?90\s*)?(?:0?\s*5\d{2}|0?\s*[2-4]\d{2})[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}/g, '[telefon gizlendi]')
      .replace(/\b\d{11}\b/g, '[numara gizlendi]')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * CSV/TSV zaman damgasını (`GG.AA.YYYY SS:DD`, `MM/DD/YYYY`, `YYYY-MM-DD`)
   * ISO tarihine (`YYYY-AA-GG`) ve isteğe bağlı saate (`SS:DD`) dönüştürür.
   * @param {string} rawTs - Ham zaman damgası
   * @returns {{date: string, time: string}} Normalize edilmiş tarih ve saat
   */
  function parseObservationTimestamp(rawTs) {
    const clean = String(rawTs || '').trim();
    if (!clean) {
      return { date: getIsoDateString(new Date()), time: '' };
    }
    const timeMatch = clean.match(/\b([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?\b/);
    const time = timeMatch
      ? `${String(timeMatch[1]).padStart(2, '0')}:${timeMatch[2]}`
      : '';

    const datePartMatch = clean.match(/^(\d{4}-\d{2}-\d{2}|\d{1,2}[./-]\d{1,2}[./-]\d{4})/);
    if (datePartMatch) {
      const iso = parseTurkishDateToIso(datePartMatch[1]);
      if (iso) return { date: iso, time };
    }
    /* [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
     * [HATA NEDENİ] ABD biçimli (`MM/DD/YYYY`) tarih dalı takvim geçerliliğini doğrulamadığı için `02/31/2026` gibi imkânsız tarihleri `2026-02-31` olarak kabul ediyordu.
     * [ÇÖZÜM VE ÖNLEM] `Date.UTC` ay/gün taşma kontrolü eklenerek yalnız gerçek takvim tarihleri kabul edildi. */
    const slashUsMatch = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (slashUsMatch) {
      const m = parseInt(slashUsMatch[1], 10);
      const d = parseInt(slashUsMatch[2], 10);
      const y = parseInt(slashUsMatch[3], 10);
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 2000 && y <= 2999) {
        const dt = new Date(Date.UTC(y, m - 1, d));
        if (dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d) {
          return {
            date: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
            time
          };
        }
      }
    }
    return { date: getIsoDateString(new Date()), time };
  }

  /**
   * Deterministik satır kimliği üreterek tekrar içe aktarımda aynı gözlem
   * kayıtlarının tutarlı kimlik korumasını sağlar.
   * @param {string} seed - Birleşik satır anahtarı
   * @returns {string} Kararlı kimlik (`obs-...`)
   */
  function hashObservationKey(seed) {
    let h = 2166136261;
    const str = String(seed || '');
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'obs-' + (h >>> 0).toString(36);
  }

  /**
   * Tablo başlık satırını inceleyerek sütun indekslerini bulur; PII sütunlarını
   * (`e-posta`, `telefon`, `tc`, `adres` vb.) kesinlikle dışarıda bırakır.
   * @param {Array<string>} headerRow - İlk satır başlıkları
   * @returns {{hasHeader: boolean, tsIdx: number, routeIdx: number, obsIdx: number, aliasIdx: number, skippedPiiHeaders: Array<string>}}
   */
  function detectObservationColumns(headerRow) {
    const headers = Array.isArray(headerRow) ? headerRow : [];
    const normalized = headers.map(h => toTrLower(String(h || '')).replace(/\s+/g, ' ').trim());

    let tsIdx = -1;
    let routeIdx = -1;
    let obsIdx = -1;
    let aliasIdx = -1;
    const skippedPiiHeaders = [];
    const piiIndices = new Set();

    normalized.forEach((h, idx) => {
      if (!h) return;
      const tokens = h.split(/[^a-zçğıöşü0-9]+/i).filter(Boolean);
      const hasTokenPii = tokens.some(tok => PII_EXACT_TOKEN_KEYWORDS.has(tok));
      if (hasTokenPii || PII_HEADER_KEYWORDS.some(kw => h.indexOf(kw) !== -1)) {
        piiIndices.add(idx);
        skippedPiiHeaders.push(headers[idx]);
      }
    });

    normalized.forEach((h, idx) => {
      if (piiIndices.has(idx) || !h) return;
      if (tsIdx === -1 && TIMESTAMP_HEADER_KEYWORDS.some(kw => h.indexOf(kw) !== -1)) {
        tsIdx = idx;
      } else if (routeIdx === -1 && ROUTE_HEADER_KEYWORDS.some(kw => h.indexOf(kw) !== -1)) {
        routeIdx = idx;
      } else if (obsIdx === -1 && OBSERVATION_HEADER_KEYWORDS.some(kw => h.indexOf(kw) !== -1)) {
        obsIdx = idx;
      } else if (aliasIdx === -1 && ALIAS_HEADER_KEYWORDS.some(kw => h.indexOf(kw) !== -1)) {
        aliasIdx = idx;
      }
    });

    const hasHeader = (tsIdx !== -1 || routeIdx !== -1 || obsIdx !== -1 || aliasIdx !== -1 || skippedPiiHeaders.length > 0);

    // Başlık eşleşmediyse pozisyonel yedek (0: tarih, 1: hat/durak, 2: gözlem, 3: rumuz)
    if (!hasHeader && headers.length >= 2) {
      return {
        hasHeader: false,
        tsIdx: headers.length >= 3 ? 0 : -1,
        routeIdx: headers.length >= 3 ? 1 : 0,
        obsIdx: headers.length >= 3 ? 2 : 1,
        aliasIdx: headers.length >= 4 ? 3 : -1,
        skippedPiiHeaders: []
      };
    }

    // Gözlem sütunu bulunamadıysa PII olmayan ilk uygun metin sütununu seç
    if (obsIdx === -1) {
      for (let i = 0; i < headers.length; i++) {
        if (!piiIndices.has(i) && i !== tsIdx && i !== routeIdx && i !== aliasIdx) {
          obsIdx = i;
          break;
        }
      }
    }

    return { hasHeader, tsIdx, routeIdx, obsIdx, aliasIdx, skippedPiiHeaders };
  }

  /**
   * Ayrıştırılmış CSV/TSV matrisini kişisel verilerden arındırılmış, tekilleştirilmiş
   * ve kronolojik sıralı saha gözlemi kayıtlarına dönüştürür.
   * @param {string} rawText - Ham CSV veya TSV metni
   * @returns {{observations: Array<Object>, skippedPiiHeaders: Array<string>, skippedEmptyCount: number}}
   */
  function parseAndFilterObservationsFromTable(rawText) {
    const matrix = parseDelimitedTable(rawText);
    if (!matrix.length) {
      return { observations: [], skippedPiiHeaders: [], skippedEmptyCount: 0 };
    }

    const cols = detectObservationColumns(matrix[0]);
    const startRow = cols.hasHeader ? 1 : 0;
    const observations = [];
    const seenIds = new Set();
    let skippedEmptyCount = 0;

    for (let r = startRow; r < matrix.length; r++) {
      const row = matrix[r];
      if (!Array.isArray(row)) continue;

      const rawTs = cols.tsIdx >= 0 ? (row[cols.tsIdx] || '') : '';
      const rawRoute = cols.routeIdx >= 0 ? (row[cols.routeIdx] || '') : '';
      const rawObs = cols.obsIdx >= 0 ? (row[cols.obsIdx] || '') : '';
      const rawAlias = cols.aliasIdx >= 0 ? (row[cols.aliasIdx] || '') : '';

      const note = redactInlinePii(rawObs).slice(0, 600);
      const route = redactInlinePii(rawRoute).slice(0, 140);
      const alias = redactInlinePii(rawAlias).slice(0, 60);

      if (!note && !route) {
        skippedEmptyCount += 1;
        continue;
      }

      const { date, time } = parseObservationTimestamp(rawTs);
      const dedupKey = `${date}|${time}|${toTrLower(route)}|${toTrLower(note)}`;
      const id = hashObservationKey(dedupKey);
      if (seenIds.has(id)) {
        continue;
      }
      seenIds.add(id);

      observations.push({
        id,
        observedAt: date,
        observedTime: time,
        routeOrStop: route || 'Karapürçek Güzergâhı',
        note: note || route,
        reporterAlias: alias || 'Karapürçek Sakini'
      });
    }

    observations.sort((a, b) => {
      if (a.observedAt !== b.observedAt) return b.observedAt.localeCompare(a.observedAt);
      return (b.observedTime || '').localeCompare(a.observedTime || '');
    });

    return {
      observations,
      skippedPiiHeaders: cols.skippedPiiHeaders,
      skippedEmptyCount
    };
  }

  KS.utils.parseDelimitedTable = parseDelimitedTable;
  KS.utils.redactInlinePii = redactInlinePii;
  KS.utils.parseAndFilterObservationsFromTable = parseAndFilterObservationsFromTable;
});
