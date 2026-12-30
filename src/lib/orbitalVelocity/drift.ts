import type { AdriftCrate, GoodId } from '$lib/types/orbitalVelocity';

/** Seconds a crate drifts before it's lost. */
export const CRATE_LIFE = 150;
/** How quickly crates slow down, as the share of their speed they lose in a second. */
export const CRATE_DRAG = 0.35;
/** The most crates adrift in a system. The oldest go first. */
export const MOST_ADRIFT = 200;
/** How fast crates are thrown out, in pixels per second. */
const THROW = 70;
/** The share of a wreck's crates that the blast flings far out, and how fast. */
const FLUNG = { share: 0.45, speed: [170, 460] };
/** How fast a tractor beam brings a crate in, how quickly the crate follows, and how far to the side a fixed beam holds one, in radians. */
export const HAUL = { speed: 140, perPull: 1 / 12, gives: 4, arc: 0.7 };
/** How far past its hull a ship picks up crates, in pixels. */
export const SCOOP_REACH = 28;
/** How far to the sides cargo is scattered from a ship that breaks up, as shares of its length. */
const SCATTER = { along: 0.42, across: 0.14 };
/** How far behind the stern jettisoned cargo comes out, in pixels. */
const ASTERN = 19;

/** The ship a load comes from. */
export interface CrateSource {
	x: number;
	y: number;
	vx: number;
	vy: number;
	angle: number;
	length: number;
}

export type LooseCrate = Pick<
	AdriftCrate,
	'good' | 'tons' | 'spare' | 'find' | 'finder' | 'salvaged' | 'x' | 'y' | 'vx' | 'vy'
> & {
	/** Whether it's only for players, and other ships leave it alone. */
	prize?: boolean;
};

const thrown = ({ vx, vy }: CrateSource, way: number, speed: number) => ({
	vx: vx * 0.6 + Math.sin(way) * speed,
	vy: vy * 0.6 - Math.cos(way) * speed
});

/** Scatters a load across the whole of a ship, a crate for each of `loads`. A `blast` flings some of them far out. */
export function scatter(
	at: CrateSource,
	good: GoodId,
	loads: number[],
	blast: boolean
): LooseCrate[] {
	const [sin, cos] = [Math.sin(at.angle), Math.cos(at.angle)];
	return loads.map((tons) => {
		const ahead = (Math.random() * 2 - 1) * SCATTER.along * at.length;
		const right = (Math.random() * 2 - 1) * SCATTER.across * at.length;
		const [slow, fast] = FLUNG.speed;
		const speed =
			blast && Math.random() < FLUNG.share
				? slow + Math.random() * (fast - slow)
				: THROW * (0.4 + Math.random() * 0.6) * (1 + at.length / 500);
		return {
			good,
			tons,
			x: at.x + cos * right + sin * ahead,
			y: at.y + sin * right - cos * ahead,
			...thrown(at, Math.random() * Math.PI * 2, speed)
		};
	});
}

/** Puts a load out behind a ship. */
export function putAstern(at: CrateSource, good: GoodId, loads: number[]): LooseCrate[] {
	const stern = at.length / 2 + ASTERN;
	return loads.map((tons) => {
		const way = at.angle + Math.PI + (Math.random() - 0.5) * 1.1;
		return {
			good,
			tons,
			x: at.x - Math.sin(at.angle) * stern,
			y: at.y + Math.cos(at.angle) * stern,
			...thrown(at, way, THROW * (0.3 + Math.random() * 0.9))
		};
	});
}

/** Where a crate is after drifting for `seconds`, and how fast it still is. */
export function driftOn(
	{ x, y, vx, vy }: Pick<LooseCrate, 'x' | 'y' | 'vx' | 'vy'>,
	seconds: number
) {
	const left = Math.exp(-CRATE_DRAG * seconds);
	const gone = (1 - left) / CRATE_DRAG;
	return { x: x + vx * gone, y: y + vy * gone, vx: vx * left, vy: vy * left };
}
