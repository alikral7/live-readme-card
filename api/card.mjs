// Draws your live Discord profile as one SVG for a GitHub README.
// Runs as a Vercel function at /api/card and needs the DISCORD_ID environment variable.

const CDN = 'https://cdn.discordapp.com';
const BG = '#1a1b1e';
const TEXT = '#f2f3f5';
const LABELS = { 0: 'Oynuyor', 1: 'Yayında', 2: 'Dinliyor', 3: 'İzliyor', 5: 'Yarışıyor' };
const DOTS = {
  online: '<circle r="17" fill="#43a25a"/>',
  idle: `<circle r="17" fill="#ca9654"/><circle cx="-7" cy="-7" r="12" fill="${BG}"/>`,
  dnd: `<circle r="17" fill="#d83a42"/><rect x="-10" y="-3.5" width="20" height="7" rx="3.5" fill="${BG}"/>`,
  offline: `<circle r="17" fill="#82838b"/><circle r="8" fill="${BG}"/>`,
};

const get = async (url, ms) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw Object.assign(new Error(`${res.status} ${url}`), { status: res.status });
  return res;
};
const json = async (url, ms) => (await get(url, ms)).json();

// A picture's URL changes when the picture does, so a downloaded one can be reused.
// A picture that fails leaves a gap in the card instead of breaking it.
const pictures = new Map();
const picture = async source => {
  try {
    const url = await source;
    if (!url) return '';
    if (!pictures.has(url)) {
      const res = await get(url, 3000);
      const type = res.headers.get('content-type');
      const bytes = Buffer.from(await res.arrayBuffer());
      if (!/^image\/[\w.+-]+$/.test(type)) throw new Error(`not a picture: ${url}`);
      if (bytes.length > 1_000_000) throw new Error(`too large: ${url}`); // Vercel refuses responses over 4.5 MB
      if (pictures.size > 50) pictures.clear();
      pictures.set(url, `data:${type};base64,${bytes.toString('base64')}`);
    }
    return pictures.get(url);
  } catch (e) {
    console.error(`Picture skipped: ${e.message}`);
    return '';
  }
};

const artUrl = async ({ assets, application_id: app }) => {
  const art = assets?.large_image;
  if (art?.startsWith('spotify:')) return `https://i.scdn.co/image/${art.slice(8)}`;
  if (art?.startsWith('mp:')) return `https://media.discordapp.net/${art.slice(3)}`;
  if (art) return `${CDN}/app-assets/${app}/${art}.png`;
  const { icon } = await json(`https://discord.com/api/v10/applications/${app}/rpc`, 2000);
  return `${CDN}/app-icons/${app}/${icon}.png?size=256`;
};

// People write these names and titles: escape them and drop characters that XML does not allow.
const esc = s => String(s)
  .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
  .replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

const frame = (height, title, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 ${height}" width="800" height="${height}" role="img" aria-label="${esc(title)}">
<style>div{display:flex;flex-direction:column;justify-content:center;font:22px/32px "gg sans","Segoe UI","Noto Sans",Helvetica,Arial,sans-serif;color:#b5bac1}
p{margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.name{font-size:42px;line-height:50px;font-weight:700;color:${TEXT}}.title{font-size:30px;line-height:40px;font-weight:700;color:${TEXT}}
.user{display:flex;align-items:center;gap:12px;font-size:24px;line-height:44px;color:${TEXT}}.user span{overflow:hidden;text-overflow:ellipsis}.badges{display:flex;flex:none;gap:6px;padding:5px 9px;border-radius:11px;background:#070405c7}
.badges img{display:block;width:32px;height:32px}.emoji{height:24px;margin-right:6px;vertical-align:-4px}</style>
<clipPath id="card"><rect width="800" height="${height}" rx="12"/></clipPath><clipPath id="avatar"><circle cx="110" cy="100" r="66"/></clipPath><clipPath id="art"><rect x="44" y="208" width="132" height="132" rx="12"/></clipPath>
<g clip-path="url(#card)"><rect width="800" height="${height}" fill="${BG}"/>
${body}
</g>
</svg>
`;

const text = (y, height, html, x = 206, width = 560) =>
  `<foreignObject x="${x}" y="${y}" width="${width}" height="${height}"><div xmlns="http://www.w3.org/1999/xhtml" style="height:${height}px">${html}</div></foreignObject>`;

const message = words => frame(80, words, text(0, 80, `<p>${esc(words)}</p>`, 32, 736));

const drawActivity = (activity, art) => {
  const { type, name, details, state, timestamps: { start, end } = {} } = activity;
  // Music and video apps put the interesting part in `details`, games put it in `name`.
  const media = details && (type === 2 || type === 3);
  const lines = (media ? [state?.replaceAll('; ', ', ')] : [details, state]).filter(Boolean);
  const left = Math.max(0, end - Date.now());
  const played = 560 * Math.max(0, 1 - left / (end - start));
  const bar = start && end;
  return `<g clip-path="url(#art)"><rect x="44" y="208" width="132" height="132" fill="#ffffff14"/>${art && `<image href="${art}" x="44" y="208" width="132" height="132" preserveAspectRatio="xMidYMid slice"/>`}</g>
${text(208, bar ? 114 : 132, `<p>${esc(media ? `${name} ${LABELS[type].toLocaleLowerCase('tr')}` : LABELS[type])}</p><p class="title">${esc(media ? details : name)}</p>${lines.map(l => `<p>${esc(l)}</p>`).join('')}`)}
${bar ? `<rect x="206" y="330" width="560" height="6" rx="3" fill="#ffffff26"/><rect x="206" y="330" width="${played}" height="6" rx="3" fill="${TEXT}"><animate attributeName="width" to="560" dur="${left}ms" fill="freeze"/></rect>` : ''}`;
};

let badges = []; // the last ones seen, for when the badge service is down

async function card(id) {
  const [{ data }, icons] = await Promise.all([
    json(`https://api.lanyard.rest/v1/users/${id}`, 4000),
    json(`https://dcdn.dstn.to/profile/${id}`, 2000).then(p => p.badges.map(b => b.icon)).catch(() => badges),
  ]);
  badges = icons;
  const user = data.discord_user;
  const status = data.activities.find(a => a.type === 4);
  // A game says more than the music behind it, so Spotify comes last.
  const [activity] = data.activities.filter(a => a.type in LABELS).sort((a, b) => (a.name === 'Spotify') - (b.name === 'Spotify'));
  const plateAsset = user.collectibles?.nameplate?.asset;
  const [avatar, plate, emoji, art, ...badgeImages] = await Promise.all([
    user.avatar ? `${CDN}/avatars/${id}/${user.avatar}.png?size=256` : `${CDN}/embed/avatars/${(BigInt(id) >> 22n) % 6n}.png`,
    plateAsset && `${CDN}/assets/collectibles/${plateAsset}static.png`,
    status?.emoji?.id && `${CDN}/emojis/${status.emoji.id}.png?size=48`,
    activity && artUrl(activity),
    ...badges.map(icon => `${CDN}/badge-icons/${icon}.png`),
  ].map(picture));
  const name = user.global_name || user.username;
  const mood = [status?.emoji && !status.emoji.id && status.emoji.name, status?.state].filter(Boolean).join(' ');
  const shownBadges = badgeImages.filter(Boolean).map(b => `<img src="${b}" alt=""/>`).join('');

  return frame(activity ? 374 : 200, `${name}, Discord profili`, `${plate && `<image href="${plate}" x="-267" width="1067" height="200"/>`}
${avatar && `<image href="${avatar}" x="44" y="34" width="132" height="132" clip-path="url(#avatar)"/>`}
<g transform="translate(156 146)"><circle r="24" fill="${BG}"/>${DOTS[data.discord_status] ?? DOTS.offline}</g>
${text(0, 200, `<p class="name">${esc(name)}</p><p class="user"><span>${esc(user.username)}</span>${shownBadges && `<span class="badges">${shownBadges}</span>`}</p>
${mood || emoji ? `<p>${emoji && `<img class="emoji" src="${emoji}" alt=""/>`}${esc(mood)}</p>` : ''}`)}
${activity ? drawActivity(activity, art) : ''}`);
}

let last = ''; // shown while Lanyard does not answer

export default async function handler(req, res) {
  const id = process.env.DISCORD_ID?.trim();
  let svg;
  try {
    svg = /^\d{17,20}$/.test(id) ? (last = await card(id)) : message("Vercel'de DISCORD_ID'ye Discord ID'ni yaz, sonra Redeploy'a bas.");
  } catch (e) {
    console.error(`Card not refreshed: ${e.message}`);
    svg = e.status === 404
      ? message("Discord'da Lanyard sunucusuna katıl, sonra bu sayfayı yenile.")
      : last || message('Discord durumu şu an alınamıyor. Bir dakika sonra tekrar dene.');
  }
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  // GitHub's image proxy ignores no-store and then keeps an old card for minutes. It does follow a short max-age.
  res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=30');
  res.setHeader('Vercel-CDN-Cache-Control', 'max-age=15');
  res.status(200).send(svg); // also for messages: GitHub shows a broken image for any other status
}
