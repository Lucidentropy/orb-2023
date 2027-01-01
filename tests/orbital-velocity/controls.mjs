import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import { data, page } from './game.mjs';

const { isBindable, keysOf, readKeys, withKey } = await data('keyBindings');
const { DEFAULT_OPTIONS, readOptions } = await data('options');
const { actionFor, inputNames, keyProse, keyWords, useControls } = await page('controls.svelte.ts');

const press = (key, more) => ({ key, code: '', shiftKey: false, ...more });
const set = (keys) => useControls({ ...DEFAULT_OPTIONS, keys });

beforeEach(() => set({}));

describe('Choosing keys', () => {
	test('a key given to another action leaves the one that had it', () => {
		const { changes, lost } = withKey({}, 'left', 0, 'q');
		assert.equal(lost, 'ring');
		assert.deepEqual(changes, { left: ['q', 'ArrowLeft'], ring: [null, null] });
	});

	test('putting a key back leaves nothing changed', () => {
		const { changes } = withKey({}, 'map', 0, 'q');
		const back = withKey(withKey(changes, 'map', 0, 'm').changes, 'ring', 0, 'q');
		assert.deepEqual(back.changes, {});
	});

	test('saved keys lose what isn’t allowed and what’s there twice', () => {
		const read = readKeys({
			left: ['F5', 'q'],
			right: ['q', 'Shift+w'],
			map: ['Shift+w', 7],
			nothing: ['x', null]
		});
		assert.deepEqual(read, { left: [null, 'q'], right: [null, null], map: ['Shift+w', null] });
		assert.deepEqual(readOptions({ keys: 'no' }).keys, {});
	});

	test('keys the browser or game needs can’t be taken', () => {
		for (const key of ['Escape', 'F5', 'Control', 'Shift+Tab', '', 'a b', null])
			assert.equal(isBindable(key), false, `${key}`);
		for (const key of ['a', 'Shift', 'Shift+m', 'F2', 'Enter', 'Space'])
			assert.equal(isBindable(key), true, key);
	});

	test('no key starts out on two actions', () => {
		const keys = Object.values(keysOf({})).flat().filter(Boolean);
		assert.equal(new Set(keys).size, keys.length);
	});
});

describe('Pressing keys', () => {
	test('a key does what it was set to', () => {
		set({ map: ['g', null], craft: [null, null] });
		assert.equal(actionFor(press('G')), 'map');
		assert.equal(actionFor(press('m')), undefined);
	});

	test('Shift keeps the ship flying but doesn’t press the other keys', () => {
		const shiftKey = true;
		assert.equal(actionFor(press('W', { shiftKey })), 'thrust');
		assert.equal(actionFor(press('M', { shiftKey })), 'radio');
		assert.equal(actionFor(press('L', { shiftKey })), undefined);
	});

	test('the number keys go by their place', () => {
		assert.equal(actionFor(press('&', { code: 'Digit1' })), 'slot1');
		assert.equal(actionFor(press('1', { code: 'Numpad1' })), 'slot1');
	});
});

describe('Naming keys in texts', () => {
	const HINT = 'Press L to land. Pick a target (K)';

	test('the usual keys leave a text as it was', () => {
		for (const text of [HINT, 'Hold S or Down to brake, and Tab cycles targets.'])
			assert.equal(keyProse(text), text);
	});

	test('the player’s own keys take their place', () => {
		set({ land: ['Enter', null], targets: [null, null] });
		assert.equal(keyWords(HINT), 'Press Enter to land. Pick a target');
		assert.deepEqual(inputNames(['L', 'Click']), ['Enter', 'Click']);
	});
});
