import { between, type Random } from '$lib/orbitalVelocity/random';
import type { Anomaly, AnomalyId, AnomalyKind } from '$lib/types/orbitalVelocity';

/**
 * Rare things to see that change nothing else. The server has one happen near a pilot now and then,
 * and everyone in the system sees it unless it's `private`. Scheduled ones look after themselves.
 */
export const ANOMALIES: Record<AnomalyId, AnomalyKind> = {
	whale: {
		name: 'Whale',
		description: 'A whale from the fourth dimension comes up for a swim',
		scheduled: true
	},
	fold: {
		name: 'Fold',
		description: 'A crease runs across space, with everything mirrored along it',
		seconds: [9, 13],
		away: [0, 150],
		weight: 3
	},
	lens: {
		name: 'Lens',
		description: 'Something that can’t be seen drifts past, and the stars bend around it',
		seconds: [16, 22],
		away: [0, 120],
		weight: 3
	},
	whirlpool: {
		name: 'Whirlpool',
		description: 'Space twists into a spiral, holds, and snaps back with a ripple',
		seconds: [13, 16],
		away: [120, 280],
		weight: 3
	},
	shatter: {
		name: 'Shatter',
		description: 'The view cracks into shards that drift apart, then slide back together',
		seconds: [10, 13],
		away: [0, 200],
		weight: 3
	},
	wake: {
		name: 'Wake',
		description:
			'Ripples spread behind something huge just under the surface, which never comes up',
		seconds: [18, 24],
		away: [0, 200],
		weight: 3
	},
	echo: {
		name: 'Echo',
		description: 'A ship is followed around by itself from a few seconds ago',
		seconds: [25, 40],
		away: [0, 0],
		weight: 2,
		says: 'There’s a ship behind you. It’s yours'
	},
	delorean: {
		name: 'DeLorean',
		description:
			'A small car warps in, speeds off and is gone again, leaving two burning tire tracks',
		seconds: [12, 12],
		away: [130, 220],
		weight: 2
	},
	prism: {
		name: 'Prism',
		description: 'A slanted band splits starlight into a spectrum as it crosses the view',
		seconds: [13, 18],
		away: [80, 220],
		weight: 2
	},
	'glass-flock': {
		name: 'Glass Flock',
		description: 'A flock of translucent shapes banks in unison, catching light along its edges',
		seconds: [16, 23],
		away: [100, 220],
		weight: 2
	},
	starfall: {
		name: 'Starfall',
		description:
			'Bright fragments fall in parallel, shedding sparks and leaving glowing trails that cool behind them',
		seconds: [16, 22],
		away: [70, 210],
		weight: 2
	},
	'compass-drift': {
		name: 'Compass Drift',
		description:
			'Hundreds of tiny needles turn together as an invisible magnetic field changes direction',
		seconds: [18, 25],
		away: [90, 210],
		weight: 2
	},
	threadlight: {
		name: 'Threadlight',
		description: 'Three luminous threads braid across the dark and unwind from their ends',
		seconds: [16, 23],
		away: [90, 220],
		weight: 2
	},
	'pale-bloom': {
		name: 'Pale Bloom',
		description: 'A pale seed opens into a fan of branching filaments, then sheds its outer tips',
		seconds: [19, 27],
		away: [140, 230],
		weight: 2
	},
	'ghost-rings': {
		name: 'Ghost Rings',
		description:
			'Tilted orbital rings turn slowly around an empty center and fade out of alignment',
		seconds: [18, 25],
		away: [130, 230],
		weight: 2
	},
	'star-stitch': {
		name: 'Star Stitch',
		description:
			'Small white lights draw a crooked constellation that unpicks itself point by point',
		seconds: [18, 24],
		away: [80, 220],
		weight: 2
	},
	'far-thunder': {
		name: 'Far Thunder',
		description:
			'Lightning branches through a faint dust cloud and leaves cooling seams in its wake',
		seconds: [17, 24],
		away: [100, 230],
		weight: 2
	},
	'moire-tide': {
		name: 'Moiré Tide',
		description: 'Two ripples cross, leaving bright knots that move between their wavefronts',
		seconds: [15, 21],
		away: [90, 210],
		weight: 2
	}
};

/** Hours between anomalies in a system that someone is flying in, on average. */
export const ANOMALY_HOURS = 10;
/** Seconds that an echo is behind. */
export const ECHO_DELAY = 3;

const ROLLED = (Object.entries(ANOMALIES) as [AnomalyId, AnomalyKind][]).flatMap(([id, kind]) =>
	kind.scheduled ? [] : [{ id, weight: kind.weight }]
);

/** Which one happens in a system in the next `dt` seconds, which is nearly always none. */
export function rollAnomaly(random: Random, dt: number): AnomalyId | null {
	if (random() >= dt / (ANOMALY_HOURS * 3600)) return null;
	let roll = random() * ROLLED.reduce((sum, { weight }) => sum + weight, 0);
	return (ROLLED.find(({ weight }) => (roll -= weight) < 0) ?? ROLLED[0]).id;
}

/** One that happens near a pilot's ship at (`x`, `y`). Null for scheduled ones. */
export function anomalyNear(
	random: Random,
	id: AnomalyId,
	pilot: string,
	{ x, y }: { x: number; y: number }
): Anomaly | null {
	const kind = ANOMALIES[id];
	if (kind.scheduled) return null;
	const [away, side] = [between(random, kind.away), random() * Math.PI * 2];
	return {
		id,
		pilot,
		seconds: between(random, kind.seconds),
		x: x + Math.cos(side) * away,
		y: y + Math.sin(side) * away,
		angle: random() * Math.PI * 2
	};
}
