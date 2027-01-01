import type { KeyAction, KeyBindings, KeyPair } from '$lib/types/orbitalVelocity';

/** The keys each action starts with. */
const DEFAULT_KEYS: Record<KeyAction, KeyPair> = {
	thrust: ['w', 'ArrowUp'],
	left: ['a', 'ArrowLeft'],
	right: ['d', 'ArrowRight'],
	reverse: ['s', 'ArrowDown'],
	boost: ['z', null],
	fire: ['Space', null],
	slot1: ['1', null],
	slot2: ['2', null],
	slot3: ['3', null],
	slot4: ['4', null],
	slot5: ['5', null],
	craft: ['g', null],
	vent: ['v', null],
	cloak: ['f', null],
	ping: ['r', null],
	probe: ['p', null],
	fish: ['x', null],
	ring: ['q', null],
	land: ['l', null],
	map: ['m', null],
	jump: ['j', null],
	next: ['Tab', null],
	hostile: ['n', null],
	targets: ['k', null],
	hail: ['y', null],
	board: ['b', null],
	order: ['e', null],
	escorts: ['t', null],
	status: ['c', null],
	missions: ['i', null],
	online: ['u', null],
	radio: ['Shift+m', null],
	options: ['o', null],
	controls: ['h', null],
	codex: ['F1', null]
};

export const KEY_ACTIONS = Object.keys(DEFAULT_KEYS) as KeyAction[];
/** The secondaries in their order, then the ship's craft. */
export const SLOT_ACTIONS: KeyAction[] = ['slot1', 'slot2', 'slot3', 'slot4', 'slot5'];
const FLIGHT_ACTIONS = ['left', 'right', 'thrust', 'reverse', 'fire', 'boost'] as const;
export type FlightAction = (typeof FLIGHT_ACTIONS)[number];

export const isFlightAction = (action: KeyAction): action is FlightAction =>
	(FLIGHT_ACTIONS as readonly KeyAction[]).includes(action);

/** These work for as long as the key is down, so Shift can't be part of it. */
export const isHeld = (action: KeyAction) =>
	isFlightAction(action) || SLOT_ACTIONS.includes(action);

/** Keys the browser or the computer needs, and those the game uses for the same thing everywhere. */
const TAKEN = new Set([
	...['Escape', 'Backspace', 'Control', 'Alt', 'AltGraph', 'Meta', 'ContextMenu', 'PrintScreen'],
	...['CapsLock', 'NumLock', 'ScrollLock', 'Fn', 'F5', 'F11', 'F12'],
	...['Dead', 'Process', 'Unidentified', 'Shift+Tab', 'Shift+Shift']
]);

/** Whether a key can be given to an action. */
export const isBindable = (key: unknown): key is string =>
	typeof key === 'string' && /^(?:Shift\+)?\S{1,20}$/.test(key) && !TAKEN.has(key);

type Pressed = Pick<KeyboardEvent, 'key' | 'code'>;

/** The name a key goes by here. The number keys go by their place, as some layouts need Shift for them. */
export function keyOf({ key, code }: Pressed): string {
	const digit = /^(?:Digit(\d)|Numpad([1-5]))$/.exec(code);
	if (digit) return digit[1] ?? digit[2];
	if (key === ' ') return 'Space';
	return key.length === 1 ? key.toLowerCase() : key;
}

const LABELS: Record<string, string> = {
	ArrowUp: '↑',
	ArrowDown: '↓',
	ArrowLeft: '←',
	ArrowRight: '→',
	PageUp: 'Page up',
	PageDown: 'Page down'
};

/** What's written on a key. */
export function keyLabel(key: string): string {
	if (key.startsWith('Shift+')) return `Shift+${keyLabel(key.slice('Shift+'.length))}`;
	return LABELS[key] ?? (key.length === 1 ? key.toUpperCase() : key);
}

const samePair = (one: KeyPair, other: KeyPair) => one[0] === other[0] && one[1] === other[1];

/** Every action's keys. One that the player gave to another action is gone from where it started. */
export function keysOf(changes: KeyBindings): Record<KeyAction, KeyPair> {
	const given = new Set(Object.values(changes).flat());
	const free = (key: string | null) => (given.has(key) ? null : key);
	return Object.fromEntries(
		KEY_ACTIONS.map((action) => {
			const [first, second] = DEFAULT_KEYS[action];
			return [action, changes[action] ?? [free(first), free(second)]];
		})
	) as Record<KeyAction, KeyPair>;
}

/** Gives an action a key, or none, and takes it from whatever had it. */
export function withKey(
	changes: KeyBindings,
	action: KeyAction,
	at: 0 | 1,
	key: string | null
): { changes: KeyBindings; lost: KeyAction | null } {
	const keys = keysOf(changes);
	const lost = key && KEY_ACTIONS.find((one) => one !== action && keys[one].includes(key));
	if (lost) keys[lost] = without(keys[lost], key);
	const pair = key ? without(keys[action], key) : ([...keys[action]] as KeyPair);
	pair[at] = key;
	keys[action] = pair;
	const changed = KEY_ACTIONS.filter((one) => !samePair(keys[one], DEFAULT_KEYS[one]));
	return {
		changes: Object.fromEntries(changed.map((one) => [one, keys[one]])),
		lost: lost || null
	};
}

const without = (pair: KeyPair, key: string) =>
	pair.map((one) => (one === key ? null : one)) as KeyPair;

/** Reads saved keys, leaving out what isn't allowed and any key that's there twice. */
export function readKeys(value: unknown): KeyBindings {
	const given = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const used = new Set<string>();
	const fine = (action: KeyAction, key: unknown) => {
		if (!isBindable(key) || used.has(key)) return null;
		if (isHeld(action) && key.startsWith('Shift+')) return null;
		used.add(key);
		return key;
	};
	const read: KeyBindings = {};
	for (const action of KEY_ACTIONS) {
		const pair = given[action];
		if (Array.isArray(pair)) read[action] = [fine(action, pair[0]), fine(action, pair[1])];
	}
	return read;
}

/** The key that the game's texts name for each action. */
const IN_TEXT = new Map(
	KEY_ACTIONS.map((action) => [keyLabel(DEFAULT_KEYS[action][0]!), action] as const)
);
export const actionInText = (label: string) => IN_TEXT.get(label);
