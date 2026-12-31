# Katkı Rehberi (`CONTRIBUTING.md`) — `karapurcekmahallesi.org.tr`

**Ankara ili, Altındağ ilçesi, Karapürçek Mahallesi** kent sorunlarını kanıta dayalı kalıcı dosyalarla belgeleyen ve yerel yurttaş aktivitelerini destekleyen bu açık kaynak projeye (**GNU GPL v3.0**) hoş geldiniz.

---

## 1. Değer Çerçevemiz ve Kapsam

Tüm içerik, kod, arayüz ve belgeleme katkıları şu ilkelere bağlı kalmalıdır:

- **Seküler ve Demokratik Sosyal Liberal Çerçeve:** Ayrımcılıktan uzak, nesnel, kanıta dayalı ve kamusal hesap verebilirliği güçlendiren dil ve veri modeli.
- **Doğrulanabilir Veri ve Kalıcı Arşiv:** Tarih damgalı (`<time datetime="...">`), kaynak/kanıt bağlantılı (`http:`/`https:`), süreç kronolojili ve kırılmayan permalink yapılı kalıcı kent dosyaları.
- **Daha İyisinin Yapılması:** Sorun tespitinin yanında somut çözüm önerilerini ve ölçülebilir ilerlemeyi görünür kılmak.
- **Sıfır Gözetim & Açık Kaynak (GNU GPL v3.0):** Üretilen statik sitede (`son-hal/`) sıfır JavaScript, sıfır izleyici (tracker), sıfır kapalı kütüphane/CDN ve sıfır satıcı kilidi.

---

## 2. Yeni Klonlayanlar İçin Hızlı Kurulum

Harici Python veya Node.js paketi kurmanız gerekmez (yalnızca Python 3 stdlib ve Git kullanılır):

```bash
# 1. Depoyu klonlayın
git clone https://github.com/anonym-human/karapurcekmahallesi.org.tr.git
cd karapurcekmahallesi.org.tr

# 2. Taşınabilir güvenlik kancalarını (.githooks/), 5 koruyucu yerel Git ayarını
#    ve uygun ed25519 anahtarınız varsa otomatik SSH imzalamayı etkinleştirin
python3 github_repo_bridge.py --install-hooks

# 3. Yerel editör sunucusunu başlatın (otomasyon-ayarlari.yerel.json yoksa 0600 ile oluşur)
python3 baslat.py
```

---

## 3. Tek-Tık "Yayınla" ve Sıfır Angarya Akışı

- Editördeki **Yayınla** düğmesi; yapılandırma güvenlik kapısı, Zero-JS + yerel SEO doğrulaması, `son-hal/` derlemesi, sunucu aktarımı, Cloudflare önbellek temizliği, eksik semantik etiket gönderimi ve GitHub senkronizasyonunu tek adımda otomatik yürütür.
- **Kirli Çalışma Ağacı Koruması:** Kök depoda yarım kalmış geliştirme dosyalarınız veya önceden `git add` edilmiş değişiklikleriniz varken **Yayınla**ya basarsanız sistem yalnızca yayın kapsamındaki dosyaları (`son-hal/**`, `DEGISIKLIKLER.md`, `otomasyon-ayarlari.json`, sürüm çapaları) geçici `GIT_INDEX_FILE` üzerinde izole ederek yayınlar; geliştirme dosyalarınıza ve mevcut Git index'inize dokunmaz.
- Gerekirse CLI üzerinden tam proje kapsamı için `--scope all` seçeneği kullanılabilir.

---

## 4. Geliştirme, Dal, Sürüm ve Test Kuralları

1. **Tek Doğruluk Kaynağı (`contract.md`):** Değişiklik öncesinde `contract.md` dosyasını okuyun; mimari, şema, kanca veya arayüz değiştirdiyseniz `contract.md` ile senkronize edin.
2. **Kısa Ömürlü Dallar:** Geliştirme işlerini `feat/<kisa-ad>`, `fix/<kisa-ad>` veya `chore/<kisa-ad>` dallarında yapın; asla `--force` push kullanmayın.
3. **Sürüm Çapaları & Değişiklik Günlüğü:** Kod değişikliğinde 4 SSoT sürüm çapasını (`Editör.html`, `js/core/namespace.js`, `js/core/defaults.js`, `contract.md`) eşitleyin ve `DEGISIKLIKLER.md` kaydı ekleyin:
   ```bash
   python3 changelog_manager.py add \
     --version "VX.Y.Z" \
     --kind "FEATURE|BUGFIX|HYBRID|SECURITY|DOCS|CONTENT|REFACTOR|CHORE" \
     --author "Adınız" \
     --summary "Tek satır yalın Türkçe özet" \
     --files "dosya1, dosya2" \
     --description "Doğrulanabilir Türkçe açıklama"
   ```
4. **PR Öncesi Zorunlu Doğrulama Komutları:**
   ```bash
   python3 publish_pipeline.py --verify-versions
   python3 automation_config.py --validate
   python3 github_sync.py --audit-security
   python3 changelog_manager.py verify
   python3 publish_pipeline.py --dry-run
   ```
5. **512 MB RAM ve Zero-JS Sınırı:** Yeni Python kodu yalnızca standart kütüphaneyi kullanmalı, bellek sınırlarına saygı göstermeli; editör JS kodları `son-hal/` çıktısına kesinlikle sızmamalıdır.

---

## 5. Başka Mahalle veya Topluluklar İçin Çatallama (Fork)

Bu platform başka mahalle ve yerel topluluklarca özgürce çatallanıp uyarlanabilir:

1. Depoyu çatallayın ve `python3 github_repo_bridge.py --install-hooks` ile güvenlik kancalarını etkinleştirin.
2. `python3 baslat.py` ile editörü açıp **Platform** sekmesinden kendi alan adınızı, mahalle/ilçe/il (`site.geo*`) bilgilerinizi ve kalıcı kent dosyalarınızı düzenleyin.
3. Erişim bilgilerinizi **Hassas Bilgiler** sekmesinden (yalnızca `.gitignore` + `0600` korumalı `otomasyon-ayarlari.yerel.json` içine) enjekte edin; kamusal ayarları `otomasyon-ayarlari.json` üzerinden yönetin.
4. Kendi sunucunuzda barındırmak için `deploy/debian13/` altındaki 512 MB RAM uyumlu Nginx + `cloudflared` + `systemd` şablonlarını kullanabilirsiniz.
