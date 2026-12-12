/** A mortar, plasma or blaster shot rebuilt from a kill: [fire ms, weapon, from x, y, z, to x, y, z]. */
export type KillShot = [number, string, number, number, number, number, number, number];

type Vec3 = [number, number, number];

export type ShotFlight = {
	time: number;
	flight: number;
	weapon: string;
	from: Vec3;
	to: Vec3;
	/** Scene units per ms. */
	velocity: Vec3;
	/** Downward pull in scene units per ms squared; only mortar shells arc. */
	gravity: number;
};

// Flight speeds (m/s) from baseProjData.cs, matching scripts/tribes/killShots.mjs.
const SPEED: Record<string, number> = { mortar: 45, plasma: 55, blaster: 200 };
// The game's gravity, 20 m/s².
const GRAVITY = 20e-6;

const scenePoint = (x: number, y: number, z: number): Vec3 => [x, z, -y];

export function shotFlights(shots: KillShot[]): ShotFlight[] {
	return shots.flatMap(([time, weapon, fx, fy, fz, tx, ty, tz]) => {
		const speed = SPEED[weapon];
		if (!speed) return [];
		const from = scenePoint(fx, fy, fz);
		const to = scenePoint(tx, ty, tz);
		const flight = (Math.hypot(tx - fx, ty - fy, tz - fz) / speed) * 1000;
		const gravity = weapon === 'mortar' ? GRAVITY : 0;
		const velocity = from.map((v, k) => (to[k] - v) / flight) as Vec3;
		velocity[1] += (gravity * flight) / 2;
		return [{ time, flight, weapon, from, to, velocity, gravity }];
	});
}

/** Where a shot is `age` ms after firing, and the way it is heading. */
export function shotAt(f: ShotFlight, age: number) {
	const at = f.from.map((v, k) => v + f.velocity[k] * age) as Vec3;
	at[1] -= (f.gravity * age * age) / 2;
	const dir: Vec3 = [f.velocity[0], f.velocity[1] - f.gravity * age, f.velocity[2]];
	const length = Math.hypot(...dir) || 1;
	return { at, dir: dir.map((v) => v / length) as Vec3 };
}
