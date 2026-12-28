// Orbot's questions about issue reports, and game news. Run with node --env-file=.env --test tests/orbot-direct.mjs.
// Everything is in temporary tables: with only pg_temp in the search path, the site's own can't be reached.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { RESTJSONErrorCodes } from 'discord.js';
import postgres from 'postgres';
import { createServer } from 'vite';

const sql = (globalThis.directSql = postgres(process.env.DATABASE_URL, {
	max: 1,
	onnotice() {},
	connection: { search_path: 'pg_temp' }
}));
const modules = {
	'$lib/server/db': 'export const sql = globalThis.directSql;',
	'$lib/server/orbot/lease': 'export const holdsLease = async () => globalThis.directLease;'
};
const vite = await createServer({
	configFile: false,
	envDir: false,
	appType: 'custom',
	cacheDir: path.resolve('node_modules/.vite-orbot-direct-test'),
	optimizeDeps: { noDiscovery: true },
	server: { middlewareMode: true, hmr: false, ws: false, watch: null },
	plugins: [
		{
			name: 'orbot-direct-test-env',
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
const tickets = await vite.ssrLoadModule('/src/lib/server/orbot/tickets.ts');
const news = await vite.ssrLoadModule('/src/lib/server/orbot/news.ts');

const user = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const discord = (n) => `30000000000000000${n}`;
const MINUTE = 60_000;
let channels, sent, ticks, closed, nextId, clock, online;

const channelOf = (id) => `dm-${id}`;
function put(discordId, content, { bot = false, replyTo, minutes = 1 } = {}) {
	clock += minutes * MINUTE;
	const message = {
		id: String(nextId++),
		channel_id: channelOf(discordId),
		timestamp: new Date(clock).toISOString(),
		author: { id: bot ? '1' : discordId, username: bot ? 'Orbot' : 'pilot', bot },
		content,
		mentions: [],
		attachments: [],
		embeds: [],
		...(replyTo ? { message_reference: { message_id: replyTo } } : {})
	};
	const list = channels.get(message.channel_id) ?? [];
	channels.set(message.channel_id, [...list, message]);
	return message;
}
const guild = {
	id: '1',
	members: { cache: new Map() },
	roles: { cache: new Map() },
	channels: { cache: new Map() },
	client: {
		users: {
			async send(id, options) {
				if (closed.has(id))
					throw Object.assign(new Error('closed'), {
						code: RESTJSONErrorCodes.CannotSendMessagesToThisUser
					});
				sent.push({ to: id, ...options });
				const { id: messageId, channel_id: channelId } = put(id, options.content, { bot: true });
				return { id: messageId, channelId };
			}
		},
		rest: {
			async get(route, { query }) {
				const all = channels.get(route.split('/')[2]) ?? [];
				const newer = all.filter(({ id }) => BigInt(id) > BigInt(query.get('after')));
				return newer.slice(0, 100).reverse();
			},
			async put(route) {
				ticks.push(route.split('/')[4]);
			}
		}
	}
};
const ctx = { guild, live: () => online, log() {} };

before(async () => {
	await sql.unsafe(`
		CREATE TABLE users (id uuid PRIMARY KEY, flags jsonb NOT NULL DEFAULT '{}');
		CREATE TABLE oauth_accounts (provider text, provider_user_id text, user_id uuid);
		CREATE TABLE game_reports (
			id integer PRIMARY KEY, user_id uuid, reporter text NOT NULL DEFAULT 'Pilot',
			summary text NOT NULL DEFAULT 'It *broke*', status text NOT NULL DEFAULT 'open'
		);`);
	await sql.unsafe(
		await readFile(new URL('../migrations/036_orbot_direct_messages.sql', import.meta.url), 'utf8')
	);
	const [{ temporary }] = await sql`
		SELECT bool_and(relpersistence = 't') AS temporary FROM pg_class
		WHERE oid IN ('users'::regclass, 'game_reports'::regclass, 'orbot_news'::regclass)`;
	assert.equal(temporary, true);
});
beforeEach(async () => {
	await sql`TRUNCATE users, oauth_accounts, game_reports, game_report_questions, orbot_news, orbot_news_readers`;
	for (const n of [1, 2, 3]) {
		await sql`INSERT INTO users (id) VALUES (${user(n)})`;
		await sql`INSERT INTO oauth_accounts VALUES ('discord', ${discord(n)}, ${user(n)})`;
	}
	await sql`
		INSERT INTO game_reports (id, user_id, may_message)
		VALUES (1, ${user(1)}, true), (2, ${user(1)}, true), (3, ${user(1)}, false), (4, ${user(9)}, true)`;
	globalThis.directLease = true;
	online = true;
	channels = new Map();
	sent = [];
	ticks = [];
	closed = new Set();
	nextId = 500000000000000000n;
	clock = Date.now();
});
after(async () => {
	await sql.end();
	await vite.close();
});

const said = ({ messages }) => messages.filter(({ author }) => !author.bot).map(({ text }) => text);

test('only people who said so are asked, about their own report', async () => {
	assert.equal((await tickets.askReporter(ctx, 3, 'Hi?')).status, 403);
	assert.equal((await tickets.askReporter(ctx, 4, 'Hi?')).status, 409);
	assert.equal((await tickets.askReporter(ctx, 5, 'Hi?')).status, 404);
	assert.equal((await tickets.askReporter(ctx, 1, '  ')).status, 400);
	assert.equal((await tickets.askReporter(ctx, 1, 'x'.repeat(2000))).status, 400);
	assert.equal(sent.length, 0);
	assert.deepEqual(await tickets.askReporter(ctx, 1, 'Which browser?'), {
		id: 1,
		reporter: 'Pilot'
	});
	assert.equal(sent[0].to, discord(1));
	assert.match(sent[0].content, /report #1:\*\* It \\\*broke\\\*\n\nWhich browser\?/);
	assert.deepEqual(sent[0].allowedMentions, { parse: [] });
	assert.deepEqual(
		(await tickets.askedTickets()).map(({ id }) => id),
		[1]
	);
});

test('a closed inbox or a site that is handing over leaves no question behind', async () => {
	closed.add(discord(1));
	assert.equal((await tickets.askReporter(ctx, 1, 'Hi?')).status, 409);
	closed.clear();
	globalThis.directLease = false;
	assert.equal((await tickets.askReporter(ctx, 1, 'Hi?')).status, 503);
	assert.equal((await tickets.askedTickets()).length, 0);
	assert.deepEqual((await tickets.ticketConversation(ctx, 1)).messages, []);
});

test('answers go to the right report, and nothing else they wrote is read', async () => {
	put(discord(1), 'something private');
	await tickets.askReporter(ctx, 1, 'First?');
	const [{ message_id: firstQuestion }] = await sql`SELECT message_id FROM game_report_questions`;
	put(discord(1), 'Firefox');
	put(discord(1), 'news', { bot: true });
	await tickets.askReporter(ctx, 2, 'Second?');
	const about2 = put(discord(1), 'about two');
	put(discord(1), 'more on one', { replyTo: firstQuestion });
	put(discord(1), 'weeks later', { minutes: 15 * 24 * 60 });
	const one = await tickets.ticketConversation(ctx, 1);
	assert.deepEqual(said(one), ['Firefox', 'more on one']);
	assert.equal(one.messages.filter(({ author }) => author.bot).length, 1);
	ticks = [];
	assert.deepEqual(said(await tickets.ticketConversation(ctx, 2)), ['about two']);
	assert.deepEqual(ticks, [about2.id]);
});

test('a long conversation is read to its end', async () => {
	await tickets.askReporter(ctx, 1, 'Tell me everything?');
	for (let i = 0; i < 230; i++) put(discord(1), `line ${i}`);
	const lines = said(await tickets.ticketConversation(ctx, 1));
	assert.equal(lines.length, 230);
	assert.equal(lines.at(-1), 'line 229');
});

async function finished() {
	for (let i = 0; i < 100; i++) {
		if ((await news.newsSummary()).last?.finished) return;
		await sleep(100);
	}
	assert.fail('The news never finished');
}

test('news goes once to those who asked, and not to banned or unlinked ones', async () => {
	assert.equal((await news.sendNews(ctx, 'Nobody')).status, 409);
	for (const n of [1, 2, 3]) await news.chooseNews(user(n), true);
	await news.chooseNews(user(1), true);
	await sql`UPDATE users SET flags = '{"OV_PLAYER": false}' WHERE id = ${user(2)}`;
	assert.deepEqual(await news.newsChoice(user(1)), { linked: true, news: true });
	closed.add(discord(1));
	assert.deepEqual(await news.sendNews(ctx, 'New ship'), { readers: 2 });
	assert.equal((await news.sendNews(ctx, 'Too soon')).status, 409);
	await finished();
	assert.deepEqual(
		sent.map(({ to }) => to),
		[discord(3)]
	);
	assert.equal(sent[0].components.length, 1);
	assert.equal((await news.sendNews(ctx, 'New ship')).status, 409);
	assert.equal(sent.length, 1);
});

test('news that was cut off carries on, and someone new doesn’t get old news', async () => {
	await news.chooseNews(user(1), true);
	await news.chooseNews(user(2), true);
	globalThis.directLease = false;
	await news.sendNews(ctx, 'Big news');
	await sleep(500);
	assert.equal(sent.length, 0);
	await news.chooseNews(user(3), true);
	globalThis.directLease = true;
	news.syncNews(ctx);
	await finished();
	assert.deepEqual(
		sent.map(({ to }) => to),
		[discord(1), discord(2)]
	);
});

test('the button under the news stops it', async () => {
	await news.chooseNews(user(1), true);
	await news.chooseNews(user(2), true);
	const replies = [];
	const press = (customId) =>
		news.newsInteraction(
			{
				isButton: () => true,
				customId,
				user: { id: discord(1) },
				deferReply: async () => {},
				editReply: async (text) => replies.push(text)
			},
			ctx
		);
	await press('something-else');
	assert.equal((await news.newsSummary()).readers, 2);
	await press('ov-news-stop');
	assert.match(replies[0], /no more news/);
	assert.equal((await news.newsChoice(user(1))).news, false);
	assert.equal((await news.newsChoice(user(2))).news, true);
});
