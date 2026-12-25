// Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.DISCORD_ID = '123456789012345678';
console.error = () => {}; // the failures below are on purpose

const song = {
  type: 2, name: 'Spotify', details: 'Night Ferry', state: 'Mara; Juno', assets: { large_image: 'spotify:abc' },
  timestamps: { start: Date.now() - 60_000, end: Date.now() + 60_000 },
};
const game = { type: 0, name: 'Chess', application_id: '42' };
const present = (activities, user) => ({
  data: { discord_user: { username: 'ali', global_name: 'Ali', avatar: 'a1', ...user }, discord_status: 'dnd', activities },
});

// What each service answers: a value, a status code, or null when it is down.
let lanyard, badges, pictures;
globalThis.fetch = async url => {
  const answer = url.includes('lanyard') ? lanyard : url.includes('dstn') ? badges : pictures;
  if (answer === null) throw new Error('down');
  if (typeof answer === 'number') return new Response('', { status: answer });
  return typeof answer === 'string' ? new Response(answer, { headers: { 'content-type': 'image/png' } }) : Response.json(answer);
};
test.beforeEach(() => {
  lanyard = present([]);
  badges = { badges: [{ icon: 'nitro' }, { icon: 'boost' }] };
  pictures = 'picture';
});

const load = async () => (await import(`./api/card.mjs?${Math.random()}`)).default; // every test starts with an empty memory
const render = async handler => {
  let svg;
  await handler({}, { setHeader() {}, status(code) { assert.equal(code, 200); return this; }, send(body) { svg = body; } });
  return svg;
};
const count = (svg, part) => svg.split(part).length - 1;

test('shows the profile, the badges and the song', async () => {
  lanyard = present([{ type: 4, state: 'only tea', emoji: { name: '🍵' } }, song]);
  const svg = await render(await load());
  for (const part of ['>Ali</p>', '<span>ali</span>', '🍵 only tea', 'Spotify dinliyor', 'Night Ferry', 'Mara, Juno', '<animate']) assert.ok(svg.includes(part), part);
  assert.equal(count(svg, '<img src="data:image/png'), 2);
  lanyard = present([{ type: 3, name: 'YouTube', details: 'Cats' }]);
  assert.ok((await render(await load())).includes('YouTube izliyor'));
});

test('shows the game when music plays behind it, and no activity block when idle', async () => {
  lanyard = present([song, game]);
  const svg = await render(await load());
  assert.ok(svg.includes('Chess') && !svg.includes('Night Ferry') && !svg.includes('<animate'));
  lanyard = present([]);
  assert.ok((await render(await load())).includes('height="200" role'));
});

test('escapes names and drops characters XML does not allow', async () => {
  lanyard = present([], { global_name: '<script>&"\u0000\u0007\uD800é😀' });
  const svg = await render(await load());
  assert.ok(svg.includes('&#60;script&#62;&#38;&#34;é😀</p>'));
  assert.ok(!svg.includes('<script'));
});

test('keeps working while a service is down', async () => {
  const handler = await load();
  lanyard = present([song]);
  await render(handler);
  badges = null;
  assert.equal(count(await render(handler), '<img src="data:image/png'), 2, 'last badges');
  lanyard = null;
  assert.ok((await render(handler)).includes('Night Ferry'), 'last card');
  assert.ok((await render(await load())).includes('şu an alınamıyor'), 'nothing to show yet');
  lanyard = present([song]);
  pictures = null;
  assert.ok((await render(await load())).includes('Night Ferry'), 'card without pictures');
});

test('says what is missing in the setup, and hides the card after leaving Lanyard', async () => {
  const handler = await load();
  assert.ok((await render(handler)).includes('Ali'));
  lanyard = 404;
  const svg = await render(handler);
  assert.ok(svg.includes('Lanyard sunucusuna katıl') && !svg.includes('Ali'));
  const id = process.env.DISCORD_ID;
  process.env.DISCORD_ID = 'ali';
  assert.ok((await render(handler)).includes("DISCORD_ID'ye"));
  process.env.DISCORD_ID = id;
});
