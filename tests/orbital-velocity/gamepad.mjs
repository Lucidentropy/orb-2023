import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import { data, page } from './game.mjs';

const { readPad } = await page('gamepad.svelte.ts');
const { PadDriver } = await page('padDriver.ts');
const { withButton, readPadBindings } = await data('padBindings');
const { nextBox } = await page('padFocus.ts');

const MIDDLE = { x: 0, y: 0 };

let mode, front, keys, said, stick, goes, sticks, bindings, likeKeys, driver, now;

const note =
	(name) =>
	(...what) =>
		said.push([name, ...what].join(' '));

function hold(buttons = [], left = MIDDLE, ms = 20) {
	driver.step({ left, right: MIDDLE, down: new Set(buttons) }, (now += ms));
}

function heard() {
	const all = said;
	said = [];
	return all;
}

beforeEach(() => {
	[mode, front, said, stick, now] = ['fly', '', [], null, 1000];
	[sticks, bindings, likeKeys] = [true, {}, false];
	keys = { left: false, right: false, thrust: false, reverse: false, fire: false, boost: false };
	driver = new PadDriver({
		mode: () => mode,
		front: () => front,
		sticks: () => sticks,
		bindings: () => bindings,
		keys,
		steer: (to, go) => ([stick, goes] = [to, go]),
		likeKeys: () => likeKeys,
		slot: note('slot'),
		act: note('act'),
		zoom: note('zoom'),
		radial: () => ({
			aim: note('aim'),
			letGo: note('letGo'),
			choose: note('ring choose'),
			goBack: note('ring back')
		}),
		menu: {
			move: note('move'),
			choose: note('choose'),
			more: note('more'),
			back: note('back'),
			tab: note('tab'),
			scroll: note('scroll'),
			settle: () => {},
			map: note('map'),
			menu: note('menu')
		}
	});
	hold();
});

describe('Reading a controller', () => {
	const button = (value) => ({ pressed: value === 1, value });

	test('a worn stick near its middle does nothing, and one all the way over is 1', () => {
		const { left, right } = readPad({ axes: [0.1, -0.1, 0, -1], buttons: [] });
		assert.deepEqual(left, MIDDLE);
		assert.equal(Math.hypot(right.x, right.y), 1);
	});

	test('a trigger counts once it’s pulled some way', () => {
		const buttons = Array.from({ length: 16 }, () => button(0));
		buttons[6] = button(0.1);
		buttons[7] = button(0.6);
		assert.deepEqual([...readPad({ axes: [], buttons }).down], ['rt']);
	});
});

describe('Flying with a controller without sticks', () => {
	const flown = () => Object.keys(keys).filter((key) => keys[key]);
	beforeEach(() => (sticks = false));

	test('the ship flies where the D-pad points, diagonals too', () => {
		hold(['right', 'up']);
		assert.deepEqual([stick, goes], [{ x: 1, y: -1 }, true]);
		assert.deepEqual(flown(), []);
		hold(['down', 'lt']);
		assert.deepEqual([stick, flown()], [{ x: 0, y: 1 }, ['reverse']]);
		hold();
		assert.deepEqual([stick, goes], [null, false]);
		assert.deepEqual(heard(), []);
	});

	test('with directional controls off the D-pad works like the arrow keys', () => {
		likeKeys = true;
		hold(['right', 'up', 'lb']);
		assert.deepEqual(flown().sort(), ['fire', 'right', 'thrust']);
		hold(['down']);
		assert.deepEqual(flown(), ['reverse']);
		hold();
		assert.deepEqual(flown(), []);
		assert.deepEqual(heard(), []);
	});

	test('with RB held the D-pad uses the secondaries and LB is the afterburner', () => {
		hold(['rb']);
		assert.deepEqual(flown(), ['reverse']);
		hold(['lb', 'right', 'rb']);
		assert.deepEqual([stick, flown()], [null, ['boost']]);
		assert.deepEqual(heard(), ['slot 1 true']);
		hold(['right']);
		assert.deepEqual(stick, { x: 1, y: 0 });
		assert.deepEqual(heard(), ['slot 1 false']);
	});

	test('RB makes X and B target and ping, and nothing else', () => {
		hold(['rb', 'x']);
		hold(['rb'], MIDDLE, 500);
		hold(['rb', 'b']);
		assert.deepEqual(heard(), ['act hostile', 'act ping']);
	});

	test('RB with Y and A zooms without opening the ring or landing', () => {
		hold(['rb', 'y']);
		hold(['rb', 'a']);
		const [nearer, farther, ...rest] = heard();
		assert.match(nearer, /^zoom 0/);
		assert.match(farther, /^zoom -/);
		assert.deepEqual(rest, []);
	});

	test('it points at things in the ring', () => {
		hold(['y']);
		mode = 'radial';
		hold(['y', 'right', 'up']);
		assert.deepEqual(heard(), ['act radial', 'aim 1 -1']);
		assert.deepEqual(flown(), []);
	});

	test('during a hail it moves through the window and the ship doesn’t turn', () => {
		mode = 'talk';
		hold();
		hold(['down', 'lb']);
		assert.deepEqual(flown(), ['fire']);
		assert.deepEqual(heard(), ['move down']);
	});
});

describe('Flying with a controller', () => {
	test('the triggers hold their keys down, also after the game let go of them', () => {
		hold(['lt', 'rt']);
		assert.deepEqual([keys.thrust, keys.fire], [true, true]);
		keys.thrust = keys.fire = false;
		hold(['lt', 'rt']);
		assert.deepEqual([keys.thrust, keys.fire], [true, true]);
		hold(['lt']);
		assert.deepEqual([keys.thrust, keys.fire], [true, false]);
	});

	test('it leaves the keyboard’s keys alone', () => {
		keys.fire = true;
		hold([], { x: 1, y: 0 });
		assert.equal(keys.fire, true);
		assert.deepEqual(stick, { x: 1, y: 0 });
	});

	test('the D-pad holds the secondaries, clockwise from the top', () => {
		for (const button of ['up', 'right', 'down', 'left']) hold([button]);
		hold();
		assert.deepEqual(
			heard().filter((one) => one.endsWith('true')),
			[0, 1, 2, 3].map((slot) => `slot ${slot} true`)
		);
	});

	test('a secondary is let go when a window opens', () => {
		hold(['up']);
		mode = 'menu';
		hold(['up']);
		assert.deepEqual(heard(), ['slot 0 true', 'slot 0 false']);
	});

	test('a tap and a longer press of View do different things, once', () => {
		hold(['view']);
		hold();
		assert.deepEqual(heard(), ['act map']);
		hold(['view']);
		hold(['view'], MIDDLE, 500);
		hold(['view'], MIDDLE, 500);
		hold(['view'], MIDDLE, 500);
		hold();
		assert.deepEqual(heard(), ['act jump']);
	});
});

describe('Windows with a controller', () => {
	test('the press that landed the ship doesn’t pick anything in port', () => {
		hold(['a']);
		mode = 'menu';
		hold(['a']);
		assert.deepEqual(heard(), ['act use']);
		hold();
		hold(['a']);
		assert.deepEqual(heard(), ['choose']);
	});

	test('a press doesn’t reach the next window', () => {
		mode = 'menu';
		hold();
		hold(['a']);
		front = 'other';
		hold(['a']);
		assert.deepEqual(heard(), ['choose']);
	});

	test('a direction repeats while it’s held', () => {
		mode = 'menu';
		hold();
		hold(['down']);
		hold(['down'], MIDDLE, 100);
		assert.equal(heard().length, 1);
		hold(['down'], MIDDLE, 400);
		assert.deepEqual(heard(), ['move down']);
	});

	test('the stick that moved through a window doesn’t turn the ship until it’s let go', () => {
		mode = 'menu';
		hold();
		hold([], { x: 0, y: 1 });
		assert.deepEqual(heard(), ['move down']);
		mode = 'fly';
		hold([], { x: 0, y: 1 });
		assert.equal(stick, null);
		hold();
		hold([], { x: 0, y: 1 });
		assert.deepEqual(stick, { x: 0, y: 1 });
	});

	test('the ship keeps flying during a hail, and the D-pad picks what to say', () => {
		hold(['lt'], { x: 1, y: 0 });
		mode = 'talk';
		hold(['lt'], { x: 1, y: 0 });
		assert.equal(keys.thrust, true);
		assert.deepEqual(stick, { x: 1, y: 0 });
		hold(['lt', 'down'], { x: 1, y: 0 });
		hold(['lt', 'a'], { x: 1, y: 0 });
		assert.deepEqual(heard(), ['move down', 'choose']);
	});
});

describe('The ring with a controller', () => {
	test('holding Y, pointing and letting go picks, and thrust goes on', () => {
		hold(['lt', 'y']);
		assert.deepEqual(heard(), ['act radial']);
		mode = 'radial';
		hold(['lt', 'y'], { x: 1, y: 0 });
		assert.equal(keys.thrust, true);
		assert.equal(stick, null);
		hold(['lt'], { x: 1, y: 0 });
		assert.deepEqual(heard(), ['aim 1 0', 'aim 1 0', 'letGo']);
	});

	test('the A that picked something there does nothing in flight', () => {
		mode = 'radial';
		hold();
		hold(['a']);
		mode = 'fly';
		hold(['a']);
		assert.deepEqual(heard(), ['ring choose']);
	});
});

describe('What’s next in a direction', () => {
	const box = (left, top, width = 100, height = 30) => ({
		left,
		top,
		right: left + width,
		bottom: top + height
	});

	test('it goes through a grid along rows and columns', () => {
		const grid = [0, 1, 2].flatMap((row) => [0, 1, 2].map((column) => box(column * 110, row * 40)));
		assert.equal(nextBox(grid[4], grid, 'up'), 1);
		assert.equal(nextBox(grid[4], grid, 'down'), 7);
		assert.equal(nextBox(grid[4], grid, 'left'), 3);
		assert.equal(nextBox(grid[4], grid, 'right'), 5);
		assert.equal(nextBox(grid[2], grid, 'right'), null);
	});

	test('it gets from a wide row to a small button under one end of it', () => {
		const [wide, small] = [box(0, 0, 600), box(500, 200)];
		assert.equal(nextBox(wide, [small], 'down'), 0);
		assert.equal(nextBox(small, [wide], 'up'), 0);
	});
});

describe('Moving the buttons', () => {
	test('a moved button counts in flight, and not in a window', () => {
		bindings = withButton({}, 'rt', 'a').changes;
		hold(['a']);
		assert.equal(keys.fire, true);
		hold();
		assert.deepEqual(heard(), []);
		mode = 'menu';
		hold();
		hold(['a']);
		hold();
		assert.deepEqual(heard(), ['choose']);
	});

	test('two buttons trade places, and back again', () => {
		const { changes, swapped } = withButton({}, 'rt', 'a');
		assert.deepEqual([changes, swapped], [{ a: 'rt', rt: 'a' }, 'a']);
		assert.deepEqual(withButton(changes, 'rt', 'rt').changes, {});
	});

	test('saved buttons only count if each still does one thing', () => {
		assert.deepEqual(readPadBindings({ a: 'b' }), {});
		assert.deepEqual(readPadBindings({ a: 'up', x: 'y', y: 'x' }), { x: 'y', y: 'x' });
	});
});
