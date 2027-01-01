/**
 * @fileoverview Çok sayfalı statik site çıktısı (`index.html`, `kamusal-dosyalar.html`,
 * `<slug>.html`, `hakkinda.html`) için semantik HTML5 gövde üreticilerini sağlar:
 * - `buildOverviewPage` -> `index.html` (`Dosya Masası`)
 * - `buildDossiersPage` -> `kamusal-dosyalar.html` (`Kamusal Dosyalar` dizin & arama odası)
 * - `buildSingleDossierPage` -> `<slug>.html` (her kamusal dosyanın tam bağımsız sayfası)
 * - `buildAboutPage` -> `hakkinda.html` (`Hakkında`)
 */
window.KarapurcekStudio.registerModule('generator/live-site-pages', function (KS) {
  'use strict';

  const {
    escapeHtml,
    sanitizeStaticMediaSrc,
    sanitizeExternalUrl,
    sanitizeEmailAddress,
    normalizeContactPhone,
    sanitizeStatusTone,
    normalizeSingleWordCategory,
    formatTurkishDate,
    parseTurkishDateToIso,
    formatIsoDateTimeTr,
    getValidTimelineEntries,
    sortTimelineEntriesDesc,
    getActiveItems,
    formatDossierOrderNumber
  } = KS.utils;


  /* [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: Kullanıcı slug alanını düzenlerken henüz odak dışına çıkmadan canlı önizleme veya indirme tetiklendiğinde boşluklu/geçersiz/yinelenen HTML `id="dosya-..."` değerleri oluşabiliyor; kategori metnindeki kenar boşluğu veya büyük-küçük harf farkı nedeniyle kategori filtre düğmeleri kartları gizleyebiliyor; boş `## ` başlık veya eksik metrik etiketleri bozuk HTML üretiyordu.
   * (b) Uygulanan Çözüm: Ortak slug haritası, `Map` tabanlı kategori tekilleştirmesi, trimlenmiş `data-category` eşlemesi ve boş alt başlık/metrik koruması eklendi.
   *
   * [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Tüm sayfalar tek `index.html` içi hash bağlantılarıyla bağlandığı için her kamusal dosyanın taranabilir bağımsız `.html` URL'si oluşmuyordu.
   * (b) Uygulanan Çözüm: Slug ve çakışma çözümlemesi `slug-resolver.js` (`buildSiteRouteTable`) modülüne taşındı; tüm iç bağlantılar gerçek `.html` dosyalarına yönlendirildi ve her dosya için `buildSingleDossierPage` eklendi. */

  /**
   * Dosya ana metnindeki düz metin, `## Alt Başlık` ve `- Madde` yapısını
   * ham HTML çalıştırmadan güvenli biçimde HTML paragraf, alt başlık ve listelere dönüştürür.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: `kamusal-dosyalar.html` bağımsız sayfasında sayfa başlığı `<h1>`, dosya başlığı `<h2>` düzeyine yükseltildiğinde `renderStructuredDossierBody` içindeki `<h4>` alt başlıkları `h2 -> h4` seviye atlamasına yol açarak ekran okuyucu belge anahattını bozuyordu.
   * (b) Uygulanan Çözüm: `## Alt Başlık` etiketleri kesintisiz başlık hiyerarşisi (`h1 -> h2` veya `h2 -> h3`) için parametrik düzeye çekildi.
   * @param {string} rawBody - Ham dosya metni
   * @param {'h2'|'h3'} [headingTag='h2'] - Alt başlık etiketi
   * @returns {string} Kaçışlanmış semantik HTML parçası
   */
  function renderInlineSafeContent(text, linkOptions) {
    if (KS.generator && typeof KS.generator.renderInlineLinksInText === 'function') {
      return KS.generator.renderInlineLinksInText(text, linkOptions);
    }
    return escapeHtml(text);
  }

  function renderInlineBoldSafe(text) {
    if (KS.generator && typeof KS.generator.formatInlineBoldText === 'function') {
      return KS.generator.formatInlineBoldText(text);
    }
    return escapeHtml(text);
  }

  /* [TESPİT EDİLEN SÜRÜM: V9.28.2] -> [DÜZELTİLEN SÜRÜM: V9.29.0]
   * [HATA NEDENİ] Ana sayfa dizin ve aktivite özet kartları metni doğrudan sabit karakter
   * indeksinden keserek Türkçe kelimeleri ortadan bölüyor ("...belgeleyen; to...") ve varsa
   * `*kalın*`/`**kalın**` yıldız işaretlerini kartta ham bırakıyordu.
   * [ÇÖZÜM VE ÖNLEM] `truncateExcerptWords` yıldız işaretlerini soyup yalnızca kelime sınırında
   * temiz kısaltma uygular (`haberler.html` kırpmasız tam özet kuralı etkilenmez). */
  function truncateExcerptWords(rawText, maxLen = 165) {
    const raw = String(rawText || '');
    const stripped = (KS.generator && typeof KS.generator.stripInlineBoldMarkers === 'function')
      ? KS.generator.stripInlineBoldMarkers(raw)
      : raw;
    const clean = stripped.replace(/\s+/g, ' ').trim();
    if (!clean || clean.length <= maxLen) return clean;
    const limit = Math.max(20, maxLen - 1);
    const sliced = clean.slice(0, limit).trim();
    const lastSpace = sliced.lastIndexOf(' ');
    const cut = (lastSpace >= Math.floor(limit * 0.55)) ? sliced.slice(0, lastSpace) : sliced;
    return cut.replace(/[,;:\-–—]+$/g, '').trim() + '…';
  }

  function renderPetitionDraftSafe(text) {
    if (KS.generator && typeof KS.generator.formatPetitionDraftHtml === 'function') {
      return KS.generator.formatPetitionDraftHtml(text);
    }
    return renderInlineBoldSafe(String(text || '').replace(/\r\n?/g, '\n').trim());
  }

  function renderPetitionDraftBlocksSafe(text) {
    if (KS.generator && typeof KS.generator.formatPetitionDraftBlocksHtml === 'function') {
      return KS.generator.formatPetitionDraftBlocksHtml(text);
    }
    const fallbackHtml = renderPetitionDraftSafe(text);
    return { html: fallbackHtml, blockCount: fallbackHtml ? 1 : 0 };
  }

  function countPetitionDraftCharsSafe(text) {
    if (KS.generator && typeof KS.generator.countPetitionDraftCharacters === 'function') {
      return KS.generator.countPetitionDraftCharacters(text);
    }
    return String(text || '').replace(/\r\n?/g, '\n').trim().length;
  }

  function resolveUniversalLink(rawRef, st, routeTable, fromEntry) {
    if (KS.generator && typeof KS.generator.resolveStaticPageHref === 'function') {
      return KS.generator.resolveStaticPageHref(rawRef, {
        state: st,
        routeTable,
        fromEntry
      });
    }
    const ext = sanitizeExternalUrl(rawRef, '');
    return ext
      ? { kind: 'external', href: ext, canonicalRef: ext, labelHint: '', entry: null }
      : { kind: 'invalid', href: '', canonicalRef: '', labelHint: '', entry: null };
  }

  function renderResolvedAnchorTag(resolved, labelText, cssClass) {
    if (!resolved || resolved.kind === 'invalid' || !resolved.href) return '';
    const cls = cssClass || (resolved.kind === 'external' ? 'evidence-ext-link' : 'inline-internal-link');
    const text = String(labelText || '').trim() || resolved.labelHint || resolved.canonicalRef || resolved.href;
    if (resolved.kind === 'external') {
      return `<a class="${escapeHtml(cls)}" href="${escapeHtml(resolved.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)} ↗</a>`;
    }
    return `<a class="${escapeHtml(cls)}" href="${escapeHtml(resolved.href)}">${escapeHtml(text)}</a>`;
  }

  function formatPdfSizeLabel(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return Math.round(n / 1024) + ' KB';
    return (n / (1024 * 1024)).toFixed(1).replace('.', ',') + ' MB';
  }

  const SCOPE_MEDIA_SLOT_MARKER = '<!--__KPM_SCOPE_MEDIA_SLOT__-->';

  function renderStructuredDossierBody(rawBody, headingTag = 'h2', linkOptions = null, scopeMediaSlot = null, inlineImageCtx = null) {
    const safeTag = (headingTag === 'h3') ? 'h3' : 'h2';
    const lines = String(rawBody || '').replace(/\r\n/g, '\n').split('\n');
    const blocks = [];
    let paragraphLines = [];
    let listItems = [];
    let insideScopeSection = false;
    const imgApi = (KS.generator && KS.generator.inlineImage) || null;
    const canInlineImages = Boolean(inlineImageCtx && inlineImageCtx.hasAnyImage && imgApi);

    function flushParagraph() {
      if (!paragraphLines.length) return;
      const joined = paragraphLines.join(' ');
      if (canInlineImages) {
        const splitBlocks = inlineImageCtx.splitTextIntoParagraphAndFigureBlocks(
          joined,
          'dossier-paragraph',
          txt => renderInlineSafeContent(txt, linkOptions)
        );
        splitBlocks.forEach(blk => blocks.push(blk));
      } else {
        blocks.push(`<p class="dossier-paragraph">${renderInlineSafeContent(joined, linkOptions)}</p>`);
      }
      paragraphLines = [];
    }

    function flushList() {
      if (!listItems.length) return;
      const itemsHtml = listItems.map(item => `<li>${renderInlineSafeContent(item, linkOptions)}</li>`).join('');
      blocks.push(`<ul class="dossier-list">${itemsHtml}</ul>`);
      listItems = [];
    }

    function flushScopeMediaIfNeeded() {
      if (insideScopeSection && scopeMediaSlot && !scopeMediaSlot.inserted) {
        if (scopeMediaSlot.marker) {
          blocks.push(scopeMediaSlot.marker);
          scopeMediaSlot.inserted = true;
        } else if (scopeMediaSlot.html) {
          blocks.push(scopeMediaSlot.html);
          scopeMediaSlot.inserted = true;
        }
      }
      insideScopeSection = false;
    }

    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) {
        flushParagraph();
        flushList();
        return;
      }
      /* [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
       * (a) Hata ve Gerçek Hayat Etkisi: Boş '## ' başlık veya boş madde satırları anlamsız boş alt başlık/liste öğesi üretiyordu.
       * (b) Uygulanan Çözüm: Yalnızca boş olmayan alt başlık ve liste öğeleri HTML çıktısına alındı. */
      if (trimmed.startsWith('## ')) {
        flushParagraph();
        flushList();
        flushScopeMediaIfNeeded();
        const headingText = trimmed.slice(3).trim();
        if (headingText) {
          blocks.push(`<${safeTag} class="dossier-subheading">${escapeHtml(headingText)}</${safeTag}>`);
          const loweredHeading = (KS.utils && typeof KS.utils.toTrLower === 'function')
            ? KS.utils.toTrLower(headingText)
            : headingText.toLowerCase();
          if (loweredHeading.indexOf('dosya kapsam') === 0) {
            insideScopeSection = true;
          }
        }
        return;
      }
      if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
        flushParagraph();
        const itemText = trimmed.slice(2).trim();
        if (itemText) {
          if (canInlineImages) {
            const tokens = imgApi.splitTextByImageTokens(itemText);
            const hasMatchingToken = tokens.some(part => part.type === 'image-token' && inlineImageCtx.hasImageKey(part.key));
            if (hasMatchingToken) {
              let seenImage = false;
              let textBuf = '';
              tokens.forEach(part => {
                if (part.type === 'image-token' && inlineImageCtx.hasImageKey(part.key)) {
                  const cleanBuf = textBuf.trim();
                  if (!seenImage) {
                    if (cleanBuf) listItems.push(cleanBuf);
                    flushList();
                    seenImage = true;
                  } else if (cleanBuf) {
                    blocks.push(`<p class="dossier-paragraph">${renderInlineSafeContent(cleanBuf, linkOptions)}</p>`);
                  }
                  blocks.push(inlineImageCtx.consumeInlineFigure(part.key));
                  textBuf = '';
                } else {
                  textBuf += part.type === 'text' ? part.value : part.raw;
                }
              });
              const tail = textBuf.trim();
              if (tail) {
                blocks.push(`<p class="dossier-paragraph">${renderInlineSafeContent(tail, linkOptions)}</p>`);
              }
              return;
            }
          }
          listItems.push(itemText);
        }
        return;
      }
      flushList();
      paragraphLines.push(trimmed);
    });

    flushParagraph();
    flushList();
    flushScopeMediaIfNeeded();
    return blocks.join('\n');
  }

  /**
   * Yerel yurttaş aktivitesi kartını tıklanabilir, yüksek kontrastlı HTML5 `<a href="...">`
   * bağlantı bileşeni olarak üretir; ziyaretçiyi aktivitenin kendi bağımsız detay
   * sayfasına (`<slug>.html`) yönlendirir.
   * @param {Object} act - Etkinlik/aktivite nesnesi
   * @param {Object} routeTable - `buildSiteRouteTable` çıktısı
   * @param {Object} [options] - `{ headingTag?: 'h2'|'h3', site?: Object, index?: number }`
   * @returns {string} `<a class="activity-card-link">` HTML metni
   */
  function renderActivityCardHtml(act, routeTable, options) {
    const a = act || {};
    const opts = (options && typeof options === 'object') ? options : {};
    const safeHeading = (opts.headingTag === 'h2') ? 'h2' : 'h3';
    const actId = String(a.id || 'etkinlik').trim();
    const actEntry = (routeTable && routeTable.byActivity && routeTable.byActivity.get(a)) || null;
    const href = actEntry ? actEntry.filename : 'yurttas-etkinlikleri.html';
    const canonicalUrl = actEntry ? actEntry.canonicalUrl : '';
    const position = Number.isInteger(opts.index) ? (opts.index + 1) : 1;
    const categoryLabel = normalizeSingleWordCategory(a.category || 'Yurttaş');
    const statusLabel = String(a.status || 'Düzenli Çağrı').trim();
    const shortSummary = truncateExcerptWords(a.summary || a.purpose || '', 160);
    const updIso = parseTurkishDateToIso(a.updatedAt) || parseTurkishDateToIso(a.date);
    const updTr = formatTurkishDate(updIso) || '-';

    let contextCue = '';
    if (a.activityType === 'bus-observations') {
      const obsCount = Array.isArray(a.observations) ? a.observations.length : 0;
      contextCue = obsCount > 0
        ? `${obsCount} saha gözlemi`
        : 'Saha gözlemleri arşivi';
    } else if (a.activityType === 'petition') {
      const gen = KS.generator || {};
      const chSummary = (typeof gen.summarizeEffectivePetitionChannels === 'function')
        ? gen.summarizeEffectivePetitionChannels(a.petition)
        : null;
      const readyCount = chSummary
        ? chSummary.readyCount
        : ((a.petition && Array.isArray(a.petition.readyPetitions)) ? a.petition.readyPetitions.length : 0);
      const chCount = chSummary
        ? chSummary.visibleCount
        : ((a.petition && Array.isArray(a.petition.channels)) ? a.petition.channels.length : 0);
      if (readyCount > 0 && chCount > 0) {
        contextCue = `${readyCount} hazır dilekçe · ${chCount} kurum kanalı`;
      } else if (readyCount > 0) {
        contextCue = `${readyCount} hazır dilekçe`;
      } else {
        contextCue = 'Ortak dilekçe çağrısı';
      }
    } else {
      const hasActiveDossier = Boolean(
        a.relatedDossierSlug &&
        routeTable &&
        Array.isArray(routeTable.dossierPages) &&
        routeTable.dossierPages.some(p => p && p.slug === a.relatedDossierSlug)
      );
      contextCue = hasActiveDossier ? 'Kalıcı dosya bağlantılı' : 'Açık yurttaş katılımı';
    }

    return `
        <a id="etkinlik-${escapeHtml(actId)}" class="activity-card-link" href="${escapeHtml(href)}" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
          <meta itemprop="position" content="${position}">
          ${canonicalUrl ? `<link itemprop="url" href="${escapeHtml(canonicalUrl)}">` : ''}
          <div class="activity-card-top">
            <span class="activity-cat-pill">${escapeHtml(categoryLabel)}</span>
            <span class="status-tag tone-official">${escapeHtml(statusLabel)}</span>
          </div>
          <${safeHeading} class="activity-title" itemprop="name">${escapeHtml(a.title || 'Yerel Yurttaş Aktivitesi')}</${safeHeading}>
          ${shortSummary ? `<p class="activity-summary">${escapeHtml(shortSummary)}</p>` : ''}
          <div class="activity-card-meta-strip">
            <span class="activity-context-cue">${escapeHtml(contextCue)}</span>
            <span class="activity-updated-cue">${updIso ? `<time datetime="${escapeHtml(updIso)}">${escapeHtml(updTr)}</time>` : escapeHtml(updTr)}</span>
          </div>
          <div class="activity-card-foot">
            <span class="activity-open-cue">Detayları incele / Katıl <span class="cue-arrow" aria-hidden="true">→</span></span>
          </div>
        </a>`;
  }

  /**
   * Sayfa 1 (`index.html` — Dosya Masası): Açık matbaa / yurttaş ızgarası düzeniyle
   * asimetrik başlık kompozisyonu, canlı kayıt özeti, sıcak kum yayın ilkesi şeridi
   * ve her dosya kartını kendi `<slug>.html` sayfasına bağlayan dosya dizinini üretir.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Eski `buildMastheadSection`, tüm tam dosya makaleleri ve Hakkımda bölümüyle aynı HTML sayfasına gömülüydü ve kartlar yalnızca aynı sayfa içindeki `#dosya-...` çapasına kaydırıyordu.
   * (b) Uygulanan Çözüm: `buildOverviewPage` bağımsız `index.html` sayfası olarak ayrıldı ve alt şerit `kamusal-dosyalar.html` / `hakkimda.html` sayfalarına bağlandı.
   *
   * [TESPİT EDİLEN SÜRÜM: V3.0.0] -> [DÜZELTİLEN SÜRÜM: V3.1.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Anasayfadaki `Dosya Dizini` öğeleri düz üst çizgili bağlantılar olarak kaldığından kullanıcıda doğrudan tıklama ve inceleme isteği uyandıran görsel belirginlik (affordance) zayıftı.
   * (b) Uygulanan Çözüm: Her dosya öğesi özgürlük mavisi SVG belge/numara rozeti (`.directory-icon-badge`), veri özet şeridi (`.directory-data-strip`) ve etkileşimli eylem göstergesi (`.directory-open-cue`) taşıyan yüksek affordance kart yapısına yükseltildi.
   *
   * [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Anasayfa kartları ve eylem düğmeleri `#kamusal-dosyalar/dosya-...` ve `#hakkimda` hash bağlantılarına gidiyordu.
   * (b) Uygulanan Çözüm: Her kart doğrudan kendi `<slug>.html` sayfasına, eylem düğmeleri `kamusal-dosyalar.html` ve `hakkimda.html` sayfalarına gerçek `<a href>` bağlantısı olarak bağlandı.
   *
   * [TESPİT EDİLEN SÜRÜM: V4.0.0] -> [DÜZELTİLEN SÜRÜM: V5.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Ana sayfa "Son Güncelleme" tarihi semantik `<time itemprop="dateModified">` taşımıyordu ve dosya dizini Schema.org HTML5 Microdata işaretlemesine sahip değildi.
   * (b) Uygulanan Çözüm: Tarih öğesi `<time itemprop="dateModified">` ile sarıldı, `ItemList` HTML5 Microdata işaretlemesi eklendi ve alt köprü açıklaması Zero-JS kategori/durum süzgecine göre güncellendi.
   * @param {Object} st - Güncel editör durum nesnesi
   * @param {Object} routeTable - `buildSiteRouteTable` çıktısı
   * @returns {string} `index.html` ana içerik HTML metni
   */
  function buildOverviewPage(st, routeTable) {
    const site = st.site || {};
    const geo = KS.generator.resolveGeoContext(site);
    const dossierPages = Array.isArray(routeTable && routeTable.dossierPages) ? routeTable.dossierPages : [];
    const safeDossiers = dossierPages.map(p => p.dossier);
    const activities = (routeTable && Array.isArray(routeTable.activityPages))
      ? routeTable.activityPages.map(p => p.activity).filter(Boolean)
      : (typeof getActiveItems === 'function' ? getActiveItems(st.activities) : []);
    const featuredActivities = activities.slice(0, 3);
    const navDossiers = site.navDossiersLabel || 'Kamusal Dosyalar';
    const navActivities = site.navActivitiesLabel || 'Etkinlikler';
    const navAbout = site.navAboutLabel || 'Hakkında';
    const summary = (KS.utils && typeof KS.utils.computeOpenRecordSummary === 'function')
      ? KS.utils.computeOpenRecordSummary(st)
      : {
          dossierCount: dossierPages.length,
          timelineCount: safeDossiers.reduce((sum, d) => sum + (d ? getValidTimelineEntries(d.timeline).length : 0), 0),
          activityCount: activities.length,
          lastUpdatedIso: '',
          lastUpdatedDisplay: '—'
        };
    const hasAnyTimeline = Number(summary.timelineCount) > 0;

    return `  <section class="overview-hero" aria-labelledby="platform-ana-baslik">
    <div class="container">
      <div class="overview-grid">
        <div class="overview-lead-col">
          <p class="eyebrow-line">${escapeHtml(site.heroEyebrow || `${geo.city} • ${geo.district} • ${geo.placeName}`)}</p>
          <h1 id="platform-ana-baslik" class="hero-display-title">${escapeHtml(site.heroTitle || `${geo.placeName} Kalıcı Kent Dosyaları`)}</h1>
          <p class="hero-lead-copy">${escapeHtml(site.heroLead || '')}</p>
          <div class="action-row">
            <a class="civic-btn" href="kamusal-dosyalar.html">
              <span>${escapeHtml(navDossiers)}</span>
              <span class="btn-arrow" aria-hidden="true">→</span>
            </a>
            <a class="civic-btn civic-btn-ghost" href="yurttas-etkinlikleri.html">
              <span>${escapeHtml(navActivities)}</span>
            </a>
            <a class="civic-btn civic-btn-ghost" href="hakkinda.html">
              <span>${escapeHtml(navAbout)}</span>
            </a>
          </div>
        </div>

        <aside class="civic-tally" aria-label="Kamusal kayıt özeti">
          <h2 class="tally-heading">Açık Kayıt Özeti</h2>
          <dl class="tally-grid">
            <div class="tally-item">
              <dt>Takip Dosyası</dt>
              <dd class="tally-num">${String(summary.dossierCount).padStart(2, '0')}</dd>
            </div>
            ${hasAnyTimeline ? `
            <div class="tally-item">
              <dt>Günlük Kaydı</dt>
              <dd class="tally-num">${String(summary.timelineCount).padStart(2, '0')}</dd>
            </div>
            ` : ''}
            <div class="tally-item">
              <dt>Yurttaş Etkinliği</dt>
              <dd class="tally-num">${String(summary.activityCount).padStart(2, '0')}</dd>
            </div>
            <div class="tally-item">
              <dt>Son Güncelleme</dt>
              <dd class="tally-date">${summary.lastUpdatedIso ? `<time itemprop="dateModified" datetime="${escapeHtml(summary.lastUpdatedIso)}">${escapeHtml(summary.lastUpdatedDisplay)}</time>` : '—'}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  </section>

  ${site.manifesto ? `
  <section class="manifesto-band" aria-label="Yayın ilkesi">
    <div class="container">
      <p class="manifesto-statement">${escapeHtml(site.manifesto)}</p>
    </div>
  </section>
  ` : ''}

  <section class="directory-section" aria-labelledby="dosya-dizini-baslik">
    <div class="container">
      <div class="section-rule-head">
        <div>
          <h2 id="dosya-dizini-baslik" class="section-heading">Mahalle Dosyaları Dizini</h2>
          <p class="section-subnote">${escapeHtml(geo.fullPlaceLabel)} kent sorunları; sorumlu kurum, kanıt bağlantısı${hasAnyTimeline ? ', çözüm önerisi ve tarihli süreç günlüğüyle' : ' ve çözüm önerisiyle'} izlenir.</p>
        </div>
        <span class="section-count-note">${dossierPages.length} aktif dosya</span>
      </div>

      ${dossierPages.length === 0 ? `
        <div class="empty-view-note">Henüz yayımlanmış kamusal takip dosyası bulunmuyor.</div>
      ` : `
      <nav class="directory-grid" aria-label="Kamusal dosya dizini" itemprop="mainEntity" itemscope itemtype="https://schema.org/ItemList">
        <meta itemprop="numberOfItems" content="${dossierPages.length}">
        ${dossierPages.map((entry, idx) => {
          const d = entry.dossier || {};
          const tone = sanitizeStatusTone(d.statusTone);
          const updatedIso = parseTurkishDateToIso(d.updatedAt);
          const updatedTr = formatTurkishDate(updatedIso) || '-';
          const numTag = formatDossierOrderNumber(idx);
          const institution = String(d.responsibleInstitution || '').trim();
          const metricsCount = Array.isArray(d.keyMetrics) ? d.keyMetrics.length : 0;
          const scopeImgCount = Array.isArray(d.scopeImages)
            ? d.scopeImages.filter(img => img && img.src).length
            : 0;
          const pdfCount = Array.isArray(d.pdfDocuments)
            ? d.pdfDocuments.filter(doc => doc && (doc.title || doc.pdfSrc || doc.externalUrl)).length
            : 0;
          const timelineCount = getValidTimelineEntries(d.timeline).length;
          const statsParts = [];
          if (metricsCount > 0) statsParts.push(metricsCount + ' veri');
          if (scopeImgCount > 0) statsParts.push(scopeImgCount + ' görsel');
          if (pdfCount > 0) statsParts.push(pdfCount + ' belge');
          if (timelineCount > 0) statsParts.push(timelineCount + ' kayıt');
          const statsLabel = statsParts.join(' · ');
          const firstMetric = metricsCount > 0 ? d.keyMetrics[0] : null;
          const primaryMetric = firstMetric
            ? [firstMetric.label, firstMetric.value].map(v => String(v || '').trim()).filter(Boolean).join(': ')
            : '';
          const shortExcerpt = truncateExcerptWords(d.summary || '', 165);
          return `
            <a class="directory-entry" href="${escapeHtml(entry.filename)}" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
              <meta itemprop="position" content="${idx + 1}">
              <link itemprop="url" href="${escapeHtml(entry.canonicalUrl)}">
              <div class="directory-entry-head">
                <span class="directory-icon-badge" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                  <span class="directory-num">${escapeHtml(numTag)}</span>
                </span>
                <div class="directory-meta-stack">
                  <span class="directory-cat">${escapeHtml(normalizeSingleWordCategory(d.category))}</span>
                  <span class="status-tag tone-${escapeHtml(tone)}">${escapeHtml(d.statusBadge)}</span>
                </div>
              </div>
              <h3 class="directory-title" itemprop="name">${escapeHtml(d.title)}</h3>
              ${shortExcerpt ? `<p class="directory-excerpt">${escapeHtml(shortExcerpt)}</p>` : ''}
              ${institution ? `<p class="directory-institution-cue"><strong>İlgili Kurum:</strong> ${escapeHtml(institution)}</p>` : ''}
              ${(primaryMetric || statsLabel) ? `
              <div class="directory-data-strip">
                ${primaryMetric ? `<span class="directory-metric-cue">${escapeHtml(primaryMetric)}</span>` : ''}
                ${statsLabel ? `<span class="directory-stats-cue">${escapeHtml(statsLabel)}</span>` : ''}
              </div>
              ` : ''}
              <div class="directory-foot">
                <span class="directory-updated">Güncelleme: ${updatedIso ? `<time datetime="${escapeHtml(updatedIso)}">${escapeHtml(updatedTr)}</time>` : escapeHtml(updatedTr)}</span>
                <span class="directory-open-cue">Dosyayı incele <span class="cue-arrow" aria-hidden="true">→</span></span>
              </div>
            </a>
          `;
        }).join('')}
      </nav>
      `}
    </div>
  </section>

  <section id="yurttas-aktiviteleri" class="activities-section" aria-labelledby="yurttas-aktiviteleri-baslik">
    <div class="container">
      <div class="section-rule-head">
        <div>
          <h2 id="yurttas-aktiviteleri-baslik" class="section-heading">Yerel Yurttaş Aktiviteleri</h2>
          <p class="section-subnote">${escapeHtml(geo.placeName)} sakinlerinin ücretsiz, açık katılımlı otobüs saha gözlemleri, ortak dilekçe çalışmaları ve kamusal takip adımları.</p>
        </div>
        <a class="civic-btn civic-btn-ghost" href="yurttas-etkinlikleri.html">
          <span>Tüm Etkinlikler (${activities.length})</span>
          <span class="btn-arrow" aria-hidden="true">→</span>
        </a>
      </div>
      ${featuredActivities.length === 0 ? `
        <div class="empty-view-note">Henüz eklenmiş yerel yurttaş aktivitesi bulunmuyor.</div>
      ` : `
      <div class="activities-grid" itemscope itemtype="https://schema.org/ItemList">
        <meta itemprop="numberOfItems" content="${featuredActivities.length}">
        ${featuredActivities.map((act, idx) => renderActivityCardHtml(act, routeTable, { headingTag: 'h3', site, index: idx })).join('')}
      </div>
      `}
    </div>
  </section>`;
  }

  /**
   * Sayfa 2 (`kamusal-dosyalar.html` — Kamusal Dosyalar): Kategori sekmeleri, canlı
   * Türkçe arama, yapışkan fihrist ve her dosya özet kartından `<slug>.html`
   * bağımsız sayfasına bağlanan arşiv dizini sayfasını üretir.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Eski `buildDossiersSection`, Dosya Masası ve Hakkımda ile aynı sayfada `<h2>` alt bölümü olarak render ediliyor ve metriklerde 3 katmanlı kutu yığını üretiyordu.
   * (b) Uygulanan Çözüm: `buildDossiersPage` bağımsız `kamusal-dosyalar.html` sayfası (`<h1> -> <h2> -> <h3>`), 2 sütunlu okuma odası fihristi, 1 katmanlı çizgili veri cetveli ve `aria-live` sayaç ile yeniden kuruldu.
   *
   * [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Arşivdeki dosya başlıkları ve fihrist bağlantıları tek-HTML içi çapa kaydırmasına (`#kamusal-dosyalar/dosya-...`) bağlıydı.
   * (b) Uygulanan Çözüm: Tüm fihrist, başlık ve devam bağlantıları her dosyanın kendi `<slug>.html` URL'sine bağlandı; eski tek-sayfa odak düğmesi kaldırıldı.
   *
   * [TESPİT EDİLEN SÜRÜM: V4.0.0] -> [DÜZELTİLEN SÜRÜM: V5.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Kategori düğmeleri `onclick="setCategoryFilter(...)"`, arama kutusu `oninput="filterDossiers()"` ile JS çalışma zamanına bağımlıydı; breadcrumb ve arşiv listesi Microdata taşımıyordu.
   * (b) Uygulanan Çözüm: Saf HTML5 `<input type="radio">` + `<label>` kategori sekmeleri, `<details>`/`<summary>` durum tonu süzgeci, CSS sayaç/boş-durum sıfırlama etiketleri ve Schema.org `BreadcrumbList`/`ItemList` Microdata kuruldu.
   * @param {Object} st - Güncel editör durum nesnesi
   * @param {Object} routeTable - `buildSiteRouteTable` çıktısı
   * @returns {string} `kamusal-dosyalar.html` ana içerik HTML metni
   */
  function buildDossiersPage(st, routeTable) {
    const site = st.site || {};
    const gen = KS.generator;
    const geo = gen.resolveGeoContext(site);
    const dossierPages = Array.isArray(routeTable && routeTable.dossierPages) ? routeTable.dossierPages : [];
    const navOverview = site.navOverviewLabel || 'Dosya Masası';
    const navDossiers = site.navDossiersLabel || 'Kamusal Dosyalar';
    const dossiersCanonical = (routeTable && routeTable.corePages && routeTable.corePages['kamusal-dosyalar'] && routeTable.corePages['kamusal-dosyalar'].canonicalUrl) || '';
    const breadcrumbHtml = gen.buildBreadcrumbMicrodataHtml([
      { label: navOverview, href: 'index.html' },
      { label: navDossiers, canonicalUrl: dossiersCanonical, isCurrent: true }
    ]);
    const filterModel = gen.buildDossierFilterModel(dossierPages.map(p => p.dossier));
    const hasAnyTimeline = dossierPages.some(p => p && p.dossier && getValidTimelineEntries(p.dossier.timeline).length > 0);

    return `  <section class="dossiers-header-band" aria-labelledby="dosyalar-baslik">
    <div class="container">
      ${breadcrumbHtml}
      <div class="dossiers-header-row">
        <div>
          <h1 id="dosyalar-baslik" class="view-page-title">${escapeHtml(navDossiers)}</h1>
          <p class="view-page-lead">Doğrulanabilir veri göstergeleri${hasAnyTimeline ? ', açık gerekçeler ve tarihli gelişme günlükleriyle' : ' ve açık gerekçelerle'} ${escapeHtml(geo.placeName)} dosyaları</p>
        </div>
      </div>
    </div>
  </section>

  <section class="dossiers-workspace" aria-label="Kamusal dosya arşivi">
    <div class="container">
      <div class="dossier-controls-bar">
        <div class="category-tabs" role="radiogroup" aria-label="Dosya kategorileri">
          <span class="cat-filter-option">
            <input type="radio" name="dossier-category" id="cat-filter-all" class="cat-filter-radio sr-only" checked>
            <label for="cat-filter-all" class="cat-filter-btn">Tümü (${filterModel.total})</label>
          </span>
          ${filterModel.categories.map(cat => `
          <span class="cat-filter-option">
            <input type="radio" name="dossier-category" id="cat-filter-${escapeHtml(cat.id)}" class="cat-filter-radio sr-only">
            <label for="cat-filter-${escapeHtml(cat.id)}" class="cat-filter-btn">${escapeHtml(cat.label)} (${cat.count})</label>
          </span>`).join('')}
        </div>

        <div class="archive-filter-controls">
          ${filterModel.tones.length > 1 ? `
          <details class="status-filter-disclosure">
            <summary class="status-filter-trigger" aria-label="Durum tonuna göre süz">
              <span class="status-filter-prefix">Durum:</span>
              <span class="status-filter-current">
                <span class="tone-active-label" data-for-tone="all">Tümü</span>
                ${filterModel.tones.map(t => `<span class="tone-active-label" data-for-tone="${escapeHtml(t.tone)}">${escapeHtml(t.label)}</span>`).join('')}
              </span>
              <span class="status-filter-chevron" aria-hidden="true">▾</span>
            </summary>
            <div class="status-filter-panel" role="radiogroup" aria-label="Durum tonu süzgeci">
              <div class="tone-filter-option">
                <input type="radio" name="dossier-tone" id="tone-filter-all" class="tone-filter-radio sr-only" checked>
                <label for="tone-filter-all" class="tone-filter-label">
                  <span>Tüm Durumlar</span>
                  <span class="tone-filter-count">${filterModel.total}</span>
                </label>
              </div>
              ${filterModel.tones.map(t => `
              <div class="tone-filter-option">
                <input type="radio" name="dossier-tone" id="tone-filter-${escapeHtml(t.tone)}" class="tone-filter-radio sr-only">
                <label for="tone-filter-${escapeHtml(t.tone)}" class="tone-filter-label">
                  <span class="tone-filter-name"><span class="tone-dot tone-dot-${escapeHtml(t.tone)}" aria-hidden="true"></span>${escapeHtml(t.label)}</span>
                  <span class="tone-filter-count">${t.count}</span>
                </label>
              </div>`).join('')}
            </div>
          </details>
          ` : ''}
          <span id="dossierResultCount" class="result-counter" aria-label="Görüntülenen dosya sayısı"></span>
        </div>
      </div>

      <div class="dossier-stream dossier-title-list" id="dossierStack" itemprop="mainEntity" itemscope itemtype="https://schema.org/ItemList">
        <meta itemprop="numberOfItems" content="${dossierPages.length}">
        ${dossierPages.length === 0 ? `
          <div class="empty-view-note">Henüz kamusal dosya eklenmemiş.</div>
        ` : dossierPages.map((entry, idx) => {
          const d = entry.dossier || {};
          const meta = filterModel.byDossier.get(d) || filterModel.dossierMetaByIndex[idx] || {
            catId: 'cat-0',
            catLabel: normalizeSingleWordCategory(d.category),
            tone: sanitizeStatusTone(d.statusTone)
          };
          const tone = meta.tone;
          const numTag = formatDossierOrderNumber(idx);

          return `
          <article id="dosya-${escapeHtml(entry.slug)}" class="dossier-article dossier-title-item" data-dossier-slug="${escapeHtml(entry.slug)}" data-cat-id="${escapeHtml(meta.catId)}" data-tone="${escapeHtml(tone)}" aria-labelledby="title-${escapeHtml(entry.slug)}" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
            <meta itemprop="position" content="${idx + 1}">
            <link itemprop="url" href="${escapeHtml(entry.canonicalUrl)}">
            <h2 id="title-${escapeHtml(entry.slug)}" class="dossier-title">
              <a class="dossier-title-link" href="${escapeHtml(entry.filename)}">
                <span class="dossier-title-main">
                  <span class="dossier-order-badge" aria-hidden="true">${escapeHtml(numTag)}</span>
                  <span itemprop="name">${escapeHtml(d.title)}</span>
                </span>
                <span class="dossier-title-arrow" aria-hidden="true">→</span>
              </a>
            </h2>
          </article>
          `;
        }).join('')}

        <div id="dossierEmptyState" class="empty-filter-box">
          <p>Seçili kategori ve durum süzgeciyle eşleşen kamusal dosya bulunamadı.</p>
          <div class="empty-filter-actions">
            <label for="cat-filter-all" class="civic-btn civic-btn-ghost">Tüm Kategoriler</label>
            ${filterModel.tones.length > 1 ? '<label for="tone-filter-all" class="civic-btn civic-btn-ghost">Tüm Durumlar</label>' : ''}
          </div>
        </div>
      </div>
    </div>
  </section>`;
  }

  /**
   * Bağımsız dosya sayfası (`<slug>.html`): Her yaşayan kamusal dosya için
   * kendi benzersiz URL'sinde tam metin, temel veri göstergeleri, eksiksiz
   * kronolojik günlük, yan fihrist ve önceki/sonraki dosya gezintisini üretir.
   *
   * [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Tek dosya mimarisinde her kamusal dosyanın kendi `<title>`, `canonical`, JSON-LD `Article` ve tam metin sayfası yoktu.
   * (b) Uygulanan Çözüm: Her dosya kaydını tek `<h1>` ve kesintisiz `h1 -> h2` hiyerarşisiyle kendi `<slug>.html` belgesine derleyen `buildSingleDossierPage` eklendi.
   *
   * [TESPİT EDİLEN SÜRÜM: V4.0.0] -> [DÜZELTİLEN SÜRÜM: V5.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: JSON-LD kaldırma sonrası `<slug>.html` sayfalarında `Article` ve `BreadcrumbList` yapısal verisi doğrudan HTML5 Microdata ile sağlanmalıydı.
   * (b) Uygulanan Çözüm: `<article>` üzerinde Schema.org `Article` (`headline`, `articleSection`, `datePublished`, `dateModified`, `description`, `articleBody`, `author`, `publisher`, `about`) ve `BreadcrumbList` HTML5 Microdata işaretlemesi eklendi.
   * @param {Object} st - Güncel editör durum nesnesi
   * @param {Object} pageEntry - `buildSiteRouteTable` dosya sayfa kaydı
   * @param {Object} routeTable - Tam site rota tablosu
   * @returns {string} `<slug>.html` ana içerik HTML metni
   */
  const PDF_DOC_TYPE_LABELS = {
    dilekce: 'Verilen Dilekçe',
    cevap: 'Resmî Kurum Cevabı',
    tutanak: 'Tutanak / Başvuru Kaydı',
    rapor: 'Teknik Rapor / Resmî Belge',
    ek: 'Ek Kaynakça Belgesi'
  };

  function parseSolutionProposalBlocks(rawText) {
    const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
    const groups = [];
    let currentGroup = { heading: '', paragraphs: [], steps: [] };
    let paraLines = [];

    function flushPara() {
      if (!paraLines.length) return;
      currentGroup.paragraphs.push(paraLines.join(' '));
      paraLines = [];
    }

    function pushCurrentIfNonEmpty() {
      flushPara();
      if (currentGroup.heading || currentGroup.paragraphs.length || currentGroup.steps.length) {
        groups.push(currentGroup);
      }
      currentGroup = { heading: '', paragraphs: [], steps: [] };
    }

    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) {
        flushPara();
        return;
      }
      if (trimmed.startsWith('## ')) {
        pushCurrentIfNonEmpty();
        currentGroup.heading = trimmed.slice(3).trim();
        return;
      }
      if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
        flushPara();
        const stepText = trimmed.slice(2).trim();
        if (stepText) currentGroup.steps.push(stepText);
        return;
      }
      paraLines.push(trimmed);
    });

    pushCurrentIfNonEmpty();
    return groups;
  }

  function renderSolutionHubHtml(d, pageEntry, routeTable, st, linkOptions, inlineImageCtx) {
    if (d && d.solutionSectionEnabled === false) return '';
    const progressStatus = String(d.progressStatus || '').trim();
    const solutionProposal = String(d.solutionProposal || '').trim();
    if (!progressStatus && !solutionProposal) return '';

    const groups = solutionProposal ? parseSolutionProposalBlocks(solutionProposal) : [];
    const totalSteps = groups.reduce((acc, g) => acc + g.steps.length, 0);
    const institution = String(d.responsibleInstitution || '').trim();
    const relatedLinks = Array.isArray(d.relatedLinks) ? d.relatedLinks : [];
    const firstInternalAction = relatedLinks
      .map(ref => ({ ref, resolved: resolveUniversalLink(ref && ref.target, st, routeTable, pageEntry) }))
      .find(item => item.resolved && item.resolved.kind === 'internal');

    const contactRef = resolveUniversalLink('iletisim.html', st, routeTable, pageEntry);
    const petitionFallbackRef = resolveUniversalLink('yurttas-etkinlikleri.html', st, routeTable, pageEntry);
    const imgApi = (KS.generator && KS.generator.inlineImage) || null;
    const canInlineImages = Boolean(inlineImageCtx && inlineImageCtx.hasAnyImage && imgApi);

    let stepCounter = 0;
    const groupsHtml = groups.map(group => {
      const headingHtml = group.heading
        ? `<h3 class="solution-group-heading">${escapeHtml(group.heading)}</h3>`
        : '';
      const parasHtml = group.paragraphs.map(p => {
        if (canInlineImages) {
          return inlineImageCtx.splitTextIntoParagraphAndFigureBlocks(
            p,
            'solution-prose-lead',
            txt => renderInlineSafeContent(txt, linkOptions)
          ).join('\n');
        }
        return `<p class="solution-prose-lead">${renderInlineSafeContent(p, linkOptions)}</p>`;
      }).join('');

      let stepsHtml = '';
      if (group.steps.length) {
        const renderedChunks = [];
        let olItems = [];
        let olStart = stepCounter + 1;

        function flushOl() {
          if (!olItems.length) return;
          const startAttr = olStart > 1 ? ` start="${olStart}"` : '';
          renderedChunks.push(`<ol class="solution-steps-grid"${startAttr}>${olItems.join('')}\n        </ol>`);
          olItems = [];
        }

        group.steps.forEach(stepText => {
          stepCounter += 1;
          if (!canInlineImages) {
            olItems.push(`
            <li class="solution-step-card">
              <div class="solution-step-badge" aria-hidden="true">${stepCounter}</div>
              <div class="solution-step-body">
                <p class="solution-step-text">${renderInlineSafeContent(stepText, linkOptions)}</p>
              </div>
            </li>`);
            return;
          }
          const tokens = imgApi.splitTextByImageTokens(stepText);
          const hasMatch = tokens.some(part => part.type === 'image-token' && inlineImageCtx.hasImageKey(part.key));
          if (!hasMatch) {
            olItems.push(`
            <li class="solution-step-card">
              <div class="solution-step-badge" aria-hidden="true">${stepCounter}</div>
              <div class="solution-step-body">
                <p class="solution-step-text">${renderInlineSafeContent(stepText, linkOptions)}</p>
              </div>
            </li>`);
            return;
          }

          let textParts = [];
          const figures = [];
          tokens.forEach(part => {
            if (part.type === 'image-token' && inlineImageCtx.hasImageKey(part.key)) {
              figures.push(inlineImageCtx.consumeInlineFigure(part.key));
            } else {
              textParts.push(part.type === 'text' ? part.value : part.raw);
            }
          });
          const cleanedText = textParts.join(' ').replace(/\s{2,}/g, ' ').trim();
          if (cleanedText) {
            olItems.push(`
            <li class="solution-step-card">
              <div class="solution-step-badge" aria-hidden="true">${stepCounter}</div>
              <div class="solution-step-body">
                <p class="solution-step-text">${renderInlineSafeContent(cleanedText, linkOptions)}</p>
              </div>
            </li>`);
          }
          flushOl();
          figures.forEach(figHtml => renderedChunks.push(figHtml));
          olStart = stepCounter + 1;
        });

        flushOl();
        stepsHtml = renderedChunks.join('\n');
      }

      return `<div class="solution-group-block">${headingHtml}${parasHtml}${stepsHtml}</div>`;
    }).join('');

    return `
          <section id="cozum-ve-ilerleme" class="solution-hub" aria-labelledby="solution-heading">
            <div class="solution-hub-head">
              <div class="solution-hub-title-wrap">
                <span class="solution-hub-eyebrow">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="5"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
                  <span>Daha İyisinin Yapılması · Çözüm Yol Haritası</span>
                </span>
                <h2 id="solution-heading" class="solution-hub-title">Çözüm Önerileri ve İyileştirme Hedefi</h2>
              </div>
              <div class="solution-hub-head-actions">
                ${totalSteps > 0 ? `<span class="solution-steps-count-pill">${totalSteps} somut hedef</span>` : ''}
                <a class="permalink-anchor" href="#cozum-ve-ilerleme" aria-label="Çözüm ve ilerleme kalıcı bağlantısı">#</a>
              </div>
            </div>

            <div class="solution-flow-strip">
              <div class="solution-flow-card is-current">
                <span class="solution-flow-label">
                  <span class="solution-flow-dot is-now" aria-hidden="true"></span>
                  Bugünkü Durum &amp; İlerleme
                </span>
                <p class="solution-flow-copy">${escapeHtml(progressStatus || 'Dosya izleme süreci devam ediyor; ölçülebilir iyileştirme adımları aşağıda yer almaktadır.')}</p>
                ${institution ? `<span class="solution-flow-meta">Sorumlu Kurum: ${escapeHtml(institution)}</span>` : ''}
              </div>
              <div class="solution-flow-arrow" aria-hidden="true">→</div>
              <div class="solution-flow-card is-target">
                <span class="solution-flow-label">
                  <span class="solution-flow-dot is-goal" aria-hidden="true"></span>
                  Hedeflenen Somut Etki
                </span>
                <p class="solution-flow-copy">${totalSteps > 0
                  ? `${totalSteps} maddelik uygulanabilir çözüm planının şeffaf takvimle hayata geçirilmesi ve mahalle yaşam kalitesinin ölçülebilir biçimde yükseltilmesi.`
                  : 'İlgili kamu kurumunun açık takvim yayımlaması ve mahalle ölçeğinde doğrulanabilir hizmet iyileştirmesi.'}</p>
                <span class="solution-flow-meta">${escapeHtml(d.statusBadge || 'Sürekli Takip')}</span>
              </div>
            </div>

            ${groupsHtml}

            <details class="solution-action-disclosure">
              <summary class="solution-action-summary">
                <span>Yurttaş Olarak Nasıl Takip ve Katkı Sunabilirsiniz?</span>
                <span class="solution-action-chevron" aria-hidden="true">▾</span>
              </summary>
              <div class="solution-action-body">
                <p>Bu dosyadaki hedefler şeffaf, ayrımcılıktan uzak ve kanıta dayalı kamusal talep standardıyla izlenir. Bireysel başvurunuzu kayda geçirerek veya elinizdeki resmî belge/gözlemleri paylaşarak sürecin hızlanmasına katkı sunabilirsiniz.</p>
                <div class="solution-action-links">
                  ${firstInternalAction ? renderResolvedAnchorTag(firstInternalAction.resolved, firstInternalAction.ref.label, 'civic-btn') : ''}
                  ${(!firstInternalAction && petitionFallbackRef.kind === 'internal') ? renderResolvedAnchorTag(petitionFallbackRef, 'Etkinliklere ve Eylemlere Katıl', 'civic-btn') : ''}
                  ${contactRef.kind === 'internal' ? renderResolvedAnchorTag(contactRef, 'Belge veya Gözlem Paylaş', 'civic-btn civic-btn-ghost') : ''}
                </div>
              </div>
            </details>
          </section>`;
  }

  function renderDossierRelatedLinksHtml(d, pageEntry, routeTable, st) {
    const rawLinks = Array.isArray(d.relatedLinks) ? d.relatedLinks : [];
    const resolvedItems = rawLinks
      .map(item => {
        if (!item || typeof item !== 'object') return null;
        const resolved = resolveUniversalLink(item.target, st, routeTable, pageEntry);
        if (!resolved || resolved.kind === 'invalid' || !resolved.href) return null;
        return {
          label: String(item.label || '').trim() || resolved.labelHint || resolved.canonicalRef || resolved.href,
          note: String(item.note || '').trim(),
          resolved
        };
      })
      .filter(Boolean);

    if (!resolvedItems.length) return '';
    const gridClass = resolvedItems.length === 1 ? 'related-refs-grid is-single' : 'related-refs-grid';

    return `
          <section id="ilgili-baglantilar" class="related-refs-box" aria-labelledby="related-refs-heading">
            <div class="related-refs-head">
              <div class="related-refs-title-wrap">
                <span class="related-refs-eyebrow">Yurttaş Eylem Alanı</span>
                <h2 id="related-refs-heading" class="related-refs-heading">Harekete Geçelim!</h2>
              </div>
              <a class="permalink-anchor" href="#ilgili-baglantilar" aria-label="Harekete Geçelim bölümü kalıcı bağlantısı">#</a>
            </div>
            <div class="${gridClass}">
              ${resolvedItems.map(item => {
                const isExt = item.resolved.kind === 'external';
                const targetAttrs = isExt ? ' target="_blank" rel="noopener noreferrer"' : '';
                const arrowChar = isExt ? '↗' : '→';
                const ctaText = isExt ? 'Kaynağa Git' : 'Eyleme Katıl';
                return `
                <a class="related-ref-card" href="${escapeHtml(item.resolved.href)}"${targetAttrs}>
                  <div class="related-ref-main">
                    <span class="related-ref-kicker">${isExt ? 'Dış Eylem / Başvuru Bağlantısı' : 'Ortak Yurttaş Eylemi'}</span>
                    <span class="related-ref-title">${escapeHtml(item.label)}</span>
                    ${item.note ? `<span class="related-ref-note">${renderInlineBoldSafe(item.note)}</span>` : ''}
                  </div>
                  <span class="related-ref-cta-pill" aria-hidden="true">
                    <span>${ctaText}</span>
                    <span class="related-ref-arrow">${arrowChar}</span>
                  </span>
                </a>`;
              }).join('')}
            </div>
          </section>`;
  }

  function renderDossierPdfArchiveHtml(d, pageEntry, routeTable, st, options) {
    const opts = (options && typeof options === 'object') ? options : {};
    const inlineAssets = Boolean(opts.inlineAssets);
    const pdfPlan = opts.pdfPlan || null;
    const rawDocs = Array.isArray(d.pdfDocuments) ? d.pdfDocuments : [];

    const validDocs = [];
    rawDocs.forEach((doc, idx) => {
      if (!doc || typeof doc !== 'object') return;
      const srcKind = doc.sourceKind || (doc.pdfSrc ? 'local' : 'url');
      let href = '';
      let canonicalDocUrl = '';
      let isLocalBinary = false;

      if (srcKind === 'local') {
        const mappedPath = (pdfPlan && pdfPlan.pdfSrcMap) ? pdfPlan.pdfSrcMap.get(doc) : '';
        if (inlineAssets) {
          href = sanitizeStaticMediaSrc(doc.pdfSrc, 'pdf');
        } else {
          const candidatePath = mappedPath || (/^assets\/[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.pdf$/i.test(String(doc.pdfSrc || '').trim()) ? String(doc.pdfSrc).trim() : '');
          if (candidatePath) {
            const fromPath = String((pageEntry && pageEntry.canonicalPath) || '/index.html').replace(/^\/+/, '');
            const depth = Math.max(0, fromPath.split('/').length - 1);
            href = (depth > 0 ? '../'.repeat(depth) : '') + candidatePath;
            canonicalDocUrl = (routeTable && routeTable.baseUrl ? routeTable.baseUrl : '') + '/' + candidatePath;
          }
        }
        isLocalBinary = Boolean(href);
      } else {
        href = sanitizeExternalUrl(doc.externalUrl, '');
        canonicalDocUrl = href;
      }

      const title = String(doc.title || '').trim() || (doc.fileName ? doc.fileName.replace(/\.pdf$/i, '') : '');
      if (!href && !title) return;

      const docType = Object.prototype.hasOwnProperty.call(PDF_DOC_TYPE_LABELS, doc.docType) ? doc.docType : 'dilekce';
      const docTypeLabel = PDF_DOC_TYPE_LABELS[docType];
      const dateIso = parseTurkishDateToIso(doc.docDate);
      const dateTr = formatTurkishDate(dateIso) || '';
      const cleanDownloadName = (String(doc.fileName || '').trim().replace(/[^A-Za-z0-9._-]+/g, '-') || `${(pageEntry && pageEntry.slug) || 'belge'}-${idx + 1}.pdf`);
      const finalDownloadName = cleanDownloadName.toLowerCase().endsWith('.pdf') ? cleanDownloadName : (cleanDownloadName + '.pdf');

      validDocs.push({
        id: doc.id || `belge-${idx + 1}`,
        docType,
        docTypeLabel,
        title: title || `Resmî Belge #${idx + 1}`,
        institution: String(doc.institution || '').trim(),
        dateIso,
        dateTr,
        docNumber: String(doc.docNumber || '').trim(),
        summary: String(doc.summary || '').trim(),
        href,
        canonicalDocUrl,
        isLocalBinary,
        downloadName: finalDownloadName,
        sizeLabel: formatPdfSizeLabel(doc.fileSizeBytes)
      });
    });

    if (!validDocs.length) return '';

    return `
          <section id="belgeler" class="pdf-archive-box" aria-labelledby="pdf-archive-heading">
            <div class="solution-progress-head">
              <div>
                <h2 id="pdf-archive-heading" class="dossier-subblock-title">Resmî Belgeler ve PDF Kaynakça (${validDocs.length})</h2>
                <p class="pdf-archive-lead">Verilen dilekçeler, resmî kurum yanıtları ve doğrulama belgeleri tarih ve kurum kaydıyla açık arşiv olarak sunulur.</p>
              </div>
              <a class="permalink-anchor" href="#belgeler" aria-label="PDF kaynakça arşivi kalıcı bağlantısı">#</a>
            </div>
            <ol class="pdf-doc-list">
              ${validDocs.map((doc, dIdx) => `
              <li id="belge-${escapeHtml(doc.id)}" class="pdf-doc-card" itemprop="citation" itemscope itemtype="https://schema.org/DigitalDocument">
                <meta itemprop="encodingFormat" content="application/pdf">
                ${doc.canonicalDocUrl ? `<link itemprop="url" href="${escapeHtml(doc.canonicalDocUrl)}">` : ''}
                <div class="pdf-doc-head">
                  <div class="pdf-doc-badges">
                    <span class="pdf-doc-num" aria-hidden="true">${dIdx + 1}</span>
                    <span class="pdf-doc-badge is-${escapeHtml(doc.docType)}">${escapeHtml(doc.docTypeLabel)}</span>
                    ${doc.docNumber ? `<span class="pdf-doc-number">Sayı: ${escapeHtml(doc.docNumber)}</span>` : ''}
                    ${doc.sizeLabel ? `<span class="pdf-doc-size">PDF · ${escapeHtml(doc.sizeLabel)}</span>` : ''}
                  </div>
                  ${doc.dateIso ? `<time class="pdf-doc-date" itemprop="datePublished" datetime="${escapeHtml(doc.dateIso)}">${escapeHtml(doc.dateTr)}</time>` : ''}
                </div>

                <h3 class="pdf-doc-title" itemprop="name">${escapeHtml(doc.title)}</h3>

                ${doc.institution ? `
                <p class="pdf-doc-institution">
                  <strong>İlgili Kurum:</strong>
                  <span itemprop="publisher" itemscope itemtype="https://schema.org/Organization"><span itemprop="name">${escapeHtml(doc.institution)}</span></span>
                </p>` : ''}

                ${doc.summary ? `<p class="pdf-doc-summary" itemprop="description">${escapeHtml(doc.summary)}</p>` : ''}

                ${doc.href ? `
                <div class="pdf-doc-actions">
                  ${inlineAssets
                    ? `<a class="pdf-action-btn is-open" href="${escapeHtml(doc.href)}" data-preview-pdf-action="open" data-dossier-id="${escapeHtml(d.id || '')}" data-pdf-id="${escapeHtml(doc.id)}" data-pdf-download="${escapeHtml(doc.downloadName)}" target="_blank" rel="noopener noreferrer">PDF Belgeyi Aç ↗</a>
                       ${doc.isLocalBinary ? `<a class="pdf-action-btn is-download" href="${escapeHtml(doc.href)}" data-preview-pdf-action="download" data-dossier-id="${escapeHtml(d.id || '')}" data-pdf-id="${escapeHtml(doc.id)}" data-pdf-download="${escapeHtml(doc.downloadName)}" download="${escapeHtml(doc.downloadName)}">İndir (PDF)</a>` : ''}`
                    : `<a class="pdf-action-btn is-open" href="${escapeHtml(doc.href)}" target="_blank" rel="noopener noreferrer">PDF Belgeyi Aç ↗</a>
                       ${doc.isLocalBinary ? `<a class="pdf-action-btn is-download" href="${escapeHtml(doc.href)}" download="${escapeHtml(doc.downloadName)}">İndir (PDF)</a>` : ''}`}
                </div>
                ${inlineAssets && doc.isLocalBinary ? `<p class="pdf-preview-note">Canlı önizleme: Dışa aktarımda/Yayında <code>assets/</code> altında içerik-hash'li PDF olarak üretilir.</p>` : ''}
                <details class="pdf-doc-details">
                  <summary class="pdf-doc-details-trigger">Belge Doğrulama ve Erişim Bilgisi</summary>
                  <div class="pdf-doc-details-body">
                    <span><strong>Belge Türü:</strong> ${escapeHtml(doc.docTypeLabel)}</span>
                    <span><strong>Biçim:</strong> Taşınabilir PDF (Zero-JS doğrudan bağlantı)</span>
                    ${doc.dateTr ? `<span><strong>Belge Tarihi:</strong> ${escapeHtml(doc.dateTr)}</span>` : ''}
                    ${doc.docNumber ? `<span><strong>Kayıt / Sayı No:</strong> ${escapeHtml(doc.docNumber)}</span>` : ''}
                  </div>
                </details>` : `<p class="pdf-missing-note">Bu belge kaydına henüz PDF dosyası veya doğrulanmış bağlantı eklenmemiştir.</p>`}
              </li>`).join('')}
            </ol>
          </section>`;
  }

  function renderDossierScopeImagesHtml(d, pageEntry, routeTable, st, options) {
    if (KS.generator && KS.generator.inlineImage && typeof KS.generator.inlineImage.createInlineImageContext === 'function') {
      return KS.generator.inlineImage.createInlineImageContext(d, pageEntry, routeTable, st, options).renderUnusedGallery();
    }
    return { inlineHtml: '', standaloneHtml: '' };
  }

  function buildSingleDossierPage(st, pageEntry, routeTable, options) {
    const site = st.site || {};
    const gen = KS.generator;
    const dossierPages = Array.isArray(routeTable && routeTable.dossierPages) ? routeTable.dossierPages : [];
    const d = (pageEntry && pageEntry.dossier) || {};
    const navOverview = site.navOverviewLabel || 'Dosya Masası';
    const navDossiers = site.navDossiersLabel || 'Kamusal Dosyalar';
    const linkOptions = { state: st, routeTable, fromEntry: pageEntry };

    const cleanCategory = normalizeSingleWordCategory(d.category);
    const tone = sanitizeStatusTone(d.statusTone);
    const pubIso = parseTurkishDateToIso(d.publishedAt);
    const updIso = parseTurkishDateToIso(d.updatedAt);
    const pubTr = formatTurkishDate(pubIso) || '-';
    const updTr = formatTurkishDate(updIso) || '-';
    const idx = Number.isInteger(pageEntry && pageEntry.index) ? pageEntry.index : 0;
    const institution = String(d.responsibleInstitution || '').trim();
    const evidenceLabel = String(d.evidenceLabel || '').trim();
    const resolvedEvidence = resolveUniversalLink(d.evidenceUrl, st, routeTable, pageEntry);
    const metrics = Array.isArray(d.keyMetrics) ? d.keyMetrics : [];
    const timeline = sortTimelineEntriesDesc(getValidTimelineEntries(d.timeline));
    const prevEntry = idx > 0 ? dossierPages[idx - 1] : null;
    const nextEntry = (idx >= 0 && idx + 1 < dossierPages.length) ? dossierPages[idx + 1] : null;
    const breadcrumbHtml = gen.buildBreadcrumbMicrodataHtml([
      { label: navOverview, href: 'index.html' },
      { label: navDossiers, href: 'kamusal-dosyalar.html' },
      { label: d.title || pageEntry.slug, canonicalUrl: pageEntry.canonicalUrl, isCurrent: true }
    ]);

    const inlineImageCtx = (gen.inlineImage && typeof gen.inlineImage.createInlineImageContext === 'function')
      ? gen.inlineImage.createInlineImageContext(d, pageEntry, routeTable, st, options)
      : null;
    const scopeMediaSlot = (inlineImageCtx && inlineImageCtx.hasAnyImage)
      ? { marker: SCOPE_MEDIA_SLOT_MARKER, inserted: false }
      : null;
    let renderedBodyHtml = renderStructuredDossierBody(d.body, 'h2', linkOptions, scopeMediaSlot, inlineImageCtx);
    const solutionHubHtml = renderSolutionHubHtml(d, pageEntry, routeTable, st, linkOptions, inlineImageCtx);
    const relatedLinksHtml = renderDossierRelatedLinksHtml(d, pageEntry, routeTable, st);
    const pdfArchiveHtml = renderDossierPdfArchiveHtml(d, pageEntry, routeTable, st, options);
    const scopeMedia = inlineImageCtx
      ? inlineImageCtx.renderUnusedGallery()
      : renderDossierScopeImagesHtml(d, pageEntry, routeTable, st, options);
    if (scopeMediaSlot && scopeMediaSlot.inserted) {
      renderedBodyHtml = renderedBodyHtml.replace(SCOPE_MEDIA_SLOT_MARKER, () => scopeMedia.inlineHtml || '');
    }
    const trailingScopeMediaHtml = (scopeMediaSlot && !scopeMediaSlot.inserted && scopeMedia.standaloneHtml)
      ? ('\n' + scopeMedia.standaloneHtml)
      : '';

    return `  <section class="dossiers-header-band" aria-label="Dosya konumu">
    <div class="container">
      ${breadcrumbHtml}
    </div>
  </section>

  <section class="dossiers-workspace" aria-label="Kamusal dosya okuma odası">
    <div class="container">
      <div class="reading-room-layout">
        <aside class="toc-rail" aria-label="Tüm kamusal dosyalar">
          <h2 class="toc-title">${escapeHtml(navDossiers)}</h2>
          <ol class="toc-list">
            ${dossierPages.map((entry, itemIdx) => {
              const itemDossier = entry.dossier || {};
              const isCurrent = entry.slug === pageEntry.slug;
              const itemNum = formatDossierOrderNumber(itemIdx);
              return `
              <li>
                <a class="toc-link${isCurrent ? ' is-active' : ''}" href="${escapeHtml(entry.filename)}"${isCurrent ? ' aria-current="page"' : ''}>
                  <span class="toc-num">${escapeHtml(itemNum)}</span>
                  <span class="toc-text">${escapeHtml(itemDossier.title)}</span>
                </a>
              </li>`;
            }).join('')}
          </ol>
        </aside>

        <article class="dossier-article dossier-standalone" aria-labelledby="dossier-page-title" itemprop="mainEntity" itemscope itemtype="https://schema.org/Report">
          <link itemprop="mainEntityOfPage" href="${escapeHtml(pageEntry.canonicalUrl)}">
          <meta itemprop="inLanguage" content="tr-TR">
          <link itemprop="image" href="${escapeHtml(routeTable.baseUrl + '/assets/og-card.svg')}">
          ${resolvedEvidence.kind === 'external' ? `<link itemprop="citation" href="${escapeHtml(resolvedEvidence.href)}">` : ''}
          <div class="microdata-meta">
            ${gen.buildOrganizationMicrodata(st, routeTable, null, 'author publisher')}
            ${gen.buildPlaceMicrodata('about', site)}
          </div>
          <header class="dossier-head">
            <div class="dossier-meta-bar">
              <div class="dossier-meta-left">
                <span class="dossier-cat-label" itemprop="articleSection">${escapeHtml(cleanCategory)}</span>
                <span class="status-tag tone-${escapeHtml(tone)}">${escapeHtml(d.statusBadge)}</span>
              </div>
              <a class="dossier-read-link" href="kamusal-dosyalar.html">
                <span aria-hidden="true">←</span> Tüm Dosyalar
              </a>
            </div>

            <h1 id="dossier-page-title" class="dossier-title" itemprop="headline">${escapeHtml(d.title)}</h1>

            <div class="dossier-dates">
              <span>İlk Yayın: ${pubIso ? `<time itemprop="datePublished" datetime="${escapeHtml(pubIso)}">${escapeHtml(pubTr)}</time>` : `<span>${escapeHtml(pubTr)}</span>`}</span>
              <span class="date-dot" aria-hidden="true">·</span>
              <span>Son Güncelleme: ${updIso ? `<time itemprop="dateModified" datetime="${escapeHtml(updIso)}">${escapeHtml(updTr)}</time>` : `<span>${escapeHtml(updTr)}</span>`}</span>
            </div>

            <p class="dossier-summary" itemprop="description">${renderInlineBoldSafe(d.summary)}</p>

            <div id="kurumsal-bilgi" class="dossier-accountability-grid is-two-col" role="region" aria-label="Kurumsal sorumluluk ve doğrulama bilgileri">
              <div class="accountability-cell">
                <span class="accountability-label">İlgili Kamu Kurumu</span>
                <span class="accountability-value">${escapeHtml(institution || 'Belirtilmedi')}</span>
              </div>
              <div class="accountability-cell">
                <span class="accountability-label">Doğrulama / Kaynak Bağlantısı</span>
                <span class="accountability-value">
                  ${resolvedEvidence.kind !== 'invalid'
                    ? renderResolvedAnchorTag(resolvedEvidence, evidenceLabel || resolvedEvidence.labelHint || resolvedEvidence.href, 'evidence-ext-link')
                    : escapeHtml(evidenceLabel || (timeline.length > 0 ? 'Dosya içi tarihli kronolojik kaynaklar' : 'Belirtilmedi'))}
                </span>
              </div>
            </div>
          </header>

          ${metrics.length ? `
            <section class="metrics-ledger" aria-labelledby="metrics-heading">
              <h2 id="metrics-heading" class="dossier-subblock-title">Temel Veriler ve Göstergeler</h2>
              <dl class="metrics-strip">
                ${metrics.map(m => `
                  <div class="metric-cell">
                    <dt class="metric-label">${escapeHtml(m.label)}</dt>
                    <dd class="metric-value">${escapeHtml(m.value)}</dd>
                    ${m.note ? `<dd class="metric-note">${escapeHtml(m.note)}</dd>` : ''}
                  </div>
                `).join('')}
              </dl>
            </section>
          ` : ''}

          <section class="dossier-prose" aria-label="Dosya inceleme metni" itemprop="articleBody">
            ${renderedBodyHtml}${trailingScopeMediaHtml}
          </section>

          ${solutionHubHtml}

          ${relatedLinksHtml}

          ${pdfArchiveHtml}

          ${timeline.length > 0 ? `
          <section id="kronoloji" class="timeline-box" aria-labelledby="timeline-heading">
            <div class="solution-progress-head">
              <h2 id="timeline-heading" class="dossier-subblock-title">Kronolojik Güncelleme Günlüğü (${timeline.length})</h2>
              <a class="permalink-anchor" href="#kronoloji" aria-label="Kronolojik günlük kalıcı bağlantısı">#</a>
            </div>
            <ol class="timeline-list">
              ${timeline.map(tl => {
                const entryIso = parseTurkishDateToIso(tl.date);
                const entryTr = formatTurkishDate(entryIso) || tl.date;
                const resolvedSrc = resolveUniversalLink(tl.sourceUrl, st, routeTable, pageEntry);
                const tlHeading = String(tl.heading || '').trim();
                const tlDetail = String(tl.detail || '').trim();
                const tlSource = String(tl.source || '').trim();
                return `
                  <li id="kayit-${escapeHtml(tl.id)}" class="timeline-entry">
                    <div class="timeline-date-col">
                      ${entryIso ? `<time class="timeline-date" datetime="${escapeHtml(entryIso)}">${escapeHtml(entryTr)}</time>` : `<span class="timeline-date">${escapeHtml(entryTr || '-')}</span>`}
                      <a class="timeline-permalink" href="#kayit-${escapeHtml(tl.id)}" aria-label="Bu güncelleme kaydının kalıcı bağlantısı">#</a>
                    </div>
                    <div class="timeline-body">
                      ${tlHeading ? `<strong class="timeline-heading">${escapeHtml(tlHeading)}</strong>` : ''}
                      ${tlDetail ? `<p class="timeline-detail">${renderInlineSafeContent(tlDetail, linkOptions)}</p>` : ''}
                      ${resolvedSrc.kind !== 'invalid'
                        ? renderResolvedAnchorTag(resolvedSrc, 'Kaynak: ' + (tlSource || resolvedSrc.labelHint || resolvedSrc.href), 'timeline-source-link')
                        : (tlSource ? `<span class="timeline-source">Kaynak: ${escapeHtml(tlSource)}</span>` : '')}
                    </div>
                  </li>
                `;
              }).join('')}
            </ol>
          </section>
          ` : ''}

          <nav class="dossier-pager" aria-label="Diğer kamusal dosyalar">
            ${prevEntry ? `
              <a class="dossier-pager-link" href="${escapeHtml(prevEntry.filename)}">
                <span class="dossier-pager-kicker">← Önceki Dosya</span>
                <span class="dossier-pager-title">${escapeHtml((prevEntry.dossier && prevEntry.dossier.title) || prevEntry.slug)}</span>
              </a>
            ` : '<div class="dossier-pager-empty" aria-hidden="true"></div>'}
            <a class="dossier-pager-link dossier-pager-all" href="kamusal-dosyalar.html">
              Tüm Dosyalar
            </a>
            ${nextEntry ? `
              <a class="dossier-pager-link is-next" href="${escapeHtml(nextEntry.filename)}">
                <span class="dossier-pager-kicker">Sonraki Dosya →</span>
                <span class="dossier-pager-title">${escapeHtml((nextEntry.dossier && nextEntry.dossier.title) || nextEntry.slug)}</span>
              </a>
            ` : '<div class="dossier-pager-empty" aria-hidden="true"></div>'}
          </nav>
        </article>
      </div>
    </div>
  </section>`;
  }

  /**
   * Bağımsız Yurttaş Aktiviteleri sayfasını (`yurttas-etkinlikleri.html`)
   * tıklanabilir aktivite kartları ve sıfır JS `<details>` açık katılım
   * ilke kutusu ile oluşturur (yüz yüze buluşma maddesi ve kuralı kaldırılmıştır).
   * @param {Object} st - Güncel editör durum nesnesi
   * @param {Object} routeTable - Tam site rota tablosu
   * @returns {string} `yurttas-etkinlikleri.html` ana içerik HTML metni
   */
  function buildActivitiesPage(st, routeTable) {
    const site = st.site || {};
    const gen = KS.generator;
    const geo = gen.resolveGeoContext(site);
    const activities = (routeTable && Array.isArray(routeTable.activityPages))
      ? routeTable.activityPages.map(p => p.activity).filter(Boolean)
      : (typeof getActiveItems === 'function' ? getActiveItems(st.activities) : []);
    const navOverview = site.navOverviewLabel || 'Dosya Masası';
    const actCanonical = (routeTable && routeTable.corePages && routeTable.corePages['yurttas-etkinlikleri'] && routeTable.corePages['yurttas-etkinlikleri'].canonicalUrl) || '';
    const breadcrumbHtml = gen.buildBreadcrumbMicrodataHtml([
      { label: navOverview, href: 'index.html' },
      { label: 'Yerel Yurttaş Aktiviteleri', canonicalUrl: actCanonical, isCurrent: true }
    ]);

    return `  <section class="dossiers-header-band activities-theme" aria-labelledby="etkinlikler-baslik">
    <div class="container">
      ${breadcrumbHtml}
      <div class="dossiers-header-row">
        <div>
          <h1 id="etkinlikler-baslik" class="view-page-title">Yerel Yurttaş Aktiviteleri</h1>
          <p class="view-page-lead">${escapeHtml(geo.city)} ili ${escapeHtml(geo.district)} ilçesi ${escapeHtml(geo.placeName)} sakinlerinin ücretsiz, partisiz ve açık katılımlı otobüs saha gözlemleri, ortak dilekçe başvuruları ve kamusal takip çalışmaları.</p>
        </div>
        <span class="section-count-note">${activities.length} aktivite</span>
      </div>
    </div>
  </section>

  <section class="dossiers-workspace activities-theme" aria-label="Yerel yurttaş aktiviteleri listesi">
    <div class="container">
      <details class="civic-disclosure">
        <summary class="civic-disclosure-trigger">
          <span>Açık Katılım, Şeffaflık ve Veri Güvenliği İlkeleri</span>
          <span aria-hidden="true">▾</span>
        </summary>
        <div class="civic-disclosure-body">
          <ul class="civic-disclosure-list">
            <li>Tüm yurttaş aktiviteleri ücretsizdir ve ${escapeHtml(geo.placeName)} sakinlerinin özgür katılımına açıktır; saha gözlemleri ve başvuru rehberleri kişisel iletişim verisi yayımlamadan yürütülür.</li>
            <li>Derlenen saha gözlemleri ve kurumsal başvuru sonuçları ilgili kalıcı kent dosyasına tarih ve kaynak damgasıyla işlenerek somut çözüm önerilerini destekler.</li>
          </ul>
        </div>
      </details>

      ${activities.length === 0 ? `
        <div class="empty-view-note">Henüz eklenmiş yerel yurttaş aktivitesi bulunmuyor.</div>
      ` : `
      <div class="activities-grid" itemprop="mainEntity" itemscope itemtype="https://schema.org/ItemList">
        <meta itemprop="numberOfItems" content="${activities.length}">
        ${activities.map((act, idx) => renderActivityCardHtml(act, routeTable, { headingTag: 'h2', site, index: idx })).join('')}
      </div>
      `}
    </div>
  </section>`;
  }

  function renderPetitionChannelsSectionHtml(pet, options) {
    const p = (pet && typeof pet === 'object') ? pet : {};
    const rawChannels = Array.isArray(p.channels)
      ? p.channels.filter(ch => ch && typeof ch === 'object' && String(ch.name || '').trim())
      : [];
    const intro = String(p.targetInstitutionsIntro || '').trim();
    const opts = (options && typeof options === 'object') ? options : {};
    const hasCharCount = Number.isFinite(Number(opts.charCount));
    const gen = KS.generator || {};
    const filterResult = (hasCharCount && typeof gen.filterPetitionChannelsForCharCount === 'function')
      ? gen.filterPetitionChannelsForCharCount(rawChannels, Number(opts.charCount))
      : {
          visibleChannels: rawChannels.slice(),
          excludedCimerCount: 0,
          isCimerExcluded: false,
          limit: 3000
        };
    const channels = filterResult.visibleChannels;

    // CİMER tek yönlendirme seçeneğiyse ve > 3000 karakter kuralıyla çıkarıldıysa boş çerçeve/giriş metni bırakma
    if (!channels.length && (filterResult.excludedCimerCount > 0 || !intro)) {
      return '';
    }
    const gridClass = channels.length === 1
      ? 'petition-channels-grid is-single'
      : 'petition-channels-grid';
    return `
          <section id="kurum-kanallari" class="petition-channels-section" aria-labelledby="kurum-kanallari-baslik">
            <div class="solution-progress-head">
              <h2 id="kurum-kanallari-baslik" class="dossier-subblock-title">İlgili Kurumlardan Gönderim Yönlendirmesi</h2>
              <a class="permalink-anchor" href="#kurum-kanallari" aria-label="Kurum başvuru kanalları kalıcı bağlantısı">#</a>
            </div>
            ${intro ? `<p class="dossier-paragraph">${renderInlineBoldSafe(intro)}</p>` : ''}
            ${channels.length > 0 ? `
              <div class="${gridClass}">
                ${channels.map(ch => {
                  const safeChUrl = sanitizeExternalUrl(ch.url, '');
                  return `
                    <article class="petition-channel-card">
                      <h3 class="petition-channel-name">${escapeHtml(ch.name)}</h3>
                      ${ch.note ? `<p class="petition-channel-note">${renderInlineBoldSafe(ch.note)}</p>` : ''}
                      ${safeChUrl
                        ? `<a class="evidence-ext-link" href="${escapeHtml(safeChUrl)}" target="_blank" rel="noopener noreferrer">Resmî Başvuru Kanalı ↗</a>`
                        : ''}
                    </article>`;
                }).join('')}
              </div>
            ` : ''}
          </section>`;
  }

  function buildPetitionRelatedPageLinks(a, relatedEntry, resolvedPageRef, st, routeTable, pageEntry) {
    const links = [];
    const seenHref = new Set();
    if (relatedEntry) {
      const resolvedDossier = resolveUniversalLink(relatedEntry.filename, st, routeTable, pageEntry);
      const href = (resolvedDossier && resolvedDossier.href) || relatedEntry.filename;
      if (href && !seenHref.has(href)) {
        seenHref.add(href);
        links.push({
          href,
          isExternal: false,
          kicker: 'Bağlı Kalıcı Kent Dosyası',
          title: (relatedEntry.dossier && relatedEntry.dossier.title) || relatedEntry.slug,
          note: (relatedEntry.dossier && relatedEntry.dossier.summary)
            ? truncateExcerptWords(relatedEntry.dossier.summary, 175)
            : 'Bu ortak dilekçe başvurusunun dayandığı kanıtları, verileri ve güncel durumu inceleyin.'
        });
      }
    }
    if (resolvedPageRef && resolvedPageRef.kind !== 'invalid' && resolvedPageRef.href && !seenHref.has(resolvedPageRef.href)) {
      seenHref.add(resolvedPageRef.href);
      links.push({
        href: resolvedPageRef.href,
        isExternal: resolvedPageRef.kind === 'external',
        kicker: resolvedPageRef.kind === 'external' ? 'İlgili Dış Kaynak' : 'İlgili Site Sayfası',
        title: resolvedPageRef.labelHint || resolvedPageRef.canonicalRef || resolvedPageRef.href,
        note: 'Konuyla ilgili detaylı belge, veri ve arka plan bilgilerine doğrudan erişin.'
      });
    }
    return links;
  }

  /**
   * Bağımsız aktivite detay sayfasını (`<aktivite-slug>.html`) üretir.
   * Her aktivite için breadcrumb, yan aktivite fihristi, tek `<h1>`, amaç,
   * eylem adımları ve aktivite türüne özel yapısal bölümleri (`bus-observations` için
   * anonim saha gözlemleri arşivi; `petition` için 4 hazır dilekçe çapası, çoklu başvuru
   * etkisi ve büyütülmüş ilgili sayfa bağlantısı) Zero-JS olarak basar.
   * @param {Object} st - Güncel editör durum nesnesi
   * @param {Object} pageEntry - `buildSiteRouteTable` aktivite sayfa kaydı
   * @param {Object} routeTable - Tam site rota tablosu
   * @returns {string} `<aktivite-slug>.html` ana içerik HTML metni
   */
  function buildSingleActivityPage(st, pageEntry, routeTable) {
    const site = st.site || {};
    const gen = KS.generator;
    const geo = gen.resolveGeoContext(site);
    const activityPages = Array.isArray(routeTable && routeTable.activityPages) ? routeTable.activityPages : [];
    const dossierPages = Array.isArray(routeTable && routeTable.dossierPages) ? routeTable.dossierPages : [];
    const a = (pageEntry && pageEntry.activity) || {};
    const isPetition = a.activityType === 'petition';

    const navOverview = site.navOverviewLabel || 'Dosya Masası';
    const navActivities = site.navActivitiesLabel || 'Etkinlikler';
    const cleanCategory = normalizeSingleWordCategory(a.category || 'Yurttaş');
    const dateIso = parseTurkishDateToIso(a.date);
    const updIso = parseTurkishDateToIso(a.updatedAt) || dateIso;
    const dateTr = formatTurkishDate(dateIso) || '-';
    const updTr = formatTurkishDate(updIso) || '-';
    const idx = Number.isInteger(pageEntry && pageEntry.index) ? pageEntry.index : 0;
    const prevEntry = idx > 0 ? activityPages[idx - 1] : null;
    const nextEntry = (idx >= 0 && idx + 1 < activityPages.length) ? activityPages[idx + 1] : null;
    const relatedEntry = a.relatedDossierSlug
      ? (dossierPages.find(p => p && p.slug === a.relatedDossierSlug) || null)
      : null;
    const resolvedPageRef = a.relatedPageRef
      ? resolveUniversalLink(a.relatedPageRef, st, routeTable, pageEntry)
      : { kind: 'invalid', href: '' };
    const resolvedSource = resolveUniversalLink(a.sourceUrl, st, routeTable, pageEntry);
    const actLinkOptions = { state: st, routeTable, fromEntry: pageEntry };

    const breadcrumbHtml = gen.buildBreadcrumbMicrodataHtml([
      { label: navOverview, href: 'index.html' },
      { label: navActivities, href: 'yurttas-etkinlikleri.html' },
      { label: a.title || pageEntry.slug, canonicalUrl: pageEntry.canonicalUrl, isCurrent: true }
    ]);

    let specializedHtml = '';

    if (a.activityType === 'bus-observations') {
      const observations = Array.isArray(a.observations) ? a.observations : [];
      const emptyObservationsText = 'Henüz yayımlanmış otobüs saha gözlemi kaydı bulunmuyor. Derlenen anonim saha gözlemleri burada statik HTML olarak listelenir.';

      specializedHtml = `
          <section id="saha-gozlemleri" class="observations-section" aria-labelledby="saha-gozlemleri-baslik">
            <div class="solution-progress-head">
              <h2 id="saha-gozlemleri-baslik" class="dossier-subblock-title">Kayda Alınan Otobüs Saha Gözlemleri (${observations.length})</h2>
              <a class="permalink-anchor" href="#saha-gozlemleri" aria-label="Saha gözlemleri kalıcı bağlantısı">#</a>
            </div>
            ${observations.length === 0 ? `
              <div class="empty-view-note">${emptyObservationsText}</div>
            ` : `
              <ol class="observation-list">
                ${observations.map(obs => {
                  const obsIso = parseTurkishDateToIso(obs.observedAt);
                  const obsTr = formatTurkishDate(obsIso) || obs.observedAt || '-';
                  const fullIso = formatIsoDateTimeTr(obsIso, obs.observedTime) || obsIso;
                  return `
                    <li id="gozlem-${escapeHtml(obs.id || 'kayit')}" class="observation-card">
                      <div class="observation-card-head">
                        <span class="observation-route">${escapeHtml(obs.routeOrStop || 'Karapürçek Güzergâhı')}</span>
                        <span class="observation-date">
                          ${fullIso ? `<time datetime="${escapeHtml(fullIso)}">${escapeHtml(obsTr)}${obs.observedTime ? ' · ' + escapeHtml(obs.observedTime) : ''}</time>` : escapeHtml(obsTr)}
                        </span>
                      </div>
                      <p class="observation-note">${escapeHtml(obs.note || '')}</p>
                      <div class="observation-card-foot">
                        <span class="observation-alias">Gözlemci: ${escapeHtml(obs.reporterAlias || 'Karapürçek Sakini')}</span>
                      </div>
                    </li>`;
                }).join('')}
              </ol>
            `}
          </section>`;
    }

    if (isPetition) {
      const pet = (a.petition && typeof a.petition === 'object') ? a.petition : {};
      const impactTitle = String(pet.collectiveImpactTitle || 'Aynı veya Benzer Dilekçeyi Çok Kişinin Göndermesinin Etkisi').trim();
      const impactText = String(pet.collectiveImpactText || '').trim();
      const childDraftEntries = (routeTable && routeTable.petitionPagesByActivity && routeTable.petitionPagesByActivity.get(a)) || [];

      specializedHtml = `
          <section id="hazir-dilekceler" class="petition-anchors-section" aria-labelledby="hazir-dilekceler-baslik">
            <div class="solution-progress-head">
              <h2 id="hazir-dilekceler-baslik" class="dossier-subblock-title">Hazır Dilekçeler (${childDraftEntries.length})</h2>
              <a class="permalink-anchor" href="#hazir-dilekceler" aria-label="Hazır dilekçeler bölümü kalıcı bağlantısı">#</a>
            </div>
            ${childDraftEntries.length === 0 ? `
              <div class="empty-view-note">Bu ortak dilekçe kampanyasına henüz hazır dilekçe alt sayfası eklenmemiştir.</div>
            ` : `
              <ol class="petition-anchors-grid" itemprop="hasPart" itemscope itemtype="https://schema.org/ItemList">
                <meta itemprop="numberOfItems" content="${childDraftEntries.length}">
                ${childDraftEntries.map((childEntry, cIdx) => {
                  const draft = childEntry.petitionDraft || {};
                  const numTag = formatDossierOrderNumber(cIdx);
                  const badgeText = String(draft.badge || `Dilekçe ${numTag}`).trim();
                  const instText = String(draft.targetInstitution || '').trim();
                  const sumText = String(draft.summary || '').trim();
                  return `
                  <li class="petition-anchor-item" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
                    <meta itemprop="position" content="${cIdx + 1}">
                    <link itemprop="url" href="${escapeHtml(childEntry.canonicalUrl)}">
                    <a id="capa-${escapeHtml(childEntry.slug)}" class="petition-anchor-card" href="${escapeHtml(childEntry.filename)}">
                      <div class="petition-anchor-top">
                        <span class="petition-anchor-num" aria-hidden="true">${escapeHtml(numTag)}</span>
                        <span class="petition-anchor-badge">${escapeHtml(badgeText)}</span>
                      </div>
                      <h3 class="petition-anchor-title" itemprop="name">${escapeHtml(draft.title || `Hazır Dilekçe ${numTag}`)}</h3>
                      ${sumText ? `<p class="petition-anchor-summary">${renderInlineBoldSafe(sumText)}</p>` : ''}
                      <div class="petition-anchor-foot">
                        ${instText ? `<span class="petition-anchor-inst">${escapeHtml(instText)}</span>` : '<span></span>'}
                        <span class="petition-anchor-cta">Dilekçeyi Aç <span aria-hidden="true">→</span></span>
                      </div>
                    </a>
                  </li>`;
                }).join('')}
              </ol>
            `}
          </section>

          ${impactText ? `
          <section id="toplu-basvuru-etkisi" class="petition-impact-box" aria-labelledby="toplu-basvuru-baslik">
            <div class="solution-progress-head">
              <h2 id="toplu-basvuru-baslik" class="activity-subblock-heading">${escapeHtml(impactTitle)}</h2>
              <a class="permalink-anchor" href="#toplu-basvuru-etkisi" aria-label="Toplu başvuru etkisi kalıcı bağlantısı">#</a>
            </div>
            <p class="petition-impact-text">${renderInlineBoldSafe(impactText)}</p>
          </section>
          ` : ''}`;
    }

    const petitionRelatedLinks = isPetition
      ? buildPetitionRelatedPageLinks(a, relatedEntry, resolvedPageRef, st, routeTable, pageEntry)
      : [];

    const petitionRelatedSectionHtml = (isPetition && petitionRelatedLinks.length > 0) ? `
          <section id="ilgili-sayfa-baglantisi" class="petition-related-page-section" aria-labelledby="ilgili-sayfa-baglantisi-baslik">
            <div class="solution-progress-head">
              <h2 id="ilgili-sayfa-baglantisi-baslik" class="petition-related-page-heading">İlgili Sayfa Bağlantısı</h2>
              <a class="permalink-anchor" href="#ilgili-sayfa-baglantisi" aria-label="İlgili sayfa bağlantısı kalıcı bağlantısı">#</a>
            </div>
            <div class="petition-related-page-list">
              ${petitionRelatedLinks.map(item => `
              <a class="petition-related-page-card" href="${escapeHtml(item.href)}"${item.isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''}>
                <div class="petition-related-page-main">
                  <span class="petition-related-page-kicker">${escapeHtml(item.kicker)}</span>
                  <span class="petition-related-page-title">${escapeHtml(item.title)}</span>
                  ${item.note ? `<span class="petition-related-page-note">${escapeHtml(item.note)}</span>` : ''}
                </div>
                <span class="petition-related-page-cta" aria-hidden="true">
                  <span>Sayfayı İncele</span>
                  <span>${item.isExternal ? '↗' : '→'}</span>
                </span>
              </a>`).join('')}
            </div>
          </section>` : '';

    return `  <section class="dossiers-header-band activities-theme" aria-label="Aktivite konumu">
    <div class="container">
      ${breadcrumbHtml}
    </div>
  </section>

  <section class="dossiers-workspace activities-theme" aria-label="Yerel yurttaş aktivitesi detayları">
    <div class="container">
      <div class="reading-room-layout">
        <aside class="toc-rail" aria-label="Tüm yerel yurttaş aktiviteleri">
          <h2 class="toc-title">${escapeHtml(navActivities)}</h2>
          <ol class="toc-list">
            ${activityPages.map((entry, itemIdx) => {
              const itemAct = entry.activity || {};
              const isCurrent = entry.slug === pageEntry.slug;
              const itemNum = String(itemIdx + 1).padStart(2, '0');
              return `
              <li>
                <a class="toc-link${isCurrent ? ' is-active' : ''}" href="${escapeHtml(entry.filename)}"${isCurrent ? ' aria-current="page"' : ''}>
                  <span class="toc-num">${escapeHtml(itemNum)}</span>
                  <span class="toc-text">${escapeHtml(itemAct.title)}</span>
                </a>
              </li>`;
            }).join('')}
          </ol>
        </aside>

        <article id="aktivite-ust" class="dossier-article dossier-standalone" aria-labelledby="activity-page-title" itemprop="mainEntity" itemscope itemtype="https://schema.org/Article">
          <link itemprop="mainEntityOfPage" href="${escapeHtml(pageEntry.canonicalUrl)}">
          <meta itemprop="inLanguage" content="tr-TR">
          <link itemprop="image" href="${escapeHtml(routeTable.baseUrl + '/assets/og-card.svg')}">
          ${resolvedSource.kind === 'external' ? `<link itemprop="citation" href="${escapeHtml(resolvedSource.href)}">` : ''}
          <div class="microdata-meta">
            ${gen.buildOrganizationMicrodata(st, routeTable, null, 'author publisher')}
            ${gen.buildPlaceMicrodata('about', site)}
          </div>
          <header class="dossier-head">
            <div class="dossier-meta-bar">
              <div class="dossier-meta-left">
                <span class="dossier-record-code">${escapeHtml(cleanCategory)}</span>
                <span class="dossier-cat-label" itemprop="articleSection">${escapeHtml(geo.placeName)}</span>
                <span class="status-tag tone-official">${escapeHtml(a.status || 'Düzenli Çağrı')}</span>
              </div>
              <a class="dossier-read-link" href="yurttas-etkinlikleri.html">
                <span aria-hidden="true">←</span> Tüm Aktiviteler
              </a>
            </div>

            <h1 id="activity-page-title" class="dossier-title" itemprop="headline">${escapeHtml(a.title || 'Yerel Yurttaş Aktivitesi')}</h1>

            <div class="dossier-dates">
              <span>Kayıt Tarihi: ${dateIso ? `<time itemprop="datePublished" datetime="${escapeHtml(dateIso)}">${escapeHtml(dateTr)}</time>` : `<span>${escapeHtml(dateTr)}</span>`}</span>
              <span class="date-dot" aria-hidden="true">·</span>
              <span>Son Güncelleme: ${updIso ? `<time itemprop="dateModified" datetime="${escapeHtml(updIso)}">${escapeHtml(updTr)}</time>` : `<span>${escapeHtml(updTr)}</span>`}</span>
            </div>

            <p class="dossier-summary" itemprop="description">${renderInlineBoldSafe(a.purpose || a.summary || '')}</p>

            ${!isPetition ? `
            <div class="dossier-accountability-grid" role="region" aria-label="Aktivite kapsamı ve katılım bilgileri">
              <div class="accountability-cell">
                <span class="accountability-label">Yerel Kapsam</span>
                <span class="accountability-value">${escapeHtml(a.location || geo.fullPlaceLabel)}</span>
              </div>
              <div class="accountability-cell">
                <span class="accountability-label">Katılım İlkeleri</span>
                <span class="accountability-value">${escapeHtml(a.participationInfo || 'Ücretsiz ve açık yurttaş katılımı')}</span>
              </div>
              <div class="accountability-cell">
                <span class="accountability-label">${resolvedPageRef.kind !== 'invalid' && !relatedEntry ? 'İlgili Sayfa / Dosya' : 'Bağlı Kalıcı Kent Dosyası'}</span>
                <span class="accountability-value">
                  ${relatedEntry
                    ? `<a class="evidence-ext-link" href="${escapeHtml(resolveUniversalLink(relatedEntry.filename, st, routeTable, pageEntry).href || relatedEntry.filename)}">${escapeHtml((relatedEntry.dossier && relatedEntry.dossier.title) || relatedEntry.slug)} →</a>`
                    : (resolvedPageRef.kind !== 'invalid'
                        ? renderResolvedAnchorTag(resolvedPageRef, '', 'evidence-ext-link')
                        : (resolvedSource.kind !== 'invalid'
                            ? renderResolvedAnchorTag(resolvedSource, 'İlgili Kaynak / Sayfa', 'evidence-ext-link')
                            : 'Tüm Karapürçek dosyalarıyla ilişkili'))}
                </span>
              </div>
            </div>
            ` : ''}
          </header>

          ${a.actionSteps ? `
          <section id="eylem-adimlari" class="solution-progress-box" aria-labelledby="action-steps-heading">
            <div class="solution-progress-head">
              <h2 id="action-steps-heading" class="dossier-subblock-title">Önemli Noktalar</h2>
              <a class="permalink-anchor" href="#eylem-adimlari" aria-label="Önemli noktalar kalıcı bağlantısı">#</a>
            </div>
            ${renderStructuredDossierBody(a.actionSteps, 'h3', actLinkOptions)}
          </section>
          ` : ''}

          ${specializedHtml}

          ${petitionRelatedSectionHtml}

          ${(!isPetition && resolvedPageRef.kind !== 'invalid' && relatedEntry) ? `
          <p class="activity-source-note">İlgili sayfa bağlantısı: ${renderResolvedAnchorTag(resolvedPageRef, '', 'evidence-ext-link')}</p>
          ` : ''}

          ${(resolvedSource.kind !== 'invalid' && (relatedEntry || resolvedPageRef.kind !== 'invalid')) ? `
          <p class="activity-source-note">Ek duyuru/kaynak: ${renderResolvedAnchorTag(resolvedSource, resolvedSource.labelHint || resolvedSource.href, 'evidence-ext-link')}</p>
          ` : ''}

          <nav class="dossier-pager" aria-label="Diğer yerel yurttaş aktiviteleri">
            ${prevEntry ? `
              <a class="dossier-pager-link" href="${escapeHtml(prevEntry.filename)}">
                <span class="dossier-pager-kicker">← Önceki Aktivite</span>
                <span class="dossier-pager-title">${escapeHtml((prevEntry.activity && prevEntry.activity.title) || prevEntry.slug)}</span>
              </a>
            ` : '<div class="dossier-pager-empty" aria-hidden="true"></div>'}
            <a class="dossier-pager-link dossier-pager-all" href="yurttas-etkinlikleri.html">
              Tüm Aktiviteler
            </a>
            ${nextEntry ? `
              <a class="dossier-pager-link is-next" href="${escapeHtml(nextEntry.filename)}">
                <span class="dossier-pager-kicker">Sonraki Aktivite →</span>
                <span class="dossier-pager-title">${escapeHtml((nextEntry.activity && nextEntry.activity.title) || nextEntry.slug)}</span>
              </a>
            ` : '<div class="dossier-pager-empty" aria-hidden="true"></div>'}
          </nav>
        </article>
      </div>
    </div>
  </section>`;
  }

  /**
   * Ortak dilekçe başvurularına bağlı bağımsız hazır dilekçe alt sayfasını
   * (`hazir-dilekce-*.html`) Zero-JS HTML5+CSS3, BreadcrumbList + Article Microdata,
   * kopyalanabilir taslak dilekçe kutusu, ana ortak dilekçe / bağlı kalıcı kent dosyası
   * geri dönüş bağlantıları ve en altta "İlgili Kurumlardan Gönderim Yönlendirmesi"
   * bölümüyle üretir.
   *
   * [TESPİT EDİLEN SÜRÜM: V9.27.0] -> [DÜZELTİLEN SÜRÜM: V9.27.1]
   * [HATA NEDENİ] "Tamamını Seç" ve "Bölüm / Paragraf Seç" kip açıklamaları uzun, tekrarlı ön ekli
   * metinler taşıyor ve `.petition-copy-guides`/`.petition-copy-hint` üzerindeki `user-select: none`
   * nedeniyle ziyaretçiler tarafından serbestçe metin olarak seçilemiyordu.
   * [ÇÖZÜM VE ÖNLEM] Açıklama metinleri yalın yurttaş diline birebir sadeleştirildi ve stil
   * katmanında `user-select: text` ile serbest metin seçimine açıldı.
   *
   * [V9.30.5 -> V9.31.0] Eski otomatik "Tamamını Seç" (sol tıkta zorunlu tam seçim ve boyama)
   * ile ayrı "Serbest Kısmi Seçim" seçeneği kaldırıldı; varsayılan kip "Serbest Seçim" olarak
   * güncellendi.
   * [V9.31.4 -> V9.32.0] "Seçim kipi" araç çubuğu, radyo girdileri ve tüm kip seçenekleri tamamen
   * kaldırıldı; serbest seçim ve odak-duyarlı ada izolasyonu varsayılan hazır dilekçe kuralı yapıldı.
   * @param {Object} st - Güncel editör durum nesnesi
   * @param {Object} pageEntry - `buildSiteRouteTable` hazır dilekçe alt sayfa kaydı
   * @param {Object} routeTable - Tam site rota tablosu
   * @returns {string} `hazir-dilekce-*.html` ana içerik HTML metni
   */
  function buildSinglePetitionDraftPage(st, pageEntry, routeTable) {
    const site = st.site || {};
    const gen = KS.generator;
    const geo = gen.resolveGeoContext(site);
    const a = (pageEntry && pageEntry.activity) || {};
    const parentEntry = (pageEntry && pageEntry.activityEntry) || null;
    const draft = (pageEntry && pageEntry.petitionDraft) || {};
    const pet = (a.petition && typeof a.petition === 'object') ? a.petition : {};
    const siblingEntries = (routeTable && routeTable.petitionPagesByActivity && routeTable.petitionPagesByActivity.get(a)) || [];
    const dossierPages = Array.isArray(routeTable && routeTable.dossierPages) ? routeTable.dossierPages : [];

    const navOverview = site.navOverviewLabel || 'Dosya Masası';
    const navActivities = site.navActivitiesLabel || 'Etkinlikler';
    const parentTitle = String(a.title || 'Ortak Dilekçe Başvurusu').trim();
    const parentHref = parentEntry ? parentEntry.filename : 'yurttas-etkinlikleri.html';
    const draftIndex = Number.isInteger(pageEntry && pageEntry.index) ? pageEntry.index : 0;
    const numTag = formatDossierOrderNumber(draftIndex);
    const badgeText = String(draft.badge || `Dilekçe ${numTag}`).trim();
    const draftTitle = String(draft.title || `Hazır Dilekçe ${numTag}`).trim();
    const draftHeading = String(draft.draftTitle || draftTitle).trim();
    const draftBody = String(draft.draftBody || '').trim();
    const draftRendered = renderPetitionDraftBlocksSafe(draftBody);
    const copyControlKey = String((pageEntry && pageEntry.slug) || `dilekce-${draftIndex + 1}`)
      .replace(/[^a-z0-9_-]+/gi, '-')
      .replace(/^-+|-+$/g, '') || `dilekce-${draftIndex + 1}`;
    const draftCharCount = countPetitionDraftCharsSafe(draftBody);
    const targetInst = String(draft.targetInstitution || '').trim();
    const dateIso = parseTurkishDateToIso(a.date);
    const updIso = parseTurkishDateToIso(a.updatedAt) || dateIso;
    const dateTr = formatTurkishDate(dateIso) || '-';
    const updTr = formatTurkishDate(updIso) || '-';

    const prevSibling = draftIndex > 0 ? siblingEntries[draftIndex - 1] : null;
    const nextSibling = (draftIndex >= 0 && draftIndex + 1 < siblingEntries.length) ? siblingEntries[draftIndex + 1] : null;
    const relatedEntry = a.relatedDossierSlug
      ? (dossierPages.find(p => p && p.slug === a.relatedDossierSlug) || null)
      : null;
    const resolvedPageRef = a.relatedPageRef
      ? resolveUniversalLink(a.relatedPageRef, st, routeTable, pageEntry)
      : { kind: 'invalid', href: '' };
    const backDossierHref = relatedEntry
      ? (resolveUniversalLink(relatedEntry.filename, st, routeTable, pageEntry).href || relatedEntry.filename)
      : (resolvedPageRef.kind === 'internal' ? resolvedPageRef.href : '');
    const backDossierTitle = relatedEntry
      ? ((relatedEntry.dossier && relatedEntry.dossier.title) || relatedEntry.slug)
      : (resolvedPageRef.kind === 'internal' ? (resolvedPageRef.labelHint || 'İlgili Kalıcı Kent Dosyası') : '');

    const breadcrumbHtml = gen.buildBreadcrumbMicrodataHtml([
      { label: navOverview, href: 'index.html' },
      { label: navActivities, href: 'yurttas-etkinlikleri.html' },
      { label: parentTitle, href: parentHref },
      { label: draftTitle, canonicalUrl: pageEntry.canonicalUrl, isCurrent: true }
    ]);

    const personalWarningHtml = (gen && typeof gen.buildPetitionPersonalWarningHtml === 'function')
      ? gen.buildPetitionPersonalWarningHtml()
      : '';
    const copyReminderHtml = (gen && typeof gen.buildPetitionCopyReminderHtml === 'function')
      ? gen.buildPetitionCopyReminderHtml(copyControlKey)
      : '';
    const channelsHtml = renderPetitionChannelsSectionHtml(pet, { charCount: draftCharCount });

    return `  <section class="dossiers-header-band activities-theme" aria-label="Hazır dilekçe konumu">
    <div class="container">
      ${breadcrumbHtml}
    </div>
  </section>

  <section class="dossiers-workspace activities-theme" aria-label="Hazır dilekçe sayfası">
    <div class="container">
      <div class="reading-room-layout">
        <aside class="toc-rail" aria-label="Kampanyadaki tüm hazır dilekçeler">
          <h2 class="toc-title">Hazır Dilekçeler</h2>
          <ol class="toc-list">
            ${siblingEntries.map((sib, sIdx) => {
              const sibDraft = sib.petitionDraft || {};
              const isCurrent = sib.slug === pageEntry.slug;
              const sibNum = formatDossierOrderNumber(sIdx);
              return `
              <li>
                <a class="toc-link${isCurrent ? ' is-active' : ''}" href="${escapeHtml(sib.filename)}"${isCurrent ? ' aria-current="page"' : ''}>
                  <span class="toc-num">${escapeHtml(sibNum)}</span>
                  <span class="toc-text">${escapeHtml(sibDraft.title || `Hazır Dilekçe ${sibNum}`)}</span>
                </a>
              </li>`;
            }).join('')}
          </ol>
          <div class="toc-back-links">
            <a class="toc-back-link" href="${escapeHtml(parentHref)}">← ${escapeHtml(parentTitle)}</a>
            ${backDossierHref ? `<a class="toc-back-link" href="${escapeHtml(backDossierHref)}">← ${escapeHtml(backDossierTitle)}</a>` : ''}
          </div>
        </aside>

        <article id="hazir-dilekce-ust" class="dossier-article dossier-standalone" aria-labelledby="petition-draft-page-title" itemprop="mainEntity" itemscope itemtype="https://schema.org/Article">
          <link itemprop="mainEntityOfPage" href="${escapeHtml(pageEntry.canonicalUrl)}">
          <meta itemprop="inLanguage" content="tr-TR">
          <link itemprop="image" href="${escapeHtml(routeTable.baseUrl + '/assets/og-card.svg')}">
          <div class="microdata-meta">
            ${gen.buildOrganizationMicrodata(st, routeTable, null, 'author publisher')}
            ${gen.buildPlaceMicrodata('about', site)}
          </div>
          <header class="dossier-head">
            <div class="dossier-meta-bar">
              <div class="dossier-meta-left">
                <span class="dossier-record-code">${escapeHtml(badgeText)}</span>
                <span class="dossier-cat-label" itemprop="articleSection">${escapeHtml(geo.placeName)}</span>
                <span class="status-tag tone-official">Hazır Dilekçe</span>
              </div>
              <a class="dossier-read-link" href="${escapeHtml(parentHref)}">
                <span aria-hidden="true">←</span> Ortak Dilekçe Sayfası
              </a>
            </div>

            <h1 id="petition-draft-page-title" class="dossier-title" itemprop="headline">${escapeHtml(draftTitle)}</h1>

            <div class="dossier-dates">
              <span>Kampanya: <a class="inline-internal-link" href="${escapeHtml(parentHref)}">${escapeHtml(parentTitle)}</a></span>
              <span class="date-dot" aria-hidden="true">·</span>
              <span>Son Güncelleme: ${updIso ? `<time itemprop="dateModified" datetime="${escapeHtml(updIso)}">${escapeHtml(updTr)}</time>` : `<span>${escapeHtml(updTr)}</span>`}</span>
              ${dateIso ? `<meta itemprop="datePublished" content="${escapeHtml(dateIso)}">` : ''}
            </div>

            ${draft.summary ? `<p class="dossier-summary" itemprop="description">${renderInlineBoldSafe(draft.summary)}</p>` : ''}

            <div class="petition-subpage-context-bar">
              ${targetInst ? `<span class="petition-subpage-inst-pill"><strong>Muhatap Kurum:</strong> ${escapeHtml(targetInst)}</span>` : ''}
              ${backDossierHref ? `<a class="petition-subpage-dossier-link" href="${escapeHtml(backDossierHref)}">Bağlı Kalıcı Dosya: ${escapeHtml(backDossierTitle)} →</a>` : ''}
            </div>
          </header>

          <section id="hazir-dilekce-metni" class="petition-section" aria-labelledby="hazir-dilekce-metni-baslik">
            <div class="solution-progress-head">
              <h2 id="hazir-dilekce-metni-baslik" class="dossier-subblock-title">${escapeHtml(draftHeading)}</h2>
              <a class="permalink-anchor" href="#hazir-dilekce-metni" aria-label="Hazır dilekçe metni kalıcı bağlantısı">#</a>
            </div>
            <div class="petition-copy-workspace">
              <p class="petition-copy-guide">Bu kutudaki dilekçe metninin tamamını hızlıca almak için tarayıcınızın yerel <strong>Tümünü Seç</strong> özelliğini kullanın.</p>

              ${personalWarningHtml}

              <pre class="petition-draft-box" tabindex="0" aria-label="Kopyalanabilir hazır dilekçe taslağı" itemprop="articleBody">${draftRendered.html}</pre>

              ${copyReminderHtml}
            </div>
            <p class="petition-char-meta" data-petition-char-count="${draftCharCount}">
              <span class="petition-char-meta-count">Dilekçe uzunluğu: <strong class="petition-char-count-value">${draftCharCount}</strong> karakter</span>
            </p>
          </section>

          ${channelsHtml}

          <nav class="dossier-pager" aria-label="Diğer hazır dilekçeler">
            ${prevSibling ? `
              <a class="dossier-pager-link" href="${escapeHtml(prevSibling.filename)}">
                <span class="dossier-pager-kicker">← Önceki Dilekçe</span>
                <span class="dossier-pager-title">${escapeHtml((prevSibling.petitionDraft && prevSibling.petitionDraft.title) || prevSibling.slug)}</span>
              </a>
            ` : '<div class="dossier-pager-empty" aria-hidden="true"></div>'}
            <a class="dossier-pager-link dossier-pager-all" href="${escapeHtml(parentHref)}">
              Ortak Dilekçe Sayfası
            </a>
            ${nextSibling ? `
              <a class="dossier-pager-link is-next" href="${escapeHtml(nextSibling.filename)}">
                <span class="dossier-pager-kicker">Sonraki Dilekçe →</span>
                <span class="dossier-pager-title">${escapeHtml((nextSibling.petitionDraft && nextSibling.petitionDraft.title) || nextSibling.slug)}</span>
              </a>
            ` : '<div class="dossier-pager-empty" aria-hidden="true"></div>'}
          </nav>
        </article>
      </div>
    </div>
  </section>`;
  }

  /**
   * Haber medya öğesi için canlı önizlemede `data:` URI'yi, dışa aktarılan statik sitede
   * ise `assets/...` göreli dosya yolunu güvenlik doğrulamasıyla çözümler.
   *
   * [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
   * [HATA NEDENİ] Bellek içi durum mutasyonlarında `resolveNewsMediaUrl` ve video üreticisi `rawSrc` değerini yerinde `sanitizeStaticMediaSrc` süzgecinden geçirmeden `src` özniteliğine yazabiliyordu.
   * [ÇÖZÜM VE ÖNLEM] Görsel ve video kaynakları üretim anında doğrudan `sanitizeStaticMediaSrc(..., 'image'|'video')` ile doğrulandı.
   */
  function resolveNewsMediaUrl(rawSrc, mappedPath, inlineAssets, kind) {
    const mediaKind = kind === 'video' ? 'video' : 'image';
    const candidate = inlineAssets ? String(rawSrc || '').trim() : String(mappedPath || rawSrc || '').trim();
    return sanitizeStaticMediaSrc(candidate, mediaKind);
  }

  /**
   * Haber kaydının referans verdiği aktif hazır dilekçe alt sayfasını çözer.
   * Seçim yoksa, dilekçe silindiyse veya üst etkinlik askıdaysa `null` döner.
   * @param {Object} item - Haber kaydı
   * @param {Object} routeTable - Tam site rota tablosu
   * @returns {Object|null} Eşleşen `petitionPages` girdisi veya `null`
   */
  function resolveRelatedPetitionEntry(item, routeTable) {
    const slug = item && typeof item.relatedPetitionSlug === 'string'
      ? item.relatedPetitionSlug.trim().toLowerCase()
      : '';
    if (!slug) return null;
    const petitionPages = Array.isArray(routeTable && routeTable.petitionPages) ? routeTable.petitionPages : [];
    return petitionPages.find(p => p && (
      p.slug === slug ||
      (p.petitionDraft && String(p.petitionDraft.slug || '').trim().toLowerCase() === slug)
    )) || null;
  }

  /**
   * Sayfa 4 (`haberler.html` — Haberler): Karapürçek Mahallesi'ne dair güncel gelişmeleri,
   * duyuruları, saha gözlemlerini, yurttaş etkinliklerini ve doğrulanabilir mahalle haberlerini
   * özgürlük mavisi bilgilendirme bloğu (`.news-scope-note`) ve altında dikey tek sütun
   * akışlı "diktatör-deviren kırmızı" paletli tıklanabilir kartlarla Zero-JS HTML5 Microdata
   * (`CollectionPage`, `ItemList`, `NewsArticle`) olarak üretir.
   * @param {Object} st - Güncel editör durum nesnesi
   * @param {Object} routeTable - Tam site rota tablosu
   * @param {Object} [options] - `{ inlineAssets?: boolean, mediaPlan?: Object }`
   * @returns {string} `haberler.html` ana içerik HTML metni
   */
  function buildNewsPage(st, routeTable, options) {
    const opts = (options && typeof options === 'object') ? options : {};
    const inlineAssets = Boolean(opts.inlineAssets);
    const site = st.site || {};
    const gen = KS.generator;
    const geo = gen.resolveGeoContext(site);
    const newsPages = Array.isArray(routeTable && routeTable.newsPages) ? routeTable.newsPages : [];
    const dossierPages = Array.isArray(routeTable && routeTable.dossierPages) ? routeTable.dossierPages : [];
    const mediaPlan = opts.mediaPlan || ((!inlineAssets && typeof gen.collectNewsMediaAssets === 'function')
      ? gen.collectNewsMediaAssets(st, routeTable)
      : null);
    const navOverview = site.navOverviewLabel || 'Dosya Masası';
    const navNews = site.navNewsLabel || 'Haberler';
    const newsCanonical = (routeTable && routeTable.corePages && routeTable.corePages['haberler'] && routeTable.corePages['haberler'].canonicalUrl) || '';
    const breadcrumbHtml = gen.buildBreadcrumbMicrodataHtml([
      { label: navOverview, href: 'index.html' },
      { label: navNews, canonicalUrl: newsCanonical, isCurrent: true }
    ]);

    return `  <section class="dossiers-header-band news-theme" aria-labelledby="haberler-baslik">
    <div class="container">
      ${breadcrumbHtml}
      <div class="dossiers-header-row">
        <div>
          <h1 id="haberler-baslik" class="view-page-title">${escapeHtml(navNews)}</h1>
          <p class="view-page-lead">${escapeHtml(geo.city)} ili ${escapeHtml(geo.district)} ilçesi ${escapeHtml(geo.placeName)}’ne dair tüm güncel gelişmeler, duyurular, yurttaş etkinlikleri, saha gözlemleri, iyileştirme önerileri ve şeffaf, doğrulanabilir mahalle haberleri.</p>
        </div>
        <span class="section-count-note">${newsPages.length} haber</span>
      </div>
    </div>
  </section>

  <section class="dossiers-workspace news-theme" aria-label="Mahalle haberleri akışı">
    <div class="container">
      <p class="news-scope-note">
        Mahallenin kalıcı talep ve sorunları <a href="kamusal-dosyalar.html">Kamusal Dosyalar</a> arşivinde izlenir. Bu sayfada ise bağımsız bir dosya başlığına dönüşmeyen ancak şeffaflık, doğrulama, yurttaş bilgilendirmesi ve "Karapürçek Mahallesi daha iyisine layıktır ilkesi" için kayda geçirilmesi gereken mahalle gelişmeleri yer alır.
      </p>

      ${newsPages.length === 0 ? `
        <div class="empty-view-note">Henüz eklenmiş mahalle haberi kaydı bulunmuyor.</div>
      ` : `
      <div class="news-grid" itemprop="mainEntity" itemscope itemtype="https://schema.org/ItemList">
        <meta itemprop="numberOfItems" content="${newsPages.length}">
        ${newsPages.map((entry, idx) => {
          const item = (entry && entry.newsItem) || {};
          const dateIso = parseTurkishDateToIso(item.date);
          const updIso = parseTurkishDateToIso(item.updatedAt) || dateIso;
          const dateTr = formatTurkishDate(dateIso) || '-';
          const relatedEntry = item.relatedDossierSlug
            ? (dossierPages.find(p => p && p.slug === item.relatedDossierSlug) || null)
            : null;
          const relatedPetitionEntry = resolveRelatedPetitionEntry(item, routeTable);
          const relatedPetitionTitle = relatedPetitionEntry
            ? ((relatedPetitionEntry.petitionDraft && relatedPetitionEntry.petitionDraft.title) || relatedPetitionEntry.slug)
            : '';
          const previewObj = (item.previewImage && typeof item.previewImage === 'object' && item.previewImage.src) ? item.previewImage : null;
          const mappedPreview = (mediaPlan && mediaPlan.previewSrcMap) ? mediaPlan.previewSrcMap.get(item) : '';
          const previewSrc = previewObj ? resolveNewsMediaUrl(previewObj.src, mappedPreview, inlineAssets) : '';
          const previewAlt = (previewObj && previewObj.alt) || `${geo.placeName} — ${item.title || 'Mahalle haberi önizleme görseli'}`;
          const previewW = (previewObj && previewObj.width > 0) ? ` width="${previewObj.width}"` : '';
          const previewH = (previewObj && previewObj.height > 0) ? ` height="${previewObj.height}"` : '';
          const fullSummary = String(item.summary || '').replace(/\s+/g, ' ').trim();

          return `
        <article class="news-card" aria-labelledby="news-title-${escapeHtml(entry.slug)}" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
          <meta itemprop="position" content="${idx + 1}">
          <link itemprop="url" href="${escapeHtml(entry.canonicalUrl)}">
          <div class="news-card-inner" itemprop="item" itemscope itemtype="https://schema.org/NewsArticle">
            <link itemprop="mainEntityOfPage" href="${escapeHtml(entry.canonicalUrl)}">
            <meta itemprop="inLanguage" content="tr-TR">
            ${updIso ? `<meta itemprop="dateModified" content="${escapeHtml(updIso)}">` : ''}
            <div class="microdata-meta">
              ${gen.buildOrganizationMicrodata(st, routeTable, null, 'author publisher')}
              ${gen.buildPlaceMicrodata('contentLocation', site)}
              ${gen.buildPlaceMicrodata('about', site)}
              ${relatedPetitionEntry ? `<span itemprop="mentions" itemscope itemtype="https://schema.org/CreativeWork"><meta itemprop="name" content="${escapeHtml(relatedPetitionTitle)}"><link itemprop="url" href="${escapeHtml(relatedPetitionEntry.canonicalUrl)}"></span>` : ''}
            </div>
            ${previewSrc ? `
            <div class="news-card-media">
              <img src="${escapeHtml(previewSrc)}" alt="${escapeHtml(previewAlt)}"${previewW}${previewH} loading="${idx === 0 ? 'eager' : 'lazy'}" decoding="async" itemprop="image">
            </div>` : ''}
            <div class="news-card-body">
              <div class="news-card-head">
                <span class="news-date-badge">${dateIso ? `<time itemprop="datePublished" datetime="${escapeHtml(dateIso)}">${escapeHtml(dateTr)}</time>` : escapeHtml(dateTr)}</span>
              </div>
              <h2 id="news-title-${escapeHtml(entry.slug)}" class="news-title">
                <a class="news-card-primary-link" href="${escapeHtml(entry.filename)}"><span itemprop="headline name">${escapeHtml(item.title || 'Mahalle Gelişmesi')}</span></a>
              </h2>
              ${fullSummary ? `<p class="news-summary" itemprop="description">${escapeHtml(fullSummary)}</p>` : ''}
              <div class="news-card-foot">
                ${(relatedEntry || relatedPetitionEntry) ? `<div class="news-related-links">
                  ${relatedEntry ? `<a class="news-dossier-link" href="${escapeHtml(relatedEntry.filename)}"><span>İlgili Dosya: ${escapeHtml((relatedEntry.dossier && relatedEntry.dossier.title) || relatedEntry.slug)}</span><span aria-hidden="true">→</span></a>` : ''}
                  ${relatedPetitionEntry ? `<a class="news-petition-link" href="${escapeHtml(relatedPetitionEntry.filename)}" aria-label="${escapeHtml('Konu ile İlgili Dilekçe: ' + relatedPetitionTitle)}"><span class="news-petition-kicker">Konu ile İlgili Dilekçe:</span><span>${escapeHtml(relatedPetitionTitle)}</span><span aria-hidden="true">→</span></a>` : ''}
                </div>` : ''}
                <span class="news-open-cue" aria-hidden="true">Haberi oku <span class="cue-arrow">→</span></span>
              </div>
            </div>
          </div>
        </article>`;
        }).join('')}
      </div>
      `}
    </div>
  </section>`;
  }

  /**
   * Bağımsız haber detay sayfasını (`<haber-slug>.html`) Zero-JS HTML5,
   * "diktatör-deviren kırmızı" palet, görsel/video medya galerisi, ilgili
   * Kamusal Dosya bağlantısı ve Schema.org `NewsArticle` Microdata ile üretir.
   * @param {Object} st - Güncel editör durum nesnesi
   * @param {Object} pageEntry - `buildSiteRouteTable` haber sayfa kaydı
   * @param {Object} routeTable - Tam site rota tablosu
   * @param {Object} [options] - `{ inlineAssets?: boolean, mediaPlan?: Object }`
   * @returns {string} `<haber-slug>.html` ana içerik HTML metni
   */
  function buildSingleNewsPage(st, pageEntry, routeTable, options) {
    const opts = (options && typeof options === 'object') ? options : {};
    const inlineAssets = Boolean(opts.inlineAssets);
    const site = st.site || {};
    const gen = KS.generator;
    const geo = gen.resolveGeoContext(site);
    const newsPages = Array.isArray(routeTable && routeTable.newsPages) ? routeTable.newsPages : [];
    const dossierPages = Array.isArray(routeTable && routeTable.dossierPages) ? routeTable.dossierPages : [];
    const mediaPlan = opts.mediaPlan || ((!inlineAssets && typeof gen.collectNewsMediaAssets === 'function')
      ? gen.collectNewsMediaAssets(st, routeTable)
      : null);
    const item = (pageEntry && pageEntry.newsItem) || {};

    const navOverview = site.navOverviewLabel || 'Dosya Masası';
    const navNews = site.navNewsLabel || 'Haberler';
    const dateIso = parseTurkishDateToIso(item.date);
    const updIso = parseTurkishDateToIso(item.updatedAt) || dateIso;
    const dateTr = formatTurkishDate(dateIso) || '-';
    const updTr = formatTurkishDate(updIso) || '-';
    const idx = Number.isInteger(pageEntry && pageEntry.index) ? pageEntry.index : 0;
    const prevEntry = idx > 0 ? newsPages[idx - 1] : null;
    const nextEntry = (idx >= 0 && idx + 1 < newsPages.length) ? newsPages[idx + 1] : null;
    const relatedEntry = item.relatedDossierSlug
      ? (dossierPages.find(p => p && p.slug === item.relatedDossierSlug) || null)
      : null;
    const relatedPetitionEntry = resolveRelatedPetitionEntry(item, routeTable);
    const relatedPetitionTitle = relatedPetitionEntry
      ? ((relatedPetitionEntry.petitionDraft && relatedPetitionEntry.petitionDraft.title) || relatedPetitionEntry.slug)
      : '';
    const resolvedPageRef = item.relatedPageRef
      ? resolveUniversalLink(item.relatedPageRef, st, routeTable, pageEntry)
      : { kind: 'invalid', href: '' };
    const actor = String(item.institutionOrActor || '').trim();
    const sourceLabel = String(item.sourceLabel || '').trim();
    const resolvedSource = resolveUniversalLink(item.sourceUrl, st, routeTable, pageEntry);
    const newsLinkOptions = { state: st, routeTable, fromEntry: pageEntry };

    const previewObj = (item.previewImage && typeof item.previewImage === 'object' && item.previewImage.src) ? item.previewImage : null;
    const mappedPreview = (mediaPlan && mediaPlan.previewSrcMap) ? mediaPlan.previewSrcMap.get(item) : '';
    const previewSrc = previewObj ? resolveNewsMediaUrl(previewObj.src, mappedPreview, inlineAssets) : '';
    const previewAlt = (previewObj && previewObj.alt) || `${geo.placeName} — ${item.title || 'Mahalle haberi görseli'}`;
    const previewW = (previewObj && previewObj.width > 0) ? ` width="${previewObj.width}"` : '';
    const previewH = (previewObj && previewObj.height > 0) ? ` height="${previewObj.height}"` : '';

    const images = Array.isArray(item.images) ? item.images.filter(img => img && img.src) : [];
    const videos = Array.isArray(item.videos) ? item.videos.filter(vid => vid && vid.src) : [];
    const primaryImageUrl = (!inlineAssets && mappedPreview)
      ? (routeTable.baseUrl + '/' + mappedPreview)
      : (routeTable.baseUrl + '/assets/og-card.svg');

    const breadcrumbHtml = gen.buildBreadcrumbMicrodataHtml([
      { label: navOverview, href: 'index.html' },
      { label: navNews, href: 'haberler.html' },
      { label: item.title || pageEntry.slug, canonicalUrl: pageEntry.canonicalUrl, isCurrent: true }
    ]);

    return `  <section class="dossiers-header-band news-theme" aria-label="Haber konumu">
    <div class="container">
      ${breadcrumbHtml}
    </div>
  </section>

  <section class="dossiers-workspace news-theme" aria-label="Mahalle haberi detayı">
    <div class="container">
      <div class="reading-room-layout">
        <aside class="toc-rail" aria-label="Tüm mahalle haberleri">
          <h2 class="toc-title">${escapeHtml(navNews)}</h2>
          <ol class="toc-list">
            ${newsPages.map((entry, itemIdx) => {
              const entryItem = entry.newsItem || {};
              const isCurrent = entry.slug === pageEntry.slug;
              const itemNum = String(itemIdx + 1).padStart(2, '0');
              return `
              <li>
                <a class="toc-link${isCurrent ? ' is-active' : ''}" href="${escapeHtml(entry.filename)}"${isCurrent ? ' aria-current="page"' : ''}>
                  <span class="toc-num">${escapeHtml(itemNum)}</span>
                  <span class="toc-text">${escapeHtml(entryItem.title)}</span>
                </a>
              </li>`;
            }).join('')}
          </ol>
        </aside>

        <article id="haber-ust" class="dossier-article dossier-standalone" aria-labelledby="news-page-title" itemprop="mainEntity" itemscope itemtype="https://schema.org/NewsArticle">
          <link itemprop="mainEntityOfPage" href="${escapeHtml(pageEntry.canonicalUrl)}">
          <meta itemprop="inLanguage" content="tr-TR">
          <link itemprop="image" href="${escapeHtml(primaryImageUrl)}">
          ${resolvedSource.kind === 'external' ? `<link itemprop="citation" href="${escapeHtml(resolvedSource.href)}">` : ''}
          <div class="microdata-meta">
            ${gen.buildOrganizationMicrodata(st, routeTable, null, 'author publisher')}
            ${gen.buildPlaceMicrodata('contentLocation', site)}
            ${gen.buildPlaceMicrodata('about', site)}
            ${relatedPetitionEntry ? `<span itemprop="mentions" itemscope itemtype="https://schema.org/CreativeWork"><meta itemprop="name" content="${escapeHtml(relatedPetitionTitle)}"><link itemprop="url" href="${escapeHtml(relatedPetitionEntry.canonicalUrl)}"></span>` : ''}
          </div>
          <header class="dossier-head">
            <div class="dossier-meta-bar">
              <div class="dossier-meta-left">
                <span class="news-date-badge">${dateIso ? `<time itemprop="datePublished" datetime="${escapeHtml(dateIso)}">${escapeHtml(dateTr)}</time>` : escapeHtml(dateTr)}</span>
              </div>
              <div class="news-detail-actions">
                <a class="dossier-read-link" href="haberler.html">
                  <span aria-hidden="true">←</span> Tüm Haberler
                </a>
                <a class="dossier-read-link" href="index.html">
                  Ana Sayfa
                </a>
              </div>
            </div>

            <h1 id="news-page-title" class="dossier-title" itemprop="headline name">${escapeHtml(item.title || 'Mahalle Gelişmesi')}</h1>

            <div class="dossier-dates">
              <span>Yayın Tarihi: ${dateIso ? `<time datetime="${escapeHtml(dateIso)}">${escapeHtml(dateTr)}</time>` : `<span>${escapeHtml(dateTr)}</span>`}</span>
              <span class="date-dot" aria-hidden="true">·</span>
              <span>Son Güncelleme: ${updIso ? `<time itemprop="dateModified" datetime="${escapeHtml(updIso)}">${escapeHtml(updTr)}</time>` : `<span>${escapeHtml(updTr)}</span>`}</span>
            </div>

            ${item.summary ? `<p class="dossier-summary" itemprop="description">${renderInlineBoldSafe(item.summary)}</p>` : ''}

            <div class="dossier-accountability-grid${relatedPetitionEntry ? ' is-four-col' : ''}" role="region" aria-label="Haber kaynağı, ilgili dosya ve dilekçe bilgileri">
              <div class="accountability-cell">
                <span class="accountability-label">İlgili Kurum / Aktör</span>
                <span class="accountability-value">${escapeHtml(actor || `${geo.placeName} Yurttaş Takibi`)}</span>
              </div>
              <div class="accountability-cell">
                <span class="accountability-label">${resolvedPageRef.kind !== 'invalid' && !relatedEntry ? 'İlgili Sayfa / Dosya' : 'İlgili Kalıcı Kent Dosyası'}</span>
                <span class="accountability-value">
                  ${relatedEntry
                    ? `<a class="evidence-ext-link" href="${escapeHtml(resolveUniversalLink(relatedEntry.filename, st, routeTable, pageEntry).href || relatedEntry.filename)}">${escapeHtml((relatedEntry.dossier && relatedEntry.dossier.title) || relatedEntry.slug)} →</a>`
                    : (resolvedPageRef.kind !== 'invalid'
                        ? renderResolvedAnchorTag(resolvedPageRef, '', 'evidence-ext-link')
                        : 'Bağımsız mahalle haberi')}
                </span>
              </div>
              ${relatedPetitionEntry ? `
              <div class="accountability-cell">
                <span class="accountability-label">Konu ile İlgili Dilekçe</span>
                <span class="accountability-value">
                  <a class="evidence-ext-link" href="${escapeHtml(resolveUniversalLink(relatedPetitionEntry.filename, st, routeTable, pageEntry).href || relatedPetitionEntry.filename)}">${escapeHtml(relatedPetitionTitle)} →</a>
                </span>
              </div>
              ` : ''}
              <div class="accountability-cell">
                <span class="accountability-label">Doğrulama / Kaynak</span>
                <span class="accountability-value">
                  ${resolvedSource.kind !== 'invalid'
                    ? renderResolvedAnchorTag(resolvedSource, sourceLabel || resolvedSource.labelHint || resolvedSource.href, 'evidence-ext-link')
                    : escapeHtml(sourceLabel || 'Doğrudan saha gözlemi ve yurttaş kaydı')}
                </span>
              </div>
            </div>
          </header>

          ${previewSrc ? `
          <figure class="news-media-figure is-featured" itemprop="image" itemscope itemtype="https://schema.org/ImageObject">
            <img src="${escapeHtml(previewSrc)}" alt="${escapeHtml(previewAlt)}"${previewW}${previewH} decoding="async" itemprop="contentUrl">
            ${previewObj && previewObj.alt ? `<figcaption class="news-media-caption" itemprop="caption description">${escapeHtml(previewObj.alt)}</figcaption>` : ''}
          </figure>
          ` : ''}

          <section class="dossier-prose" aria-label="Haber tam metni" itemprop="articleBody">
            ${renderStructuredDossierBody(item.body || item.summary || '', 'h2', newsLinkOptions)}
          </section>

          ${images.length ? `
          <section class="news-media-gallery" aria-labelledby="news-images-heading">
            <h2 id="news-images-heading" class="dossier-subblock-title">Haber Görselleri (${images.length})</h2>
            ${images.map((img, iIdx) => {
              const mappedImg = (mediaPlan && mediaPlan.imageSrcMap) ? mediaPlan.imageSrcMap.get(img) : '';
              const imgSrc = resolveNewsMediaUrl(img.src, mappedImg, inlineAssets);
              if (!imgSrc) return '';
              const imgAlt = img.alt || img.caption || `${geo.placeName} — ${item.title || 'Haber'} görsel ${iIdx + 1}`;
              const wAttr = img.width > 0 ? ` width="${img.width}"` : '';
              const hAttr = img.height > 0 ? ` height="${img.height}"` : '';
              return `
              <figure class="news-media-figure" itemprop="image" itemscope itemtype="https://schema.org/ImageObject">
                <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(imgAlt)}"${wAttr}${hAttr} loading="lazy" decoding="async" itemprop="contentUrl">
                ${(img.caption || img.alt) ? `<figcaption class="news-media-caption" itemprop="caption description">${escapeHtml(img.caption || img.alt)}</figcaption>` : ''}
              </figure>`;
            }).join('')}
          </section>
          ` : ''}

          ${videos.length ? `
          <section class="news-videos-section" aria-labelledby="news-videos-heading">
            <h2 id="news-videos-heading" class="dossier-subblock-title">Haber Videoları (${videos.length})</h2>
            ${videos.map((vid, vIdx) => {
              const mappedVid = (mediaPlan && mediaPlan.videoSrcMap) ? mediaPlan.videoSrcMap.get(vid) : null;
              const vidSrc = resolveNewsMediaUrl(vid.src, mappedVid ? mappedVid.src : '', inlineAssets, 'video');
              if (!vidSrc) return '';
              const vidMime = mappedVid
                ? mappedVid.mimeType
                : (vidSrc.toLowerCase().indexOf('webm') !== -1 ? 'video/webm' : 'video/mp4');
              const vidTitle = vid.title || `${item.title || 'Mahalle Haberi'} — Video ${vIdx + 1}`;
              const wAttr = vid.width > 0 ? ` width="${vid.width}"` : '';
              const hAttr = vid.height > 0 ? ` height="${vid.height}"` : '';
              const canonicalVidUrl = (!inlineAssets && mappedVid && routeTable && routeTable.baseUrl)
                ? (routeTable.baseUrl + '/' + mappedVid.src)
                : '';
              return `
              <figure class="news-video-figure" itemprop="video" itemscope itemtype="https://schema.org/VideoObject">
                <meta itemprop="name" content="${escapeHtml(vidTitle)}">
                <meta itemprop="description" content="${escapeHtml(vid.caption || vidTitle)}">
                <meta itemprop="uploadDate" content="${escapeHtml(dateIso || updIso)}">
                ${canonicalVidUrl ? `<link itemprop="contentUrl" href="${escapeHtml(canonicalVidUrl)}">` : ''}
                <video class="news-video-player" controls preload="metadata"${wAttr}${hAttr} aria-label="${escapeHtml(vidTitle)}">
                  <source src="${escapeHtml(vidSrc)}" type="${escapeHtml(vidMime)}">
                  Tarayıcınız HTML5 video oynatmayı desteklemiyor.
                </video>
                ${(vid.caption || vid.title) ? `<figcaption class="news-media-caption" itemprop="caption">${escapeHtml(vid.caption || vid.title)}</figcaption>` : ''}
              </figure>`;
            }).join('')}
          </section>
          ` : ''}

          <nav class="dossier-pager" aria-label="Diğer mahalle haberleri">
            ${prevEntry ? `
              <a class="dossier-pager-link" href="${escapeHtml(prevEntry.filename)}">
                <span class="dossier-pager-kicker">← Önceki Haber</span>
                <span class="dossier-pager-title">${escapeHtml((prevEntry.newsItem && prevEntry.newsItem.title) || prevEntry.slug)}</span>
              </a>
            ` : '<div class="dossier-pager-empty" aria-hidden="true"></div>'}
            <a class="dossier-pager-link dossier-pager-all" href="haberler.html">
              Tüm Haberler
            </a>
            ${nextEntry ? `
              <a class="dossier-pager-link is-next" href="${escapeHtml(nextEntry.filename)}">
                <span class="dossier-pager-kicker">Sonraki Haber →</span>
                <span class="dossier-pager-title">${escapeHtml((nextEntry.newsItem && nextEntry.newsItem.title) || nextEntry.slug)}</span>
              </a>
            ` : '<div class="dossier-pager-empty" aria-hidden="true"></div>'}
          </nav>
        </article>
      </div>
    </div>
  </section>`;
  }

  /**
   * Güvenli dış bağlantı (`http:`/`https:` ve `rel="noopener noreferrer"`) üreten yardımcı.
   * @param {string} rawUrl - Ham bağlantı URL'si
   * @param {string} label - Görünen bağlantı metni
   * @returns {string} Güvenli `<a>` etiketi veya engelleme mesajı
   */
  function renderSafeExternalLink(rawUrl, label) {
    const safeUrl = sanitizeExternalUrl(rawUrl, '');
    if (!safeUrl) {
      return '<span class="about-blocked-link">Geçerli bir http:// veya https:// bağlantısı tanımlı değil</span>';
    }
    const text = String(label || '').trim() || safeUrl;
    return `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="about-ext-link" aria-label="${escapeHtml(text + ' (yeni sekmede açılır)')}"><span>${escapeHtml(text)}</span><span class="ext-arrow" aria-hidden="true">↗</span></a>`;
  }

  /**
   * Sayfa 4 (`hakkinda.html` — Hakkında): Editoryal monografi düzeniyle
   * 4:8 asimetrik açılış, `01 / 02 / 03` numaralı yayın standartları bandı ve
   * büyük tipografik alan adlı 2 zorunlu ekosistem bloğunu üretir.
   *
   * [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Eski `buildAboutSection`, Dosya Masası ve Kamusal Dosyalar'ın altında ikincil bir `<aside id="hakkimda">` olarak gömülüydü ve bağımsız sayfa kimliğine sahip değildi.
   * (b) Uygulanan Çözüm: `buildAboutPage` bağımsız `hakkimda.html` sayfası (`<h1> -> <h2> -> <h3>`), seküler/demokratik ilkeler şeridi, korunan 2 zorunlu ekosistem bloğu ve sayfalar arası bağlantılarla yeniden oluşturuldu.
   *
   * [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Breadcrumb ve alt köprü bağlantıları tek-HTML hash hedeflerini (`#dosya-masasi`, `#kamusal-dosyalar`) işaret ediyordu.
   * (b) Uygulanan Çözüm: Tüm bağlantılar gerçek `index.html` ve `kamusal-dosyalar.html` dosyalarına dönüştürüldü.
   *
   * [TESPİT EDİLEN SÜRÜM: V6.5.0] -> [DÜZELTİLEN SÜRÜM: V6.6.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Bağımsız üst düzey `hakkimda.html` sayfasının sol üstünde alt sayfa izlenimi veren "Dosya Masası / Hakkımda" breadcrumb yer alıyor, İlkeler bölümü "6 Temel İlke ve Kamusal Yöntem" başlığıyla 6 sıkıcı/tekrarlı kart sunuyor ve sitenin Debian 13'ten otomatik güncellenen GitHub deposunu tanıtan Zero-JS "Sitenin Kaynak Kodu" bölümü eksik kalıyordu.
   * (b) Uygulanan Çözüm: Sahte breadcrumb ve `BreadcrumbList` Microdata tamamen kaldırıldı; başlık "İlkeler" yapılarak 4–6. ilkeler silindi ve 1–3. ilkelerin açıklamaları canlı/enerjik dille yenilendi; saf HTML5/CSS3 GitHub butonlu ve `SoftwareSourceCode` (`codeRepository`) Microdata işaretlemeli "Sitenin Kaynak Kodu" bölümü eklendi.
   * @param {Object} st - Güncel editör durum nesnesi
   * @param {Object} [routeTable] - Tam site rota tablosu
   * @returns {string} `hakkinda.html` ana içerik HTML metni
   */
  function buildAboutPage(st, routeTable, options) {
    const opts = (options && typeof options === 'object') ? options : {};
    const site = st.site || {};
    const about = st.about || {};
    const defSource = (KS.assets && KS.assets.DEFAULT_STATE && KS.assets.DEFAULT_STATE.about && KS.assets.DEFAULT_STATE.about.sourceCode) || {};
    const srcCode = (about && typeof about.sourceCode === 'object' && about.sourceCode) ? about.sourceCode : {};
    const rel = about.relatedSites || {};
    const bio = about.personalBio || {};
    const showRelatedSites = rel.enabled === true;
    const showPersonalBio = bio.enabled === true;
    const geo = KS.generator.resolveGeoContext(site);
    const navAbout = site.navAboutLabel || 'Hakkında';
    const pageHeading = about.sectionTitle || navAbout || 'Hakkında';
    const repoInfo = KS.generator.resolvePublicSourceRepoInfo(st, routeTable);
    const sourceTitle = String(srcCode.sectionTitle || '').trim() || defSource.sectionTitle || 'Sitenin Kaynak Kodu';
    const sourceDesc = String(srcCode.description || '').trim() || defSource.description || 'Bu sitenin perde arkası yok; açık kaynaklı, izleyicisiz ve Zero-JS yapısıyla herkesçe incelenebilir.';
    const sourceBtnLabel = String(srcCode.buttonLabel || '').trim() || defSource.buttonLabel || 'GitHub Deposunu İncele';
    const repoHintHtml = repoInfo.isCustom
      ? `Herkese açık GitHub deposu: <span class="source-code-repo-path">${escapeHtml(repoInfo.displayPath)}</span>`
      : 'Debian 13 sunucudan sürekli otomatik güncellenen herkese açık GitHub deposuna bağlanır.';
    const ogCardSrc = opts.inlineAssets
      ? KS.generator.buildInlineSvgDataUri(KS.generator.buildSiteOgCardSvg(st))
      : 'assets/og-card.svg';
    const ecosystemCards = [];
    if (showRelatedSites) {
      ecosystemCards.push(`        <article class="ecosystem-item" aria-labelledby="about-related-title">
          <span class="ecosystem-kicker">${escapeHtml(rel.blockTitle || 'İlişkili Diğer Siteler')}</span>
          <h3 id="about-related-title" class="ecosystem-domain">${escapeHtml(rel.label || 'sosyalliberal.org.tr')}</h3>
          <p class="ecosystem-desc">${escapeHtml(rel.description || '')}</p>
          <div class="ecosystem-action">
            ${renderSafeExternalLink(rel.url, rel.label)}
          </div>
        </article>`);
    }
    if (showPersonalBio) {
      ecosystemCards.push(`        <article class="ecosystem-item" aria-labelledby="about-personal-title">
          <span class="ecosystem-kicker">${escapeHtml(bio.blockTitle || 'Hazırlayan Hakkında')}</span>
          <h3 id="about-personal-title" class="ecosystem-domain">${escapeHtml(bio.label || 'salihberatyercel.info.tr')}</h3>
          <p class="ecosystem-desc">${escapeHtml(bio.description || '')}</p>
          <div class="ecosystem-action">
            ${renderSafeExternalLink(bio.url, bio.label)}
          </div>
        </article>`);
    }
    const ecosystemSectionHtml = ecosystemCards.length > 0 ? `
  <section class="ecosystem-section" aria-labelledby="ekosistem-baslik">
    <div class="container">
      <div class="section-rule-head">
        <h2 id="ekosistem-baslik" class="section-heading">Bağlantılı Ekosistem</h2>
      </div>
      <div class="ecosystem-grid${ecosystemCards.length === 1 ? ' is-single' : ''}">
${ecosystemCards.join('\n\n')}
      </div>
    </div>
  </section>
` : '';

    return `  <section class="monograph-opening" aria-labelledby="hakkinda-baslik">
    <div class="container">
      <div class="monograph-grid">
        <div class="monograph-title-col">
          <p class="eyebrow-line">${escapeHtml(`${geo.city} • ${geo.district} • ${geo.placeName}`)}</p>
          <h1 id="hakkinda-baslik" class="monograph-heading">${escapeHtml(pageHeading)}</h1>
        </div>
        <div class="monograph-copy-col">
          <p class="monograph-lead">${escapeHtml(about.platformSummary || '')}</p>
        </div>
      </div>
      <figure class="archival-figure" itemprop="primaryImageOfPage" itemscope itemtype="https://schema.org/ImageObject">
        <meta itemprop="name" content="${escapeHtml(geo.fullPlaceLabel)} Yerel Kent Arşivi Website Kimlik Kartı">
        <meta itemprop="encodingFormat" content="image/svg+xml">
        <meta itemprop="width" content="1200">
        <meta itemprop="height" content="630">
        ${(!opts.inlineAssets && routeTable && routeTable.baseUrl) ? `<link itemprop="url" href="${escapeHtml(routeTable.baseUrl + '/assets/og-card.svg')}">` : ''}
        <img src="${escapeHtml(ogCardSrc)}" itemprop="contentUrl" alt="${escapeHtml(geo.fullPlaceLabel)} açık kaynaklı, izleyicisiz ve Javascript içermeyen yerel kent arşivi website kimlik kartı." width="1200" height="630" loading="lazy">
        <figcaption class="archival-figcaption" itemprop="caption description">${escapeHtml(geo.fullPlaceLabel)} açık kaynaklı, izleyicisiz ve Javascript içermeyen yerel kent arşivi website kimlik kartı.</figcaption>
      </figure>
    </div>
  </section>

  <section class="standards-band" aria-labelledby="ilkeler-baslik">
    <div class="container">
      <div class="section-rule-head">
        <div>
          <h2 id="ilkeler-baslik" class="section-heading">İlkeler</h2>
          <p class="section-subnote">Seküler ve Demokratik Sosyal Liberal değerler çerçevesinde şekillenen yayın ve kamusal takip ilkelerimiz.</p>
        </div>
      </div>
      <div class="standards-grid">
        <div class="standard-col">
          <span class="standard-num" aria-hidden="true">01</span>
          <h3 class="standard-title">Şeffaflık ve Doğrulanabilir Veri</h3>
          <p class="standard-desc">Söylentiye, kulaktan dolma lafa ya da “bir arkadaş söyledi”ye burada yer yok! ${escapeHtml(geo.placeName)} için açılan her dosya; tarihli kayıtlar, somut sayılar ve tıklayıp kendi gözünle kontrol edebileceğin açık kaynaklarla masaya konur.</p>
        </div>
        <div class="standard-col">
          <span class="standard-num" aria-hidden="true">02</span>
          <h3 class="standard-title">Kamusal Hesap Verebilirlik</h3>
          <p class="standard-desc">Verilen sözler sosyal medya akışında uçup gitmesin, tozlu raflarda unutulmasın diye buradayız! Hangi kurumun ne söz verdiğini, sürecin nerede tıkandığını ve hangi adımın atıldığını günü gününe canlı bir hafızada tutuyoruz.</p>
        </div>
        <div class="standard-col">
          <span class="standard-num" aria-hidden="true">03</span>
          <h3 class="standard-title">Daha İyisinin Yapılması</h3>
          <p class="standard-desc">Sadece dert yanıp dağılmak bize göre değil; derdimiz mahallemizi bir adım ileri taşımak! Her dosyada net çözüm önerilerini, ulaşılabilir hedefleri ve atılan somut adımları görünür kılarak ${escapeHtml(geo.placeName)} genelinde daha iyisini birlikte zorluyoruz.</p>
        </div>
      </div>
    </div>
  </section>

  <section id="kaynak-kodu" class="source-code-section" aria-labelledby="kaynak-kodu-baslik">
    <div class="container">
      <div class="section-rule-head">
        <h2 id="kaynak-kodu-baslik" class="section-heading">${escapeHtml(sourceTitle)}</h2>
      </div>
      <article class="source-code-card" itemscope itemtype="https://schema.org/SoftwareSourceCode">
        <meta itemprop="name" content="${escapeHtml((site.brandName || (routeTable && routeTable.cleanDomain) || 'karapurcekmahallesi.org.tr') + ' — Açık Kaynak Kod Deposu')}">
        <meta itemprop="programmingLanguage" content="HTML5">
        <meta itemprop="programmingLanguage" content="CSS3">
        <meta itemprop="runtimePlatform" content="Zero-JS Statik Web (Debian 13)">
        <meta itemprop="isAccessibleForFree" content="true">
        <link itemprop="license" href="https://www.gnu.org/licenses/gpl-3.0.html">
        <div class="microdata-meta">
          ${KS.generator.buildPlaceMicrodata('about', site)}
        </div>
        <div class="source-code-body">
          <span class="source-code-kicker">Açık Kaynak (GNU GPL v3.0) • Zero-JS • Otomatik Senkron</span>
          <p class="source-code-desc" itemprop="description">${escapeHtml(sourceDesc)}</p>
          <p class="source-code-repo-hint">${repoHintHtml}</p>
        </div>
        <div class="source-code-action">
          <a class="source-code-btn" href="${escapeHtml(repoInfo.url)}" target="_blank" rel="noopener noreferrer" itemprop="codeRepository" aria-label="${escapeHtml(sourceBtnLabel + ' (GitHub üzerinde yeni sekmede açılır)')}">
            <svg class="source-code-icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11.02 11.02 0 0 1 5.78 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>
            <span>${escapeHtml(sourceBtnLabel)}</span>
            <span class="ext-arrow" aria-hidden="true">↗</span>
          </a>
        </div>
      </article>
    </div>
  </section>
${ecosystemSectionHtml}`;
  }

  /**
   * Sayfa 6 (`iletisim.html` — İletişim): Karapürçek Mahallesi yurttaşlarının tercih ettikleri
   * kanaldan doğrudan ulaşabilmesi için Zero-JS WhatsApp (yeşil palet), Telegram (gök-mavi palet),
   * Signal (kobalt-mavi palet) kartları, yalın doğrudan e-posta bloğu ve Schema.org
   * `ContactPage` / `ContactPoint` / `BreadcrumbList` HTML5 Microdata işaretlemesini üretir.
   * @param {Object} st - Güncel editör durum nesnesi
   * @param {Object} [routeTable] - Tam site rota tablosu
   * @returns {string} `iletisim.html` ana içerik HTML metni
   */
  function buildContactPage(st, routeTable) {
    const site = st.site || {};
    const defContact = (KS.assets && KS.assets.DEFAULT_STATE && KS.assets.DEFAULT_STATE.contact) || {};
    const contact = (st.contact && typeof st.contact === 'object') ? st.contact : defContact;
    const gen = KS.generator;
    const geo = gen.resolveGeoContext(site);
    const navOverview = site.navOverviewLabel || 'Dosya Masası';
    const navDossiers = site.navDossiersLabel || 'Kamusal Dosyalar';
    const navActivities = site.navActivitiesLabel || 'Etkinlikler';
    const navContact = site.navContactLabel || 'İletişim';
    const pageHeading = String(contact.sectionTitle || navContact || 'İletişim').trim() || 'İletişim';
    const contactCanonical = (routeTable && routeTable.corePages && routeTable.corePages['iletisim'] && routeTable.corePages['iletisim'].canonicalUrl) || '';
    const baseUrl = (routeTable && routeTable.baseUrl) || 'https://karapurcekmahallesi.org.tr';
    const orgName = String(site.brandName || (routeTable && routeTable.cleanDomain) || 'karapurcekmahallesi.org.tr').trim();

    const phoneEnabled = contact.phoneEnabled === true;
    const phone = normalizeContactPhone(
      contact.phoneDisplay || defContact.phoneDisplay || '+90 500 000 00 00',
      defContact.phoneDisplay || '+90 500 000 00 00'
    );
    const emailAddr = sanitizeEmailAddress(
      contact.email || defContact.email || 'iletisim@karapurcekmahallesi.org.tr',
      defContact.email || 'iletisim@karapurcekmahallesi.org.tr'
    );
    const mailtoHref = 'mailto:' + emailAddr;

    const leadText = String(contact.lead || defContact.lead || '').trim() ||
      `${geo.placeName} için fikir, gözlem ve çözüm önerilerini paylaşmak ya da birlikte harekete geçmek için hangi kanal sana daha rahat geliyorsa hemen yaz.`;
    const scopeNote = (typeof contact.scopeNote === 'string')
      ? contact.scopeNote.trim()
      : String(defContact.scopeNote || '').trim();

    const purposeItems = Array.isArray(contact.purposeItems)
      ? contact.purposeItems
      : (Array.isArray(defContact.purposeItems) ? defContact.purposeItems : []);
    const privacyPrinciples = Array.isArray(contact.privacyPrinciples)
      ? contact.privacyPrinciples
      : (Array.isArray(defContact.privacyPrinciples) ? defContact.privacyPrinciples : []);

    const breadcrumbHtml = gen.buildBreadcrumbMicrodataHtml([
      { label: navOverview, href: 'index.html' },
      { label: pageHeading, canonicalUrl: contactCanonical, isCurrent: true }
    ]);

    const scopeNoteHtml = scopeNote
      ? `\n      <p class="contact-scope-note">${escapeHtml(scopeNote)}</p>`
      : '';

    const guidanceCards = [];
    if (purposeItems.length) {
      guidanceCards.push(`        <article class="contact-guidance-card" aria-labelledby="iletisim-kapsam-baslik">
          <h2 id="iletisim-kapsam-baslik" class="contact-guidance-heading">Hangi Konularda Ulaşabilirsiniz?</h2>
          <ol class="contact-purpose-list">${purposeItems.map((text, idx) => `
            <li>
              <span class="contact-purpose-num" aria-hidden="true">${String(idx + 1).padStart(2, '0')}</span>
              <span>${escapeHtml(text)}</span>
            </li>`).join('')}
          </ol>
          <div class="contact-internal-links">
            <a class="contact-internal-link" href="kamusal-dosyalar.html">${escapeHtml(navDossiers)} Arşivi →</a>
            <a class="contact-internal-link" href="yurttas-etkinlikleri.html">${escapeHtml(navActivities)} →</a>
          </div>
        </article>`);
    }
    if (privacyPrinciples.length) {
      guidanceCards.push(`        <article class="contact-guidance-card" aria-labelledby="iletisim-ilkeler-baslik">
          <h2 id="iletisim-ilkeler-baslik" class="contact-guidance-heading">Şeffaflık, Gizlilik ve Gözetimsizlik</h2>
          <details class="civic-disclosure contact-disclosure" open>
            <summary class="civic-disclosure-trigger">
              <span>Veri Güvenliği ve Açık İletişim İlkeleri</span>
              <span aria-hidden="true">▾</span>
            </summary>
            <div class="civic-disclosure-body">
              <ul class="civic-disclosure-list">
                ${privacyPrinciples.map(item => `<li>${escapeHtml(item)}</li>`).join('')}
              </ul>
            </div>
          </details>
          <div class="contact-internal-links">
            <a class="contact-internal-link" href="hakkinda.html">Platform İlkeleri ve Kaynak Kodu →</a>
          </div>
        </article>`);
    }
    const guidanceGridHtml = guidanceCards.length
      ? `\n      <div class="contact-guidance-grid${guidanceCards.length === 1 ? ' contact-guidance-grid--single' : ''}">\n${guidanceCards.join('\n\n')}\n      </div>`
      : '';

    /* [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
     * [HATA NEDENİ] `<address>` etiketi HTML5 standardına aykırı olarak `<article>` ve `<h2>` başlıklarını sarmalıyordu; e-posta başlığı "Doğrudan E-posta" etiketini taşıyordu.
     * [ÇÖZÜM VE ÖNLEM] Sarmalayıcı `<div class="contact-address-block">` olarak düzeltildi; e-posta kart başlığı "E-Posta" ve erişilebilirlik etiketi "E-Posta adresi: ..." olarak güncellendi. */
    return `  <section class="dossiers-header-band contact-header-band contact-theme" aria-labelledby="iletisim-baslik">
    <div class="container">
      ${breadcrumbHtml}
      <div class="dossiers-header-row">
        <div>
          <p class="eyebrow-line">${escapeHtml(`${geo.city} • ${geo.district} • ${geo.placeName}`)}</p>
          <h1 id="iletisim-baslik" class="view-page-title">${escapeHtml(pageHeading)}</h1>
          <p class="view-page-lead">${escapeHtml(leadText)}</p>
        </div>
        <span class="section-count-note">${phoneEnabled ? '4 açık kanal' : '1 açık kanal'}</span>
      </div>
    </div>
  </section>

  <section class="dossiers-workspace contact-theme" aria-label="Doğrudan yurttaş iletişim kanalları">
    <div class="container" itemprop="mainEntity" itemscope itemtype="https://schema.org/Organization">
      <meta itemprop="name" content="${escapeHtml(orgName)}">
      <link itemprop="url" href="${escapeHtml(baseUrl + '/')}">
      <div itemprop="contactPoint" itemscope itemtype="https://schema.org/ContactPoint">
        <meta itemprop="contactType" content="Yurttaş İletişimi">
        <meta itemprop="availableLanguage" content="tr">${phoneEnabled ? `
        <meta itemprop="telephone" content="${escapeHtml(phone.e164)}">` : ''}
        <meta itemprop="email" content="${escapeHtml(emailAddr)}">${phoneEnabled ? `
        <link itemprop="url" href="${escapeHtml(phone.whatsappHref)}">
        <link itemprop="url" href="${escapeHtml(phone.telegramHref)}">
        <link itemprop="url" href="${escapeHtml(phone.signalHref)}">` : ''}
        <div class="microdata-meta">
          ${gen.buildPlaceMicrodata('areaServed', site)}
        </div>

        <div class="contact-address-block">${phoneEnabled ? `
          <div class="contact-channels-grid">
            <article class="contact-card contact-card--whatsapp" aria-labelledby="kanal-whatsapp-baslik">
              <div class="contact-card-head">
                <span class="contact-icon-badge" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5Z"/><path d="M9.4 8.9c.2-.4.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.5-.1.7l-.5.6c-.1.1-.2.3-.1.5.4.8 1.2 1.6 2 2 .2.1.4 0 .5-.1l.6-.5c.2-.2.5-.2.7-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3-.1.6-.5.8-.5.3-1.4.4-2.5 0-1.6-.6-3.7-2.4-4.5-4.3-.4-.9-.4-1.8-.1-2.4Z"/></svg>
                </span>
                <h2 id="kanal-whatsapp-baslik" class="contact-card-title">WhatsApp</h2>
              </div>
              <div class="contact-value-box">
                <span class="contact-value-number">${escapeHtml(phone.display)}</span>
              </div>
              <div class="contact-card-foot">
                <a class="contact-cta-btn contact-cta-btn--whatsapp" href="${escapeHtml(phone.whatsappHref)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(`${phone.display} numarasına WhatsApp üzerinden mesaj gönder (yeni sekmede açılır)`)}">
                  <span>WhatsApp ile Yaz</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            </article>

            <article class="contact-card contact-card--telegram" aria-labelledby="kanal-telegram-baslik">
              <div class="contact-card-head">
                <span class="contact-icon-badge" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21.5 3.5 2.5 10.8l6.6 2.5 2.4 6.7 3.3-3.8 4.4 3.3 2.3-16Z"/><path d="M21.5 3.5 9.1 13.3"/></svg>
                </span>
                <h2 id="kanal-telegram-baslik" class="contact-card-title">Telegram</h2>
              </div>
              <div class="contact-value-box">
                <span class="contact-value-number">${escapeHtml(phone.display)}</span>
              </div>
              <div class="contact-card-foot">
                <a class="contact-cta-btn contact-cta-btn--telegram" href="${escapeHtml(phone.telegramHref)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(`${phone.display} numarasına Telegram üzerinden mesaj gönder (yeni sekmede açılır)`)}">
                  <span>Telegram ile Yaz</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            </article>

            <article class="contact-card contact-card--signal" aria-labelledby="kanal-signal-baslik">
              <div class="contact-card-head">
                <span class="contact-icon-badge" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5" stroke-dasharray="3.2 2.8"/><path d="M12 6.5a5.5 5.5 0 0 1 4.6 8.5l.6 2.3-2.3-.6A5.5 5.5 0 1 1 12 6.5Z"/></svg>
                </span>
                <h2 id="kanal-signal-baslik" class="contact-card-title">Signal</h2>
              </div>
              <div class="contact-value-box">
                <span class="contact-value-number">${escapeHtml(phone.display)}</span>
              </div>
              <div class="contact-card-foot">
                <a class="contact-cta-btn contact-cta-btn--signal" href="${escapeHtml(phone.signalHref)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(`${phone.display} numarasına Signal üzerinden mesaj gönder (yeni sekmede açılır)`)}">
                  <span>Signal ile Yaz</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            </article>
          </div>` : ''}

          <article class="contact-email-card" aria-labelledby="kanal-eposta-baslik">
            <div class="contact-email-lead">
              <span class="contact-email-icon" aria-hidden="true">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/></svg>
              </span>
              <div class="contact-email-meta">
                <h2 id="kanal-eposta-baslik" class="contact-email-label">E-Posta</h2>
                <a class="contact-email-address" href="${escapeHtml(mailtoHref)}" aria-label="${escapeHtml(`E-Posta adresi: ${emailAddr}`)}">${escapeHtml(emailAddr)}</a>
              </div>
            </div>
            <a class="contact-email-btn" href="${escapeHtml(mailtoHref)}" aria-label="${escapeHtml(`${emailAddr} adresine e-posta gönder`)}">
              <span>E-posta Gönder</span>
              <span aria-hidden="true">→</span>
            </a>
          </article>
        </div>
      </div>${scopeNoteHtml}${guidanceGridHtml}
    </div>
  </section>`;
  }

  /**
   * Özel Zero-JS `404.html` (Sayfa Bulunamadı) sayfasını üretir.
   * Kırık/taşınmış veya yanlış yazılmış URL'lerde ziyaretçiyi izleyici ve JS olmadan
   * Karapürçek Mahallesi ana dizinlerine yönlendirir (`robots: noindex, follow`).
   * @param {Object} st - Güncel editör durum nesnesi
   * @param {Object} [routeTable] - Tam site rota tablosu
   * @returns {string} `404.html` ana içerik HTML metni
   */
  function buildNotFoundPage(st, routeTable) {
    const site = st.site || {};
    const geo = KS.generator.resolveGeoContext(site);
    const navOverview = site.navOverviewLabel || 'Dosya Masası';
    const navDossiers = site.navDossiersLabel || 'Kamusal Dosyalar';
    const navActivities = site.navActivitiesLabel || 'Etkinlikler';
    const navNews = site.navNewsLabel || 'Haberler';
    const navContact = site.navContactLabel || 'İletişim';

    return `  <section class="not-found-section" aria-labelledby="not-found-heading">
    <div class="container">
      <div class="not-found-card">
        <p class="eyebrow-line">${escapeHtml(`${geo.city} • ${geo.district} • ${geo.placeName}`)} • 404</p>
        <h1 id="not-found-heading" class="view-page-title">Sayfa Bulunamadı (404)</h1>
        <p class="view-page-lead">Aradığınız bağlantı taşınmış, kaldırılmış ya da hatalı yazılmış olabilir. ${escapeHtml(geo.placeName)} kalıcı kent dosyalarına, etkinliklere ve güncel haberlere aşağıdaki doğrudan bağlantılardan ulaşabilirsiniz.</p>
        <div class="action-row">
          <a class="civic-btn" href="index.html">
            <span>${escapeHtml(navOverview)}</span>
            <span class="btn-arrow" aria-hidden="true">→</span>
          </a>
          <a class="civic-btn civic-btn-ghost" href="kamusal-dosyalar.html">
            <span>${escapeHtml(navDossiers)}</span>
          </a>
          <a class="civic-btn civic-btn-ghost" href="yurttas-etkinlikleri.html">
            <span>${escapeHtml(navActivities)}</span>
          </a>
          <a class="civic-btn civic-btn-ghost" href="haberler.html">
            <span>${escapeHtml(navNews)}</span>
          </a>
          <a class="civic-btn civic-btn-ghost" href="iletisim.html">
            <span>${escapeHtml(navContact)}</span>
          </a>
        </div>
      </div>
    </div>
  </section>`;
  }

  KS.generator.buildOverviewPage = buildOverviewPage;
  KS.generator.buildDossiersPage = buildDossiersPage;
  KS.generator.buildSingleDossierPage = buildSingleDossierPage;
  KS.generator.buildActivitiesPage = buildActivitiesPage;
  KS.generator.buildSingleActivityPage = buildSingleActivityPage;
  KS.generator.buildSinglePetitionDraftPage = buildSinglePetitionDraftPage;
  KS.generator.buildNewsPage = buildNewsPage;
  KS.generator.buildSingleNewsPage = buildSingleNewsPage;
  KS.generator.buildAboutPage = buildAboutPage;
  KS.generator.buildContactPage = buildContactPage;
  KS.generator.buildNotFoundPage = buildNotFoundPage;
});
