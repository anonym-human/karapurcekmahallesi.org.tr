/**
 * @fileoverview `karapurcekmahallesi.org.tr` kamusal dosya platformunun başlangıç
 * durum şemasını (`DEFAULT_STATE`), durum rozeti seçeneklerini, 4 zorunlu Karapürçek
 * dosyasını ve "Hakkında" ekosistem alt bloklarını tanımlar.
 */
window.KarapurcekStudio.registerModule('core/defaults', function (KS) {
  'use strict';

  const STATUS_TONE_OPTIONS = [
    { value: 'alert', label: 'Kritik / İptal (Kiremit Kırmızısı)' },
    { value: 'warning', label: 'Uyarı / Gecikme / Çağrı (Kehribar)' },
    { value: 'official', label: 'Resmî Veri / Kayıt (Mineral Yeşili)' },
    { value: 'active', label: 'Takipte / İlerleme (Orman Yeşili)' },
    { value: 'neutral', label: 'Arşiv / Bilgilendirme (Taş Grisi)' }
  ];

  /* [TESPİT EDİLEN SÜRÜM: V2.0.0] -> [DÜZELTİLEN SÜRÜM: V3.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Eski `civic-blue` ("Anayasal Lacivert") varsayılan paleti soğuk bürokratik-koyu lacivert tonu nedeniyle okuma ortamını ağırlaştırıyor ve tasarım dilini tekdüzeleştiriyordu.
   * (b) Uygulanan Çözüm: Sıcak açık-meydan / matbaa estetiğine sahip, WCAG AA/AAA doğrulamalı 3 özgün vurgu paleti (`agora-vermilion`, `aegean-teal`, `olive-charcoal`) tanımlandı; sürüm `V3.0.0` olarak güncellendi. */
  /* [TESPİT EDİLEN SÜRÜM: V3.0.0] -> [DÜZELTİLEN SÜRÜM: V3.1.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Site tasarım sisteminde ferah, güven veren özgürlük mavisi (`freedom-blue`) renk paleti varsayılan olarak entegre değildi.
   * (b) Uygulanan Çözüm: WCAG AA/AAA doğrulamalı `freedom-blue` ("Özgürlük Mavisi: Açık Gökyüzü & Mineral") seçeneği ilk ve varsayılan vurgu paleti olarak eklendi; mevcut 3 palet korundu. */
  const ACCENT_TONE_OPTIONS = [
    { value: 'freedom-blue', label: 'Özgürlük Mavisi: Açık Gökyüzü & Mineral' },
    { value: 'agora-vermilion', label: 'Açık Meydan: Kiremit & Mineral Yeşil' },
    { value: 'aegean-teal', label: 'Ege Arşivi: Deniz Yeşili & Kil' },
    { value: 'olive-charcoal', label: 'Zeytin Matbaası: Orman Mürekkebi & Aşı Boyası' }
  ];

  const ACTIVITY_STATUS_OPTIONS = [
    { value: 'Planlandı', label: 'Planlandı' },
    { value: 'Düzenli Çağrı', label: 'Düzenli Çağrı' },
    { value: 'Tamamlandı', label: 'Tamamlandı' },
    { value: 'Ertelendi', label: 'Ertelendi' }
  ];

  const ACTIVITY_TYPE_OPTIONS = [
    { value: 'petition', label: 'Ortak Dilekçe Başvurusu (Çoklu Hazır Dilekçe Alt Sayfalı)' },
    { value: 'bus-observations', label: 'Otobüs Saha Gözlemleri (CSV/TSV Arşivli)' },
    { value: 'standard', label: 'Standart Yerel Yurttaş Aktivitesi' }
  ];

  function createDefaultReadyPetitions() {
    return [
      {
        id: 'dilekce-1',
        slug: 'hazir-dilekce-1',
        badge: 'Dilekçe 1 · Acil Tarife',
        title: 'Sefer Sıklığı ve Ara Saat Düzenlemesi Talebi',
        summary: 'Yoğunluk yaşanan saat aralıkları ve hafta sonları için düzenli, öngörülebilir toplu taşıma sefer takvimi talep eden hazır dilekçe.',
        targetInstitution: 'EGO Genel Müdürlüğü / Başkent 153',
        draftTitle: 'Hazır Dilekçe 1 — Sefer Sıklığı ve Düzenli Takvim Talebi',
        draftBody: [
          'EGO GENEL MÜDÜRLÜĞÜNE / ANKARA BÜYÜKŞEHİR BELEDİYESİNE',
          '',
          'Tarih: [GG.AA.YYYY]',
          'Konu: Ankara İli, Altındağ İlçesi, Karapürçek Mahallesi Toplu Taşıma Sefer Sıklığının Artırılması ve Düzenli Takvim Talebi',
          '',
          'TÜİK 2025 verilerine göre 85.305 kişilik nüfusuyla Ankara’nın en kalabalık mahallesi konumundaki Altındağ ilçesi Karapürçek Mahallesi sakinlerinden biriyim.',
          '',
          'Mahallemizden raylı sistem istasyonlarına ve kent merkezine erişimde özellikle ara saatlerde ve hafta sonlarında yaşanan sefer boşlukları, günlük iş, okul ve sağlık yolculuklarını zorlaştırmaktadır.',
          '',
          '[OPSİYONEL KİŞİSEL DENEYİM: Bindiğiniz durak, saat aralığı ve yaşadığınız bekleme/doluluk deneyimini 1–2 cümleyle ekleyin.]',
          '',
          'Anayasa’nın 74. maddesi, 3071 sayılı Dilekçe Hakkının Kullanılmasına Dair Kanun ve 4982 sayılı Bilgi Edinme Hakkı Kanunu çerçevesinde; sefer aralıklarının mahalle nüfusuna uygun biçimde sıklaştırılmasını ve uygulama takviminin tarafıma yazılı veya elektronik ortamda bildirilmesini arz ve talep ederim.',
          '',
          'Ad Soyad: [Adınız Soyadınız]',
          'Adres: Karapürçek Mahallesi, [Sokak / Cadde / Kapı No], Altındağ / Ankara',
          'İletişim (Telefon / E-posta): [İletişim Bilginiz]'
        ].join('\n'),
        seoTitle: '',
        seoDescription: ''
      },
      {
        id: 'dilekce-2',
        slug: 'hazir-dilekce-2',
        badge: 'Dilekçe 2 · Kapsayıcı Güzergâh',
        title: 'Başlangıç Durağı ve Mahalle İçi Kapsama Düzenlemesi Talebi',
        summary: 'Hattın mahallenin tamamını kapsayacak hareket noktasından kalkması ve duraklarda koltuk erişiminin iyileştirilmesi için hazır dilekçe.',
        targetInstitution: 'EGO Genel Müdürlüğü / Başkent 153',
        draftTitle: 'Hazır Dilekçe 2 — Başlangıç Durağı ve Kapsayıcılık Talebi',
        draftBody: [
          'EGO GENEL MÜDÜRLÜĞÜNE / ANKARA BÜYÜKŞEHİR BELEDİYESİNE',
          '',
          'Tarih: [GG.AA.YYYY]',
          'Konu: Ankara İli, Altındağ İlçesi, Karapürçek Mahallesi Otobüs Hattı Başlangıç Durağı ve Mahalle İçi Kapsama Düzenlemesi Talebi',
          '',
          'Ankara Altındağ Karapürçek Mahallesi sakinlerinden biriyim. Mevcut kalkış noktasının mahallenin yalnızca sınırlı bir bölümünü kapsaması nedeniyle çok sayıda mahalle sakini en verimli ulaşım hattına erişmekte güçlük çekmektedir.',
          '',
          '[OPSİYONEL KİŞİSEL DENEYİM: Mahalle içindeki durağınızı ve mevcut kalkış noktası nedeniyle yaşadığınız erişim zorluğunu 1–2 cümleyle yazın.]',
          '',
          'Anayasa’nın 74. maddesi ve 3071 sayılı Kanun çerçevesinde; hattın mahalle genelini kapsayan ana hareket noktasından kalkış yapmasının değerlendirilmesini, araç kapasitesinin bu kapsama göre planlanmasını ve çalışma sonucunun tarafıma bildirilmesini arz ve talep ederim.',
          '',
          'Ad Soyad: [Adınız Soyadınız]',
          'Adres: Karapürçek Mahallesi, [Sokak / Cadde / Kapı No], Altındağ / Ankara',
          'İletişim (Telefon / E-posta): [İletişim Bilginiz]'
        ].join('\n'),
        seoTitle: '',
        seoDescription: ''
      },
      {
        id: 'dilekce-3',
        slug: 'hazir-dilekce-3',
        badge: 'Dilekçe 3 · Paralel Ring Hatları',
        title: 'Ana Caddelerden Raylı Sistemlere Yeni Besleyici Hat Talebi',
        summary: 'Mahallenin farklı akslarından raylı sistem istasyonlarına hızlı ve konforlu erişim sağlayacak paralel besleyici ring hatları için hazır dilekçe.',
        targetInstitution: 'EGO Genel Müdürlüğü / CİMER / Başkent 153',
        draftTitle: 'Hazır Dilekçe 3 — Paralel Besleyici Ring Hatları İhdası Talebi',
        draftBody: [
          'EGO GENEL MÜDÜRLÜĞÜNE / ANKARA BÜYÜKŞEHİR BELEDİYESİNE',
          '',
          'Tarih: [GG.AA.YYYY]',
          'Konu: Karapürçek Mahallesi Ana Caddelerinden Raylı Sistem İstasyonlarına Yeni Besleyici Ring Hatları Açılması Talebi',
          '',
          '85.305 nüfuslu Karapürçek Mahallesi’nin ulaşım yükünün yalnızca uzun ve dolambaçlı karayolu hatlarıyla taşınması ciddi zaman kaybına ve aşırı doluluğa yol açmaktadır. Mahallenin ana akslarından mevcut raylı ulaşım istasyonlarına doğrudan bağlanan paralel ring hatlarına ihtiyaç bulunmaktadır.',
          '',
          '[OPSİYONEL KİŞİSEL DENEYİM: Yaşadığınız cadde/sokak ile raylı sisteme ulaşmak için harcadığınız günlük süreyi kısaca ekleyin.]',
          '',
          '3071 sayılı Dilekçe Hakkının Kullanılmasına Dair Kanun ve 4982 sayılı Bilgi Edinme Hakkı Kanunu kapsamında; mahallenin ana caddelerini kapsayan yeni besleyici ring hatlarının planlanmasını ve teknik değerlendirme sonucunun tarafıma iletilmesini arz ve talep ederim.',
          '',
          'Ad Soyad: [Adınız Soyadınız]',
          'Adres: Karapürçek Mahallesi, [Sokak / Cadde / Kapı No], Altındağ / Ankara',
          'İletişim (Telefon / E-posta): [İletişim Bilginiz]'
        ].join('\n'),
        seoTitle: '',
        seoDescription: ''
      },
      {
        id: 'dilekce-4',
        slug: 'hazir-dilekce-4',
        badge: 'Dilekçe 4 · En Yakın Raylı Erişim',
        title: 'En Yakın Raylı Sistem İstasyonuna Doğrudan Ring Hattı Talebi',
        summary: 'Kent merkezinin trafik yüküne girmeden en yakın tren istasyonuna ve kamu hizmet noktalarına doğrudan erişim sağlayacak ring hattı için hazır dilekçe.',
        targetInstitution: 'EGO Genel Müdürlüğü / CİMER / Başkent 153',
        draftTitle: 'Hazır Dilekçe 4 — En Yakın Raylı Sisteme Doğrudan Ring Hattı Talebi',
        draftBody: [
          'EGO GENEL MÜDÜRLÜĞÜNE / ANKARA BÜYÜKŞEHİR BELEDİYESİNE',
          '',
          'Tarih: [GG.AA.YYYY]',
          'Konu: Karapürçek Mahallesi’nden En Yakın Raylı Ulaşım İstasyonuna Doğrudan Ring Otobüs Hattı Açılması Talebi',
          '',
          'Ankara Altındağ Karapürçek Mahallesi’nden kent içi raylı ulaşım ağına en kısa mesafeden ve şehir merkezi trafiğine girmeden erişim sağlanması, 85.305 mahalle sakininin günlük ulaşım refahını doğrudan yükseltecektir.',
          '',
          '[OPSİYONEL KİŞİSEL DENEYİM: Günlük yolculuk güzergâhınızı ve en yakın raylı istasyona doğrudan erişimin size sağlayacağı kolaylığı 1–2 cümleyle ekleyin.]',
          '',
          'Anayasa’nın 74. maddesi ve 3071 sayılı Kanun çerçevesinde; Karapürçek Mahallesi’nden en yakın raylı sistem istasyonuna düzenli seferli yeni bir ring hattının ihdas edilmesini ve planlama takviminin tarafıma bildirilmesini arz ve talep ederim.',
          '',
          'Ad Soyad: [Adınız Soyadınız]',
          'Adres: Karapürçek Mahallesi, [Sokak / Cadde / Kapı No], Altındağ / Ankara',
          'İletişim (Telefon / E-posta): [İletişim Bilginiz]'
        ].join('\n'),
        seoTitle: '',
        seoDescription: ''
      }
    ];
  }

  const DOSSIER_CATEGORY_OPTIONS = [
    'Ulaşım',
    'Demografi',
    'Sağlık',
    'Altyapı',
    'Çevre',
    'İmar',
    'Eğitim',
    'Güvenlik',
    'Sosyal',
    'Genel'
  ];

  const PDF_DOC_TYPE_OPTIONS = [
    { value: 'dilekce', label: 'Verilen Dilekçe' },
    { value: 'cevap', label: 'Resmî Kurum Cevabı' },
    { value: 'tutanak', label: 'Tutanak / Başvuru Kaydı' },
    { value: 'rapor', label: 'Teknik Rapor / Resmî Belge' },
    { value: 'ek', label: 'Ek Kaynakça Belgesi' }
  ];

  /* [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: Sürüm yükseltme sonrası yeni varsayılan durumların eski sürüm etiketiyle etiketlenmesi kayıt geçmişinde sürüm karmaşasına yol açar.
   * (b) Uygulanan Çözüm: Varsayılan durum meta sürümü aktif V1.0.3 sürümüyle eşitlendi. */
  /* [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: Güvenlik düzeltme sürümü sonrasında varsayılan meta sürüm etiketi eski kalırsa yeni kayıtlarla sürüm uyumsuzluğu doğar.
   * (b) Uygulanan Çözüm: `DEFAULT_STATE.__editorMeta.version` `V1.0.4` olarak güncellendi. */
  /* [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Varsayılan `__editorMeta` nesnesinde bağımsız sayfa alanı (`currentPreviewPage`) bulunmaması ve `currentPreviewAnchor: 'ana-sayfa'` tek-sayfa kalıntısı çoklu sayfa açılış durumunu bozuyordu.
   * (b) Uygulanan Çözüm: `version: 'V2.0.0'`, `currentPreviewPage: 'dosya-masasi'` ve `currentPreviewAnchor: ''` alanları tanımlandı; vurgu paleti etiketleri yeni seküler demokratik sivil-editoryal sistemle eşitlendi. */
  /* [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Çok sayfalı HTML5 ve yerel SEO mimarisinde platform, arşiv, hakkımda ve her dosya kaydı için isteğe bağlı özelleştirilebilir SEO başlık/açıklama alanları şemada tanımlı değildi.
   * (b) Uygulanan Çözüm: `site`, `about` ve `dossiers[]` içine isteğe bağlı SEO meta alanları (`seoTitle`, `seoDescription`, `dossiersSeoTitle`, `dossiersSeoDescription`) eklendi ve sürüm `V4.0.0` olarak güncellendi. */
  /* [TESPİT EDİLEN SÜRÜM: V4.0.0] -> [DÜZELTİLEN SÜRÜM: V5.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Statik site Zero-JS (HTML5+CSS3) mimarisine geçirilirken varsayılan editör meta verisindeki sürüm etiketi önceki mimaride kalıyordu.
   * (b) Uygulanan Çözüm: `DEFAULT_STATE.__editorMeta.version` sabiti `V5.0.0` olarak güncellendi. */
  /* [TESPİT EDİLEN SÜRÜM: V5.0.0] -> [DÜZELTİLEN SÜRÜM: V6.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Ana sayfa `<title>` değeri uzun ek içeriyor; dosyalar kurum sorumluluğu, kanıt bağlantısı, çözüm önerisi ve ilerleme alanlarını ayrık tutmuyor ve yerel yurttaş aktiviteleri şemada yer almıyordu.
   * (b) Uygulanan Çözüm: `site.title` kesin olarak `Karapürçek Mahallesi` yapıldı, Ankara/Altındağ/Karapürçek misyonu ve 6 değer çerçevesi metinlere işlendi, dosyalara kalıcı takip alanları eklendi ve `activities[]` şeması kuruldu (`V6.0.0`). */
  const DEFAULT_STATE = {
    __editorMeta: {
      version: 'V9.35.0',
      savedAt: 0,
      revision: 0,
      activeTab: 'tab-dossiers',
      currentPreviewPage: 'dosya-masasi',
      currentPreviewAnchor: '',
      viewport: 'desktop'
    },
    site: {
      domain: 'karapurcekmahallesi.org.tr',
      title: 'Karapürçek Mahallesi',
      geoPlaceName: 'Karapürçek Mahallesi',
      geoDistrict: 'Altındağ',
      geoCity: 'Ankara',
      geoCountry: 'Türkiye',
      geoCountryCode: 'TR',
      seoDescription: 'Ankara Altındağ Karapürçek Mahallesi kent sorunlarını doğrulanabilir veriler, çözüm önerileri ve yerel yurttaş etkinlikleriyle izleyen kalıcı takip arşivi.',
      dossiersSeoTitle: '',
      dossiersSeoDescription: 'Ankara Altındağ Karapürçek Mahallesi kalıcı kent dosyaları arşivi: metro, devlet hastanesi, TÜİK 2025 demografi ve toplu taşıma sorunları için çözüm takibi.',
      activitiesSeoTitle: '',
      activitiesSeoDescription: 'Ankara Altındağ Karapürçek Mahallesi açık katılımlı yerel yurttaş aktiviteleri, otobüs saha gözlemleri ve ortak dilekçe başvuru rehberi.',
      newsSeoTitle: '',
      newsSeoDescription: 'Ankara Altındağ Karapürçek Mahallesi haberleri: güncel mahalle gelişmeleri, duyurular, saha gözlemleri, yurttaş etkinlikleri ve iyileştirme adımları.',
      brandName: 'karapurcekmahallesi.org.tr',
      brandTagline: 'Ankara, Altındağ • Kalıcı Kent Dosyaları ve Yurttaş Aktivitesi',
      heroEyebrow: 'Ankara • Altındağ • Karapürçek Mahallesi',
      heroTitle: 'Karapürçek Mahallesi Kalıcı Kent Dosyaları ve Yurttaş Takibi',
      heroLead: 'Seküler ve Demokratik Sosyal Liberal değerler çerçevesinde; Ankara Altındağ’a bağlı Karapürçek Mahallesi’nin ulaşım, sağlık, altyapı ve kent yaşamı sorunlarını doğrulanabilir veriler, açık kaynaklar, çözüm önerileri ve yerel yurttaş etkinlikleriyle kalıcı dosyalar halinde izleyen bağımsız, açık kaynaklı yerel platform.',
      manifesto: 'Bu arşiv günlük polemik üretmez; her kent sorununu ilgili kamu kurumu, tarihli süreç kronolojisi, doğrulanabilir kaynaklar ve somut çözüm hedefleriyle birlikte izleyerek daha iyisinin yapılmasına zemin hazırlar.',
      navOverviewLabel: 'Dosya Masası',
      navDossiersLabel: 'Kamusal Dosyalar',
      navActivitiesLabel: 'Etkinlikler',
      navNewsLabel: 'Haberler',
      navAboutLabel: 'Hakkında',
      navContactLabel: 'İletişim',
      footerNote: 'karapurcekmahallesi.org.tr — Ankara, Altındağ, Karapürçek Mahallesi kalıcı kent dosyaları ve yerel yurttaş aktivitesi arşivi.',
      licenseNote: 'GNU GPL v3.0 açık kaynak lisansıyla, izleyicisiz (tracker-free) ve JavaScript’siz statik web standardıyla üretilir; herkesçe özgürce incelenebilir, kopyalanabilir ve başka mahallelerce uyarlanabilir.'
    },
    dossiers: [
      {
        id: 'dosya-metro',
        recordCode: 'KPM-01',
        slug: 'karapurcek-metro-projesi',
        suspended: false,
        title: 'Karapürçek Metro Projesi Dosyası',
        seoTitle: '',
        seoDescription: 'Ankara Altındağ Karapürçek Mahallesi metro planlamasının iptal sürecini, gerekçe beklentisini ve 85.305 kişinin raylı sistem talebini izleyen kalıcı dosya.',
        category: 'Ulaşım',
        statusBadge: 'Proje İptal Edildi — Talep Sürüyor',
        statusTone: 'alert',
        responsibleInstitution: 'Ulaştırma ve Altyapı Bakanlığı / Ankara Büyükşehir Belediyesi',
        evidenceLabel: 'Ulaştırma ve Altyapı Bakanlığı Resmî Portalı',
        evidenceUrl: 'https://www.uab.gov.tr',
        solutionSectionEnabled: true,
        progressStatus: 'İptal kararının gerekçelerinin açıklanması ve hattın yeni yatırım programına alınması bekleniyor.',
        solutionProposal: [
          '- İptal kararına dayanak oluşturan teknik ve mali etüt raporlarının kamuoyuyla paylaşılması.',
          '- 85.305 nüfuslu Karapürçek Mahallesi aksının yeni raylı sistem yatırım planına alınması ve uygulama takviminin ilanı.',
          '- Raylı hat inşa edilene kadar yüksek kapasiteli aktarmasız toplu taşıma bağlantılarının devreye alınması.'
        ].join('\n'),
        publishedAt: '2026-10-15',
        updatedAt: '2026-11-26',
        summary: 'Ulaştırma ve Altyapı Bakanı Abdulkadir Uraloğlu’nun bölgeye yönelik metro planlaması yapıldığını açıklamasının ardından projenin iptal edilme sürecini, kararın doğurduğu ulaşım yükünü ve Ankara Altındağ Karapürçek Mahallesi halkının raylı sistem talebini kalıcı olarak takip eden dosyadır.',
        keyMetrics: [
          {
            id: 'm-metro-1',
            label: 'Bakanlık Açıklaması',
            value: 'Abdulkadir Uraloğlu',
            note: 'Bölgeye metro planlaması kamuoyuna duyurulmuştu'
          },
          {
            id: 'm-metro-2',
            label: 'Mevcut Statü',
            value: 'Proje İptal Edildi',
            note: 'Açıklanan raylı sistem planlaması uygulamaya alınmadı'
          },
          {
            id: 'm-metro-3',
            label: 'Yerleşim Ölçeği',
            value: '85.305 Kişi',
            note: 'TÜİK 2025 verisiyle raylı sistem gerektiren nüfus'
          },
          {
            id: 'm-metro-4',
            label: 'Mahalle Talebi',
            value: 'Kesintisiz Metro',
            note: 'İptal gerekçelerinin açıklanması ve yatırım programına alınma'
          }
        ],
        body: [
          '## Bakanlık Açıklaması ve İptal Süreci',
          'Ulaştırma ve Altyapı Bakanı Abdulkadir Uraloğlu tarafından bölgeye yönelik metro planlaması yapıldığının duyurulması, Ankara Altındağ’a bağlı Karapürçek Mahallesi ve çevresindeki yoğun nüfuslu yerleşimler açısından uzun süredir beklenen yapısal bir ulaşım çözümü beklentisi doğurmuştu. Ancak açıklanan planlamanın ardından projenin iptal edilmesi, bölgedeki günlük ulaşım darboğazını çözümsüz bırakmıştır.',
          '',
          '## 85.305 Kişilik Mahallenin Raylı Sistem İhtiyacı',
          'Ankara’nın en kalabalık mahallesi konumundaki Karapürçek, yalnızca karayolu ve aktarmalı otobüs hatlarıyla taşınamayacak düzeyde günlük hareketliliğe sahiptir. Raylı sistem bağlantısının yokluğu; çalışma saatlerinde zaman kaybını, trafik yoğunluğunu ve kentsel merkeze erişim eşitsizliğini büyütmektedir.',
          '',
          '## Kamusal Takip ve Şeffaflık Beklentisi',
          '- İptal kararına dayanak oluşturan teknik ve mali gerekçelerin kamuoyuna açık biçimde paylaşılması.',
          '- Karapürçek aksının yeniden yüksek kapasiteli raylı sistem yatırım planlamasına dahil edilmesi.',
          '- Proje sürecine ilişkin yeni açıklama veya resmî adım atıldığında bu dosya altında tarihli olarak kayıt altına alınması.'
        ].join('\n'),
        scopeImages: [],
        timeline: [
          {
            id: 'tl-metro-3',
            date: '2026-11-26',
            heading: 'Mahallenin Metro Talebi Güncel Dosya Gündeminde Tutuluyor',
            detail: 'Yüksek nüfus yoğunluğu ve otobüs hatlarındaki aktarma yükü dikkate alınarak, bölge için raylı sistem projesinin yeniden programlanması talebi yaşayan dosya kapsamında kayda geçirildi.',
            source: 'Mahalle Yurttaş Takibi',
            sourceUrl: ''
          },
          {
            id: 'tl-metro-2',
            date: '2026-11-02',
            heading: 'Planlanan Metro Projesinin İptal Edilmesinin Kayda Geçirilmesi',
            detail: 'Daha önce planlandığı açıklanan metro hattının iptal edilmesi üzerine mahalle sakinlerinin ulaşım hakkı açısından doğan boşluk ve şeffaf gerekçe beklentisi dosyaya işlendi.',
            source: 'Kamusal Süreç İzleme',
            sourceUrl: ''
          },
          {
            id: 'tl-metro-1',
            date: '2026-10-15',
            heading: 'Bakan Abdulkadir Uraloğlu Tarafından Metro Planlamasının Duyurulması',
            detail: 'Ulaştırma ve Altyapı Bakanı Abdulkadir Uraloğlu’nun bölgeye yönelik metro planlaması yapıldığını açıklayan kamuoyu beyanı, dosyanın başlangıç referansı olarak arşivlendi.',
            source: 'Ulaştırma ve Altyapı Bakanlığı Duyuruları',
            sourceUrl: 'https://www.uab.gov.tr'
          }
        ]
      },
      {
        id: 'dosya-demografi',
        recordCode: 'KPM-02',
        slug: 'demografi-ve-temsil-gercegi-tuik-2025',
        suspended: false,
        title: 'Demografi ve Temsil Gerçeği (TÜİK 2025)',
        seoTitle: '',
        seoDescription: 'Altındağ Karapürçek Mahallesi’nin TÜİK 2025 verisine göre 85.305 nüfusla Ankara’nın en kalabalık mahallesi olduğunu ve yatırım açığını belgeleyen dosya.',
        category: 'Demografi',
        statusBadge: 'Resmî Veri',
        statusTone: 'official',
        responsibleInstitution: 'Altındağ Belediyesi / Ankara Büyükşehir Belediyesi / Merkezi İdare',
        evidenceLabel: 'TÜİK Veri Portalı (ADNKS 2025)',
        evidenceUrl: 'https://data.tuik.gov.tr',
        solutionSectionEnabled: true,
        progressStatus: '2025 nüfus verisi sabit referans olarak doğrulandı; yatırım ve bütçe açığı takibi sürüyor.',
        solutionProposal: [
          '- Altındağ ve Ankara ölçeğindeki belediye ile bakanlık bütçelerinde nüfus oranlı kamu yatırımı ölçütünün uygulanması.',
          '- Yıllık mahalle donatı envanterinin (sağlık, okul, yeşil alan, ulaşım kapasitesi) açık veri olarak yayımlanması.',
          '- Mahalle ölçeğinde düzenli yurttaş bilgilendirme ve katılımcı bütçe toplantılarının yapılması.'
        ].join('\n'),
        publishedAt: '2026-10-18',
        updatedAt: '2026-11-24',
        summary: 'Ankara Altındağ Karapürçek Mahallesi’nin 2025 TÜİK verilerine göre 85.305 kişilik nüfusuyla Ankara’nın en kalabalık mahallesi olduğu gerçeğini ve bu büyük demografik ölçeğe karşılık kamusal yatırım, altyapı ve sosyal donatı eksikliğini kent hakkı temelinde belgeleyen dosyadır.',
        keyMetrics: [
          {
            id: 'm-dem-1',
            label: '2025 Resmî Nüfusu',
            value: '85.305',
            note: 'Adrese Dayalı Nüfus Kayıt Sistemi toplamı'
          },
          {
            id: 'm-dem-2',
            label: 'Ankara Sıralaması',
            value: 'Ankara’nın En Kalabalık Mahallesi',
            note: 'Başkentin en yüksek nüfuslu mahalle yerleşimi'
          },
          {
            id: 'm-dem-3',
            label: 'Veri Kaynağı',
            value: 'TÜİK 2025',
            note: 'Resmî istatistik kurumu yıllık mahalle verisi'
          },
          {
            id: 'm-dem-4',
            label: 'Temel Kent Hakkı Talebi',
            value: 'Orantılı Kamu Yatırımı',
            note: 'Nüfus payıyla uyumlu altyapı, sağlık ve ulaşım bütçesi'
          }
        ],
        body: [
          '## 85.305 Kişilik Ölçek Ne İfade Ediyor?',
          '2025 yılı TÜİK verilerine göre Ankara ili Altındağ ilçesine bağlı Karapürçek Mahallesi’nin nüfusu 85.305 kişiye ulaşmıştır. Bu rakam, Karapürçek’i Ankara’nın en kalabalık mahallesi konumuna yerleştirmekte ve Türkiye’deki pek çok ilçe merkezinin toplam nüfusunu aşan bir kentsel yerleşim büyüklüğüne işaret etmektedir.',
          '',
          '## Demografik Ağırlık ile Kamusal Yatırım Arasındaki Uçurum',
          'Bir yerleşimin nüfusu arttıkça ulaşım kapasitesi, birinci basamak ve hastane ölçeğinde sağlık hizmetleri, eğitim alanları, yeşil alanlar ve sosyal donatıların da aynı oranda büyümesi gerekir. Karapürçek örneğinde ise metro planlamasının iptal edilmesi ve devlet hastanesinin hâlen açılamamış olması, demografik büyüklük ile kamusal kaynak dağıtımı arasındaki yapısal dengesizliği açıkça göstermektedir.',
          '',
          '## Demokratik Temsil ve Eşit Yurttaşlık Perspektifi',
          '- Kamu yatırımlarının mahalle ölçeğindeki gerçek nüfus verisi (85.305) esas alınarak planlanması.',
          '- Yerel yönetim ve merkezi idare bütçe tahsislerinde şeffaf performans ve donatı ölçütlerinin yayımlanması.',
          '- Karapürçek sakinlerinin eşit kent hakkı talebinin polemikten uzak, ölçülebilir verilerle savunulması.'
        ].join('\n'),
        scopeImages: [],
        timeline: [
          {
            id: 'tl-dem-2',
            date: '2026-11-24',
            heading: 'Kamusal Yatırım Açığı Başlıkları Güncellendi',
            detail: '85.305 kişilik nüfus ölçeğinin raylı ulaşım, hastane hizmeti ve sosyal donatı ihtiyacıyla ilişkisi diğer takip dosyalarıyla çapraz referanslanarak güncellendi.',
            source: 'Yerel Kent Hakkı İzlemesi',
            sourceUrl: ''
          },
          {
            id: 'tl-dem-1',
            date: '2026-10-18',
            heading: 'TÜİK 2025 Verisiyle Ankara’nın En Kalabalık Mahallesi Kaydı Açıldı',
            detail: 'TÜİK 2025 nüfus istatistiklerinde Karapürçek Mahallesi’nin 85.305 kişiyle Ankara’nın en kalabalık mahallesi olduğu temel olgu olarak dosyalandı.',
            source: 'TÜİK 2025 ADNKS',
            sourceUrl: 'https://data.tuik.gov.tr'
          }
        ]
      },
      {
        id: 'dosya-hastane',
        recordCode: 'KPM-03',
        slug: 'karapurcek-devlet-hastanesi-takip-dosyasi',
        suspended: false,
        title: 'Karapürçek Devlet Hastanesi Takip Dosyası',
        seoTitle: '',
        seoDescription: 'Ankara Altındağ Karapürçek Devlet Hastanesi için verilen açılış sözünün aşılmasını, gecikme nedenlerini ve net açılış takvimi talebini izleyen dosya.',
        category: 'Sağlık',
        statusBadge: 'Söz Verilen Tarih Aşıldı',
        statusTone: 'warning',
        responsibleInstitution: 'T.C. Sağlık Bakanlığı / Ankara İl Sağlık Müdürlüğü',
        evidenceLabel: 'T.C. Sağlık Bakanlığı Resmî Portalı',
        evidenceUrl: 'https://www.saglik.gov.tr',
        solutionSectionEnabled: true,
        progressStatus: 'Tesis hâlen hasta kabulüne başlamadı; bağlayıcı açılış takvimi ve gecikme gerekçesi bekleniyor.',
        solutionProposal: [
          '- Tesisin hizmete açılmasını geciktiren fiziki donanım, teknik kabul veya personel eksikliklerinin kalem kalem açıklanması.',
          '- Poliklinik ve acil servislerin kademeli de olsa en erken hangi tarihte açılacağının yazılı olarak ilanı.',
          '- Tam açılış gerçekleşene kadar mahalledeki birinci basamak sağlık ve aile sağlığı merkezi kapasitesinin geçici olarak desteklenmesi.'
        ].join('\n'),
        publishedAt: '2026-10-20',
        updatedAt: '2026-11-25',
        summary: 'Eski Sağlık Bakanı Fahrettin Koca tarafından kamuoyuna duyurulan açılış tarihi sözünün üzerinden uzun süre geçmesine rağmen Karapürçek Devlet Hastanesi’nin hâlâ hizmete açılmamış olmasını şeffaflık ve kamu sağlığına erişim hakkı çerçevesinde izleyen kalıcı dosyadır.',
        keyMetrics: [
          {
            id: 'm-has-1',
            label: 'Sözü Veren Yetkili',
            value: 'Fahrettin Koca',
            note: 'Eski Sağlık Bakanı döneminde açılış takvimi açıklanmıştı'
          },
          {
            id: 'm-has-2',
            label: 'Güncel Durum',
            value: 'Hizmete Açılmadı',
            note: 'Verilen açılış tarihi geçmesine rağmen tesis kapalı'
          },
          {
            id: 'm-has-3',
            label: 'Hizmet Bekleyen Nüfus',
            value: '85.305+ Mahalle Sakini',
            note: 'Yerinde yataklı ve poliklinik sağlık hizmeti ihtiyacı'
          },
          {
            id: 'm-has-4',
            label: 'Hesap Verebilirlik Talebi',
            value: 'Net Açılış Takvimi',
            note: 'Gecikme nedenleri ve kesin faaliyete geçiş tarihinin ilanı'
          }
        ],
        body: [
          '## Verilen Açılış Takvimi ve Yaşanan Gecikme',
          'Eski Sağlık Bakanı Fahrettin Koca tarafından kamuoyuyla paylaşılan açılış tarihi sözünün üzerinden uzun bir zaman geçmiş olmasına karşın Karapürçek Devlet Hastanesi hâlen hizmete açılmamıştır. Verilen kamusal takvimin gerçekleşmemesi, sağlık yatırımının ne zaman ve hangi aşamaların tamamlanmasıyla hizmete gireceğine dair belirsizliği büyütmektedir.',
          '',
          '## Kamu Sağlığına Yerinde Erişim Hakkı',
          '85.305 nüfuslu bir mahallede tam kapasiteli bir devlet hastanesinin faaliyete geçememesi, acil durumlar ile düzenli poliklinik başvurularında yurttaşların başka ilçe ve merkezlere gitmek zorunda kalmasına yol açmaktadır. Bu durum özellikle yaşlılar, kronik hastalar, çocuklar ve ulaşım imkânı kısıtlı haneler için ciddi bir erişim yükü oluşturmaktadır.',
          '',
          '## Şeffaflık ve Takip Talepleri',
          '- Hastanenin açılışını geciktiren idari, teknik, donanım veya personel eksikliklerinin kamuoyuna açıklanması.',
          '- Sağlık Bakanlığı tarafından bağlayıcı ve denetlenebilir yeni bir hizmete alma takviminin paylaşılması.',
          '- Poliklinik, acil servis ve yataklı servislerin fiilen açıldığı güne kadar bu dosyanın düzenli güncellenmesi.'
        ].join('\n'),
        scopeImages: [],
        timeline: [
          {
            id: 'tl-has-2',
            date: '2026-11-25',
            heading: 'Tesisin Hâlen Hizmete Açılmadığı Teyit Edildi',
            detail: 'Mahalle ölçeğindeki güncel gözlemlerde Karapürçek Devlet Hastanesi’nin aktif sağlık hizmeti vermeye başlamadığı doğrulanarak şeffaf açılış takvimi talebi yinelendi.',
            source: 'Saha Gözlemi ve Yurttaş Takibi',
            sourceUrl: ''
          },
          {
            id: 'tl-has-1',
            date: '2026-10-20',
            heading: 'Eski Sağlık Bakanı Fahrettin Koca’nın Açılış Sözünün Dosyalanması',
            detail: 'Eski Sağlık Bakanı Fahrettin Koca tarafından verilen açılış tarihi sözünün üzerinden uzun süre geçmesine rağmen hastanenin açılmamış olması temel takip konusu olarak kaydedildi.',
            source: 'T.C. Sağlık Bakanlığı Beyan Arşivi',
            sourceUrl: 'https://www.saglik.gov.tr'
          }
        ]
      },
      {
        id: 'dosya-otobus',
        recordCode: 'KPM-04',
        slug: 'rayli-sistemlere-otobus-erisimi-ve-eylem-cagrisi',
        suspended: false,
        title: 'Raylı Sistemlere Otobüs Erişimi ve Eylem Çağrısı',
        seoTitle: '',
        seoDescription: 'Altındağ Karapürçek Mahallesi’nden raylı sistem istasyonlarına otobüs erişim sorunlarını ve besleyici hat entegrasyonu çağrısını izleyen kalıcı dosya.',
        category: 'Ulaşım',
        statusBadge: 'Acil Ulaşım Çağrısı',
        statusTone: 'warning',
        responsibleInstitution: 'EGO Genel Müdürlüğü (Ankara Büyükşehir Belediyesi)',
        evidenceLabel: 'EGO Genel Müdürlüğü Hat ve Sefer Bilgileri',
        evidenceUrl: 'https://www.ego.gov.tr',
        solutionSectionEnabled: true,
        progressStatus: 'Sabah-akşam pik saat saha gözlemleri ve raylı istasyon bağlantı başvuruları sürdürülüyor.',
        solutionProposal: [
          '- Sabah 06:30–09:00 ve akşam 17:00–20:00 saatlerinde en yakın metro istasyonlarına yüksek frekanslı ring/besleyici otobüs hatlarının düzenlenmesi.',
          '- Hat doluluk oranları, iptal edilen seferler ve ortalama aktarma sürelerinin EGO tarafından açık veri olarak yayımlanması.',
          '- Durak bekleme alanlarının aydınlatma, yağmur koruması ve erişilebilirlik koşullarının iyileştirilmesi.'
        ].join('\n'),
        publishedAt: '2026-10-25',
        updatedAt: '2026-11-26',
        summary: 'Ankara Altındağ Karapürçek Mahallesi’nden mevcut raylı ulaşım istasyonlarına otobüslerle erişimde yaşanan ciddi zorlukları, aktarma ve sefer sıklığı darboğazlarını belgeleyen; toplu taşıma entegrasyonunun geliştirilmesi için harekete geçilmesine yönelik kalıcı kamuoyu çağrısını içeren dosyadır.',
        keyMetrics: [
          {
            id: 'm-oto-1',
            label: 'Ana Ulaşım Engeli',
            value: 'Zorlu Otobüs Erişimi',
            note: 'Raylı sistem istasyonlarına bağlantıda yoğunluk ve uzun aktarma'
          },
          {
            id: 'm-oto-2',
            label: 'Çözüm Talebi',
            value: 'Besleyici Hat Entegrasyonu',
            note: 'Sık seferli, düzenli ve aktarma uyumlu otobüs planlaması'
          },
          {
            id: 'm-oto-3',
            label: 'Günlük Yolcu Havzası',
            value: '85.305 Nüfuslu Mahalle',
            note: 'İş ve okul saatlerinde yüksek toplu taşıma talebi'
          },
          {
            id: 'm-oto-4',
            label: 'Dosya Statüsü',
            value: 'Kalıcı Eylem Çağrısı',
            note: 'Yetkili kurumlarla sürekli çözüm ve iyileştirme gündemi'
          }
        ],
        body: [
          '## Raylı Sistem İstasyonlarına Erişimde Yaşanan Zorluklar',
          'Doğrudan metro bağlantısı bulunmayan Karapürçek Mahallesi sakinleri, kentin ana raylı ulaşım ağına ulaşabilmek için otobüs hatlarına bağımlıdır. Ancak otobüslerin raylı sistem istasyonlarına erişimindeki sefer sıklığı yetersizliği, pik saatlerdeki aşırı doluluk ve güzergâh-aktarma uyumsuzluğu günlük yolculuğu ciddi bir soruna dönüştürmektedir.',
          '',
          '## Toplu Taşıma Entegrasyonu Neden Önceliklidir?',
          'Metro projesi uzun vadeli bir altyapı yatırımı olsa da mevcut otobüs ağının raylı sistem istasyonlarıyla verimli biçimde bütünleştirilmesi kısa ve orta vadede hemen uygulanabilir bir kamusal çözümdür. Hareket saatlerinin senkronize edilmesi, ek besleyici seferlerin konması ve durak-aktarma noktalarının iyileştirilmesi doğrudan yaşam kalitesini yükseltecektir.',
          '',
          '## Kalıcı Kamusal Eylem Çağrısı',
          '- Pik saatlerde raylı sistem istasyonlarına kesintisiz ve sık aralıklarla işleyen besleyici otobüs seferlerinin planlanması.',
          '- Hat doluluk verilerinin ve sefer gerçekleşme oranlarının şeffaf biçimde yayımlanması.',
          '- Mahalle sakinlerinin resmî başvuru ve ulaşım koordinasyon taleplerini [Ortak Dilekçe Başvurusu](ortak-dilekce-basvurusu.html) ve [Otobüs Saha Gözlemleri](otobus-saha-gozlemleri.html) üzerinden ortak bir veri zeminiyle sürdürmesi.'
        ].join('\n'),
        relatedLinks: [
          {
            id: 'ref-oto-dilekce',
            label: 'Ortak Dilekçe Başvurusu — Hazır Taslak ve Kurum Kanalları',
            target: 'ortak-dilekce-basvurusu.html',
            note: 'EGO ve Ankara Büyükşehir Belediyesi’ne bireysel dilekçe göndermek için hazır taslak ve başvuru kanalları.'
          },
          {
            id: 'ref-oto-gozlem',
            label: 'Otobüs Saha Gözlemleri Arşivi',
            target: 'otobus-saha-gozlemleri.html',
            note: 'Durak bekleme süreleri ve hat yoğunluğuna ilişkin yurttaş gözlemleri.'
          }
        ],
        scopeImages: [],
        pdfDocuments: [],
        timeline: [
          {
            id: 'tl-oto-2',
            date: '2026-11-26',
            heading: 'Toplu Taşıma Entegrasyonu İçin Kalıcı Eylem Çağrısı Yinelendi',
            detail: 'Karapürçek’ten raylı sistem istasyonlarına otobüslerle erişimde yaşanan darboğazların giderilmesi için sefer sıklığı ve aktarma entegrasyonu çağrısı güncellendi.',
            source: 'Mahalle Ulaşım Takibi',
            sourceUrl: ''
          },
          {
            id: 'tl-oto-1',
            date: '2026-10-25',
            heading: 'Raylı Sistemlere Otobüs Erişimi Dosyasının Açılması',
            detail: 'Aktarma süreleri, sabah-akşam yoğunluğu ve raylı ağa erişim zorluklarını kalıcı bir kamusal gündem maddesi olarak takip etmek üzere ilk dosya kaydı oluşturuldu.',
            source: 'EGO Hat Bilgileri & Dosya Masası',
            sourceUrl: 'https://www.ego.gov.tr'
          }
        ]
      }
    ],
    activities: [
      {
        id: 'etkinlik-ulasim-gozlem',
        slug: 'otobus-saha-gozlemleri',
        suspended: false,
        title: 'Otobüs Saha Gözlemleri',
        activityType: 'bus-observations',
        category: 'Ulaşım',
        date: '2026-12-13',
        time: '',
        updatedAt: '2026-11-26',
        location: 'Karapürçek Mahallesi, Altındağ / Ankara — Otobüs Durakları ve Aktarma Hatları',
        status: 'Düzenli Çağrı',
        summary: 'Raylı sistem istasyonlarına giden otobüs hatlarında bekleme süresi, araç sıklığı ve durak yoğunluğunu yurttaş gözlemleriyle belgeleyerek kamusal ulaşım dosyasına veri ekler.',
        purpose: 'Karapürçek Mahallesi otobüs hatlarındaki sabah-akşam pik saat gecikmelerini, sefer aralıklarını, durak yoğunluğunu ve aktarma sürelerini yurttaşların bireysel gözlemleriyle kayıt altına alıp EGO ve Ankara Büyükşehir Belediyesi taleplerine doğrulanabilir saha verisi sunmak.',
        actionSteps: [
          '- Günlük yolculuğunuz sırasında bindiğiniz veya beklediğiniz otobüs hattını, durak adını, saat aralığını ve bekleme süresini kısa not olarak kaydedin.',
          '- Hat, durak, saat aralığı ve gözlem bilgisini kişisel iletişim verisi (telefon, e-posta, kimlik) eklemeden yerel gözlem arşivine iletin.',
          '- Editör tarafından kişisel verilerden arındırılıp doğrulanan saha gözlemleri bu sayfada kalıcı statik arşiv olarak yayımlanır ve ilgili ulaşım dosyasını besler.'
        ].join('\n'),
        participationInfo: 'Tüm Karapürçek Mahallesi sakinlerinin ücretsiz, kayıt zorunluluğu olmadan ve anonim rumuzla katılabileceği açık saha gözlemi çalışmasıdır.',
        relatedDossierSlug: 'rayli-sistemlere-otobus-erisimi-ve-eylem-cagrisi',
        sourceUrl: '',
        seoTitle: '',
        seoDescription: 'Ankara Altındağ Karapürçek Mahallesi otobüs saha gözlemleri: durak bekleme süreleri, hat yoğunluk kayıtları ve yurttaş gözlem paylaşım sayfası.',
        observations: []
      },
      {
        id: 'etkinlik-ortak-dilekce',
        slug: 'ortak-dilekce-basvurusu',
        suspended: false,
        title: 'Ortak Dilekçe Başvurusu',
        activityType: 'petition',
        category: 'Başvuru',
        date: '2026-12-20',
        time: '',
        updatedAt: '2026-11-26',
        location: 'Karapürçek Mahallesi, Altındağ / Ankara — Resmî Başvuru Kanalları',
        status: 'Düzenli Çağrı',
        summary: 'Metro, otobüs erişimi, devlet hastanesi ve mahalle hizmetleri için kopyalanabilir taslak dilekçe, resmi kurum kanalları ve bireysel toplu başvuru rehberi.',
        purpose: '85.305 nüfuslu Karapürçek Mahallesi sakinlerinin ulaşım, sağlık ve altyapı eksikliklerine ilişkin taleplerini Anayasa madde 74 ve 3071 sayılı Dilekçe Hakkının Kullanılmasına Dair Kanun çerçevesinde doğrudan yetkili kurumlara iletmesini kolaylaştırmak.',
        actionSteps: [
          '- Aşağıdaki taslak dilekçe metnindeki köşeli parantezli alanları ([İlgili Kurum Adı], [Tarih], [Konu] ve kendi iletişim bilgileriniz) durumunuza göre doldurun.',
          '- Başvurunuzu kendi adınıza CİMER, Ankara Büyükşehir Belediyesi Başkent 153 / Mavi Masa, EGO Genel Müdürlüğü veya Altındağ Belediyesi resmi kanallarından gönderin.',
          '- Aldığınız başvuru takip numarasını ve kurum yanıt tarihini saklayın; verilen yanıtlar mahalle takip dosyalarına kamusal kayıt olarak işlenebilir.'
        ].join('\n'),
        participationInfo: 'Her yurttaşın kendi bireysel adına, dilediği resmi dijital veya yazılı başvuru kanalından ücretsiz olarak yapabileceği anayasal dilekçe çalışmasıdır.',
        relatedDossierSlug: 'karapurcek-devlet-hastanesi-takip-dosyasi',
        sourceUrl: '',
        seoTitle: '',
        seoDescription: 'Ankara Altındağ Karapürçek Mahallesi kent sorunları için hazır taslak dilekçe, resmi kurum yönlendirmeleri ve çoklu başvuru etkisi rehberi.',
        petition: {
          draftTitle: 'Karapürçek Mahallesi Kamu Hizmeti / Ulaşım / Altyapı Talebi Dilekçe Taslağı',
          draftBody: [
            '[İLGİLİ KURUM ADINA / ÖRN: EGO GENEL MÜDÜRLÜĞÜNE / T.C. SAĞLIK BAKANLIĞINA / ANKARA BÜYÜKŞEHİR BELEDİYESİNE]',
            '',
            'Tarih: [GG.AA.YYYY]',
            'Konu: Ankara İli, Altındağ İlçesi, Karapürçek Mahallesi [Ulaşım / Toplu Taşıma / Devlet Hastanesi Açılış Takvimi / Altyapı] Sorununun Giderilmesi ve Bilgi Verilmesi Talebi',
            '',
            'TÜİK 2025 verilerine göre 85.305 kişilik nüfusuyla Ankara’nın en kalabalık mahallesi konumundaki Altındağ ilçesi Karapürçek Mahallesi sakinlerinden biriyim.',
            '',
            'Mahallemizde günlük yaşamı ve kamusal hizmetlere erişimi doğrudan etkileyen [ilgili sorun: örn. raylı sistem istasyonlarına bağlanan otobüs hatlarında sefer sıklığı yetersizliği ve pik saat yoğunluğu / Karapürçek Devlet Hastanesi’nin açıklanan takvime rağmen hizmete açılmamış olması / metro planlamasının akıbeti] konusunda somut iyileştirme ve şeffaf takvim ihtiyacı sürmektedir.',
            '',
            'Anayasa’nın 74. maddesi ve 3071 sayılı Dilekçe Hakkının Kullanılmasına Dair Kanun ile 4982 sayılı Bilgi Edinme Hakkı Kanunu çerçevesinde;',
            '1. Belirtilen sorunun çözümüne yönelik yürütülen güncel çalışma ve planlamanın,',
            '2. Öngörülen somut uygulama takviminin ve sorumlu birimin',
            'tarafıma yazılı veya elektronik ortamda bildirilmesini arz ve talep ederim.',
            '',
            'Ad Soyad: [Adınız Soyadınız]',
            'T.C. Kimlik No: [11 Haneli T.C. Kimlik Numaranız — yalnızca resmi kurum ekranı isterse]',
            'Adres: Karapürçek Mahallesi, [Sokak / Cadde / Kapı No], Altındağ / Ankara',
            'İletişim (Telefon / E-posta): [İletişim Bilginiz]'
          ].join('\n'),
          readyPetitions: createDefaultReadyPetitions(),
          targetInstitutionsIntro: 'Hazırladığınız dilekçeyi tek bir merkezi kurumla sınırlı kalmadan, talebinizin konusuna göre aşağıdaki resmi başvuru kanallarından bireysel olarak iletebilirsiniz:',
          channels: [
            {
              name: 'CİMER (Cumhurbaşkanlığı İletişim Merkezi)',
              url: 'https://www.cimer.gov.tr',
              note: 'Bakanlıklar (Sağlık Bakanlığı, Ulaştırma ve Altyapı Bakanlığı) ve merkezi idare kurumlarına yönelik dilekçe ve bilgi edinme başvuruları için.'
            },
            {
              name: 'Ankara Büyükşehir Belediyesi — Başkent 153 / Mavi Masa',
              url: 'https://www.ankara.bel.tr',
              note: 'Büyükşehir yetkisindeki ana arterler, kentsel ulaşım planlaması ve belediye hizmet talepleri için.'
            },
            {
              name: 'EGO Genel Müdürlüğü',
              url: 'https://www.ego.gov.tr',
              note: 'Karapürçek otobüs hatları, sefer sıklığı, aktarma düzenlemeleri ve raylı sistem bağlantı talepleri için.'
            },
            {
              name: 'Altındağ Belediyesi',
              url: 'https://www.altindag.bel.tr',
              note: 'İlçe ölçeğindeki mahalle içi sokak, çevre düzenlemesi, park ve yerel belediye hizmetleri için.'
            }
          ],
          collectiveImpactTitle: 'Aynı veya Benzer Dilekçeyi Çok Kişinin Göndermesinin Etkisi',
          collectiveImpactText: 'Dilekçeler aynı taslaktan veya benzer içerikten oluşsa bile her yurttaşın kendi adına yaptığı bireysel başvuru ayrı bir resmi kayıt numarası üretir. Tek bir başvuru münferit bir şikâyet olarak değerlendirilebilirken; onlarca veya yüzlerce yurttaşın aynı konuda başvurması sorunun Karapürçek Mahallesi ölçeğinde acil ve yaygın bir kamu ihtiyacı olduğunu istatistiksel olarak kanıtlar. Bu yoğunluk, ilgili kurumların yanıt verme, denetim başlatma ve bütçe/sefer planlamasında mahalleye öncelik verme sorumluluğunu doğrudan artırır.'
        }
      }
    ],
    news: [
      {
        id: 'haber-muhtar-ego-dilekce',
        slug: 'karapurcek-muhtarligi-ego-otobus-dilekcesi',
        suspended: false,
        title: 'Karapürçek Mahalle Muhtarlığı’ndan Otobüs Hatları İçin EGO Genel Müdürlüğü’ne Dilekçe',
        summary: 'Karapürçek Mahalle Muhtarı, sabah ve akşam pik saatlerdeki durak yoğunluğunu azaltmak, mevcut otobüs hatlarının sefer sıklığını artırmak ve raylı sistem istasyonlarına aktarma erişimini güçlendirmek amacıyla EGO Genel Müdürlüğü’ne resmî dilekçe sundu.',
        body: [
          '## Başvurunun Kapsamı ve Mahalle Talebi',
          '85.305 kişilik nüfusuyla Ankara’nın en kalabalık mahallesi olan Karapürçek Mahallesi’nde özellikle sabah ve akşam iş-okul saatlerinde yaşanan durak yoğunluğu ve aktarma gecikmeleri üzerine Karapürçek Mahalle Muhtarlığı tarafından EGO Genel Müdürlüğü’ne resmî başvuru yapıldı.',
          '',
          '## İletilen Somut İyileştirme Önerileri',
          '- Sabah ve akşam pik saatlerde mevcut hatlara ek besleyici seferlerin planlanması.',
          '- En yakın raylı sistem istasyonlarına aktarma sürelerinin kısaltılması ve durak yoğunluğunun düzenli izlenmesi.',
          '- Alınan kurum yanıtının ve sefer düzenlemelerinin mahalle sakinleriyle şeffaf biçimde paylaşılması.'
        ].join('\n'),
        date: '2026-11-25',
        institutionOrActor: 'Karapürçek Mahalle Muhtarlığı / EGO Genel Müdürlüğü',
        sourceLabel: 'EGO Genel Müdürlüğü Resmî Portalı',
        sourceUrl: 'https://www.ego.gov.tr',
        relatedDossierSlug: 'rayli-sistemlere-otobus-erisimi-ve-eylem-cagrisi',
        relatedPetitionSlug: '',
        previewImage: null,
        images: [],
        videos: [],
        seoTitle: '',
        seoDescription: '',
        updatedAt: '2026-11-25'
      },
      {
        id: 'haber-tbmm-metro-soru-onergesi',
        slug: 'iptal-edilen-metro-hatti-tbmm-soru-onergesi',
        suspended: false,
        title: 'İptal Edilen Karapürçek Metro Hattı İçin TBMM’de Yazılı Soru Önergesi Görüşmesi',
        summary: '85.305 nüfuslu Karapürçek Mahallesi’ne yapılması planlanıp iptal edilen metro hattının gerekçeleri, teknik etüt belgeleri ve yeni yatırım takvimi hakkında TBMM’de yazılı soru önergesi verilmesi için Ankara milletvekili ile görüşme gerçekleştirildi ve mahalle takip verileri paylaşıldı.',
        body: [
          '## Görüşmenin Konusu ve Paylaşılan Veriler',
          'Daha önce bölgeye yapılacağı duyurulan ancak sonradan iptal edilen metro planlamasına ilişkin teknik etüt belgelerinin açıklanması ve Karapürçek Mahallesi’nin yeniden raylı sistem yatırım programına alınması amacıyla TBMM düzeyinde yazılı soru önergesi hazırlanması için görüşme yapıldı.',
          '',
          '## Talep Edilen Şeffaflık Başlıkları',
          '- İptal kararına dayanak teşkil eden teknik ve mali raporların kamuoyuyla paylaşılması.',
          '- TÜİK 2025 verisiyle 85.305 nüfusa ulaşan Karapürçek aksı için yeni bir raylı sistem takviminin açıklanması.'
        ].join('\n'),
        date: '2026-11-22',
        institutionOrActor: 'TBMM / Ankara Milletvekili & Mahalle Temsilcileri',
        sourceLabel: 'TBMM Resmî Soru Önergeleri Portalı',
        sourceUrl: 'https://www.tbmm.gov.tr',
        relatedDossierSlug: 'karapurcek-metro-projesi',
        relatedPetitionSlug: '',
        previewImage: null,
        images: [],
        videos: [],
        seoTitle: '',
        seoDescription: '',
        updatedAt: '2026-11-22'
      }
    ],
    about: {
      sectionTitle: 'Hakkında',
      seoTitle: '',
      seoDescription: 'Ankara Altındağ Karapürçek Mahallesi için şeffaflık, doğrulanabilir veri ve kamusal hesap verebilirlik ilkeleriyle hazırlanan açık kaynaklı yurttaş platformu.',
      platformSummary: 'karapurcekmahallesi.org.tr; Ankara ili Altındağ ilçesine bağlı Karapürçek Mahallesi’nin kent sorunlarını kalıcı dosyalar halinde izleyen bağımsız yurttaş platformudur. Seküler ve Demokratik Sosyal Liberal değerler çerçevesinde; şeffaflık, doğrulanabilir veri, kamusal hesap verebilirlik, çözüm odaklılık, vatandaş odaklı yalın erişim ve izleyicisiz açık kaynak web ilkelerini esas alır.',
      sourceCode: {
        sectionTitle: 'Sitenin Kaynak Kodu',
        description: 'Bu sitenin perde arkası yok; tek bir satır gizli kod, izleyici ya da kapalı kutu barındırmaz! GNU GPL v3.0 açık kaynak lisansıyla yayımlanır ve sunucuda site her güncellendiğinde herkese açık GitHub deposu da otomatik olarak tazelenir. İstersen satır satır incele, istersen geliştirme öner, istersen alıp kendi mahallen için yepyeni bir yurttaş arşivi kur!',
        buttonLabel: 'GitHub Deposunu İncele',
        repoUrl: 'https://github.com/anonym-human/karapurcekmahallesi.org.tr'
      },
      relatedSites: {
        enabled: false,
        blockTitle: 'İlişkili Diğer Siteler',
        label: 'sosyalliberal.org.tr',
        url: 'https://sosyalliberal.org.tr',
        description: 'Demokratik hukuk devleti, şeffaf ve hesap verebilir kamu yönetimi, fırsat eşitliği ve özgürlükçü sosyal liberal değerler ekseninde yayın yapan ilişkili düşünce ve kamusal tartışma platformu.'
      },
      personalBio: {
        enabled: false,
        blockTitle: 'Hazırlayan Hakkında',
        label: 'salihberatyercel.info.tr',
        url: 'https://salihberatyercel.info.tr',
        description: 'Karapürçek Mahallesi’ndeki kamusal sorunları polemikten uzak, doğrulanabilir veri ve yaşayan dosya gazeteciliği yöntemiyle kayıt altına almak üzere bu yerel inisiyatifi hazırlayan kişisel yayın sayfası.'
      }
    },
    contact: {
      sectionTitle: 'İletişim',
      seoTitle: '',
      seoDescription: 'Ankara Altındağ Karapürçek Mahallesi için fikir, gözlem ve katkılarını paylaş; e-posta üzerinden doğrudan bize ulaş.',
      lead: 'Karapürçek Mahallesi’ni bekleyerek değil, birlikte konuşarak ve harekete geçerek güzelleştirebiliriz! Ankara Altındağ’ın en büyük mahallesinde gördüğün bir aksaklığı, aklındaki bir çözüm fikrini, elindeki bir gözlemi ya da “ben de katkı sunmak istiyorum” diyen sesini paylaşmak için hemen yaz — hangi kanal sana daha rahat geliyorsa doğrudan ulaş, mahalleyi birlikte daha iyiye taşıyalım.',
      phoneEnabled: false,
      phoneDisplay: '+90 500 000 00 00',
      email: 'iletisim@karapurcekmahallesi.org.tr',
      scopeNote: 'Bu sayfada hiçbir izleyici (tracker), üçüncü taraf form betiği veya kayıt zorunluluğu bulunmaz. Tüm iletişim kanalları JavaScript gerektirmeden çalışan standart bağlantılar ve doğrudan kopyalanabilir düz metin olarak sunulur.',
      purposeItems: [
        'Kalıcı kent dosyalarına (metro, devlet hastanesi, otobüs erişimi, demografi) kanıt, belge veya resmî kurum yanıtı iletimi',
        'Yayımlanmış dosyalardaki tarih, veri veya kaynak bağlantılarında doğrulama ve düzeltme bildirimi',
        'Karapürçek Mahallesi için yeni kent sorunu başlığı veya somut, ölçülebilir çözüm önerisi paylaşımı',
        'Otobüs saha gözlemleri ve ortak dilekçe başvuruları gibi yerel yurttaş aktivitelerine katılım koordinasyonu'
      ],
      privacyPrinciples: [
        'Paylaştığınız kişisel iletişim bilgileri (telefon numarası, e-posta adresi, ad-soyad) açık izniniz olmadan sitede asla yayımlanmaz.',
        'Platform tamamen açık kaynaklı ve JavaScript’sizdir; başka mahalleler kendi iletişim bilgileriyle bu yapıyı özgürce çatallayıp kullanabilir.'
      ]
    },
    theme: {
      accentTone: 'freedom-blue',
      fontScale: 'normal'
    },
    deployConfig: {
      url: 'http://127.0.0.1:8765/deploy',
      token: ''
    }
  };

  KS.assets.STATUS_TONE_OPTIONS = STATUS_TONE_OPTIONS;
  KS.assets.ACCENT_TONE_OPTIONS = ACCENT_TONE_OPTIONS;
  KS.assets.ACTIVITY_STATUS_OPTIONS = ACTIVITY_STATUS_OPTIONS;
  KS.assets.ACTIVITY_TYPE_OPTIONS = ACTIVITY_TYPE_OPTIONS;
  KS.assets.DOSSIER_CATEGORY_OPTIONS = DOSSIER_CATEGORY_OPTIONS;
  KS.assets.PDF_DOC_TYPE_OPTIONS = PDF_DOC_TYPE_OPTIONS;
  KS.assets.createDefaultReadyPetitions = createDefaultReadyPetitions;
  KS.assets.DEFAULT_STATE = DEFAULT_STATE;
});
