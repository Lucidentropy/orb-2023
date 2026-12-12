// Follows every moving object in a recording's ghost section. Each ghost update that carries a
// position has the ghost's index in the 9 bits that start 22 bits before the plain f32 x, y, z,
// then seven clear bits and a set one, which noise that reads as a position rarely has.
import { readRecords, readPacketHead } from './t1rec.mjs';

const f32 = new Float32Array(1),
	u32 = new Uint32Array(f32.buffer);
const fl = (b, at) => ((b.bit = at), (u32[0] = b.int(32) >>> 0), f32[0]);
const ID_BEFORE = 22,
	ID_BITS = 9;

/**
 * Positions per ghost index between two recording times, as [ms, x, y, z] in game axes.
 * bounds: [[min x, min y, min z], [max x, max y, max z]] of the map's playable area.
 */
export function ghostPaths(file, from, to, bounds) {
	const [lo, hi] = bounds;
	const inside = (v) =>
		v.every((x, k) => Number.isFinite(x) && x > lo[k] && x < hi[k]) &&
		(Math.abs(v[0]) > 1 || Math.abs(v[1]) > 1);
	const paths = new Map();
	for (const r of readRecords(file)) {
		if (r.type !== 'packet' || r.time < from) continue;
		if (r.time > to) break;
		const { b, events } = readPacketHead(r.data, {});
		if (!events.ok || !b.flag()) continue;
		const s = b.bit;
		// The recording player's own state fills the first 282 bits.
		for (let o = s + 282; o + 96 <= b.max; o++) {
			const v = [0, 1, 2].map((k) => fl(b, o + k * 32));
			if (!inside(v)) continue;
			b.bit = o - ID_BEFORE;
			const id = b.int(ID_BITS);
			if (b.int(8) !== 0x80) continue;
			if (!paths.has(id)) paths.set(id, []);
			const path = paths.get(id);
			if (path.at(-1)?.[0] === r.time) continue;
			path.push([r.time, ...v]);
		}
	}
	return paths;
}

/**
 * Splits ghost paths into lives that move like players: unbroken by long gaps or impossible
 * jumps, alive for a few seconds and covering some ground. Discs, flags and fixed objects drop out.
 */
export function playerLives(paths, { gap = 2000, minLength = 4000, minTravel = 15 } = {}) {
	const lives = [];
	for (const [id, path] of paths) {
		let life = [];
		const close = () => {
			if (life.length > 5) {
				const span = life.at(-1)[0] - life[0][0];
				let travel = 0,
					fastest = 0;
				for (let i = 1; i < life.length; i++) {
					const d = Math.hypot(...[1, 2, 3].map((k) => life[i][k] - life[i - 1][k]));
					travel += d;
					fastest = Math.max(fastest, d / Math.max(0.001, (life[i][0] - life[i - 1][0]) / 1000));
				}
				// Noise that happens to read as a position never updates steadily.
				const steady = life.length / (span / 1000) >= 1.5;
				if (span >= minLength && travel >= minTravel && steady)
					lives.push({ id, samples: life, travel, fastest });
			}
			life = [];
		};
		for (const p of path) {
			const q = life.at(-1);
			if (q) {
				const dt = (p[0] - q[0]) / 1000;
				const d = Math.hypot(p[1] - q[1], p[2] - q[2], p[3] - q[3]);
				if (dt * 1000 > gap) close();
				else if (d > 6 + 150 * dt) continue;
			}
			life.push(p);
		}
		close();
	}
	return lives.sort((a, b) => a.samples[0][0] - b.samples[0][0]);
}

/**
 * Players other than the recording player, as one figure per slot of each team: a team's lives
 * that don't overlap share a slot, so a player who dies and respawns keeps one figure.
 * bases: each team's base as [x, y], team 0 first. host: the recording player's samples, whose
 * own corpse and nearby echoes are left out.
 */
export function ghostTeams(file, from, to, bounds, bases, host = []) {
	const lives = playerLives(ghostPaths(file, from, to, bounds));
	const hostAt = (t) => {
		let lo = 0,
			hi = host.length - 1;
		while (lo < hi) {
			const mid = (lo + hi + 1) >> 1;
			if (host[mid].t <= t) lo = mid;
			else hi = mid - 1;
		}
		return host[lo]?.pos;
	};
	const slots = [];
	let unsure = 0;
	for (const life of lives) {
		const onHost = life.samples.filter(([t, x, y, z]) => {
			const p = hostAt(t);
			return p && Math.hypot(x - p[0], y - p[1], z - p[2]) < 2;
		}).length;
		if (onHost > life.samples.length / 2) continue;
		// Players respawn in their own base; one first seen elsewhere goes to the nearer base's team.
		const [, x, y] = life.samples[0];
		const away = bases.map(([bx, by]) => Math.hypot(x - bx, y - by));
		const team = away[0] < away[1] ? 0 : 1;
		if (Math.min(...away) > 100) unsure++;
		const start = life.samples[0][0];
		let slot = slots.find((s) => s.team === team && s.samples.at(-1)[0] + 1500 < start);
		if (!slot) slots.push((slot = { team, samples: [] }));
		slot.samples.push(...life.samples);
	}
	return { slots, lives: lives.length, unsure };
}
