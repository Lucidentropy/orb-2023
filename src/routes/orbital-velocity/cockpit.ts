import type {
	Hardpoint,
	ModelPart,
	ShipClass,
	ShipClassId,
	ShipColors,
	ShipShape
} from '$lib/types/orbitalVelocity';
import { buildShipMesh, SHIP_FLOATS } from './modelMesh';

/** Ships at least this long, in pixels, are flown from a bridge. */
const BRIDGE_LENGTH = 200;
/** Cockpits on ships that have larger glass somewhere else. */
const PLACED: Partial<Record<ShipClassId, Hardpoint['at']>> = {
	pigeon: [0.655, 0.43, 0.12],
	'light-freighter': [0, 0.94, 0.15]
};

/** Where a part's top is, and how much of it can be seen from above. */
function topOf(part: ModelPart, shape: ShipShape, colors: ShipColors) {
	const mesh = buildShipMesh(
		{ ...shape, parts: [{ ...part, mirror: false }], engines: [], retros: [] },
		colors
	);
	const low = [Infinity, Infinity];
	const high = [-Infinity, -Infinity, -Infinity];
	let seen = 0;
	for (let i = 0; i < mesh.length; i += SHIP_FLOATS) {
		for (const axis of [0, 1]) low[axis] = Math.min(low[axis], mesh[i + axis]);
		for (const axis of [0, 1, 2]) high[axis] = Math.max(high[axis], mesh[i + axis]);
	}
	for (let i = 0; i < mesh.length; i += SHIP_FLOATS * 3) {
		if (mesh[i + 5] <= 0) continue;
		const [b, c] = [i + SHIP_FLOATS, i + SHIP_FLOATS * 2];
		const across = (mesh[b] - mesh[i]) * (mesh[c + 1] - mesh[i + 1]);
		seen += Math.abs(across - (mesh[c] - mesh[i]) * (mesh[b + 1] - mesh[i + 1])) / 2;
	}
	const x = part.mirror ? 0 : (low[0] + high[0]) / 2;
	return { at: [x, (low[1] + high[1]) / 2, high[2]] as Hardpoint['at'], seen };
}

/**
 * The top of a ship's cockpit: its largest piece of glass seen from above, or its highest window on a
 * large ship, where that's the bridge.
 */
export function cockpitOf(
	{ id, stats }: Pick<ShipClass, 'id' | 'stats'>,
	shape: ShipShape,
	colors: ShipColors
): Hardpoint['at'] {
	const placed = PLACED[id];
	if (placed) return placed;
	const glass = shape.parts.filter(({ color, clear }) => color === 'glass' || clear);
	const windows = shape.parts.filter(({ color }) => color === 'windows');
	const bridge = stats.length >= BRIDGE_LENGTH || !glass.length;
	const tops = (bridge ? [...glass, ...windows] : glass)
		.map((part) => topOf(part, shape, colors))
		.filter(({ seen }) => seen > 0);
	if (!tops.length) return [0, 0.5, 0.1];
	const worth = ({ at, seen }: (typeof tops)[number]) => (bridge ? at[2] : seen);
	return tops.reduce((most, top) => (worth(top) > worth(most) ? top : most)).at;
}
