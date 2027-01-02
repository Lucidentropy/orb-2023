import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, page, render, storage } from './game.mjs';

const { load } = await page('[[screen=ovScreen]]/+page.server.ts');
const { default: Page } = await page('[[screen=ovScreen]]/+page.svelte');
const { default: Port } = await page('PortScreen.svelte');
const { FlightMusic } = await page('flightMusic.svelte.ts');
const { CreditCounter, shareCredits } = await page('creditCounter.svelte.ts');
const { default: Outfitter } = await page('Outfitter.svelte');
const { newPilot, newShip, NEW_PILOT, readPilotSave, startingShipOf } = await data('pilotSave');
const { formatCredits } = await data('goods');
const { sellsOutfit, sellsShip } = await data('prices');
const { fitTabOf, fitTabsFor } = await data('outfitterTabs');
const { findSystem, SYSTEMS } = await data('systems/index');
const { hardpointsOf, OUTFITS, spaceOf } = await data('outfits');
const { SHIPS } = await data('ships');

const NO_RIGHTS = {
	play: false,
	test: false,
	text: false,
	tune: false,
	admin: false,
	edit: false,
	accounts: false
};

function visit(user, view) {
	return load({
		params: {},
		untrack: (read) => read(),
		locals: { user: { role: 'member', flags: {}, ...user } },
		request: new Request('https://example.invalid/orbital-velocity'),
		getClientAddress: () => '192.0.2.1',
		depends: (key) => assert.equal(key, 'orbital-velocity:view'),
		cookies: { get: (key) => (key === 'orbital-velocity-view' ? view : undefined) }
	});
}

describe('Page loading and title screen', () => {
	test('anonymous visits show the login action without reading account data', async () => {
		storage.reset();
		const data = await visit({ id: 'guest', anonymous: true });
		assert.deepEqual(storage.reads, []);
		assert.deepEqual(data, {
			session: null,
			fillPage: true,
			hideHeader: false,
			rights: NO_RIGHTS,
			account: null,
			edits: []
		});
		const { body } = render(Page, { props: { data } });
		assert.match(body, /Log in to start/);
		assert.doesNotMatch(body, /Start game|Tune ship|Edit system/);
	});
	test('small view loads the signed-in pilot and shows Start game', async () => {
		storage.reset();
		const user = { id: 'two', displayName: 'Lee', flags: { OV_ACCESS: true } };
		const saved = { system: 'home', ship: newShip('scout'), landed: 'orb-station' };
		storage.pilots.set(user.id, saved);
		storage.options.set(user.id, { frameLimit: 60 });
		const data = await visit(user, 'small');
		assert.equal(data.fillPage, false);
		assert.deepEqual(data.account, {
			id: user.id,
			name: 'Lee',
			guest: false,
			options: { frameLimit: 60 },
			pilot: readPilotSave(saved),
			player: null,
			copies: false
		});
		assert.deepEqual(storage.reads.sort(), [
			['options', 'two', 'orbital-velocity'],
			['pilot', 'two', 'orbital-velocity']
		]);
		const { body } = render(Page, { props: { data } });
		assert.match(body, /Start game/);
		assert.match(body, /Pilot: Lee/);
		assert.doesNotMatch(body, /Log in to start/);
	});
	test('a member without a pilot gets the ship that the game server will give them', async () => {
		storage.reset();
		for (const id of ['a', 'b', 'c', 'd']) {
			storage.pilots.set(id, null);
			const { account } = await visit({ id, displayName: 'Lee', flags: { OV_ACCESS: true } });
			assert.deepEqual(account.pilot, newPilot(startingShipOf(id)));
		}
	});
	test('a member without access sees the title screen but cannot start', async () => {
		storage.reset();
		for (const flags of [{}, { OV_PLAYER: true }, { OV_ACCESS: true, OV_PLAYER: false }]) {
			const data = await visit({ id: 'three', displayName: 'Sam', flags });
			assert.deepEqual(data.rights, NO_RIGHTS);
			const { body } = render(Page, { props: { data } });
			assert.match(body, /Your account needs approval to play the alpha/);
			assert.match(body, /<button[^>]* disabled[^>]*>\s*Start game/);
			assert.match(body, /Planet|planet/);
		}
	});
	test('OV access lets a member play and nothing more', async () => {
		storage.reset();
		const { rights } = await visit({ id: 'four', displayName: 'Kim', flags: { OV_ACCESS: true } });
		assert.deepEqual(rights, { ...NO_RIGHTS, play: true });
	});
	test('tuning and editing texts are separate', async () => {
		storage.reset();
		const rightsOf = async (flags) =>
			(await visit({ id: 'five', displayName: 'Ray', flags })).rights;
		const play = { ...NO_RIGHTS, play: true };
		assert.deepEqual(await rightsOf({ OV_TUNER: true }), { ...play, tune: true });
		assert.deepEqual(await rightsOf({ OV_EDITOR: true }), { ...play, text: true });
	});
	test('a pilot read failure keeps the account options and returns a playable default', async (t) => {
		storage.reset();
		t.mock.method(console, 'error', () => {});
		storage.pilots.set('one', Promise.reject(new Error('test read failure')));
		storage.options.set('one', { reducedMotion: true });
		const { account } = await visit({ id: 'one', displayName: 'Pat' });
		assert.deepEqual(account.pilot, { ...newPilot(startingShipOf('one')), introduced: true });
		assert.deepEqual(account.options, { reducedMotion: true });
		assert.deepEqual(storage.writes, []);
	});
});

const star = findSystem('home');
const yard = star.objects.find(({ id }) => id === 'orb-prime');

/** The port screen inside something that keeps the pilot's credits, as the game does. */
function PortInGame(renderer, props) {
	shareCredits(new CreditCounter(NEW_PILOT.credits));
	Port(renderer, props);
}

function screen(view, services = {}, ship = newShip('shuttle')) {
	return render(PortInGame, {
		context: new Map(),
		props: {
			view,
			system: star.name,
			star,
			port: { ...yard, shipyard: false, outfitter: false, ...services },
			ship,
			holdings: NEW_PILOT,
			market: null,
			news: null,
			others: [],
			hires: null,
			dice: null,
			cards: { table: null, onask() {}, ondone() {} },
			puck: {
				wins: NEW_PILOT.puckWins,
				match: null,
				invite: null,
				note: '',
				connected: false,
				onaction: () => false
			},
			radio: new FlightMusic(),
			onmusic() {},
			escorts: [],
			refused: '',
			preview() {},
			ready: false,
			aside: false
		}
	}).body;
}

/** An outfitter, which starts at the cheapest gun. Without a port it has everything in it. */
const outfitterAt = (port, ship, part) =>
	render(Outfitter, { props: { ship, port, holdings: NEW_PILOT, part } }).body;
const outfitter = (ship, part) => outfitterAt(null, ship, part);

describe('Port components', () => {
	test('only available services appear, and taking off is only on the main page', () => {
		const shipyard = screen('port', { shipyard: true });
		const shop = screen('port', { outfitter: true });
		assert.match(shipyard, /Shipyard/);
		assert.doesNotMatch(shipyard, /Outfitter/);
		assert.match(shop, /Outfitter/);
		assert.doesNotMatch(shop, /Shipyard/);
		assert.match(screen('port'), /Take off/);
		assert.ok(screen('port').includes(formatCredits(NEW_PILOT.credits)));
		for (const view of ['trade', 'missions', 'bar', 'office']) {
			assert.doesNotMatch(screen(view), /Take off/);
			assert.match(screen(view), /Back to port/);
		}
	});
	test('one music button follows the passenger gauge, or cargo on a ship without seats', () => {
		const shuttle = screen('port');
		const fighter = screen('port', {}, newShip('fighter'));
		assert.match(shuttle, /Passengers[\s\S]*aria-label="Radio"/);
		assert.doesNotMatch(fighter, /Passengers/);
		assert.match(fighter, /Cargo[\s\S]*aria-label="Radio"/);
		for (const html of [shuttle, fighter]) {
			assert.equal(html.match(/aria-label="Radio"/g)?.length, 1);
		}
	});
	test('shipyard lists the ships it sells that day, with one of them picked', (t) => {
		// The shipyard measures the ship it shows from a picture, which is left blank here.
		const getContext = () => ({
			canvas: { width: 0, height: 0 },
			setTransform() {},
			getImageData: () => ({ data: [] })
		});
		globalThis.document = { createElement: () => ({ getContext }) };
		t.after(() => delete globalThis.document);
		const html = screen('shipyard', { shipyard: true });
		const tiles = html.match(/<button[^>]*game-card[\s\S]*?<\/button>/g);
		const sold = Object.values(SHIPS).filter((ship) => sellsShip(yard, ship, NEW_PILOT.day));
		assert.ok(sold.length && sold.every(({ special }) => !special));
		assert.equal(tiles.length, sold.length);
		for (const { name } of sold)
			assert.ok(
				tiles.some((tile) => tile.includes('>' + name + '<')),
				name
			);
		assert.equal(tiles.filter((tile) => tile.includes('aria-pressed="true"')).length, 1);
	});
	test('outfitter swaps guns, but not for the same one, without room or without a hardpoint', () => {
		const guns = Object.values(OUTFITS)
			.filter(({ group, onlyOn }) => group === 'guns' && !onlyOn)
			.sort((a, b) => a.price - b.price);
		const shop = SYSTEMS.flatMap(({ objects }) => objects).find(
			(port) => port.outfitter && sellsOutfit(port, guns[0], NEW_PILOT.day)
		);
		const outfitter = (ship, part) => outfitterAt(shop, ship, part);
		const button = (html) => html.match(/<button[^>]*game-btn-primary[^>]*>/)[0];
		const handcart = newShip('handcart');

		const twice = outfitter({ ...handcart, mounts: [guns[0].id] });
		assert.match(button(twice), / disabled/);
		assert.match(twice, /Already on gun 1/);

		const other = guns.find(
			({ id, mass }) => id !== guns[0].id && mass <= spaceOf('handcart', handcart)
		);
		const swapped = outfitter({ ...handcart, mounts: [other.id] });
		assert.doesNotMatch(button(swapped), / disabled/);
		assert.match(swapped, /Purchase/);
		const gun = outfitter({ ...handcart, mounts: [other.id] }, 'guns')
			.match(/<li[\s\S]*?<\/li>/g)
			.find((row) => row.includes(`aria-label="Gun 1: ${other.name}"`));
		assert.ok(gun);
		const bare = outfitter({ ...handcart, mounts: [null] }, 'guns');
		assert.match(bare, /aria-label="Gun 1: empty"/);
		assert.doesNotMatch(bare, /Your gear/);

		const heaviest = Object.values(OUTFITS)
			.filter(({ mount, group }) => !mount && group !== 'cabins')
			.sort((a, b) => b.mass - a.mass)[0];
		const full = outfitter({ ...handcart, mounts: [null], outfits: [heaviest.id] });
		assert.match(button(full), / disabled/);
		assert.match(full, /Not enough free space/);

		const unarmed = Object.values(SHIPS).find(
			({ id }) => !hardpointsOf(id).some(({ mount }) => mount === 'gun')
		);
		const none = outfitter(newShip(unarmed.id));
		assert.match(button(none), / disabled/);
		assert.match(none, /no gun hardpoint|Doesn’t fit this ship/);
	});

	test('each part of the ship has a tab with only what goes there', () => {
		const ship = { ...newShip('handcart'), outfits: ['mass-scanner', 'fuel-tank'] };
		const tabs = outfitter(ship)
			.match(/<button[^>]*role="tab"[\s\S]*?<\/button>/g)
			.map((tab) => tab.match(/truncate leading-tight[^>]*>(?:<!--.*?-->)*([^<]+)/)[1].trim());
		assert.deepEqual(tabs, ['Shop', 'Secondaries', 'Fit guns/turrets', 'Sensors', 'Equipment']);
		const rows = (part) =>
			outfitter(ship, part)
				.match(/<li[\s\S]*?<\/li>/g)
				?.join() ?? '';
		assert.match(rows('sensors'), /Mass scanner/);
		assert.doesNotMatch(rows('sensors'), /Fuel tank|Gun 1/);
		assert.match(rows('equipment'), /Fuel tank/);
		assert.doesNotMatch(rows('equipment'), /Mass scanner|Gun 1/);
		assert.match(rows('guns'), /Gun 1/);
		assert.doesNotMatch(rows('guns'), /Mass scanner|Fuel tank/);

		const fitTabs = fitTabsFor('handcart');
		for (const outfit of Object.values(OUTFITS)) {
			const { mounts, inside } = fitTabOf(fitTabs, outfit);
			assert.ok(outfit.mount ? mounts.includes(outfit.mount) : inside(outfit), outfit.id);
		}
	});

	test('storage shows ships and equipment here, and what is at other ports apart from it', () => {
		const other = Object.values(SYSTEMS)
			.flatMap(({ id, objects }) => objects.map((port) => ({ system: id, port })))
			.find(({ port }) => port.outfitter && port.shipyard && port.id !== yard.id);
		const at = { system: other.system, port: other.port.id };
		const here = { system: star.id, port: yard.id };
		const html = render(Outfitter, {
			props: {
				ship: newShip('shuttle'),
				port: yard,
				part: 'storage',
				onspares() {},
				holdings: {
					...NEW_PILOT,
					spares: [{ id: 'cloak-scanner' }],
					storage: [
						{ ...here, spares: [{ id: 'fuel-tank' }, { id: 'fuel-tank' }] },
						{ ...at, spares: [{ id: 'mass-scanner' }] }
					],
					hangar: [
						{ id: 'ship-1', ship: newShip('fighter'), ...here },
						{ id: 'ship-2', ship: newShip('handcart'), ...at }
					]
				}
			}
		}).body;
		const part = (label) => html.split(`aria-label="${label}"`)[1].split('</section>')[0];
		assert.match(part('Stored here'), /Fuel tank/);
		assert.match(part('Stored here'), /× 2/);
		assert.ok(part('Stored here').includes(SHIPS.fighter.name));
		assert.doesNotMatch(part('Stored here'), /Mass scanner|away/);
		assert.match(part('In your hold'), /Cloak scanner/);
		assert.match(part('Stored elsewhere'), /Mass scanner/);
		assert.ok(part('Stored elsewhere').includes(SHIPS.handcart.name));
		assert.ok(part('Stored elsewhere').includes(other.port.name));
	});

	test('the outfitter has a row for everything that equipment does', async () => {
		const { effectRows, weaponRows } = await page('outfitRows.ts');
		const { compare } = await page('outfitting.ts');
		const { WEAPONS } = await data('weapons');
		const ship = { ...newShip('light-freighter'), outfits: [] };
		for (const outfit of Object.values(OUTFITS).filter(({ notSold }) => !notSold)) {
			const { id, effects, weapon, mount } = outfit;
			const changes = mount ? [] : compare(ship, { ...ship, outfits: [id] });
			for (const [key, value] of Object.entries(effects).filter(([, value]) => value))
				assert.ok(effectRows({ effects: { [key]: value } }, changes).length, `${id}: ${key}`);
			const rows = [
				...(weapon ? weaponRows(WEAPONS[weapon], ship, null) : []),
				...effectRows(outfit, changes)
			];
			assert.ok(rows.length, `${id} has no rows`);
			for (const { label, value } of rows)
				assert.ok(label && value && !/undefined|NaN/.test(value), `${id}: ${label} ${value}`);
		}
	});
});
