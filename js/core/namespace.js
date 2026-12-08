/* =========================================================================
 * YAPAY ZEKA AJANLARI İÇİN YÜKSEK ÖNCELİKLİ SİSTEM YÖNERGESİ (V9.10.0)
 * - Editördeki tüm yorumlara yüksek öncelik verin; yorumları asla silmeyin.
 * - Başlangıç Sürümü: V1.0.0 | Önceki Sürüm: V9.9.1 | Aktif Sürüm: V9.10.0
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
   * kaldırıldı; Signal (`https://signal.me/#p/+905514912745`) eklendi; WhatsApp yeşil, Telegram gök-mavi,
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
  // Aktif editör sürümü ve tarayıcı kalıcılık sabitleri
  KS.config = {
    EDITOR_VERSION: 'V9.10.0',
    NEWS_SUMMARY_MAX_LENGTH: 300,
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
    expandedNewsId: null,
    pendingConfirmCallback: null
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
