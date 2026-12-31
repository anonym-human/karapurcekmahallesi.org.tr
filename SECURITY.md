# Güvenlik Politikası (`SECURITY.md`) — `karapurcekmahallesi.org.tr`

Bu belge, **Ankara ili, Altındağ ilçesi, Karapürçek Mahallesi** açık kaynak (**GNU GPL v3.0**) Zero-JS statik site üretici editörü ve kamusal dosya arşivi için güvenlik açığı bildirim sürecini, gizlilik ilkelerini ve teknik savunma katmanlarını tanımlar.

---

## 1. Güvenlik Açığı veya Veri Sızıntısı Bildirimi

Bir güvenlik açığı, yetkisiz erişim riski, Zero-JS ihlali veya yanlışlıkla açık geçmişe düşen hassas bilgi tespit ederseniz **herkese açık GitHub Issue açmayın**:

- **Doğrudan E-Posta:** `iletisim@karapurcekmahallesi.org.tr` (konu satırında `[GÜVENLİK]` ibaresiyle)
- **GitHub Private Vulnerability Reporting:** Depo üzerindeki **Security → Advisories → Report a vulnerability** kanalını kullanabilirsiniz.

Bildiriminizde etki kapsamını, yeniden üretim adımlarını (gerçek gizli anahtar veya kişisel veri paylaşmadan) ve varsa önerilen düzeltmeyi belirtmeniz yeterlidir.

---

## 2. Çok Katmanlı Sızıntı Engelleme ve Mahremiyet Mimarisi

Bu proje, üretilen statik sitede sıfır izleyici (tracker), sıfır JavaScript ve sıfır kapalı platform kilidi ilkesiyle çalışır; yerel geliştirme ve tek-tık yayın hattı aşağıdaki savunma katmanlarıyla korunur:

1. **Katmanlı Yapılandırma İzolasyonu:** Hassas olmayan ayarlar `otomasyon-ayarlari.json` içinde tutulur (`sensitive` bölümü daima `""`). Gerçek erişim belirteçleri, SSH anahtar yolları ve sunucu bilgileri yalnızca `.gitignore` + `0600` korumalı `otomasyon-ayarlari.yerel.json` (veya `.env` / ortam değişkenleri) içinde kalır; tüm API/log/CLI çıktıları `***` ile maskelenir.
2. **Yerel Anlık Yedeklerin Hariç Tutulması (`kayıtlar/`):** `baslat.py` tarafından oluşturulan zaman damgalı editör taslakları (`kayıtlar/kayit_*.json`) `.gitignore` ve `sync_security.py` kapsamıyla GitHub geçmişinden kesin olarak dışlanır.
3. **Taşınabilir Git Güvenlik Kancaları (`.githooks/`):**
   - `pre-commit`: Staged indeks yol denetimi + yalnızca değişen/eklenen dosyalarda tek süreçli `git cat-file --batch` sır/Zero-JS taraması.
   - `commit-msg`: Manuel commit mesajlarında sır, dahili IP ve yerel sunucu yolu sızıntısı engeli.
   - `pre-push`: Gönderilecek tüm commit aralığındaki (`remote_sha..local_sha` / `--not --remotes`) her ara commit'in eklenen/değiştirilen tüm blob'larını ve mesajlarını tarar (ara commit'te eklenip sonraki commit'te silinen sırlar dahil).
4. **Zero-JS Statik Site Sınırı:** `son-hal/` çıktısı Python `HTMLParser` tabanlı `sync_security.py` (`audit_zero_js_content` + `validate_son_hal_bundle`), `baslat.py`, `yayinla.sh` ve GitHub Actions CI tarafından `<script>`, `.js`, inline `on*`, `javascript:`/`vbscript:`/çalıştırılabilir `data:` URI'leri ile katı CSP (`script-src 'none'`) yönünden denetlenir.
5. **Kirli Çalışma Ağacı ve Index Koruması:** Kök `.git` deposundaki tek-tık **Yayınla** akışı geçici `GIT_INDEX_FILE` üzerinde yalnızca yayın kapsamındaki dosyaları işler; önceden sahnelenmiş yerel geliştirme değişikliklerini `main` dalına sızdırmaz ve hata geri almasında geliştiricinin index'ini bozmaz.

---

## 3. Kriptografik SSH Commit & Etiket İmzalama (`Verified` Rozeti)

Proje, yerel Git deponuzda sizin tarafınızdan açıkça yapılandırılmış SSH commit/etiket imzalamayı (`gpg.format=ssh`, `user.signingkey=<.pub>`, `commit.gpgsign=true`, `tag.gpgsign=true`) salt-okunur algılar ve destekler. Depo erişimi için kullanılan SSH Deploy Key (`sshKeyPath`) hiçbir zaman otomatik olarak `.git/config` imzalama anahtarına yazılmaz; durum sorguları (`/api/github-sync/status`, `--status`) alt süreç olarak `ssh-keygen` çalıştırmaz.

- **Özel Anahtar Güvenliği:** Özel anahtar içeriği asla okunmaz, depoya/loga/UI'a yazılmaz; imzalama anahtarı parola kilitliyse veya erişilemiyorsa tek-tık yayın donmadan zarif geri dönüşle devam eder.
- **GitHub'da `Verified` Rozeti İçin Tek Seferlik Kurulum:**
  1. `ssh-keygen -t ed25519 -C "pure@etik.com"` (henüz `ed25519` anahtarınız yoksa)
  2. Yerel depoda imzalamayı açıkça etkinleştirin:
     `git config --local gpg.format ssh && git config --local user.signingkey ~/.ssh/id_ed25519.pub && git config --local commit.gpgsign true && git config --local tag.gpgsign true`
  3. GitHub → **Settings → SSH and GPG keys → New SSH key** ekranında **Key type: Signing Key** seçerek `~/.ssh/id_ed25519.pub` içeriğini ekleyin.
  4. Yerel doğrulama için `~/.config/git/allowed_signers` dosyasına `pure@etik.com <ortak-anahtar-satırı>` ekleyip `git config --local gpg.ssh.allowedSignersFile ~/.config/git/allowed_signers` tanımlayarak `git verify-commit HEAD` ve `git verify-tag vX.Y.Z` komutlarıyla doğrulama yapabilirsiniz.

---

## 4. GitHub Depo Koruması (Branch & Tag Protection)

Kamusal arşivin geçmiş bütünlüğünü ve semantik sürümleri korumak için `main` dalında force-push kapalı, zorunlu `CI / verify` etkin ve `v*` etiketleri koruma altında tutulur. En az ayrıcalık ilkesi gereği depo koruma API çağrısı rutin tek-tık **"Yayınla"** akışından ayrılmıştır (rutin yayın için `Administration: write` yetkisi gerekmez); yalnızca açık manuel kurulum komutu veya editördeki **"Depo Korumasını Denetle"** düğmesiyle çalışır ve mevcut dal koruma kurallarını (PR onayları, `enforce_admins`, diğer CI kontrolleri, doğrusal geçmiş vb.) ezmeden birleştirir:

- **Otomatik (İdempotent & Non-Blocking) Kontrol/Uygulama:**
  ```bash
  python3 github_repo_bridge.py --sync-repo-protection --dry-run
  python3 github_repo_bridge.py --sync-repo-protection
  ```
- **GitHub Web Arayüzünden Tek Seferlik Doğrulama:**
  1. **Settings → Branches → Branch protection rules (`main`):** *Require status checks to pass before merging* (`verify`) açık, *Allow force pushes* ve *Allow deletions* kapalı.
  2. **Settings → Rules → Rulesets (Tag ruleset):** Hedef `refs/tags/v*` için *Restrict deletions* ve *Restrict updates* kuralları etkin.
