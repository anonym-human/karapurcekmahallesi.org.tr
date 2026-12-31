# karapurcekmahallesi.org.tr
Seküler ve demokratik sosyal liberal değerler ekseninde; şeffaflık, doğrulanabilir veri ve kamusal hesap verebilirlik ilkesiyle Karapürçek Mahallesi’nin temel kent sorunlarını kalıcı dosyalar halinde izleyen bağımsız yerel platform web sitesinin kaynak kodları.

---

## Proje Hakkında

Bu açık kaynak depo; **Ankara ili, Altındağ ilçesi, Karapürçek Mahallesi** için geliştirilen modüler statik site üretici editörü ile bu editörün ürettiği **%100 Zero-JS (saf HTML5 + CSS3)** statik web sitesini (`son-hal/`) barındırır.

- **Canlı Adres:** `https://karapurcekmahallesi.org.tr`
- **Açık Kaynak Depo:** `https://github.com/anonym-human/karapurcekmahallesi.org.tr`
- **Lisans:** [GNU General Public License v3.0 (GPL-3.0)](LICENSE)
- **Statik Çıktı İlkesi:** Üretilen statik sitede (`son-hal/`) sıfır JavaScript, sıfır izleyici (tracker), sıfır harici CDN bağımlılığı ve tam Schema.org HTML5 Microdata yerel SEO bulunur.

## Temel Bileşenler

- `Editör.html`, `css/`, `js/`: Yalnızca düzenleme ortamında çalışan yerel statik site üretici editör arayüzü (10 sekme — **"Hassas Bilgiler"** güvenli enjeksiyon sayfası ve kutucuk temin kılavuzu dâhil).
- `son-hal/`: Dışa aktarılan saf HTML5 + CSS3 çok sayfalı statik site (`index.html`, `kamusal-dosyalar.html`, `yurttas-etkinlikleri.html`, `haberler.html`, `hakkinda.html`, `iletisim.html`, kalıcı dosya/aktivite/haber sayfaları, `sitemap.xml`, `robots.txt`).
- `otomasyon-ayarlari.json` & `automation_config.py`: GitHub ile senkronize edilen hassas olmayan (`public`) otomasyon yapılandırması ve `.gitignore` + `0600` korumalı yerel gizli katmanı (`otomasyon-ayarlari.yerel.json`) birleştirip arındıran, ayrıca editörün **"Hassas Bilgiler"** sayfasından gelen değerleri doğrulayarak atomik enjekte eden fail-closed yapılandırma motoru.
- `baslat.py`: Yalnızca Python standart kütüphanesiyle çalışan yerel editör sunucusu (`/api/saves`, `/api/export-son-hal`, `/api/automation-config/*` [`/status`, `/init`, `/sync`, `/inject`], `/api/publish`, `/api/cloudflare/*`, `/api/github-sync/*`).
- `publish_pipeline.py`: Editördeki tek tık **Yayınla** düğmesi ve CLI (`--dry-run` destekli) için Yapılandırma/Sızıntı Kapısı → Zero-JS derleme → otomatik sunucu dağıtımı → Cloudflare Purge → otomatik sürüm numaralı (`VX.Y.Z — <özet>`) GitHub gönderim hattı.
- `yayinla.sh`: Tek komutla yapılandırma güvenlik kapısı → Zero-JS doğrulama → sunucu `rsync` aktarımı → Cloudflare `Purge Everything` → sürüm numaralı otomatik GitHub senkronizasyonu yürütür.
- `github_sync.py` + `github_repo_bridge.py` + `sync_security.py` + `changelog_manager.py`: `project` modunda tek kaynak kök `.git` (geçici `GIT_INDEX_FILE` + `reset --soft` kirli çalışma ağacı/index izolasyonu, ortak uzak-öncelikli checkpoint, erişilebilir tüm annotated `vX.Y.Z` etiket push'u, tek `git cat-file --batch` taraması, 5 koruyucu Git ayarı, zarif geri dönüşlü SSH imzalama ve `--sync-repo-protection`), Debian 13 `static-site` modunda izole çalışma dizini ve `DEGISIKLIKLER.md` (100 KB rotasyon + `release-notes` ayrıştırıcısı).
- `.githooks/`, `.gitattributes`, `.github/workflows/{ci,release}.yml`, `SECURITY.md`, `CONTRIBUTING.md`: Sabit yerel yolsuz taşınabilir `pre-commit`/`commit-msg`/`pre-push` (tam commit aralığı blob + mesaj) güvenlik kancaları, SHA-sabitli sıfır bağımlılıklı CI + 4 SSoT sürüm çapası denetimi, `v*.*.*` etiketinden otomatik idempotent GitHub Release ve GPL-3.0 açık kaynak yönetişim belgeleri.
- `deploy/debian13/`: 512 MB RAM Debian 13 (Rock Pi S D4) sunucuları için Nginx, `cloudflared` ve `systemd` (`site-github-sync@.path`/`.service`) şablonları.
- `contract.md`: Projenin bağlayıcı mimari sözleşmesi (Single Source of Truth).

## Hızlı Başlangıç

```bash
# 1. Taşınabilir Git güvenlik kancalarını (.githooks/), 5 koruyucu Git ayarını ve uygun SSH imzalamayı etkinleştir
python3 github_repo_bridge.py --install-hooks

# 2. Yerel editör sunucusunu başlatır (ek bağımlılık gerektirmez; otomasyon-ayarlari.yerel.json yoksa 0600 ile oluşturur)
python3 baslat.py

# 3. 4 SSoT sürüm çapası, otomasyon yapılandırması, fail-closed sızıntı kapısı ve değişiklik günlüğünü doğrula
python3 publish_pipeline.py --verify-versions
python3 automation_config.py --validate
python3 github_sync.py --audit-security
python3 changelog_manager.py verify

# 4. Canlı sunucuya ve GitHub'a dokunmadan uçtan uca deneme (dry-run) doğrulaması
python3 publish_pipeline.py --dry-run
```

## Hafif Dal, Atomik Commit, Etiketleme ve CI Politikası

- **Ana Dal (`main`):** Her zaman temiz, güvenlik kapısından geçmiş ve yayınlanabilir durumdadır. Editördeki tek tık **Yayınla** akışı doğrudan `main` üzerinde manuel terminal angaryası olmadan çalışır.
- **Kısa Ömürlü Çalışma Dalları:** Geliştirme ve bakım işleri `feat/<kisa-ad>`, `fix/<kisa-ad>` veya `chore/<kisa-ad>` dallarında yürütülüp doğrulandıktan sonra `main` dalına temiz biçimde birleştirilir ve çalışma dalı silinir.
- **Atomik Commit ve Semantik Etiketler (`vX.Y.Z`):** Her `CHG-XXXXXX` / mantıksal değişiklik tek atomik commit olarak işlenir; yayın push'u başarıyla tamamlandığında açıklamalı semantik etiket (`vX.Y.Z`) otomatik oluşturulup gönderilir (`--no-tag` ile kapatılabilir; push hatasında yerel etiket/commit güvenle geri alınır).
- **Sıfır Bağımlılıklı CI (`.github/workflows/ci.yml`):** Her `push` ve `pull_request` işleminde tüm Python dosyalarının sözdizimi (`py_compile`), fail-closed yapılandırma/güvenlik denetimi, `DEGISIKLIKLER.md` bütünlüğü, `son-hal/` %100 Zero-JS kuralı, `.gitattributes`/`.githooks/` taşınabilirliği ve GNU GPL v3.0 `LICENSE` doğrulaması otomatik çalışır.

## Güvenli Otomasyon Yapılandırması ve Tek Tık "Yayınla"

1. **Katmanlı ve Sızıntısız Yapılandırma + "Hassas Bilgiler" Sayfası:** Hassas olmayan tüm otomasyon ayarları (`public`) GitHub'da takip edilen `otomasyon-ayarlari.json` dosyasında tutulur; bu dosyanın `sensitive` bölümü daima boş (`""`) kalır. Gizli erişim bilgileri (`sensitive.githubSync.*`, `sensitive.cloudflare.*`, `sensitive.serverDeploy.*`) editörün sol panelindeki **"Hassas Bilgiler"** sayfasından maskeli alanlara girilip **"Bilgileri enjekte et"** düğmesiyle (mevcut ayarları bozmadan, atomik JSON kaçışıyla) doğrudan `.gitignore` ve `0600` korumalı **`otomasyon-ayarlari.yerel.json`** dosyasına enjekte edilir. Her alanın ne işe yaradığı ve nereden adım adım alınacağı aynı sayfadaki tıklanabilir **Hassas Bilgiler Kılavuzu** kutucuğunda (ve her alanın yanındaki **Nasıl temin edilir?** düğmesinde) yer alır; girilen değerler `localStorage`, tarayıcı konsolu, `otomasyon-ayarlari.json` veya statik site çıktısına (`son-hal/`) asla yazılmaz.
2. **Otomatik Arındırılmış Senkronizasyon ve Fail-Closed Güvenlik Kapısı:** `otomasyon-ayarlari.yerel.json` dosyanızda yaptığınız hassas olmayan (`public`) ayar değişiklikleri, **Yayınla** çalıştığında otomatik arındırılarak `otomasyon-ayarlari.json` dosyasına aktarılır; gerçek gizli değerler asla GitHub'a, `son-hal/` statik sitesine veya tarayıcıya sızmaz. Takip edilen dosyalarda veya statik çıktıda sır tespit edilirse `sync_security.py` + `pre-commit`/`pre-push` işlemi `***` maskeli uyarıyla anında durdurur.
3. **Editör "Yayınla" ve CLI (`./yayinla.sh`):** Bilgilerinizi **"Hassas Bilgiler"** sayfasından bir kez enjekte edip editörde **Yayınla** düğmesine bastığınızda (veya terminalden `./yayinla.sh` çalıştırdığınızda) ek manuel giriş gerekmeden tüm derleme, sunucu yükleme, Cloudflare Purge ve sürüm numaralı GitHub gönderimi tek adımda yürütülür (geriye dönük uyumluluk için `.env` de desteklenir).

## Başka Mahalle ve Topluluklar İçin Çatallama (Fork)

Bu proje **GNU GPL v3.0** altındadır. Depoyu özgürce çatallayıp klonladıktan sonra `python3 baslat.py` (veya `python3 automation_config.py --init`) çalıştırın; yerel gizli `otomasyon-ayarlari.yerel.json` dosyanız `0600` izinle otomatik oluşur. Editörün **Platform** sekmesinden ve yapılandırmanın `public` bölümünden alan adı ile coğrafya (`geo*`) bilgilerini, **Hassas Bilgiler** sayfasından ise kendi erişim belirteçlerinizi enjekte ederek bağımsız, izleyicisiz ve şeffaf bir yerel yurttaş arşivi kurabilirsiniz.
