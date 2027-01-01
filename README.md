# Endoria Network Discord Bot

Endoria Network için Discord.js v14 tabanlı Türkçe yönetim ve topluluk botu.

## Özellikler
- Genel: `/yardim`, `/ping`, `/profil`, `/sunucu`, `/site`, `/rapor`
- Selamlaşma: `sa`, `selam`, `selamün aleyküm`, `günaydın`, `iyi akşamlar`, `iyi geceler`, `naber` ve benzeri kısa mesajlara Türkçe yanıt.
- Moderasyon: `/uyar`, `/uyarilar`, `/timeout`, `/kick`, `/ban`, `/temizle`
- Sunucu yönetimi: `/kanal-olustur`, `/kanal-sil`, `/rol-olustur`, `/rol-ver`, `/rol-al`, `/kilitle`, `/kilit-ac`, `/duyuru`
- Karşılama ve log kanalı: `/ayar-kanal`
- Butonlu destek paneli: `/ticket-panel`
- JSON dosyasında uyarı ve rapor kayıtları.
- Minecraft IP'si henüz tanımlı değilse `/sunucu` adres istemek yerine **“Yakında açıklanacak”** duyurusu gösterir.
- `/site` Endoria Network web sitesine yönlendirir.

## Kurulum
1. Node.js 20 veya üstünü kur.
2. Depoyu klonla ve `npm install` çalıştır.
3. `.env.example` dosyasını `.env` olarak kopyala.
4. `DISCORD_TOKEN`, `CLIENT_ID`, `GUILD_ID` alanlarını doldur.
5. `npm start` çalıştır. Komutlar açılışta Discord sunucusuna kaydedilir.

## Discord Developer Portal
**Bot > Privileged Gateway Intents** bölümünde:
- **Server Members Intent**: karşılama ve üye olayları için açık.
- **Message Content Intent**: selamlaşma otomatik yanıtları için açık.

Bu iki ayar Developer Portal'da açılmadan ilgili mesaj olayları çalışmaz. Kodda intent istemek tek başına yeterli değildir.

## Bot izinleri ve tam yönetim
Bot rolüne Discord sunucusunda **Administrator (Yönetici)** izni verilecekse bot sunucudaki kanallar, roller, mesajlar ve moderasyon işlemlerinde geniş yetkiye sahip olur. Bu izin çok güçlüdür: token'ı gizli tut, botu yalnızca kendi güvendiğin sunucuda kullan ve bot rolünü gereksiz yere başka botların/entegrasyonların üstüne taşıma. Administrator izni verilmezse aşağıdaki komutlar kendi Discord izinlerine göre çalışır.

Bot rolü, yöneteceği rollerin üzerinde olmalıdır. Discord rol hiyerarşisi nedeniyle sunucu sahibinin veya bot rolünden yüksek konumdaki rollerin yönetimi mümkün değildir.

## Komutlar
- `/ayar-kanal tur:Karşılama kanal:#hos-geldin`
- `/ayar-kanal tur:Log kanal:#bot-log`
- `/ticket-panel`: destek panelini mevcut kanala yollar.
- `/site`: web sitesi bağlantısı.
- `/sunucu`: Minecraft durumu; adres henüz yoksa “Yakında açıklanacak” gösterir.

## Hosting
GitHub Actions, botu 7/24 çalıştırmak için tasarlanmamıştır; manuel workflow çalıştırması belirli bir süre sonra sona erer. Sürekli çalışma için kalıcı disk destekli bir Node.js worker gerekir. `data/database.json` dosyası yeniden başlatmalarda korunmalıdır.

## Güvenlik
- `.env` dosyasını ve bot token'ını asla GitHub'a yükleme veya kimseyle paylaşma.
- Token sızarsa Discord Developer Portal'dan yenile.
- Gerçek sunucuda kullanmadan önce test sunucusunda komutları dene.
