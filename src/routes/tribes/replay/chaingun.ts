type Vec3 = [number, number, number];

/** Chaingun fire from a recording: [from ms, to ms, player]. */
export type RecordedBurst = [from: number, to: number, player: string];

export type ChaingunShot = {
	player: string;
	time: number;
	origin: Vec3;
	direction: Vec3;
	/** Ms until the bullet stops at `impact`. */
	flight: number;
	impact: Vec3;
	/** Picks one of the three ricochet sounds and the spark's spin. */
	variant: number;
};

// ChaingunImage and ChaingunBullet from the game's item.cs and baseProjData.cs.
const SPIN_UP_MS = 500;
const FIRE_MS = 200;
const SPEED = 0.425;
const LIFETIME_MS = 1500;
const AIM_DEFLECTION = 0.005;
// Bullets aimed straight at the target all hit; a little scatter shows the misses around them.
const SCATTER = 0.025;
export const SPARK_MS = 400;

const random = (seed: number) => {
	const x = Math.sin(seed * 12.9898) * 43758.5453;
	return x - Math.floor(x);
};

/**
 * Re-fires each burst at the game's rate, from `muzzle` towards `target` (scene points, null when
 * that player is down), stopping each bullet at the target or where `solid` says it hit something.
 */
export function chaingunShots(
	bursts: RecordedBurst[],
	muzzle: (player: string, time: number) => Vec3 | null,
	target: (player: string, time: number) => Vec3 | null,
	solid: (point: Vec3) => boolean
): ChaingunShot[] {
	const shots: ChaingunShot[] = [];
	for (const [from, to, player] of bursts) {
		for (let time = from + SPIN_UP_MS; time <= to; time += FIRE_MS) {
			const origin = muzzle(player, time);
			const aim = target(player, time);
			if (!origin || !aim) continue;
			const seed = shots.length + time;
			const toward = aim.map((v, k) => v - origin[k]);
			const distance = Math.hypot(...toward);
			const spread = AIM_DEFLECTION + SCATTER * random(seed);
			const angle = random(seed + 1) * Math.PI * 2;
			const side = [-toward[2], 0, toward[0]].map(
				(v) => v / (Math.hypot(toward[0], toward[2]) || 1)
			);
			const raw = toward.map(
				(v, k) =>
					v / distance +
					side[k] * Math.cos(angle) * spread +
					(k === 1 ? Math.sin(angle) * spread : 0)
			);
			const length = Math.hypot(...raw);
			const direction = raw.map((v) => v / length) as Vec3;
			const reach = SPEED * LIFETIME_MS;
			const along = (d: number) => origin.map((v, k) => v + direction[k] * d) as Vec3;
			let stop = spread < AIM_DEFLECTION + SCATTER * 0.4 ? Math.min(distance, reach) : reach;
			for (let d = 2; d < stop; d += 2)
				if (solid(along(d))) {
					stop = d;
					break;
				}
			shots.push({
				player,
				time,
				origin,
				direction,
				flight: stop / SPEED,
				impact: along(stop),
				variant: Math.floor(random(seed + 2) * 3)
			});
		}
	}
	return shots.sort((a, b) => a.time - b.time);
}

/** Where a bullet's tracer is `age` ms after firing. */
export const tracerAt = (shot: ChaingunShot, age: number): Vec3 =>
	shot.origin.map((v, k) => v + shot.direction[k] * SPEED * age) as Vec3;
