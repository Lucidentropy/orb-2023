import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { api, data, database } from './game.mjs';

const { codexSections } = await data('codex');
const { activeEdits, currentValue, editFields, mayBe, setGameEdit, setGameEdits } =
	await data('gameEdits');
const { SHIPS } = await data('ships');
const { OUTFITS } = await data('outfits');
const { WEAPONS } = await data('weapons');
const { formatCredits, GOODS } = await data('goods');
const { FACTIONS } = await data('factions');
const { HELMETS } = await data('helmets');
const { SPECIAL_PILOTS } = await data('specialPilots');
const { SYSTEMS } = await data('systems/index');
const { relicOf } = await data('relics');
const { ELITES } = await data('elites');
const { shipPrice } = await data('prices');

const edits = await api('edits');

const HOME = SYSTEMS[0].id;
const all = codexSections({ admin: true, dates: null, explored: [HOME] });
const open = codexSections({ admin: false, dates: null, explored: [HOME] });
const everywhere = codexSections({
	admin: false,
	dates: null,
	explored: SYSTEMS.map(({ id }) => id)
});
const entriesOf = (sections, id) => sections.find((section) => section.id === id).entries;
const idsOf = (sections, id) => new Set(entriesOf(sections, id).map((entry) => entry.id));

describe('the Codex', () => {
	test('has a page for everything there is', () => {
		const weaponsShown = new Set(entriesOf(all, 'weapons').map(({ weapon }) => weapon));
		const equipment = new Set([...idsOf(all, 'weapons'), ...idsOf(all, 'outfitting')]);
		for (const id of Object.keys(SHIPS)) assert(idsOf(all, 'ships').has(id), id);
		for (const id of Object.keys(OUTFITS)) assert(equipment.has(id), id);
		for (const { weapon } of Object.values(OUTFITS))
			if (weapon) assert(weaponsShown.has(weapon), weapon);
		for (const id of Object.keys(GOODS)) assert(idsOf(all, 'goods').has(id), id);
		for (const id of Object.keys(FACTIONS)) assert(idsOf(all, 'factions').has(id), id);
		for (const id of Object.keys(HELMETS)) assert(idsOf(all, 'helmets').has(id), id);
	});

	test('keeps the deck of whoever you have not beaten at cards to itself', () => {
		const hidden = (options) =>
			entriesOf(codexSections({ explored: [HOME], ...options }), 'pilots')
				.filter(({ cards }) => cards?.unbeaten)
				.map(({ id }) => id);
		const unbeaten = hidden({});
		assert(unbeaten.includes('iron-bettina'));
		assert.deepEqual(
			hidden({ beaten: ['iron-bettina'] }),
			unbeaten.filter((id) => id !== 'iron-bettina')
		);
		assert.deepEqual(hidden({ admin: true }), []);
	});

	test('has a page of its own for each entry, with nothing broken in it', () => {
		for (const { id, entries } of all) {
			assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length, id);
			for (const entry of entries) {
				const { name, facts, text = [], tables = [], description = '', note = '', science } = entry;
				const words = [name, description, note, ...text, ...facts.flat()];
				if (science) words.push(science.text, ...science.numbers);
				for (const { head, rows } of tables)
					for (const row of rows) {
						assert.equal(row.length, head.length, `${id}: ${name}`);
						words.push(...row);
					}
				for (const word of words) {
					assert.equal(typeof word, 'string', `${id}: ${name}`);
					assert.doesNotMatch(word, /undefined|NaN|\[object/, `${id}: ${name}`);
				}
			}
		}
	});

	test('says what helps and what costs a pilot, a plain line each and never twice', () => {
		const KINDS = [
			...['sizes', 'weapons', 'outfitting', 'damage', 'regions'],
			...['planets', 'stations', 'asteroids', 'factions', 'crew', 'behaviors', 'cargo']
		];
		for (const id of KINDS)
			for (const { name, notes } of entriesOf(all, id)) assert(notes?.length, `${id}: ${name}`);
		for (const { id, entries } of all)
			for (const { name, notes = [] } of entries)
				for (const { good = [], bad = [] } of notes) {
					const lines = [...good, ...bad];
					assert(lines.length, `${id}: ${name}`);
					assert.equal(new Set(lines).size, lines.length, `${id}: ${name}`);
					for (const line of lines) assert.match(line, /^\S.*\S\.$/, `${id}: ${name}`);
					for (const words of lines)
						assert.doesNotMatch(
							words ?? '',
							/undefined|NaN|Infinity|null|\[object| {2}/,
							`${id}: ${name}`
						);
				}
	});

	test('shows every weapon and ship system at work, and captains with their ships', () => {
		for (const { id, name, shows } of ['weapons', 'outfitting'].flatMap((one) =>
			entriesOf(all, one)
		))
			assert.equal(shows, id, name);
		for (const { name, shows } of all.flatMap(({ entries }) => entries))
			if (shows) assert(OUTFITS[shows], name);
		for (const sections of [all, open]) {
			const [ships, captains] = ['ships', 'pilots'].map((id) => entriesOf(sections, id));
			for (const { id, name, flies } of captains)
				assert(ships.find((ship) => ship.id === flies)?.captains.includes(id), name);
			for (const { name, captains: ids } of ships)
				for (const id of ids)
					assert(
						captains.some((captain) => captain.id === id),
						name
					);
		}
	});

	test('knows the rarer kinds of planets and stars', () => {
		const seenIn = (id) =>
			entriesOf(everywhere, 'planets')
				.find((entry) => entry.id === id)
				.facts.find(([label]) => label === 'Seen in')[1];
		assert.match(seenIn('novaStar'), /T Coronae Borealis/);
		assert.match(seenIn('iceGiant'), /T Coronae Borealis/);
		assert.match(seenIn('shatteredWorld'), /Moradesh/);
		assert.match(seenIn('waterWorld'), /Albireo/);
		assert.doesNotMatch(seenIn('star'), /T Coronae Borealis/);
		assert.doesNotMatch(seenIn('desert'), /Moradesh/);
	});

	test('names nothing secret in those lines', () => {
		const secret = [
			...Object.values(SHIPS).filter(({ special }) => special),
			...SPECIAL_PILOTS.filter(({ rarity }) => rarity !== 'common'),
			...Object.values(OUTFITS).filter(({ notSold }) => notSold),
			...SYSTEMS.flatMap(({ objects }) => objects.filter(relicOf))
		].map(({ name }) => name);
		const unseen = SYSTEMS.filter(({ id }) => id !== HOME).map(({ name }) => name);
		const known = [...entriesOf(open, 'factions'), ...entriesOf(open, 'regions')].map(({ name }) =>
			name.replace(/^The /, '')
		);
		const named = (sections, names) => {
			const words = sections.flatMap(({ entries }) =>
				entries.flatMap(({ notes = [] }) =>
					notes.flatMap(({ good = [], bad = [] }) =>
						[...good, ...bad].map((line) =>
							known.reduce((rest, name) => rest.replaceAll(name, ''), line)
						)
					)
				)
			);
			return names.filter((name) =>
				words.some((line) =>
					new RegExp(
						`(?<!\\p{L})${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`,
						'u'
					).test(line)
				)
			);
		};
		assert.deepEqual(named(everywhere, secret), []);
		assert.deepEqual(named(open, unseen), []);
	});

	test('gives every ship the price that shipyards ask, also after a change', () => {
		const priceOf = (id) => {
			const ships = entriesOf(
				codexSections({ admin: true, dates: null, explored: [HOME] }),
				'ships'
			);
			return new Map(ships.find((entry) => entry.id === id).facts).get('Price');
		};
		for (const { id, facts } of entriesOf(all, 'ships')) {
			const { special, notSold, npcOnly } = SHIPS[id];
			assert.equal(
				new Map(facts).get('Price'),
				special || notSold || npcOnly ? 'Not for sale' : formatCredits(shipPrice(id)),
				id
			);
		}
		const before = shipPrice('doorstop');
		const was = SHIPS.doorstop.specs.price;
		const edit = { kind: 'ship', id: 'doorstop', field: 'specs.price', was };
		try {
			setGameEdit({ ...edit, value: was + 5000 });
			assert.equal(shipPrice('doorstop'), before + 5000);
			assert.equal(priceOf('doorstop'), formatCredits(before + 5000));
		} finally {
			setGameEdits([]);
		}
		assert.equal(shipPrice('doorstop'), before);
	});

	test('keeps secrets from players, wherever they have been', () => {
		const shown = JSON.stringify(everywhere);
		assert(everywhere.every(({ entries }) => entries.every(({ secret }) => !secret)));
		for (const { id, special, reference, purpose } of Object.values(SHIPS)) {
			if (special) assert(!idsOf(everywhere, 'ships').has(id), id);
			if (reference) assert(!shown.includes(JSON.stringify(reference)), reference);
			if (purpose) assert(!shown.includes(JSON.stringify(['Purpose', purpose])), purpose);
		}
		for (const { id, ship, rarity } of SPECIAL_PILOTS)
			if (rarity !== 'common' || SHIPS[ship].special)
				assert(!idsOf(everywhere, 'pilots').has(id), id);
		for (const { pilot } of ELITES) {
			const { name } = SPECIAL_PILOTS.find(({ id }) => id === pilot);
			assert(idsOf(all, 'pilots').has(pilot), pilot);
			assert(!shown.includes(pilot) && !shown.includes(name), name);
		}
		assert(!/\belite (ship|captain)/i.test(shown));
		const relics = SYSTEMS.flatMap(({ objects }) => objects.filter(relicOf));
		assert(relics.length);
		const places = new Set(entriesOf(everywhere, 'places').map(({ name }) => name));
		for (const { name } of relics) assert(!places.has(name), name);
	});

	test('shows systems, places and kinds of stations only once a player has been there', () => {
		assert.deepEqual([...idsOf(open, 'systems')], [HOME]);
		assert(idsOf(open, 'stations').size < idsOf(everywhere, 'stations').size);
		const counts = entriesOf(open, 'stations').flatMap(({ facts }) =>
			facts.filter(([label, value]) => label === 'Seen in' && /more/.test(value))
		);
		assert.deepEqual(counts, []);
	});
});

describe('changes made in the Codex', () => {
	const change = (value, was = GOODS.water.base) => ({
		kind: 'good',
		id: 'water',
		field: 'base',
		value,
		was
	});

	test('change the game and can be put back', () => {
		const own = GOODS.water.base;
		setGameEdits([change(own + 5)]);
		assert.equal(GOODS.water.base, own + 5);
		setGameEdits([{ ...change(own + 7), was: own }]);
		assert.equal(GOODS.water.base, own + 7);
		setGameEdit({ ...change(null), was: own });
		assert.equal(GOODS.water.base, own);
		assert.deepEqual(activeEdits(), []);
	});

	test('no longer count once the code has another value', () => {
		const own = GOODS.water.base;
		setGameEdits([change(own + 5, own - 1)]);
		assert.equal(GOODS.water.base, own);
	});

	test('stay within limits and leave IDs alone', () => {
		const shield = editFields('ship', 'shuttle').find(({ path }) => path === 'specs.shield');
		assert(mayBe(shield, 100));
		for (const value of [-1, 1e9, NaN, '100', null]) assert(!mayBe(shield, value), String(value));
		for (const { path } of editFields('ship', 'shuttle')) assert.notEqual(path, 'id');
		const before = SHIPS.shuttle.id;
		setGameEdits([
			{ kind: 'ship', id: 'shuttle', field: 'id', value: 'other', was: before },
			{ kind: 'ship', id: '__proto__', field: 'name', value: 'x', was: '' },
			{ kind: 'story', id: '__proto__', field: 'story', value: 'x', was: '' }
		]);
		assert.equal(SHIPS.shuttle.id, before);
		assert.deepEqual(activeEdits(), []);
	});

	test('are texts for editors and numbers for tuners, on the server too', async () => {
		const put = async (flags, body) => {
			database.reset();
			const url = new URL('https://example.invalid/api/orbital-velocity/edits');
			const { status } = await edits.PUT({
				url,
				request: new Request(url, {
					method: 'PUT',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify(body)
				}),
				locals: { user: { id: JSON.stringify(flags), role: 'member', flags } },
				getClientAddress: () => '192.0.2.1',
				fetch: async () => new Response('Missing', { status: 404 })
			});
			const saved = database.writes.length;
			setGameEdits([]);
			return [status, saved];
		};
		const texts = [
			{ kind: 'maker', id: 'meridian', field: 'description', value: 'They build ships.' },
			{ kind: 'ship', id: 'shuttle', field: 'name', value: 'Van' },
			{ kind: 'story', id: 'goods:water', field: 'story', value: 'Wet.' }
		];
		const numbers = [
			{ kind: 'ship', id: 'shuttle', field: 'specs.shield', value: 100 },
			{ kind: 'good', id: 'water', field: 'base', value: 99 },
			{ kind: 'parts', id: 'shuttle', field: 'moves', value: 'abc:0,0,1' }
		];
		for (const body of texts) {
			assert.deepEqual(await put({ OV_EDITOR: true }, body), [200, 1], body.kind);
			assert.deepEqual(await put({ OV_TUNER: true }, body), [400, 0], body.kind);
		}
		for (const body of numbers) {
			assert.deepEqual(await put({ OV_EDITOR: true }, body), [400, 0], body.kind);
			assert.deepEqual(await put({ OV_TUNER: true }, body), [200, 1], body.kind);
		}
		for (const body of [...texts, ...numbers]) {
			assert.deepEqual(await put({ OV_ADMIN: true }, body), [200, 1], body.kind);
			assert.deepEqual(await put({ OV_TESTER: true }, body), [404, 0], body.kind);
			assert.deepEqual(await put({ OV_ADMIN: true }, { ...body, value: null }), [200, 1], body.kind);
		}
		database.reset();
	});

	test('cover every weapon in the game', () => {
		for (const id of Object.keys(WEAPONS)) assert(editFields('weapon', id).length, id);
	});

	test('can be a story for a page', () => {
		setGameEdit({ kind: 'story', id: 'goods:water', field: 'story', value: 'Wet.', was: '' });
		assert.equal(currentValue('story', 'goods:water', 'story'), 'Wet.');
		setGameEdits([]);
		assert.equal(currentValue('story', 'goods:water', 'story'), '');
	});
});
