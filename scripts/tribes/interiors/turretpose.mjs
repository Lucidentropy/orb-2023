import { readDts } from './dts.mjs';

export const EXTRACT = process.env.TRIBES_EXTRACT ?? 'T:/trorbs/extract';

const qmul = (a, c) => [
	a[3] * c[0] + a[0] * c[3] + a[1] * c[2] - a[2] * c[1],
	a[3] * c[1] - a[0] * c[2] + a[1] * c[3] + a[2] * c[0],
	a[3] * c[2] + a[0] * c[1] - a[1] * c[0] + a[2] * c[3],
	a[3] * c[3] - a[0] * c[0] - a[1] * c[1] - a[2] * c[2]
];
export const qrot = (q, x) => {
	const [qx, qy, qz, qw] = q;
	const t = [2 * (qy * x[2] - qz * x[1]), 2 * (qz * x[0] - qx * x[2]), 2 * (qx * x[1] - qy * x[0])];
	return [
		x[0] + qw * t[0] + qy * t[2] - qz * t[1],
		x[1] + qw * t[1] + qz * t[0] - qx * t[2],
		x[2] + qw * t[2] + qx * t[1] - qy * t[0]
	];
};
const nlerp = (a, b, t) => {
	const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
	const q = a.map((x, k) => x * (1 - t) + b[k] * d * t);
	const l = Math.hypot(...q);
	return q.map((x) => x / l);
};

/** Varying tracks of one sequence: node -> keys [{pos, rot, p}]. */
export function trackMap(d, seqName) {
	const seq = d.sequences.findIndex((q) => d.names[q.name] === seqName);
	const out = new Map();
	d.nodes.forEach((n, i) => {
		for (let k = 0; k < n.nSub; k++) {
			const u = d.subs[n.firstSub + k];
			if (u.seq !== seq) continue;
			const keys = d.keys
				.slice(u.first, u.first + u.n)
				.map((q) => ({ t: q.pos, ...d.transforms[q.key] }));
			if (new Set(keys.map((q) => JSON.stringify([q.rot, q.pos]))).size > 1) out.set(i, keys);
		}
	});
	return out;
}
export function sample(keys, t) {
	let i = 0;
	while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
	const a = keys[i],
		b = keys[Math.min(i + 1, keys.length - 1)];
	const f = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0;
	return { rot: nlerp(a.rot, b.rot, f), pos: a.pos.map((x, k) => x + (b.pos[k] - x) * f) };
}
/** World transforms of every node with the given sequence positions applied. */
export function worlds(d, applied) {
	const local = d.nodes.map(
		(n) => d.transforms[n.transform] ?? { rot: [0, 0, 0, 1], pos: [0, 0, 0] }
	);
	for (const [map, t] of applied) for (const [node, keys] of map) local[node] = sample(keys, t);
	const w = [];
	const solve = (i) => {
		if (w[i]) return w[i];
		const p = d.nodes[i].parent;
		if (p < 0) return (w[i] = { rot: local[i].rot, pos: local[i].pos });
		const up = solve(p);
		const r = qrot(up.rot, local[i].pos);
		return (w[i] = { rot: qmul(up.rot, local[i].rot), pos: up.pos.map((x, k) => x + r[k]) });
	};
	d.nodes.forEach((_, i) => solve(i));
	return w;
}

if (process.argv[1]?.endsWith('turretpose.mjs')) {
	for (const f of ['hellfiregun', 'mortar_turret']) {
		const d = readDts(`${EXTRACT}/${f}.DTS`);
		const turn = trackMap(d, 'turn'),
			elev = trackMap(d, 'elevate');
		const idx = (re) =>
			d.nodes.findIndex((n) => re.test(d.names[d.nodes.indexOf(n) >= 0 ? n.name : 0]));
		const pivot = idx(/^dummy turret 25$/);
		const tips = d.nodes
			.map((n, i) => [i, d.names[n.name]])
			.filter(([, nm]) => / 25$/.test(nm) || /muzzle|eye/.test(nm));
		console.log('==', f, 'pivot', pivot);
		for (const [tt, ee] of [
			[0, 0],
			[0, 0.5],
			[0, 1],
			[0.25, 0.5],
			[0.5, 0.5]
		]) {
			const w = worlds(d, [
				[turn, tt],
				[elev, ee]
			]);
			const fwd = qrot(w[pivot].rot, [0, 1, 0]);
			console.log(
				` turn ${tt} elev ${ee} pivot(0,1,0)->${fwd.map((x) => x.toFixed(2))}`,
				tips
					.filter(([i]) => d.nodes[i].parent >= 0)
					.filter(([, nm]) => /muzzle|kill|tail|eye|mk|back/.test(nm))
					.map(([i, nm]) => `${nm}:${w[i].pos.map((x) => x.toFixed(2))}`)
					.join('  ')
			);
		}
	}
}
