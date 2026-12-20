import type {
	LinearColor,
	ModelPart,
	ShipClass,
	ShipClassId,
	ShipColors,
	ShipExhaust,
	ShipLook,
	ShipModel
} from '$lib/types/orbitalVelocity';
import { CLIPPER, CORVETTE, CRUISER, GUNBOAT, HEAVY_FREIGHTER } from './biggerShips';
import shipExhaust from './shipExhaust.json';
import shipFlags from './shipFlags.json';
import shipLooks from './shipLooks.json';
import { fin, FINS, pair, type ShipDesign } from './shipParts';
import shipSpecs from './shipSpecs.json';
import shipStats from './shipStats.json';

/** A ship's entry in `shipLooks.json`, which leaves out whatever is the same as it starts with. */
export type SavedShipLook = Partial<Omit<ShipLook, 'colors' | 'details'>> & {
	colors?: Partial<ShipColors>;
	details?: Record<string, number>;
};

const COLORS: ShipColors = {
	hull: [0.3, 0.295, 0.275],
	plating: [0.12, 0.125, 0.14],
	nozzles: [0.07, 0.075, 0.085],
	glass: [0.015, 0.04, 0.075],
	crates: [0.24, 0.075, 0.04],
	otherCrates: [0.07, 0.13, 0.09],
	leftLight: [1, 0.06, 0.04],
	rightLight: [0.05, 1, 0.15]
};

/** Accent colors that tell your own ship from other players' and from those nobody is playing. */
export const SHIP_ACCENTS: Record<'own' | 'other' | 'trader', LinearColor> = {
	own: [0.025, 0.14, 0.45],
	other: [0.5, 0.14, 0.02],
	trader: [0.09, 0.2, 0.1]
};

/** Models run from about -1 at the engines to 1 at the nose. */
const SHUTTLE: ShipDesign = {
	id: 'shuttle',
	name: 'Shuttle',
	tier: 1,
	description: 'A boxy little short-hop craft. Everyone starts in one.',
	model: {
		details: {
			fins: FINS,
			pods: { label: 'Side engine size', min: 0.7, max: 1.4, step: 0.05, start: 1 }
		},
		build: ({ fins, pods }) => ({
			parts: [
				{ at: [0, -0.08, 0], size: [0.84, 1.3, 0.5], color: 'hull' },
				{
					at: [0, 0.76, -0.03],
					size: [0.84, 0.38, 0.44],
					color: 'hull',
					front: [0.66, 0.5],
					drop: 0.08
				},
				{
					at: [0, 0.6, 0.25],
					size: [0.58, 0.46, 0.16],
					color: 'glass',
					front: [0.84, 0.15],
					drop: 0.1,
					gloss: 1
				},
				{
					at: [0, -0.28, 0.29],
					size: [0.4, 0.8, 0.12],
					color: 'plating',
					front: [0.8, 0.5],
					drop: 0.03
				},
				{ at: [0, 0.24, 0], size: [0.87, 0.16, 0.53], color: 'accent' },
				{
					at: [0.41 + 0.16 * pods, -0.42, -0.06],
					size: [0.32 * pods, 1, 0.34 * pods],
					color: 'plating',
					front: [0.7, 0.6],
					mirror: true
				},
				{
					at: [0.41 + 0.16 * pods, -0.3, -0.06 + 0.18 * pods],
					size: [0.2 * pods, 0.5, 0.05],
					color: 'accent',
					mirror: true
				},
				...fin(
					{
						at: [0.34, -0.6, 0.38],
						size: [0.06, 0.34, 0.32],
						color: 'hull',
						front: [1, 0.2],
						drop: 0.13,
						mirror: true
					},
					fins
				),
				{
					at: [0.41 + 0.16 * pods, -0.98, -0.06],
					size: [0.3 * pods, 0.16, 0.3 * pods],
					color: 'nozzles',
					round: true,
					mirror: true
				},
				{ at: [0, -0.77, 0], size: [0.46, 0.1, 0.3], color: 'nozzles' },
				{
					at: [-0.42 - 0.32 * pods, -0.1, -0.02],
					size: [0.05, 0.09, 0.06],
					color: 'leftLight',
					light: 'steady'
				},
				{
					at: [0.42 + 0.32 * pods, -0.1, -0.02],
					size: [0.05, 0.09, 0.06],
					color: 'rightLight',
					light: 'steady'
				}
			],
			engines: [
				{ at: [-0.41 - 0.16 * pods, -1.07, -0.06], radius: 0.13 * pods },
				{ at: [0.41 + 0.16 * pods, -1.07, -0.06], radius: 0.13 * pods }
			],
			hardpoints: { guns: [[0, 0.9, -0.2], ...pair(0.5, 0.1, -0.06)], turrets: [[0, -0.2, 0.36]] }
		})
	}
};

const SCOUT: ShipDesign = {
	id: 'scout',
	name: 'Scout',
	tier: 2,
	description: 'A light, narrow ship that is quicker in every direction.',
	model: {
		details: {
			wings: { label: 'Wingspan', min: 0.65, max: 1.5, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ wings, fins }) => ({
			parts: [
				{ at: [0, -0.3, 0], size: [0.36, 1.1, 0.34], color: 'hull' },
				{
					at: [0, 0.6, -0.02],
					size: [0.36, 0.72, 0.3],
					color: 'hull',
					front: [0.2, 0.25],
					drop: 0.06
				},
				{
					at: [0, 0.34, 0.17],
					size: [0.24, 0.56, 0.16],
					color: 'glass',
					front: [0.45, 0.2],
					drop: 0.08,
					gloss: 1
				},
				{ at: [0, -0.28, 0.2], size: [0.2, 0.7, 0.1], color: 'plating', front: [0.9, 0.8] },
				{
					at: [0, -0.36, -0.05],
					size: [1.5 * wings, 0.96, 0.09],
					color: 'hull',
					front: [0.26 / wings, 1]
				},
				{ at: [0, -0.79, -0.05], size: [1.5 * wings + 0.04, 0.12, 0.11], color: 'accent' },
				{ at: [0, 0.2, 0], size: [0.38, 0.09, 0.36], color: 'accent' },
				{
					at: [0.75 * wings + 0.01, -0.66, -0.04],
					size: [0.08, 0.62, 0.14],
					color: 'plating',
					front: [0.5, 0.5],
					mirror: true
				},
				...fin(
					{
						at: [0.3, -0.72, 0.16],
						size: [0.05, 0.4, 0.36],
						color: 'hull',
						front: [1, 0.15],
						drop: 0.15,
						mirror: true
					},
					fins
				),
				{
					at: [0.3, -0.66, 0],
					size: [0.24, 0.6, 0.24],
					color: 'plating',
					front: [0.7, 0.7],
					mirror: true
				},
				{
					at: [0.3, -0.98, 0],
					size: [0.22, 0.12, 0.22],
					color: 'nozzles',
					round: true,
					mirror: true
				},
				{ at: [0, -0.9, 0], size: [0.32, 0.16, 0.32], color: 'nozzles', round: true },
				{
					at: [-0.75 * wings - 0.05, -0.5, -0.02],
					size: [0.05, 0.09, 0.06],
					color: 'leftLight',
					light: 'steady'
				},
				{
					at: [0.75 * wings + 0.05, -0.5, -0.02],
					size: [0.05, 0.09, 0.06],
					color: 'rightLight',
					light: 'steady'
				}
			],
			engines: [
				{ at: [0, -0.99, 0], radius: 0.13 },
				{ at: [-0.3, -1.05, 0], radius: 0.09 },
				{ at: [0.3, -1.05, 0], radius: 0.09 }
			],
			hardpoints: {
				guns: [...pair(0.26, 0, -0.07), ...pair(0.6 * wings, -0.4, -0.07)],
				turrets: [[0, -0.3, 0.27]]
			}
		})
	}
};

const COURIER: ShipDesign = {
	id: 'courier',
	name: 'Courier',
	tier: 2,
	description: 'A long-bodied runner with a cargo pod on each side.',
	model: {
		details: {
			pods: { label: 'Cargo pod length', min: 0.5, max: 1.3, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ pods, fins }) => ({
			parts: [
				{ at: [0, -0.1, 0], size: [0.44, 1.3, 0.36], color: 'hull' },
				{
					at: [0, 0.72, -0.02],
					size: [0.44, 0.34, 0.32],
					color: 'hull',
					front: [0.5, 0.45],
					drop: 0.07
				},
				{
					at: [0, 0.58, 0.17],
					size: [0.32, 0.4, 0.14],
					color: 'glass',
					front: [0.7, 0.15],
					drop: 0.09,
					gloss: 1
				},
				{ at: [0, 0.32, 0], size: [0.47, 0.1, 0.39], color: 'accent' },
				{ at: [0, -0.3, 0.21], size: [0.2, 0.8, 0.1], color: 'plating', front: [0.7, 0.6] },
				{ at: [0.27, -0.15, -0.03], size: [0.24, 0.4, 0.08], color: 'plating', mirror: true },
				{
					at: [0.46, -0.15, -0.04],
					size: [0.32, 0.86 * pods, 0.3],
					color: 'hull',
					round: true,
					mirror: true
				},
				{
					at: [0.46, 0.43 * pods - 0.06, -0.04],
					size: [0.32, 0.18, 0.3],
					color: 'plating',
					round: true,
					front: [0.45, 0.45],
					mirror: true
				},
				{
					at: [0.46, -0.15, -0.04],
					size: [0.34, 0.1, 0.32],
					color: 'accent',
					round: true,
					mirror: true
				},
				{
					at: [0.46, -0.43 * pods - 0.21, -0.04],
					size: [0.22, 0.14, 0.22],
					color: 'nozzles',
					round: true,
					mirror: true
				},
				{
					at: [0.12, -0.82, 0],
					size: [0.22, 0.16, 0.26],
					color: 'nozzles',
					round: true,
					mirror: true
				},
				...fin(
					{
						at: [0, -0.6, 0.36],
						size: [0.05, 0.36, 0.34],
						color: 'hull',
						front: [1, 0.2],
						drop: 0.14
					},
					fins
				),
				{
					at: [-0.63, -0.1, -0.04],
					size: [0.05, 0.09, 0.06],
					color: 'leftLight',
					light: 'steady'
				},
				{ at: [0.63, -0.1, -0.04], size: [0.05, 0.09, 0.06], color: 'rightLight', light: 'steady' }
			],
			engines: [
				{ at: [-0.12, -0.91, 0], radius: 0.1 },
				{ at: [0.12, -0.91, 0], radius: 0.1 },
				{ at: [-0.46, -0.43 * pods - 0.29, -0.04], radius: 0.08 },
				{ at: [0.46, -0.43 * pods - 0.29, -0.04], radius: 0.08 }
			],
			hardpoints: {
				guns: [...pair(0.18, 0.7, -0.12), ...pair(0.27, 0.1, -0.06)],
				turrets: [
					[0, 0.1, 0.21],
					[0, -0.3, 0.28]
				]
			}
		})
	}
};

const FIGHTER: ShipDesign = {
	id: 'fighter',
	name: 'Fighter',
	tier: 3,
	description: 'Two big engines, forward-swept wings and one seat.',
	model: {
		details: {
			wings: { label: 'Wingspan', min: 0.8, max: 1.4, step: 0.05, start: 1 },
			guns: { label: 'Guns on each wing', min: 0, max: 3, step: 1, start: 1 },
			fins: FINS
		},
		build: ({ wings, guns, fins }) => ({
			parts: [
				{ at: [0, -0.1, 0], size: [0.3, 1.2, 0.28], color: 'hull' },
				{
					at: [0, 0.68, -0.01],
					size: [0.3, 0.44, 0.26],
					color: 'hull',
					front: [0.3, 0.35],
					drop: 0.05
				},
				{
					at: [0, 0.26, 0.18],
					size: [0.2, 0.46, 0.18],
					color: 'glass',
					front: [0.6, 0.2],
					drop: 0.08,
					gloss: 1
				},
				{ at: [0, -0.06, 0], size: [0.32, 0.1, 0.3], color: 'accent' },
				{ at: [0, -0.34, -0.03], size: [0.5, 0.56, 0.08], color: 'hull', front: [2.8 * wings, 1] },
				{
					at: [0.7 * wings, -0.08, -0.03],
					size: [0.12, 0.42, 0.15],
					color: 'accent',
					front: [0.7, 0.7],
					mirror: true
				},
				...Array.from(
					{ length: guns },
					(_, i): ModelPart => ({
						at: [0.7 * wings - i * 0.16, i ? 0.1 : 0.26, -0.03],
						size: [0.06, 0.5, 0.06],
						color: 'nozzles',
						round: true,
						mirror: true
					})
				),
				{
					at: [0.22, -0.6, 0],
					size: [0.3, 0.7, 0.3],
					color: 'plating',
					front: [0.7, 0.8],
					mirror: true
				},
				{
					at: [0.22, -0.98, 0],
					size: [0.28, 0.12, 0.28],
					color: 'nozzles',
					round: true,
					mirror: true
				},
				...fin(
					{
						at: [0.34, -0.72, 0.22],
						size: [0.05, 0.38, 0.38],
						color: 'hull',
						front: [1, 0.2],
						drop: 0.15,
						mirror: true
					},
					fins
				),
				{
					at: [-0.7 * wings - 0.08, -0.12, -0.03],
					size: [0.05, 0.09, 0.06],
					color: 'leftLight',
					light: 'steady'
				},
				{
					at: [0.7 * wings + 0.08, -0.12, -0.03],
					size: [0.05, 0.09, 0.06],
					color: 'rightLight',
					light: 'steady'
				}
			],
			engines: [
				{ at: [-0.22, -1.05, 0], radius: 0.13 },
				{ at: [0.22, -1.05, 0], radius: 0.13 }
			],
			hardpoints: {
				guns: [...pair(0.7 * wings, 0.4, -0.03), ...pair(0.2, 0.5, -0.08)],
				turrets: [[0, -0.2, 0.17]]
			}
		})
	}
};

/** Rows of containers that fill the space between the cab and the engines, getting shorter past three. */
function containers(rows: number, layers: number): ModelPart[] {
	const pitch = Math.min(0.4, 1.2 / rows);
	return Array.from({ length: rows * layers }, (_, i): ModelPart => {
		const row = i % rows;
		const layer = Math.floor(i / rows);
		return {
			at: [0.28, 0.58 - pitch * (row + 0.5), layer * 0.36],
			size: [0.3, pitch - 0.04, 0.34],
			color: (row + layer) % 2 ? 'otherCrates' : 'crates',
			mirror: true
		};
	});
}

const LIGHT_FREIGHTER: ShipDesign = {
	id: 'light-freighter',
	name: 'Light freighter',
	tier: 3,
	description: 'A cab and an engine block with containers strapped in between.',
	model: {
		details: {
			rows: { label: 'Rows of containers', min: 0, max: 5, step: 1, start: 3 },
			layers: { label: 'Container layers', min: 1, max: 2, step: 1, start: 1 }
		},
		build: ({ rows, layers }) => ({
			parts: [
				{ at: [0, -0.05, 0], size: [0.24, 1.5, 0.22], color: 'plating' },
				{ at: [0, -0.05, 0.15], size: [0.1, 1.2, 0.08], color: 'hull' },
				{
					at: [0, 0.76, 0.02],
					size: [0.5, 0.36, 0.36],
					color: 'hull',
					front: [0.75, 0.6],
					drop: 0.05
				},
				{
					at: [0, 0.84, 0.17],
					size: [0.36, 0.2, 0.14],
					color: 'glass',
					front: [0.85, 0.3],
					drop: 0.06,
					gloss: 1
				},
				{ at: [0, 0.62, 0.02], size: [0.53, 0.07, 0.39], color: 'accent' },
				...containers(rows, layers),
				{ at: [0, -0.8, 0], size: [0.86, 0.32, 0.42], color: 'hull', front: [0.8, 0.9] },
				{ at: [0, -0.84, 0], size: [0.89, 0.08, 0.45], color: 'accent' },
				{ at: [0.11, -1, 0], size: [0.19, 0.1, 0.22], color: 'nozzles', round: true, mirror: true },
				{ at: [0.32, -1, 0], size: [0.19, 0.1, 0.22], color: 'nozzles', round: true, mirror: true },
				{ at: [-0.45, -0.72, 0], size: [0.05, 0.09, 0.06], color: 'leftLight', light: 'steady' },
				{ at: [0.45, -0.72, 0], size: [0.05, 0.09, 0.06], color: 'rightLight', light: 'steady' }
			],
			engines: [
				{ at: [-0.32, -1.06, 0], radius: 0.08 },
				{ at: [-0.11, -1.06, 0], radius: 0.08 },
				{ at: [0.11, -1.06, 0], radius: 0.08 },
				{ at: [0.32, -1.06, 0], radius: 0.08 }
			],
			hardpoints: {
				guns: [[0, 0.94, -0.06], ...pair(0.26, 0.76, -0.04)],
				turrets: [
					[0, 0.66, 0.24],
					[0, -0.76, 0.24]
				]
			}
		})
	}
};

/** The look a model has before anything is changed. */
export function startingShipLook({ details }: ShipModel): ShipLook {
	return {
		powered: true,
		shine: 1,
		panelLines: 0,
		wear: 0,
		damage: 0,
		seed: 1,
		colors: structuredClone(COLORS),
		details: Object.fromEntries(Object.entries(details).map(([key, { start }]) => [key, start]))
	};
}

function shipClass(design: ShipDesign): ShipClass {
	const { id, model } = design;
	const start = startingShipLook(model);
	const saved = (shipLooks as unknown as Record<ShipClassId, SavedShipLook>)[id];
	return {
		...design,
		stats: shipStats[id],
		exhaust: shipExhaust[id] as ShipExhaust,
		look: {
			...start,
			...saved,
			colors: { ...start.colors, ...saved.colors },
			details: { ...start.details, ...saved.details }
		},
		specs: shipSpecs[id],
		flags: shipFlags[id]
	};
}

/** In tier order, as the shipyard lists them. */
export const SHIPS: Record<ShipClassId, ShipClass> = {
	shuttle: shipClass(SHUTTLE),
	scout: shipClass(SCOUT),
	courier: shipClass(COURIER),
	fighter: shipClass(FIGHTER),
	gunboat: shipClass(GUNBOAT),
	'light-freighter': shipClass(LIGHT_FREIGHTER),
	clipper: shipClass(CLIPPER),
	corvette: shipClass(CORVETTE),
	'heavy-freighter': shipClass(HEAVY_FREIGHTER),
	cruiser: shipClass(CRUISER)
};

export const STARTING_SHIP: ShipClassId = 'shuttle';

export function isShipClass(id: unknown): id is ShipClassId {
	return typeof id === 'string' && Object.hasOwn(SHIPS, id);
}
