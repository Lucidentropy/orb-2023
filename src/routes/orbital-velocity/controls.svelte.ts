import {
	KEY_ACTIONS,
	SLOT_ACTIONS,
	actionInText,
	isHeld,
	keyLabel,
	keyOf,
	keysOf
} from '$lib/data/orbitalVelocity/keyBindings';
import type { GameOptions, KeyAction, PadBindings } from '$lib/types/orbitalVelocity';

/** The player's keys and controller buttons, which the game and every hint on screen go by. */
class Controls {
	keys = $state.raw(keysOf({}));
	pad = $state.raw<PadBindings>({});
	actions = $derived(
		new Map(KEY_ACTIONS.flatMap((action) => this.keys[action].map((key) => [key, action])))
	);
}

export const controls = new Controls();

export function useControls({ keys, padButtons }: GameOptions): void {
	controls.keys = keysOf(keys);
	controls.pad = padButtons;
}

/** What a key press is for. With Shift down, only keys that are held and those set with Shift count. */
export function actionFor(event: KeyboardEvent): KeyAction | undefined {
	const { actions } = controls;
	const key = keyOf(event);
	const action = actions.get(key);
	if (!event.shiftKey || key === 'Shift') return action;
	const shifted = actions.get(`Shift+${key}`);
	return shifted ?? (action && (isHeld(action) || actions.has('Shift')) ? action : undefined);
}

/** The same with a window in front, where typing and moving between its buttons come first. */
export function actionInWindow(event: KeyboardEvent): KeyAction | undefined {
	const { key, target } = event;
	if (/^(?: |Enter|Tab|Home|End|Arrow.+|Page.+)$/.test(key)) return undefined;
	const typing = target instanceof HTMLElement && !!target.closest('input, textarea, select');
	return typing && !/^F\d+$/.test(key) ? undefined : actionFor(event);
}

/** Whether a key is one of an action's, whatever Shift is doing. */
export function isKeyFor(event: KeyboardEvent, action: KeyAction): boolean {
	const key = keyOf(event);
	return controls.keys[action].some((one) => one === key || one === `Shift+${key}`);
}

/** What to call the key for an action, or '' while it has none. */
export const keyName = (action: KeyAction): string => {
	const key = controls.keys[action].find(Boolean);
	return key ? keyLabel(key) : '';
};

const keyNames = (action: KeyAction) =>
	controls.keys[action].flatMap((key) => (key ? [keyLabel(key)] : []));

const KEY = '(Shift\\+M|F1|Tab|Space|[B-HJ-Z])';
const IN_BRACKETS = new RegExp(` ?\\((${KEY.slice(1, -1)}|[CI])\\)`, 'g');
const TO_PRESS = new RegExp(`\\b(P|p)ress ${KEY}\\b`, 'g');
/** The ways longer texts name a key. */
const MENTIONS = [
	/\b([Hh]old )(Space|[B-HJ-Z])\b(?! or Down)/g,
	/\b(with )([B-HJ-Z])(?=[,.])/g,
	/\b(or )(Tab)(?= to )/g,
	/\b([Uu]se )([1-5])(?= to )/g,
	/\b([Tt]he )([B-HJ-Z])(?= ring)/g,
	/(^|[.,] |and )(Tab|Space|[B-HJ-Z])(?= (?:activates|again|brakes|cycles|opens|sends|turns)\b)/g
];
const UNSET = '[no key set]';

/**
 * Names the player's own keys in a text that has the usual ones. `instead` can give something else to
 * press, such as a controller's button.
 */
export function keyWords(
	text: string,
	instead?: (key: string) => { name: string; hold?: boolean } | undefined
): string {
	return text
		.replace(IN_BRACKETS, (all, key: string) => {
			const other = instead?.(key);
			const name = other ? `${other.hold ? 'hold ' : ''}${other.name}` : nameOf(key);
			return name ? `${all[0] === ' ' ? ' ' : ''}(${name})` : '';
		})
		.replace(TO_PRESS, (_, p: string, key: string) => {
			const other = instead?.(key);
			const verb = other?.hold ? (p === 'P' ? 'Hold' : 'hold') : `${p}ress`;
			return `${verb} ${other ? other.name : nameOf(key) || UNSET}`;
		});
}

/** The same for a longer text, such as the manual's or an outfit's, which names keys in more ways. */
export function keyProse(text: string): string {
	const held = text.replace(
		/\b([Hh]old )S or Down\b/g,
		(_, hold: string) => hold + (keyNames('reverse').join(' or ').replace('↓', 'Down') || UNSET)
	);
	return MENTIONS.reduce(
		(now, mention) =>
			now.replace(mention, (_, before: string, key: string) => before + (nameOf(key) || UNSET)),
		keyWords(held)
	);
}

/** The player's key where a text has the usual one, or the same text if it isn't a key. */
export function nameOf(label: string): string {
	const action = actionInText(label);
	return action ? keyName(action) : label;
}

/** The player's keys for a list of things to press, such as `W` or `Click`. */
export const inputNames = (input: string[]): string[] =>
	input
		.flatMap((one) => (one === '1–4' ? slotNames() : [one === '↓' ? downName() : nameOf(one)]))
		.filter(Boolean);

function slotNames(): string[] {
	const names = SLOT_ACTIONS.slice(0, 4).map(keyName);
	return names.join('') === '1234' ? ['1–4'] : names;
}

function downName(): string {
	const [first, second] = controls.keys.reverse;
	return first && second ? keyLabel(second) : '';
}
