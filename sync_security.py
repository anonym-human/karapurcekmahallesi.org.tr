#!/usr/bin/env python3
"""Karapürçek Mahallesi — Hassas Bilgi Sızıntı Engelleme ve Senkronizasyon Kapsam Modülü.

Yalnızca Python standart kütüphanesini kullanır (harici bağımlılık yoktur).
Sorumlulukları:
1. Hassas dosya/yol dışlaması (`.env*` [`.env.example` hariç], SSH/GPG özel anahtarları,
   sertifika/keystore, token, parola, çerez ve oturum dosyaları).
2. Dar kapsamlı ve `contract.md` içinde gerekçelendirilen OS/çalışma zamanı artıklarının
   (`.git/`, `.github-sync-work*`, `__pycache__/`, `*.tmp`, `*.log`, `.DS_Store`, `Thumbs.db`)
   ayıklanması; bunun dışındaki TÜM meşru proje dosyalarının tam kapsamla toplanması.
3. Metin içeriğinde API anahtarı, GitHub PAT/OAuth token, özel anahtar bloğu, JWT,
   kimlikli URL, Bearer/Cookie başlığı ve `.env`/KV sır ataması taraması.
4. `son-hal/` (ve `static-site` modunda tüm HTML/SVG) çıktısında Zero-JS (`<script>`,
   inline `on*`, `javascript:` URI, `.js` dosyası) denetimi.
5. Commit mesajlarında sır, dahili IP ve sunucu yerel yol sızıntısı denetimi.
"""

import base64
import binascii
from html.parser import HTMLParser
import json
import os
import re
import subprocess


MAX_SCANNED_TEXT_BYTES = 5 * 1024 * 1024     # 512 MB RAM koruma sınırı: metin tarama tavanı 5 MB
MAX_SCANNED_BINARY_BYTES = 10 * 1024 * 1024  # Medya/görsel ikili tavanı 10 MB

ROOT_STATIC_ALLOWLIST_RE = re.compile(r'^[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.(?:html|xml|txt)$')
ASSET_STATIC_ALLOWLIST_RE = re.compile(
    r'^assets/[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.(?:css|svg|png|ico|webp|jpg|jpeg|gif|mp4|webm)$'
)

BINARY_EXTS = {
    '.png', '.ico', '.webp', '.jpg', '.jpeg', '.gif', '.mp4', '.webm',
    '.woff', '.woff2', '.ttf', '.otf', '.pdf', '.zip',
}
VALIDATED_MEDIA_EXTS = {'.png', '.ico', '.webp', '.jpg', '.jpeg', '.gif', '.mp4', '.webm'}
CODE_SOURCE_EXTS = {'.py', '.js', '.mjs', '.cjs', '.ts', '.sh', '.bash'}

# Şablon örnek dosyaları hassas dosya yol kuralından muaftır (içerik taramasından yine geçer).
SAFE_TEMPLATE_BASENAMES = {
    '.env.example',
    'github-sync.env.example',
}

# Hassas dosya adları / yolları — asla GitHub deposuna aktarılmaz.
SENSITIVE_BASENAME_EXACT = {
    'otomasyon-ayarlari.yerel.json',
    '.env',
    '.git-credentials',
    '.netrc',
    '.npmrc',
    '.pypirc',
    '.dockercfg',
    '.htpasswd',
    '.ftpconfig',
    'sftp-config.json',
    '.secrets',
    '.auth',
    '.tokens',
    '.session',
    '.sessions',
    'cookies.txt',
    'cookies.json',
    'cookies.sqlite',
    'cookies.sqlite-wal',
    'cookies.sqlite-shm',
    'cookie.txt',
    'cookie.json',
    'auth.json',
    'token.json',
    'tokens.json',
    'session.json',
    'sessions.json',
    'oauth.json',
    'credentials.json',
    'secrets.json',
    'secrets.yaml',
    'secrets.yml',
    'secrets.toml',
    'secrets.ini',
    'secret.json',
    'secret.yaml',
    'secret.yml',
}

SENSITIVE_EXTS = {
    '.secret',
    '.secrets',
    '.key',
    '.pem',
    '.p8',
    '.p12',
    '.pfx',
    '.jks',
    '.keystore',
    '.kdbx',
    '.pkcs12',
    '.ppk',
    '.token',
    '.pat',
    '.cookie',
    '.cookies',
    '.gpg',
    '.pgp',
    '.ovpn',
}

SENSITIVE_PATH_PATTERNS = (
    ('RULE_SENSITIVE_AUTOMATION_LOCAL', re.compile(r'(?:^|/)[^/]*\.yerel\.json$', re.IGNORECASE)),
    ('RULE_SENSITIVE_ENV_FILE', re.compile(r'(?:^|/)\.env(?:\.[^/]+)?$', re.IGNORECASE)),
    ('RULE_SENSITIVE_ENV_FILE', re.compile(r'(?:^|/)[^/]+\.env(?:\.[^/]+)?$', re.IGNORECASE)),
    ('RULE_SENSITIVE_SSH_KEY', re.compile(r'(?:^|/)id_(?:rsa|dsa|ecdsa|ed25519)(?:\.pub)?$', re.IGNORECASE)),
    ('RULE_SENSITIVE_SSH_KEY', re.compile(r'(?:^|/)[^/]*deploy_(?:ed25519|rsa|ecdsa)(?:\.pub)?$', re.IGNORECASE)),
    ('RULE_SENSITIVE_PRIVATE_KEY', re.compile(r'(?:^|/)(?:private[_-]?key|privkey|secring)[^/]*$', re.IGNORECASE)),
    (
        'RULE_SENSITIVE_AUTH_FILE',
        re.compile(
            r'(?:^|/)(?:secrets?|credentials|cookies?|sessions?|oauth[_-]?token|auth[_-]?session)'
            r'(?:[_.-][^/]*)?\.(?:json|ya?ml|toml|ini|txt|db|sqlite3?|cfg|conf)$',
            re.IGNORECASE,
        ),
    ),
    ('RULE_SENSITIVE_CERT_KEY', re.compile(r'(?:^|/)[^/]*(?:private|secret|key)[^/]*\.asc$', re.IGNORECASE)),
)

# Dar kapsamlı, contract.md içinde gerekçelendirilen OS ve çalışma zamanı artıkları.
RUNTIME_ARTIFACT_DIRS = {
    '.git',
    '.github-sync-work',
    '__pycache__',
    '.pytest_cache',
    '.mypy_cache',
}

RUNTIME_ARTIFACT_BASENAMES = {
    '.DS_Store',
    'Thumbs.db',
    'desktop.ini',
    '.github-sync-work.lock',
    '.github-sync-work.checkpoint.json',
    '.kpm-changelog.lock',
}

RUNTIME_ARTIFACT_EXTS = {
    '.pyc',
    '.pyo',
    '.pyd',
    '.log',
    '.tmp',
    '.swp',
    '.swo',
    '.lock',
}

PLACEHOLDER_PREFIXES = (
    'buraya_',
    'your_',
    'ornek_',
    'example_',
    '<',
    'degistir',
    'sunucu_',
    'kullanici',
    'placeholder',
    'changeme',
    'replace_',
    'xxx',
)

DOC_CRED_USERS = {'user', 'username', 'kullanici', 'kullanici_adi'}
DOC_CRED_PASSWORDS = {'pass', 'password', 'parola', 'sifre', 'token', 'secret'}
DOC_CRED_HOSTS = {'...', 'host', 'sunucu', 'hedef', 'target', 'example.com', 'example.org', 'domain'}

SECRET_CONTENT_PATTERNS = (
    (
        'RULE_GITHUB_TOKEN',
        re.compile(r'\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b'),
    ),
    (
        'RULE_PRIVATE_KEY',
        re.compile(r'-----BEGIN (?:RSA |DSA |EC |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----'),
    ),
    (
        'RULE_CREDENTIAL_URL',
        re.compile(
            r'\b(?:https?|ssh|git|ftp|postgres(?:ql)?|mysql|redis|mongodb(?:\+srv)?)'
            r'://([^/\s:@"\'<>`]+):([^/\s@"\'<>`]+)@([^\s/"\'<>`]+)'
        ),
    ),
    (
        'RULE_CLOUD_API_KEY',
        re.compile(
            r'\b(?:AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16}|AIza[0-9A-Za-z\-_]{35}'
            r'|sk-(?:proj-|ant-)?[A-Za-z0-9\-_]{20,}'
            r'|sk_(?:live|test)_[0-9A-Za-z]{16,}'
            r'|xox[baprs]-[A-Za-z0-9-]{10,}'
            r'|SG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,})\b'
        ),
    ),
    (
        'RULE_JWT_TOKEN',
        re.compile(r'\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b'),
    ),
    (
        'RULE_BEARER_HEADER',
        re.compile(r'(?i)\bAuthorization\s*:\s*Bearer\s+([A-Za-z0-9._\-]{16,})'),
    ),
    (
        'RULE_COOKIE_SECRET',
        re.compile(
            r'(?i)\b(?:Set-)?Cookie\s*:\s*[^;\r\n]*(?:session|sid|auth|token|jwt)[^=;\r\n]*=([A-Za-z0-9._/+=-]{12,})'
        ),
    ),
    (
        'RULE_ENV_SECRET_ASSIGN',
        re.compile(
            r'(?im)^\s*(?:export\s+)?(CLOUDFLARE_API_TOKEN|CLOUDFLARE_ZONE_ID|DEPLOY_TOKEN|'
            r'GITHUB_SYNC_TOKEN|GITHUB_TOKEN|GH_TOKEN|GITHUB_PAT|OAUTH_TOKEN|API_KEY|API_SECRET|ACCESS_TOKEN|'
            r'REFRESH_TOKEN|AUTH_TOKEN|PRIVATE_KEY|SECRET_KEY|SESSION_SECRET|COOKIE_SECRET|'
            r'DB_PASSWORD|SSH_PASSWORD|PASSWORD|PASSWD)\s*=\s*[\'"]?([^\s\'"#]{6,})'
        ),
    ),
    (
        'RULE_SENSITIVE_KV_QUOTED',
        re.compile(
            r'(?i)(?<![A-Za-z0-9_-])(password|passwd|parola|sifre|api[_-]?key|api[_-]?secret|'
            r'api[_-]?token|access[_-]?token|refresh[_-]?token|private[_-]?key|client[_-]?secret|'
            r'session[_-]?token|session[_-]?secret|auth[_-]?token|auth[_-]?cookie)'
            r'\s*[:=]\s*[\'"]([A-Za-z0-9_.+/=\-]{8,})[\'"]'
        ),
    ),
    (
        'RULE_SENSITIVE_KV_UNQUOTED',
        re.compile(
            r'(?im)^\s*(password|passwd|parola|sifre|api[_-]?key|api[_-]?secret|'
            r'api[_-]?token|access[_-]?token|refresh[_-]?token|private[_-]?key|client[_-]?secret|'
            r'session[_-]?token|session[_-]?secret|auth[_-]?token|auth[_-]?cookie)'
            r'\s*[:=]\s*([A-Za-z0-9_.+/=\-]{8,})\s*(?:#.*)?$'
        ),
    ),
)

COMMIT_MSG_EXTRA_PATTERNS = (
    (
        'RULE_INTERNAL_IP',
        re.compile(
            r'\b(?:127\.0\.0\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|'
            r'192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})\b'
        ),
    ),
    (
        'RULE_SERVER_LOCAL_PATH',
        re.compile(
            r'(?:/home/|/root/|/etc/karapurcek|/etc/static-sites|/etc/cloudflared|'
            r'/var/lib/static-sites-sync|/var/www/)'
        ),
    ),
)

# Tam açık kaynak proje deposu için sertleştirilmiş .gitignore (yalnız hassas dosyalar + dar çalışma artıkları).
PROJECT_REPO_GITIGNORE = """# Hassas bilgi, kimlik ve gizli anahtar dosyalari (asla GitHub deposuna eklenmez)
otomasyon-ayarlari.yerel.json
otomasyon-ayarlari.*.yerel.json
*.yerel.json
.env
.env.*
*.env
!.env.example
!deploy/debian13/github-sync.env.example
*.secret
*.secrets
*.key
*.pem
*.p8
*.p12
*.pfx
*.jks
*.keystore
*.kdbx
*.pkcs12
*.ppk
*.token
*.pat
*.cookie
*.cookies
*.gpg
*.pgp
id_rsa*
id_ed25519*
id_ecdsa*
id_dsa*
*deploy_ed25519*
*deploy_rsa*
.git-credentials
.netrc
.npmrc
.pypirc
.dockercfg
.htpasswd
.ftpconfig
sftp-config.json
*.ovpn
cookies.txt
cookies.json
cookies.sqlite*
auth.json
token.json
tokens.json
session.json
sessions.json
oauth.json
credentials.json
secrets.json
secrets.yaml
secrets.yml
secrets.toml
secrets.ini
.secrets
.auth
.tokens
.session
.sessions

# Dar kapsamli yerel calisma zamani ve gecici isletim sistemi artiklari (contract.md)
.github-sync-work/
.github-sync-work.lock
.github-sync-work.checkpoint.json
.kpm-changelog.lock
*.log
*.tmp
*.swp
*.swo
*~
__pycache__/
*.py[cod]
*$py.class
.pytest_cache/
.mypy_cache/
.DS_Store
Thumbs.db
desktop.ini
"""

# Yalnızca Debian 13 `/var/www/<alan>/html` statik web kökü yansısı için katı Zero-JS .gitignore.
STATIC_SITE_REPO_GITIGNORE = PROJECT_REPO_GITIGNORE + """
# Yalniz static-site web koku yansisinda Zero-JS koruma kurali
*.js
"""


def normalize_relpath(relpath):
    """Göreli yolu POSIX `/` biçimine dönüştürür."""
    norm = str(relpath or '').replace('\\', '/').strip()
    while norm.startswith('./'):
        norm = norm[2:]
    return norm


def is_placeholder_value(value):
    """Değerin boş veya dokümantasyon/örnek yer tutucusu olup olmadığını denetler."""
    low = re.sub(r'[\r\n\x00-\x1f\x7f]+', '', str(value or '')).strip().lower()
    if not low:
        return True
    if low in ('true', 'false', 'none', 'null', 'undefined', 'empty'):
        return True
    return any(low.startswith(prefix) or prefix in low for prefix in PLACEHOLDER_PREFIXES)


def _is_pure_code_identifier(value):
    """Değerin sır yerine sade snake_case/camelCase kod tanımlayıcısı olup olmadığını kontrol eder."""
    if not re.match(r'^[A-Za-z_][A-Za-z0-9_]*$', value):
        return False
    # Sayı veya yüksek entropili karışım içermeyen kısa/orta kod değişkenleri (örn. env_token)
    if re.match(r'^[a-z][a-z_]{3,32}$', value):
        return True
    return False


def validate_binary_magic(ext, raw_bytes):
    """Medya dosyalarının uzantısıyla uyumlu sihirli bayt başlığına sahip olduğunu doğrular."""
    if ext == '.png':
        return raw_bytes.startswith(b'\x89PNG\r\n\x1a\n')
    if ext == '.ico':
        return len(raw_bytes) >= 6 and raw_bytes[:4] == b'\x00\x00\x01\x00'
    if ext == '.webp':
        return len(raw_bytes) >= 12 and raw_bytes[:4] == b'RIFF' and raw_bytes[8:12] == b'WEBP'
    if ext in ('.jpg', '.jpeg'):
        return len(raw_bytes) >= 3 and raw_bytes[:3] == b'\xff\xd8\xff'
    if ext == '.gif':
        return raw_bytes.startswith((b'GIF87a', b'GIF89a'))
    if ext == '.mp4':
        return len(raw_bytes) >= 12 and raw_bytes[4:8] == b'ftyp'
    if ext == '.webm':
        return len(raw_bytes) >= 4 and raw_bytes[:4] == b'\x1a\x45\xdf\xa3'
    return False


ZERO_JS_FORBIDDEN_TAGS = {'script', 'object', 'embed', 'applet', 'foreignobject'}
ZERO_JS_URI_ATTRS = {'href', 'xlink:href', 'src', 'action', 'formaction', 'data', 'poster', 'srcset'}
ZERO_JS_DANGEROUS_URI_PREFIXES = (
    'javascript:',
    'vbscript:',
    'data:text/html',
    'data:application/xhtml+xml',
    'data:text/javascript',
    'data:application/javascript',
    'data:application/x-javascript',
    'data:image/svg+xml',
)
SON_HAL_FILE_SEG_RE = re.compile(r'^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$')
SON_HAL_ALLOWED_EXTS = {
    '.html', '.css', '.svg', '.xml', '.txt',
    '.png', '.ico', '.webp', '.jpg', '.jpeg', '.gif', '.mp4', '.webm',
}
SON_HAL_BINARY_EXTS = {'.png', '.ico', '.webp', '.jpg', '.jpeg', '.gif', '.mp4', '.webm'}
MAX_SON_HAL_FILES = 500


def _is_dangerous_zero_js_uri(raw_val):
    compact = re.sub(r'[\x00-\x20]+', '', str(raw_val or '')).lower()
    return compact.startswith(ZERO_JS_DANGEROUS_URI_PREFIXES)


class _ZeroJsHtmlAudit(HTMLParser):
    """Statik HTML/SVG dosyalarında Zero-JS ve çalıştırılabilir içerik ihlallerini tarar.

    [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
    [HATA NEDENİ] Eski Zero-JS tarayıcısı yalnızca `<script>`, `on*` ve `href`/`src`/`action`/`formaction` üzerinde `javascript:` kontrolü yapıyor; SVG `xlink:href`, `vbscript:`, çalıştırılabilir `data:` URI'leri (`text/html`, `image/svg+xml`, `javascript`), `srcdoc`, `<meta http-equiv="refresh">` kötücül yönlendirmeleri ve `<object>`/`<embed>`/`<applet>`/`<foreignObject>` etiketlerini kaçırıyordu.
    [ÇÖZÜM VE ÖNLEM] Tüm çalıştırılabilir etiket, öznitelik, URI şeması ve `<meta refresh>` vektörleri tek SSoT denetçisinde engellendi.
    """

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.violations = []

    def _inspect_tag(self, tag, attrs):
        ltag = str(tag or '').strip().lower()
        if ltag in ZERO_JS_FORBIDDEN_TAGS:
            self.violations.append(f'forbidden-tag:{ltag}')
        attr_map = {}
        for name, val in attrs:
            lname = str(name or '').strip().lower()
            attr_map[lname] = val
            if lname.startswith('on'):
                self.violations.append(f'inline-handler:{lname}')
            if lname == 'srcdoc':
                self.violations.append('srcdoc-attr')
            if lname in ZERO_JS_URI_ATTRS and isinstance(val, str):
                if lname == 'srcset':
                    for part in val.split(','):
                        candidate = part.strip().split()[0] if part.strip() else ''
                        if candidate and _is_dangerous_zero_js_uri(candidate):
                            self.violations.append('dangerous-uri:srcset')
                            break
                elif _is_dangerous_zero_js_uri(val):
                    self.violations.append(f'dangerous-uri:{lname}')
        if ltag == 'meta':
            http_eq = str(attr_map.get('http-equiv') or '').strip().lower()
            if http_eq == 'refresh':
                meta_content = re.sub(r'[\x00-\x20\'"]+', '', str(attr_map.get('content') or '')).lower()
                url_idx = meta_content.find('url=')
                if url_idx != -1 and _is_dangerous_zero_js_uri(meta_content[url_idx + 4:]):
                    self.violations.append('meta-refresh-dangerous-uri')

    def handle_starttag(self, tag, attrs):
        self._inspect_tag(tag, attrs)

    def handle_startendtag(self, tag, attrs):
        self._inspect_tag(tag, attrs)


def audit_zero_js_content(text):
    """HTML veya SVG metninde Zero-JS ihlali listesi döndürür."""
    parser = _ZeroJsHtmlAudit()
    try:
        parser.feed(text)
        parser.close()
    except Exception:
        return ['html-parse-error']
    return parser.violations


def resolve_safe_son_hal_relpath(raw_path):
    """`son-hal/` içi göreli statik çıktı dosya yolunu beyaz listeyle doğrular (.js yasaktır)."""
    if not isinstance(raw_path, str):
        return None
    cleaned = raw_path.strip()
    if not cleaned or '\x00' in cleaned or '\\' in cleaned or '%' in cleaned:
        return None
    if cleaned.startswith('/') or '..' in cleaned:
        return None
    parts = cleaned.split('/')
    if not (len(parts) == 1 or (len(parts) == 2 and parts[0] == 'assets')):
        return None
    for seg in parts:
        if not seg or seg.startswith('.') or not SON_HAL_FILE_SEG_RE.match(seg):
            return None
    _, ext = os.path.splitext(parts[-1])
    if ext.lower() not in SON_HAL_ALLOWED_EXTS:
        return None
    return '/'.join(parts)


def validate_son_hal_bundle(files_list, runtime_secrets=(), max_files=MAX_SON_HAL_FILES):
    """`son-hal/` paketi için yol, uzantı, base64 magic-byte, Zero-JS ve sır taramasını SSoT olarak yürütür.

    [TESPİT EDİLEN SÜRÜM: V9.9.0] -> [DÜZELTİLEN SÜRÜM: V9.9.1]
    [HATA NEDENİ] `publish_pipeline.py` deneme (dry-run) doğrulaması `baslat.py` içindeki yol/uzantı/magic-byte denetimlerini atlıyordu.
    [ÇÖZÜM VE ÖNLEM] Tek doğrulama fonksiyonu (`validate_son_hal_bundle`) hem canlı yazım hem dry-run tarafından paylaşıldı.
    """
    if not isinstance(files_list, list) or not files_list or len(files_list) > max_files:
        raise ValueError('Geçersiz statik site dosya listesi.')

    validated = []
    seen_paths = set()
    for item in files_list:
        if not isinstance(item, dict):
            raise ValueError('Geçersiz dosya kaydı.')
        raw_path = item.get('path')
        content = item.get('content')
        encoding = item.get('encoding')
        if not isinstance(content, str):
            raise ValueError('Dosya içeriği metin olmalıdır.')
        rel = resolve_safe_son_hal_relpath(raw_path)
        if not rel or rel in seen_paths:
            raise ValueError('Geçersiz veya yinelenen çıktı dosya yolu.')
        _, ext = os.path.splitext(rel)
        ext_lower = ext.lower()
        if encoding == 'base64':
            if ext_lower not in SON_HAL_BINARY_EXTS:
                raise ValueError('Base64 ikili kodlama yalnızca onaylı raster/ikon varlıklarında kullanılabilir.')
            try:
                raw_bytes = base64.b64decode(content.encode('ascii'), validate=True)
            except (UnicodeEncodeError, binascii.Error, ValueError):
                raise ValueError('Geçersiz base64 görsel verisi.')
            if not validate_binary_magic(ext_lower, raw_bytes):
                raise ValueError('Görsel dosya başlığı uzantısıyla uyuşmuyor.')
        else:
            if ext_lower in SON_HAL_BINARY_EXTS:
                raise ValueError('İkili görsel varlıkları base64 olarak gönderilmelidir.')
            if rel.endswith(('.html', '.svg')):
                violations = audit_zero_js_content(content)
                if violations:
                    raise ValueError(f'Statik HTML/SVG çıktısında Zero-JS ihlali tespit edildi ({rel}).')
            secret_hits = scan_text_for_secrets(
                content,
                relpath=f'son-hal/{rel}',
                runtime_secrets=runtime_secrets,
            )
            if secret_hits:
                raise ValueError(
                    'Güvenlik engeli: Üretilen statik site çıktısında hassas bilgi sızıntısı '
                    'tespit edildi (değer gizlendi: ***); aktarım durduruldu.'
                )
            raw_bytes = content.encode('utf-8')
        seen_paths.add(rel)
        validated.append((rel, raw_bytes))

    if 'index.html' not in seen_paths:
        raise ValueError('Statik site paketinde index.html bulunmalıdır.')
    return validated


def is_static_site_allowlisted_relpath(relpath):
    """Yalnız `static-site` modunda (Debian 13 `/var/www/<alan>/html`) onaylı dosya yollarını doğrular."""
    if not isinstance(relpath, str):
        return False
    cleaned = relpath.strip()
    if not cleaned or '\x00' in cleaned or '\\' in cleaned or '%' in cleaned:
        return False
    if cleaned.startswith('/') or '..' in cleaned:
        return False
    parts = cleaned.split('/')
    if any((not seg) or seg.startswith('.') for seg in parts):
        return False
    if len(parts) == 1:
        return bool(ROOT_STATIC_ALLOWLIST_RE.match(cleaned))
    if len(parts) == 2 and parts[0] == 'assets':
        return bool(ASSET_STATIC_ALLOWLIST_RE.match(cleaned))
    return False


def check_sensitive_path(relpath):
    """Dosya yolunun hassas bilgi/anahtar/kimlik dosyası olup olmadığını kontrol eder.

    Dönüş: İhlal kural adı (str) veya hassas değilse None.
    """
    norm = normalize_relpath(relpath)
    if not norm:
        return None
    parts = [p for p in norm.split('/') if p]
    if not parts:
        return None
    base = parts[-1]
    base_low = base.lower()

    if base_low in SAFE_TEMPLATE_BASENAMES or base_low.endswith('.env.example'):
        return None

    if base_low in SENSITIVE_BASENAME_EXACT:
        return 'RULE_SENSITIVE_PATH'

    _, ext = os.path.splitext(base_low)
    if ext in SENSITIVE_EXTS:
        return 'RULE_SENSITIVE_EXT'

    for rule_name, regex in SENSITIVE_PATH_PATTERNS:
        if regex.search(norm):
            return rule_name

    return None


def is_runtime_artifact_relpath(relpath):
    """Yolun yalnızca dar kapsamlı yerel OS veya çalışma zamanı artığı olup olmadığını kontrol eder."""
    norm = normalize_relpath(relpath)
    if not norm:
        return True
    parts = [p for p in norm.split('/') if p]
    if any(seg in RUNTIME_ARTIFACT_DIRS for seg in parts):
        return True
    base = parts[-1]
    if base in RUNTIME_ARTIFACT_BASENAMES:
        return True
    if base.startswith('.tmp.') or base.endswith('~') or base.endswith('$py.class'):
        return True
    if base.startswith('.github-sync-work'):
        return True
    _, ext = os.path.splitext(base.lower())
    if ext in RUNTIME_ARTIFACT_EXTS:
        return True
    return False


def is_zero_js_protected_path(relpath, sync_mode='project'):
    """Verilen dosya yolunun üretilen statik site Zero-JS sınırında yer alıp almadığını belirler."""
    norm = normalize_relpath(relpath)
    if sync_mode == 'static-site':
        return True
    return norm == 'son-hal' or norm.startswith('son-hal/')


def _walk_json_sensitive_leaves(node, prefix='sensitive'):
    """`otomasyon-ayarlari.json` içindeki `sensitive` alt ağacında `_` öneksiz yaprakları dolaşır."""
    if not isinstance(node, dict):
        return
    for key, val in node.items():
        if str(key).startswith('_'):
            continue
        cur = f'{prefix}.{key}'
        if isinstance(val, dict):
            yield from _walk_json_sensitive_leaves(val, cur)
        else:
            yield cur, val


def _inspect_tracked_automation_config_text(text, norm_rel):
    """GitHub'da takip edilen `otomasyon-ayarlari.json` içinde dolu `sensitive` alan varsa reddeder."""
    findings = []
    if os.path.basename(norm_rel).lower() != 'otomasyon-ayarlari.json':
        return findings
    try:
        parsed = json.loads(text)
    except ValueError:
        return [{'path': norm_rel, 'line': 0, 'rule': 'RULE_INVALID_AUTOMATION_CONFIG_JSON'}]
    if not isinstance(parsed, dict):
        return [{'path': norm_rel, 'line': 0, 'rule': 'RULE_INVALID_AUTOMATION_CONFIG_JSON'}]
    sens = parsed.get('sensitive')
    if isinstance(sens, dict):
        for field_path, val in _walk_json_sensitive_leaves(sens, 'sensitive'):
            if val is None:
                continue
            if not isinstance(val, str) or val.strip() != '':
                findings.append({
                    'path': norm_rel,
                    'line': 0,
                    'rule': f'RULE_TRACKED_CONFIG_SECRET:{field_path}',
                })
    return findings


def scan_text_for_secrets(text, relpath='<metin>', include_commit_msg_rules=False, runtime_secrets=()):
    """Metni sır, token, özel anahtar, çerez/oturum, kimlik URL'si ve aktif çalışma zamanı sırlarına karşı tarar.

    Güvenlik gereği eşleşen gizli değeri ASLA döndürmez; yalnızca dosya, satır ve kural adı döner.
    """
    findings = []
    if not isinstance(text, str) or not text:
        return findings

    norm_rel = normalize_relpath(relpath)
    _, ext = os.path.splitext(norm_rel.lower())
    is_code_file = ext in CODE_SOURCE_EXTS

    patterns = list(SECRET_CONTENT_PATTERNS)
    if include_commit_msg_rules:
        patterns.extend(COMMIT_MSG_EXTRA_PATTERNS)

    clean_runtime_secrets = tuple(
        s for s in (str(item or '').strip() for item in (runtime_secrets or ()))
        if len(s) >= 4 and not is_placeholder_value(s)
    )

    for line_no, line in enumerate(text.splitlines(), start=1):
        for sec_val in clean_runtime_secrets:
            if sec_val in line:
                findings.append({
                    'path': norm_rel or relpath,
                    'line': line_no,
                    'rule': 'RULE_RUNTIME_SECRET_LEAK',
                })
                break
        for rule_name, regex in patterns:
            matched_rule = False
            for match in regex.finditer(line):
                if rule_name == 'RULE_CREDENTIAL_URL' and match.lastindex and match.lastindex >= 3:
                    user_p = match.group(1).lower()
                    pass_p = match.group(2).lower()
                    host_p = match.group(3).lower()
                    if (
                        user_p in DOC_CRED_USERS
                        and pass_p in DOC_CRED_PASSWORDS
                        and ('...' in host_p or host_p in DOC_CRED_HOSTS)
                    ):
                        continue
                elif rule_name in ('RULE_BEARER_HEADER', 'RULE_COOKIE_SECRET') and match.lastindex:
                    if is_placeholder_value(match.group(1)):
                        continue
                elif rule_name == 'RULE_ENV_SECRET_ASSIGN' and match.lastindex and match.lastindex >= 2:
                    candidate_val = match.group(2)
                    if is_placeholder_value(candidate_val):
                        continue
                    # Kod dosyalarında tırnaksız fonksiyon çağrısı / değişken ifadesi (örn. auth_token = fn(...)) sır değildir
                    raw_rhs = line.split('=', 1)[1].strip() if '=' in line else ''
                    is_quoted_rhs = bool(raw_rhs) and raw_rhs[0] in ('"', "'")
                    if is_code_file and not is_quoted_rhs and (
                        _is_pure_code_identifier(candidate_val)
                        or '(' in candidate_val
                        or '.' in candidate_val
                    ):
                        continue
                elif rule_name == 'RULE_SENSITIVE_KV_QUOTED' and match.lastindex and match.lastindex >= 2:
                    candidate_val = match.group(2)
                    if is_placeholder_value(candidate_val):
                        continue
                elif rule_name == 'RULE_SENSITIVE_KV_UNQUOTED' and match.lastindex and match.lastindex >= 2:
                    candidate_val = match.group(2)
                    if is_placeholder_value(candidate_val):
                        continue
                    if is_code_file and _is_pure_code_identifier(candidate_val):
                        continue

                findings.append({
                    'path': norm_rel or relpath,
                    'line': line_no,
                    'rule': rule_name,
                })
                matched_rule = True
                break
            if matched_rule:
                continue
    return findings


def scan_commit_message(message, runtime_secrets=()):
    """Otomatik üretilen commit mesajının sır, dahili IP veya yerel sunucu yolu içermediğini doğrular."""
    return scan_text_for_secrets(
        message,
        relpath='<commit-message>',
        include_commit_msg_rules=True,
        runtime_secrets=runtime_secrets,
    )


def collect_sync_source_files(source_dir, sync_mode='project', exclude_realpaths=None):
    """Senkronize edilecek dosyaları toplar; hassas dosyaları ve dar çalışma artıklarını ayırır.

    Dönüş:
        (included_map, excluded_sensitive, excluded_runtime)
        - included_map: {relpath: real_abs_path}
        - excluded_sensitive: hassas olduğu için dışlanan dosya listesi
        - excluded_runtime: dar çalışma artığı / symlink / kapsam dışı dosya listesi
    """
    if not os.path.isdir(source_dir) or os.path.islink(source_dir):
        raise ValueError('Senkronizasyon kaynak dizini mevcut değil veya sembolik bağlantı.')

    src_real = os.path.realpath(source_dir)
    excl_reals = {os.path.realpath(p) for p in (exclude_realpaths or ()) if p}

    included = {}
    excluded_sensitive = []
    excluded_runtime = []

    def _is_under_excluded_real(full_real):
        for excl in excl_reals:
            if full_real == excl or full_real.startswith(excl + os.sep):
                return True
        return False

    for dirpath, dirnames, filenames in os.walk(src_real, followlinks=False):
        kept_dirs = []
        for dname in sorted(dirnames):
            full_d = os.path.join(dirpath, dname)
            rel_d = normalize_relpath(os.path.relpath(full_d, src_real))
            full_d_real = os.path.realpath(full_d)
            if os.path.islink(full_d) or _is_under_excluded_real(full_d_real):
                excluded_runtime.append(rel_d + '/')
                continue
            if sync_mode == 'static-site':
                if dname.startswith('.') or rel_d != 'assets':
                    excluded_runtime.append(rel_d + '/')
                else:
                    kept_dirs.append(dname)
                continue
            if dname in RUNTIME_ARTIFACT_DIRS or dname.startswith('.github-sync-work'):
                excluded_runtime.append(rel_d + '/')
                continue
            if check_sensitive_path(rel_d):
                excluded_sensitive.append(rel_d + '/')
                continue
            kept_dirs.append(dname)
        dirnames[:] = kept_dirs

        for fname in sorted(filenames):
            full_f = os.path.join(dirpath, fname)
            rel_f = normalize_relpath(os.path.relpath(full_f, src_real))
            full_f_real = os.path.realpath(full_f)
            if os.path.islink(full_f) or _is_under_excluded_real(full_f_real):
                excluded_runtime.append(rel_f)
                continue

            if check_sensitive_path(rel_f):
                excluded_sensitive.append(rel_f)
                continue

            if is_runtime_artifact_relpath(rel_f):
                excluded_runtime.append(rel_f)
                continue

            if sync_mode == 'static-site':
                if not is_static_site_allowlisted_relpath(rel_f):
                    excluded_runtime.append(rel_f)
                    continue

            included[rel_f] = full_f_real

    if sync_mode == 'static-site' and 'index.html' not in included:
        raise ValueError('Statik site kaynak dizininde index.html bulunamadı.')
    if sync_mode == 'project' and not included:
        raise ValueError('Proje kaynak dizininde senkronize edilecek dosya bulunamadı.')

    return included, sorted(excluded_sensitive), sorted(excluded_runtime)


def inspect_file_bytes(relpath, raw_bytes, sync_mode='project', runtime_secrets=()):
    """Tek bir dosyanın yol, boyut, ikili başlık, Zero-JS ve sır taramasını yürütür."""
    norm = normalize_relpath(relpath)
    findings = []

    sens_rule = check_sensitive_path(norm)
    if sens_rule:
        findings.append({'path': norm, 'line': 0, 'rule': sens_rule})
        return findings

    if is_runtime_artifact_relpath(norm):
        findings.append({'path': norm, 'line': 0, 'rule': 'RULE_RUNTIME_ARTIFACT'})
        return findings

    if sync_mode == 'static-site' and norm not in ('.gitignore', 'README.md', 'LICENSE'):
        if not is_static_site_allowlisted_relpath(norm):
            findings.append({'path': norm, 'line': 0, 'rule': 'RULE_NOT_ALLOWLISTED'})
            return findings

    _, ext = os.path.splitext(norm)
    ext_low = ext.lower()

    if is_zero_js_protected_path(norm, sync_mode=sync_mode) and ext_low == '.js':
        findings.append({'path': norm, 'line': 0, 'rule': 'RULE_ZERO_JS:js-file-in-static-site'})
        return findings

    if ext_low in BINARY_EXTS:
        if len(raw_bytes) > MAX_SCANNED_BINARY_BYTES:
            findings.append({'path': norm, 'line': 0, 'rule': 'RULE_FILE_TOO_LARGE'})
            return findings
        if ext_low in VALIDATED_MEDIA_EXTS and not validate_binary_magic(ext_low, raw_bytes):
            findings.append({'path': norm, 'line': 0, 'rule': 'RULE_INVALID_BINARY_HEADER'})
        return findings

    if len(raw_bytes) > MAX_SCANNED_TEXT_BYTES:
        findings.append({'path': norm, 'line': 0, 'rule': 'RULE_FILE_TOO_LARGE'})
        return findings

    try:
        text = raw_bytes.decode('utf-8')
    except UnicodeDecodeError:
        findings.append({'path': norm, 'line': 0, 'rule': 'RULE_NON_UTF8_TEXT'})
        return findings

    if is_zero_js_protected_path(norm, sync_mode=sync_mode) and ext_low in ('.html', '.svg'):
        for violation in audit_zero_js_content(text):
            findings.append({'path': norm, 'line': 0, 'rule': f'RULE_ZERO_JS:{violation}'})

    findings.extend(_inspect_tracked_automation_config_text(text, norm))
    findings.extend(scan_text_for_secrets(text, relpath=norm, runtime_secrets=runtime_secrets))
    return findings


def scan_staged_repo(work_dir, sync_mode='project', env=None, runtime_secrets=()):
    """Git indeksindeki (staged) tüm dosyaları yol, Zero-JS ve sır kalıplarına karşı tarar."""
    git_env = env or {'PATH': os.environ.get('PATH', '/usr/local/bin:/usr/bin:/bin'), 'LANG': 'C.UTF-8'}
    proc = subprocess.run(
        ['git', '-C', work_dir, 'ls-files', '-z', '--cached'],
        env=git_env,
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        return [{'path': '<git-index>', 'line': 0, 'rule': 'RULE_INDEX_READ_ERROR'}]

    raw_paths = [p for p in proc.stdout.split('\x00') if p]
    findings = []

    for rel in raw_paths:
        blob_proc = subprocess.run(
            ['git', '-C', work_dir, 'show', ':' + rel],
            env=git_env,
            capture_output=True,
            check=False,
        )
        if blob_proc.returncode != 0:
            findings.append({'path': rel, 'line': 0, 'rule': 'RULE_BLOB_READ_ERROR'})
            continue
        findings.extend(
            inspect_file_bytes(
                rel,
                blob_proc.stdout,
                sync_mode=sync_mode,
                runtime_secrets=runtime_secrets,
            )
        )

    return findings


def audit_workspace_security(root_dir, sync_mode='project', exclude_realpaths=None, runtime_secrets=()):
    """Çalışma dizinini (ve varsa yerel `.git` indeksini) sızıntı ve kapsam açısından denetler."""
    included, excluded_sensitive, excluded_runtime = collect_sync_source_files(
        root_dir,
        sync_mode=sync_mode,
        exclude_realpaths=exclude_realpaths,
    )
    content_findings = []
    for rel, abs_path in sorted(included.items()):
        try:
            with open(abs_path, 'rb') as f:
                raw_bytes = f.read(MAX_SCANNED_BINARY_BYTES + 1)
        except OSError:
            content_findings.append({'path': rel, 'line': 0, 'rule': 'RULE_FILE_READ_ERROR'})
            continue
        content_findings.extend(
            inspect_file_bytes(
                rel,
                raw_bytes,
                sync_mode=sync_mode,
                runtime_secrets=runtime_secrets,
            )
        )

    git_index_findings = []
    if os.path.isdir(os.path.join(root_dir, '.git')):
        git_index_findings = scan_staged_repo(
            root_dir,
            sync_mode=sync_mode,
            runtime_secrets=runtime_secrets,
        )

    return {
        'ok': (not content_findings) and (not git_index_findings),
        'syncMode': sync_mode,
        'includedCount': len(included),
        'includedSample': sorted(included.keys())[:30],
        'excludedSensitiveCount': len(excluded_sensitive),
        'excludedSensitive': excluded_sensitive,
        'excludedRuntimeCount': len(excluded_runtime),
        'contentFindings': content_findings,
        'gitIndexFindings': git_index_findings,
    }
