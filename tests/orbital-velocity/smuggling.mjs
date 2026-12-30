import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, logic } from './game.mjs';

const { GOODS, isContraband } = await data('goods');
const { contrabandFor, portFaction } = await data('law');
const { boardAt, cantTake, MISSIONS, portsOf, tagsOf, taken } = await data('missions');
const { NEW_PILOT, newShip, readMissionParts } = await data('pilotSave');
const { caughtWith, PRISON } = await data('prison');
const { factionOf } = await data('regions');
const { SHIPS } = await data('ships');
const { isUnscannable } = await data('shipCareers');
const { SMUGGLING, smugglingOffersAt, smugglingShips } = await data('smuggling');
const { findSystem, SYSTEMS } = await data('systems/index');
const { leapOf } = await logic('leaps');

const PORTS = SYSTEMS.flatMap((system) => portsOf(system).map((port) => ({ system, port })));
const found = PORTS.flatMap(({ system, port }) =>
	[0, 1, 2].flatMap((time) =>
		smugglingOffersAt(system, port, time * MISSIONS.boardMs).map((offer) => ({
			offer,
			system,
			port
		}))
	)
);
const offers = found.map(({ offer }) => offer);
const flying = (shipClass, missions = []) => ({ ...NEW_PILOT, ship: newShip(shipClass), missions });
const has = (offer, ship, label) => tagsOf(offer, ship).some((tag) => tag.label === label);

describe('Smuggling jobs', () => {
	test('go from where a good is allowed to where it’s banned, with nothing left to fill in', () => {
		assert.ok(offers.length > 50);
		for (const { offer, system, port } of found) {
			const { good } = offer.cargo;
			assert.ok(!isContraband(good, portFaction(port, system)), offer.id);
			assert.ok(isContraband(good, factionOf(findSystem(offer.to.system))), offer.id);
			assert.ok(offer.jumps >= SMUGGLING.reach[0] && offer.jumps <= SMUGGLING.reach[1]);
			assert.ok(!/[{}]|undefined|NaN/.test(offer.title + offer.description + offer.done));
		}
		assert.equal(new Set(offers.map(({ id }) => id)).size, offers.length);
	});
	test('each fits the ship it’s sized for, and any other with the room can take it too', () => {
		for (const { id } of smugglingShips()) {
			const own = offers.filter((offer) => offer.id.endsWith(`:${id}`));
			assert.ok(own.length, id);
			for (const offer of own) assert.equal(cantTake(flying(id), offer), null, offer.id);
		}
		for (const offer of offers) assert.equal(cantTake(flying('heavy-freighter'), offer), null);
	});
	test('pay more than the usual deliveries, and the rushed ones the most', () => {
		const middle = (list) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)];
		const honest = PORTS.flatMap(({ system, port }) => boardAt(system, port, 0))
			.filter(({ kind, sizeClass }) => kind === 'delivery' && sizeClass === 'light')
			.map(({ pay }) => pay);
		const paid = (rushed) =>
			middle(offers.filter(({ days }) => (days !== null) === rushed).map(({ pay }) => pay));
		assert.ok(paid(false) > 2 * middle(honest), `${paid(false)} ${middle(honest)}`);
		assert.ok(paid(true) > paid(false));
	});
	test('only ships that go further in one jump make the deadlines', () => {
		const rushed = offers.filter(({ days }) => days !== null);
		assert.ok(rushed.length);
		for (const offer of rushed) {
			assert.ok(Math.ceil(offer.jumps / leapOf(SHIPS.courier)) <= offer.days, offer.id);
			assert.ok(offer.jumps > offer.days, offer.id);
			assert.ok(has(offer, 'light-freighter', 'Your ship needs more days than this'));
			assert.ok(!has(offer, 'courier', 'Your ship needs more days than this'));
		}
	});
	test('warn ships that patrols can scan', () => {
		assert.ok(has(offers[0], 'light-freighter', 'Patrols can scan your ship'));
		assert.ok(!has(offers[0], 'courier', 'Patrols can scan your ship'));
	});
	test('the load counts as contraband, also once saved, but an ordinary delivery’s doesn’t', () => {
		const [mission] = readMissionParts(JSON.parse(JSON.stringify(taken(offers[0], 1))));
		const { good, tons } = mission.cargo;
		const faction = GOODS[good].illegal[0];
		const goods = (job) => contrabandFor(flying('light-freighter', [job]), faction).goods;
		assert.deepEqual(goods(mission), [[good, tons]]);
		assert.deepEqual(goods({ ...mission, kind: 'delivery' }), []);
	});
});

describe('No Questions Asked', () => {
	test('is for Freelancer ships and no others', () => {
		for (const { id, career } of Object.values(SHIPS))
			assert.equal(isUnscannable(id), career === 'freelancer', id);
	});
	test('customs finds nothing on one, and everything on another ship', () => {
		const { port, faction } = PORTS.map(({ system, port }) => ({
			port,
			faction: portFaction(port, system)
		})).find(({ port, faction }) => portFaction(port) && GOODS.arms.illegal.includes(faction));
		const caught = (shipClass) =>
			caughtWith(
				{
					...flying(shipClass),
					cargo: { arms: 3 },
					standing: { [faction]: PRISON.wanted },
					dominated: []
				},
				port
			);
		assert.deepEqual(caught('light-freighter'), ['arms']);
		assert.deepEqual(caught('courier'), []);
	});
});
