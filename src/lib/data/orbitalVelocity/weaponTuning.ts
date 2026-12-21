import type { LinearColor, Weapon, WeaponId } from '$lib/types/orbitalVelocity';
import { isColor, isObject } from './lookTuning';
import { isAllowed, type NumberControl } from './tuning';
import saved from './weaponTuning.json';

type Setting = number | boolean | LinearColor;
/** A weapon's settings by where they are in it, such as `damage.hull`. */
export type WeaponSettings = Record<string, Setting>;

const NUMBERS: Record<string, NumberControl> = {
	reload: { label: 'Reload (s)', min: 0.05, max: 20, step: 0.01 },
	life: { label: 'Flies for (s)', min: 0.05, max: 30, step: 0.01 },
	speed: { label: 'Top speed (px/s)', min: 0, max: 6000, step: 10 },
	acceleration: { label: 'Acceleration', min: 10, max: 5000, step: 10 },
	reach: { label: 'Beam reach (px)', min: 10, max: 6000, step: 10 },
	homing: { label: 'Turning (°/s)', min: 0, max: 720, step: 1, degrees: true },
	weave: { label: 'Weaves (°)', min: 0, max: 90, step: 1, degrees: true },
	'seeker.smallest': { label: 'Smallest target (px)', min: 0, max: 600, step: 1 },
	'seeker.largest': { label: 'Largest ship (px)', min: 10, max: 2000, step: 5 },
	'seeker.view': { label: 'Sees off its nose (°)', min: 5, max: 180, step: 1, degrees: true },
	'turret.turn': { label: 'Turret turning (°/s)', min: 1, max: 1080, step: 1, degrees: true },
	'turret.gain': {
		label: 'Turret gets up to speed (°/s²)',
		min: 1,
		max: 7200,
		step: 1,
		degrees: true
	},
	'turret.aim': { label: 'Fires within (°)', min: 0.1, max: 45, step: 0.1, degrees: true },
	'turret.arc': { label: 'Turns to either side (°)', min: 5, max: 180, step: 1, degrees: true },
	pellets: { label: 'Pellets a shot', min: 1, max: 40, step: 1 },
	'salvo.count': { label: 'Shots in a salvo', min: 1, max: 60, step: 1 },
	'salvo.gap': { label: 'Between salvo shots (s)', min: 0, max: 2, step: 0.01 },
	'salvo.fan': { label: 'Salvo fans out (°)', min: 0, max: 180, step: 1, degrees: true },
	spread: { label: 'Inaccuracy (°)', min: 0, max: 45, step: 0.1, degrees: true },
	'damage.shield': { label: 'Shield damage', min: 0, max: 2000, step: 1 },
	'damage.hull': { label: 'Hull damage', min: 0, max: 2000, step: 1 },
	rocks: { label: 'Times harder on rocks', min: 0, max: 50, step: 0.1 },
	blast: { label: 'Blast (px)', min: 1, max: 600, step: 1 },
	fuse: { label: 'Goes off within (px)', min: 0, max: 400, step: 1 },
	pierce: { label: 'Damage kept going through', min: 0, max: 1, step: 0.01 },
	stall: { label: 'Stops shield recharge (s)', min: 0, max: 30, step: 0.1 },
	flash: { label: 'Muzzle flash', min: 0, max: 4, step: 0.05 },
	recoil: { label: 'Recoil (s)', min: 0, max: 5, step: 0.01 },
	impact: { label: 'Push', min: 0, max: 10000, step: 1 },
	length: { label: 'Shot length (px)', min: 0, max: 120, step: 1 },
	width: { label: 'Shot width (px)', min: 0.5, max: 30, step: 0.1 },
	'smoke.life': { label: 'Smoke lasts (s)', min: 0.05, max: 12, step: 0.05 },
	'smoke.width': { label: 'Smoke width (px)', min: 0, max: 30, step: 0.1 },
	'smoke.endWidth': { label: 'Smoke width at the end (px)', min: 0, max: 80, step: 0.5 },
	'smoke.density': { label: 'Smoke thickness', min: 0, max: 1, step: 0.01 }
};

const COLORS: Record<string, string> = { color: 'Color', 'smoke.color': 'Smoke color' };

const FLAGS: Record<string, string> = {
	'seeker.rocks': 'Follows rocks',
	'seeker.ships': 'Follows the targeted ship',
	'seeker.shots': 'Follows missiles coming in',
	'turret.intercepts': 'Shoots at missiles coming in'
};

function settingAt(weapon: Weapon, path: string): unknown {
	return path
		.split('.')
		.reduce<unknown>((part, key) => (isObject(part) ? part[key] : undefined), weapon);
}

/** The settings a weapon has. Those it doesn't use, such as a laser's smoke, are left out. */
export function weaponControls(weapon: Weapon) {
	const has = ([path]: [string, unknown]) => settingAt(weapon, path) !== undefined;
	return {
		numbers: Object.entries(NUMBERS).filter(has),
		colors: Object.entries(COLORS).filter(has),
		flags: Object.entries(FLAGS).filter(has)
	};
}

const pathsOf = (weapon: Weapon) =>
	Object.values(weaponControls(weapon)).flatMap((controls) => controls.map(([path]) => path));

export const weaponSettings = (weapon: Weapon): WeaponSettings =>
	Object.fromEntries(pathsOf(weapon).map((path) => [path, settingAt(weapon, path) as Setting]));

/** Changes a weapon in place, so shots already flying follow too. */
export function tuneWeapon(weapon: Weapon, settings: WeaponSettings): void {
	for (const [path, setting] of Object.entries(settings)) {
		const [outer, inner] = path.split('.');
		const part: unknown = inner ? settingAt(weapon, outer) : weapon;
		if (isObject(part)) part[inner ?? outer] = setting;
	}
}

/** Reads all of a weapon's settings from a request, or null if any is missing or not allowed. */
export function readWeaponSettings(weapon: Weapon, value: unknown): WeaponSettings | null {
	if (!isObject(value)) return null;
	const { numbers, colors, flags } = weaponControls(weapon);
	const fine =
		numbers.every(([path, control]) => isAllowed(control, value[path])) &&
		colors.every(([path]) => isColor(value[path])) &&
		flags.every(([path]) => typeof value[path] === 'boolean');
	if (!fine) return null;
	return Object.fromEntries(pathsOf(weapon).map((path) => [path, value[path] as Setting]));
}

export const WEAPON_TUNING = saved as Partial<Record<WeaponId, WeaponSettings>>;

/** Puts the saved settings over the weapons, where they're defined in code. */
export function applyWeaponTuning(weapons: Record<WeaponId, Weapon>): void {
	for (const [id, settings] of Object.entries(WEAPON_TUNING))
		if (Object.hasOwn(weapons, id)) tuneWeapon(weapons[id as WeaponId], settings);
}
