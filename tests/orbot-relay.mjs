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
const { GET, POST } = await vite.ssrLoadModule('/src/routes/api/orbot/relay/+server.ts');

const CHANNEL = '100000000000000001';
const OTHER = '100000000000000002';
const THREAD = '100000000000000003';
const OTHER_THREAD = '100000000000000004';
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

let history, sent, reads, allowed;

function channel(id, name) {
	return {
		id,
		name,
		type: ChannelType.GuildText,
		position: 0,
		permissionsFor: () => ({ has: () => allowed }),
		send: async (options) => {
			sent.push({ id, options });
			return { id: '9', url: 'https://discord.com/channels/1/2/9' };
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
	const { key, query = '', body } = options;
	const url = new URL(`https://example.invalid/api/orbot/relay${query}`);
	return {
		url,
		request: new Request(url, {
			method: body ? 'POST' : 'GET',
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

test('posts without pinging anyone, within the length limit', async () => {
	const key = await setUp();
	const reply = '200000000000000001';
	const res = await POST(request({ key, body: { text: ' @everyone hi ', replyTo: reply } }));
	assert.equal(res.status, 200);
	assert.equal(sent[0].id, CHANNEL);
	assert.equal(sent[0].options.content, '@everyone hi');
	assert.deepEqual(sent[0].options.allowedMentions, { parse: [], repliedUser: false });
	assert.equal(sent[0].options.reply.messageReference, reply);
	assert.equal((await POST(request({ key, body: { text: 'x'.repeat(2001) } }))).status, 400);
	assert.equal((await POST(request({ key, body: { text: '  ' } }))).status, 400);
	assert.equal(sent.length, 1);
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

test('a channel Orbot lacks permissions in is refused, and offline says so', async () => {
	const key = await setUp();
	allowed = false;
	assert.match(await relay.setRelayChannel(OTHER, guild), /Orbot needs/);
	globalThis.relayContext = null;
	assert.equal((await GET(request({ key }))).status, 503);
	assert.equal((await POST(request({ key, body: { text: 'hi' } }))).status, 503);
});
