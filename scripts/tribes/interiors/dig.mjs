import { readFileSync } from 'node:fs';

/** Reads an ITRGeometry (.dig): surfaces with their polygon positions and raw texture points. */
export function readDig(file) {
	const b = readFileSync(file);
	const nameLen = b.readUInt16LE(8);
	let p = 10 + nameLen + (nameLen & 1);
	const version = b.readInt32LE(p);
	p += 4;
	p += 4; // build id
	const textureScale = b.readFloatLE(p);
	p += 4;
	p += 24; // bounds
	const [nSurf, nNodes, nSolid, nEmpty, nPvs, nVerts, nP3, nP2, nPlanes] = [...Array(9)].map(
		(_, i) => b.readInt32LE(p + i * 4)
	);
	p += 36;
	const surfaces = [];
	for (let i = 0; i < nSurf; i++, p += 20)
		surfaces.push({
			flags: b[p],
			material: b[p + 1],
			tsX: b[p + 2],
			tsY: b[p + 3],
			toX: b[p + 4],
			toY: b[p + 5],
			plane: b.readUInt16LE(p + 6),
			vertIdx: b.readUInt32LE(p + 8),
			pointIdx: b.readUInt32LE(p + 12),
			numVerts: b[p + 16],
			numPoints: b[p + 17]
		});
	const end = b.length - 8;
	const planeAt = end - nPlanes * 16;
	const p2At = planeAt - nP2 * 8;
	const p3At = p2At - nP3 * 12;
	const vAt = p3At - nVerts * 4;
	const verts = [...Array(nVerts)].map((_, i) => [
		b.readUInt16LE(vAt + i * 4),
		b.readUInt16LE(vAt + i * 4 + 2)
	]);
	const p3 = [...Array(nP3)].map((_, i) => [0, 4, 8].map((k) => b.readFloatLE(p3At + i * 12 + k)));
	const p2 = [...Array(nP2)].map((_, i) => [0, 4].map((k) => b.readFloatLE(p2At + i * 8 + k)));
	const planes = [...Array(nPlanes)].map((_, i) =>
		[0, 4, 8, 12].map((k) => b.readFloatLE(planeAt + i * 16 + k))
	);
	return {
		version,
		textureScale,
		surfaces,
		verts,
		p3,
		p2,
		planes,
		surfacesEnd: p,
		vAt,
		counts: { nSurf, nNodes, nSolid, nEmpty, nPvs, nVerts, nP3, nP2, nPlanes }
	};
}

if (process.argv[1]?.endsWith('dig.mjs') && process.argv[2]) {
	const d = readDig(process.argv[2]);
	console.log(d.version, d.textureScale, d.counts, 'surfacesEnd', d.surfacesEnd, 'vertsAt', d.vAt);
	const bad = d.verts.filter(([pi, ti]) => pi >= d.p3.length || ti >= d.p2.length).length;
	console.log('bad vert refs', bad, 'sample surf', d.surfaces.slice(1, 4));
	const s = d.surfaces[5];
	console.log(
		'surf5 pts',
		d.verts.slice(s.vertIdx, s.vertIdx + s.numVerts).map(([pi, ti]) => [d.p3[pi], d.p2[ti]])
	);
	const mats = {};
	d.surfaces.forEach((x) => (mats[x.material] = (mats[x.material] || 0) + 1));
	console.log('materials', mats);
}
