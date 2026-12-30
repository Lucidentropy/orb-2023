import assert from 'node:assert/strict';
import path from 'node:path';
import { after, beforeEach, test } from 'node:test';
import { ChannelType } from 'discord.js';
import { createServer } from 'vite';

const settings = (globalThis.relaySettings = new Map());
const modules = {
	'$lib/server/db': `
		export const sql = async (parts, key, value) => {
			const rows = globalThis.relaySettings;
			if (parts[0].includes('INSERT')) return void rows.set(key, value);
			return rows.has(key) ? [{ value: rows.get(key) }] : [];
		};`,
	'$lib/server/orbot/lease': 'export const holdsLease = async () => true;',
	'$lib/server/orbot/client': 'export const orbotContext = () => globalThis.relayContext;',
	'$lib/server/notFound': 'export const notFound = () => new Response("", { status: 404 });'
};
const vite = await createServer({
	configFile: false,
	envDir: false,
	appType: 'custom',
	cacheDir: path.resolve('node_modules/.vite-orbot-relay-test'),
	optimizeDeps: { noDiscovery: true },
	server: { middlewareMode: true, hmr: false, ws: false, watch: null },
	plugins: [
		{
			name: 'orbot-relay-test-env',
			enforce: 'pre',
			resolveId(id, importer) {
				if (id in modules) return '\0' + id;
				if (id.startsWith('$lib/'))
					return this.resolve(path.resolve('src/lib', id.slice(5)), importer, { skipSelf: true });
			},
			load(id) {
				if (id.startsWith('\0') && id.slice(1) in modules) return modules[id.slice(1)];
			}
		}
	]
});
after(() => vite.close());
const relay = await vite.ssrLoadModule('/src/lib/server/orbot/relay.ts');
const { GET, POST, PATCH, DELETE } = await vite.ssrLoadModule(
	'/src/routes/api/orbot/relay/+server.ts'
);

const CHANNEL = '100000000000000001';
const OTHER = '100000000000000002';
const THREAD = '100000000000000003';
const OTHER_THREAD = '100000000000000004';
const OWN = '300000000000000001';
const BOARD = '300000000000000002';
const THEIRS = '300000000000000003';
const ELSEWHERE = '300000000000000004';
const NOW = Date.now();
const user = (id, username) => ({ id, username, global_name: null });
const message = (n, extra = {}) => ({
	id: String(200000000000000000n + BigInt(n)),
	channel_id: CHANNEL,
	timestamp: new Date(NOW - (300 - n) * 60_000).toISOString(),
	author: user('7', 'pilot'),
	content: `message ${n}`,
	mentions: [],
	attachments: [],
	embeds: [],
	...extra
});

let history, sent, reads, allowed, failAt, posts, changes;

function channel(id, name) {
	return {
		id,
		name,
		type: ChannelType.GuildText,
		position: 0,
		permissionsFor: () => ({ has: () => allowed }),
		send: async (options) => {
			if (sent.length === failAt) throw new Error('Discord is down');
			sent.push({ id, options });
			return { id: '9', url: 'https://discord.com/channels/1/2/9' };
		},
		messages: {
			fetch: async (post) => {
				const found = posts.get(post);
				if (found?.channel !== id)
					throw Object.assign(new Error('Unknown Message'), { code: 10008 });
				return {
					author: { id: found.author },
					components: found.components ?? [],
					url: `https://discord.com/channels/1/2/${post}`,
					edit: async (options) => void changes.push({ post, options }),
					delete: async () => void changes.push({ post, deleted: true })
				};
			}
		}
	};
}
const thread = (id, parentId) => ({ ...channel(id, 'thread'), parentId, isThread: () => true });

const threads = new Map([
	[THREAD, thread(THREAD, CHANNEL)],
	[OTHER_THREAD, thread(OTHER_THREAD, OTHER)]
]);
const guild = {
	id: '1',
	channels: {
		cache: new Map([
			[CHANNEL, channel(CHANNEL, 'orbital-velocity')],
			[OTHER, channel(OTHER, 'officers')]
		]),
		fetch: async (id) => threads.get(id) ?? guild.channels.cache.get(id) ?? null
	},
	members: { me: {}, cache: new Map([['7', { displayName: 'Pilot Seven' }]]) },
	roles: { cache: new Map() },
	client: {
		user: { id: '1' },
		application: { flags: { bitfield: 1 << 19 }, fetch: async () => {} },
		rest: {
			get: async (route, { query }) => {
				reads.push(route);
				const before = query.get('before');
				return history
					.filter((m) => !before || BigInt(m.id) < BigInt(before))
					.toReversed()
					.slice(0, 100);
			}
		}
	}
};
guild.channels.cache.get(OTHER).isThread = () => false;

function request(options = {}) {
	const { key, query = '', body, method = body ? 'POST' : 'GET' } = options;
	const url = new URL(`https://example.invalid/api/orbot/relay${query}`);
	return {
		url,
		request: new Request(url, {
			method,
			headers: {
				...(key ? { authorization: `Bearer ${key}` } : {}),
				...(body ? { 'content-type': 'application/json' } : {})
			},
			body: body && JSON.stringify(body)
		})
	};
}

beforeEach(() => {
	settings.clear();
	history = Array.from({ length: 250 }, (_, i) => message(i + 1));
	sent = [];
	reads = [];
	allowed = true;
	failAt = null;
	changes = [];
	posts = new Map([
		[OWN, { channel: CHANNEL, author: '1' }],
		[BOARD, { channel: CHANNEL, author: '1', components: [{}] }],
		[THEIRS, { channel: CHANNEL, author: '7' }],
		[ELSEWHERE, { channel: OTHER, author: '1' }]
	]);
	globalThis.relayContext = { guild, live: () => true, log() {} };
});

async function setUp() {
	assert.equal(await relay.setRelayChannel(CHANNEL, guild), null);
	return relay.newRelayKey();
}

test('without the current key it looks like nothing is there', async () => {
	const old = await setUp();
	const key = await relay.newRelayKey();
	for (const wrong of [undefined, 'x', old, `${key}a`]) {
		assert.equal((await GET(request({ key: wrong }))).status, 404);
		assert.equal((await POST(request({ key: wrong, body: { text: 'hi' } }))).status, 404);
	}
	assert.equal((await GET(request({ key }))).status, 200);
	assert.ok(!settings.get('relay').includes(key));
	await relay.removeRelayKey();
	assert.equal((await GET(request({ key }))).status, 404);
	assert.equal(sent.length, 0);
});

test('reads back to the time asked for, across pages, oldest first', async () => {
	const key = await setUp();
	const since = new Date(NOW - 180.5 * 60_000).toISOString();
	const all = await (await GET(request({ key, query: `?since=${since}&limit=500` }))).json();
	assert.equal(all.messages.length, 131);
	assert.equal(all.messages[0].text, 'message 120');
	assert.equal(all.messages.at(-1).text, 'message 250');
	assert.equal(all.more, false);
	const some = await (await GET(request({ key, query: `?since=${since}&limit=20` }))).json();
	assert.equal(some.messages[0].text, 'message 231');
	assert.equal(some.more, true);
	const older = await (
		await GET(request({ key, query: `?since=${since}&limit=20&before=${some.messages[0].id}` }))
	).json();
	assert.equal(older.messages.at(-1).text, 'message 230');
});

test('pictures, forwards, replies and names come through', async () => {
	const key = await setUp();
	const file = {
		filename: 'bug.png',
		content_type: 'image/png',
		size: 5,
		url: 'https://x/bug.png'
	};
	history = [
		message(200, {
			content: 'hey <@7> see <#100000000000000001> <:orb:123>',
			mentions: [user('7', 'pilot')],
			attachments: [file],
			referenced_message: message(1)
		}),
		message(201, {
			content: '',
			message_snapshots: [
				{ message: { content: 'forwarded', mentions: [], attachments: [file], embeds: [] } }
			]
		})
	];
	const { messages } = await (await GET(request({ key }))).json();
	assert.equal(messages[0].text, 'hey @Pilot Seven see #orbital-velocity :orb:');
	assert.equal(messages[0].attachments[0].url, file.url);
	assert.equal(messages[0].replyTo.text, 'message 1');
	assert.equal(messages[1].text, 'forwarded');
	assert.equal(messages[1].attachments.length, 1);
});

test('only the chosen channel and its threads can be reached', async () => {
	const key = await setUp();
	assert.equal((await GET(request({ key, query: `?thread=${THREAD}` }))).status, 200);
	reads = [];
	for (const id of [OTHER_THREAD, OTHER]) {
		assert.equal((await GET(request({ key, query: `?thread=${id}` }))).status, 404);
		assert.equal((await POST(request({ key, body: { text: 'hi', thread: id } }))).status, 404);
	}
	assert.equal(reads.length + sent.length, 0);
	await relay.setRelayChannel(null, guild);
	assert.equal((await GET(request({ key }))).status, 409);
	assert.equal((await POST(request({ key, body: { text: 'hi' } }))).status, 409);
	assert.equal(sent.length, 0);
});

test('posts without pinging anyone', async () => {
	const key = await setUp();
	const reply = '200000000000000001';
	const res = await POST(request({ key, body: { text: ' @everyone hi ', replyTo: reply } }));
	assert.equal(res.status, 200);
	assert.equal(sent[0].id, CHANNEL);
	assert.equal(sent[0].options.content, '@everyone hi');
	assert.deepEqual(sent[0].options.allowedMentions, { parse: [], repliedUser: false });
	assert.equal(sent[0].options.reply.messageReference, reply);
	assert.equal((await POST(request({ key, body: { text: '  ' } }))).status, 400);
	assert.equal(sent.length, 1);
});

test('only Orbot’s own posts in the channel can be edited or deleted', async () => {
	const key = await setUp();
	const edit = async (id, text, by = key) =>
		(await PATCH(request({ key: by, method: 'PATCH', body: { id, text } }))).status;
	const remove = async (id, by = key) =>
		(await DELETE(request({ key: by, method: 'DELETE', body: { id } }))).status;
	assert.equal(await edit(OWN, 'hi', 'x'), 404);
	assert.equal(await remove(OWN, 'x'), 404);
	for (const [id, status] of [
		[BOARD, 403],
		[THEIRS, 403],
		[ELSEWHERE, 404],
		['x', 400]
	]) {
		assert.equal(await edit(id, 'hi'), status);
		assert.equal(await remove(id), status);
	}
	for (const text of [undefined, null, ' ', 'x'.repeat(2001)])
		assert.equal(await edit(OWN, text), 400);
	assert.deepEqual(changes, []);
	assert.equal(await edit(OWN, ' @everyone short '), 200);
	assert.equal(await remove(OWN), 200);
	assert.deepEqual(changes, [
		{ post: OWN, options: { content: '@everyone short', allowedMentions: { parse: [] } } },
		{ post: OWN, deleted: true }
	]);
});

test('change notes go out once, for the version that is live', async () => {
	const key = await setUp();
	const { version } = await (await GET(request({ key, query: '?status' }))).json();
	const post = (v) => POST(request({ key, body: { text: '- New ship', version: v } }));
	assert.equal((await post('0.0.0')).status, 409);
	assert.equal((await post(version)).status, 200);
	assert.equal(sent[0].options.content, `**Orbital Velocity v${version}**\n- New ship`);
	assert.equal((await post(version)).status, 409);
	assert.equal(sent.length, 1);
});

test('pictures go on the first message of the notes, and a wrong name posts nothing', async () => {
	const key = await setUp();
	const { version } = await (await GET(request({ key, query: '?status' }))).json();
	const post = (pictures) =>
		POST(request({ key, body: { text: bullets.join('\n'), version, pictures } }));
	const wrong = ['ships/no-such-ship', '../../../../.env', 'ships/../ships/scout', 'scout'];
	const refused = await post(['ships/scout', ...wrong]);
	assert.equal(refused.status, 400);
	assert.equal((await refused.json()).message, `No such picture: ${wrong.join(', ')}.`);
	assert.equal((await post(Array(11).fill('ships/scout'))).status, 400);
	assert.equal((await post('ships/scout')).status, 400);
	assert.equal(sent.length, 0);
	assert.equal((await post(['ships/scout', 'weapons/railgun'])).status, 200);
	assert.ok(sent.length > 1);
	assert.deepEqual(
		sent[0].options.files?.map((file) => path.basename(file)),
		['scout.webp', 'railgun.webp']
	);
	assert.ok(sent.slice(1).every(({ options }) => !options.files));
});

const bullets = Array.from({ length: 60 }, (_, i) => `- Note ${i} ${'word '.repeat(15)}end`);
const contents = () => sent.map(({ options }) => options.content);

test('long text goes out in order over several messages, split between bullets', async () => {
	const key = await setUp();
	const reply = '200000000000000001';
	const res = await POST(request({ key, body: { text: bullets.join('\n'), replyTo: reply } }));
	assert.equal((await res.json()).parts, sent.length);
	assert.ok(sent.length > 1);
	assert.ok(contents().every((text) => text.length <= 2000 && text.startsWith('- Note')));
	assert.equal(contents().join('\n'), bullets.join('\n'));
	assert.deepEqual(
		sent.map(({ options }) => !!options.reply),
		sent.map((_, i) => i === 0)
	);
	assert.ok(sent.every(({ options }) => options.allowedMentions.parse.length === 0));
	const count = sent.length;
	assert.equal((await POST(request({ key, body: { text: 'x'.repeat(20_001) } }))).status, 400);
	assert.equal(sent.length, count);
});

test('splitting keeps wrapped bullets, words and emoji whole', async () => {
	const { splitMessage } = await vite.ssrLoadModule('/src/lib/server/orbot/splitMessage.ts');
	assert.deepEqual(splitMessage('- one\n- two\n  more', 14), ['- one', '- two\n  more']);
	assert.deepEqual(splitMessage('some long words', 10), ['some long', 'words']);
	assert.deepEqual(splitMessage('abc😀d', 4), ['abc', '😀d']);
	assert.deepEqual(splitMessage('x'.repeat(10), 10), ['x'.repeat(10)]);
	assert.deepEqual(splitMessage('  ', 10), []);
});

test('a long post that fails partway says what is left', async () => {
	const key = await setUp();
	failAt = 1;
	const res = await POST(request({ key, body: { text: bullets.join('\n') } }));
	assert.equal(res.status, 502);
	const rest = (await res.json()).message.split('Still to post:\n\n')[1];
	assert.equal(`${contents()[0]}\n${rest}`, bullets.join('\n'));
});

test('notes that fail partway carry on where they stopped', async () => {
	const key = await setUp();
	const { version } = await (await GET(request({ key, query: '?status' }))).json();
	const post = () => POST(request({ key, body: { text: bullets.join('\n'), version } }));
	failAt = 0;
	assert.equal((await post()).status, 502);
	failAt = 1;
	assert.equal((await post()).status, 502);
	assert.equal((await post()).status, 502);
	failAt = null;
	assert.equal((await post()).status, 200);
	assert.equal(contents().join('\n'), `**Orbital Velocity v${version}**\n${bullets.join('\n')}`);
	const count = sent.length;
	assert.equal((await post()).status, 409);
	assert.equal(sent.length, count);
});

test('a channel Orbot lacks permissions in is refused, and offline says so', async () => {
	const key = await setUp();
	allowed = false;
	assert.match(await relay.setRelayChannel(OTHER, guild), /Orbot needs/);
	globalThis.relayContext = null;
	assert.equal((await GET(request({ key }))).status, 503);
	assert.equal((await POST(request({ key, body: { text: 'hi' } }))).status, 503);
});
