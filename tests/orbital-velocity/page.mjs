import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, page, render, storage } from './game.mjs';

const { load } = await page('+page.server.ts');
const { default: Page } = await page('+page.svelte');
const { default: Port } = await page('PortScreen.svelte');
const { newShip, NEW_PILOT } = await data('pilotSave');
const { SHIPS } = await data('ships');

function visit(user, view) {
	return load({
		locals: { user },
		depends: (key) => assert.equal(key, 'orbital-velocity:view'),
		cookies: { get: (key) => (key === 'orbital-velocity-view' ? view : undefined) }
	});
}

describe('Page loading and title screen', () => {
	test('anonymous visits show the login action without reading account data', async () => {
		storage.reset();
		const data = await visit({ id: 'guest', anonymous: true });
		assert.deepEqual(storage.reads, []);
		assert.deepEqual(data, { fillPage: true, account: null });
		const { body } = render(Page, { props: { data } });
		assert.match(body, /Log in to start/);
		assert.doesNotMatch(body, /Start game|Tune ship|Edit system/);
	});
	test('small view loads the signed-in pilot and shows Start game', async () => {
		storage.reset();
		const user = { id: 'two', displayName: 'Lee' };
		const saved = { system: 'home', ship: newShip('scout'), landed: 'orb-station' };
		storage.pilots.set(user.id, saved);
		storage.options.set(user.id, { frameLimit: 60 });
		const data = await visit(user, 'small');
		assert.equal(data.fillPage, false);
		assert.deepEqual(data.account, {
			id: user.id,
			name: 'Lee',
			options: { frameLimit: 60 },
			pilot: saved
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
	test('a pilot read failure keeps the account options and returns a playable default', async (t) => {
		storage.reset();
		t.mock.method(console, 'error', () => {});
		storage.pilots.set('one', Promise.reject(new Error('test read failure')));
		storage.options.set('one', { reducedMotion: true });
		const { account } = await visit({ id: 'one', displayName: 'Pat' });
		assert.deepEqual(account.pilot, NEW_PILOT);
		assert.deepEqual(account.options, { reducedMotion: true });
		assert.deepEqual(storage.writes, []);
	});
});

function screen(view, services = {}) {
	return render(Port, {
		props: {
			view,
			system: 'Home',
			port: { name: 'Test port', ...services },
			ship: newShip('shuttle'),
			ready: false,
			aside: false
		}
	}).body;
}

describe('Port components', () => {
	test('only available services appear and takeoff remains accessible', () => {
		const yard = screen('port', { shipyard: true });
		const shop = screen('port', { outfitter: true });
		assert.match(yard, /Shipyard/);
		assert.doesNotMatch(yard, /Outfitter/);
		assert.match(shop, /Outfitter/);
		assert.doesNotMatch(shop, /Shipyard/);
		assert.match(screen('port'), /Take off/);
	});
	test('shipyard lists public classes and marks only the current ship selected', () => {
		const html = screen('shipyard', { shipyard: true });
		const choices = html.match(
			/<button[^>]*aria-pressed="(?:true|false)"[^>]*>[\s\S]*?<\/button>/g
		);
		assert.equal(choices.length, Object.values(SHIPS).filter((s) => !s.special).length);
		const selected = choices.filter((tag) => tag.includes('aria-pressed="true"'));
		assert.equal(selected.length, 1);
		assert.ok(selected[0].includes(SHIPS.shuttle.name));
		for (const ship of Object.values(SHIPS)) {
			assert.equal(
				choices.some((tag) => tag.includes('>' + ship.name + '</span>')),
				!ship.special,
				ship.id
			);
		}
	});
	test('outfitter lets a shuttle replace its gun but disables duplicates, turrets and overweight gear', () => {
		const html = screen('outfitter', { outfitter: true });
		const buttons = html.match(/<button[^>]*>/g);
		function disabled(label) {
			const button = buttons.find((tag) => tag.includes('aria-label="' + label + '"'));
			assert.ok(button, label);
			return button.includes(' disabled');
		}
		assert.equal(disabled('Fit the laser'), true);
		assert.equal(disabled('Fit the laser turret'), true);
		assert.equal(disabled('Fit the missile launcher'), true);
		assert.equal(disabled('Fit the particle beam'), false);
		assert.equal(disabled('Remove the laser from gun 1'), false);
	});
});
