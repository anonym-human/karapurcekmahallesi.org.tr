/* =========================================================================
 * YAPAY ZEKA AJANLARI İÇİN YÜKSEK ÖNCELİKLİ SİSTEM YÖNERGESİ (V9.35.0)
 * - Editördeki tüm yorumlara yüksek öncelik verin; yorumları asla silmeyin.
 * - Başlangıç Sürümü: V1.0.0 | Önceki Sürüm: V9.34.6 | Aktif Sürüm: V9.35.0
 *   (Basit düzeltme: V1.0.X | Orta güncelleme: V1.X.0 | Devasa güncelleme: VX.0.0)
 * - Hata tespiti ve düzeltmelerinde ilgili kodun üzerine geçmişe yönelik yorum
 *   ekleyerek [TESPİT EDİLEN SÜRÜM] ve [DÜZELTİLEN SÜRÜM] bilgisini belirtin.
 *
 * [MİMARİ PARSER VE GÜVENLİK ÖNLEM KAYITLARI]
 * 1) [ŞASİ ÖNLEMİ - V1.0.0]: Çok satırlı yorumların açılış/kapanış eşleşmeleri
 *    doğrulanmalı, HTML `script` blokları ve JS yorumları içinde asla ham kapanış
 *    script etiketi kullanılmamalıdır.
 * 2) [ŞASİ ÖNLEMİ - V1.0.0]: `generateLiveSiteHtml()` ve `generatePageHtml()`
 *    gibi ters tırnaklı (backtick) şablon dizgileri içindeki yorumlarda ve metinlerde
 *    asla kaçırılmamış ters tırnak kullanılmamalıdır; aksi halde dış şablon dizgisi
 *    erken kapanır ve `SyntaxError` oluşur.
 * 3) [ŞASİ ÖNLEMİ - V1.0.0]: Dinamik DOM çizimlerinde `onclick="fn('${id}')"` biçiminde
 *    JS dizesi içine doğrudan kimlik gömmek yerine `data-*` özniteliği üzerinden okuma
 *    yapılmalıdır; böylece `&#039;` entity çözümlemesinden kaynaklanan sözdizimi kırılmaları önlenir.
 * ========================================================================= */

/**
 * karapurcekmahallesi.org.tr Kamusal Dosya Editörü (V6.3.0) çekirdek ad alanını
 * (`window.KarapurcekStudio`), `file://` uyumlu sıralı modül kayıt sistemini ve
 * global API köprülerini kurar.
 * @param {Window} global - Küresel tarayıcı pencere nesnesi
 */
(function bootstrapKarapurcekStudio(global) {
  'use strict';

  const KS = global.KarapurcekStudio = global.KarapurcekStudio || {};

  /* [TESPİT EDİLEN SÜRÜM: V1.0.2] -> [DÜZELTİLEN SÜRÜM: V1.0.3]
   * (a) Hata ve Gerçek Hayat Etkisi: Hata düzeltme döngüsü sonrası sabit sürüm etiketinin eski kalması tanı ve kayıt dosyalarında sürüm uyumsuzluğuna yol açar.
   * (b) Uygulanan Çözüm: `EDITOR_VERSION` sabiti semantik versiyonlama protokolü uyarınca `V1.0.3` değerine yükseltildi. */
  /* [TESPİT EDİLEN SÜRÜM: V1.0.3] -> [DÜZELTİLEN SÜRÜM: V1.0.4]
   * (a) Hata ve Gerçek Hayat Etkisi: Güvenlik düzeltme sürümünün `V1.0.4` olarak güncellenmemesi sürüm izlenebilirliğini bozar; ayrıca yayın token'ının `KS.state` içinde tutulması bellek dışı sızıntı yüzeyi bırakır.
   * (b) Uygulanan Çözüm: `EDITOR_VERSION` `V1.0.4` değerine yükseltildi ve `KS.persistence.sessionDeployToken` çalışma zamanı alanı eklendi. */
  /* [TESPİT EDİLEN SÜRÜM: V1.0.4] -> [DÜZELTİLEN SÜRÜM: V2.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: `Dosya Masası`, `Kamusal Dosyalar` ve `Hakkımda` bölümlerinin bağımsız sayfa kaydı ve `currentPreviewPage` durumu bulunmadığından editör önizlemesi ile üretilen site tüm içeriği tek HTML belgesine yığıyordu.
   * (b) Uygulanan Çözüm: 3 bağımsız sayfa kaydı (`SITE_PAGES`: `index.html`, `kamusal-dosyalar.html`, `hakkimda.html`), `KS.ui.currentPreviewPage` durumu eklendi ve majör sürüm `V2.0.0` olarak güncellendi. */
  /* [TESPİT EDİLEN SÜRÜM: V2.0.0] -> [DÜZELTİLEN SÜRÜM: V3.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: 3 ayrı `.html` dosyasının `.zip` arşiviyle dışa aktarılması sunucuya tek dosya yükleme akışında gereksiz arşiv açma ve dosya senkronizasyonu sürtünmesi doğuruyordu.
   * (b) Uygulanan Çözüm: `SITE_PAGES` kayıt defteri tek `index.html` dosyası içi 3 ayrık istemci-taraflı görünüm rotasına (`#dosya-masasi`, `#kamusal-dosyalar`, `#hakkimda`) indirgendi ve sürüm `V3.0.0` olarak güncellendi. */
  /* [V3.0.0 -> V3.1.0] Görsel çizgi/yüzey dengesi, Özgürlük Mavisi (`freedom-blue`) tasarım sistemi ve
   * anasayfa Dosya Dizini etkileşimli kart yükseltmesi kapsamında sürüm `V3.1.0` olarak güncellendi. */
  /* [TESPİT EDİLEN SÜRÜM: V3.1.0] -> [DÜZELTİLEN SÜRÜM: V4.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Tek `index.html` içi hash (`#dosya-masasi`, `#kamusal-dosyalar`, `#hakkimda`) mimarisi arama motorlarının ayrı URL'leri tarayıp indekslemesini engelliyor, dosya bazlı bağımsız `.html` çıktısı ve `sitemap.xml`/`robots.txt`/JSON-LD/`.zip` paketi sunmuyordu.
   * (b) Uygulanan Çözüm: `SITE_PAGES` gerçek çok sayfalı `.html` rotalarına (`index.html`, `kamusal-dosyalar.html`, `hakkimda.html`) dönüştürüldü, her dosya için `<slug>.html` sayfalı `.zip` export + Türkçe SEO mimarisi eklendi ve majör sürüm `V4.0.0` olarak güncellendi. */
  /* [TESPİT EDİLEN SÜRÜM: V4.0.0] -> [DÜZELTİLEN SÜRÜM: V5.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Üretilen statik siteye enjekte edilen `assets/site.js`, satır içi `<script>` tema koruyucusu, `on*` olay nitelikleri ve `<script type="application/ld+json">` blokları saf Zero-JS HTML5+CSS3 mimarisini ihlal ediyor ve kullanılmayan `SITE_THEME_STORAGE_KEY` state/config bağımlılığı bırakıyordu.
   * (b) Uygulanan Çözüm: Statik site %100 Zero-JS HTML5+CSS3 + HTML5 Microdata mimarisine geçirildi, `SITE_THEME_STORAGE_KEY` kaldırıldı ve majör sürüm `V5.0.0` olarak güncellendi. */
  /* [TESPİT EDİLEN SÜRÜM: V5.0.0] -> [DÜZELTİLEN SÜRÜM: V6.0.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Editörde `son-hal/` klasörüne doğrudan temiz çıktı aktarımı bulunmuyor, yerel yurttaş aktiviteleri için bağımsız sayfa (`yurttas-etkinlikleri.html`) ve kalıcı dosya sorumluluk/çözüm/ilerleme takibi tanımlı değildi.
   * (b) Uygulanan Çözüm: `yurttas-etkinlikleri.html` rotası, `son-hal/` aktarım yapılandırması (`FS_SON_HAL_DIR_IDB_KEY`, `SON_HAL_DIR_NAME`), etkinlik ve aktarım durum alanları eklendi; majör sürüm `V6.0.0` olarak güncellendi. */
  /* [TESPİT EDİLEN SÜRÜM: V6.0.0] -> [DÜZELTİLEN SÜRÜM: V6.1.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Editörde dışa aktarılan Zero-JS statik sitenin gerçek bir Debian 12 + Nginx + Cloudflared sunucusunda çoklu alan adlarıyla birlikte nasıl yayınlanacağını anlatan adım adım kılavuz bulunmuyordu.
   * (b) Uygulanan Çözüm: Yalnız editör katmanında çalışan `KS.guides` ad alanı ve izole "Nasıl Yayınlanır?" kılavuz modülleri eklendi; orta düzey güncelleme olarak sürüm `V6.1.0` değerine yükseltildi. */
  /* [TESPİT EDİLEN SÜRÜM: V6.1.0] -> [DÜZELTİLEN SÜRÜM: V6.2.0]
   * (a) Hata ve Gerçek Hayat Etkisi: "Nasıl Yayınlanır?" kılavuzu Debian 12 (bookworm) ve sürüme bağlı cloudflared deposunu anlatıyordu; Cloudflare HTML sayfalarını varsayılan olarak önbelleklemediği için ev internetinden yayın yapan yurttaşın upload kapasitesi her ziyarette tüketiliyordu.
   * (b) Uygulanan Çözüm: Kılavuz Debian 13 (trixie) standartlarına taşındı ve "Upload Tüketimini Sıfıra Yakın Tutma (Edge Cache Yapılandırması)" bölümü eklendi; orta düzey güncelleme olarak sürüm `V6.2.0` değerine yükseltildi. */
  /* [TESPİT EDİLEN SÜRÜM: V6.2.0] -> [DÜZELTİLEN SÜRÜM: V6.3.0]
   * (a) Hata ve Gerçek Hayat Etkisi: İçerik güncellemeleri sonrasında Cloudflare kenar önbelleğinin temizlenmesi (`Purge Everything`) her seferinde panelden manuel işlem gerektiriyordu.
   * (b) Uygulanan Çözüm: İzole `cloudflare_purge.py` + `yayinla.sh` + `baslat.py` (`/api/cloudflare/status`, `/api/cloudflare/purge`, `/api/export-son-hal` sonrası otomatik temizleme) altyapısı kuruldu ve kılavuz güncellendi (`V6.3.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V6.3.0] -> [DÜZELTİLEN SÜRÜM: V6.3.1]
   * (a) Hata ve Gerçek Hayat Etkisi: Üretilen `<head>` meta açıklamaları uzun özetlerde cümle ortasında kesiliyor, `<title>Karapürçek Mahallesi</title>` yanında `assets/favicon.svg` simgesi taşınıyor ve sol üst `karapurcekmahallesi.org.tr` yanında eski yuvarlatılmış logo yer alıyordu.
   * (b) Uygulanan Çözüm: Cümle sınırı duyarlı tam `<head>` SEO açıklamaları, `<head>`/header logo ve yetim `favicon.svg` temizliği ile saf CSS3 `--freedom-blue` kare marka işareti (`.brand-square`, `border-radius: 0`) eklendi (`V6.3.1`). */
  /* [TESPİT EDİLEN SÜRÜM: V6.3.1] -> [DÜZELTİLEN SÜRÜM: V6.3.2]
   * (a) Hata ve Gerçek Hayat Etkisi: Üretilen statik sayfaların sol üstündeki `--freedom-blue` düz kare marka işareti (`.brand-square`) ham ve orantısız görünüm oluşturuyordu.
   * (b) Uygulanan Çözüm: Özgürlük mavisi renk mirasını koruyan 32x32px yumuşatılmış köşeli `.brand-mark` rozeti ve satır içi kalıcı dosya SVG amblemi eklendi (`V6.3.2`). */
  /* [V6.3.2 -> V6.4.0] Karapürçek Mahallesi Sınır Çizgisi ve Büyüteç / Radar SVG logosu
   * (`assets/logo.svg`, header, footer, Open Graph `og-card.svg`, editör üst çubuğu ve
   * Platform sekmesi önizlemesi) ile Schema.org `ImageObject` (`itemprop="logo"`) Microdata
   * entegrasyonu eklendi; sürüm `V6.4.0` olarak güncellendi. */
  /* [V6.4.0 -> V6.5.0] `değerliler/Karapürçek.jpeg` kaynak görselinden üretilmiş
   * web-optimize ASCII favicon (`favicon.ico`, `favicon-*.png`, `apple-touch-icon.png`)
   * ve logo (`assets/logo.png`, `assets/logo.webp`) türevleri editör, önizleme,
   * `.zip`, `son-hal/`, `og-card.svg` ve Microdata katmanlarına entegre edildi; eski SVG
   * logo kalıntıları temizlendi (`V6.5.0`). */
  /* [V6.5.0 -> V6.6.0] Hakkımda sayfasından "Dosya Masası / Hakkımda" breadcrumb kalıntısı
   * temizlendi; "İlkeler" bölümü 3 canlı ilke kartına sadeleştirildi; Zero-JS "Sitenin Kaynak Kodu"
   * bölümü ve Debian 13 -> GitHub sızıntısız otomatik senkronizasyon altyapısı eklendi (`V6.6.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V6.6.0] -> [DÜZELTİLEN SÜRÜM: V6.6.1]
   * (a) Hata ve Gerçek Hayat Etkisi: Üretilen statik sitede ve editör canlı önizlemesinde tema geçişi yalnızca tek sayfa DOM checkbox durumuna bağlı kaldığından başka bir sayfaya tıklandığında karanlık/aydınlık seçimi sıfırlanıyordu.
   * (b) Uygulanan Çözüm: Zero-JS çok sayfalı tema varyantı rotaları (`-karanlik.html` / `-aydinlik.html`) ve editör önizlemesi için `KS.ui.previewThemeMode` durumu eklendi (`V6.6.1`). */
  /* [V6.6.1 -> V7.0.0] Hem editör hem üretilen statik sitede karanlık mod ve `-karanlik`/`-aydinlik`
   * tema varyantı sayfaları tamamen kaldırılarak Dark Reader uyumlu tek açık tema (Açık Matbaa)
   * mimarisine geçildi; ölü semboller (`SITE_PAGES`, `previewThemeMode`, `startupLoadNotice`, çıplak global
   * köprüler) tasfiye edildi ve Debian 13 / 512 MB RAM çoklu alan adı optimizasyonları uygulandı (`V7.0.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V7.0.0] -> [DÜZELTİLEN SÜRÜM: V7.1.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Editör çalışma yüzeyi açık tema ile üretilen siteyle karışıyor; "Hakkımda" / `hakkimda.html` bireysel tonda kalıyor; "Açık Kayıt Özeti" için merkezi tek doğruluk kaynağı bulunmuyor; sağ alt `.footer-nav` bloğu gereksiz yer kaplıyor; "Hakkında" kimlik kartı görseli (`og-card.svg`) uzun metinlerde sınır dışına taşabiliyordu.
   * (b) Uygulanan Çözüm: Editör arayüzü izole karanlık temaya (`color-scheme: dark`) geçirilip statik site açık teması korundu; tüm sitede "Hakkında" (`hakkinda.html`) dil/rota göçü sağlandı; `record-summary.js` ile tek doğruluk kaynaklı otomatik özet kuruldu; sağ alt `.footer-nav` kaldırıldı; `og-card.svg` kelime-sarma ve `<clipPath>` koruması ile "Nasıl Yayınlanır?" kılavuzu iyileştirildi (`V7.1.0`). */
  /* [V7.1.0 -> V7.2.0] "Seküler ve Demokratik Sosyal Liberal değerler çerçevesinde" metin
   * restorasyonu, "Açık Kayıt Özeti" alt sayaç/ayırıcı temizliği, Kamusal Dosyalar başlık-odaklı
   * liste sadeleştirmesi, tek kelimelik dosya kategorileri (`Ulaşım`, `Demografi`, `Sağlık`, `Genel`),
   * etkinlik önizlemelerinde yalnızca başlık+kısa açıklama, sayfa sonu `.view-bridge-band` temizliği ve
   * `og-card.svg` (`SIFIR-JS`, alt etiket kaldırma) düzenlemeleri uygulandı (`V7.2.0`). */
  /* [V7.2.0 -> V8.0.0] Yerel Yurttaş Aktiviteleri için bağımsız `<slug>.html` detay
   * sayfaları, tıklanabilir kartlar, yüz yüze buluşma maddesi ve kuralının kaldırılması,
   * Otobüs Saha Gözlemleri için editör katmanında çevrimdışı CSV/TSV ve PII-filtreli
   * içe aktarıcı (`csv-observation-importer.js`) ve Ortak Dilekçe Başvurusu taslak/kurum/etki
   * modülleri eklendi (`V8.0.0`). */
  /* [V8.0.0 -> V8.1.0] Etkinlikler (Yurttaş Aktiviteleri) bölümüne WCAG AA/AAA
   * "diktatör-deviren kırmızı" renk paleti uygulandı; Hakkında kimlik kartındaki
   * "SIFIR-JS" metni temizlenip alt açıklama + `ImageObject` Microdata güncellendi (`V8.1.0`). */
  /* [V8.1.0 -> V8.2.0] Etkinlikler sayfasındaki "Açık Katılım, Şeffaflık ve Veri Güvenliği İlkeleri"
   * bölümü ve altındaki bileşenler Dosya Masası etkinliklerine dokunulmadan WCAG AA/AAA
   * "diktatör-deviren kırmızı" paletine geçirildi; Karapürçek Mahallesi günlük/kurumsal
   * gelişmeleri için modüler `Haberler` (`haberler.html`, `news[]`, `tab-news.js`) eklendi (`V8.2.0`). */
  /* [V8.2.0 -> V9.0.0] Haberler sayfası "diktatör-deviren kırmızı" paletine ve tıklanabilir
   * kart tasarımına geçirildi; kategori başlığı ve `#` önekleri temizlendi, her haber için
   * bağımsız `<haber-slug>.html` detay sayfası, editörde isteğe bağlı önizleme görseli
   * ve görsel/video medya ekleme desteği ile kapsayıcı genel haber açıklaması eklendi (`V9.0.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.0.0] -> [DÜZELTİLEN SÜRÜM: V9.1.0]
   * (a) Hata ve Gerçek Hayat Etkisi: `haberler.html` önizleme kartlarında haber özeti 190 karakterde `...` ile kesiliyor, editörde karakter sınırı/sayacı bulunmuyor ve editör sol üst logosunda (`.studio-brand-logo`) opak `#f5f7fa` kutu arka planı ile favicon PNG kenarlarında düşük alfa halo pikselleri yer alıyordu.
   * (b) Uygulanan Çözüm: Merkezi `NEWS_SUMMARY_MAX_LENGTH = 300` sabiti ve editör/dışa aktarım doğrulaması eklendi, statik HTML'deki `...` kırpması kaldırıldı, editör logosu ve favicon varlıkları tam şeffaf arka plana geçirildi (`V9.1.0`). */
  /* [V9.1.0 -> V9.2.0] Modüler Zero-JS İletişim sayfası (`iletisim.html`, `contact` durum şeması,
   * izole `tab-contact.js` sekmesi, merkezi `--tyrant-red*` + `--freedom-blue*` çift paletli sade tasarım,
   * WhatsApp/Telegram/tel/mailto standart bağlantıları, alt bilgi iletişim bağlantısı ve
   * `ContactPage`/`ContactPoint`/`BreadcrumbList` HTML5 Microdata) eklendi (`V9.2.0`). */
  /* [V9.2.0 -> V9.3.0] İletişim sayfası sadeleştirilip yeniden tasarlandı: kanal-özel kategori başlıkları ve
   * açıklama metinleri, doğrudan telefon bloğu, belge işleme notu ve `iletisim.html` alt sağ İletişim butonu
   * kaldırıldı; Signal (`https://signal.me/#p/+905000000000`) eklendi; WhatsApp yeşil, Telegram gök-mavi,
   * Signal kobalt-mavi WCAG AA/AAA paletleri ve harekete geçirici yeni giriş metni tanımlandı (`V9.3.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.3.0] -> [DÜZELTİLEN SÜRÜM: V9.4.0]
   * (a) Hata ve Gerçek Hayat Etkisi: `github_sync.py` yalnızca `son-hal/` HTML dosya farkından jenerik commit mesajı üretiyor, yapılandırılmış değişiklik yorum dosyasını (`DEGISIKLIKLER.md`) ve 100 KB `Arşiv/Değişiklikler/` rotasyonunu desteklemiyor, push hatasında yerel commit'i geri almadığından sahte `noop` üretebiliyor ve aşırı geniş dışlama kuralları nedeniyle editör kaynakları, `contract.md`, `değerliler/` ve arşiv dosyalarını GitHub deposuna aktarmıyordu.
   * (b) Uygulanan Çözüm: Modüler `changelog_manager.py` (aktif günlük, 100 KB atomik rotasyon, deterministik checkpoint ve seçici kronolojik arşiv okuma) ile `sync_security.py` (sertleştirilmiş hassas dosya/sır tarama kapısı, `son-hal/` Zero-JS koruması ve tam proje `project` senkron kapsamı) oluşturularak `github_sync.py`, `.gitignore`, `tab-publish.js` ve `contract.md` güncellendi (`V9.4.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.4.0] -> [DÜZELTİLEN SÜRÜM: V9.5.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Çalışma dizini henüz SHA-1 Git deposu olarak `https://github.com/anonym-human/karapurcekmahallesi.org.tr` uzak deposuna bağlı değildi; `github_sync.py` uzak depodaki başlangıç `LICENSE` (GNU GPL v3.0) / `README.md` geçmişini çekip uzlaştırmadan ilk commit oluşturduğundan non-fast-forward çakışması doğurabiliyor, `deploy.js` sunucu yayını sonrası GitHub senkronunu tetiklemiyor ve `hakkinda.html` varsayılan `about.sourceCode.repoUrl` boş kalıyordu.
   * (b) Uygulanan Çözüm: Modüler `github_repo_bridge.py` ile yerel SHA-1 `.git` + uzak tarihçe uzlaştırma, sızıntısız SSH/HTTPS kimlik ortamı ve jargonsuz hata sınıflandırması kuruldu; `yayinla.sh`, `deploy.js`, `son-hal-export.js`, `tab-publish.js`, `defaults.js`, `state.js` ve `hakkinda.html` (`GNU GPL v3.0` Microdata + doğrudan depo bağlantısı) entegre edildi (`V9.5.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.5.0] -> [DÜZELTİLEN SÜRÜM: V9.6.0]
   * (a) Hata ve Gerçek Hayat Etkisi: Eski tasarım yedeği ve devre dışı üçüncü taraf form/tablo entegrasyon kalıntıları açık kaynak sadeliğini bozuyor; üst çubuktaki "Yayınla" düğmesi manuel modal/komut gerektiriyor ve günlük kaydı olmayan yayınlarda GitHub commit başlıkları sürüm numarası içermiyordu.
   * (b) Uygulanan Çözüm: Eski yedek dizini ve devre dışı form/tablo modül kalıntıları tamamen kaldırılarak yalnızca çevrimdışı CSV/TSV + PII motoru (`csv-observation-importer.js`) korundu; `publish_pipeline.py` ve `/api/publish` ile tek tıkla tam otomatik derleme + sunucu dağıtımı + Cloudflare Purge + otomatik sürüm numaralı ve açıklamalı GitHub gönderimi kuruldu; editör kılavuzu güncellendi (`V9.6.0`). */
  /* [V9.6.0 -> V9.7.0] Katmanlı ve fail-closed otomasyon yapılandırması (`otomasyon-ayarlari.json`
   * kamusal/GitHub-senkron + `otomasyon-ayarlari.yerel.json` `.gitignore`/`0600` yerel gizli katman),
   * `automation_config.py` arındırılmış eşitleme + çalışma zamanı sır parmak izi koruma kapısı (`***`
   * maskeli), güvenli deneme (`dryRun`) modu ve yenilenmiş Editör Kılavuzu eklendi (`V9.7.0`). */
  /* [V9.7.0 -> V9.8.0] Modüler "Hassas Bilgiler" editör sayfası (`tab-secrets.js`, `secrets-tab.css`),
   * sızdırmaz yerel enjeksiyon akışı (`secrets-injector.js` -> `POST /api/automation-config/inject`
   * -> `otomasyon-ayarlari.yerel.json` `0600`), 11 alanlı sayfaya özel adım adım temin kılavuzu
   * (`secrets-guide-content.js`) ve güncellenmiş Genel Editör Kılavuzu (18 bölüm) eklendi (`V9.8.0`). */
  /* [V9.8.0 -> V9.9.0] Editör kılavuzundan üçüncü taraf barındırma seçenekleri (Seçenek A–D) tamamen
   * temizlenerek yalnızca Debian 13 • 512 MB RAM barındırma mimari akışı korundu (17 bölüm);
   * "Hassas Bilgiler" temin kılavuzu sayfa içi bloktan çıkarılıp genel kılavuzla ortak tıklanabilir
   * kutucuk (`#publishGuideModal`, `openSecretsGuide`) mimarisine geçirildi ve eski satır içi
   * kılavuz kalıntıları silindi (`V9.9.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
   * [HATA NEDENİ] İletişim sayfasında "Doğrudan E-posta" etiketi ve geçersiz HTML5 `<address>` içi `<article>`/`<h2>` yerleşimi bulunuyordu; ayrıca `webRoot`/`SSH_PORT` komut enjeksiyonu, `mailto:` parametre enjeksiyonu, eksik Zero-JS/dry-run kontrolleri, `~/` SSH yol hatası, `kurulum-github-sync.sh` eksik `automation_config.py`, slug yazarken önizleme sıçraması ve CSV tarih/PII hataları tespit edildi.
   * [ÇÖZÜM VE ÖNLEM] Etiket "E-Posta" yapıldı, `<div class="contact-address-block">` düzeltildi ve tüm güvenlik/işlevsel bulgular kök nedeninden giderilerek sürüm `V9.9.1` oldu. */
  /* [TESPİT EDİLEN SÜRÜM: V9.9.1] -> [DÜZELTİLEN SÜRÜM: V9.10.0]
   * [HATA NEDENİ] Geliştirme ortamında kök `.git` ile `.github-sync-work/.git` çift depo çatışması oluşturuyor, yerel kancalar sabit makine yoluna bağlı kalıyor, semantik Git etiketleri (`vX.Y.Z`) otomatik üretilmiyor, `.gitattributes`/CI eksik kalıyor ve `değerliler/Karapürçek.jpeg` (2.0 MB) depo boyutunu şişiriyordu.
   * [ÇÖZÜM VE ÖNLEM] `project` modunda tek kaynak kök `.git` stratejisi (geçici indeksli dry-run, tahribatsız `reset --mixed`), otomatik açıklamalı `vX.Y.Z` etiketleme (`--no-tag` + geri alma), taşınabilir `.githooks/` (`core.hooksPath`), `.gitattributes`, sıfır bağımlılıklı `.github/workflows/ci.yml`, hafif dal politikası, tutarlı yerel yazar kimliği ve 52 KB `değerliler/Karapürçek.webp` optimizasyonu uygulanarak sürüm `V9.10.0` oldu. */
  /* [TESPİT EDİLEN SÜRÜM: V9.10.0] -> [DÜZELTİLEN SÜRÜM: V9.11.0]
   * [HATA NEDENİ] `pre-push` ara commit blob/mesaj geçmişini taramıyor, manuel commit mesajları için `commit-msg` kancası bulunmuyor, `--status` ile `sync_to_github()` checkpoint kurtarması ayrışıyor, eski erişilebilir semantik etiketler push'ta geride kalabiliyor, kök depodaki kirli geliştirme dosyaları/index yayın sırasında risk taşıyor, `scan_staged_repo` dosya başına `git show` fork'u yapıyor ve `kayıtlar/`/SSH imzalama/Release/yönetişim katmanı eksik kalıyordu.
   * [ÇÖZÜM VE ÖNLEM] `pre-push` commit-aralığı + `commit-msg` kancası, tek `git cat-file --batch` + artımlı `pre-commit`, ortak uzak-öncelikli checkpoint, tüm erişilebilir annotated `vX.Y.Z` etiket push'u, geçici `GIT_INDEX_FILE` + `reset --soft` tahribatsız yayın izolasyonu, 5 koruyucu Git ayarı, zarif geri dönüşlü SSH imzalama, `kayıtlar/` dışlama, SHA-sabitli CI + SSoT sürüm kontrolü + otomatik Release ve GPL-3.0 yönetişim belgeleri eklenerek sürüm `V9.11.0` oldu. */
  /* [TESPİT EDİLEN SÜRÜM: V9.11.0] -> [DÜZELTİLEN SÜRÜM: V9.12.0]
   * [HATA NEDENİ] Tek tıkla yayın hattında Git/SSH alt süreç zaman aşımı, `_deploy_via_local_copy` OSError/.tmp temizliği, `append_changelog_entry` hatasında sürüm geri alma, `deployOverride`+`files_list=None` disk yükleme, `autoBumpPatchIfNoChangelog` etkinleştirme, sunucu hatasında Cloudflare/GitHub fail-closed koruması, Debian `static-site` dal çakışması, "Son Hal Test" yan etkileri, yayın sonrası otomatik `kayıtlar/` yedeği, SSE canlı aşama akışı, `rsync --delay-updates`, büyük medya parçalı aktarımı, kamusal ayarlar düzenleyicisi, içerik/sürüm yayın kipi ve saf stdlib `unittest` regresyon paketi eksik veya kusurluydu.
   * [ÇÖZÜM VE ÖNLEM] Tüm Grup A ve B güvenilirlik, performans, mimari, UX ve CI `unittest` geliştirmeleri modüler sınırlar korunarak uygulandı; sürüm `V9.12.0` oldu. */
  /* [TESPİT EDİLEN SÜRÜM: V9.12.0] -> [DÜZELTİLEN SÜRÜM: V9.13.0]
   * [HATA NEDENİ] `root_git` modunda `remoteUrl` ↔ `origin` uyuşmazlığı, `--dry-run` disk/kanca mutasyonu ve TOCTOU kilit boşluğu, 4 SSoT dosyasında sürüm dışı kirli diff ile yarım sürüm commit riski, `is_placeholder_value()` alt-dize hatası, `isolated_worktree` crash sonrası `noop`, çoklu makine/PR sonrası eski yerel checkpoint + fast-forward dosya listesi yenileme eksikliği, Debian 13 şablonlarındaki 4 kusur, `tagOk=False` durumunun `success` dönmesi, gereksiz yan etkiler (Deploy Key signing, rutin yayın içi repo protection, token kapsamı, `stderr=PIPE` deadlock, CI yeni dal tarama aralığı) ve eksik regresyon testleri tespit edildi.
   * [ÇÖZÜM VE ÖNLEM] Tüm kritik/orta öncelikli Git senkronizasyon, tekil kilit + ön kontrol + tekil tarama yayın hattı, en az ayrıcalık, Debian 13 drop-in/parmak izi ve CI sertleştirmeleri ile 59 testlik sıfır-bağımlılıklı Python stdlib `unittest` paketi eklendi; sürüm `V9.13.0` oldu. */
  /* [TESPİT EDİLEN SÜRÜM: V9.13.0] -> [DÜZELTİLEN SÜRÜM: V9.14.0]
   * [HATA NEDENİ] "Çıktı & Yayın" sekmesi ve üst çubuktaki tek tıkla "Yayınla" akışı `syncScope` parametresini varsayılan olarak kısmi `'publish'` kapsamında bırakıyor, editör arayüzünden `syncScope: 'all'` seçilemediği için geliştirme dosyaları kirliyken kullanıcıyı terminal `--scope all` komutuna yönlendirebiliyordu.
   * [ÇÖZÜM VE ÖNLEM] `KS.ui.syncScope` varsayılan olarak `'all'` tanımlandı; tek tıkla yayın, GitHub eşitleme, `/api/publish`, `/api/publish/stream` ve `publish_pipeline.py` uçtan uca `syncScope: 'all'` tam kapsamı varsayılanıyla çalıştırıldı ve sürüm `V9.14.0` oldu. */
  /* [TESPİT EDİLEN SÜRÜM: V9.14.0] -> [DÜZELTİLEN SÜRÜM: V9.14.1]
   * [HATA NEDENİ] Sağ üstteki Editör Kılavuzu (`publish-guide-content.js`) ve Hassas Bilgiler Kılavuzu (`secrets-guide-content.js`) V9.9.0 döneminden kalma bazı ifadeler (ör. `Son Hal Test` otomatik Cloudflare purge varsayımı, eski Nginx başlık şablonu, eksik Yayın Kipi/Kapsamı, Kamusal Otomasyon Ayarları formu ve Debian `static-site` dal ayrımı) içeriyordu; ortak modal içindekiler listesinde aktif bölüm vurgusu yoktu.
   * [ÇÖZÜM VE ÖNLEM] Her iki kılavuz da `contract.md` ve mevcut kaynak koddaki gerçek yeteneklerle birebir doğrulanarak güncellendi, kamusal şeffaflık–mahremiyet dengesi netleştirildi, `aria-current="location"` aktif içindekiler vurgusu eklendi ve sürüm `V9.14.1` olarak eşitlendi. */
  /* [V9.14.1 -> V9.15.0] Dosyalar, Etkinlikler ve Haberler koleksiyonlarına veri kaybı olmadan
   * askıya alma (devre dışı bırakma / yeniden etkinleştirme) durumu (`suspended`),
   * kütüphanesiz saf HTML5 sürükle-bırak + klavye sıralama ve sıra/sayı senkronizasyonu eklendi (`V9.15.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.15.0] -> [DÜZELTİLEN SÜRÜM: V9.15.1]
   * [HATA NEDENİ] KPM-02 ve diğer kalıcı dosyalarda `"Ana Metin"` vb. alanlar düzenlenirken `updateLivePreview()` her yeniden derlemede `iframe.srcdoc` içeriğini sıfırdan yüklediği için önizleme `scrollTop = 0` konumuna atıyordu.
   * [ÇÖZÜM VE ÖNLEM] `compiler.js` ve `app.js` üzerinde yalnız editör katmanına izole render belirteçli `kpm-preview-scroll` `postMessage` takibi, anlık (`behavior: 'instant'`) kaydırma konumu geri yükleme ve kararlı öğe kimliği (`getPreviewEntityKey`) eklendi (`V9.15.1`). */
  /* [V9.15.1 -> V9.15.2] Dosyalar sayfalarında bağlamdan kopuk görünüm oluşturan `#dosya-ust`
   * çapa bağlantısı ve `<article id="dosya-ust">` kimliği `live-site-pages.js` üzerinden
   * kaldırıldı; "Arşiv Kimliği" etiketi ve `KPM-*` kodu ile 3 sütunlu yapı korundu (`V9.15.2`). */
  /* [V9.15.2 -> V9.15.3] Kamusal dosyalarda ve site genelinde "Kronolojik Güncelleme Günlüğü"
   * zorunluluğu kaldırıldı, boş/taslak günlük satırları filtrelendi (`isValidTimelineEntry`,
   * `getValidTimelineEntries`) ve geçerli kayıt sayısı `0` olduğunda ziyaretçi çıktısı ile
   * önizlemede tüm boş günlük/sayaç/mesaj öğelerinin tamamen gizlenmesi sağlandı (`V9.15.3`). */
  /* [V9.15.3 -> V9.16.0] Ziyaretçi yüzeylerinden (Dosya Masası, Kamusal Dosyalar, dosya detay
   * sayfaları, `reportNumber` Microdata ve etkinlik/haber çapraz bağlantıları) Dosya Arşiv Kodu
   * (`recordCode` / `KPM-*`) gösterimi tamamen kaldırıldı (yalnız editör içinde korundu);
   * Dosya Masası (`.directory-num`), Kamusal Dosyalar (`.dossier-order-badge`) ve okuma odası
   * (`.toc-num`) için baştan sona sıfır-JS sıralı numaralandırma (`01`, `02`…) ile saf CSS
   * `:hover`/`:focus-within` iç dolgu efekti eklendi (`V9.16.0`). */
  /* [V9.16.0 -> V9.17.0] `kamusal-dosyalar.html` listelemesi referans "Dosya Masası" (`.toc-rail`)
   * görsel diline uyumlu dikey öncelikli çoklu sütun düzenine (`column-count` + `break-inside: avoid`),
   * sol sıra numarası (`.dossier-order-badge`) WCAG uyumlu renk parlamasına ve hızlı/GPU-dostu
   * saf CSS giriş animasyonuna (`@keyframes kpmDossierDeskSettle`) geçirildi (`V9.17.0`). */
  /* [V9.17.0 -> V9.18.0] Tüm kamusal dosya yüzeylerinde (`index.html`, `kamusal-dosyalar.html`,
   * `<dosya-slug>.html`) sıfır dolgulu (`01`, `02`...) numaralama yerine `formatDossierOrderNumber`
   * ile yalın doğal sayı (`1`, `2`...) numaralamasına geçildi; `kamusal-dosyalar.html`
   * arşivi ise `resolveDossierColumnCounts` (`DOSSIER_COLUMN_ITEM_THRESHOLD = 5`) ve CSS3 `:has()`
   * değişkenleriyle az sayıda öğede yatay dağılmayı önleyen eşikli dikey çoklu sütun akışına geçirildi (`V9.18.0`). */
  /* [V9.18.0 -> V9.19.0] Ortam-bağımsız genel dahili sayfa referans sistemi (`page-ref-resolver.js`,
   * `page-ref-picker.js`, `127.0.0.1`/`localhost`/alan-adı normalizasyonu ve satır-içi güvenli linkler),
   * Kamusal Dosyalara Cloudflare Cache güvenli CRC-32 içerik-hash'li şeffaf PDF Kaynakça arşivi
   * (`pdfDocuments[]`, `DigitalDocument` Microdata) ve %100 Zero-JS "Çözüm Önerileri ve İyileştirme
   * Hedefi" odak bileşeni (`.solution-hub`) yeniden tasarımı eklendi (`V9.19.0`). */
  /* [V9.19.0 -> V9.20.0] `kamusal-dosyalar.html` giriş açıklaması sadeleştirildi, çözüm kartlarındaki
   * tekrarlı "İyileştirme Hedefi N" etiketleri ve ölü `.solution-step-kicker` CSS kuralı kaldırıldı,
   * "Bağlantılı Ekosistem" varsayılan olarak devre dışı (`false`) ayarlandı, `iletisim.html` için
   * varsayılan kapalı `contact.phoneEnabled` anahtarı eklendi ve telefon numarası `+90 500 000 00 00`
   * olarak güncellendi (`V9.20.0`). */
  /* [V9.20.0 -> V9.21.0] Kamusal Dosyalar "Dosya Kapsamı" bölümüne çoklu görsel ekleme,
   * alt metni/açıklama/tarih/kaynak yönetimi (`scopeImages[]`, `tabs/dossier-scope-media.js`),
   * içerik-hash'li `assets/<slug>-kapsam-<n>-<hash8>.<ext>` dışa aktarımı, saf HTML5/CSS3
   * `:target` büyütme incelemesi ve `ImageObject` Microdata entegrasyonu eklendi (`V9.21.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.21.0] -> [DÜZELTİLEN SÜRÜM: V9.21.1]
   * [HATA NEDENİ] Editör canlı önizleme çerçevesinde (srcdoc) Dosya Kapsamı görseline tıklandığında
   * #kapsam-buyut-* bağlantısında ev.preventDefault() atlandığı için Editör.html yeniden yükleniyordu.
   * [ÇÖZÜM VE ÖNLEM] Önizleme köprüsünde tüm fragman tıklamaları yakalanıp lightbox display geçişiyle
   * açılıp kapatıldı; statik sitedeki Zero-JS CSS3 :target davranışı değişmedi (V9.21.1). */
  /* [V9.21.1 -> V9.22.0] Kamusal Dosyalarda isimlendirilmiş görsel yükleme (`scopeImages[].name`),
   * çakışma önlemeli yeniden adlandırma, tek tık kopyalama/metne ekleme ve `#görsel-ismi#`
   * belirteciyle metin içi `<figure>` yerleştirme (`js/generator/inline-image-resolver.js`),
   * tekrar önleme ve geriye dönük uyumlu sabit galeri davranışı eklendi (`V9.22.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.22.0] -> [DÜZELTİLEN SÜRÜM: V9.22.1]
   * [HATA NEDENİ] Görselli bir kamusal dosyada yönetici özeti (`summary`) düzenlenirken her tuşta
   * tam state derin klonu + senkron `localStorage.setItem`, gereksiz özet kartı `innerHTML` yenilemesi
   * ve `60 ms` sonunda 3+ MB `iframe.srcdoc` yıkımı/görsel yeniden decode işlemi editörü hantallaştırıyordu.
   * [ÇÖZÜM VE ÖNLEM] `autosave.js` üzerinde sıfır-klon güvenli serileştirme + 400 ms debounce + yaşam döngüsü
   * flush, `record-summary.js` üzerinde imza tabanlı DOM önbelleği, `inline-image-resolver.js` üzerinde tek
   * `escapeHtml(src)` geçişi ve yalnız editör önizleme köprüsünde `kpm-preview-patch` `postMessage` hızlı yolu
   * eklendi (Zero-JS statik site çıktısı etkilenmedi, `V9.22.1`). */
  /* [V9.22.1 -> V9.23.0] Kamusal dosyalarda "Çözüm Önerileri ve İyileştirme Hedefi" bölümünü
   * dosya bazında yıkıcı olmayan biçimde devre dışı bırakıp yeniden etkinleştirmeye olanak tanıyan
   * `dossiers[].solutionSectionEnabled` bayrağı (varsayılan ve geriye dönük uyumlu `undefined` -> `true`),
   * erişilebilir editör anahtarı (`toggleDossierSolutionSection`, `<fieldset disabled>`), koşullu Zero-JS
   * `#cozum-ve-ilerleme` çıktısı ve `inline-image-resolver`/`page-ref-resolver`/`dossier-scope-media`
   * tutarlılık kontrolleri eklendi (`V9.23.0`). */
  /* [V9.23.0 -> V9.23.1] Anasayfa (`index.html`) dizin bölümü başlığı (`#dosya-dizini-baslik`)
   * vatandaş odaklı yalın dile ve yerel mahalle bağlamına uyarlanarak "Mahalle Dosyaları Dizini"
   * olarak güncellendi; iç sayfa referans seçicisindeki çapa etiketi (`page-ref-resolver.js`) ve
   * üretilmiş `son-hal/index.html` çıktısı eşitlendi (`V9.23.1`). */
  /* [V9.23.1 -> V9.24.0] Kamusal dosyalarda "Harekete Geçelim!" yüksek enerjili kırmızı CTA
   * adacığı varsayılanlaştırıldı; editör Etkinlikler "Eylem Adımları" kutucuğu büyütüldü;
   * yıldızlı kalın metin (`**...**` ve `*...*` -> `<strong>`) ayrıştırıcısı canlı önizleme ve
   * Zero-JS çıktıya eklendi; ortak dilekçe başvuruları için 4 hazır dilekçe çapası ve bağımsız
   * Zero-JS `hazir-dilekce-*.html` alt sayfa altyapısı kuruldu; "İlgili Kurumlardan Gönderim
   * Yönlendirmesi" hazır dilekçe alt sayfalarının en altına taşındı; "İlgili sayfa bağlantısı"
   * öne çıkarılıp büyütüldü ve ortak dilekçe sayfasındaki "Yerel Kapsam, Katılım İlkeleri ve
   * Bağlı Kalıcı Kent Dosyası" adacığı tamamen kaldırıldı (`V9.24.0`). */
  /* [V9.24.0 -> V9.25.0] Ortak dilekçe / etkinlik sayfalarında "Nasıl Katılabilirsiniz? — Eylem
   * Adımları" başlığı "Önemli Noktalar" olarak güncellendi; `#hazir-dilekceler` altındaki
   * gereksiz `.petition-anchors-lead` açıklaması, yetim `<div>` kapsayıcısı ve CSS kuralı
   * kaldırıldı; kopyalanabilir hazır dilekçe kutularında (`hazir-dilekce-*.html`) editörde
   * `*metin*` olarak yazılan kısımların Zero-JS `<strong>` ile kalın görünüp panoya yıldızsız
   * ve satır sonları korunmuş düz metin olarak kopyalanması (`formatPetitionDraftHtml`) eklendi (`V9.25.0`). */
  /* [V9.25.0 -> V9.26.0] Hazır dilekçe alt sayfalarına (`hazir-dilekce-*.html`) kopyalanabilir
   * dilekçe adacığının dışına ve hemen altına konumlanan Zero-JS karakter sayacı
   * (`.petition-char-meta`), editörde canlı karakter sayımı ve `>= 3000` karakter eşiğinde
   * (`PETITION_CIMER_CHAR_LIMIT = 3000`) "İlgili Kurumlardan Gönderim Yönlendirmesi"
   * bölümünden CİMER seçeneğinin veri kaybı olmadan derleme anında çıkarılması eklendi (`V9.26.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.26.0] -> [DÜZELTİLEN SÜRÜM: V9.26.1]
   * [HATA NEDENİ] CİMER 3000 karakteri kabul edip yalnızca 3000 karakter üstünü (`> 3000`, 3001+) kabul etmediği halde eşik koşulu `>= 3000` olarak yazıldığı için tam 3000 karakterde CİMER yönlendirmesi gizleniyordu.
   * [ÇÖZÜM VE ÖNLEM] `shouldExcludeCimerChannel` koşulu `count > 3000` olarak düzeltildi; 0–3000 karakter görünür, 3001+ karakterde CİMER derleme anında çıkarılır (`V9.26.1`). */
  /* [V9.26.1 -> V9.26.2] Hazır dilekçe alt sayfalarında 3000 karakter üzeri (3001+)
   * metinlerde ziyaretçiye gösterilen `.petition-char-meta-note` CİMER açıklaması
   * "CİMER sistemi maksimum 3000 karakter uzunluğundaki başvurulara izin verdiği için
   * bu başvuru CİMER'den gönderilemez." olarak güncellendi (`V9.26.2`). */
  /* [V9.26.2 -> V9.26.3] Hazır dilekçe alt sayfalarındaki ziyaretçi `.petition-char-meta-note`
   * CİMER açıklama notu ile kullanılmayan CSS kuralları kaldırılarak yalnızca yalın
   * `Dilekçe uzunluğu: X karakter` bilgisi bırakıldı (`> 3000` CİMER filtresi korundu, `V9.26.3`). */
  /* [V9.26.3 -> V9.27.0] Hazır dilekçe alt sayfalarına (`hazir-dilekce-*.html`) tekil semantik
   * `<pre itemprop="articleBody">` üzerinde içerik tekrarı olmadan çalışan Zero-JS (HTML5 `<input type="radio">`
   * + CSS3 `:checked ~` + `user-select`) Tamamını Seç / Bölüm-Paragraf Seç / Serbest Kısmi Seçim
   * kipleri (`formatPetitionDraftBlocksHtml`, `.petition-copy-workspace`), UI `user-select: none`
   * izolasyonu ve `@media print` baskı temizliği eklendi (`V9.27.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.27.0] -> [DÜZELTİLEN SÜRÜM: V9.27.1]
   * [HATA NEDENİ] Hazır dilekçe alt sayfalarındaki `.petition-copy-guides`/`.petition-copy-hint`
   * açıklamaları `user-select: none` yüzünden serbestçe seçilemiyor, "Tamamını Seç" ve "Bölüm / Paragraf Seç"
   * yönlendirme metinleri uzun tekrarlı ön ekler taşıyor ve yerel HTTP editör önizlemesinde (`about:srcdoc`)
   * satır içi `<style>` Firefox DevTools'ta boş `Source Map URL` kaynaklı `URL constructor` hatası üretiyordu.
   * [ÇÖZÜM VE ÖNLEM] Kip açıklamaları `user-select: text` ile serbest seçime açıldı, iki açıklama metni
   * yalın yurttaş diline birebir sadeleştirildi ve yerel HTTP sunucusunda önizleme CSS'i `/api/preview/site.css`
   * üzerinden `<link rel="stylesheet">` ile yüklendi (`V9.27.1`). */
  /* [V9.27.1 -> V9.28.0] Hazır dilekçe alt sayfalarında "Tamamını Seç" kipinde dilekçe kutusunun üzerine
   * gelindiğinde (`:hover`) veya klavye ile odaklanıldığında (`:focus-visible`), "Bölüm / Paragraf Seç"
   * kipindekiyle birebir aynı açık kırmızı kaplama (`--accent-primary-soft`) tüm `.petition-draft-block`
   * metin bloklarına saf CSS3 ile uygulandı (`V9.28.0`). */
  /* [V9.28.0 -> V9.28.1] Hazır dilekçe alt sayfalarında "Serbest Kısmi Seçim" yönlendirme paragrafındaki
   * tekrarlı `Serbest Kısmi Seçim:` ön eki kaldırılarak diğer iki kip açıklamasıyla yalın biçimde eşitlendi (`V9.28.1`). */
  /* [V9.28.1 -> V9.28.2] Hazır dilekçe alt sayfalarında "Serbest Kısmi Seçim" yönlendirme metni
   * `istediğiniz bölgeyi` ifadesiyle sadeleştirildi (`V9.28.2`). */
  /* [V9.28.2 -> V9.29.0] Ortak dilekçe özet kartı ve editör rozetleri için tek doğruluk kaynaklı
   * `summarizeEffectivePetitionChannels` eklendi (tüm hazır dilekçelerde CİMER gizliyse kurum kanalı
   * sayısına CİMER eklenmez, boş/gizli durumlarda tutarsız metin veya `NaN` üretilmez); halka açılış
   * öncesi SEO sıra sayısı/kısaltma meta açıklama koruması, kelime-sınırı kart özet kısaltması,
   * Zero-JS `404.html` + Nginx `error_page 404` desteği, mobil `scroll-margin-top` tamamlaması ve
   * editör seçici/yer-tutucu/URL doğrulama güvenlik sertleştirmeleri uygulandı (`V9.29.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.29.0] -> [DÜZELTİLEN SÜRÜM: V9.29.1]
   * [HATA NEDENİ] Canlı kurulum sırasında yaşanan 8 pratik sürtünme (Cloudflare yeni Zone policy token arayüzü, `sshUser` `yayinci`->`root` değişim yolu, eksik web kökünde `rsync kod 11`, sunucuda `deploy/debian13/*` eksikliği ve Debian 13 `nginx-512mb.conf` `"directive is duplicate"` çakışması, `cloudflared` `<TUNEL_UUID>` ve DNS `code: 1003`, Cloudflare `Email Address Obfuscation` Zero-JS `iletisim.html` kırılması, `Always Use HTTPS` + Nginx `return 301` döngü uyarısı, GitHub PAT `without 'workflow' scope` + `tab-publish.js` gizlenen `g.message` + Linguist dil çubuğu) kılavuzlarda/şablonda/yayın sekmesinde eksikti.
   * [ÇÖZÜM VE ÖNLEM] `publish-guide-content.js`, `secrets-guide-content.js`, `tab-publish.js` ve `deploy/debian13/nginx-512mb.conf` bu 8 sürtünmeyi tamamen giderecek şekilde güncellendi (`V9.29.1`). */
  /* [V9.29.1 -> V9.30.0] Hazır dilekçe alt sayfalarına (`hazir-dilekce-*.html`) izole
   * `js/generator/petition-warning.js` modülü ile seçim kipi açıklamasının hemen altında
   * konumlanan, `user-select: none` korumalı ve yüksek kontrastlı "OPSİYONEL KİŞİSEL DENEYİM"
   * kalıcı uyarı kutusu (`.petition-personal-warning`) ile dilekçeye odaklanma/tıklama/seçim
   * kipi etkileşiminde sıfır JS ve sıfır CLS ile beliren saf CSS3 hatırlatma kutucuğu
   * (`.petition-copy-reminder` + `.petition-reminder-dismiss`) eklendi (`V9.30.0`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.30.0] -> [DÜZELTİLEN SÜRÜM: V9.30.1]
   * [HATA NEDENİ] Hazır dilekçe sayfalarındaki kalıcı uyarı kutusu (`.petition-personal-warning`) ve
   * Zero-JS etkileşimli hatırlatma kutucuğu (`.petition-copy-reminder`) `user-select: none` ve gövde
   * `pointer-events: none` kuralları nedeniyle ziyaretçilerin kutucuk içindeki uyarı metinlerini
   * seçmesine izin vermiyordu; ayrıca ilk cümlede "doldurmayı" yerine "düzenlemeyi" ifadesi istendi.
   * [ÇÖZÜM VE ÖNLEM] Uyarı metni "kısmını düzenlemeyi unutmayın!" olarak güncellendi; her iki uyarı
   * kutusunun metinleri `user-select: text` ile seçilebilir hâle getirildi ve `.petition-copy-reminder`
   * görünürken `pointer-events: auto` + `tabindex="-1"` (`:focus`/`:focus-within`) ile seçim boyunca açık
   * tutulacak şekilde güncellendi (`V9.30.1`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.30.1] -> [DÜZELTİLEN SÜRÜM: V9.30.2]
   * [HATA NEDENİ] `.petition-reminder-dismiss` gizli onay kutusu `.sr-only` üzerinden `position: absolute`
   * alarak uzun `<pre class="petition-draft-box">` kutusunun en alt kenarında konumlandığından, ziyaretçi
   * sayfanın üstündeyken sağ alttaki kutucuğun `Kapat ×` düğmesine bastığında tarayıcı odaklanan onay
   * kutusunu görünür alana kaydırarak sayfayı en aşağıya atıyordu.
   * [ÇÖZÜM VE ÖNLEM] `.petition-reminder-dismiss` öğesine `position: fixed; right: 24px; bottom: 24px;`
   * uygulanarak her kaydırma konumunda mevcut görünür pencere içinde kalması ve kutucuk kapatıldığında
   * sayfa kaydırma konumunun 0 px değişmesi sağlandı (`V9.30.2`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.30.2] -> [DÜZELTİLEN SÜRÜM: V9.30.3]
   * [HATA NEDENİ] Dışa aktarılan statik HTML sayfaları `<link rel="stylesheet" href="assets/site.css">`
   * şeklinde sürümsüz yol kullanırken canlı Nginx `/assets/` konumunda `Cache-Control: public, max-age=86400, immutable`
   * döndürdüğünden, siteyi son 24 saatte ziyaret etmiş kullanıcıların tarayıcı disk önbelleği Cloudflare
   * temizlense bile eski CSS dosyasını kullanmaya devam ediyordu (yalnız gizli sekmede güncel CSS geliyordu).
   * [ÇÖZÜM VE ÖNLEM] `live-site-shell.js` (`computeStaticAssetHash8`) ve `compiler.js` üzerinden tüm dışa
   * aktarılan HTML sayfalarına içerik-hash'li `assets/site.css?v=<hash8>` bağlantısı eklendi (`V9.30.3`). */
  /* [V9.30.3 -> V9.30.4] Hazır dilekçe alt sayfalarında "Serbest Kısmi Seçim" yönlendirme
   * açıklaması "Dilekçe metni içinde istediğiniz bölgeyi serbestçe seçip kopyalayın." olarak
   * sadeleştirildi (`V9.30.4`). */
  /* [TESPİT EDİLEN SÜRÜM: V9.30.4] -> [DÜZELTİLEN SÜRÜM: V9.30.5]
   * [HATA NEDENİ] Hazır dilekçe alt sayfalarında "Tamamını Seç" kipindeki `user-select: all`,
   * `pointer-events: none` ve `:hover` açık kırmızı kaplama kuralları cihaz yeteneği ayrımı
   * olmadan uygulandığı için Android ve mobil/dokunmatik cihazlarda kaydırma sırasında dilekçe
   * metni istenmeden tamamen seçilip renkleniyordu.
   * [ÇÖZÜM VE ÖNLEM] `live-site-shell.js` içinde "Tamamını Seç" otomatik seçimi ve vurgusu
   * saf CSS3 `@media (hover: hover) and (pointer: fine)` kapsamına alındı; `@media (hover: none),
   * (pointer: coarse)` dokunmatik ortamlarda `user-select: text`, `pointer-events: auto`, şeffaf
   * tap-highlight ve renksiz arka planla tamamen devre dışı bırakıldı (`V9.30.5`). */
  /* [V9.30.5 -> V9.31.0] Hazır dilekçe alt sayfalarındaki (`hazir-dilekce-*.html`) eski otomatik
   * "Tamamını Seç" (sol tıkta `user-select: all` + kırmızı kaplama) ile ayrı "Serbest Kısmi Seçim"
   * seçeneği ve ölü CSS/HTML kuralları tamamen temizlendi. Varsayılan kip **"Serbest Seçim"** olarak
   * yeniden tasarlandı; `buildPetitionFreeSelectGuideHtml()` ile Zero-JS saf HTML5+CSS3 ortamında
   * kullanıcının kendi işletim sistemi/tarayıcısındaki yerel "Tümünü Seç / Hepsini Seç" özelliğini
   * teşvik eden, sol tıkta otomatik seçim yapmayan ve metin üzerinde boyama üretmeyen yapı eklendi
   * ("Bölüm / Paragraf Seç" korundu, `V9.31.0`). */
  /* [V9.31.0 -> V9.31.1] Hazır dilekçe alt sayfalarında "Serbest Seçim" kipi aktifken `@media screen`
   * altında saf CSS3 `body:has(.petition-mode-radio--free-select:checked)` ile dilekçe kutusu
   * (`<pre class="petition-draft-box">`) dışındaki tüm sayfa öğelerine (ipuçları ve uyarı kutuları dâhil)
   * `user-select: none` uygulanarak OS/tarayıcı `Ctrl+A` / `⌘+A` / mobil "Tümünü seç" eyleminin yalnızca
   * dilekçe metnini seçmesi sağlandı; ayrıca `petition-warning.js` metnindeki tekrarlı "dilekçeden"
   * sözcüğü kaldırıldı (`V9.31.1`). */
  /* [V9.31.1 -> V9.31.2] "Serbest Seçim" altındaki Masaüstü ve Mobil / Dokunmatik ipucu listesi ile
   * ölü `.petition-os-select-tips` CSS kuralları temizlendi. `@media screen` `body:has(...)` seçicisi
   * hem **Serbest Seçim** hem **Bölüm / Paragraf Seç** kiplerine genişletilerek sayfa çerçevesi ve yüzen
   * hatırlatma kutucuğu `user-select: none`, açıklama metni (`.petition-copy-guides`/`.petition-copy-hint`)
   * ve "Göndermeden Önce Dikkat" uyarısı (`.petition-personal-warning`) ise normal `user-select: text`
   * olarak bırakıldı (`V9.31.2`). */
  /* [V9.31.2 -> V9.31.3] Dilekçe kutusu (`<pre class="petition-draft-box">`) odaklandığında,
   * tıklandığında veya fare üzerindeyken (`:focus`, `:focus-within`, `:active`, `:hover`) açıklama
   * metni (`.petition-copy-guides`) ve "Göndermeden Önce Dikkat" kutusu (`.petition-personal-warning`)
   * `:not(:hover)` koşuluyla geçici olarak `user-select: none` yapılır; böylece dilekçede `Ctrl+A` /
   * `⌘+A` / sağ tık "Tümünü Seç" / mobil uzun basma yalnız dilekçe metnini alırken, bu iki kutu
   * normalde ve fare üzerine geldiğinde serbestçe seçilebilir kalır (`V9.31.3`). */
  /* [V9.31.3 -> V9.31.4] Sürekli `body` `user-select: none` kuralı kaldırılarak sayfanın tamamı
   * (üst menü, kenar çubuğu, başlık, açıklama, uyarılar, kurum kartları ve alt bilgi) normalde
   * serbestçe seçilebilir yapıldı. Yalnızca dilekçe kutusu (`<pre class="petition-draft-box">`)
   * aktifken (`:focus`, `:focus-within`, `:active`, `:hover`) kutu dışındaki alanlar `:not(:hover)`
   * güvencesiyle geçici olarak `user-select: none` olur; böylece dilekçede `Ctrl+A` / `⌘+A` / sağ tık
   * "Tümünü Seç" yalnızca dilekçe metnini seçerken fare başka bir öğeye geçtiğinde seçim anında açılır (`V9.31.4`). */
  /* [V9.31.4 -> V9.32.0] Hazır dilekçe alt sayfalarındaki "Seçim kipi" araç çubuğu, radyo girdileri
   * ve tüm kip seçenekleri (`Serbest Seçim`, `Bölüm / Paragraf Seç`) tamamen kaldırıldı. Serbest
   * seçim, boyamasız görünüm ve odak-duyarlı ada izolasyonu varsayılan hazır dilekçe kuralı yapıldı (`V9.32.0`). */
  /* [V9.32.0 -> V9.32.1] Hazır dilekçe alt sayfalarındaki `.petition-copy-guide` metni
   * "Bu kutudaki dilekçe metninin tamamını hızlıca almak için tarayıcınızın yerel Tümünü Seç özelliğini kullanın."
   * olarak sadeleştirildi (`V9.32.1`). */
  /* [V9.32.2 -> V9.33.0] Etkinlikler sekmesindeki Ortak Dilekçe Başvurusu sayfalarına
   * tek tuşla yeni hazır dilekçe ekleme (`+ Yeni Dilekçe Ekle` hızlı/üst/alt eylem tuşları),
   * çakışmasız veri fabrikası (`createReadyPetitionDraft`), yeni eklenen dilekçenin otomatik
   * açılması/görünür alana kaydırılması/odaklanması (`expandedReadyPetitionId`), hazır dilekçe
   * yukarı/aşağı sıralama (`moveReadyPetitionDraft`), canlı başlık/slug DOM senkronizasyonu ve
   * isteğe bağlı alt sayfa SEO alanları eklendi (`V9.33.0`). */
  /* [V9.34.6 -> V9.35.0] Hakkında sayfasındaki harici bağlantılar (`sosyalliberal.org.tr` ve
   * `salihberatyercel.info.tr`) tekil `about.ecosystemEnabled` kilidinden ayrılarak bağımsız
   * `about.relatedSites.enabled` ve `about.personalBio.enabled` (varsayılan `false`) anahtarlarına
   * geçirildi; 4 kombinasyonlu önizleme/statik çıktı, tekil kart `.ecosystem-grid.is-single` düzeni
   * ve bağımsız Microdata `sameAs` üretimi eklendi (`V9.35.0`). */
  // Aktif editör sürümü ve tarayıcı kalıcılık sabitleri
  KS.config = {
    EDITOR_VERSION: 'V9.35.0',
    NEWS_SUMMARY_MAX_LENGTH: 300,
    PETITION_CIMER_CHAR_LIMIT: 3000,
    STORAGE_KEY: 'karapurcek_mahallesi_cms_v1',
    FS_IDB_NAME: 'karapurcek_editor_fs_v1',
    FS_IDB_STORE: 'handles',
    IDB_SNAPSHOTS_STORE: 'snapshots',
    FS_DIR_IDB_KEY: 'saves_directory_handle',
    FS_SON_HAL_DIR_IDB_KEY: 'son_hal_directory_handle',
    SAVES_DIR_NAME: 'kayıtlar',
    SON_HAL_DIR_NAME: 'son-hal',
    supportsDirectoryPicker: (typeof global.showDirectoryPicker === 'function')
  };

  // Çalışma zamanı kullanıcı arayüzü durumu
  KS.ui = {
    activeTab: 'tab-dossiers',
    currentPreviewPage: 'dosya-masasi',
    currentPreviewAnchor: '',
    currentViewport: 'desktop',
    expandedDossierId: null,
    expandedActivityId: null,
    expandedReadyPetitionId: null,
    expandedNewsId: null,
    pendingConfirmCallback: null,
    publishMode: 'release',
    syncScope: 'all',
    publicConfigPanelOpen: false
  };

  // Otomatik kayıt, kayıtlar/ ve son-hal/ klasör bağlantıları ile yerel sunucu API durumu
  KS.persistence = {
    savesDirHandle: null,
    savesDirPermissionGranted: false,
    serverSavesAvailable: null,
    sonHalDirHandle: null,
    sonHalDirPermissionGranted: false,
    serverSonHalAvailable: null,
    lastSonHalExport: null,
    publishStatus: null,
    automationConfigStatus: null,
    lastPublishResult: null,
    cloudflareStatus: null,
    lastCloudflarePurge: null,
    githubSyncStatus: null,
    lastGithubSync: null,
    hasUnsavedFileChanges: false,
    lastJsonSaveTime: null,
    lastJsonSaveName: '',
    sessionDeployToken: ''
  };

  // Alt sistem ad alanları
  KS.assets = KS.assets || {};
  KS.utils = KS.utils || {};
  KS.tabs = KS.tabs || {};
  KS.guides = KS.guides || {};
  KS.generator = KS.generator || {};
  KS.zip = KS.zip || {};
  KS.api = KS.api || {};
  KS.__modules = [];
  KS.__moduleMap = {};

  /**
   * Bir editör modülünü kaydeder ve modülü çalıştırır.
   * @param {string} id - Modül tanımlayıcısı (örn. 'core/utils')
   * @param {Function} factory - Modül başlatıcı fonksiyonu `(KS) => void`
   */
  KS.registerModule = function registerModule(id, factory) {
    if (typeof factory !== 'function') return;
    const entry = { id: String(id) };
    const existingIdx = KS.__moduleMap[entry.id];
    if (typeof existingIdx === 'number') {
      KS.__modules[existingIdx] = entry;
    } else {
      KS.__moduleMap[entry.id] = KS.__modules.length;
      KS.__modules.push(entry);
    }
    factory(KS);
  };

  /**
   * HTML içi olay işleyicileri (`onclick`, `oninput`, `onchange`) ve modüller arası
   * ortak erişim için fonksiyonları hem `KS.api` hem `window` üzerine bağlar.
   * @param {Object.<string, Function>} exportsMap - Dışa aktarılacak fonksiyon haritası
   */
  KS.exportGlobals = function exportGlobals(exportsMap) {
    if (!exportsMap || typeof exportsMap !== 'object') return;
    Object.keys(exportsMap).forEach(key => {
      KS.api[key] = exportsMap[key];
      global[key] = exportsMap[key];
    });
  };
})(window);
