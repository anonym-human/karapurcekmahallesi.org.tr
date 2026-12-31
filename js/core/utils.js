/**
 * @fileoverview XSS'e karşı HTML kaçışı, dış bağlantı (`http:` / `https:`) doğrulaması,
 * Türkçe uyumlu slug ve arama normalizasyonu, 24 saatlik tarih/saat yardımcıları,
 * kronolojik zaman çizelgesi sıralama, toast bildirimi ve özel onay modalını sağlar.
 */
window.KarapurcekStudio.registerModule('core/utils', function (KS) {
  'use strict';

  const ALLOWED_STATUS_TONES = new Set(['alert', 'warning', 'official', 'active', 'neutral']);

  /**
   * Metin içindeki özel HTML karakterlerini (`&`, `<`, `>`, `"`, `'`) güvenli varlıklara çevirir.
   * Form değerlerinin, canlı önizlemenin ve üretilen `.html` çıktısının XSS riskini önler.
   * @param {*} str - Kaçırılacak metin
   * @returns {string} HTML açısından güvenli metin
   */
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Statik site görsel, video ve PDF belge medya kaynaklarının yalnızca güvenli yerel `data:`
   * URI (raster görsel / mp4-webm video / pdf belge) veya göreli `assets/...` dosya yolu olduğunu
   * doğrular; harici takip/script URI şemalarını reddeder.
   * @param {*} rawSrc - Ham medya kaynak metni
   * @param {'image'|'video'|'pdf'} [kind='image'] - Medya türü
   * @returns {string} Doğrulanmış medya src değeri veya boş string
   */
  function sanitizeStaticMediaSrc(rawSrc, kind = 'image') {
    if (typeof rawSrc !== 'string') return '';
    const cleaned = rawSrc.replace(/[\u0000-\u001f\u007f]/g, '').trim();
    if (!cleaned) return '';
    if (kind === 'pdf') {
      if (/^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i.test(cleaned)) {
        return cleaned;
      }
      if (/^assets\/[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.pdf$/i.test(cleaned)) {
        return cleaned;
      }
      return '';
    }
    if (kind === 'video') {
      if (/^data:video\/(?:mp4|webm);base64,[A-Za-z0-9+/=]+$/i.test(cleaned)) {
        return cleaned;
      }
      if (/^assets\/[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.(?:mp4|webm)$/i.test(cleaned)) {
        return cleaned;
      }
      return '';
    }
    if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(cleaned)) {
      return cleaned;
    }
    if (/^assets\/[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.(?:png|jpe?g|webp|gif)$/i.test(cleaned)) {
      return cleaned;
    }
    return '';
  }

  /**
   * Dış bağlantılar için yalnızca `http:` ve `https:` protokollerini kabul eder.
   * `javascript:`, `data:`, `vbscript:` gibi tehlikeli şemaları veya bozuk URL'leri engeller.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: Metin dışı tipler (`['https://...']`) `String()` ile URL'e dönüşebiliyor ve `https://user:pass@hedef` biçimli gömülü kimlik bilgisi içeren oltalama URL'leri kabul ediliyordu.
   * (b) Uygulanan Çözüm: Sıkı `typeof rawUrl === 'string'` kontrolü, boş olmayan `hostname` şartı ve `username`/`password` içeren URL'lerin reddi eklendi.
   * @param {*} rawUrl - Doğrulanacak URL metni
   * @param {string} [fallback=''] - Geçersiz durumda döndürülecek yedek değer
   * @returns {string} Doğrulanmış güvenli URL veya yedek değer
   */
  function sanitizeExternalUrl(rawUrl, fallback = '') {
    if (typeof rawUrl !== 'string') return fallback;
    const cleaned = rawUrl
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .trim();
    if (!cleaned) return fallback;
    try {
      const parsed = new URL(cleaned);
      const proto = String(parsed.protocol || '').toLowerCase();
      if (parsed.username || parsed.password || !parsed.hostname) {
        return fallback;
      }
      if (proto === 'http:' || proto === 'https:') {
        return parsed.href;
      }
      return fallback;
    } catch (e) {
      return fallback;
    }
  }

  /**
   * Dahili sayfa referanslarını (`<slug>.html#capa`, `/son-hal/...`,
   * `http://127.0.0.1:8772/...`, `http://localhost:.../...`, `https://<domain>/...`,
   * `sayfa:...`, `dossier:...`, `activity:...`, `news:...`) ortam-bağımsız iç
   * referansa dönüştürür; dış bağlantıları `http:`/`https:` olarak korur,
   * tehlikeli URI şemalarını reddeder.
   * @param {*} rawRef - Ham referans veya URL metni
   * @param {string} [siteDomain='karapurcekmahallesi.org.tr'] - Sitenin kendi alan adı
   * @returns {string} Ortam-bağımsız referans/URL veya boş dize
   */
  function normalizeInternalOrExternalUrl(rawRef, siteDomain = 'karapurcekmahallesi.org.tr') {
    if (typeof rawRef !== 'string') return '';
    const cleaned = rawRef.replace(/[\u0000-\u001f\u007f]/g, '').trim();
    if (!cleaned) return '';

    const anchorMatch = cleaned.indexOf('#');
    const rawBase = anchorMatch === -1 ? cleaned : cleaned.slice(0, anchorMatch);
    const rawHash = anchorMatch === -1 ? '' : cleaned.slice(anchorMatch + 1).trim();
    const safeAnchor = /^[A-Za-z0-9._-]{1,120}$/.test(rawHash) ? rawHash : '';

    if (cleaned.charAt(0) === '#') {
      return safeAnchor ? ('#' + safeAnchor) : '';
    }

    const tokenNoPrefix = rawBase.toLowerCase().startsWith('sayfa:')
      ? rawBase.slice('sayfa:'.length).trim()
      : rawBase.trim();

    if (/^(?:dosya-masasi|kamusal-dosyalar|yurttas-etkinlikleri|haberler|hakkinda|iletisim)$/i.test(tokenNoPrefix) ||
        /^(?:dossier|activity|petition|news):[a-z0-9-]+$/i.test(tokenNoPrefix)) {
      return tokenNoPrefix.toLowerCase() + (safeAnchor ? '#' + safeAnchor : '');
    }

    const cleanDomain = String(siteDomain || 'karapurcekmahallesi.org.tr')
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    function extractHtmlFilename(rawPath) {
      let p = String(rawPath || '').trim().replace(/\\/g, '/');
      if (!p || p === '/') return 'index.html';
      p = p.replace(/^\/+/, '');
      if (p === 'son-hal' || p === 'son-hal/') return 'index.html';
      if (p.indexOf('son-hal/') === 0) p = p.slice('son-hal/'.length);
      if (!p) return 'index.html';
      const lastSeg = p.split('/').pop();
      if (lastSeg && /^[a-z0-9-]{1,120}\.html$/i.test(lastSeg)) {
        return lastSeg.toLowerCase();
      }
      return '';
    }

    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(tokenNoPrefix) && !tokenNoPrefix.startsWith('//')) {
      let rel = tokenNoPrefix.replace(/^\.\//, '');
      if (rel.indexOf('?') !== -1) rel = rel.split('?')[0];
      const fname = extractHtmlFilename(rel);
      if (!fname) return '';
      return fname + (safeAnchor ? '#' + safeAnchor : '');
    }

    const safeExt = sanitizeExternalUrl(cleaned, '');
    if (!safeExt) return '';
    try {
      const parsed = new URL(safeExt);
      const host = String(parsed.hostname || '').toLowerCase().replace(/\.$/, '');
      const isLocal = host === '127.0.0.1' || host === 'localhost' || host === '[::1]' || host === '::1';
      const isOwnDomain = cleanDomain && (host === cleanDomain || host === ('www.' + cleanDomain));
      if (isLocal || isOwnDomain) {
        const fname = extractHtmlFilename(parsed.pathname);
        if (fname) {
          const parsedAnchor = /^[A-Za-z0-9._-]{1,120}$/.test(String(parsed.hash || '').replace(/^#/, ''))
            ? String(parsed.hash || '').replace(/^#/, '')
            : '';
          return fname + (parsedAnchor ? '#' + parsedAnchor : '');
        }
        if (isLocal) return '';
      }
      return safeExt;
    } catch (e) {
      return '';
    }
  }

  /**
   * Herkese açık kaynak kodu deposu (`GitHub` vb.) bağlantıları için yalnızca
   * kimlik bilgisiz, yerel/özel ağ dışındaki geçerli `https://` adreslerini kabul eder.
   * @param {*} rawUrl - Doğrulanacak repo URL metni
   * @param {string} [fallback=''] - Geçersiz durumda döndürülecek yedek değer
   * @returns {string} Doğrulanmış herkese açık HTTPS repo adresi veya yedek değer
   */
  function sanitizePublicRepoUrl(rawUrl, fallback = '') {
    const safe = sanitizeExternalUrl(rawUrl, '');
    if (!safe) return fallback;
    try {
      const parsed = new URL(safe);
      if (String(parsed.protocol || '').toLowerCase() !== 'https:') return fallback;
      if (parsed.username || parsed.password) return fallback;
      const host = String(parsed.hostname || '').toLowerCase().replace(/\.$/, '');
      if (!host || host.indexOf('.') === -1) return fallback;
      if (
        host === 'localhost' ||
        host === '::1' ||
        host === '[::1]' ||
        host === '0.0.0.0' ||
        host.startsWith('[') ||
        host.endsWith('.local') ||
        host.endsWith('.internal') ||
        host.endsWith('.lan') ||
        host.endsWith('.home')
      ) {
        return fallback;
      }
      if (
        /^127\./.test(host) ||
        /^10\./.test(host) ||
        /^192\.168\./.test(host) ||
        /^169\.254\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
      ) {
        return fallback;
      }
      return parsed.href;
    } catch (e) {
      return fallback;
    }
  }

  /**
   * JSON verisini HTML `<script>` bloğuna güvenle gömülecek biçimde kaçırır.
   * Ham kapanış script etiketi ve HTML yorum açılışını kırarak ayrıştırıcı güvenliğini korur.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: `undefined` değeri verildiğinde `JSON.stringify(undefined)` `undefined` döndürdüğü için `.replace()` çağrısı çalışma zamanı `TypeError` çökmesine yol açıyor; ayrıca `-->` ve `\u2028`/`\u2029` satır ayırıcıları satır içi `<script>` bloğunda ayrıştırıcı riski bırakıyordu.
   * (b) Uygulanan Çözüm: `undefined` girdisi `null` ile yedeklendi; `<`, `>`, `\u2028` ve `\u2029` karakterleri Unicode kaçışına dönüştürülerek `<script>` içi JSON gömme tam güvenli hale getirildi.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: Serileştirilemeyen değerlerde (`BigInt`/döngüsel nesne) `JSON.stringify` istisna fırlatarak HTML derlemesini çökertebiliyor ve `&` karakteri kaçırılmıyordu.
   * (b) Uygulanan Çözüm: `try/catch` koruması ile `'null'` yedeği ve `&` -> `\u0026` kaçışı eklendi.
   * @param {*} value - Serileştirilecek veri
   * @returns {string} HTML `<script>` içinde güvenli JSON metni
   */
  function safeJsonForScript(value) {
    let serialized = 'null';
    try {
      const out = JSON.stringify(value === undefined ? null : value);
      if (out !== undefined) serialized = out;
    } catch (e) {
      serialized = 'null';
    }
    return String(serialized)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
  }

  /**
   * E-posta adresini kontrol karakterlerinden arındırır ve standart `mailto:` için
   * parametre/başlık enjeksiyonunu (`?bcc=`, `&subject=`, `#`) engelleyen sıkı biçim
   * doğrulamasından geçirir.
   *
   * [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
   * [HATA NEDENİ] Eski e-posta deseni (`/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/`) `?`, `&`, `=`, `#`, tırnak ve eğik çizgi karakterlerine izin verdiği için `mailto:` bağlantısına harici başlık/parametre enjekte edilebiliyordu.
   * [ÇÖZÜM VE ÖNLEM] Yerel kısım (`[A-Za-z0-9._+-]`, ardışık `..` yasak, 1..64) ve alan adı etiketleri için sıkı RFC uyumlu beyaz liste deseni uygulandı.
   * @param {*} rawEmail - Ham e-posta metni
   * @param {string} [fallback=''] - Geçersiz durumda yedek değer
   * @returns {string} Güvenli e-posta adresi veya yedek değer
   */
  function sanitizeEmailAddress(rawEmail, fallback = '') {
    if (typeof rawEmail !== 'string') return fallback;
    const cleaned = rawEmail.replace(/[\u0000-\u001f\u007f\s]+/g, '').trim();
    if (!cleaned || cleaned.length > 254) return fallback;
    const atIdx = cleaned.indexOf('@');
    if (atIdx <= 0 || atIdx !== cleaned.lastIndexOf('@')) return fallback;
    const localPart = cleaned.slice(0, atIdx);
    const domainPart = cleaned.slice(atIdx + 1);
    if (localPart.startsWith('.') || localPart.endsWith('.') || localPart.indexOf('..') !== -1) {
      return fallback;
    }
    if (!/^[A-Za-z0-9._+-]{1,64}$/.test(localPart)) return fallback;
    if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/.test(domainPart)) {
      return fallback;
    }
    const tld = domainPart.slice(domainPart.lastIndexOf('.') + 1);
    if (tld.length < 2) return fallback;
    return cleaned;
  }

  /**
   * İletişim telefon numarasını okunabilir metin, E.164 rakamları ve JavaScript
   * gerektirmeyen standart `https://wa.me/...`, `https://t.me/+...`, `https://signal.me/#p/+...`
   * mesajlaşma bağlantılarına çözümler.
   * @param {*} rawPhone - Ham telefon metni (örn. '+90 500 000 00 00')
   * @param {string} [fallback='+90 500 000 00 00'] - Yedek telefon metni
   * @returns {{display: string, digits: string, e164: string, whatsappHref: string, telegramHref: string, signalHref: string}}
   */
  function normalizeContactPhone(rawPhone, fallback = '+90 500 000 00 00') {
    const cleanText = (typeof rawPhone === 'string' ? rawPhone : '')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const fallbackText = String(fallback || '+90 500 000 00 00').trim();
    const rawDigits = cleanText.replace(/\D+/g, '');
    const validInput = rawDigits.length >= 10 && rawDigits.length <= 15;
    const display = validInput ? cleanText : fallbackText;
    const digits = validInput ? rawDigits : fallbackText.replace(/\D+/g, '');
    const e164 = digits ? ('+' + digits) : '';
    return {
      display,
      digits,
      e164,
      whatsappHref: digits ? ('https://wa.me/' + digits) : '',
      telegramHref: e164 ? ('https://t.me/' + e164) : '',
      signalHref: e164 ? ('https://signal.me/#p/' + e164) : ''
    };
  }

  const VALID_PREVIEW_PAGES = new Set(['dosya-masasi', 'kamusal-dosyalar', 'yurttas-etkinlikleri', 'haberler', 'hakkinda', 'iletisim']);

  /**
   * Verilen sayfa kimliğinin bağımsız dosya sayfası biçiminde (`dossier:<slug>`) olup olmadığını denetler.
   * @param {*} pageId - Sayfa kimliği
   * @returns {boolean} Geçerli dosya sayfası kimliğiyse true
   */
  function isDossierPreviewPage(pageId) {
    if (typeof pageId !== 'string') return false;
    return /^dossier:[a-z0-9-]+$/.test(pageId.trim());
  }

  /**
   * Verilen sayfa kimliğinin bağımsız aktivite detay sayfası biçiminde (`activity:<slug>`) olup olmadığını denetler.
   * @param {*} pageId - Sayfa kimliği
   * @returns {boolean} Geçerli aktivite detay sayfası kimliğiyse true
   */
  function isActivityPreviewPage(pageId) {
    if (typeof pageId !== 'string') return false;
    return /^activity:[a-z0-9-]+$/.test(pageId.trim());
  }

  /**
   * Verilen sayfa kimliğinin bağımsız hazır dilekçe alt sayfası biçiminde (`petition:<slug>`) olup olmadığını denetler.
   * @param {*} pageId - Sayfa kimliği
   * @returns {boolean} Geçerli hazır dilekçe alt sayfası kimliğiyse true
   */
  function isPetitionPreviewPage(pageId) {
    if (typeof pageId !== 'string') return false;
    return /^petition:[a-z0-9-]+$/.test(pageId.trim());
  }

  /**
   * Verilen sayfa kimliğinin bağımsız haber detay sayfası biçiminde (`news:<slug>`) olup olmadığını denetler.
   * @param {*} pageId - Sayfa kimliği
   * @returns {boolean} Geçerli haber detay sayfası kimliğiyse true
   */
  function isNewsPreviewPage(pageId) {
    if (typeof pageId !== 'string') return false;
    return /^news:[a-z0-9-]+$/.test(pageId.trim());
  }

  /**
   * Verilen sayfa kimliğinin geçerli 6 çekirdek sayfadan, `dossier:<slug>`,
   * `activity:<slug>`, `petition:<slug>` veya `news:<slug>` sayfalarından biri olup olmadığını doğrular.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Eski `isValidPreviewAnchor` yalnızca tek-sayfa bölüm çapalarını (`ana-sayfa`, `dosyalar`, `hakkimda`) doğruladığından çoklu sayfa kimlikleri ile eski `V1.0.4` kayıt çapaları arasında güvenli ayrım ve geriye dönük göç yapılamıyordu.
   * (b) Uygulanan Çözüm: `isValidPreviewPage`, `getSitePageMeta` ve `resolveRouteTokenToPreviewTarget` yardımcıları eklendi; `isValidPreviewAnchor` yalnız `dosya-<slug>` dosya çapalarına sıkılaştırıldı.
   *
   * [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Her kamusal dosyanın kendi `<slug>.html` bağımsız sayfasına dönüştüğü çok sayfalı yapıda `isValidPreviewPage` ve `getSitePageMeta` yalnızca 3 sabit görünümü kabul ediyordu.
   * (b) Uygulanan Çözüm: `isDossierPreviewPage` (`dossier:<slug>`) eklendi ve `resolveRouteTokenToPreviewTarget` hem eski hash rotalarını hem yeni `.html` dosya adlarını karşılayacak biçimde güncellendi.
   * @param {*} pageId - Sayfa kimliği
   * @returns {boolean} Geçerli sayfa kimliğiyse true
   */
  function isValidPreviewPage(pageId) {
    if (typeof pageId !== 'string') return false;
    const clean = pageId.trim();
    return VALID_PREVIEW_PAGES.has(clean) ||
      isDossierPreviewPage(clean) ||
      isActivityPreviewPage(clean) ||
      isPetitionPreviewPage(clean) ||
      isNewsPreviewPage(clean);
  }

  /**
   * Dosya odak çapalarının yalnızca güvenli `dosya-[a-z0-9-]+` biçiminde olduğunu doğrular.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: `dosya-` ön ekli çapalarda yalnızca önek kontrolü yapıldığı için URL hash üzerinden zararlı veya bozuk çapa dizgileri duruma aktarılabiliyordu.
   * (b) Uygulanan Çözüm: İzin verilen sabit bölüm adları ve `dosya-[a-z0-9-]+` düzenli ifadesi ortak yardımcı olarak tanımlandı.
   * @param {*} anchorId - Dosya çapa kimliği
   * @returns {boolean} Geçerli dosya çapası ise true
   */
  function isValidPreviewAnchor(anchorId) {
    if (typeof anchorId !== 'string') return false;
    return /^dosya-[a-z0-9-]+$/.test(anchorId.trim());
  }

  /**
   * Çok sayfalı `.html` dosya adlarını (`index.html`, `kamusal-dosyalar.html`,
   * `hakkimda.html`, `<slug>.html`), `dossier:<slug>` kimliklerini ve eski
   * `V1.0.4`/`V2.0.0`/`V3.1.0` hash rotalarını tutarlı `{ page, anchor }` hedefine dönüştürür.
   *
   * [TESPİT EDİLEN SÜRÜM: V2.0.0] -> [DÜZELTİLEN SÜRÜM: V3.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Eski rota çözücüsü tek `.html` içindeki birleşik `kamusal-dosyalar/dosya-<slug>` hash biçimini tanımadığı için derin dosya bağlantılarında önizleme eşitlemesi eksik kalıyordu.
   * (b) Uygulanan Çözüm: `kamusal-dosyalar/dosya-<slug>` bileşik hash ayrıştırması eklendi ve önceki sürümlerden kalan tüm çapa/dosya biçimleri geriye dönük uyumlu korundu.
   * @param {*} rawToken - Ham rota/hash/dosya adı metni
   * @returns {{page: string, anchor: string}|null} Geçerli hedef veya null
   */
  function resolveRouteTokenToPreviewTarget(rawToken) {
    if (typeof rawToken !== 'string') return null;
    const clean = rawToken.replace(/^#/, '').trim().toLowerCase();
    if (!clean) return null;
    if (clean === 'dosya-masasi' || clean === 'ana-sayfa' || clean === 'index.html') {
      return { page: 'dosya-masasi', anchor: '' };
    }
    if (clean === 'kamusal-dosyalar' || clean === 'dosyalar' || clean === 'kamusal-dosyalar.html') {
      return { page: 'kamusal-dosyalar', anchor: '' };
    }
    if (clean === 'yurttas-etkinlikleri' || clean === 'etkinlikler' || clean === 'yurttas-etkinlikleri.html') {
      return { page: 'yurttas-etkinlikleri', anchor: '' };
    }
    if (clean === 'haberler' || clean === 'haberler.html') {
      return { page: 'haberler', anchor: '' };
    }
    if (/^haber-[a-z0-9_-]+$/.test(clean)) {
      return { page: 'haberler', anchor: clean };
    }
    if (/^haberler\.html#(haber-[a-z0-9_-]+)$/.test(clean)) {
      return { page: 'haberler', anchor: clean.split('#')[1] };
    }
    if (clean === 'hakkinda' || clean === 'hakkinda.html' || clean === 'hakkimda' || clean === 'hakkimda.html') {
      return { page: 'hakkinda', anchor: '' };
    }
    if (clean === 'iletisim' || clean === 'iletisim.html') {
      return { page: 'iletisim', anchor: '' };
    }
    if (isDossierPreviewPage(clean) || isActivityPreviewPage(clean) || isPetitionPreviewPage(clean) || isNewsPreviewPage(clean)) {
      return { page: clean, anchor: '' };
    }
    if (clean.indexOf('kamusal-dosyalar/') === 0) {
      const subAnchor = clean.slice('kamusal-dosyalar/'.length).trim();
      if (isValidPreviewAnchor(subAnchor)) {
        return { page: 'dossier:' + subAnchor.slice('dosya-'.length), anchor: '' };
      }
      return { page: 'kamusal-dosyalar', anchor: '' };
    }
    if (isValidPreviewAnchor(clean)) {
      return { page: 'dossier:' + clean.slice('dosya-'.length), anchor: '' };
    }
    if (/^[a-z0-9-]+\.html$/.test(clean)) {
      const slugPart = clean.slice(0, -5);
      return { page: 'dossier:' + slugPart, anchor: '' };
    }
    return null;
  }

  let uidSequence = 0;

  /**
   * Aynı milisaniyede ardışık eklenen kayıtların (`Date.now()`) kimlik çakışmasını
   * önlemek için mevcut listeyi ve artan sayacı kullanan benzersiz kimlik üretir.
   * @param {string} prefix - Kimlik ön eki (örn. 'dosya-', 'metrik-', 'gunluk-')
   * @param {Array<Object>} [existingList] - Çakışma kontrolü yapılacak mevcut kayıt dizisi
   * @returns {string} Benzersiz kimlik metni
   */
  function createUniqueId(prefix, existingList) {
    const safePrefix = String(prefix || 'id-');
    const existingIds = new Set(
      Array.isArray(existingList) ? existingList.map(item => item && item.id).filter(Boolean) : []
    );
    let candidate = '';
    do {
      uidSequence += 1;
      candidate = `${safePrefix}${Date.now()}-${uidSequence}`;
    } while (existingIds.has(candidate));
    return candidate;
  }

  /**
   * Türkçe karakterleri ASCII karşılıklarına indirgeyerek arama ve karşılaştırma
   * için tutarlı küçük harf anahtarı üretir (`İ`/`I`/`ı` -> `i`).
   * @param {*} val - Küçültülecek metin
   * @returns {string} Arama ve filtrelemeye uygun metin
   */
  function toTrLower(val) {
    const folded = String(val || '')
      .replace(/\u0130/g, 'i')
      .replace(/I/g, 'i')
      .replace(/\u0131/g, 'i');
    try {
      return folded.toLocaleLowerCase('tr-TR').replace(/\u0307/g, '');
    } catch (e) {
      return folded.toLowerCase().replace(/\u0307/g, '');
    }
  }

  /**
   * Başlık veya ham slug metninden URL ve çapa (`#dosya-...`) güvenli benzersiz kök üretir.
   * @param {*} text - Kaynak metin
   * @returns {string} URL güvenli slug metni
   */
  function slugifyTurkish(text) {
    const mapped = String(text || '')
      .replace(/[Çç]/g, 'c')
      .replace(/[Ğğ]/g, 'g')
      .replace(/[İIı]/g, 'i')
      .replace(/[Öö]/g, 'o')
      .replace(/[Şş]/g, 's')
      .replace(/[Üü]/g, 'u')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return mapped || 'kamusal-dosya';
  }

  /**
   * Dosya listesi içinde çakışmayan benzersiz bir `slug` üretir.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: `ignoreId` tanımsız (`undefined`) ve listedeki kayıtların `id` alanı boş olduğunda `item.id !== ignoreId` koşulu `false` dönerek çakışan slug'ların atlanmasına yol açabiliyordu.
   * (b) Uygulanan Çözüm: Yalnızca geçerli `ignoreId` mevcutken eşleşen kimlik hariç tutuldu.
   * @param {string} rawSlug - Aday slug metni
   * @param {string} titleFallback - Slug boşsa kullanılacak başlık
   * @param {Array<Object>} existingList - Mevcut dosya listesi
   * @param {string} [ignoreId] - Güncellenen dosyanın kendi kimliği
   * @returns {string} Benzersiz slug metni
   */
  function ensureUniqueSlug(rawSlug, titleFallback, existingList, ignoreId) {
    const base = slugifyTurkish(String(rawSlug || '').trim() || titleFallback || 'kamusal-dosya');
    const used = new Set(
      (Array.isArray(existingList) ? existingList : [])
        .filter(item => item && !(ignoreId && item.id === ignoreId) && item.slug)
        .map(item => String(item.slug))
    );
    if (!used.has(base)) return base;
    let suffix = 2;
    while (used.has(`${base}-${suffix}`)) {
      suffix += 1;
    }
    return `${base}-${suffix}`;
  }

  const LEGACY_CATEGORY_MAP = {
    'ulasim ve rayli sistemler': 'Ulaşım',
    'toplu tasima ve erisilebilirlik': 'Ulaşım',
    'toplu tasima': 'Ulaşım',
    'rayli sistemler': 'Ulaşım',
    'demografi ve kent hakki': 'Demografi',
    'saglik ve kamu hizmetleri': 'Sağlık',
    'kent hakki ve kamu hizmetleri': 'Genel',
    'genel kamusal takip': 'Genel',
    'kamusal takip': 'Genel'
  };

  /**
   * Dosya konu kategorisini tek kelimelik yalın etikete normalleştirir; eski çok
   * kelimeli kategori kayıtlarını kayıpsız biçimde birleştirir.
   * @param {*} rawCategory - Ham kategori metni
   * @returns {string} Tek kelimelik kategori etiketi
   */
  function normalizeSingleWordCategory(rawCategory) {
    const cleaned = String(rawCategory || '').replace(/\s+/g, ' ').trim();
    if (!cleaned) return 'Genel';
    const asciiWords = slugifyTurkish(cleaned).replace(/-/g, ' ');
    if (Object.prototype.hasOwnProperty.call(LEGACY_CATEGORY_MAP, asciiWords)) {
      return LEGACY_CATEGORY_MAP[asciiWords];
    }
    const lowered = toTrLower(cleaned);
    if (lowered.indexOf('ulasim') !== -1 || lowered.indexOf('metro') !== -1 || lowered.indexOf('otobus') !== -1) {
      return 'Ulaşım';
    }
    if (lowered.indexOf('saglik') !== -1 || lowered.indexOf('hastane') !== -1) {
      return 'Sağlık';
    }
    if (lowered.indexOf('demografi') !== -1 || lowered.indexOf('nufus') !== -1) {
      return 'Demografi';
    }
    const firstWord = cleaned.split(/[\s,/&|•\-]+/).find(Boolean) || 'Genel';
    return firstWord.charAt(0).toLocaleUpperCase('tr-TR') + firstWord.slice(1);
  }

  /**
   * Haberler sayfası önizleme özeti için merkezi maksimum karakter sınırını döndürür.
   * @returns {number} Maksimum karakter sayısı (varsayılan 300)
   */
  function getNewsSummaryMaxLength() {
    const raw = KS.config && Number(KS.config.NEWS_SUMMARY_MAX_LENGTH);
    return (Number.isInteger(raw) && raw > 0) ? raw : 300;
  }

  /**
   * Haber kayıtlarındaki önizleme özetlerinin (`news[].summary`) tanımlı karakter
   * sınırını aşıp aşmadığını savunmacı biçimde doğrular; kesilmiş/yarım çıktı
   * üretilmesini önlemek için ihlal listesi döndürür.
   * @param {Array<Object>} newsList - Haber kayıtları dizisi
   * @returns {{valid: boolean, limit: number, violations: Array<{id: string, title: string, slug: string, length: number, limit: number}>}}
   */
  function validateNewsSummaries(newsList) {
    const limit = getNewsSummaryMaxLength();
    const list = Array.isArray(newsList) ? newsList : [];
    const violations = [];
    list.forEach(item => {
      if (!item || typeof item !== 'object') return;
      const trimmed = String(item.summary || '').trim();
      if (trimmed.length > limit) {
        violations.push({
          id: String(item.id || ''),
          title: String(item.title || 'İsimsiz Haber Kaydı').trim(),
          slug: String(item.slug || ''),
          length: trimmed.length,
          limit
        });
      }
    });
    return {
      valid: violations.length === 0,
      limit,
      violations
    };
  }

  /**
   * Öğenin askıya alınıp alınmadığını (devre dışı bırakılıp bırakılmadığını) denetler.
   * Eski kayıtlarda `suspended` alanı yoksa varsayılan olarak aktif (`false`) kabul edilir.
   * @param {Object} item - Koleksiyon öğesi (`dossier`, `activity` veya `news`)
   * @returns {boolean} Askıdaysa true
   */
  function isItemSuspended(item) {
    return Boolean(item && typeof item === 'object' && item.suspended === true);
  }

  /**
   * Koleksiyon dizisinden yalnızca yayında olan (askıda olmayan) öğeleri sırasını koruyarak süzer.
   * @param {Array<Object>} list - Koleksiyon dizisi
   * @returns {Array<Object>} Aktif öğeler dizisi
   */
  function getActiveItems(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(item => item && typeof item === 'object' && item.suspended !== true);
  }

  /**
   * Durum rozetinin görsel tonunu izin verilen anlamsal liste ile doğrular.
   * @param {*} tone - Ham ton değeri
   * @returns {'alert'|'warning'|'official'|'active'|'neutral'} Güvenli durum tonu
   */
  function sanitizeStatusTone(tone) {
    const clean = String(tone || '').trim().toLowerCase();
    return ALLOWED_STATUS_TONES.has(clean) ? clean : 'official';
  }

  /**
   * Kamusal dosya listeleri ve okuma odası fihristi için sıfır tabanlı indeksten
   * sıfır dolgusu olmayan yalın doğal sayı (`1`, `2`, ...) sıra etiketi üretir.
   * Dahili `recordCode` (`KPM-01`...) ve kalıcı `id`/`slug` yapılarından ayrıdır.
   * @param {number} index - Sıfır tabanlı liste indeksi
   * @returns {string} Doğal sayı sıra etiketi (`1`, `2`, ...)
   */
  function formatDossierOrderNumber(index) {
    const num = Number(index);
    if (!Number.isFinite(num) || num < 0) return '1';
    return String(Math.floor(num) + 1);
  }

  /**
   * Tarih nesnesini sistem dilinden bağımsız olarak kesin 24 saat biçimine (`SS:DD` veya `SS:DD:sn`) çevirir.
   * @param {Date} dateObj - Tarih nesnesi
   * @param {boolean} [includeSeconds=false] - Saniye dahil edilecekse true
   * @returns {string} 24 saat biçiminde saat metni
   */
  function format24HourTime(dateObj, includeSeconds = false) {
    const d = (dateObj instanceof Date && !isNaN(dateObj.getTime())) ? dateObj : new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    if (!includeSeconds) return `${hh}:${mm}`;
    const ss = String(d.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  /**
   * Tarih nesnesini üst çubukta göstermek için 24 saatlik kısa saat biçimine (`SS:DD:sn`) dönüştürür.
   * @param {Date} dateObj - Tarih nesnesi
   * @returns {string} Saat metni
   */
  function formatTimeShort(dateObj) {
    return format24HourTime(dateObj, true);
  }

  /**
   * Tarih nesnesini ISO standart tarih biçimine (`YYYY-AA-GG`) dönüştürür.
   * @param {Date} dateObj - Tarih nesnesi
   * @returns {string} `YYYY-AA-GG` metni
   */
  function getIsoDateString(dateObj) {
    const d = (dateObj instanceof Date && !isNaN(dateObj.getTime())) ? dateObj : new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  /**
   * Yıl/ay/gün üçlüsünün gerçek takvimde var olup olmadığını denetler (ör. 31 Şubat'ı reddeder).
   * @param {number} year - 4 haneli yıl
   * @param {number} month - 1-12 arası ay
   * @param {number} day - 1-31 arası gün
   * @returns {boolean} Geçerli takvim tarihiyse true
   */
  function isValidCalendarDate(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
    if (year < 1900 || year > 2999 || month < 1 || month > 12 || day < 1 || day > 31) return false;
    const check = new Date(Date.UTC(year, month - 1, day));
    return check.getUTCFullYear() === year &&
      (check.getUTCMonth() + 1) === month &&
      check.getUTCDate() === day;
  }

  /**
   * ISO tarih metnini (`YYYY-AA-GG`) Türkçe okunabilir tarih biçimine (`GG.AA.YYYY`) çevirir.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: `split('-')` yöntemi `2026-11-26T12:00:00` gibi saat içeren ISO metinlerini `26T12:00:00.11.2026` şeklinde bozuyor, `parseTurkishDateToIso` ise `2026-99-99` veya `31.02.2026` gibi imkânsız takvim tarihlerini geçerli sayıp statik `<time datetime="...">` etiketlerine bozuk tarih basıyordu.
   * (b) Uygulanan Çözüm: `isValidCalendarDate` takvim doğrulaması eklendi ve düzenli ifadeyle yalnızca geçerli `YYYY-AA-GG` / `GG.AA.YYYY` tarihleri dönüştürüldü.
   * @param {string} isoStr - `YYYY-AA-GG` biçimli tarih
   * @returns {string} `GG.AA.YYYY` biçimli tarih
   */
  function formatTurkishDate(isoStr) {
    if (!isoStr || typeof isoStr !== 'string') return '';
    const match = isoStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/);
    if (match) {
      return `${match[3]}.${match[2]}.${match[1]}`;
    }
    return isoStr;
  }

  /**
   * Türkçe (`GG.AA.YYYY`) veya ISO (`YYYY-AA-GG`) tarih metnini ISO biçimine (`YYYY-AA-GG`) dönüştürür.
   * @param {string} rawStr - Ham tarih metni
   * @returns {string} `YYYY-AA-GG` metni veya geçersizse boş string
   */
  function parseTurkishDateToIso(rawStr) {
    if (!rawStr || typeof rawStr !== 'string') return '';
    const trimmed = rawStr.trim();
    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoMatch) {
      const y = parseInt(isoMatch[1], 10);
      const m = parseInt(isoMatch[2], 10);
      const d = parseInt(isoMatch[3], 10);
      return isValidCalendarDate(y, m, d) ? trimmed : '';
    }
    const trMatch = trimmed.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (trMatch) {
      const dd = parseInt(trMatch[1], 10);
      const mm = parseInt(trMatch[2], 10);
      const yyyy = parseInt(trMatch[3], 10);
      if (!isValidCalendarDate(yyyy, mm, dd)) return '';
      return `${String(yyyy).padStart(4, '0')}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    }
    return '';
  }

  /**
   * ISO tarih ve isteğe bağlı `SS:DD` saat bilgisini Schema.org / `<time>` uyumlu
   * Türkiye zaman dilimi (`+03:00`) biçimine dönüştürür.
   * @param {string} isoDate - `YYYY-AA-GG` tarih
   * @param {string} [timeStr] - `SS:DD` saat
   * @returns {string} ISO tarih veya tarih-saat dizesi
   */
  function formatIsoDateTimeTr(isoDate, timeStr) {
    const cleanDate = parseTurkishDateToIso(isoDate);
    if (!cleanDate) return '';
    const cleanTime = typeof timeStr === 'string' ? timeStr.trim() : '';
    if (/^([01]\d|2[0-3]):([0-5]\d)$/.test(cleanTime)) {
      return `${cleanDate}T${cleanTime}:00+03:00`;
    }
    return cleanDate;
  }

  /**
   * Bir kronolojik güncelleme günlüğü satırının boş/taslak değil gerçek içerik
   * taşıyıp taşımadığını denetler (yalnızca boşluk karakterli girdiler geçersizdir).
   * @param {Object} entry - Günlük satırı nesnesi
   * @returns {boolean} Geçerli içerik varsa true
   */
  function isValidTimelineEntry(entry) {
    if (!entry || typeof entry !== 'object') return false;
    const heading = typeof entry.heading === 'string' ? entry.heading.trim() : '';
    const detail = typeof entry.detail === 'string' ? entry.detail.trim() : '';
    return heading.length > 0 || detail.length > 0;
  }

  /**
   * Günlük dizisinden boş/taslak satırları eleyip yalnızca geçerli kayıtları döndürür.
   * @param {Array<Object>} list - Ham günlük dizisi
   * @returns {Array<Object>} Geçerli günlük kayıtları
   */
  function getValidTimelineEntries(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(isValidTimelineEntry);
  }

  /**
   * Kronolojik güncelleme günlüğü kayıtlarını ISO tarihine göre en yeniden en eskiye sıralar.
   * @param {Array<Object>} list - Zaman çizelgesi kayıt dizisi
   * @returns {Array<Object>} Kronolojik sıralı yeni kopya dizi
   */
  function sortTimelineEntriesDesc(list) {
    if (!Array.isArray(list)) return [];
    return list
      .map((entry, idx) => ({ entry, idx }))
      .sort((a, b) => {
        const isoA = parseTurkishDateToIso(a.entry && a.entry.date) || '0000-00-00';
        const isoB = parseTurkishDateToIso(b.entry && b.entry.date) || '0000-00-00';
        if (isoA !== isoB) return isoB.localeCompare(isoA);
        return a.idx - b.idx;
      })
      .map(wrap => wrap.entry);
  }

  /**
   * Ekranın sağ alt köşesinde 3.4 saniye boyunca bilgi veya uyarı bildirimi (toast) gösterir.
   * @param {string} msg - Gösterilecek mesaj
   */
  function showToast(msg) {
    const el = document.getElementById('studioToast');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => { el.style.display = 'none'; }, 3400);
  }

  /**
   * Bloklayıcı `confirm()` yerine özel onay penceresini açar.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: `#confirmModal` zaten açıkken ikinci bir onay isteği geldiğinde `pendingConfirmCallback` sessizce ezilerek kullanıcının farklı bir kaydı yanlışlıkla silmesine yol açabiliyordu.
   * (b) Uygulanan Çözüm: Onay penceresi açıkken gelen eşzamanlı çağrılar reddedilerek bekleyen onay geri çağrımı korundu.
   * @param {string} message - Onay sorusu metni
   * @param {Function} onYes - Kullanıcı onayladığında çağrılacak fonksiyon
   */
  function showConfirmModal(message, onYes) {
    const textEl = document.getElementById('confirmModalText');
    const modalEl = document.getElementById('confirmModal');
    if (modalEl && modalEl.style.display === 'flex') {
      showToast('Lütfen önce açık onay penceresini yanıtlayın.');
      return;
    }
    if (textEl) textEl.textContent = message;
    KS.ui.pendingConfirmCallback = onYes;
    if (modalEl) modalEl.style.display = 'flex';
  }

  /**
   * Özel onay penceresini kapatır ve bekleyen geri çağrımı sıfırlar.
   */
  function closeConfirmModal() {
    const modalEl = document.getElementById('confirmModal');
    if (modalEl) modalEl.style.display = 'none';
    KS.ui.pendingConfirmCallback = null;
  }

  /**
   * Özel onay modalındaki "Evet, Onayla" düğmesine tıklama dinleyicisini bir kez bağlar.
   */
  function bindConfirmModal() {
    const yesBtn = document.getElementById('confirmModalYesBtn');
    if (!yesBtn || yesBtn.dataset.bound === '1') return;
    yesBtn.dataset.bound = '1';
    yesBtn.addEventListener('click', function () {
      const cb = KS.ui.pendingConfirmCallback;
      closeConfirmModal();
      if (typeof cb === 'function') cb();
    });
  }

  /**
   * Editör katmanında yerel `data:application/pdf;base64,...` verisini tarayıcının
   * `data:` üst-çerçeve engelini aşan geçici bir `Blob` URL'sine dönüştürerek
   * (veya doğrulanmış dış `http:`/`https:` URL'sini kullanarak) yeni sekmede açar
   * ya da dosya olarak indirir.
   *
   * [TESPİT EDİLEN SÜRÜM: V9.19.0] -> [DÜZELTİLEN SÜRÜM: V9.19.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Chromium `data:application/pdf` ve kısıtlı önizleme `iframe`
   *     bağlantılarının yeni sekmede doğrudan açılmasını veya indirilmesini engelliyordu.
   * (b) Uygulanan Çözüm: Üst editör penceresinde `Blob` URL üretimi (`URL.createObjectURL`) ve
   *     geçici bellek temizliği (`URL.revokeObjectURL`) ile yeni sekme/indirme desteği sağlandı.
   */
  function openStaticPdfOrUrlInNewTab(rawHref, mode = 'open', downloadName = 'belge.pdf') {
    const cleaned = String(rawHref || '').trim();
    if (!cleaned) return false;

    const cleanName = String(downloadName || 'belge.pdf').replace(/[^A-Za-z0-9._-]+/g, '-');
    const finalName = cleanName.toLowerCase().endsWith('.pdf') ? cleanName : (cleanName + '.pdf');

    const base64Match = cleaned.match(/^data:application\/pdf;base64,([A-Za-z0-9+/=]+)$/i);
    if (base64Match && typeof Blob === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      try {
        const binaryStr = atob(base64Match[1]);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: 'application/pdf' });
        const blobUrl = URL.createObjectURL(blob);

        if (mode === 'download') {
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = finalName;
          a.style.display = 'none';
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => { try { URL.revokeObjectURL(blobUrl); } catch (e) {} }, 15000);
          return true;
        }

        const win = window.open(blobUrl, '_blank', 'noopener,noreferrer');
        if (!win) {
          const a = document.createElement('a');
          a.href = blobUrl;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.style.display = 'none';
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
        setTimeout(() => { try { URL.revokeObjectURL(blobUrl); } catch (e) {} }, 60000);
        return true;
      } catch (e) {
        showToast('Hata: PDF belgesi açılamadı.');
        return false;
      }
    }

    const extUrl = sanitizeExternalUrl(cleaned, '');
    if (extUrl) {
      if (mode === 'download') {
        const a = document.createElement('a');
        a.href = extUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.download = finalName;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
        return true;
      }
      const win = window.open(extUrl, '_blank', 'noopener,noreferrer');
      if (!win) {
        const a = document.createElement('a');
        a.href = extUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      return true;
    }

    return false;
  }

  KS.utils = {
    escapeHtml,
    sanitizeStaticMediaSrc,
    sanitizeExternalUrl,
    normalizeInternalOrExternalUrl,
    sanitizePublicRepoUrl,
    sanitizeEmailAddress,
    normalizeContactPhone,
    safeJsonForScript,
    isDossierPreviewPage,
    isActivityPreviewPage,
    isPetitionPreviewPage,
    isNewsPreviewPage,
    isValidPreviewPage,
    isValidPreviewAnchor,
    resolveRouteTokenToPreviewTarget,
    createUniqueId,
    toTrLower,
    slugifyTurkish,
    ensureUniqueSlug,
    normalizeSingleWordCategory,
    getNewsSummaryMaxLength,
    validateNewsSummaries,
    isItemSuspended,
    getActiveItems,
    sanitizeStatusTone,
    formatDossierOrderNumber,
    format24HourTime,
    formatTimeShort,
    getIsoDateString,
    formatTurkishDate,
    parseTurkishDateToIso,
    formatIsoDateTimeTr,
    isValidTimelineEntry,
    getValidTimelineEntries,
    sortTimelineEntriesDesc,
    showToast,
    showConfirmModal,
    closeConfirmModal,
    bindConfirmModal,
    openStaticPdfOrUrlInNewTab
  };

  KS.exportGlobals({
    escapeHtml,
    sanitizeStaticMediaSrc,
    sanitizeExternalUrl,
    normalizeInternalOrExternalUrl,
    sanitizePublicRepoUrl,
    sanitizeEmailAddress,
    normalizeContactPhone,
    safeJsonForScript,
    isDossierPreviewPage,
    isActivityPreviewPage,
    isPetitionPreviewPage,
    isNewsPreviewPage,
    isValidPreviewPage,
    isValidPreviewAnchor,
    resolveRouteTokenToPreviewTarget,
    createUniqueId,
    toTrLower,
    slugifyTurkish,
    ensureUniqueSlug,
    normalizeSingleWordCategory,
    getNewsSummaryMaxLength,
    validateNewsSummaries,
    isItemSuspended,
    getActiveItems,
    sanitizeStatusTone,
    formatDossierOrderNumber,
    format24HourTime,
    formatTimeShort,
    getIsoDateString,
    formatTurkishDate,
    parseTurkishDateToIso,
    formatIsoDateTimeTr,
    isValidTimelineEntry,
    getValidTimelineEntries,
    sortTimelineEntriesDesc,
    showToast,
    showConfirmModal,
    closeConfirmModal,
    openStaticPdfOrUrlInNewTab
  });
});
