import type { LinearColor, ShipLook, ShipModel, ShipShape } from '$lib/types/orbitalVelocity';
import { between } from '$lib/orbitalVelocity/random';
import { startingShipLook } from '../ships';
import { bodyParts, hullFor, type Hull } from './hull';
import { assemble, turretMounts } from './assemble';
import { planShip, shipRandom, type ShipPlan, type ShipSettings } from './settings';
import { equipment, propulsion } from './systems';
import { hullHardware } from './details';

interface Paint {
	hull: LinearColor;
	armor: LinearColor;
	markings: LinearColor;
}

const PAINT: Record<ShipPlan['livery'], Paint> = {
	survey: { hull: [0.52, 0.57, 0.6], armor: [0.11, 0.15, 0.21], markings: [0.036, 0.25, 0.58] },
	rescue: { hull: [0.58, 0.54, 0.46], armor: [0.17, 0.14, 0.14], markings: [0.7, 0.053, 0.036] },
	industrial: { hull: [0.46, 0.4, 0.3], armor: [0.15, 0.14, 0.11], markings: [0.68, 0.28, 0.036] },
	naval: { hull: [0.32, 0.39, 0.45], armor: [0.095, 0.13, 0.18], markings: [0.08, 0.24, 0.49] },
	ivory: { hull: [0.65, 0.64, 0.54], armor: [0.12, 0.17, 0.17], markings: [0.04, 0.39, 0.32] },
	carbon: { hull: [0.29, 0.3, 0.31], armor: [0.09, 0.11, 0.14], markings: [0.62, 0.19, 0.087] },
	blueSteel: { hull: [0.26, 0.37, 0.46], armor: [0.085, 0.15, 0.22], markings: [0.72, 0.48, 0.18] },
	moss: { hull: [0.32, 0.39, 0.28], armor: [0.105, 0.13, 0.115], markings: [0.72, 0.61, 0.38] },
	clay: { hull: [0.41, 0.23, 0.175], armor: [0.079, 0.08, 0.09], markings: [0.53, 0.59, 0.56] }
};

// These shader finishes are reserved for generated ships and sit after OV's eight tuned finishes.
const FINISH: Record<ShipPlan['finish'], number> = {
	lacquer: 8,
	satin: 9,
	ceramic: 10,
	forged: 11,
	blankets: 12,
	legacy: 0
};

export interface GeneratedShip {
	plan: ShipPlan;
	model: ShipModel;
	shape: ShipShape;
	look: ShipLook;
	markings: LinearColor;
}

const fitted = (plan: ShipPlan, hull: Hull) => {
	const { parts, turrets, size } = turretMounts(plan, hull);
	return { parts, hardpoints: { guns: [], turrets, size } };
};

/** Builds an ordinary OV model and look, without registering a class or assigning flight stats. */
export function generateShip(settings: ShipSettings): GeneratedShip {
	const plan = planShip(settings);
	const hull = hullFor(plan);
	const drive = propulsion(plan, hull);
	const built = Number(plan.version) >= 6;
	const gear = built ? fitted(plan, hull) : equipment(plan, hull);
	const paint = PAINT[plan.livery];
	const wear = shipRandom(plan.seeds.color, 'paint');
	const tint = between(wear, [0.86, 1.13]);
	const detailed = Number(plan.version) >= 3;
	const formed = Number(plan.version) >= 5;
	const shape: ShipShape = {
		parts: [
			...(built ? assemble(plan, hull) : bodyParts(plan, hull)),
			...drive.parts,
			...gear.parts,
			...(detailed && !built ? hullHardware(plan, hull) : [])
		],
		engines: drive.engines,
		retros: drive.retros,
		hardpoints: gear.hardpoints,
		bellyShade: plan.meters >= 70,
		panels: (plan.meters < 30 ? 0.48 : plan.meters < 250 ? 0.72 : 1.05) * (formed ? 0.67 : 1)
	};
	const modulate = (color: LinearColor, scale: number): LinearColor => [
		color[0] * scale,
		color[1] * scale,
		color[2] * scale
	];
	const model: ShipModel = {
		details: {},
		finish: formed ? FINISH[plan.finish] : plan.role === 'combat' ? 1 : plan.meters < 70 ? 2 : 0,
		colors: {
			hull: modulate(paint.hull, tint),
			trim: modulate(paint.hull, tint * 1.27),
			plating: modulate(paint.armor, tint),
			nozzles: [0.04, 0.046, 0.055],
			glass: [0.02, 0.066, 0.108],
			windows: plan.livery === 'survey' ? [0.56, 0.86, 1] : [1, 0.77, 0.47],
			...(built
				? {
						crates: modulate(paint.markings, 0.72),
						otherCrates: modulate(paint.armor, 2.1)
					}
				: {})
		},
		build: () => shape
	};
	const look = {
		...startingShipLook(model),
		seed: Math.floor(wear() * 0xffffffff),
		texture: formed ? plan.grain / 100 : between(wear, [0.52, 0.72]),
		panelLines: formed ? plan.seams / 100 : between(wear, [0.29, 0.44]),
		...(formed ? { shine: 0.2 + (plan.sheen / 100) * 1.6 } : {}),
		wear:
			detailed || settings.overrides.wear !== undefined
				? plan.wear / 100
				: between(wear, [0.05, plan.role === 'freight' ? 0.31 : 0.18])
	};
	return { plan, model, shape, look, markings: paint.markings };
}
