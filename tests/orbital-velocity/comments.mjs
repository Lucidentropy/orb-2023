import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { api, data, database } from './game.mjs';

const { COMMENTS, readCommentText } = await data('comments');
const { codexSections } = await data('codex');
const comments = await api('comments');

const PAGE = 'ships:scout';
const SECRET = codexSections({ admin: true, dates: null, explored: [] })
	.flatMap(({ id, entries }) => entries.map((entry) => ({ ...entry, page: `${id}:${entry.id}` })))
	.find(({ secret }) => secret).page;

let people = 0;
/** Someone nobody has seen before, so nobody's limit is used up. */
const person = (role = 'member', flags = { OV_ACCESS: true }) => ({
	id: `person-${++people}`,
	role,
	displayName: 'One',
	flags
});
const admin = () => person('member', { OV_ADMIN: true });

const ask = (method, user, { query = '', body } = {}) => {
	const url = new URL(`https://example.invalid/api/orbital-velocity/comments${query}`);
	return comments[method]({
		url,
		request: new Request(url, {
			method,
			headers: { 'content-type': 'application/json' },
			...(body && { body: JSON.stringify(body) })
		}),
		locals: { user },
		getClientAddress: () => '127.0.0.1',
		fetch: async () => new Response('Missing', { status: 404 })
	});
};
const post = async (user, body) => (await ask('POST', user, { body })).status;
const change = async (user, body) => (await ask('PATCH', user, { body })).status;
const read = (user, page) => ask('GET', user, { query: `?${new URLSearchParams({ page })}` });

const row = (changes = {}) => ({
	id: '7',
	page: PAGE,
	name: 'One',
	helmet: null,
	text: 'Hello',
	spoiler: false,
	at: new Date(0),
	mine: false,
	...changes
});

describe('Comments in the Codex', () => {
	// Pieces of queries that server files make as they load are in there too.
	beforeEach(() => database.reset());
	afterEach(() => database.reset());

	test('are written down with whoever is signed in, whatever the request says', async () => {
		const user = person();
		const body = { page: PAGE, text: ' Good  ship. ', spoiler: true, user: 'x', user_id: 'x' };
		assert.equal(await post(user, body), 204);
		assert.deepEqual(database.writes, [
			{ table: 'ov_comments', values: [PAGE, user.id, 'Good ship.', true] }
		]);
	});

	test('need an account that may play, a real page and some text', async () => {
		const body = { page: PAGE, text: 'Hello' };
		assert.equal(await post(null, body), 404);
		assert.equal(await post(person('member', {}), body), 404);
		assert.equal(await post(person('member', { OV_ACCESS: true, OV_PLAYER: false }), body), 404);
		assert.equal(await post(person(), { ...body, page: 'ships:none' }), 404);
		assert.equal(await post(person(), { ...body, page: 4 }), 404);
		for (const text of ['', ' \n ', 'x'.repeat(COMMENTS.length + 1), 4, undefined])
			assert.equal(await post(person(), { ...body, text }), 400);
		assert.equal(database.writes.length, 0);
	});

	test('can’t be posted in a flood, and one account’s limit isn’t another’s', async () => {
		const user = person();
		const body = { page: PAGE, text: 'Hello' };
		for (let i = 0; i < COMMENTS.aMinute; i++) assert.equal(await post(user, body), 204);
		assert.equal(await post(user, body), 429);
		assert.equal(await post(person(), body), 204);
	});

	test('on secret pages are for admins only', async () => {
		database.rows.ov_comments = [row({ page: SECRET })];
		assert.equal((await read(person(), SECRET)).status, 404);
		assert.equal(await post(person(), { page: SECRET, text: 'Hello' }), 404);
		assert.equal((await read(admin(), SECRET)).status, 200);
		assert.equal(await post(admin(), { page: SECRET, text: 'Hello' }), 204);
	});

	test('come a page at a time, with their flag and without who wrote them', async () => {
		database.rows.ov_comments = Array.from({ length: COMMENTS.shown + 1 }, (_, i) =>
			row({ id: String(100 - i), spoiler: i === 0 })
		);
		const answer = await (await read(person(), PAGE)).json();
		assert.equal(answer.comments.length, COMMENTS.shown);
		assert.equal(answer.more, true);
		assert.deepEqual(
			answer.comments.slice(0, 2).map(({ spoiler }) => spoiler),
			[true, false]
		);
		assert.equal((await ask('GET', person(), { query: `?page=${PAGE}&before=x` })).status, 404);
	});

	test('from every page are listed for whoever may play, without secret pages', async () => {
		database.rows.ov_comments = [
			row({ page: SECRET }),
			...Array.from({ length: COMMENTS.recent + 1 }, () => row())
		];
		assert.equal((await ask('GET', null)).status, 404);
		assert.equal((await ask('GET', person('member', {}))).status, 404);
		const listed = await (await ask('GET', person())).json();
		assert.equal(listed.length, COMMENTS.recent);
		assert.ok(listed.every(({ page }) => page === PAGE));
		assert.equal((await (await ask('GET', admin())).json()).length, COMMENTS.recent + 2);
	});

	test('can be removed by who wrote them and by admins', async () => {
		const [author, other, boss] = [person(), person(), admin()];
		database.rows.ov_comments = [{ author: author.id, removed: false, removedBy: null }];
		assert.equal(await change(other, { id: '7', removed: true }), 404);
		assert.equal(await change(null, { id: '7', removed: true }), 404);
		assert.equal(database.writes.length, 0);
		assert.equal(await change(author, { id: '7', removed: true }), 204);
		assert.equal(await change(boss, { id: '7', removed: true }), 204);
		assert.deepEqual(
			database.writes.map(({ values }) => values),
			[
				[author.id, '7'],
				[boss.id, '7']
			]
		);
		for (const id of ['x', 7, undefined])
			assert.equal(await change(boss, { id, removed: true }), 400);
	});

	test('come back only for the admin who removed them', async () => {
		const [author, boss] = [person(), admin()];
		database.rows.ov_comments = [{ author: author.id, removed: true, removedBy: boss.id }];
		assert.equal(await change(author, { id: '7', removed: false }), 404);
		assert.equal(await change(admin(), { id: '7', removed: false }), 404);
		assert.equal(await change(boss, { id: '7', removed: false }), 204);
	});

	test('are marked as spoilers later by admins only', async () => {
		const [author, boss] = [person(), admin()];
		database.rows.ov_comments = [{ author: author.id, removed: false, removedBy: null }];
		assert.equal(await change(author, { id: '7', spoiler: false }), 404);
		assert.equal(await change(boss, { id: '7', spoiler: true }), 204);
		assert.deepEqual(database.writes, [{ table: 'ov_comments', values: [true, '7'] }]);
	});

	test('keep their lines and lose what can’t be seen', () => {
		assert.equal(readCommentText('One\r\n\n\n\nTwo\u202e\u200b  three'), 'One\n\nTwo three');
		assert.equal(readCommentText('<b>Hi</b>'), '<b>Hi</b>');
		assert.equal(readCommentText('e\u0301\u0301\u0301\u0301\u0301').length < 5, true);
	});
});
