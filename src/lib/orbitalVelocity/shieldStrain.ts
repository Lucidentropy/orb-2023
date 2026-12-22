/**
 * A shield is split into zones, four bands from stern to bow on each side. Each heats up where it's
 * hit and cools again over time. A hot zone gives way faster, and one that gets too hot breaks, so
 * that hull damage gets through it while the rest of the shield still holds. Fire spread over the
 * whole ship wears a shield down more slowly than fire on one spot.
 */
export const STRAIN_ZONES = 8;
/** The share of a full shield that, landing on one zone in one go, heats it all the way up. */
const HEAT_HOLDS = 0.3;
/** How much of a hit's heat reaches the zones beside it along the ship, and across it. */
const ALONG = 0.35;
const ACROSS = 0.2;
/** Heat a zone loses each second. */
const COOLING = 0.12;
/** The heat a zone breaks at, the heat it mends again at, and the most it can hold. */
export const BREAKS = 1;
const MENDED = 0.45;
export const MOST_HEAT = 1.6;
/** How much more of the shield a hit takes on a zone just short of breaking. */
const HOT_DRAIN = 0.6;
/** The share of a hit's hull damage that gets through a broken zone. */
const BLEED = 0.45;

export interface ShieldStrain {
	/** For each zone, 0 when cool, `BREAKS` when it breaks, up to `MOST_HEAT`. */
	heat: number[];
	broken: boolean[];
	/** The full shield, which heat is measured against. */
	full: number;
}

export const freshStrain = (full: number): ShieldStrain => ({
	heat: Array(STRAIN_ZONES).fill(0),
	broken: Array(STRAIN_ZONES).fill(false),
	full
});

/** Where a place `dx`, `dy` pixels from a ship's middle is on it, in shares of half its length: right, then toward the nose. */
export function onShip(angle: number, half: number, dx: number, dy: number): [number, number] {
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	return [(dx * c + dy * s) / half, (dx * s - dy * c) / half];
}

/** The zone at (`x`, `y`) on a ship, as `onShip` gives them. */
export function zoneAt(x: number, y: number): number {
	const band = Math.min(3, Math.max(0, Math.floor((y + 1) * 2)));
	return band * 2 + (x < 0 ? 0 : 1);
}

function heatUp(strain: ShieldStrain, zone: number, amount: number): void {
	const add = (at: number, share: number) => {
		if (at < 0 || at >= STRAIN_ZONES) return;
		strain.heat[at] = Math.min(MOST_HEAT, strain.heat[at] + amount * share);
		if (strain.heat[at] >= BREAKS) strain.broken[at] = true;
	};
	add(zone, 1);
	add(zone - 2, ALONG);
	add(zone + 2, ALONG);
	add(zone ^ 1, ACROSS);
}

/**
 * What a shield hit of `amount` on `zone` does: heats the zone, `heats` times as much for weapons
 * made to break shields, and returns how much of the shield it takes after the zone's heat and the
 * share of its hull damage that gets through a broken zone.
 */
export function strainHit(
	strain: ShieldStrain,
	zone: number,
	amount: number,
	heats = 1
): { drain: number; bleed: number } {
	const broken = strain.broken[zone];
	const drain = amount * (1 + HOT_DRAIN * Math.min(1, strain.heat[zone]));
	heatUp(strain, zone, (drain * heats) / Math.max(1, strain.full * HEAT_HOLDS));
	return { drain, bleed: broken ? BLEED : 0 };
}

/** Cools every zone over `dt` seconds, mending those that have cooled enough. */
export function coolStrain(strain: ShieldStrain, dt: number): void {
	for (let i = 0; i < STRAIN_ZONES; i++) {
		strain.heat[i] = Math.max(0, strain.heat[i] - COOLING * dt);
		if (strain.heat[i] < MENDED) strain.broken[i] = false;
	}
}

/** Whether any zone is warm enough to show. */
export const isStrained = (strain: ShieldStrain | null | undefined) =>
	!!strain && strain.heat.some((heat) => heat > 0.04);
