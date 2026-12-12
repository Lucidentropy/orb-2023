// Pulls the recording player's position and velocity (PSC section, plain floats at bit 90) and
// follows the other player through the ghost section by continuity.
import { readRecords, readPacketHead } from './t1rec.mjs';
import { matchDiscImpacts, readDiscEvents, uniqueBlasts } from './discs.mjs';

const f32 = new Float32Array(1),
	u32 = new Uint32Array(f32.buffer);
const fl = (b, at) => ((b.bit = at), (u32[0] = b.int(32) >>> 0), f32[0]);
// Broadside's playable area, the default for recordings that don't give their map's.
const BROADSIDE = [
	[-1100, -900, 60],
	[700, 700, 500]
];
const within = ([lo, hi], v) => v.every((x, k) => Number.isFinite(x) && x > lo[k] && x < hi[k]);

export function track(file, from, to, bounds = BROADSIDE) {
	const inMap = (v) => within(bounds, v);
	const recs = readRecords(file);
	const me = [],
		them = [],
		moves = [],
		shots = [],
		impacts = [],
		blasts = [],
		chat = [];
	let last = null,
		lastAt = 0;
	for (const r of recs) {
		if (r.time < from || r.time > to) continue;
		if (r.type === 'move') moves.push(r);
		if (r.type !== 'packet') continue;
		const { b, events } = readPacketHead(r.data, {
			say: (message) => chat.push({ time: r.time, ...message })
		});
		if (!events.ok || !b.flag()) continue;
		const s = b.bit + 90;
		if (s + 192 > b.max) continue;
		readDiscEvents(r.data, r.time, s + 192, shots, impacts, blasts);
		const pos = [0, 1, 2].map((k) => fl(b, s + k * 32));
		const vel = [3, 4, 5].map((k) => fl(b, s + k * 32));
		if (!inMap(pos)) continue;
		me.push({ t: r.time, pos, vel });
		let best = null;
		for (let o = s + 192; o + 96 <= b.max; o++) {
			const v = [0, 1, 2].map((k) => fl(b, o + k * 32));
			if (!inMap(v)) continue;
			const fromMe = Math.hypot(v[0] - pos[0], v[1] - pos[1], v[2] - pos[2]);
			if (fromMe < 0.5) continue;
			const d = last ? Math.hypot(v[0] - last[0], v[1] - last[1], v[2] - last[2]) : 0;
			const reach = last ? 6 + 120 * ((r.time - lastAt) / 1000) : Infinity;
			if (d > reach) continue;
			if (!best || d < best.d) best = { d, pos: v, off: o - s };
		}
		if (best && (last || best.off < 400)) {
			them.push({ t: r.time, pos: best.pos, off: best.off });
			last = best.pos;
			lastAt = r.time;
		} else if (r.time - lastAt > 3000) last = null;
	}
	return {
		me,
		them,
		moves,
		chat,
		grenades: uniqueBlasts(blasts),
		...matchDiscImpacts(shots, impacts)
	};
}
