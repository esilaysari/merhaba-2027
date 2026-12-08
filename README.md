# Merhaba 2027 🎯

Yıl sonu için kampüs vision board'u ve zaman kapsülü.

1. **Panonu hazırla.** 4 adımda ilerliyor: ad ve yılın kelimesi, notlar (emoji ve kâğıt rengiyle), pano zemini, mühürleme.
2. **Dür ve mühürle.** Pano bir rulo olur. Kişi bir açılış tarihi ve e-posta adresi seçer, o gün panosu e-postasına gelir.
3. **Raf.** İsteyenin rulosu ortak rafta, açılış ayına göre dizilir. Fareyle üstüne gelince ya da tıklayınca **yalnızca adı ve hangi tarihe hapsettiği** görünür. Panonun içi rafta hiçbir zaman görünmez.

Pano ayrıca resim (PNG) olarak indirilebilir. Kişi isterse kendi fotoğrafını panonun zemini yapabilir. Fotoğraf yalnızca kendi tarayıcısında kalır, sunucuya yüklenmez. Bu yüzden kapsül e-postasında o pano varsayılan mantar zeminle görünür.

Notların arasına en fazla 15 fotoğraf eklenebilir. Fotoğraflar panoda polaroid gibi görünür, altlarına kısa bir yazı eklenebilir ve notlar gibi sürüklenebilir. Bu fotoğraflar da yalnızca kişinin kendi tarayıcısında kalır. Panoyla birlikte PNG olarak indirilir ama kapsül e-postasına gitmez.

## Nasıl çalışıyor?

| Parça | Ne yapıyor | Ücret |
|---|---|---|
| `public/index.html` | Sitenin tamamı (tek dosya) | — |
| Firebase Hosting + Firestore | Siteyi yayınlar; raf rulolarını ve kapsülleri saklar | Ücretsiz (Spark) |
| Firebase Anonymous Auth | Kayıtların kime ait olduğunu bilmek için (giriş ekranı yok) | Ücretsiz |
| GitHub Actions (`.github/workflows/kapsul.yml`) | Her sabah 09:00'da tarihi gelen kapsülleri e-postayla yollar | Ücretsiz |

`FIREBASE_CONFIG` boş bırakılırsa site **önizleme modunda** açılır. Bu modda her şey yalnızca tarayıcıda tutulur ve e-posta gitmez. Tasarımı denemek için bu yeterli.

## Kurulum (yaklaşık 20 dakika)

### 1. Firebase projesi
1. [console.firebase.google.com](https://console.firebase.google.com) adresinde yeni bir proje aç (Analytics gerekmez).
2. **Build → Firestore Database → Create database** (production mode, bölge olarak `europe-west` seçilebilir).
3. **Build → Authentication → Sign-in method → Anonymous**'u etkinleştir.
4. **Project settings → Your apps → Web (`</>`)** üzerinden bir web uygulaması ekle. Verilen `firebaseConfig` nesnesini kopyala.
5. `public/index.html` içinde şu satırı bul ve kopyaladığın nesneyle değiştir:
   ```js
   const FIREBASE_CONFIG = null;
   ```
   ```js
   const FIREBASE_CONFIG = { apiKey: "...", authDomain: "...", projectId: "...", appId: "..." };
   ```
   > Bu anahtarların herkese açık olması normaldir. Güvenliği `firestore.rules` sağlar.

### 2. Yayınla
```bash
npm install -g firebase-tools
firebase login
firebase use --add            # projeni seç
firebase deploy               # site + kurallar + indeksler
```
Site `https://<proje-id>.web.app` adresinde açılır. İstersen `public/` klasörünü Vercel'e de koyabilirsin. O durumda kuralları ve indeksleri yine `firebase deploy --only firestore` ile yükle.

### 3. E-posta gönderici (zaman kapsülü)
1. **Firebase → Project settings → Service accounts → Generate new private key** ile bir JSON dosyası indir. **Bu dosyayı repoya koyma!**
2. Gönderen olarak bir Gmail hesabı kullanacaksan (kulübün ortak hesabı önerilir): Google Hesabı → Güvenlik → 2 adımlı doğrulama açık olmalı → **Uygulama şifreleri** bölümünden 16 haneli bir şifre al.
3. GitHub reposunda **Settings → Secrets and variables → Actions** altına şunları ekle:

   | Secret | Değer |
   |---|---|
   | `FIREBASE_SERVICE_ACCOUNT` | Servis hesabı JSON dosyasının **tüm içeriği** |
   | `SMTP_USER` | gönderen e-posta adresi |
   | `SMTP_PASS` | uygulama şifresi |
   | `SMTP_HOST` / `SMTP_PORT` | (isteğe bağlı) Gmail dışı bir servis için |

   **Variables** sekmesine de `SITE_URL` olarak sitenin adresini yaz.
4. **Actions → Zaman kapsülü e-postaları → Run workflow** ile önce deneme modunda çalıştır. Tarihi gelen kapsüller listelenir ama e-posta gitmez.

**Test etmek için:** Siteden yarının tarihine bir kapsül oluştur. Firestore konsolunda `kapsuller` altındaki kaydın `sendAt` alanını geçmiş bir saate çek. Sonra workflow'u `dry_run` kutusu kapalı olarak çalıştır.

## Bilmen gerekenler
- **60 gün kuralı:** GitHub, herkese açık depolarda 60 gün boyunca hiç işlem olmazsa zamanlanmış görevleri durdurur. `kapsul.yml` içindeki `keepalive` adımı bunu engellemek için var. Yine de ayda bir **Actions** sekmesine bakıp görevin "disabled" olmadığını kontrol etmek iyi olur.
- **Gecikme:** GitHub zamanlanmış görevleri yoğun saatlerde biraz geç başlatabilir. E-posta 09:00 yerine birkaç saat sonra gelebilir.
- **Spam klasörü:** Gmail'den toplu gönderilen e-postalar bazen spam klasörüne düşebilir. Kullanıcılara "kapsül günü spam klasörünü de kontrol et" demek iyi olur.
- **Gmail sınırı:** Normal bir Gmail hesabı günde yaklaşık 500 e-posta gönderebilir. Aynı güne bundan fazla kapsül düşerse kalanlar ertesi sabah gider.

## Veri ve gizlilik (KVKK)
- **`raf` koleksiyonu** herkese açıktır. İçinde **yalnızca** ad (anonim seçildiyse boş), zemin rengi ve açılış tarihi bulunur. Pano içeriği buraya hiç yazılmaz.
- **`kapsuller` koleksiyonu** e-posta adresini ve panonun içeriğini tutar. Kurallar gereği **siteden kimse okuyamaz**. Okuyabilen tek şey gönderici betiktir. E-posta gönderildiği anda adres kayıttan **silinir**.
- Kişi kapsül oluştururken açık bir onay kutusunu işaretler.

## Raf moderasyonu
Uygunsuz bir ad görürsen Firestore konsolunda `raf` koleksiyonundan o kaydı sil. Rulo raftan anında kalkar.

## Özelleştirme
`public/index.html` içinde:
- `CATS`: not türleri ve varsayılan renkleri
- `EMOJIS`: hazır emoji listesi
- `PAPERS`: kâğıt renkleri
- `THEMES`: pano zeminleri (her biri CSS arka planı, çerçeve rengi ve yazı rengi). Yeni bir zemin eklersen `scripts/send-capsules.mjs` içindeki `THEMES`'e de düz rengini ekle.
