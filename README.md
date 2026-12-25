# Discord card for your GitHub README

[Türkçe](#türkçe)

![Example card with a name, badges, a custom status and the song that is playing](preview.png)

Shows your Discord profile on GitHub, live: status, custom status, nameplate, Nitro and boost badges, and the game or song you have on. One file, no dependencies, runs on Vercel's free plan.

## Set it up

1. Join the [Lanyard server](https://discord.gg/UrXF2cfJ7F) on Discord and stay in it. Its bot is what makes your status readable.
2. Deploy your own copy. When Vercel asks for `DISCORD_ID`, paste your Discord user ID.

   [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Falikral7%2Fdiscord-readme-card&env=DISCORD_ID&envDescription=Your%20Discord%20user%20ID&project-name=discord-readme-card)

   To copy your ID, turn on Developer Mode in Discord's Advanced settings, then right-click your name and choose Copy User ID.
3. Add this to your README, with your ID and the address Vercel gave you. The address on its own shows a 404, because the card is at `/api/card`.

   ```html
   <a href="https://discord.com/users/YOUR_ID"><img src="https://YOUR_PROJECT.vercel.app/api/card" width="100%" alt="My Discord profile"></a>
   ```

## Good to know

- **It is public.** While you are in the Lanyard server, anyone can read your status and activity through its API. Leave the server to stop that.
- **It runs about a minute behind.** The card is a picture, so it changes when the page is reloaded, and GitHub keeps each copy for 30 seconds.
- **Badges come from an unofficial service** (dcdn.dstn.to), because Lanyard does not send them. While it is down, the card shows the last badges it saw, or none.
- **Your copy shows only you.** The ID is set on the server, so nobody can use your Vercel quota for their own card.

Run the tests with `node --test`.

## Türkçe

Discord profilini GitHub'da canlı gösterir: durumun, özel durum yazın, isim plakan, Nitro ve boost rozetlerin, o an oynadığın oyun ya da dinlediğin şarkı. Tek dosya, ek paket yok, Vercel'in ücretsiz planında çalışır.

1. Discord'da [Lanyard sunucusuna](https://discord.gg/UrXF2cfJ7F) katıl ve sunucuda kal. Durumunu okunur yapan, oradaki bot.
2. Yukarıdaki **Deploy** düğmesiyle kendi kopyanı kur. Vercel `DISCORD_ID` isteyince Discord kullanıcı kimliğini yapıştır. Kimliği kopyalamak için Discord'un Gelişmiş ayarlarından Geliştirici Modu'nu aç, sonra adına sağ tıkla.
3. Yukarıdaki HTML satırını kendi kimliğin ve Vercel'in verdiği adresle README'ne ekle. Adresi tek başına açınca 404 görmen normal, kart `/api/card` altında.

Bilmen gerekenler:

- **Herkese açık.** Lanyard sunucusunda olduğun sürece durumunu ve ne yaptığını herkes görebilir. İstemezsen sunucudan çık.
- **Yaklaşık bir dakika geriden gelir** ve sayfa yenilenince değişir.
- **Rozetler resmi olmayan bir servisten gelir** (dcdn.dstn.to). Servis kapalıyken kart son gördüğü rozetleri gösterir ya da rozetsiz çizilir.

## Credits

Status data comes from [Lanyard](https://github.com/Phineas/lanyard). [lanyard-profile-readme](https://github.com/cnrad/lanyard-profile-readme) had the idea of a Discord card in a README first. Not affiliated with Discord. [MIT license](LICENSE).
