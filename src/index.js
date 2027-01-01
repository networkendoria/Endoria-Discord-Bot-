require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");
const {
  Client, GatewayIntentBits, Partials, REST, Routes,
  SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder,
  ChannelType
} = require("discord.js");

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;
if (!token || !clientId || !guildId) {
  console.error("DISCORD_TOKEN, CLIENT_ID ve GUILD_ID .env dosyasında tanımlanmalı.");
  process.exit(1);
}

const dataDir = path.join(process.cwd(), "data");
fs.mkdirSync(dataDir, { recursive: true });
const dbPath = path.join(dataDir, "database.json");
let db = { guilds: {}, reports: [] };
try {
  if (fs.existsSync(dbPath)) db = { ...db, ...JSON.parse(fs.readFileSync(dbPath, "utf8")) };
} catch (error) {
  console.error("Veritabanı okunamadı:", error.message);
}
function save() {
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
}
function guildData(id) {
  db.guilds[id] ??= { warnings: {}, welcomeChannel: null, logChannel: null, ticketCategory: null, minecraftHost: process.env.MINECRAFT_HOST || null, minecraftPort: Number(process.env.MINECRAFT_PORT || 25565) };
  return db.guilds[id];
}
function isStaff(member) {
  return member.permissions.has(PermissionFlagsBits.ManageMessages) || member.permissions.has(PermissionFlagsBits.ModerateMembers);
}
function log(guild, text) {
  const channelId = guildData(guild.id).logChannel;
  const channel = channelId && guild.channels.cache.get(channelId);
  if (channel?.isTextBased()) channel.send({ embeds: [new EmbedBuilder().setColor(0x8b5cf6).setDescription(text).setTimestamp()] }).catch(() => {});
}

const commands = [
  new SlashCommandBuilder().setName("yardim").setDescription("Bot komutlarını gösterir."),
  new SlashCommandBuilder().setName("ping").setDescription("Bot gecikmesini gösterir."),
  new SlashCommandBuilder().setName("profil").setDescription("Discord profil bilgilerini gösterir.")
    .addUserOption(o => o.setName("uye").setDescription("Bilgileri gösterilecek üye")),
  new SlashCommandBuilder().setName("sunucu").setDescription("Endoria Minecraft sunucusunun durumunu gösterir."),
  new SlashCommandBuilder().setName("rapor").setDescription("Bir üyeyi yetkililere raporlar.")
    .addUserOption(o => o.setName("uye").setDescription("Raporlanacak üye").setRequired(true))
    .addStringOption(o => o.setName("sebep").setDescription("Rapor sebebi").setRequired(true).setMaxLength(500)),
  new SlashCommandBuilder().setName("uyar").setDescription("Bir üyeye uyarı verir.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName("uye").setDescription("Uyarılacak üye").setRequired(true))
    .addStringOption(o => o.setName("sebep").setDescription("Uyarı sebebi").setRequired(true)),
  new SlashCommandBuilder().setName("uyarilar").setDescription("Üyenin uyarı geçmişini gösterir.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName("uye").setDescription("Kontrol edilecek üye").setRequired(true)),
  new SlashCommandBuilder().setName("timeout").setDescription("Üyeyi geçici olarak susturur.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName("uye").setDescription("Susturulacak üye").setRequired(true))
    .addIntegerOption(o => o.setName("dakika").setDescription("Süre (dakika)").setRequired(true).setMinValue(1).setMaxValue(40320))
    .addStringOption(o => o.setName("sebep").setDescription("Sebep")),
  new SlashCommandBuilder().setName("kick").setDescription("Üyeyi sunucudan atar.")
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption(o => o.setName("uye").setDescription("Atılacak üye").setRequired(true))
    .addStringOption(o => o.setName("sebep").setDescription("Sebep")),
  new SlashCommandBuilder().setName("ban").setDescription("Üyeyi sunucudan yasaklar.")
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption(o => o.setName("uye").setDescription("Yasaklanacak üye").setRequired(true))
    .addStringOption(o => o.setName("sebep").setDescription("Sebep")),
  new SlashCommandBuilder().setName("ayar-kanal").setDescription("Karşılama veya log kanalını ayarlar.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption(o => o.setName("tur").setDescription("Kanal türü").setRequired(true).addChoices({name:"Karşılama",value:"welcome"},{name:"Log",value:"log"}))
    .addChannelOption(o => o.setName("kanal").setDescription("Kanal").setRequired(true).addChannelTypes(ChannelType.GuildText)),
  new SlashCommandBuilder().setName("ticket-panel").setDescription("Bu kanala destek talebi paneli gönderir.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName("site").setDescription("Endoria Network web sitesini gösterir."),
  new SlashCommandBuilder().setName("kanal-olustur").setDescription("Yeni metin kanalı oluşturur.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(o => o.setName("isim").setDescription("Kanal adı").setRequired(true).setMaxLength(90)),
  new SlashCommandBuilder().setName("kanal-sil").setDescription("Bir kanalı siler.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption(o => o.setName("kanal").setDescription("Silinecek kanal").setRequired(true)),
  new SlashCommandBuilder().setName("rol-olustur").setDescription("Yeni rol oluşturur.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(o => o.setName("isim").setDescription("Rol adı").setRequired(true).setMaxLength(90)),
  new SlashCommandBuilder().setName("rol-ver").setDescription("Bir üyeye rol verir.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addUserOption(o => o.setName("uye").setDescription("Üye").setRequired(true))
    .addRoleOption(o => o.setName("rol").setDescription("Verilecek rol").setRequired(true)),
  new SlashCommandBuilder().setName("rol-al").setDescription("Bir üyeden rol alır.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addUserOption(o => o.setName("uye").setDescription("Üye").setRequired(true))
    .addRoleOption(o => o.setName("rol").setDescription("Alınacak rol").setRequired(true)),
  new SlashCommandBuilder().setName("temizle").setDescription("Kanaldaki son mesajları topluca siler.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(o => o.setName("adet").setDescription("1-100 arası mesaj").setRequired(true).setMinValue(1).setMaxValue(100)),
  new SlashCommandBuilder().setName("kilitle").setDescription("Mevcut kanalı üyelerin mesajlarına kapatır.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName("kilit-ac").setDescription("Mevcut kanalda mesaj göndermeyi açar.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName("duyuru").setDescription("Seçilen kanala duyuru gönderir.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption(o => o.setName("kanal").setDescription("Duyuru kanalı").setRequired(true).addChannelTypes(ChannelType.GuildText))
    .addStringOption(o => o.setName("baslik").setDescription("Duyuru başlığı").setRequired(true).setMaxLength(200))
    .addStringOption(o => o.setName("metin").setDescription("Duyuru metni").setRequired(true).setMaxLength(3500))
].map(c => c.toJSON());

async function deployCommands() {
  const rest = new REST({ version: "10" }).setToken(token);
  await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
  console.log("Slash komutları sunucuya yüklendi.");
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
  partials: [Partials.GuildMember]
});

client.once("ready", () => console.log(`Endoria bot aktif: ${client.user.tag}`));

const greetingCooldown = new Map();
const normalizeText = value => value.toLocaleLowerCase("tr-TR")
  .replace(/[.,!?;:(){}*_~"'’]/g, " ").replace(/\s+/g, " ").trim();
client.on("messageCreate", async message => {
  if (!message.guild || message.author.bot || !message.content) return;
  const text = normalizeText(message.content);
  if (!text || text.length > 180) return;
  const now = Date.now();
  if (now - (greetingCooldown.get(message.author.id) || 0) < 7000) return;
  let reply = null;
  if (/^(sa|s a|selam|selamlar|selamun aleykum|selamün aleyküm|selamünaleyküm)$/.test(text))
    reply = /^(sa|s a)$/.test(text) ? "Aleyküm selam! Hoş geldin. 👋" : "Ve aleyküm selam! Hoş geldin. 👋";
  else if (/^(iyi geceler|hayırlı geceler)$/.test(text)) reply = "Sana da iyi geceler, güzel bir gece olsun. 🌙";
  else if (/^(günaydın|gunaydin)$/.test(text)) reply = "Günaydın! Güzel bir gün geçirmeni dileriz. ☀️";
  else if (/^(iyi akşamlar|iyi aksamlar)$/.test(text)) reply = "İyi akşamlar! ✨";
  else if (/^(iyi günler|iyi gunler)$/.test(text)) reply = "Sana da iyi günler! 👋";
  else if (/^(naber|ne haber|nasılsın|nasilsin)$/.test(text)) reply = "İyidir, teşekkürler! Sen nasılsın? 💜";
  else if (/^(hoş bulduk|hos bulduk)$/.test(text)) reply = "Hoş geldin, Endoria'da iyi eğlenceler! 💜";
  if (reply) {
    greetingCooldown.set(message.author.id, now);
    await message.reply({ content: reply, allowedMentions: { repliedUser: false } }).catch(() => {});
  }
});

client.on("guildMemberAdd", member => {
  const channelId = guildData(member.guild.id).welcomeChannel;
  const channel = channelId && member.guild.channels.cache.get(channelId);
  if (channel?.isTextBased()) channel.send(`Hoş geldin ${member}! **Endoria Network** sunucusuna katıldığın için teşekkürler. 🎉`).catch(() => {});
  log(member.guild, `📥 ${member.user.tag} sunucuya katıldı.`);
});

client.on("guildMemberRemove", member => log(member.guild, `📤 ${member.user.tag} sunucudan ayrıldı.`));

client.on("interactionCreate", async interaction => {
  if (interaction.isButton() && interaction.customId === "endoria_ticket_create") {
    const g = guildData(interaction.guildId);
    const existing = interaction.guild.channels.cache.find(c => c.name === `destek-${interaction.user.id}`);
    if (existing) return interaction.reply({ content: `Açık talebin zaten var: ${existing}`, ephemeral: true });
    const channel = await interaction.guild.channels.create({
      name: `destek-${interaction.user.username.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 12)}`,
      type: ChannelType.GuildText,
      parent: g.ticketCategory || undefined,
      permissionOverwrites: [
        { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
        { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] }
      ]
    });
    await channel.send({ content: `${interaction.user} destek talebin açıldı. Yetkililer seninle ilgilenecek.`, components: [{ type: 1, components: [{ type: 2, style: 4, label: "Talebi Kapat", custom_id: "endoria_ticket_close" }] }] });
    return interaction.reply({ content: `Talebin oluşturuldu: ${channel}`, ephemeral: true });
  }
  if (interaction.isButton() && interaction.customId === "endoria_ticket_close") {
    await interaction.channel.permissionOverwrites.edit(interaction.user.id, { SendMessages: false }).catch(() => {});
    return interaction.reply({ content: "Talep kapatıldı. Yetkililer kanalı silebilir." });
  }
  if (!interaction.isChatInputCommand()) return;
  const { commandName, guild, member } = interaction;
  try {
    if (commandName === "yardim") {
      const e = new EmbedBuilder().setColor(0x8b5cf6).setTitle("Endoria Network | Komutlar")
        .setDescription("**Genel**\n/yardim · /ping · /profil · /sunucu · /rapor\n\n**Yetkili**\n/uyar · /uyarilar · /timeout · /kick · /ban · /ayar-kanal\n\n**Sunucu yönetimi**\n/kanal-olustur · /kanal-sil · /rol-olustur · /rol-ver · /rol-al · /temizle · /kilitle · /kilit-ac · /duyuru\n\n**Web**\n/site\n\n**Destek**\n/ticket-panel");
      return interaction.reply({ embeds: [e], ephemeral: true });
    }
    if (commandName === "site") return interaction.reply({ content: "🌐 **Endoria Network**\nhttps://networkendoria.github.io/Endoria-Network/" });
    if (commandName === "kanal-olustur") {
      const name = interaction.options.getString("isim").toLowerCase().replace(/[^a-z0-9ğüşöçıİ-]/gi, "-").replace(/-+/g, "-").slice(0, 90);
      const channel = await guild.channels.create({ name, type: ChannelType.GuildText, reason: `Kanalı oluşturan: ${interaction.user.tag}` });
      return interaction.reply({ content: `✅ Kanal oluşturuldu: ${channel}`, ephemeral: true });
    }
    if (commandName === "kanal-sil") {
      const channel = interaction.options.getChannel("kanal");
      await channel.delete(`Kanalı silen: ${interaction.user.tag}`);
      return interaction.reply({ content: "✅ Kanal silindi.", ephemeral: true });
    }
    if (commandName === "rol-olustur") {
      const role = await guild.roles.create({ name: interaction.options.getString("isim"), reason: `Oluşturan: ${interaction.user.tag}` });
      return interaction.reply({ content: `✅ Rol oluşturuldu: <@&${role.id}>`, ephemeral: true });
    }
    if (commandName === "rol-ver" || commandName === "rol-al") {
      const user = interaction.options.getUser("uye"), role = interaction.options.getRole("rol");
      const target = await guild.members.fetch(user.id);
      if (role.managed || role.position >= guild.members.me.roles.highest.position) return interaction.reply({ content: "Bu rol botun rol hiyerarşisinin üstünde veya entegrasyon tarafından yönetiliyor.", ephemeral: true });
      if (commandName === "rol-ver") await target.roles.add(role); else await target.roles.remove(role);
      return interaction.reply({ content: `✅ ${role.name} rolü ${user.tag} üyesi için güncellendi.`, ephemeral: true });
    }
    if (commandName === "temizle") {
      const amount = interaction.options.getInteger("adet");
      const deleted = await interaction.channel.bulkDelete(amount, true);
      return interaction.reply({ content: `🧹 ${deleted.size} mesaj silindi. Discord 14 günden eski mesajları toplu silemez.`, ephemeral: true });
    }
    if (commandName === "kilitle" || commandName === "kilit-ac") {
      await interaction.channel.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: commandName === "kilit-ac" });
      return interaction.reply({ content: commandName === "kilitle" ? "🔒 Kanal kilitlendi." : "🔓 Kanalın mesaj izni açıldı." });
    }
    if (commandName === "duyuru") {
      const channel = interaction.options.getChannel("kanal");
      const embed = new EmbedBuilder().setColor(0x8b5cf6).setTitle(interaction.options.getString("baslik")).setDescription(interaction.options.getString("metin")).setFooter({ text: "Endoria Network • Resmî Duyuru" }).setTimestamp();
      await channel.send({ embeds: [embed] });
      return interaction.reply({ content: `✅ Duyuru ${channel} kanalına gönderildi.`, ephemeral: true });
    }
    if (commandName === "ping") return interaction.reply(`🏓 Pong! ${client.ws.ping} ms`);
    if (commandName === "profil") {
      const user = interaction.options.getUser("uye") || interaction.user;
      const m = await guild.members.fetch(user.id).catch(() => null);
      const e = new EmbedBuilder().setColor(0x8b5cf6).setTitle(user.tag).setThumbnail(user.displayAvatarURL())
        .addFields({name:"Kullanıcı ID",value:user.id},{name:"Hesap oluşturma",value:`<t:${Math.floor(user.createdTimestamp/1000)}:R>`},{name:"Sunucuya katılma",value:m?.joinedTimestamp ? `<t:${Math.floor(m.joinedTimestamp/1000)}:R>` : "Bilinmiyor"});
      return interaction.reply({ embeds: [e] });
    }
    if (commandName === "sunucu") {
      const g = guildData(guild.id);
      if (!g.minecraftHost || /^BURAYA_|^YOUR_|example\\./i.test(g.minecraftHost)) return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x8b5cf6).setTitle("Endoria Minecraft").setDescription("🌌 Minecraft sunucumuzun adresi **yakında açıklanacak**. Duyurular için Discord sunucumuzu takipte kal!")] });
      const url = `https://api.mcsrvstat.us/3/${encodeURIComponent(g.minecraftHost)}:${g.minecraftPort}`;
      const response = await fetch(url);
      const s = await response.json();
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(s.online ? 0x22c55e : 0xef4444).setTitle("Endoria Minecraft Durumu").setDescription(s.online ? "🟢 Sunucu çevrimiçi" : "🔴 Sunucu çevrimdışı").addFields({name:"Adres",value:`${g.minecraftHost}:${g.minecraftPort}`},{name:"Oyuncular",value:s.online ? `${s.players?.online ?? 0}/${s.players?.max ?? "?"}` : "0"})] });
    }
    if (commandName === "rapor") {
      const target = interaction.options.getUser("uye");
      const reason = interaction.options.getString("sebep");
      db.reports.push({ guildId: guild.id, userId: target.id, reporterId: interaction.user.id, reason, at: Date.now() }); save();
      log(guild, `🚨 Rapor: <@${target.id}> · Bildiren: <@${interaction.user.id}> · Sebep: ${reason}`);
      return interaction.reply({ content: "Raporun yetkililere iletildi. Teşekkürler.", ephemeral: true });
    }
    if (commandName === "ayar-kanal") {
      const type = interaction.options.getString("tur");
      const channel = interaction.options.getChannel("kanal");
      const g = guildData(guild.id);
      if (type === "welcome") g.welcomeChannel = channel.id; else g.logChannel = channel.id;
      save();
      return interaction.reply({ content: `✅ ${type === "welcome" ? "Karşılama" : "Log"} kanalı ${channel} olarak ayarlandı.`, ephemeral: true });
    }
    if (commandName === "ticket-panel") {
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x8b5cf6).setTitle("Endoria Destek Merkezi").setDescription("Destek ekibine ulaşmak için aşağıdaki butona basarak özel bir talep kanalı açabilirsin.")], components: [{ type: 1, components: [{ type: 2, style: 1, label: "Destek Talebi Oluştur", custom_id: "endoria_ticket_create" }] }] });
    }
    if (["uyar","uyarilar","timeout","kick","ban"].includes(commandName)) {
      if (!isStaff(member)) return interaction.reply({ content: "Bu komut için yetkin yok.", ephemeral: true });
      const target = interaction.options.getUser("uye");
      const targetMember = await guild.members.fetch(target.id).catch(() => null);
      if (!targetMember) return interaction.reply({ content: "Üye bulunamadı.", ephemeral: true });
      const g = guildData(guild.id);
      g.warnings[target.id] ??= [];
      if (commandName === "uyarilar") return interaction.reply({ content: g.warnings[target.id].length ? g.warnings[target.id].map((w,i) => `${i+1}. ${w.reason} — <@!${w.staffId}>`).join("\n") : "Bu üyenin kaydı yok.", ephemeral: true });
      const reason = interaction.options.getString("sebep") || "Sebep belirtilmedi";
      if (commandName === "uyar") {
        g.warnings[target.id].push({ reason, staffId: interaction.user.id, at: Date.now() }); save();
      } else if (commandName === "timeout") {
        await targetMember.timeout(interaction.options.getInteger("dakika") * 60_000, reason);
      } else if (commandName === "kick") {
        if (!targetMember.kickable) return interaction.reply({ content: "Bu üyeyi atamıyorum. Bot rolü hiyerarşisini kontrol et.", ephemeral: true });
        await targetMember.kick(reason);
      } else if (commandName === "ban") {
        if (!targetMember.bannable) return interaction.reply({ content: "Bu üyeyi yasaklayamıyorum. Bot rolü hiyerarşisini kontrol et.", ephemeral: true });
        await targetMember.ban({ reason });
      }
      log(guild, `🛡️ ${commandName} işlemi · ${target.tag} · Yetkili: ${interaction.user.tag} · ${reason}`);
      return interaction.reply({ content: `✅ İşlem tamamlandı: ${commandName} — ${target.tag}`, ephemeral: true });
    }
  } catch (error) {
    console.error(error);
    const msg = { content: "İşlem sırasında hata oluştu. Bot izinlerini ve rol sıralamasını kontrol et.", ephemeral: true };
    if (interaction.replied || interaction.deferred) await interaction.followUp(msg).catch(() => {});
    else await interaction.reply(msg).catch(() => {});
  }
});

async function main() {
  await deployCommands();
  await client.login(token);
}
main().catch(error => { console.error("Başlatma hatası:", error); process.exit(1); });
