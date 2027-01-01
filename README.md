# Endoria Network Discord Bot

Endoria Network için Discord.js v14 tabanlı bot.

## Özellikler
- Slash komutları: `/yardim`, `/ping`, `/profil`, `/sunucu`, `/rapor`
- Yetkili komutları: `/uyar`, `/uyarılar`, `/timeout`, `/kick`, `/ban`
- Karşılama ve log kanalı ayarı: `/ayar-kanal`
- Butonlu destek talebi paneli: `/ticket-panel`
- JSON dosyasında uyarı ve rapor kayıtları
- Minecraft sunucu durumu (mcsrvstat.us)

## Kurulum
1. Node.js 20 veya üstünü kur.
2. Depoyu klonla ve `npm install` çalıştır.
3. `.env.example` dosyasını `.env` olarak kopyala.
4. `DISCORD_TOKEN`, `CLIENT_ID`, `GUILD_ID` alanlarını doldur.
5. `npm start` çalıştır.

Bot komutları açılışta belirtilen sunucuya otomatik kaydeder.

## Discord Developer Portal
Bot sekmesinden **Server Members Intent** etkinleştir. Token'ı kimseyle paylaşma ve GitHub'a yükleme.

## Bot izinleri
View Channels, Send Messages, Embed Links, Read Message History, Manage Channels, Manage Messages, Moderate Members, Kick Members, Ban Members.

Bot rolünü işlem yapacağı rollerin üstüne taşı. Sunucu sahibi ve bot rolünden yüksek roller üzerinde moderasyon yapamaz.

## Karşılama ve log
`/ayar-kanal tür:Karşılama kanal:#hos-geldin`
`/ayar-kanal tür:Log kanal:#bot-log`

## Ticket
`/ticket-panel` komutunu destek panelinin durmasını istediğin kanalda çalıştır. İsteğe bağlı olarak `data/database.json` içinde sunucuya ait `ticketCategory` alanı kategori ID'siyle doldurulabilir.

## Hosting
Botun sürekli çalışması için Node.js worker ve kalıcı disk sağlayan bir hosting kullan. `data/database.json` dosyası yeniden başlatmalarda korunmalıdır. GitHub Actions botu 7/24 çalıştırmaz.

## Güvenlik
- `.env` dosyasını asla commit etme.
- Token sızarsa Discord Developer Portal üzerinden yenile.
- Gerçek sunucuda kullanmadan önce test sunucusunda komutları dene.
