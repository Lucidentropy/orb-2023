import type { Hardpoint, ModelPart, ShipClassId, ShipShape } from '$lib/types/orbitalVelocity';
import {
	block,
	bothSides,
	drive,
	engineType,
	mast,
	MIRROR,
	pair,
	plate,
	ROUND,
	sideLights,
	type ShipDesign
} from './shipParts';

type Span = [number, number];

const ring = (r: number, sides: number, turn = 0.5): Span[] =>
	Array.from({ length: sides }, (_, i) => {
		const a = ((i + turn) * 2 * Math.PI) / sides;
		return [r * Math.cos(a), r * Math.sin(a)];
	});

/** A sensor eye: a lit lens in a dark socket, looking ahead from `y`. */
const eye = (x: number, y: number, z: number, size: number): ModelPart[] => [
	block('plating', [x, y - size * 0.5, z], [size * 1.5, size, size * 1.5], {
		round: true,
		mirror: x !== 0
	}),
	block('windows', [x, y, z], [size, size * 0.5, size], {
		round: true,
		light: 'steady',
		mirror: x !== 0
	})
];

/** A carrier's drone: nobody aboard, dark paint and one orange eye. */
function drone(
	id: ShipClassId,
	name: string,
	description: string,
	build: (details: Record<string, number>) => ShipShape,
	details: ShipDesign['model']['details'] = {}
): ShipDesign {
	return {
		id,
		name,
		maker: 'corran',
		tier: 1,
		special: true,
		crew: 0,
		escortOf: 'breakwater',
		description,
		model: {
			colors: {
				hull: [0.12, 0.125, 0.135],
				plating: [0.06, 0.062, 0.07],
				trim: [0.2, 0.2, 0.19],
				windows: [1, 0.3, 0.12]
			},
			details,
			build
		}
	};
}

export const DRONE = drone(
	'drone',
	'Lane drone',
	'A gun with an engine and a sensor, built by the hundred in a carrier’s drone works. Carriers put them in the air when they’re attacked, and call them back afterwards.',
	({ engine }) => {
		const main = drive(engine, [[0, -0.84, 0, 0.17]]);
		const gun: Hardpoint['at'] = [0, 0.7, 0.13];
		return {
			parts: [
				plate(
					'hull',
					bothSides([
						[0, 1],
						[0.11, 0.66],
						[0.3, 0.1],
						[0.86, -0.62],
						[0.5, -0.82],
						[0.22, -0.7]
					]),
					[-0.1, 0.06],
					{ top: 0.62 }
				),
				plate(
					'plating',
					bothSides([
						[0, 0.8],
						[0.2, 0.05],
						[0.3, -0.62]
					]),
					[-0.17, -0.1],
					{ top: 1.4 }
				),
				plate(
					'faction',
					[
						[0.62, -0.5],
						[0.84, -0.63],
						[0.52, -0.8],
						[0.4, -0.66]
					],
					[0.02, 0.07],
					MIRROR
				),
				plate(
					'plating',
					[
						[0.3, -0.02],
						[0.58, -0.4],
						[0.38, -0.56],
						[0.26, -0.4]
					],
					[0.03, 0.066],
					MIRROR
				),
				// The spine: sensor head, gun cradle and the fairing back to the drive.
				block('plating', [0, -0.2, 0.1], [0.3, 0.98, 0.15], { bevel: 0.05, front: [0.62, 0.7] }),
				block('trim', [0, 0.4, 0.1], [0.18, 0.34, 0.1], { bevel: 0.04, front: [0.6, 0.8] }),
				block('trim', [0.07, 0.6, 0.13], [0.025, 0.4, 0.03], MIRROR),
				...eye(0, 0.5, 0.2, 0.1),
				block('windows', [0.1, 0.3, 0.16], [0.03, 0.05, 0.03], { ...MIRROR, light: 'blips' }),
				// Intakes at the wing roots, and a fin at each tip.
				block('nozzles', [0.3, -0.2, 0.06], [0.14, 0.34, 0.07], { ...MIRROR, bevel: 0.02 }),
				block('trim', [0.3, -0.04, 0.07], [0.12, 0.03, 0.05], MIRROR),
				block('trim', [0.85, -0.66, 0.04], [0.04, 0.3, 0.22], { ...MIRROR, front: [1, 0.3] }),
				block('plating', [0, -0.74, 0], [0.42, 0.22, 0.3], { bevel: 0.07 }),
				mast([0.16, -0.52, 0.1], 0.22, MIRROR),
				...main.nozzles,
				...sideLights(0.86, -0.56, 0.08)
			],
			engines: main.engines,
			hardpoints: { guns: [gun], turrets: [] }
		};
	},
	{ engine: engineType('Spikes') }
);

export const FENDER_DRONE = drone(
	'fender-drone',
	'Fender drone',
	'A round, armored drone that stays beside its carrier with a point defense turret on its back. It goes for the missiles and leaves the ships to the others, and it’s built to be hit in the carrier’s place.',
	() => {
		const main = drive(0, [[0.3, -0.7, 0, 0.1]]);
		return {
			parts: [
				plate('plating', ring(0.9, 8), [-0.06, 0.01]),
				plate('hull', ring(0.78, 16), [-0.14, 0.09], { top: 0.8 }),
				plate('plating', ring(0.52, 16), [0.09, 0.13], { top: 0.9 }),
				plate('nozzles', ring(0.3, 12), [0.13, 0.16]),
				plate('trim', ring(0.24, 12), [0.16, 0.175]),
				plate('plating', ring(0.5, 8), [-0.2, -0.14], { top: 1.3 }),
				// Bumpers around the rim, the faction's color on the forward pair.
				...ring(0.86, 8).flatMap(([x, y], i): ModelPart[] =>
					x > 0
						? [
								block(i === 1 ? 'faction' : 'trim', [x, y, -0.02], [0.16, 0.26, 0.13], {
									...MIRROR,
									bevel: 0.04
								})
							]
						: []
				),
				...ring(0.63, 4).flatMap(([x, y]): ModelPart[] =>
					x > 0
						? [
								block('nozzles', [x, y, 0.1], [0.11, 0.11, 0.05], { ...MIRROR, ...ROUND }),
								block('windows', [x, y, 0.13], [0.06, 0.06, 0.03], {
									...MIRROR,
									...ROUND,
									light: 'blips'
								})
							]
						: []
				),
				...eye(0, 0.76, 0.03, 0.1),
				block('trim', [0, 0.42, 0.13], [0.05, 0.3, 0.03]),
				block('plating', [0.3, -0.62, 0], [0.26, 0.26, 0.2], { ...MIRROR, bevel: 0.05 }),
				mast([0, -0.5, 0.13], 0.24),
				...main.nozzles,
				...sideLights(0.82, 0, 0.04)
			],
			engines: main.engines,
			hardpoints: { guns: [], turrets: [[0, 0, 0.175]] }
		};
	}
);

export const SPAR_DRONE = drone(
	'spar-drone',
	'Spar drone',
	'One long beam emitter with the capacitors to feed it and just enough engine to point it. Spar drones hang back behind the others and burn through whatever is holding still.',
	() => {
		const main = drive(3, [[0, -0.86, 0, 0.12]]);
		return {
			parts: [
				// The emitter: a long barrel through focusing collars, with a lens at the tip.
				block('trim', [0, 0.28, 0], [0.1, 1.3, 0.1], { ...ROUND, front: [0.7, 0.7] }),
				...[0.72, 0.46, 0.2, -0.06].map((y, i) =>
					block('plating', [0, y, 0], [0.17 + i * 0.012, 0.07, 0.17 + i * 0.012], ROUND)
				),
				block('windows', [0, 0.59, 0], [0.12, 0.05, 0.12], { ...ROUND, light: 'pulse' }),
				block('windows', [0, 0.33, 0], [0.13, 0.05, 0.13], { ...ROUND, light: 'pulse' }),
				block('windows', [0, 0.95, 0], [0.07, 0.04, 0.07], { ...ROUND, light: 'steady' }),
				block('plating', [0, 0.9, 0], [0.13, 0.08, 0.13], { ...ROUND, hollow: 0.6 }),
				// The body, with a capacitor drum and a radiator on each side.
				block('hull', [0, -0.46, 0], [0.34, 0.62, 0.24], { bevel: 0.08, front: [0.6, 0.8] }),
				block('plating', [0, -0.46, 0.13], [0.2, 0.44, 0.05], { bevel: 0.02 }),
				block('plating', [0.24, -0.44, 0], [0.15, 0.5, 0.15], { ...MIRROR, ...ROUND }),
				...[-0.6, -0.44, -0.28].map((y) =>
					block('windows', [0.24, y, 0], [0.16, 0.035, 0.16], {
						...MIRROR,
						...ROUND,
						light: 'pulse'
					})
				),
				plate(
					'plating',
					[
						[0.3, -0.24],
						[0.74, -0.62],
						[0.74, -0.8],
						[0.3, -0.68]
					],
					[-0.012, 0.012],
					{ ...MIRROR, surface: 'radiator' }
				),
				plate(
					'faction',
					[
						[0.7, -0.6],
						[0.78, -0.66],
						[0.78, -0.82],
						[0.7, -0.78]
					],
					[-0.03, 0.03],
					MIRROR
				),
				...eye(0, -0.14, 0.13, 0.09),
				mast([0.12, -0.64, 0.1], 0.2, MIRROR),
				...main.nozzles,
				...sideLights(0.76, -0.7, 0.03)
			],
			engines: main.engines,
			hardpoints: { guns: [[0, 0.82, 0]], turrets: [] }
		};
	}
);

export const MOLE_DRONE = drone(
	'mole-drone',
	'Mole drone',
	'A squat drone that is mostly two missile racks. It’s slower than the rest and worth shooting first, as each one that gets in range empties both racks at the same target.',
	() => {
		const main = drive(4, [[0.2, -0.8, 0, 0.11]]);
		const racks = 0.5;
		return {
			parts: [
				block('hull', [0, -0.08, 0], [0.62, 1.5, 0.3], { bevel: 0.1, front: [0.6, 0.8] }),
				block('plating', [0, -0.2, 0.16], [0.4, 0.9, 0.06], { bevel: 0.03 }),
				...[-0.5, -0.32, -0.14, 0.04].map((y) =>
					block('nozzles', [0, y, 0.195], [0.3, 0.07, 0.02])
				),
				block('faction', [0, 0.26, 0.17], [0.42, 0.07, 0.03]),
				...eye(0, 0.68, 0.06, 0.11),
				block('windows', [0.12, 0.44, 0.15], [0.04, 0.04, 0.03], { ...MIRROR, light: 'blips' }),
				// A rack on each side: four tubes in an armored box, on a stub pylon.
				block('plating', [racks, 0.02, 0], [0.36, 1.1, 0.32], { ...MIRROR, bevel: 0.05 }),
				block('trim', [racks, 0.56, 0], [0.38, 0.05, 0.34], { ...MIRROR, bevel: 0.05 }),
				block('trim', [racks, -0.5, 0], [0.38, 0.05, 0.34], { ...MIRROR, bevel: 0.05 }),
				block('hull', [0.3, 0, 0], [0.12, 0.5, 0.14], MIRROR),
				...[-0.08, 0.08].flatMap((dx) =>
					[-0.07, 0.07].flatMap((dz): ModelPart[] => [
						block('nozzles', [racks + dx, 0.56, dz], [0.12, 0.08, 0.12], {
							...MIRROR,
							...ROUND,
							hollow: 0.7,
							open: 'front'
						}),
						block('trim', [racks + dx, 0.53, dz], [0.06, 0.08, 0.06], {
							...MIRROR,
							...ROUND,
							front: [0.3, 0.3]
						})
					])
				),
				block('plating', [0, -0.74, 0], [0.56, 0.24, 0.26], { bevel: 0.06 }),
				mast([0.1, -0.6, 0.18], 0.2, MIRROR),
				...main.nozzles,
				...sideLights(0.7, -0.4, 0.14)
			],
			engines: main.engines,
			hardpoints: { guns: pair(racks, 0.6, 0), turrets: [] }
		};
	}
);
