import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data } from './game.mjs';

const { default: book } = await import('../../src/lib/data/orbitalVelocity/dates.json', {
	with: { type: 'json' }
});
const { codexSections } = await data('codex');
const { broughtUpToDate } = await data('dates');
const { SHIPS } = await data('ships');
const { SYSTEMS } = await data('systems/index');

const NOW = '2030-01-01T00:00:00Z';
const datesOf = (kind) => Object.values(book[kind]);

describe('Added and modified dates', () => {
	test('the list is up to date', () => {
		const { changes } = broughtUpToDate(book, NOW);
		assert.deepEqual(
			changes,
			{ added: [], modified: [], removed: [] },
			'Run `node scripts/dates.mjs` to date what was added, changed or removed.'
		);
	});

	test('every ship, system and place has both', () => {
		assert.equal(datesOf('ships').length, Object.keys(SHIPS).length);
		assert.equal(datesOf('systems').length, SYSTEMS.length);
		for (const { name, added, modified } of ['ships', 'systems', 'places'].flatMap(datesOf)) {
			assert.ok(Date.parse(added), name);
			assert.ok(Date.parse(modified) >= Date.parse(added), name);
		}
	});

	test('a change is dated, and what’s gone is written down', () => {
		const { shuttle, ...ships } = book.ships;
		const before = {
			...book,
			ships: {
				...ships,
				scout: { ...ships.scout, print: 'other' },
				gone: { ...shuttle, name: 'Gone' }
			}
		};
		const { book: after, changes } = broughtUpToDate(before, NOW);
		assert.deepEqual(changes, {
			added: ['ships: Shuttlecraft'],
			modified: ['ships: Scout'],
			removed: ['ships: Gone']
		});
		assert.equal(after.ships.shuttle.added, NOW);
		assert.equal(after.ships.scout.added, book.ships.scout.added);
		assert.equal(after.ships.scout.modified, NOW);
		assert.equal(after.ships.gone, undefined);
		assert.deepEqual(after.removed.at(-1), {
			kind: 'ships',
			id: 'gone',
			name: 'Gone',
			added: shuttle.added,
			removed: NOW
		});
		assert.equal(
			broughtUpToDate(before, NOW, true).book.ships.scout.modified,
			ships.scout.modified
		);
	});

	test('only admins get to see what things are named after', () => {
		const explored = SYSTEMS.map(({ id }) => id);
		const shown = (admin) => JSON.stringify(codexSections({ admin, dates: null, explored }));
		assert.ok(shown(true).includes('Planet Express from Futurama'));
		assert.ok(shown(true).includes('Megathron from EVE Online'));
		assert.ok(!shown(false).includes('Megathron from EVE Online'));
		assert.ok(!shown(false).includes('"Reference"'));
	});

	test('a special ship’s reference isn’t in its purpose', () => {
		for (const { special, purpose, reference, id } of Object.values(SHIPS))
			if (special) assert.ok(!purpose || !reference, id);
	});
});
