import { readFileSync } from 'node:fs';

/** Reads a Tribes 1 .dts shape and returns its default pose at the highest detail as triangles. */
export function readDts(file) {
	const b = readFileSync(file);
	let p = 0;
	const i32 = () => ((p += 4), b.readInt32LE(p - 4));
	const u32 = () => ((p += 4), b.readUInt32LE(p - 4));
	const i16 = () => ((p += 2), b.readInt16LE(p - 2));
	const u16 = () => ((p += 2), b.readUInt16LE(p - 2));
	const f32 = () => ((p += 4), b.readFloatLE(p - 4));
	const block = () => {
		const tag = b.slice(p, p + 4).toString('latin1');
		p += 4;
		const size = u32();
		const end = p + (size & 0x7fffffff);
		const len = u16();
		const name = b.slice(p, p + len).toString('latin1');
		p += len + (len & 1);
		const version = i32();
		return { tag, end, name, version };
	};

	const shape = block();
	const v = shape.version;
	const nNodes = u32(),
		nSeq = u32(),
		nSub = u32(),
		nKeys = u32(),
		nTrans = u32(),
		nNames = u32(),
		nObjs = u32(),
		nDetails = u32(),
		nMeshes = u32();
	const nTransitions = v >= 2 ? u32() : 0;
	const nTriggers = v >= 4 ? u32() : 0;
	const radius = f32();
	const center = [f32(), f32(), f32()];
	let bounds = null;
	if (v > 7)
		bounds = [
			[f32(), f32(), f32()],
			[f32(), f32(), f32()]
		];
	const nodes = [...Array(nNodes)].map(() =>
		v <= 7
			? { name: i32(), parent: i32(), nSub: i32(), firstSub: i32(), transform: i32() }
			: { name: i16(), parent: i16(), nSub: i16(), firstSub: i16(), transform: i16() }
	);
	const sequences = [...Array(nSeq)].map(() => {
		const q = { name: i32(), cyclic: i32(), duration: f32(), priority: i32() };
		p += v >= 5 ? 16 : v >= 4 ? 8 : 0;
		return q;
	});
	const subs = [...Array(nSub)].map(() =>
		v <= 7 ? { seq: i32(), n: i32(), first: i32() } : { seq: i16(), n: i16(), first: i16() }
	);
	const keys = [...Array(nKeys)].map(() => {
		if (v < 3) return { pos: f32(), key: u32() & 0x3fffffff, mat: 0 };
		if (v <= 7) return { pos: f32(), key: u32(), mat: u32() };
		return { pos: f32(), key: u16(), mat: u16() };
	});
	const transforms = [...Array(nTrans)].map(() => {
		let rot;
		if (v < 7) rot = [f32(), f32(), f32(), f32()];
		else rot = [i16(), i16(), i16(), i16()].map((x) => x / 0x7fff);
		const pos = [f32(), f32(), f32()];
		if (v <= 7) p += 12;
		// Stored quaternions turn the opposite way to the usual convention (checked against shape bounds).
		return { rot: [-rot[0], -rot[1], -rot[2], rot[3]], pos };
	});
	const names = [...Array(nNames)].map(() => {
		const s = b.slice(p, p + 24);
		p += 24;
		return s.slice(0, s.indexOf(0) < 0 ? 24 : s.indexOf(0)).toString('latin1');
	});
	const objects = [...Array(nObjs)].map(() => {
		if (v <= 7) {
			// v7: 2 bytes and 4 bytes of padding, a 3x3 rotation then the offset, then nSub and firstSub.
			const o = { name: i16(), flags: u16(), mesh: i32(), node: i16() };
			p += 6 + 36;
			o.offset = [f32(), f32(), f32()];
			o.nSub = i32();
			o.firstSub = i32();
			return o;
		}
		const o = { name: i16(), flags: u16(), mesh: i32(), node: i16() };
		i16();
		o.offset = [f32(), f32(), f32()];
		o.nSub = i16();
		o.firstSub = i16();
		return o;
	});
	const details = [...Array(nDetails)].map(() => ({ root: i32(), size: f32() }));
	if (v >= 2) p += nTransitions * (v < 7 ? 64 : v === 7 ? 52 : 40);
	if (v >= 4) p += nTriggers * 8;
	if (v >= 5) i32();
	const alwaysNode = v >= 6 ? i32() : -1;
	const meshes = [...Array(nMeshes)].map(() => {
		const m = block();
		const mv = m.version;
		const numVerts = i32(),
			vertsPerFrame = i32(),
			numTex = i32(),
			numFaces = i32(),
			frames = i32();
		if (mv >= 2) i32();
		let scale = [1, 1, 1],
			origin = [0, 0, 0];
		if (mv < 3) {
			scale = [f32(), f32(), f32()];
			origin = [f32(), f32(), f32()];
		}
		f32();
		const packed = [...Array(numVerts)].map(() => {
			const r = [b[p], b[p + 1], b[p + 2]];
			p += 4;
			return r;
		});
		const tex = [...Array(numTex)].map(() => [f32(), f32()]);
		const faces = [...Array(numFaces)].map(() => ({
			v: [i32(), i32(), i32(), i32(), i32(), i32()],
			mat: i32()
		}));
		const fr = [...Array(frames)].map(() => {
			const first = i32();
			if (mv >= 3) return { first, scale: [f32(), f32(), f32()], origin: [f32(), f32(), f32()] };
			return { first, scale, origin };
		});
		p = m.end;
		const f0 = fr[0] ?? { first: 0, scale, origin };
		const verts = packed
			.slice(f0.first, f0.first + vertsPerFrame)
			.map((q) => q.map((x, k) => x * f0.scale[k] + f0.origin[k]));
		const frameVerts = fr.map((f) =>
			packed
				.slice(f.first, f.first + vertsPerFrame)
				.map((q) => q.map((x, k) => x * f.scale[k] + f.origin[k]))
		);
		return { verts, tex, faces, frameVerts };
	});
	let materials = [];
	if (i32()) {
		block();
		u32();
		const n = u32();
		materials = [...Array(n)].map(() => {
			const flags = b.readUInt32LE(p);
			const rgb = [b[p + 12], b[p + 13], b[p + 14]];
			const raw = b.slice(p + 16, p + 48);
			p += 64;
			return {
				flags,
				rgb,
				file: raw.slice(0, raw.indexOf(0) < 0 ? 32 : raw.indexOf(0)).toString('latin1')
			};
		});
	}

	const qmul = (a, c) => [
		a[3] * c[0] + a[0] * c[3] + a[1] * c[2] - a[2] * c[1],
		a[3] * c[1] - a[0] * c[2] + a[1] * c[3] + a[2] * c[0],
		a[3] * c[2] + a[0] * c[1] - a[1] * c[0] + a[2] * c[3],
		a[3] * c[3] - a[0] * c[0] - a[1] * c[1] - a[2] * c[2]
	];
	const qrot = (q, x) => {
		const [qx, qy, qz, qw] = q;
		const t = [
			2 * (qy * x[2] - qz * x[1]),
			2 * (qz * x[0] - qx * x[2]),
			2 * (qx * x[1] - qy * x[0])
		];
		return [
			x[0] + qw * t[0] + qy * t[2] - qz * t[1],
			x[1] + qw * t[1] + qz * t[0] - qx * t[2],
			x[2] + qw * t[2] + qx * t[1] - qy * t[0]
		];
	};
	const conj = (q) => [-q[0], -q[1], -q[2], q[3]];
	const world = [];
	const solve = (i, invert) => {
		if (world[i]) return world[i];
		const t = transforms[nodes[i].transform] ?? { rot: [0, 0, 0, 1], pos: [0, 0, 0] };
		const rot = invert ? conj(t.rot) : t.rot;
		if (nodes[i].parent < 0) return (world[i] = { rot, pos: t.pos });
		const par = solve(nodes[i].parent, invert);
		const pr = qrot(par.rot, t.pos);
		return (world[i] = {
			rot: qmul(par.rot, rot),
			pos: [par.pos[0] + pr[0], par.pos[1] + pr[1], par.pos[2] + pr[2]]
		});
	};
	const under = (root) => {
		const set = new Set([root]);
		let grew = true;
		while (grew) {
			grew = false;
			nodes.forEach((n, i) => {
				if (!set.has(i) && set.has(n.parent)) {
					set.add(i);
					grew = true;
				}
			});
		}
		return set;
	};
	const triangles = (invert) => {
		world.length = 0;
		const keep = under(details[0].root);
		if (alwaysNode >= 0) for (const k of under(alwaysNode)) keep.add(k);
		const out = [];
		for (const o of objects) {
			if (o.flags & 1 || o.mesh < 0 || !keep.has(o.node)) continue;
			const m = meshes[o.mesh];
			const w = solve(o.node, invert);
			const place = (x) => {
				const r = qrot(w.rot, [x[0] + o.offset[0], x[1] + o.offset[1], x[2] + o.offset[2]]);
				return [r[0] + w.pos[0], r[1] + w.pos[1], r[2] + w.pos[2]];
			};
			for (const f of m.faces)
				out.push({
					mat: f.mat,
					pts: [0, 2, 4].map((k) => ({
						p: place(m.verts[f.v[k]]),
						uv: m.tex[f.v[k + 1]] ?? [0, 0]
					})),
					obj: names[o.name]
				});
		}
		return out;
	};
	return {
		radius,
		center,
		bounds,
		version: v,
		transforms,
		sequences,
		subs,
		keys,
		meshes,
		names,
		nodes,
		objects,
		details,
		alwaysNode,
		materials,
		triangles
	};
}

if (process.argv[1]?.endsWith('dts.mjs') && process.argv[2]) {
	for (const f of process.argv.slice(2)) {
		const s = readDts(f);
		const tris = s.triangles(false);
		const lo = [1e9, 1e9, 1e9],
			hi = [-1e9, -1e9, -1e9];
		for (const t of tris)
			for (const { p } of t.pts)
				p.forEach((x, k) => {
					lo[k] = Math.min(lo[k], x);
					hi[k] = Math.max(hi[k], x);
				});
		console.log(
			f.split('/').pop(),
			'v',
			s.version,
			'details',
			s.details.map((d) => s.names[s.nodes[d.root]?.name] + ':' + d.size).join(','),
			'tris',
			tris.length,
			'bounds',
			lo.map((x) => x.toFixed(2)),
			hi.map((x) => x.toFixed(2))
		);
		console.log('  mats', s.materials.map((m) => m.file || 'rgb' + m.rgb).join(' '));
	}
}
