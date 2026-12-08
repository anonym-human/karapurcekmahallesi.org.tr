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
    sortTimelineEntriesDesc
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
  function renderStructuredDossierBody(rawBody, headingTag = 'h2') {
    const safeTag = (headingTag === 'h3') ? 'h3' : 'h2';
    const lines = String(rawBody || '').replace(/\r\n/g, '\n').split('\n');
    const blocks = [];
    let paragraphLines = [];
    let listItems = [];

    function flushParagraph() {
      if (!paragraphLines.length) return;
      blocks.push(`<p class="dossier-paragraph">${escapeHtml(paragraphLines.join(' '))}</p>`);
      paragraphLines = [];
    }

    function flushList() {
      if (!listItems.length) return;
      const itemsHtml = listItems.map(item => `<li>${escapeHtml(item)}</li>`).join('');
      blocks.push(`<ul class="dossier-list">${itemsHtml}</ul>`);
      listItems = [];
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
        const headingText = trimmed.slice(3).trim();
        if (headingText) {
          blocks.push(`<${safeTag} class="dossier-subheading">${escapeHtml(headingText)}</${safeTag}>`);
        }
        return;
      }
      if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
        flushParagraph();
        const itemText = trimmed.slice(2).trim();
        if (itemText) {
          listItems.push(itemText);
        }
        return;
      }
      flushList();
      paragraphLines.push(trimmed);
    });

    flushParagraph();
    flushList();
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
    const rawSummary = String(a.summary || a.purpose || '').replace(/\s+/g, ' ').trim();
    const shortSummary = rawSummary.length > 160 ? rawSummary.slice(0, 157).trim() + '...' : rawSummary;
    const updIso = parseTurkishDateToIso(a.updatedAt) || parseTurkishDateToIso(a.date);
    const updTr = formatTurkishDate(updIso) || '-';

    let contextCue = '';
    if (a.activityType === 'bus-observations') {
      const obsCount = Array.isArray(a.observations) ? a.observations.length : 0;
      contextCue = obsCount > 0
        ? `${obsCount} saha gözlemi`
        : 'Saha gözlemleri arşivi';
    } else if (a.activityType === 'petition') {
      const chCount = (a.petition && Array.isArray(a.petition.channels)) ? a.petition.channels.length : 0;
      contextCue = chCount > 0 ? `Taslak dilekçe · ${chCount} kurum kanalı` : 'Hazır taslak dilekçe';
    } else {
      contextCue = a.relatedDossierSlug ? 'Kalıcı dosya bağlantılı' : 'Açık yurttaş katılımı';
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
    const activities = Array.isArray(st.activities) ? st.activities : [];
    const featuredActivities = activities.slice(0, 3);
    const navDossiers = site.navDossiersLabel || 'Kamusal Dosyalar';
    const navActivities = site.navActivitiesLabel || 'Etkinlikler';
    const navAbout = site.navAboutLabel || 'Hakkında';
    const summary = (KS.utils && typeof KS.utils.computeOpenRecordSummary === 'function')
      ? KS.utils.computeOpenRecordSummary(st)
      : {
          dossierCount: dossierPages.length,
          timelineCount: safeDossiers.reduce((sum, d) => sum + (d && Array.isArray(d.timeline) ? d.timeline.length : 0), 0),
          activityCount: activities.length,
          lastUpdatedIso: '',
          lastUpdatedDisplay: '—'
        };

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
            <div class="tally-item">
              <dt>Günlük Kaydı</dt>
              <dd class="tally-num">${String(summary.timelineCount).padStart(2, '0')}</dd>
            </div>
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
          <h2 id="dosya-dizini-baslik" class="section-heading">Kalıcı Kent Dosyaları Dizini</h2>
          <p class="section-subnote">${escapeHtml(geo.fullPlaceLabel)} kent sorunları; sorumlu kurum, kanıt bağlantısı, çözüm önerisi ve tarihli süreç günlüğüyle izlenir.</p>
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
          const numTag = String(idx + 1).padStart(2, '0');
          const recordCode = String(d.recordCode || ('KPM-' + numTag)).trim();
          const institution = String(d.responsibleInstitution || '').trim();
          const metricsCount = Array.isArray(d.keyMetrics) ? d.keyMetrics.length : 0;
          const timelineCount = Array.isArray(d.timeline) ? d.timeline.length : 0;
          const statsLabel = metricsCount + ' veri · ' + timelineCount + ' kayıt';
          const firstMetric = metricsCount > 0 ? d.keyMetrics[0] : null;
          const primaryMetric = firstMetric
            ? [firstMetric.label, firstMetric.value].map(v => String(v || '').trim()).filter(Boolean).join(': ')
            : '';
          const excerptText = String(d.summary || '').trim();
          const shortExcerpt = excerptText.length > 165 ? excerptText.slice(0, 162).trim() + '...' : excerptText;
          return `
            <a class="directory-entry" href="${escapeHtml(entry.filename)}" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
              <meta itemprop="position" content="${idx + 1}">
              <link itemprop="url" href="${escapeHtml(entry.canonicalUrl)}">
              <div class="directory-entry-head">
                <span class="directory-icon-badge" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                  <span class="directory-num">${escapeHtml(recordCode)}</span>
                </span>
                <div class="directory-meta-stack">
                  <span class="directory-cat">${escapeHtml(normalizeSingleWordCategory(d.category))}</span>
                  <span class="status-tag tone-${escapeHtml(tone)}">${escapeHtml(d.statusBadge)}</span>
                </div>
              </div>
              <h3 class="directory-title" itemprop="name">${escapeHtml(d.title)}</h3>
              ${shortExcerpt ? `<p class="directory-excerpt">${escapeHtml(shortExcerpt)}</p>` : ''}
              ${institution ? `<p class="directory-institution-cue"><strong>İlgili Kurum:</strong> ${escapeHtml(institution)}</p>` : ''}
              <div class="directory-data-strip">
                ${primaryMetric ? `<span class="directory-metric-cue">${escapeHtml(primaryMetric)}</span>` : ''}
                <span class="directory-stats-cue">${escapeHtml(statsLabel)}</span>
              </div>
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

    return `  <section class="dossiers-header-band" aria-labelledby="dosyalar-baslik">
    <div class="container">
      ${breadcrumbHtml}
      <div class="dossiers-header-row">
        <div>
          <h1 id="dosyalar-baslik" class="view-page-title">${escapeHtml(navDossiers)}</h1>
          <p class="view-page-lead">Doğrulanabilir veri göstergeleri, açık gerekçeler ve tarihli gelişme günlükleriyle ${escapeHtml(geo.placeName)} yaşayan arşivi.</p>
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

          return `
          <article id="dosya-${escapeHtml(entry.slug)}" class="dossier-article dossier-title-item" data-dossier-slug="${escapeHtml(entry.slug)}" data-cat-id="${escapeHtml(meta.catId)}" data-tone="${escapeHtml(tone)}" aria-labelledby="title-${escapeHtml(entry.slug)}" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
            <meta itemprop="position" content="${idx + 1}">
            <link itemprop="url" href="${escapeHtml(entry.canonicalUrl)}">
            <h2 id="title-${escapeHtml(entry.slug)}" class="dossier-title">
              <a class="dossier-title-link" href="${escapeHtml(entry.filename)}">
                <span itemprop="name">${escapeHtml(d.title)}</span>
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
  function buildSingleDossierPage(st, pageEntry, routeTable) {
    const site = st.site || {};
    const gen = KS.generator;
    const dossierPages = Array.isArray(routeTable && routeTable.dossierPages) ? routeTable.dossierPages : [];
    const d = (pageEntry && pageEntry.dossier) || {};
    const navOverview = site.navOverviewLabel || 'Dosya Masası';
    const navDossiers = site.navDossiersLabel || 'Kamusal Dosyalar';

    const cleanCategory = normalizeSingleWordCategory(d.category);
    const tone = sanitizeStatusTone(d.statusTone);
    const pubIso = parseTurkishDateToIso(d.publishedAt);
    const updIso = parseTurkishDateToIso(d.updatedAt);
    const pubTr = formatTurkishDate(pubIso) || '-';
    const updTr = formatTurkishDate(updIso) || '-';
    const idx = Number.isInteger(pageEntry && pageEntry.index) ? pageEntry.index : 0;
    const numTag = String(idx + 1).padStart(2, '0');
    const recordCode = String(d.recordCode || ('KPM-' + numTag)).trim();
    const institution = String(d.responsibleInstitution || '').trim();
    const evidenceLabel = String(d.evidenceLabel || '').trim();
    const safeEvidenceUrl = sanitizeExternalUrl(d.evidenceUrl, '');
    const progressStatus = String(d.progressStatus || '').trim();
    const solutionProposal = String(d.solutionProposal || '').trim();
    const metrics = Array.isArray(d.keyMetrics) ? d.keyMetrics : [];
    const timeline = sortTimelineEntriesDesc(Array.isArray(d.timeline) ? d.timeline : []);
    const prevEntry = idx > 0 ? dossierPages[idx - 1] : null;
    const nextEntry = (idx >= 0 && idx + 1 < dossierPages.length) ? dossierPages[idx + 1] : null;
    const breadcrumbHtml = gen.buildBreadcrumbMicrodataHtml([
      { label: navOverview, href: 'index.html' },
      { label: navDossiers, href: 'kamusal-dosyalar.html' },
      { label: d.title || pageEntry.slug, canonicalUrl: pageEntry.canonicalUrl, isCurrent: true }
    ]);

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
              const itemNum = String(itemIdx + 1).padStart(2, '0');
              const itemCode = String(itemDossier.recordCode || ('KPM-' + itemNum)).trim();
              return `
              <li>
                <a class="toc-link${isCurrent ? ' is-active' : ''}" href="${escapeHtml(entry.filename)}"${isCurrent ? ' aria-current="page"' : ''}>
                  <span class="toc-num">${escapeHtml(itemCode)}</span>
                  <span class="toc-text">${escapeHtml(itemDossier.title)}</span>
                </a>
              </li>`;
            }).join('')}
          </ol>
        </aside>

        <article id="dosya-ust" class="dossier-article dossier-standalone" aria-labelledby="dossier-page-title" itemprop="mainEntity" itemscope itemtype="https://schema.org/Report">
          <link itemprop="mainEntityOfPage" href="${escapeHtml(pageEntry.canonicalUrl)}">
          <meta itemprop="reportNumber" content="${escapeHtml(recordCode)}">
          <meta itemprop="inLanguage" content="tr-TR">
          <link itemprop="image" href="${escapeHtml(routeTable.baseUrl + '/assets/og-card.svg')}">
          ${safeEvidenceUrl ? `<link itemprop="citation" href="${escapeHtml(safeEvidenceUrl)}">` : ''}
          <div class="microdata-meta">
            ${gen.buildOrganizationMicrodata(st, routeTable, null, 'author publisher')}
            ${gen.buildPlaceMicrodata('about', site)}
          </div>
          <header class="dossier-head">
            <div class="dossier-meta-bar">
              <div class="dossier-meta-left">
                <span class="dossier-record-code">${escapeHtml(recordCode)}</span>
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

            <p class="dossier-summary" itemprop="description">${escapeHtml(d.summary)}</p>

            <div id="kurumsal-bilgi" class="dossier-accountability-grid" role="region" aria-label="Kurumsal sorumluluk ve doğrulama bilgileri">
              <div class="accountability-cell">
                <span class="accountability-label">Arşiv Kimliği &amp; Kalıcı Çapa</span>
                <span class="accountability-value">
                  <span class="dossier-record-code">${escapeHtml(recordCode)}</span>
                  <a class="permalink-anchor" href="#dosya-ust" aria-label="Dosya kalıcı bağlantısı">#dosya-ust</a>
                </span>
              </div>
              <div class="accountability-cell">
                <span class="accountability-label">İlgili Kamu Kurumu</span>
                <span class="accountability-value">${escapeHtml(institution || 'Belirtilmedi')}</span>
              </div>
              <div class="accountability-cell">
                <span class="accountability-label">Doğrulama / Kaynak Bağlantısı</span>
                <span class="accountability-value">
                  ${safeEvidenceUrl
                    ? `<a class="evidence-ext-link" href="${escapeHtml(safeEvidenceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(evidenceLabel || safeEvidenceUrl)} ↗</a>`
                    : escapeHtml(evidenceLabel || 'Dosya içi tarihli kronolojik kaynaklar')}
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
            ${renderStructuredDossierBody(d.body, 'h2')}
          </section>

          ${(progressStatus || solutionProposal) ? `
          <section id="cozum-ve-ilerleme" class="solution-progress-box" aria-labelledby="solution-heading">
            <div class="solution-progress-head">
              <h2 id="solution-heading" class="dossier-subblock-title">Çözüm Önerileri ve İyileştirme Hedefi</h2>
              <a class="permalink-anchor" href="#cozum-ve-ilerleme" aria-label="Çözüm ve ilerleme kalıcı bağlantısı">#</a>
            </div>
            ${progressStatus ? `
              <div class="progress-status-banner">
                <span class="progress-status-kicker">Güncel İlerleme Durumu</span>
                <p class="progress-status-text">${escapeHtml(progressStatus)}</p>
              </div>
            ` : ''}
            ${solutionProposal ? renderStructuredDossierBody(solutionProposal, 'h3') : ''}
          </section>
          ` : ''}

          <section id="kronoloji" class="timeline-box" aria-labelledby="timeline-heading">
            <div class="solution-progress-head">
              <h2 id="timeline-heading" class="dossier-subblock-title">Kronolojik Güncelleme Günlüğü (${timeline.length})</h2>
              <a class="permalink-anchor" href="#kronoloji" aria-label="Kronolojik günlük kalıcı bağlantısı">#</a>
            </div>
            ${timeline.length ? `
              <ol class="timeline-list">
                ${timeline.map(tl => {
                  const entryIso = parseTurkishDateToIso(tl.date);
                  const entryTr = formatTurkishDate(entryIso) || tl.date;
                  const safeSrcUrl = sanitizeExternalUrl(tl.sourceUrl, '');
                  return `
                    <li id="kayit-${escapeHtml(tl.id)}" class="timeline-entry">
                      <div class="timeline-date-col">
                        ${entryIso ? `<time class="timeline-date" datetime="${escapeHtml(entryIso)}">${escapeHtml(entryTr)}</time>` : `<span class="timeline-date">${escapeHtml(entryTr || '-')}</span>`}
                        <a class="timeline-permalink" href="#kayit-${escapeHtml(tl.id)}" aria-label="Bu güncelleme kaydının kalıcı bağlantısı">#</a>
                      </div>
                      <div class="timeline-body">
                        <strong class="timeline-heading">${escapeHtml(tl.heading)}</strong>
                        ${tl.detail ? `<p class="timeline-detail">${escapeHtml(tl.detail)}</p>` : ''}
                        ${safeSrcUrl
                          ? `<a class="timeline-source-link" href="${escapeHtml(safeSrcUrl)}" target="_blank" rel="noopener noreferrer">Kaynak: ${escapeHtml(tl.source || safeSrcUrl)} ↗</a>`
                          : (tl.source ? `<span class="timeline-source">Kaynak: ${escapeHtml(tl.source)}</span>` : '')}
                      </div>
                    </li>
                  `;
                }).join('')}
              </ol>
            ` : '<p class="timeline-detail">Henüz gelişme kaydı eklenmemiş.</p>'}
          </section>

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
    const activities = Array.isArray(st.activities) ? st.activities : [];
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

  /**
   * Bağımsız aktivite detay sayfasını (`<aktivite-slug>.html`) üretir.
   * Her aktivite için breadcrumb, yan aktivite fihristi, tek `<h1>`, amaç,
   * katılım/eylem adımları, ilgili kalıcı kent dosyası bağlantısı, `<time>`
   * damgaları ve aktivite türüne özel yapısal bölümleri (`bus-observations` için
   * anonim saha gözlemleri arşivi; `petition` için hazır taslak
   * dilekçe + kurum yönlendirme kanalları + çoklu başvuru etkisi) Zero-JS olarak basar.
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
    const safeSourceUrl = sanitizeExternalUrl(a.sourceUrl, '');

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

    if (a.activityType === 'petition') {
      const pet = (a.petition && typeof a.petition === 'object') ? a.petition : {};
      const channels = Array.isArray(pet.channels) ? pet.channels : [];
      const draftTitle = String(pet.draftTitle || 'Hazır Taslak Dilekçe').trim();
      const draftBody = String(pet.draftBody || '').trim();
      const impactTitle = String(pet.collectiveImpactTitle || 'Aynı veya Benzer Dilekçeyi Çok Kişinin Göndermesinin Etkisi').trim();
      const impactText = String(pet.collectiveImpactText || '').trim();

      specializedHtml = `
          <section id="taslak-dilekce" class="petition-section" aria-labelledby="taslak-dilekce-baslik">
            <div class="solution-progress-head">
              <h2 id="taslak-dilekce-baslik" class="dossier-subblock-title">${escapeHtml(draftTitle)}</h2>
              <a class="permalink-anchor" href="#taslak-dilekce" aria-label="Taslak dilekçe kalıcı bağlantısı">#</a>
            </div>
            <p class="petition-copy-hint">Metnin tamamını seçmek için aşağıdaki dilekçe kutusuna tıklayın (veya mobilde basılı tutup <strong>Tümünü Seç</strong> deyin), ardından kopyalayıp köşeli parantezli alanları kendinize göre güncelleyin.</p>
            <pre class="petition-draft-box" tabindex="0" aria-label="Kopyalanabilir hazır dilekçe taslağı">${escapeHtml(draftBody)}</pre>
          </section>

          <section id="kurum-kanallari" class="petition-channels-section" aria-labelledby="kurum-kanallari-baslik">
            <div class="solution-progress-head">
              <h2 id="kurum-kanallari-baslik" class="dossier-subblock-title">İlgili Kurumlardan Gönderim Yönlendirmesi</h2>
              <a class="permalink-anchor" href="#kurum-kanallari" aria-label="Kurum başvuru kanalları kalıcı bağlantısı">#</a>
            </div>
            ${pet.targetInstitutionsIntro ? `<p class="dossier-paragraph">${escapeHtml(pet.targetInstitutionsIntro)}</p>` : ''}
            ${channels.length > 0 ? `
              <div class="petition-channels-grid">
                ${channels.map(ch => {
                  const safeChUrl = sanitizeExternalUrl(ch.url, '');
                  return `
                    <article class="petition-channel-card">
                      <h3 class="petition-channel-name">${escapeHtml(ch.name)}</h3>
                      ${ch.note ? `<p class="petition-channel-note">${escapeHtml(ch.note)}</p>` : ''}
                      ${safeChUrl
                        ? `<a class="evidence-ext-link" href="${escapeHtml(safeChUrl)}" target="_blank" rel="noopener noreferrer">Resmî Başvuru Kanalı ↗</a>`
                        : ''}
                    </article>`;
                }).join('')}
              </div>
            ` : ''}
          </section>

          ${impactText ? `
          <section id="toplu-basvuru-etkisi" class="petition-impact-box" aria-labelledby="toplu-basvuru-baslik">
            <div class="solution-progress-head">
              <h2 id="toplu-basvuru-baslik" class="activity-subblock-heading">${escapeHtml(impactTitle)}</h2>
              <a class="permalink-anchor" href="#toplu-basvuru-etkisi" aria-label="Toplu başvuru etkisi kalıcı bağlantısı">#</a>
            </div>
            <p class="petition-impact-text">${escapeHtml(impactText)}</p>
          </section>
          ` : ''}`;
    }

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
          ${safeSourceUrl ? `<link itemprop="citation" href="${escapeHtml(safeSourceUrl)}">` : ''}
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

            <p class="dossier-summary" itemprop="description">${escapeHtml(a.purpose || a.summary || '')}</p>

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
                <span class="accountability-label">Bağlı Kalıcı Kent Dosyası</span>
                <span class="accountability-value">
                  ${relatedEntry
                    ? `<a class="evidence-ext-link" href="${escapeHtml(relatedEntry.filename)}">${escapeHtml((relatedEntry.dossier && relatedEntry.dossier.recordCode ? relatedEntry.dossier.recordCode + ' — ' : '') + ((relatedEntry.dossier && relatedEntry.dossier.title) || relatedEntry.slug))} →</a>`
                    : (safeSourceUrl
                        ? `<a class="evidence-ext-link" href="${escapeHtml(safeSourceUrl)}" target="_blank" rel="noopener noreferrer">İlgili Kaynak Bağlantısı ↗</a>`
                        : 'Tüm Karapürçek dosyalarıyla ilişkili')}
                </span>
              </div>
            </div>
          </header>

          ${a.actionSteps ? `
          <section id="eylem-adimlari" class="solution-progress-box" aria-labelledby="action-steps-heading">
            <div class="solution-progress-head">
              <h2 id="action-steps-heading" class="dossier-subblock-title">Nasıl Katılabilirsiniz? — Eylem Adımları</h2>
              <a class="permalink-anchor" href="#eylem-adimlari" aria-label="Eylem adımları kalıcı bağlantısı">#</a>
            </div>
            ${renderStructuredDossierBody(a.actionSteps, 'h3')}
          </section>
          ` : ''}

          ${specializedHtml}

          ${(safeSourceUrl && relatedEntry) ? `
          <p class="activity-source-note">Ek duyuru/kaynak: <a class="evidence-ext-link" href="${escapeHtml(safeSourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(safeSourceUrl)} ↗</a></p>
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
                ${relatedEntry ? `<a class="news-dossier-link" href="${escapeHtml(relatedEntry.filename)}"><span>İlgili Dosya: ${escapeHtml((relatedEntry.dossier && relatedEntry.dossier.recordCode ? relatedEntry.dossier.recordCode + ' — ' : '') + ((relatedEntry.dossier && relatedEntry.dossier.title) || relatedEntry.slug))}</span><span aria-hidden="true">→</span></a>` : ''}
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
    const actor = String(item.institutionOrActor || '').trim();
    const sourceLabel = String(item.sourceLabel || '').trim();
    const safeSourceUrl = sanitizeExternalUrl(item.sourceUrl, '');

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
          ${safeSourceUrl ? `<link itemprop="citation" href="${escapeHtml(safeSourceUrl)}">` : ''}
          <div class="microdata-meta">
            ${gen.buildOrganizationMicrodata(st, routeTable, null, 'author publisher')}
            ${gen.buildPlaceMicrodata('contentLocation', site)}
            ${gen.buildPlaceMicrodata('about', site)}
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

            ${item.summary ? `<p class="dossier-summary" itemprop="description">${escapeHtml(item.summary)}</p>` : ''}

            <div class="dossier-accountability-grid" role="region" aria-label="Haber kaynağı ve ilgili dosya bilgileri">
              <div class="accountability-cell">
                <span class="accountability-label">İlgili Kurum / Aktör</span>
                <span class="accountability-value">${escapeHtml(actor || `${geo.placeName} Yurttaş Takibi`)}</span>
              </div>
              <div class="accountability-cell">
                <span class="accountability-label">İlgili Kalıcı Kent Dosyası</span>
                <span class="accountability-value">
                  ${relatedEntry
                    ? `<a class="evidence-ext-link" href="${escapeHtml(relatedEntry.filename)}">${escapeHtml((relatedEntry.dossier && relatedEntry.dossier.recordCode ? relatedEntry.dossier.recordCode + ' — ' : '') + ((relatedEntry.dossier && relatedEntry.dossier.title) || relatedEntry.slug))} →</a>`
                    : 'Bağımsız mahalle haberi'}
                </span>
              </div>
              <div class="accountability-cell">
                <span class="accountability-label">Doğrulama / Kaynak</span>
                <span class="accountability-value">
                  ${safeSourceUrl
                    ? `<a class="evidence-ext-link" href="${escapeHtml(safeSourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(sourceLabel || safeSourceUrl)} ↗</a>`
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
            ${renderStructuredDossierBody(item.body || item.summary || '', 'h2')}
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
    return `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="about-ext-link"><span>${escapeHtml(text)}</span><span class="ext-arrow" aria-hidden="true">↗</span></a>`;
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
    const showEcosystem = about.ecosystemEnabled !== false;
    const rel = about.relatedSites || {};
    const bio = about.personalBio || {};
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
    const ecosystemSectionHtml = showEcosystem ? `
  <section class="ecosystem-section" aria-labelledby="ekosistem-baslik">
    <div class="container">
      <div class="section-rule-head">
        <h2 id="ekosistem-baslik" class="section-heading">Bağlantılı Ekosistem</h2>
      </div>
      <div class="ecosystem-grid">
        <article class="ecosystem-item" aria-labelledby="about-related-title">
          <span class="ecosystem-kicker">${escapeHtml(rel.blockTitle || 'İlişkili Diğer Siteler')}</span>
          <h3 id="about-related-title" class="ecosystem-domain">${escapeHtml(rel.label || 'sosyalliberal.org.tr')}</h3>
          <p class="ecosystem-desc">${escapeHtml(rel.description || '')}</p>
          <div class="ecosystem-action">
            ${renderSafeExternalLink(rel.url, rel.label)}
          </div>
        </article>

        <article class="ecosystem-item" aria-labelledby="about-personal-title">
          <span class="ecosystem-kicker">${escapeHtml(bio.blockTitle || 'Hazırlayan Hakkında')}</span>
          <h3 id="about-personal-title" class="ecosystem-domain">${escapeHtml(bio.label || 'salihberatyercel.info.tr')}</h3>
          <p class="ecosystem-desc">${escapeHtml(bio.description || '')}</p>
          <div class="ecosystem-action">
            ${renderSafeExternalLink(bio.url, bio.label)}
          </div>
        </article>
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

    const phone = normalizeContactPhone(
      contact.phoneDisplay || defContact.phoneDisplay || '+90 551 491 27 45',
      defContact.phoneDisplay || '+90 551 491 27 45'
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
        <span class="section-count-note">4 açık kanal</span>
      </div>
    </div>
  </section>

  <section class="dossiers-workspace contact-theme" aria-label="Doğrudan yurttaş iletişim kanalları">
    <div class="container" itemprop="mainEntity" itemscope itemtype="https://schema.org/Organization">
      <meta itemprop="name" content="${escapeHtml(orgName)}">
      <link itemprop="url" href="${escapeHtml(baseUrl + '/')}">
      <div itemprop="contactPoint" itemscope itemtype="https://schema.org/ContactPoint">
        <meta itemprop="contactType" content="Yurttaş İletişimi">
        <meta itemprop="availableLanguage" content="tr">
        <meta itemprop="telephone" content="${escapeHtml(phone.e164)}">
        <meta itemprop="email" content="${escapeHtml(emailAddr)}">
        <link itemprop="url" href="${escapeHtml(phone.whatsappHref)}">
        <link itemprop="url" href="${escapeHtml(phone.telegramHref)}">
        <link itemprop="url" href="${escapeHtml(phone.signalHref)}">
        <div class="microdata-meta">
          ${gen.buildPlaceMicrodata('areaServed', site)}
        </div>

        <div class="contact-address-block">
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
          </div>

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

  KS.generator.buildOverviewPage = buildOverviewPage;
  KS.generator.buildDossiersPage = buildDossiersPage;
  KS.generator.buildSingleDossierPage = buildSingleDossierPage;
  KS.generator.buildActivitiesPage = buildActivitiesPage;
  KS.generator.buildSingleActivityPage = buildSingleActivityPage;
  KS.generator.buildNewsPage = buildNewsPage;
  KS.generator.buildSingleNewsPage = buildSingleNewsPage;
  KS.generator.buildAboutPage = buildAboutPage;
  KS.generator.buildContactPage = buildContactPage;
});
