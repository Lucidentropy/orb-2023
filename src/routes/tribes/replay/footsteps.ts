import type { ReplayCue } from './replayAudio';

const dir = '/audio/tribes/replay';
// The heavy armor's foot sounds from ArmorData.cs: soft on terrain, hard on base floors.
const FEET = {
	soft: [`${dir}/hfootlsoft.wav`, `${dir}/hfootrsoft.wav`],
	hard: [`${dir}/hfootlhard.wav`, `${dir}/hfootrhard.wav`]
};
const LAND = `${dir}/land_on_ground.wav`;
// Profile3dFoot and Profile3dNear from nsound.cs.
const FOOT_RANGE: [number, number] = [2, 30];
const NEAR_RANGE: [number, number] = [5, 40];
/** Meters per footfall: half the heavy armor's run cycle. */
const STEP = 3.5;
// Hard landings only; the heavy armor takes damage from 25 m/s (ArmorData.cs).
const LANDING_SPEED = 15;

/**
 * Footfalls and landings along a recorded track of [ms, x, y, z] in game axes. `floor` gives the
 * ground height under a point and whether it is a base floor; null means no ground nearby.
 */
export function footstepCues(
	samples: number[][],
	floor: (x: number, y: number, height: number) => { height: number; hard: boolean }
): ReplayCue[] {
	const cues: ReplayCue[] = [];
	let walked = 0;
	let foot = 0;
	let airborneSince: number | null = null;
	for (let i = 1; i < samples.length; i++) {
		const [time, x, y, z] = samples[i];
		const [before, px, py, pz] = samples[i - 1];
		const dt = time - before;
		const flat = Math.hypot(x - px, y - py);
		// A jump this far between samples is a respawn, not movement.
		if (dt <= 0 || flat > 30) {
			walked = 0;
			airborneSince = null;
			continue;
		}
		const ground = floor(x, y, z);
		const point = [x, ground.height, -y];
		const grounded = z - ground.height < 0.4;
		if (!grounded) {
			airborneSince ??= time;
			walked = 0;
			continue;
		}
		if (airborneSince !== null) {
			const falling = ((pz - z) * 1000) / dt;
			if (time - airborneSince > 500 && falling > LANDING_SPEED)
				cues.push({ time, point, url: LAND, level: 0.7, range: NEAR_RANGE });
			airborneSince = null;
		}
		walked += flat;
		if (walked < STEP) continue;
		walked -= STEP;
		foot = 1 - foot;
		cues.push({
			time,
			point,
			url: FEET[ground.hard ? 'hard' : 'soft'][foot],
			level: 0.5,
			range: FOOT_RANGE
		});
	}
	return cues;
}
