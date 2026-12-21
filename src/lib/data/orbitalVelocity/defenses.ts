import type {
	DefenseTurret,
	FactionId,
	Station,
	Weapon,
	WeaponId
} from '$lib/types/orbitalVelocity';
import { motionOf } from './orbits';
import { isAllowed, type NumberControl } from './tuning';
import { FACTIONS } from './factions';
import { rangeOf, WEAPONS } from './weapons';

/** The settings of a defense turret that are numbers, for sliders and for checking saves. */
export const DEFENSE_NUMBERS: Record<
	'angle' | 'distance' | 'damage' | 'range' | 'speed',
	NumberControl
> = {
	angle: { label: 'Around the station (°)', min: -180, max: 180, step: 1, degrees: true },
	distance: { label: 'Out from its middle (px)', min: 0, max: 2000, step: 1 },
	damage: { label: 'Damage', min: 0.25, max: 4, step: 0.05 },
	range: { label: 'Range', min: 0.25, max: 4, step: 0.05 },
	speed: { label: 'Shot speed', min: 0.25, max: 4, step: 0.05 }
};

/** A turret to start from, just outside a station. */
export function newTurret(station: Station, at: number): DefenseTurret {
	return {
		weapon: 'laser-turret',
		faction: 'blue',
		angle: ((at * 137.5) % 360) * (Math.PI / 180) - Math.PI,
		distance: Math.round(station.radius * 1.5),
		damage: 1,
		range: 1,
		speed: 1,
		broken: false
	};
}

/** The weapon a turret fires, with its modifiers on it. Range is kept apart from how fast shots go. */
export function turretWeapon({ weapon, damage, range, speed }: DefenseTurret): Weapon {
	const base = WEAPONS[weapon];
	return {
		...base,
		damage: { shield: base.damage.shield * damage, hull: base.damage.hull * damage },
		speed: base.speed * speed,
		...(base.guidance === 'beam'
			? { reach: rangeOf(base) * range }
			: { life: (base.life * range) / speed })
	};
}

/** Where a turret is, and how fast it's moving along with its station. */
export function turretPlace(station: Station, { angle, distance }: DefenseTurret) {
	const { vx, vy } = motionOf(station);
	return {
		x: station.x + Math.sin(angle) * distance,
		y: station.y - Math.cos(angle) * distance,
		vx,
		vy
	};
}

/** Reads a station's turrets from a request, or null if any setting is not allowed. */
export function readDefenses(value: unknown): DefenseTurret[] | null {
	if (value === undefined) return [];
	if (!Array.isArray(value) || value.length > 24) return null;
	const read = value.map((given): DefenseTurret | null => {
		if (!given || typeof given !== 'object') return null;
		const { weapon, faction, broken, ...rest } = given as Record<string, unknown>;
		if (typeof weapon !== 'string' || !(weapon in WEAPONS)) return null;
		if (typeof faction !== 'string' || !(faction in FACTIONS)) return null;
		if (typeof broken !== 'boolean') return null;
		const numbers = Object.keys(DEFENSE_NUMBERS).map((key) => [key, rest[key]]);
		if (!numbers.every(([key, number]) => isAllowed(DEFENSE_NUMBERS[key as 'angle'], number)))
			return null;
		return {
			weapon: weapon as WeaponId,
			faction: faction as FactionId,
			broken,
			...(Object.fromEntries(numbers) as Pick<DefenseTurret, 'angle'>)
		} as DefenseTurret;
	});
	return read.every(Boolean) ? (read as DefenseTurret[]) : null;
}
