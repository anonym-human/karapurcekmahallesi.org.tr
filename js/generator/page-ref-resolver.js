/**
 * @fileoverview Ortam-bağımsız (localhost önizleme, `file://`, `/son-hal/` ve canlı sunucu)
 * genel dahili sayfa referans kataloğu, URL normalizasyonu (`127.0.0.1`/`localhost`/mutlak
 * alan adı temizliği), sayfa derinliğine göre göreceli `<a href>` çözümleyici ve
 * güvenli satır-içi `[Etiket](hedef)` bağlantı ayrıştırıcısını sağlar.
 */
window.KarapurcekStudio.registerModule('generator/page-ref-resolver', function (KS) {
  'use strict';

  const { escapeHtml, sanitizeExternalUrl } = KS.utils;

  const ANCHOR_RE = /^[A-Za-z0-9._-]{1,120}$/;
  const HTML_FILENAME_RE = /^[a-z0-9-]{1,120}\.html$/i;

  const CORE_PAGE_ANCHORS = {
    'dosya-masasi': [
      { anchor: 'dosya-dizini-baslik', label: 'Mahalle Dosyaları Dizini' },
      { anchor: 'yurttas-aktiviteleri', label: 'Yerel Yurttaş Aktiviteleri' }
    ],
    'kamusal-dosyalar': [
      { anchor: 'dosyalar-baslik', label: 'Sayfa Başı' }
    ],
    'yurttas-etkinlikleri': [
      { anchor: 'etkinlikler-baslik', label: 'Sayfa Başı' }
    ],
    'haberler': [
      { anchor: 'haberler-baslik', label: 'Sayfa Başı' }
    ],
    'hakkinda': [
      { anchor: 'kaynak-kodu', label: 'Sitenin Kaynak Kodu' }
    ],
    'iletisim': [
      { anchor: 'ana-icerik', label: 'İletişim Kanalları' }
    ]
  };

  const DOSSIER_SUGGESTED_ANCHORS = [
    { anchor: 'kurumsal-bilgi', label: 'Kurumsal Sorumluluk ve Doğrulama' },
    { anchor: 'cozum-ve-ilerleme', label: 'Çözüm Önerileri ve İyileştirme Hedefi' },
    { anchor: 'ilgili-baglantilar', label: 'Harekete Geçelim!' },
    { anchor: 'belgeler', label: 'Resmî Belgeler ve PDF Kaynakça' },
    { anchor: 'kronoloji', label: 'Kronolojik Güncelleme Günlüğü' }
  ];

  function getActivitySuggestedAnchors(act) {
    const base = [{ anchor: 'eylem-adimlari', label: 'Önemli Noktalar' }];
    if (act && act.activityType === 'petition') {
      base.push(
        { anchor: 'hazir-dilekceler', label: 'Hazır Dilekçeler' },
        { anchor: 'toplu-basvuru-etkisi', label: 'Toplu Başvuru Etkisi' },
        { anchor: 'ilgili-sayfa-baglantisi', label: 'İlgili Sayfa Bağlantısı' }
      );
    } else if (act && act.activityType === 'bus-observations') {
      base.push({ anchor: 'saha-gozlemleri', label: 'Otobüs Saha Gözlemleri' });
    }
    return base;
  }

  /**
   * Editördeki tüm aktif çekirdek sayfaları, kalıcı dosyaları, etkinlikleri ve haberleri
   * genel referans seçimi için tek bir veri-odaklı katalogda listeler.
   * @param {Object} [state] - Editör durum nesnesi
   * @param {Object} [routeTable] - Önceden hesaplanmış rota tablosu
   * @returns {Array<Object>} Sayfa referans kayıtları
   */
  function listSitePageReferences(state, routeTable) {
    const st = state || KS.state || {};
    const table = routeTable || (KS.generator && typeof KS.generator.buildSiteRouteTable === 'function'
      ? KS.generator.buildSiteRouteTable(st)
      : null);
    if (!table || !Array.isArray(table.allPages)) return [];

    const site = st.site || {};
    const coreLabels = {
      'dosya-masasi': site.navOverviewLabel || 'Dosya Masası',
      'kamusal-dosyalar': site.navDossiersLabel || 'Kamusal Dosyalar',
      'yurttas-etkinlikleri': site.navActivitiesLabel || 'Etkinlikler',
      'haberler': site.navNewsLabel || 'Haberler',
      'hakkinda': site.navAboutLabel || 'Hakkında',
      'iletisim': site.navContactLabel || 'İletişim'
    };

    const refs = [];
    table.allPages.forEach(entry => {
      if (!entry || !entry.filename) return;
      let groupLabel = 'Çekirdek Sayfalar';
      let label = coreLabels[entry.id] || entry.filename;
      let suggestedAnchors = CORE_PAGE_ANCHORS[entry.id] || [];

      if (entry.kind === 'dossier' && entry.dossier) {
        groupLabel = 'Kamusal Dosyalar';
        label = entry.dossier.title || entry.slug;
        suggestedAnchors = entry.dossier.solutionSectionEnabled === false
          ? DOSSIER_SUGGESTED_ANCHORS.filter(item => item.anchor !== 'cozum-ve-ilerleme')
          : DOSSIER_SUGGESTED_ANCHORS;
      } else if (entry.kind === 'activity' && entry.activity) {
        groupLabel = 'Etkinlikler ve Eylemler';
        label = entry.activity.title || entry.slug;
        suggestedAnchors = getActivitySuggestedAnchors(entry.activity);
      } else if (entry.kind === 'petition-draft' && entry.petitionDraft) {
        groupLabel = 'Hazır Dilekçe Alt Sayfaları';
        label = entry.petitionDraft.title || entry.slug;
        suggestedAnchors = [
          { anchor: 'hazir-dilekce-metni', label: 'Hazır Dilekçe Metni' },
          { anchor: 'kurum-kanallari', label: 'İlgili Kurumlardan Gönderim Yönlendirmesi' }
        ];
      } else if (entry.kind === 'news-item' && entry.newsItem) {
        groupLabel = 'Mahalle Haberleri';
        label = entry.newsItem.title || entry.slug;
        suggestedAnchors = [{ anchor: 'haber-ust', label: 'Haber Başı' }];
      }

      refs.push({
        id: entry.id,
        kind: entry.kind,
        groupLabel,
        label,
        filename: entry.filename,
        canonicalPath: entry.canonicalPath || ('/' + entry.filename),
        suggestedAnchors
      });
    });

    return refs;
  }

  function sanitizeAnchorFragment(rawAnchor) {
    const clean = String(rawAnchor || '').replace(/^#/, '').trim();
    return ANCHOR_RE.test(clean) ? clean : '';
  }

  function isLocalOrSiteHost(hostname, state) {
    const host = String(hostname || '').toLowerCase().replace(/\.$/, '');
    if (!host) return false;
    if (host === '127.0.0.1' || host === 'localhost' || host === '[::1]' || host === '::1') {
      return true;
    }
    const cleanDomain = (KS.generator && typeof KS.generator.normalizeSiteDomain === 'function')
      ? KS.generator.normalizeSiteDomain((state && state.site && state.site.domain) || '').toLowerCase()
      : 'karapurcekmahallesi.org.tr';
    return host === cleanDomain || host === ('www.' + cleanDomain);
  }

  function extractInternalFilenameFromPathname(pathname) {
    let p = String(pathname || '').trim().replace(/\\/g, '/');
    if (!p || p === '/') return 'index.html';
    p = p.replace(/^\/+/, '');
    if (p === 'son-hal' || p === 'son-hal/') return 'index.html';
    if (p.indexOf('son-hal/') === 0) {
      p = p.slice('son-hal/'.length);
    }
    if (!p) return 'index.html';
    const lastSeg = p.split('/').pop();
    if (lastSeg && HTML_FILENAME_RE.test(lastSeg)) {
      return lastSeg.toLowerCase();
    }
    return '';
  }

  /**
   * Ham referans metnini (ör. `http://127.0.0.1:8772/ortak-dilekce-basvurusu.html`,
   * `https://karapurcekmahallesi.org.tr/kamusal-dosyalar.html#...`, `/son-hal/index.html`,
   * `activity:ortak-dilekce`, `ortak-dilekce-basvurusu.html#taslak-dilekce` veya harici `https://...`)
   * ortam-bağımsız iç sayfa referansına veya doğrulanmış dış URL'ye normalleştirir.
   * @param {*} rawRef - Ham referans girdisi
   * @param {Object} [options] - `{ state?: Object, routeTable?: Object }`
   * @returns {{kind: 'internal'|'anchor'|'external'|'invalid', value: string, filename: string, anchor: string, entry: Object|null}}
   */
  function normalizePageOrExternalRef(rawRef, options) {
    if (typeof rawRef !== 'string') {
      return { kind: 'invalid', value: '', filename: '', anchor: '', entry: null };
    }
    const cleaned = rawRef.replace(/[\u0000-\u001f\u007f]/g, '').trim();
    if (!cleaned) {
      return { kind: 'invalid', value: '', filename: '', anchor: '', entry: null };
    }

    const opts = (options && typeof options === 'object') ? options : {};
    const st = opts.state || KS.state || {};
    const table = opts.routeTable || (KS.generator && typeof KS.generator.buildSiteRouteTable === 'function'
      ? KS.generator.buildSiteRouteTable(st)
      : null);

    // 1. Doğrudan sayfa içi çapa (#bolum)
    if (cleaned.charAt(0) === '#') {
      const anchor = sanitizeAnchorFragment(cleaned);
      if (!anchor) return { kind: 'invalid', value: '', filename: '', anchor: '', entry: null };
      return { kind: 'anchor', value: '#' + anchor, filename: '', anchor, entry: null };
    }

    // 2. "sayfa:<dosya.html>#<capa>" veya rota kimliği ("dossier:<slug>", "activity:<slug>", "dosya-masasi")
    const hashPos = cleaned.indexOf('#');
    const rawBase = hashPos === -1 ? cleaned : cleaned.slice(0, hashPos);
    const rawHash = hashPos === -1 ? '' : cleaned.slice(hashPos + 1);
    const anchor = sanitizeAnchorFragment(rawHash);

    const tokenBase = rawBase.toLowerCase().startsWith('sayfa:')
      ? rawBase.slice('sayfa:'.length).trim()
      : rawBase.trim();

    if (table && table.byId && table.byId.has(tokenBase)) {
      const entry = table.byId.get(tokenBase);
      const val = entry.filename + (anchor ? '#' + anchor : '');
      return { kind: 'internal', value: val, filename: entry.filename, anchor, entry };
    }

    // 3. Göreli veya kök-göreli ".html" yolu ("ortak-dilekce-basvurusu.html", "./...", "/...", "/son-hal/...")
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(tokenBase) && !tokenBase.startsWith('//')) {
      let relPath = tokenBase.replace(/^\.\//, '');
      if (relPath.indexOf('?') !== -1) relPath = relPath.split('?')[0];
      const fname = extractInternalFilenameFromPathname(relPath);
      if (fname && HTML_FILENAME_RE.test(fname)) {
        const entry = (table && table.byFilename && table.byFilename.get(fname)) || null;
        const resolvedFname = entry ? entry.filename : fname;
        const val = resolvedFname + (anchor ? '#' + anchor : '');
        return { kind: 'internal', value: val, filename: resolvedFname, anchor, entry };
      }
      return { kind: 'invalid', value: '', filename: '', anchor: '', entry: null };
    }

    // 4. Mutlak http:// / https:// URL — localhost, 127.0.0.1, [::1] veya sitenin kendi alan adıysa
    //    ortam-bağımsız dahili referansa dönüştür; aksi halde güvenli dış URL olarak koru.
    const safeExt = sanitizeExternalUrl(cleaned, '');
    if (!safeExt) {
      return { kind: 'invalid', value: '', filename: '', anchor: '', entry: null };
    }
    try {
      const parsed = new URL(safeExt);
      if (isLocalOrSiteHost(parsed.hostname, st)) {
        const fname = extractInternalFilenameFromPathname(parsed.pathname);
        if (fname && HTML_FILENAME_RE.test(fname)) {
          const parsedAnchor = sanitizeAnchorFragment(parsed.hash);
          const entry = (table && table.byFilename && table.byFilename.get(fname)) || null;
          const resolvedFname = entry ? entry.filename : fname;
          const val = resolvedFname + (parsedAnchor ? '#' + parsedAnchor : '');
          return { kind: 'internal', value: val, filename: resolvedFname, anchor: parsedAnchor, entry };
        }
        // Yerel editör/önizleme portuna ait köksüz veya tanınmayan yerel yol ise dış bağlantı olarak sızdırma
        if (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost' || parsed.hostname === '[::1]') {
          return { kind: 'invalid', value: '', filename: '', anchor: '', entry: null };
        }
      }
      return { kind: 'external', value: safeExt, filename: '', anchor: '', entry: null };
    } catch (e) {
      return { kind: 'invalid', value: '', filename: '', anchor: '', entry: null };
    }
  }

  /**
   * Mevcut sayfanın klasör derinliğine göre ortam-bağımsız göreceli `href` üretir.
   * Hem `http://127.0.0.1:8772/son-hal/`, hem `http://127.0.0.1:8772/`, hem `file://`
   * hem de üretim kök/alt dizinlerinde Zero-JS olarak kırılmadan açılır.
   * @param {*} rawRef - Ham referans
   * @param {Object} [options] - `{ state?, routeTable?, fromEntry? }`
   * @returns {{kind: 'internal'|'anchor'|'external'|'invalid', href: string, canonicalRef: string, labelHint: string, entry: Object|null}}
   */
  function resolveStaticPageHref(rawRef, options) {
    const opts = (options && typeof options === 'object') ? options : {};
    const parsed = normalizePageOrExternalRef(rawRef, opts);
    if (parsed.kind === 'invalid') {
      return { kind: 'invalid', href: '', canonicalRef: '', labelHint: '', entry: null };
    }
    if (parsed.kind === 'anchor') {
      return { kind: 'anchor', href: parsed.value, canonicalRef: parsed.value, labelHint: '', entry: null };
    }
    if (parsed.kind === 'external') {
      return { kind: 'external', href: parsed.value, canonicalRef: parsed.value, labelHint: '', entry: null };
    }

    const fromPath = String((opts.fromEntry && opts.fromEntry.canonicalPath) || '/index.html').replace(/^\/+/, '');
    const depth = Math.max(0, fromPath.split('/').length - 1);
    const prefix = depth > 0 ? '../'.repeat(depth) : '';
    const href = prefix + parsed.filename + (parsed.anchor ? '#' + parsed.anchor : '');

    let labelHint = '';
    if (parsed.entry) {
      if (parsed.entry.dossier && parsed.entry.dossier.title) labelHint = parsed.entry.dossier.title;
      else if (parsed.entry.activity && parsed.entry.kind === 'activity' && parsed.entry.activity.title) labelHint = parsed.entry.activity.title;
      else if (parsed.entry.petitionDraft && parsed.entry.petitionDraft.title) labelHint = parsed.entry.petitionDraft.title;
      else if (parsed.entry.newsItem && parsed.entry.newsItem.title) labelHint = parsed.entry.newsItem.title;
      else labelHint = parsed.entry.filename;
    }

    return {
      kind: 'internal',
      href,
      canonicalRef: parsed.value,
      labelHint,
      entry: parsed.entry
    };
  }

  /**
   * Kullanıcı girdisini saklama/normalizasyon için sadeleştirir:
   * Dahili sayfa referanslarını `dosya.html#capa` biçimine indirger,
   * dış URL'leri `http:`/`https:` olarak korur, geçersiz şemaları reddeder.
   * @param {*} rawRef - Ham referans girdisi
   * @param {Object} [options] - `{ state?, routeTable? }`
   * @returns {string} Normalleştirilmiş güvenli referans veya boş dize
   */
  function normalizeStoredReference(rawRef, options) {
    const parsed = normalizePageOrExternalRef(rawRef, options);
    return parsed.kind === 'invalid' ? '' : parsed.value;
  }

  const BOLD_WORD_CHAR_RE = /[A-Za-z0-9_\u00C0-\u024F*]/;
  const DEFAULT_PETITION_CIMER_CHAR_LIMIT = 3000;

  /**
   * Düz metin içindeki yıldızlı kalın vurguları (`**kalın metin**` ve `*kalın metin*`)
   * tek doğruluk kaynaklı parçalara (`{ bold: boolean, text: string }`) ayırır.
   * Kapanmamış yıldız işaretleri, boş çift yıldızlar (`****`) ve kelime içi çarpım
   * işaretleri (`2*3*4`) metni bozmadan düz metin parçası olarak korunur.
   * @param {string} rawText - Ham metin
   * @returns {Array<{bold: boolean, text: string}>} Metin ve vurgu parçaları
   */
  function parseInlineBoldTokens(rawText) {
    const src = String(rawText || '');
    if (!src) return [];
    if (src.indexOf('*') === -1) return [{ bold: false, text: src }];

    const tokens = [];
    let plainBuf = '';
    let i = 0;

    function flushPlain() {
      if (!plainBuf) return;
      tokens.push({ bold: false, text: plainBuf });
      plainBuf = '';
    }

    while (i < src.length) {
      const ch = src.charAt(i);

      // 1) Çift yıldız (**kalın metin**) — aynı satırda kapanmalı, içi boş/yalnız boşluk olamaz
      if (ch === '*' && src.charAt(i + 1) === '*') {
        const nextChar = src.charAt(i + 2);
        if (nextChar && nextChar !== '*' && !/\s/.test(nextChar)) {
          const lineEnd = src.indexOf('\n', i + 2);
          const limit = lineEnd === -1 ? src.length : lineEnd;
          let closeIdx = src.indexOf('**', i + 2);
          while (closeIdx !== -1 && closeIdx < limit) {
            const inner = src.slice(i + 2, closeIdx);
            const lastInner = inner.charAt(inner.length - 1);
            if (inner.length > 0 && lastInner && !/\s/.test(lastInner) && lastInner !== '*') {
              flushPlain();
              tokens.push({ bold: true, text: inner });
              i = closeIdx + 2;
              closeIdx = -2;
              break;
            }
            closeIdx = src.indexOf('**', closeIdx + 1);
          }
          if (closeIdx === -2) continue;
        }
      }

      // 2) Tek yıldız (*kalın metin*) — kelime ortası çarpımları dışlar, aynı satırda kapanmalı
      if (ch === '*' && src.charAt(i + 1) !== '*') {
        const prevChar = i > 0 ? src.charAt(i - 1) : '';
        const nextChar = src.charAt(i + 1);
        if ((!prevChar || !BOLD_WORD_CHAR_RE.test(prevChar)) && nextChar && nextChar !== '*' && !/\s/.test(nextChar)) {
          const lineEnd = src.indexOf('\n', i + 1);
          const limit = lineEnd === -1 ? src.length : lineEnd;
          let closeIdx = src.indexOf('*', i + 1);
          while (closeIdx !== -1 && closeIdx < limit) {
            const isDoubleAtClose = src.charAt(closeIdx + 1) === '*';
            const inner = src.slice(i + 1, closeIdx);
            const lastInner = inner.charAt(inner.length - 1);
            const afterClose = src.charAt(closeIdx + 1);
            if (
              !isDoubleAtClose &&
              inner.length > 0 &&
              lastInner &&
              !/\s/.test(lastInner) &&
              lastInner !== '*' &&
              (!afterClose || !BOLD_WORD_CHAR_RE.test(afterClose))
            ) {
              flushPlain();
              tokens.push({ bold: true, text: inner });
              i = closeIdx + 1;
              closeIdx = -2;
              break;
            }
            closeIdx = src.indexOf('*', closeIdx + 1);
          }
          if (closeIdx === -2) continue;
        }
      }

      plainBuf += ch;
      i += 1;
    }

    flushPlain();
    return tokens;
  }

  /**
   * Düz metin içindeki yıldızlı kalın vurguları (`**kalın metin**` ve `*kalın metin*`)
   * ham HTML enjeksiyonuna karşı tam kaçış (`escapeHtml`) uygulayarak saf semantik
   * `<strong>...</strong>` etiketlerine dönüştürür.
   * Kapanmamış yıldız işaretleri, boş çift yıldızlar (`****`) ve kelime içi çarpım
   * işaretleri (`2*3*4`) metni bozmadan düz metin olarak korunur.
   * @param {string} rawText - Ham metin
   * @returns {string} XSS-güvenli, `<strong>` destekli HTML metni
   */
  function formatInlineBoldText(rawText) {
    const tokens = parseInlineBoldTokens(rawText);
    if (!tokens.length) return '';
    return tokens.map(token => (
      token.bold ? `<strong>${escapeHtml(token.text)}</strong>` : escapeHtml(token.text)
    )).join('');
  }

  /**
   * Geçerli tek/çift yıldızlı kalın metin işaretleyicilerini soyarak DOM'da ve panoda
   * yurttaşın kopyalayacağı birebir düz metni döndürür.
   * @param {string} rawText - Ham metin
   * @returns {string} Yıldızsız düz metin
   */
  function stripInlineBoldMarkers(rawText) {
    const tokens = parseInlineBoldTokens(rawText);
    if (!tokens.length) return '';
    return tokens.map(token => token.text).join('');
  }

  /**
   * Hazır dilekçe ham metnini satır sonu (`\r\n`/`\r` -> `\n`) ve baş/son boşluk
   * açısından tek doğruluk kaynağı olarak normalleştirir.
   * @param {string} rawDraftBody - Editörde saklanan ham dilekçe taslağı metni
   * @returns {string} Normalleştirilmiş dilekçe metni
   */
  function normalizePetitionDraftSource(rawDraftBody) {
    return String(rawDraftBody || '').replace(/\r\n?/g, '\n').trim();
  }

  /**
   * Hazır dilekçe kutusundan (`<pre class="petition-draft-box">`) yurttaşın kopyalayıp
   * ilgili kamu kurumuna yapıştıracağı gerçek düz metni birebir üretir.
   * @param {string} rawDraftBody - Editörde saklanan ham dilekçe taslağı metni
   * @returns {string} Yurttaşın kopyalayacağı gerçek düz metin
   */
  function getPetitionDraftPlainText(rawDraftBody) {
    const normalized = normalizePetitionDraftSource(rawDraftBody);
    if (!normalized) return '';
    return stripInlineBoldMarkers(normalized);
  }

  /**
   * Hazır dilekçe metninin yurttaşın kopyalayacağı gerçek metin üzerinden toplam
   * karakter sayısını hesaplar (editör canlı sayacı, önizleme ve statik çıktı SSoT).
   * @param {string} rawDraftBody - Editörde saklanan ham dilekçe taslağı metni
   * @returns {number} Toplam karakter sayısı
   */
  function countPetitionDraftCharacters(rawDraftBody) {
    return getPetitionDraftPlainText(rawDraftBody).length;
  }

  /**
   * Kopyalanabilir hazır dilekçe taslağı metnindeki satır sonlarını ve baş/son boşlukları
   * normalize eder, ham kullanıcı girdisini HTML-kaçışlar ve geçerli tek/çift yıldızlı kalın
   * vurguları (`*metin*`, `**metin**`) semantik `<strong>metin</strong>` etiketine dönüştürür.
   * Yıldız karakterleri üretilen DOM'da yer almadığından ziyaretçi metni kopyaladığında
   * panoya yıldızsız, satır sonları korunmuş düz metin aktarılır.
   * @param {string} rawDraftBody - Editörde saklanan ham dilekçe taslağı metni
   * @returns {string} XSS-güvenli, `<strong>` destekli Zero-JS HTML içeriği
   */
  function formatPetitionDraftHtml(rawDraftBody) {
    const normalized = normalizePetitionDraftSource(rawDraftBody);
    if (!normalized) return '';
    return formatInlineBoldText(normalized);
  }

  /**
   * Kopyalanabilir hazır dilekçe metnini boş satır (`\n\n+`) sınırlarını ve gerçek
   * düz metin karakter sayısını birebir koruyarak yapısal paragraf/bölüm parçalarına
   * (`<span class="petition-draft-block">...</span>`) böler.
   * Metin tekrarlanmaz; Zero-JS CSS3 kipleriyle hem tam metin (`user-select: all`),
   * hem tek tık bölüm/paragraf seçimi, hem de serbest kısmi seçim (`user-select: text`)
   * aynı semantik `<pre itemprop="articleBody">` üzerinde çalışır.
   * @param {string} rawDraftBody - Editörde saklanan ham dilekçe taslağı metni
   * @returns {{html: string, blockCount: number}} XSS-güvenli HTML ve paragraf/bölüm sayısı
   */
  function formatPetitionDraftBlocksHtml(rawDraftBody) {
    const normalized = normalizePetitionDraftSource(rawDraftBody);
    if (!normalized) return { html: '', blockCount: 0 };
    const segments = normalized.split(/(\n{2,})/);
    let blockCount = 0;
    const html = segments.map((part, idx) => {
      if (!part) return '';
      if (idx % 2 === 1) {
        return part;
      }
      blockCount += 1;
      return `<span class="petition-draft-block">${formatInlineBoldText(part)}</span>`;
    }).join('');
    return { html, blockCount };
  }

  /**
   * CİMER başvuru karakter üst sınırını (`3000`) döndürür.
   * @returns {number} CİMER karakter eşiği
   */
  function getPetitionCimerCharLimit() {
    const cfgVal = KS.config && Number(KS.config.PETITION_CIMER_CHAR_LIMIT);
    return (Number.isInteger(cfgVal) && cfgVal > 0) ? cfgVal : DEFAULT_PETITION_CIMER_CHAR_LIMIT;
  }

  function foldTurkishChannelText(rawText) {
    return String(rawText || '')
      .replace(/İ/g, 'i')
      .replace(/I/g, 'i')
      .replace(/ı/g, 'i')
      .toLowerCase()
      .replace(/ç/g, 'c')
      .replace(/ğ/g, 'g')
      .replace(/ö/g, 'o')
      .replace(/ş/g, 's')
      .replace(/ü/g, 'u')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Verilen kurum başvuru kanalının CİMER (Cumhurbaşkanlığı İletişim Merkezi) olup
   * olmadığını alan adı (`cimer.gov.tr`) veya kanal adına göre doğrular.
   * @param {Object} channel - `{ name, url, note }` kanal kaydı
   * @returns {boolean} Kanal CİMER ise true
   */
  function isCimerPetitionChannel(channel) {
    if (!channel || typeof channel !== 'object') return false;
    const rawUrl = String(channel.url || '').trim();
    if (rawUrl) {
      try {
        const parsed = new URL(rawUrl);
        const host = String(parsed.hostname || '').toLowerCase().replace(/\.$/, '');
        if (host === 'cimer.gov.tr' || host.endsWith('.cimer.gov.tr')) {
          return true;
        }
      } catch (e) {
        // Geçersiz/kısmi URL ise ad eşleşmesine düş
      }
    }
    const foldedName = foldTurkishChannelText(channel.name);
    if (!foldedName) return false;
    if (/(?:^|[^a-z0-9])cimer(?:$|[^a-z0-9])/.test(foldedName)) return true;
    if (foldedName.indexOf('cumhurbaskanligi iletisim merkezi') !== -1) return true;
    return false;
  }

  /**
   * Karakter sayısının CİMER 3000 karakter üst sınırını aşıp aşmadığını denetler.
   * Sınır kuralı: `<= 3000` görünür (3000 karakter dâhil), `> 3000` (3001 ve üzeri) gizlenir/hariç tutulur.
   *
   * [TESPİT EDİLEN SÜRÜM: V9.26.0] -> [DÜZELTİLEN SÜRÜM: V9.26.1]
   * [HATA NEDENİ] CİMER 3000 karakteri kabul ettiği halde `>= 3000` koşulu tam 3000 karakterlik başvuruda da CİMER yönlendirmesini gizliyordu.
   * [ÇÖZÜM VE ÖNLEM] Koşul `count > getPetitionCimerCharLimit()` olarak düzeltildi; 0–3000 görünür, 3001+ hariç tutulur.
   * @param {number} charCount - Dilekçe metni karakter sayısı
   * @returns {boolean} CİMER çıkarılmalıysa true
   */
  function shouldExcludeCimerChannel(charCount) {
    const count = Number(charCount);
    return Number.isFinite(count) && count > getPetitionCimerCharLimit();
  }

  /**
   * Kurum gönderim kanallarını kaynak diziyi bozmadan dilekçe karakter sayısına göre
   * süzer (`charCount > 3000` iken CİMER kanallarını çıktıdan tamamen hariç tutar).
   * @param {Array<Object>} channels - Kaynak kanal listesi
   * @param {number} charCount - Dilekçe metni karakter sayısı
   * @returns {{visibleChannels: Array<Object>, excludedCimerCount: number, isCimerExcluded: boolean, limit: number}}
   */
  function filterPetitionChannelsForCharCount(channels, charCount) {
    const list = Array.isArray(channels) ? channels.filter(Boolean) : [];
    const limit = getPetitionCimerCharLimit();
    const excludeCimer = shouldExcludeCimerChannel(charCount);
    if (!excludeCimer) {
      return {
        visibleChannels: list.slice(),
        excludedCimerCount: 0,
        isCimerExcluded: false,
        limit
      };
    }
    let excludedCimerCount = 0;
    const visibleChannels = list.filter(ch => {
      if (isCimerPetitionChannel(ch)) {
        excludedCimerCount += 1;
        return false;
      }
      return true;
    });
    return {
      visibleChannels,
      excludedCimerCount,
      isCimerExcluded: true,
      limit
    };
  }

  /**
   * Ortak dilekçe kampanyasındaki tüm hazır dilekçeleri tarayarak özet kartlarında ve
   * editör rozetlerinde gösterilecek fiilî/görünür kurum kanalı sayısını tek doğruluk
   * kaynağı (SSoT) olarak hesaplar.
   *
   * [TESPİT EDİLEN SÜRÜM: V9.28.2] -> [DÜZELTİLEN SÜRÜM: V9.29.0]
   * [HATA NEDENİ] Ortak dilekçe özet kartı `petition.channels.length` ham uzunluğunu
   * doğrudan bastığı için tüm hazır dilekçelerde 3000 karakter eşiği nedeniyle CİMER
   * gizlenmiş olsa dahi CİMER kanal sayısına ekleniyor; ayrıca hazır dilekçe listesi
   * boşken tutarsız kanal sayısı üretiliyordu.
   * [ÇÖZÜM VE ÖNLEM] Her hazır dilekçe için `filterPetitionChannelsForCharCount` çalıştırılıp
   * görünür kanalların tekrarsız birleşimi hesaplanır: tüm hazır dilekçelerde CİMER gizliyse
   * CİMER sayılmaz; en az bir dilekçede görünürse tekrarsız olarak 1 kez dâhil edilir;
   * hazır dilekçe listesi boşsa veya tüm kanallar gizliyse sayaç güvenli biçimde `0` döner.
   * @param {Object} petition - Aktivitenin `petition` nesnesi
   * @returns {{visibleChannels: Array<Object>, visibleCount: number, configuredCount: number, readyCount: number, hasCimerConfigured: boolean, hasVisibleCimer: boolean, allCimerHidden: boolean}}
   */
  function summarizeEffectivePetitionChannels(petition) {
    const pet = (petition && typeof petition === 'object') ? petition : {};
    const rawChannels = Array.isArray(pet.channels)
      ? pet.channels.filter(ch => ch && typeof ch === 'object' && String(ch.name || '').trim())
      : [];
    const readyPetitions = Array.isArray(pet.readyPetitions)
      ? pet.readyPetitions.filter(item => item && typeof item === 'object')
      : [];

    const hasCimerConfigured = rawChannels.some(ch => isCimerPetitionChannel(ch));
    const readyCount = readyPetitions.length;

    if (!readyCount || !rawChannels.length) {
      return {
        visibleChannels: [],
        visibleCount: 0,
        configuredCount: rawChannels.length,
        readyCount,
        hasCimerConfigured,
        hasVisibleCimer: false,
        allCimerHidden: Boolean(readyCount && hasCimerConfigured)
      };
    }

    const visibleKeyMap = new Map();
    let hasVisibleCimer = false;

    readyPetitions.forEach(draft => {
      const charCount = countPetitionDraftCharacters(draft.draftBody || '');
      const filtered = filterPetitionChannelsForCharCount(rawChannels, charCount);
      filtered.visibleChannels.forEach(ch => {
        const isCimer = isCimerPetitionChannel(ch);
        if (isCimer) hasVisibleCimer = true;
        const safeUrl = sanitizeExternalUrl(ch.url, '').toLowerCase().replace(/\/+$/, '');
        const dedupKey = isCimer
          ? 'cimer'
          : (foldTurkishChannelText(ch.name) + '|' + safeUrl);
        if (!visibleKeyMap.has(dedupKey)) {
          visibleKeyMap.set(dedupKey, ch);
        }
      });
    });

    const visibleChannels = Array.from(visibleKeyMap.values());
    return {
      visibleChannels,
      visibleCount: visibleChannels.length,
      configuredCount: rawChannels.length,
      readyCount,
      hasCimerConfigured,
      hasVisibleCimer,
      allCimerHidden: Boolean(hasCimerConfigured && !hasVisibleCimer)
    };
  }

  /**
   * Tek satırlık metin içindeki güvenli `[Etiket](hedef)` bağlantılarını, yıldızlı kalın
   * metin vurgularını (`**...**` ve `*...*` -> `<strong>`) ve varsa kazara yapıştırılmış
   * `http://127.0.0.1:.../sayfa.html` referanslarını Zero-JS ortam-bağımsız HTML'e
   * dönüştürür; diğer tüm metni HTML-kaçışlar.
   * @param {string} text - Ham satır metni
   * @param {Object} [options] - `{ state?, routeTable?, fromEntry? }`
   * @returns {string} Kaçışlanmış güvenli HTML metni
   */
  function renderInlineLinksInText(text, options) {
    const src = String(text || '');
    if (!src) return '';
    const tokenRe = /\[([^\]]{1,140})\]\(([^)\s]{1,500})\)|(https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?\/[^\s<>)"']{1,260})/gi;
    let out = '';
    let lastIdx = 0;
    let match;

    while ((match = tokenRe.exec(src)) !== null) {
      if (match.index > lastIdx) {
        out += formatInlineBoldText(src.slice(lastIdx, match.index));
      }
      if (match[1] && match[2]) {
        const label = match[1].trim();
        const resolved = resolveStaticPageHref(match[2], options);
        if (resolved.kind === 'internal' || resolved.kind === 'anchor') {
          out += `<a class="inline-internal-link" href="${escapeHtml(resolved.href)}">${formatInlineBoldText(label)}</a>`;
        } else if (resolved.kind === 'external') {
          out += `<a class="evidence-ext-link" href="${escapeHtml(resolved.href)}" target="_blank" rel="noopener noreferrer">${formatInlineBoldText(label)} ↗</a>`;
        } else {
          out += formatInlineBoldText(match[0]);
        }
      } else if (match[3]) {
        const resolvedBare = resolveStaticPageHref(match[3], options);
        if (resolvedBare.kind === 'internal') {
          const displayLabel = resolvedBare.labelHint || resolvedBare.canonicalRef;
          out += `<a class="inline-internal-link" href="${escapeHtml(resolvedBare.href)}">${escapeHtml(displayLabel)}</a>`;
        } else {
          out += escapeHtml(match[0]);
        }
      }
      lastIdx = tokenRe.lastIndex;
    }

    if (lastIdx < src.length) {
      out += formatInlineBoldText(src.slice(lastIdx));
    }
    return out;
  }

  /**
   * Çok satırlı metin alanındaki eski `http(s)://127.0.0.1:.../sayfa.html` veya
   * `localhost` referanslarını ortam-bağımsız `sayfa.html#capa` biçimine dönüştürür.
   * @param {string} rawText - Ham editör metni
   * @param {Object} [options] - `{ state?, routeTable? }`
   * @returns {{text: string, replacedCount: number}}
   */
  function normalizeInternalUrlsInText(rawText, options) {
    const src = String(rawText || '');
    if (!src) return { text: '', replacedCount: 0 };
    let replacedCount = 0;
    const localUrlRe = /https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?\/[^\s<>)"']+/gi;
    const text = src.replace(localUrlRe, function (fullMatch) {
      const parsed = normalizePageOrExternalRef(fullMatch, options);
      if (parsed.kind === 'internal') {
        replacedCount += 1;
        return parsed.value;
      }
      return fullMatch;
    });
    return { text, replacedCount };
  }

  KS.generator.listSitePageReferences = listSitePageReferences;
  KS.generator.normalizePageOrExternalRef = normalizePageOrExternalRef;
  KS.generator.resolveStaticPageHref = resolveStaticPageHref;
  KS.generator.normalizeStoredReference = normalizeStoredReference;
  KS.generator.formatInlineBoldText = formatInlineBoldText;
  KS.generator.stripInlineBoldMarkers = stripInlineBoldMarkers;
  KS.generator.getPetitionDraftPlainText = getPetitionDraftPlainText;
  KS.generator.countPetitionDraftCharacters = countPetitionDraftCharacters;
  KS.generator.formatPetitionDraftHtml = formatPetitionDraftHtml;
  KS.generator.formatPetitionDraftBlocksHtml = formatPetitionDraftBlocksHtml;
  KS.generator.getPetitionCimerCharLimit = getPetitionCimerCharLimit;
  KS.generator.isCimerPetitionChannel = isCimerPetitionChannel;
  KS.generator.shouldExcludeCimerChannel = shouldExcludeCimerChannel;
  KS.generator.filterPetitionChannelsForCharCount = filterPetitionChannelsForCharCount;
  KS.generator.summarizeEffectivePetitionChannels = summarizeEffectivePetitionChannels;
  KS.generator.renderInlineLinksInText = renderInlineLinksInText;
  KS.generator.normalizeInternalUrlsInText = normalizeInternalUrlsInText;

  KS.exportGlobals({
    listSitePageReferences,
    normalizePageOrExternalRef,
    resolveStaticPageHref,
    normalizeStoredReference,
    formatInlineBoldText,
    stripInlineBoldMarkers,
    getPetitionDraftPlainText,
    countPetitionDraftCharacters,
    formatPetitionDraftHtml,
    formatPetitionDraftBlocksHtml,
    getPetitionCimerCharLimit,
    isCimerPetitionChannel,
    shouldExcludeCimerChannel,
    filterPetitionChannelsForCharCount,
    summarizeEffectivePetitionChannels,
    renderInlineLinksInText,
    normalizeInternalUrlsInText
  });
});
