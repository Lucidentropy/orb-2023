import {
	STARTING_CITIES,
	STARTING_MOONLETS,
	STARTING_SHELL,
	startingLook,
	type SurfaceType
} from '$lib/data/orbitalVelocity/lookTuning';
import { PHENOMENA } from '$lib/data/orbitalVelocity/phenomena';
import { NO_FEATURES } from '$lib/data/orbitalVelocity/planets';
import { RING_STYLES } from '$lib/data/orbitalVelocity/ringLooks';
import type { LinearColor, PhenomenonLook, PlanetLook } from '$lib/types/orbitalVelocity';
import { shiftColor } from './colors';
import { holderOf, slotsOf, type Roll, type Slot } from './lookCode';
import { hashText, seededRandom } from './random';
import { range } from './randomLook';

/** How often a setting lands anywhere in its range, instead of near where it starts. */
const WILD = 0.25;
/** How far the others stray, as a share of the range. */
const SPREAD = 0.35;
/** How often something that starts switched off is switched on, and the least it then gets. */
const SPECIAL = 0.25;
const LEAST = 0.2;
const USUAL_PART = 0.85;
const EXTRA_PART = 0.35;
const EDGE_GAP = 0.1;
const DEGREES = 180 / Math.PI;

type Keep = (path: string, isColor: boolean) => boolean;

const ON_GROUND = 'look.surface.';

const PLANET_ROLLS: Record<Roll[0], Keep> = {
	surface: (path, isColor) => path.startsWith(ON_GROUND) && !isColor,
	colors: (_, isColor) => isColor,
	effects: (path) => path.startsWith('look.') && !path.startsWith(ON_GROUND)
};

const PHENOMENON_ROLLS: Record<Roll[0], Keep> = {
	surface: () => false,
	colors: (_, isColor) => isColor,
	effects: (_, isColor) => !isColor
};

export function rollNumber(slot: Slot, start: number, random: () => number): number {
	const [min, max, step, degrees] = slot.slice(1) as number[];
	const shown = degrees ? start * DEGREES : start;
	let next = shown + range(-1, 1, random) * random() * (max - min) * SPREAD;
	if (slot[0].endsWith('.seed')) next = range(min, max, random);
	else if (shown === 0)
		next = random() < SPECIAL ? range(min < 0 ? min : min + (max - min) * LEAST, max, random) : 0;
	else if (random() < WILD) next = range(min, max, random);
	const steps = Math.round((Math.min(max, Math.max(min, next)) - min) / step);
	const rounded = Math.min(max, Number((min + steps * step).toFixed(4)));
	return degrees ? Number((rounded / DEGREES).toFixed(5)) : rounded;
}

/**
 * Gives every setting that `keep` picks another value. Each one's comes from `key` and its own name,
 * so a setting never changes what the others get.
 */
function rollSlots<T extends object>(
	now: T,
	full: object,
	slots: Slot[],
	key: string,
	keep: Keep,
	partOdds: (path: string) => number = () => 0
): T {
	const next = structuredClone(now);
	const theme = seededRandom(hashText(key));
	const hue = range(0, 360, theme);
	const tint = range(-0.15, 0.2, theme);
	for (const slot of slots) {
		const path = slot[0].split('.');
		const name = path.at(-1)!;
		const holder = holderOf(next, path);
		if (!holder || !keep(slot[0], slot[1] === 'color')) continue;
		const random = seededRandom(hashText(`${key} ${slot[0]}`));
		const start = holderOf(full, path)![name];
		if (slot[1] === 'part')
			holder[name] = random() < partOdds(slot[0]) ? structuredClone(start) : null;
		else if (slot[1] === 'color')
			holder[name] = shiftColor(start as LinearColor, {
				hue: hue + range(-25, 25, random),
				saturation: tint + range(-0.05, 0.05, random),
				lightness: range(0.85, 1.15, random)
			});
		else holder[name] = rollNumber(slot, start as number, random);
	}
	return next;
}

function fullLook(type: SurfaceType): PlanetLook {
	const { surface, atmosphere } = startingLook(type);
	const earth = startingLook('terran').atmosphere!;
	const air = atmosphere ?? earth;
	return {
		surface,
		atmosphere: { ...air, clouds: air.clouds ?? earth.clouds, shell: STARTING_SHELL },
		rings: RING_STYLES.banded.look,
		cities: STARTING_CITIES,
		moonlets: STARTING_MOONLETS,
		features: NO_FEATURES
	} as PlanetLook;
}

function rollPlanet(look: PlanetLook, version: number, key: string, keep: Keep): PlanetLook {
	const { type } = look.surface;
	const usual = { look: startingLook(type) };
	const partOdds = (path: string) => {
		if (type === 'star' || (type === 'gas' && path === 'look.cities')) return 0;
		const steps = path.split('.');
		return holderOf(usual, steps)?.[steps.at(-1)!] ? USUAL_PART : EXTRA_PART;
	};
	const { look: next } = rollSlots(
		{ look },
		{ look: fullLook(type) },
		slotsOf(version, type),
		key,
		keep,
		partOdds
	);
	for (const part of [next.rings, next.moonlets])
		if (part) part.outer = Math.max(part.outer, Number((part.inner + EDGE_GAP).toFixed(2)));
	return next;
}

/** The look a seed starts from: a type, with every setting it has picked by the seed. */
export function freshLook(seed: number, version: number): PlanetLook {
	const types = slotsOf(version);
	const type = types[Math.floor(seededRandom(hashText(`${seed} type`))() * types.length)];
	return rollPlanet(startingLook(type), version, `${seed}`, (path) => path.startsWith('look.'));
}

export const rolledLook = (look: PlanetLook, version: number, [kind, number]: Roll): PlanetLook =>
	rollPlanet(look, version, `${kind} ${number}`, PLANET_ROLLS[kind]);

export const rolledPhenomenon = (
	look: PhenomenonLook,
	version: number,
	[kind, number]: Roll
): PhenomenonLook =>
	rollSlots(
		look,
		PHENOMENA[look.phenomenon].start,
		slotsOf(version, look.phenomenon),
		`${kind} ${number}`,
		PHENOMENON_ROLLS[kind]
	);
