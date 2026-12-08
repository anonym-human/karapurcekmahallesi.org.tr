/**
 * @fileoverview Üretilen çok sayfalı statik sitenin kök dizinine eklenecek
 * geçerli XML protokolünde `sitemap.xml` ve `robots.txt` dosyalarını üretir.
 */
window.KarapurcekStudio.registerModule('generator/sitemap-builder', function (KS) {
  'use strict';

  /**
   * XML metin ve öznitelik değerlerindeki özel karakterleri kaçışlar.
   * @param {*} val - Kaçırılacak değer
   * @returns {string} XML açısından güvenli metin
   */
  function escapeXml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  /**
   * Üretilen tüm sayfaları içeren standart Sitemap 0.9 XML belgesi üretir.
   * @param {Array<{loc: string, lastmod: string, changefreq: string, priority: string}>} manifestPages - Sayfa manifest listesi
   * @returns {string} UTF-8 XML sitemap metni
   */
  function buildSitemapXml(manifestPages) {
    const items = Array.isArray(manifestPages) ? manifestPages : [];
    const urlBlocks = items.map(item => `  <url>
    <loc>${escapeXml(item.loc)}</loc>
    <lastmod>${escapeXml(item.lastmod)}</lastmod>
    <changefreq>${escapeXml(item.changefreq || 'weekly')}</changefreq>
    <priority>${escapeXml(item.priority || '0.8')}</priority>
  </url>`).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlBlocks}
</urlset>
`;
  }

  /**
   * Arama motoru tarayıcıları için `Allow: /` ve `Sitemap:` direktifli `robots.txt` üretir.
   * @param {string} baseUrl - Sonda eğik çizgi olmayan temel URL (`https://...`)
   * @returns {string} `robots.txt` içeriği
   */
  function buildRobotsTxt(baseUrl) {
    const cleanBase = String(baseUrl || 'https://karapurcekmahallesi.org.tr').replace(/\/+$/, '');
    return `User-agent: *\nAllow: /\n\nSitemap: ${cleanBase}/sitemap.xml\n`;
  }

  KS.generator.buildSitemapXml = buildSitemapXml;
  KS.generator.buildRobotsTxt = buildRobotsTxt;
});
