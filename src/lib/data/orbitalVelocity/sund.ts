import type { ModelPart, ShipClassId, ShipShape } from '$lib/types/orbitalVelocity';
import {
	block,
	plate,
	slab,
	mast,
	engineType,
	retroDrive,
	MIRROR,
	pair,
	type ShipDesign
} from './shipParts';
import {
	form,
	cab,
	dice,
	lamps,
	LIT,
	near,
	nearBoth,
	steps,
	tailFin,
	dressed,
	type Form
} from './hullForms';
import { tower } from './escorts';
import { capitalDrive } from './capitalParts';
import { beam, solid, type Point, type Paint } from './solidParts';

type Span = [number, number];
type Drives = Parameters<typeof capitalDrive>[1];
type Jets = Parameters<typeof retroDrive>[0];

// All measurements in half lengths. A zero offset denotes a single centerline fitting.
export function yard() {
	const parts: ModelPart[] = [],
		guns: Point[] = [],
		turrets: Point[] = [];
	function box(
		color: Paint,
		x: number,
		y: number,
		z: number,
		w: number,
		l: number,
		h: number,
		bevel = 0,
		closeUp = false
	) {
		parts.push(block(color, [x, y, z], [w, l, h], { mirror: !!x, bevel, closeUp }));
	}
	function panel(color: Paint, plan: Span[], bottom: number, top: number, taper = 1) {
		parts.push(plate(color, plan, [bottom, top], { ...MIRROR, top: taper }));
	}
	function link(a: Point, b: Point, r = 0.012, color: Paint = 'plating') {
		parts.push(beam(color, a, b, r, r, MIRROR));
	}
	// Stations give distance forward, half beam, height above and below the center.
	function shell(rows: number[][], x = 0, z = 0, round = 0.66, color: Paint = 'hull', mouth = 0) {
		const f = form(
			rows.map(([y, w, t, b = t]) => [y, w, z + t, z, z - b, round]),
			x
		);
		const a = rows.at(-1)![0],
			b = rows[0][0],
			y = (t: number) => a + (b - a) * t;
		parts.push(
			...f.body(color, { front: mouth }),
			...f.plates(321, [y(0.09), y(0.86)], [21, 70], [5, 2], MIRROR),
			f.hoop('plating', [y(0.113), y(0.14)], 0.011),
			f.hoop('accent', [y(0.15), y(0.168)], 0.012),
			f.patch('plating', [y(0.24), y(0.74)], [-12, 6], 0.006, MIRROR),
			...f.louvre(6, [y(0.19), y(0.32)], [76, 104]),
			...f.works(71, 12, [y(0.35), y(0.7)], [1, 17], 0.015, MIRROR)
		);
		return f;
	}
	function station(x: number, y: number, z: number, r = 0.033) {
		turrets.push(...(x ? pair(x, y, z) : [[0, y, z] as Point]));
		for (const [k, c] of (['nozzles', 'trim', 'plating'] as const).entries()) {
			const d = r * (1 - k * 0.16);
			parts.push(
				plate(
					c,
					Array.from(
						{ length: 12 },
						(_, i): Span => [
							x + d * Math.cos((i * Math.PI) / 6),
							y + d * Math.sin((i * Math.PI) / 6)
						]
					),
					[z - 0.027 + k * 0.009, z - 0.018 + k * 0.009],
					{ mirror: !!x, closeUp: r <= 0.022 && k > 0 }
				)
			);
		}
	}
	function battery(x: number, y: number, z: number, r = 0.017) {
		guns.push(...(x ? pair(x, y, z) : [[0, y, z] as Point]));
		parts.push(
			block('nozzles', [x, y - 0.046, z], [2 * r, 0.092, 2 * r], {
				round: true,
				mirror: !!x,
				hollow: 0.62
			}),
			block('trim', [x, y - 0.023, z], [2.2 * r, 0.009, 2.2 * r], { round: true, mirror: !!x })
		);
	}
	function grille(x: number, y: number, z: number, w: number, l: number) {
		box('nozzles', x, y, z, w, l, 0.012);
		for (let i = -3; i <= 3; i++)
			box('plating', x, y + (i * l) / 8, z + 0.009, w * 0.92, l / 19, 0.009, 0, true);
	}
	function finish(engine: number, spots: Drives, jets: Jets, light: Point) {
		const main = capitalDrive(engine, spots),
			retro = retroDrive(jets);
		return {
			parts: [...parts, ...main.nozzles, ...retro.nozzles, ...lamps(...light, 0.55)],
			engines: main.engines,
			retros: retro.retros,
			hardpoints: { guns, turrets }
		};
	}
	return { parts, box, panel, link, shell, station, battery, grille, finish };
}

/** A command tower with lit windows across its front. */
export const island = (y: number, z: number, [wide, long, high]: [number, number, number]) => [
	...tower(y, z, [wide, long, high]),
	...Array.from({ length: 9 }, (_, i) =>
		block(
			'windows',
			[((i - 4) / 4) * wide * 0.19, y + long * 0.36, z + high * 0.6],
			[wide * 0.034, 0.004, high * 0.1],
			{ light: 'steady' }
		)
	)
];

/**
 * A flight deck for a crew of two, five units long on a ship of any size. `y` is the foot of its
 * windscreen, and `length` the ship's.
 */
export function flightDeck(hull: Form, y: number, length: number): ModelPart[] {
	const size = 10 / length;
	const stations = [
		[0, 0.26, 0.15, 0.05],
		[0.24, 0.36, 0.22, 0.3],
		[0.6, 0.38, 0.25, 0.38],
		[1, 0.38, 0.25, 0.37],
		[2, 0.24, 0.1, 0.06]
	].map(([back, sill, roof, rise]) => {
		const at = y - back * size;
		let angle = 88;
		while (angle > 20 && hull.on(at, angle)[0] < sill * size) angle--;
		return [at, angle, roof * size, hull.on(at, 90)[2] + rise * size];
	});
	return cab(hull, stations, { edge: size * 0.045, frame: 'plating' });
}

/** A Sund ship, in the yard's light paint or its dark one. */
export function design(
	id: ShipClassId,
	name: string,
	tier: number,
	description: string,
	style: Parameters<typeof engineType>[0],
	build: (kit: ReturnType<typeof yard>, engine: number) => ShipShape,
	dark = false,
	finish = 0
): ShipDesign {
	return {
		id,
		name,
		maker: 'sund',
		tier,
		description,
		model: {
			colors: {
				hull: dark ? [0.22, 0.27, 0.33] : [0.67, 0.68, 0.65],
				trim: dark ? [0.42, 0.49, 0.54] : [0.85, 0.84, 0.77],
				plating: [0.104, 0.127, 0.155],
				nozzles: [0.029, 0.041, 0.054],
				windows: [0.41, 0.86, 1],
				glass: [0.012, 0.052, 0.073],
				crates: [0.52, 0.125, 0.042],
				otherCrates: [0.11, 0.26, 0.24]
			},
			finish,
			details: { engine: engineType(style) },
			build: ({ engine }) => build(yard(), engine)
		}
	};
}

export const tender = design(
	'lighter',
	'Lighter',
	3,
	'A pressure cabin and two high drives straddle a detachable freight cradle. Dock crews can swap a load without opening the cabin.',
	'Slots',
	({ parts, shell, box, link, station, finish }, e) => {
		// The cabin, a short round-nosed pressure hull up front.
		const h = shell(
			[
				[0.975, 0.07, 0.06, 0.07],
				[0.93, 0.125, 0.1, 0.105],
				[0.84, 0.16, 0.132, 0.13],
				[0.66, 0.178, 0.148, 0.142],
				[0.42, 0.178, 0.148, 0.142],
				[0.24, 0.168, 0.14, 0.134],
				[0.12, 0.13, 0.112, 0.11]
			],
			0,
			0,
			0.94
		);
		parts.push(
			...flightDeck(h, 0.84, 93),
			...h.windows(8, [0.3, 0.6], [14, 20], MIRROR),
			h.hoop('trim', [0.682, 0.696], 0.01),
			h.hoop('plating', [0.27, 0.3], 0.008),
			h.plate('plating', [0.36, 0.56], [-24, 6], 0.008, MIRROR),
			h.plate('hull', [0.39, 0.53], [-20, 2], 0.014, MIRROR),
			...h.louvre(5, [0.3, 0.42], [62, 84], MIRROR),
			h.plate('plating', [0.6, 0.9], [-120, -60], 0.008),
			mast([0.05, 0.45, 0.15], 0.11),
			mast([0, 0.34, 0.15], 0.17)
		);
		// The airlock collar at the cabin's back, where the cradle is held.
		const collar = form([
			[0.14, 0.11, 0.1, 0, -0.1],
			[0.12, 0.122, 0.112, 0, -0.112],
			[0.06, 0.122, 0.112, 0, -0.112],
			[0.04, 0.1, 0.09, 0, -0.09]
		]);
		parts.push(...collar.body('plating'), collar.hoop('crates', [0.075, 0.105], 0.004));
		for (let i = 0; i < 8; i++) {
			const angle = i * 45 + 22.5;
			parts.push(collar.plate('trim', [0.05, 0.13], [angle - 4, angle + 4], 0.01));
		}

		// The spine runs back between the drives and carries the cradle under it.
		box('plating', 0, -0.39, 0.085, 0.07, 0.9, 0.05, 0.006);
		box('trim', 0, -0.39, 0.114, 0.04, 0.86, 0.012);
		for (let i = 0; i < 9; i++) box('hull', 0, 0.0 - i * 0.1, 0.094, 0.09, 0.016, 0.05, 0.003);

		// Two drives held high on pylons, each a straight round can with its intake up front.
		const x = 0.235,
			z = 0.19,
			r = 0.085;
		const pod = form(
			[
				[0.08, r * 0.78, z + r * 0.78, z, z - r * 0.78, 1],
				[0.06, r * 0.98, z + r * 0.98, z, z - r * 0.98, 1],
				[-0.02, r, z + r, z, z - r, 1],
				[-0.66, r, z + r, z, z - r, 1],
				[-0.74, r * 1.06, z + r * 1.06, z, z - r * 1.06, 1],
				[-0.8, r * 0.98, z + r * 0.98, z, z - r * 0.98, 1]
			],
			x
		);
		parts.push(
			...pod.body('hull', { front: 0.78, depth: 0.1 }),
			pod.hoop('plating', [0.03, 0.065], 0.006),
			pod.hoop('accent', [-0.06, -0.035], 0.008),
			pod.hoop('trim', [-0.75, -0.72], 0.012),
			pod.hoop('plating', [-0.5, -0.48], 0.008),
			pod.hoop('faction', [-0.2, -0.15], 0.005),
			...pod.plates(331, [-0.7, -0.05], [-60, 240], [4, 6]),
			...pod.louvre(6, [-0.46, -0.22], [60, 120]),
			...pod.works(337, 10, [-0.68, -0.52], [150, 200], 0.014)
		);
		for (let i = 0; i < 12; i++) {
			const angle = i * 30;
			parts.push(pod.plate('plating', [-0.795, -0.755], [angle - 6, angle + 6], 0.016, nearBoth));
		}
		// Vanes in each intake.
		for (let i = -3; i <= 3; i++) {
			box('trim', x + i * 0.022, 0.05, z, 0.008, 0.02, 0.13, 0, true);
		}
		// Pylons from the spine out to each drive.
		for (const y of [-0.1, -0.56]) {
			parts.push(
				solid(
					'plating',
					[
						[0.03, y + 0.05, 0.1],
						[0.03, y - 0.09, 0.1],
						[0.03, y - 0.09, 0.07],
						[0.03, y + 0.05, 0.07]
					],
					[
						[x - r * 0.7, y + 0.02, z - 0.01],
						[x - r * 0.7, y - 0.1, z - 0.01],
						[x - r * 0.7, y - 0.1, z - 0.05],
						[x - r * 0.7, y + 0.02, z - 0.05]
					],
					MIRROR
				)
			);
		}
		parts.push(
			...tailFin(0.17, {
				x: x + 0.02,
				z: z + r * 0.92,
				rear: -0.76,
				front: -0.5,
				lean: 0.5,
				sweep: 0.08,
				thick: 0.014,
				seed: 341
			})
		);

		// The cradle: an open frame hung under the spine, holding two rows of containers.
		const [top, bottom] = [0.06, -0.15];
		for (const y of [0.0, -0.8]) {
			box('trim', 0, y, top, 0.36, 0.022, 0.022, 0.003);
			box('trim', 0, y, bottom, 0.36, 0.022, 0.022, 0.003);
			link([0.17, y, top], [0.17, y, bottom], 0.011, 'trim');
		}
		link([0.17, 0, bottom], [0.17, -0.8, bottom], 0.012, 'trim');
		link([0.17, 0, top], [0.17, -0.8, top], 0.009, 'trim');
		for (let i = 0; i < 4; i++) {
			const y = -0.1 - i * 0.2;
			link([0.17, y + 0.1, bottom], [0.17, y - 0.1, top], 0.006, 'plating');
		}
		const paints = ['crates', 'otherCrates', 'plating', 'crates'] as const;
		for (let i = 0; i < 4; i++) {
			const y = -0.1 - i * 0.2;
			for (const side of [0.08, -0.08]) {
				const color = paints[(i + (side > 0 ? 0 : 1)) % 4];
				parts.push(
					block(color, [side, y, -0.045], [0.15, 0.18, 0.18], { bevel: 0.004 }),
					...[-0.05, 0, 0.05].map((dy) =>
						block('trim', [side, y + dy, -0.045], [0.156, 0.006, 0.186], near)
					),
					block('plating', [side, y + 0.09, -0.045], [0.12, 0.004, 0.15], near)
				);
			}
			// Clamps that lock each pair to the frame.
			box('crates', 0.165, y + 0.085, top - 0.008, 0.02, 0.02, 0.03, 0.002);
			box('trim', 0, y, 0.048, 0.2, 0.05, 0.02, 0.003);
		}
		for (let i = 0; i < 6; i++) {
			box('windows', 0.175, -0.05 - i * 0.15, bottom - 0.012, 0.01, 0.014, 0.01, 0, true);
		}

		station(x, -0.36, z + r + 0.016, 0.042);
		return finish(
			e,
			[[x, -0.8, z, 0.075]],
			[
				[0.17, 0.66, -0.06, 0.024],
				[0.165, 0.2, 0, 0.016, true]
			],
			[x + r + 0.005, -0.34, z]
		);
	}
);

export const sound = design(
	'sounding',
	'Sounding',
	5,
	'A survey cruiser with a deep axial scanner. Two outriggers carry the drives clear of the instrument bay. It goes further than any warship its size, and has fewer guns than any of them.',
	'Drums',
	({ parts, shell, box, panel, link, battery, station, finish }, e) => {
		// A low, chined hull: wider than it is tall, with a squared-off brow where the fork starts.
		const h = shell(
			[
				[0.6, 0.15, 0.07, 0.075],
				[0.54, 0.185, 0.098, 0.1],
				[0.22, 0.18, 0.1, 0.095],
				[-0.22, 0.155, 0.088, 0.085],
				[-0.55, 0.19, 0.125, 0.115],
				[-0.86, 0.15, 0.1, 0.095]
			],
			0,
			0,
			0.42
		);
		parts.push(
			...h.windows(18, [-0.28, 0.48], [6, 11], MIRROR),
			...h.windows(30, [-0.3, 0.52], [22, 26], MIRROR),
			...island(-0.45, 0.095, [0.15, 0.27, 0.13]),
			mast([0, -0.52, 0.215], 0.157),
			mast([0.05, 0.36, 0.1], 0.09, MIRROR),
			// Phased arrays along the flanks, dark glass in heavy frames.
			...[-0.02, 0.18, 0.38].flatMap((y) => [
				h.plate('trim', [y - 0.085, y + 0.085], [-14, 4], 0.009, MIRROR),
				h.patch('glass', [y - 0.075, y + 0.075], [-11, 1], 0.013, { ...MIRROR, gloss: 1 })
			]),
			h.hoop('trim', [0.56, 0.585], 0.012),
			h.hoop('accent', [0.51, 0.525], 0.01)
		);
		box('plating', 0, 0.115, 0.098, 0.04, 0.97, 0.02, 0.004);
		box('trim', 0, 0.12, 0.11, 0.014, 0.93, 0.009);

		// The fork: two blunt, flat prongs with the axial scanner in the gap between them.
		const prong = shell(
			[
				[1, 0.03, 0.04, 0.05],
				[0.96, 0.05, 0.06, 0.068],
				[0.8, 0.058, 0.07, 0.078],
				[0.56, 0.064, 0.074, 0.08]
			],
			0.142,
			0,
			0.4
		);
		parts.push(
			prong.hoop('accent', [0.9, 0.915], 0.008),
			prong.hoop('trim', [0.97, 0.985], 0.008),
			prong.patch('faction', [0.925, 0.96], [60, 120], 0.006),
			prong.plate('trim', [0.62, 0.86], [160, 200], 0.01),
			...prong.windows(6, [0.62, 0.86], [40, 70], MIRROR)
		);
		// A brace under the root of the fork.
		box('plating', 0, 0.64, -0.058, 0.26, 0.05, 0.022, 0.005);
		box('trim', 0, 0.64, -0.07, 0.22, 0.03, 0.008);
		// The scanner: a spindle out of the brow, carrying emitter dishes that shrink toward the tip.
		parts.push(
			block('trim', [0, 0.79, 0], [0.036, 0.42, 0.036], { round: true }),
			block('nozzles', [0, 0.995, 0], [0.024, 0.03, 0.024], { round: true }),
			block('windows', [0, 1.014, 0], [0.014, 0.01, 0.014], { round: true, light: 'blink' }),
			...[0.63, 0.7, 0.77, 0.84, 0.91].flatMap((y, i) => {
				const r = 0.05 - i * 0.006;
				return [
					{ ring: r, tube: [0.03, 0.012], at: [0, y, 0], color: 'plating' } as ModelPart,
					{
						ring: r - 0.008,
						tube: [0.012, 0.016],
						at: [0, y + 0.002, 0],
						color: 'trim'
					} as ModelPart,
					{
						ring: r + 0.01,
						tube: [0.006, 0.016],
						at: [0, y + 0.004, 0],
						color: 'windows',
						light: 'steady'
					} as ModelPart
				];
			})
		);

		// Drive outriggers on swept pylons.
		box('hull', 0.195, -0.57, 0, 0.224, 0.46, 0.112, 0.03);
		panel(
			'plating',
			[
				[0.1, -0.33],
				[0.29, -0.44],
				[0.29, -0.8],
				[0.1, -0.8]
			],
			0.056,
			0.07
		);
		panel(
			'faction',
			[
				[0.13, -0.37],
				[0.25, -0.44],
				[0.25, -0.5],
				[0.13, -0.43]
			],
			0.07,
			0.074
		);
		const pod = shell(
			[
				[-0.21, 0.07, 0.07, 0.074],
				[-0.29, 0.104, 0.1, 0.104],
				[-0.62, 0.11, 0.106, 0.11],
				[-0.81, 0.088, 0.088, 0.09]
			],
			0.291,
			0,
			0.48,
			'hull',
			0.79
		);
		parts.push(
			pod.hoop('trim', [-0.25, -0.235], 0.01),
			pod.plate('trim', [-0.58, -0.32], [70, 110], 0.009),
			...pod.louvre(5, [-0.56, -0.36], [-30, -6])
		);
		link([0.114, -0.46, -0.084], [0.39, -0.76, -0.081], 0.03);
		parts.push(
			...h.works(13, 34, [-0.35, 0.62], [72, 108], 0.012),
			...h.louvre(12, [0.27, 0.51], [-34, -18], MIRROR)
		);
		for (let i = 0; i < 12; i++)
			box('trim', 0.172, 0.14 + i * 0.038, -0.03, 0.022, 0.012, 0.04, 0.003, true);
		battery(0.142, 1.02, -0.01);
		battery(0.205, 0.86, -0.012);
		station(0, 0.44, 0.124);
		station(0, -0.09, 0.124);
		station(0.277, -0.464, 0.122);
		station(0.168, -0.68, 0.081);
		return finish(
			e,
			[
				[0.291, -0.81, 0, 0.081],
				[0, -0.86, 0, 0.071]
			],
			[
				[0.205, 0.7, -0.03, 0.015],
				[0.178, 0.34, 0, 0.015, true],
				[0.397, -0.48, 0, 0.015, true]
			],
			[0.398, -0.56, 0]
		);
	}
);

export const pearl = design(
	'nacre',
	'Nacre',
	4,
	'The Crown Registry’s lookout, built around a row of independent sensor balls. It can track a contact astern while closing on another, and it’s there to watch more than to shoot.',
	'Drums',
	({ parts, shell, panel, box, link, battery, station, finish }, e) => {
		const h = shell(
			[
				[0.99, 0.06, 0.07, 0.09],
				[0.92, 0.1, 0.092, 0.118],
				[0.78, 0.13, 0.11, 0.128],
				[0.5, 0.15, 0.122, 0.13],
				[0.2, 0.172, 0.135, 0.14],
				[-0.1, 0.205, 0.15, 0.15],
				[-0.4, 0.22, 0.155, 0.15],
				[-0.68, 0.2, 0.14, 0.13],
				[-0.86, 0.15, 0.1, 0.09]
			],
			0,
			0,
			0.9
		);
		const top = (y: number) => h.on(y, 90)[2];
		parts.push(
			...flightDeck(h, 0.86, 139),
			...h.windows(14, [0.22, 0.7], [24, 30], MIRROR),
			...h.windows(10, [-0.6, -0.18], [20, 25], MIRROR),
			h.hoop('trim', [0.745, 0.76], 0.009),
			h.hoop('faction', [-0.05, 0.0], 0.006),
			h.plate('plating', [0.5, 0.9], [-118, -62], 0.008),
			h.patch('glass', [0.6, 0.66], [-104, -76], 0.012, { gloss: 1 }),
			...h.louvre(8, [-0.7, -0.45], [40, 60], MIRROR),
			mast([0.04, -0.6, top(-0.6)], 0.12),
			mast([0, -0.66, top(-0.66)], 0.2)
		);
		// The sensor spine: a raised keel along the back that carries the row of balls.
		box('plating', 0, 0.12, top(0.12) + 0.008, 0.07, 0.96, 0.03, 0.006);
		box('trim', 0, 0.12, top(0.12) + 0.026, 0.03, 0.9, 0.01);
		for (let i = 0; i < 12; i++) {
			const y = 0.58 - i * 0.08;
			box('hull', 0, y, top(y) + 0.008, 0.09, 0.012, 0.028, 0.002, true);
		}

		// The drive pods along the after flanks.
		const pod = shell(
			[
				[-0.06, 0.05, 0.06],
				[-0.22, 0.1, 0.1],
				[-0.6, 0.105, 0.1],
				[-0.84, 0.09, 0.085]
			],
			0.25,
			0.018,
			0.95
		);
		parts.push(pod.hoop('trim', [-0.8, -0.78], 0.01), ...pod.louvre(4, [-0.5, -0.3], [70, 110]));
		link([0.12, -0.3, 0.02], [0.2, -0.36, 0.03], 0.03, 'hull');
		link([0.12, -0.62, 0.02], [0.2, -0.66, 0.03], 0.024, 'hull');

		// Low strakes run from the chin back to the pods.
		panel(
			'hull',
			[
				[0.09, 0.8],
				[0.2, 0.36],
				[0.22, 0.0],
				[0.12, 0.0]
			],
			-0.07,
			-0.03
		);
		panel(
			'plating',
			[
				[0.15, 0.12],
				[0.33, -0.2],
				[0.33, -0.48],
				[0.15, -0.44]
			],
			-0.12,
			-0.08
		);

		// Four sensor balls in a row, each in its own yoke and looking its own way.
		const balls: [number, number, number][] = [
			[0.5, 0.062, 30],
			[0.26, 0.056, 160],
			[0.02, 0.06, 80],
			[-0.22, 0.052, 210]
		];
		for (const [y, r, look] of balls) {
			const z = top(y) + 0.05 + r;
			const ball = form(
				[1, 0.92, 0.7, 0.38, 0, -0.38, -0.7, -0.92, -1].map((t) => {
					const a = r * Math.sqrt(1.002 - t * t);
					return [y + r * t, a, z + a, z, z - a, 1];
				})
			);
			parts.push(
				...ball.body('trim'),
				ball.hoop('nozzles', [y - r * 0.08, y + r * 0.08], 0.003),
				ball.hoop('plating', [y + r * 0.5, y + r * 0.58], 0.003),
				ball.hoop('plating', [y - r * 0.58, y - r * 0.5], 0.003),
				ball.patch('glass', [y - r * 0.32, y + r * 0.32], [look - 28, look + 28], 0.005, {
					gloss: 1
				}),
				ball.patch('windows', [y - r * 0.08, y + r * 0.08], [look - 8, look + 8], 0.008, {
					light: 'steady'
				}),
				{ ring: r * 1.12, tube: [0.005, 0.012], at: [0, y, z], color: 'plating' },
				block('plating', [0, y, z - r - 0.02], [0.03, 0.03, 0.04], { round: true }),
				block('hull', [0, y, top(y) + 0.032], [0.07, 0.05, 0.02], { bevel: 0.004 })
			);
		}

		parts.push(
			...tailFin(0.16, {
				z: top(-0.6),
				rear: -0.84,
				front: -0.5,
				sweep: 0.1,
				thick: 0.018,
				seed: 353
			})
		);

		battery(0.058, 0.95, -0.04);
		battery(0.2, 0.42, -0.05);
		station(0, -0.42, top(-0.42) + 0.02, 0.04);
		station(0.25, -0.46, 0.118, 0.034);
		return finish(
			e,
			[
				[0.25, -0.84, 0.018, 0.078],
				[0, -0.86, 0, 0.08]
			],
			[
				[0.11, 0.76, -0.04, 0.02],
				[0.2, 0.0, -0.02, 0.016, true]
			],
			[0.355, -0.46, 0.018]
		);
	}
);

function gardenRoof(hull: Form, [from, to]: Span): ModelPart[] {
	const random = dice(661);
	const bays = 16;
	const rows = steps(bays * 2).map((share): Point[] => {
		const y = from + (to - from) * share;
		const [wide, , sill] = hull.on(y, 48, 0.003);
		const top = hull.on(y, 90)[2] + 0.006 + 0.064 * Math.sin(Math.PI * share) ** 0.5;
		return steps(5).map((at): Point => {
			const angle = (at * Math.PI) / 2;
			return [wide * Math.cos(angle) ** 0.85, y, sill + (top - sill) * Math.sin(angle) ** 0.85];
		});
	});
	const tree = (y: number, angle: number): ModelPart[] => {
		const [x, , z] = hull.on(y, angle, 0.008);
		const tall = 0.026 + random() * 0.018;
		const ring = (r: number, up: number) =>
			steps(6)
				.slice(1)
				.map((at): Point => {
					const turn = at * Math.PI * 2;
					return [x + Math.cos(turn) * r, y + Math.sin(turn) * r, z + up];
				});
		return [
			beam('crates', [x, y, z], [x, y, z + tall * 0.4], 0.0016, undefined, near),
			solid('otherCrates', ring(tall * 0.2, tall * 0.28), ring(tall * 0.27, tall * 0.62)),
			solid('otherCrates', ring(tall * 0.27, tall * 0.62), ring(tall * 0.08, tall))
		];
	};
	const spots = steps(17).map((share) => from + (to - from) * (0.08 + share * 0.84));
	return [
		hull.patch('otherCrates', [from, to], [49, 131], 0.009),
		hull.patch('trim', [from + 0.03, to - 0.03], [85, 95], 0.0105),
		...spots.flatMap((y, i): ModelPart[] => {
			if (i % 6 === 3)
				return [
					hull.patch('hull', [y - 0.024, y + 0.024], [60, 120], 0.0112),
					hull.patch('glass', [y - 0.017, y + 0.017], [66, 114], 0.0125, LIT)
				];
			const [bench, , up] = hull.on(y, 80, 0.008);
			return [
				...tree(y, 66 + random() * 7),
				...tree(y + 0.012, 107 + random() * 7),
				block('crates', [bench, y + 0.02, up + 0.006], [0.006, 0.02, 0.006], nearBoth),
				block('windows', [bench, y - 0.012, up + 0.03], [0.003, 0.003, 0.004], {
					...nearBoth,
					...LIT
				})
			];
		}),
		{ color: 'glass', skin: rows, clear: true, mirror: true },
		...rows.flatMap((row, i) =>
			row.slice(1).map((point, n) =>
				beam('trim', row[n], point, i % 2 ? 0.0012 : 0.003, undefined, {
					mirror: true,
					closeUp: i % 2 > 0
				})
			)
		),
		...rows
			.slice(1)
			.map((row, i) => beam('trim', rows[i][5], row[5], 0.003, undefined, { mirror: false })),
		hull.plate('trim', [from, to], [44, 49], 0.011, MIRROR)
	];
}

function noseLounge(hull: Form): ModelPart[] {
	const nose = form([
		[1, 0.014, -0.004, -0.018, -0.034, 0.9],
		[0.993, 0.034, 0.02, -0.012, -0.056, 0.86],
		[0.974, 0.055, 0.047, -0.004, -0.08, 0.82],
		[0.93, 0.072, 0.07, 0, -0.097, 0.81]
	]);
	const tiers: Span[] = [
		[0.936, 0.954],
		[0.958, 0.974],
		[0.978, 0.991]
	];
	return [
		...nose.body('hull'),
		nose.patch('trim', [0.933, 0.994], [-12, 192], 0.002),
		...tiers.flatMap((ys, tier) => {
			const panes = 12 - tier * 2;
			const wide = 200 / panes;
			return Array.from({ length: panes }, (_, i) => {
				const from = -10 + i * wide;
				const lit = (i + tier * 2) % 5 === 1;
				return nose.patch(
					lit ? 'windows' : 'glass',
					ys,
					[from + 1.4, from + wide - 1.4],
					0.0035,
					lit ? LIT : {}
				);
			});
		}),
		nose.plate('plating', [0.94, 0.982], [-64, -28], 0.004, MIRROR),
		...[-55, -46, -37].map((angle) =>
			nose.patch('windows', [0.962, 0.976], [angle - 2.5, angle + 2.5], 0.0055, {
				...MIRROR,
				...LIT
			})
		),
		nose.plate('plating', [0.945, 0.985], [-112, -68], 0.006),
		hull.hoop('trim', [0.917, 0.934], 0.006),
		hull.hoop('accent', [0.9, 0.913], 0.004),
		hull.patch('plating', [0.838, 0.9], [66, 114], 0.0035),
		hull.plate('trim', [0.836, 0.842], [64, 116], 0.006),
		hull.plate('hull', [0.8, 0.886], [48, 62], 0.007, MIRROR),
		...hull.louvre(5, [0.765, 0.828], [66, 80], { ...MIRROR, ...near }),
		hull.plate('plating', [0.76, 0.89], [-42, -20], 0.006, MIRROR),
		...hull.louvre(6, [0.79, 0.87], [-38, -24], { ...MIRROR, ...near }),
		...hull.works(663, 9, [0.765, 0.835], [82, 98], 0.009),
		block('trim', [0, 0.996, -0.018], [0.05, 0.012, 0.042], { round: true }),
		block('plating', [0, 1, -0.018], [0.038, 0.01, 0.031], { round: true }),
		block('windows', [0, 1.004, -0.018], [0.018, 0.006, 0.014], { round: true, ...LIT })
	];
}

function sternGallery(): ModelPart[] {
	const stern = form([
		[-0.94, 0.0585, 0.0545, 0, -0.0545, 0.81],
		[-0.985, 0.054, 0.051, 0, -0.051, 0.84],
		[-1.015, 0.044, 0.042, 0, -0.042, 0.92],
		[-1.03, 0.034, 0.033, 0, -0.033, 1]
	]);
	const ring = (color: Paint, y: number, r: number, long: number, more = {}) =>
		block(color, [0, y, 0], [r * 2, long, r * 2], { round: true, ...more });
	return [
		...stern.body('hull', { back: 0.8, depth: 0.018 }),
		stern.hoop('trim', [-0.958, -0.946], 0.006),
		stern.hoop('accent', [-0.972, -0.962], 0.004),
		stern.patch('nozzles', [-1.002, -0.98], [0, 360], 0.002),
		...Array.from({ length: 24 }, (_, i) =>
			stern.patch('windows', [-0.999, -0.983], [i * 15 + 3, i * 15 + 12], 0.004, LIT)
		),
		stern.hoop('plating', [-1.02, -1.008], 0.004),
		ring('plating', -1.014, 0.025, 0.012),
		ring('crates', -1.02, 0.018, 0.008),
		ring('nozzles', -1.024, 0.013, 0.006),
		block('trim', [0, -1.028, 0], [0.004, 0.004, 0.026], near),
		block('trim', [0, -1.028, 0], [0.026, 0.004, 0.004], near),
		...tailFin(0.15, { z: 0.045, rear: -0.95, front: -0.78, sweep: 0.1, thick: 0.014, seed: 667 })
	];
}

export const albatross = design(
	'petrel',
	'Petrel',
	4,
	'Seats 150, with a garden under glass for the ones who booked early. It was a troop transport once, and nobody misses the bunks.',
	'Slots',
	({ parts, shell, panel, grille, station, finish }, e) => {
		const h = shell(
			[
				[0.93, 0.072, 0.07, 0.097],
				[0.89, 0.086, 0.086, 0.107],
				[0.66, 0.119, 0.104, 0.126],
				[0.29, 0.121, 0.119],
				[-0.28, 0.107, 0.098],
				[-0.76, 0.084, 0.075],
				[-0.95, 0.058, 0.054]
			],
			0,
			0,
			0.81
		);
		parts.push(
			...flightDeck(h, 0.912, 380),
			...[34, 30.5, 27].flatMap((angle, i) =>
				h.windows(110, [-0.5, 0.84], [angle, angle + 2.4], { ...MIRROR, closeUp: i > 0 })
			),
			...[17, 13.5, 10].flatMap((angle, i) =>
				h.windows(36, [0.42, 0.84], [angle, angle + 2.4], { ...MIRROR, closeUp: i > 0 })
			),
			// A door on each side for every deck.
			...[7, 24].map((angle) =>
				h.plate('plating', [0.856, 0.863], [angle, angle + 7], 0.004, MIRROR)
			),
			...h.windows(9, [0.872, 0.908], [40, 44], MIRROR),
			// Aerials and hatches along the back.
			mast([0, 0.8, 0.096], 0.05),
			...h.works(659, 14, [-0.7, -0.3], [78, 102], 0.012),
			...gardenRoof(h, [-0.24, 0.74]),
			...noseLounge(h),
			...sternGallery()
		);
		for (const [a, b, c, d, w] of [
			[0.736, 0.39, -0.259, -0.046, 0.824],
			[-0.583, -0.829, -0.974, -0.956, 0.664]
		]) {
			parts.push(
				...dressed(
					{
						front: [
							[0.046, a, 0],
							[w, b, 0]
						],
						back: [
							[0.046, c, 0],
							[w, d, 0]
						],
						thick: [0.047, 0.016]
					},
					{ marked: 0.09, seed: 651 }
				)
			);
		}
		// Fairings along the wings.
		panel(
			'plating',
			[
				[0.3, 0.53],
				[0.68, 0.36],
				[0.7, 0.13],
				[0.3, 0.13]
			],
			0.01,
			0.036,
			0.97
		);
		panel(
			'hull',
			[
				[0.33, 0.48],
				[0.62, 0.35],
				[0.64, 0.17],
				[0.33, 0.17]
			],
			0.034,
			0.054,
			0.95
		);
		shell(
			[
				[0.556, 0.071, 0.043],
				[0.405, 0.082, 0.064],
				[-0.22, 0.083, 0.067],
				[-0.36, 0.075, 0.045]
			],
			0.194,
			0.068,
			0.19,
			'hull',
			0.81
		);
		grille(0.194, -0.179, 0.136, 0.113, 0.194);
		station(0.456, 0.265, 0.08);
		return finish(
			e,
			[[0.194, -0.36, 0.068, 0.053]],
			[
				[0.17, 0.601, 0, 0.022],
				[0.811, 0.246, 0, 0.013, true]
			],
			[0.82, 0.313, 0.014]
		);
	}
);

export const mantle = design(
	'mantle',
	'Mantle',
	5,
	'The Crown Registry’s line warship, in heavy armor that runs unbroken from the command blister to the prow. The gunners work in open wells along both sides.',
	'Drums',
	({ parts, shell, box, panel, link, grille, station, battery, finish }, e) => {
		const spine = shell(
			[
				[1, 0.01, 0.012],
				[0.975, 0.032, 0.036],
				[0.94, 0.054, 0.062],
				[0.9, 0.072, 0.081],
				[0.846, 0.088, 0.09],
				[0.216, 0.103, 0.103],
				[-0.242, 0.156, 0.137],
				[-0.532, 0.212, 0.159],
				[-0.821, 0.156, 0.099]
			],
			0,
			0,
			0.26
		);
		const deck = shell(
			[
				[0.972, 0.03, 0.016],
				[0.937, 0.078, 0.035],
				[0.718, 0.154, 0.045],
				[0.38, 0.26, 0.048],
				[-0.122, 0.289, 0.062],
				[-0.42, 0.381, 0.065],
				[-0.638, 0.379, 0.064],
				[-0.824, 0.253, 0.05]
			],
			0,
			-0.028,
			0.08
		);
		parts.push(...deck.windows(44, [-0.68, 0.36], [1, 6], MIRROR));
		// An armor belt in sections along both deck edges, and stepped plates down the spine.
		for (let i = 0; i < 15; i++) {
			const [a, b] = [-0.74 + i * 0.11, -0.74 + i * 0.11 + 0.098];
			const [wa, wb] = [deck.at(a)[1], deck.at(b)[1]];
			panel(
				i % 4 === 2 ? 'plating' : 'hull',
				[
					[wa - 0.03, a],
					[wa + 0.007, a],
					[wb + 0.007, b],
					[wb - 0.03, b]
				],
				-0.064,
				-0.008,
				0.8
			);
			box('trim', (wa + wb) / 2 + 0.006, (a + b) / 2, -0.036, 0.006, 0.07, 0.008, 0, true);
		}
		for (let i = 0; i < 9; i++) {
			const [a, b] = [0.14 + i * 0.08, 0.14 + i * 0.08 + 0.07];
			parts.push(
				spine.patch(i % 3 === 1 ? 'plating' : 'hull', [a, b], [62, 118], 0.012),
				spine.patch('trim', [b - 0.012, b], [66, 114], 0.016)
			);
		}
		// The prow: a keel blade with a bright edge under layered cheek armor, and a lookout above.
		parts.push(
			slab(
				'plating',
				[
					[1.0, -0.01],
					[0.9, -0.125],
					[0.64, -0.125],
					[0.58, -0.04]
				],
				0,
				0.034
			),
			slab(
				'trim',
				[
					[1.006, -0.008],
					[0.904, -0.13],
					[0.878, -0.13],
					[0.98, -0.008]
				],
				0,
				0.04
			),
			spine.plate('plating', [0.6, 0.93], [-34, 30], 0.008, MIRROR),
			spine.plate('hull', [0.64, 0.9], [-26, 22], 0.014, MIRROR),
			spine.plate('plating', [0.7, 0.86], [-16, 12], 0.019, MIRROR),
			spine.hoop('trim', [0.938, 0.948], 0.009),
			spine.hoop('plating', [0.56, 0.585], 0.011),
			spine.hoop('accent', [0.535, 0.55], 0.01),
			...spine.windows(16, [0.3, 0.58], [40, 46], MIRROR),
			...spine.windows(10, [0.62, 0.88], [44, 50], MIRROR),
			...deck.windows(18, [0.42, 0.88], [1, 6], MIRROR),
			...island(0.7, 0.088, [0.07, 0.09, 0.04]),
			mast([0, 0.66, 0.128], 0.07)
		);
		for (let i = 0; i < 7; i++) {
			const y = 0.63 + i * 0.045;
			box('nozzles', 0, y, -0.128, 0.05, 0.012, 0.014, 0, true);
			box('plating', 0.092 - i * 0.0035, y, 0, 0.012, 0.01, 0.1, 0.003, true);
		}
		// Bow gun ports in armored collars, and the forecastle's deck gear.
		for (const [x, y, z] of [
			[0.043, 0.983, 0.002],
			[0.126, 0.734, -0.024],
			[0.207, 0.461, -0.023]
		]) {
			box('plating', x, y - 0.075, z, 0.05, 0.11, 0.048, 0.012);
			box('trim', x, y - 0.03, z, 0.056, 0.012, 0.054);
			box('hull', x, y - 0.09, z + 0.027, 0.036, 0.07, 0.008, 0.002, true);
		}
		panel(
			'plating',
			[
				[0.085, 0.9],
				[0.15, 0.7],
				[0.24, 0.42],
				[0.11, 0.44]
			],
			0.012,
			0.024,
			0.92
		);
		panel(
			'hull',
			[
				[0.1, 0.8],
				[0.15, 0.66],
				[0.21, 0.47],
				[0.12, 0.48]
			],
			0.024,
			0.031,
			0.9
		);
		link([0.09, 0.9, 0.034], [0.25, 0.42, 0.034], 0.005, 'trim');
		for (let i = 0; i < 9; i++) {
			const y = 0.86 - i * 0.05;
			box('trim', 0.092 + i * 0.0165, y, 0.029, 0.006, 0.006, 0.012, 0, true);
			if (i % 2) box('nozzles', 0.125, y, 0.035, 0.028, 0.03, 0.01, 0.003, true);
		}
		grille(0.135, 0.56, 0.036, 0.05, 0.07);
		shell(
			[
				[-0.243, 0.076, 0.028],
				[-0.361, 0.133, 0.092],
				[-0.619, 0.142, 0.112],
				[-0.773, 0.111, 0.052]
			],
			0,
			0.112,
			0.3,
			'plating'
		);
		parts.push(...island(-0.473, 0.2, [0.13, 0.2, 0.08]));
		for (const y of [0.358, 0.169, -0.02]) {
			box('nozzles', 0.164, y, 0.031, 0.123, 0.181, 0.022, 0.009);
			grille(0.164, y, 0.047, 0.091, 0.148);
		}
		for (const y of [-0.479, -0.628]) grille(0.257, y, 0.04, 0.099, 0.118);
		battery(0.043, 0.983, 0.002);
		battery(0.126, 0.734, -0.024);
		battery(0.207, 0.461, -0.023);
		for (const [x, y] of [
			[0.146, 0.522],
			[0.222, -0.182],
			[0.324, -0.446],
			[0.224, -0.728]
		])
			station(x, y, 0.062);
		return finish(
			e,
			[
				[0.183, -0.809, -0.016, 0.089],
				[0, -0.822, 0, 0.081]
			],
			[
				[0.092, 0.843, -0.043, 0.015],
				[0.246, 0.392, -0.021, 0.015, true],
				[0.383, -0.55, -0.022, 0.016, true]
			],
			[0.381, -0.508, -0.01]
		);
	},
	false,
	1
);

export const pilot = design(
	'puffin',
	'Puffin',
	3,
	'A fishing boat with a glass deck for spotting the catch, two long outriggers and a net on a drum at the stern. The hold is kept cold, which does nothing for the smell.',
	'Drums',
	({ parts, shell, box, link, battery, station, finish }, e) => {
		const h = shell(
			[
				[0.986, 0.071, 0.067, 0.094],
				[0.919, 0.152, 0.123, 0.158],
				[0.775, 0.22, 0.182, 0.206],
				[0.502, 0.249, 0.212, 0.217],
				[0.158, 0.234, 0.207, 0.183],
				[-0.218, 0.192, 0.177, 0.148],
				[-0.532, 0.142, 0.119, 0.098],
				[-0.848, 0.083, 0.079, 0.066]
			],
			0,
			0,
			0.96
		);
		parts.push(
			...flightDeck(h, 0.83, 87),
			h.hoop('crates', [0.885, 0.955], 0.01),
			h.hoop('trim', [0.868, 0.88], 0.012),
			// The observation deck, a gallery of framed panes around the bow.
			h.patch('nozzles', [0.5, 0.735], [19, 49], 0.006, MIRROR),
			...[0, 1, 2, 3, 4, 5].flatMap((i) =>
				[21, 35.5].map((angle) =>
					h.plate('glass', [0.507 + i * 0.038, 0.539 + i * 0.038], [angle, angle + 12], 0.009, {
						...MIRROR,
						gloss: 0.45
					})
				)
			),
			h.hoop('faction', [0.44, 0.47], 0.012),
			...h.windows(6, [0.0, 0.2], [14, 20], MIRROR),
			...island(0.3, 0.18, [0.21, 0.22, 0.12]),
			mast([0, 0.24, 0.28], 0.2),
			mast([0.09, 0.34, 0.28], 0.1)
		);

		const [deck, bow, stern] = [0.2, 0.15, -0.72];
		box('plating', 0, (bow + stern) / 2, deck - 0.05, 0.44, bow - stern, 0.09, 0.02);
		box('trim', 0, (bow + stern) / 2, deck - 0.002, 0.4, bow - stern - 0.04, 0.008);
		link([0.215, bow, deck + 0.045], [0.215, stern, deck + 0.045], 0.008, 'trim');
		for (let i = 0; i < 9; i++) {
			const y = bow - 0.01 - i * 0.106;
			link([0.215, y, deck - 0.01], [0.215, y, deck + 0.045], 0.006, 'trim');
			if (i % 2)
				parts.push(
					block('crates', [0.236, y - 0.053, deck + 0.012], [0.036, 0.06, 0.06], {
						...MIRROR,
						round: true
					})
				);
		}
		for (const y of [0.02, -0.16]) {
			box('nozzles', 0, y, deck + 0.008, 0.22, 0.14, 0.016);
			box('hull', 0, y, deck + 0.02, 0.19, 0.11, 0.02, 0.006);
			box('crates', 0, y, deck + 0.032, 0.03, 0.11, 0.008);
		}

		const drum = [-0.36, deck + 0.075] as const;
		const roll = (color: Paint, from: number, to: number, r: number) => {
			const around = (x: number) =>
				steps(12)
					.slice(1)
					.map((turn): Point => {
						const angle = turn * Math.PI * 2;
						return [x, drum[0] + r * Math.cos(angle), drum[1] + r * Math.sin(angle)];
					});
			parts.push(solid(color, around(from), around(to)));
		};
		roll('otherCrates', -0.12, 0.12, 0.078);
		for (const x of [-0.09, -0.045, 0, 0.045, 0.09]) roll('crates', x - 0.004, x + 0.004, 0.083);
		box('plating', 0.13, drum[0], drum[1] - 0.01, 0.018, 0.17, 0.17, 0.02);
		const top: Point = [0.16, -0.78, 0.47];
		link([0.2, -0.6, deck - 0.02], top, 0.02, 'hull');
		link([0.2, -0.72, deck - 0.03], top, 0.014, 'trim');
		box('hull', 0, top[1], top[2], 0.36, 0.045, 0.045, 0.008);
		box('faction', 0, top[1], top[2] + 0.024, 0.2, 0.047, 0.008);
		const mesh = (x: number, share: number): Point => [
			x * (1 - share * 0.3),
			top[1] + (drum[0] - top[1]) * share,
			top[2] - 0.02 + (drum[1] + 0.07 - top[2]) * share - 0.24 * share * (1 - share)
		];
		for (let i = 0; i <= 8; i++) {
			for (let k = 0; k < 5; k++)
				parts.push(
					beam(
						'otherCrates',
						mesh((i - 4) * 0.034, k / 5),
						mesh((i - 4) * 0.034, (k + 1) / 5),
						0.004
					)
				);
		}
		for (let k = 1; k < 9; k++)
			parts.push(beam('otherCrates', mesh(-0.136, k / 9), mesh(0.136, k / 9), 0.004));

		const foot: Point = [0.2, 0.12, deck + 0.02];
		const tip: Point = [0.72, -0.2, 0.4];
		const along = (share: number): Point => [
			foot[0] + (tip[0] - foot[0]) * share,
			foot[1] + (tip[1] - foot[1]) * share,
			foot[2] + (tip[2] - foot[2]) * share
		];
		box('plating', foot[0], foot[1], foot[2], 0.06, 0.08, 0.06, 0.01);
		parts.push(
			beam('hull', foot, along(0.82), 0.017, 0.011, MIRROR),
			beam('crates', along(0.82), tip, 0.012, 0.008, MIRROR)
		);
		link([0.09, 0.3, 0.33], along(0.62), 0.004, 'trim');
		link([0.2, -0.3, deck + 0.045], along(0.62), 0.004, 'trim');
		for (const share of [0.45, 0.72, 0.99]) {
			const from = along(share);
			const end: Point = [from[0] + 0.015, from[1] - 0.34, from[2] - 0.2];
			link(from, end, 0.003, 'trim');
			parts.push(block('crates', end, [0.034, 0.05, 0.034], { ...MIRROR, round: true }));
		}

		shell(
			[
				[-0.356, 0.062, 0.063],
				[-0.478, 0.092, 0.09],
				[-0.776, 0.081, 0.076]
			],
			0.132,
			0,
			0.83,
			'hull',
			0.71
		);
		box('plating', 0, 0.173, -0.187, 0.315, 0.796, 0.14, 0.043);
		for (let i = 0; i < 8; i++) {
			const y = 0.469 - i * 0.09;
			box('hull', 0.082, y, -0.243, 0.14, 0.078, 0.06, 0.012);
			link([0.176, y, -0.214], [0.18, y - 0.09, -0.16], 0.012, 'trim');
		}
		link([0.151, 0.62, -0.176], [0.151, -0.329, -0.156], 0.017);
		link([0.163, 0.288, -0.033], [0.382, 0.189, -0.05], 0.047, 'hull');
		battery(0.053, 0.998, -0.038);
		station(0.187, 0.271, 0.161, 0.041);
		return finish(
			e,
			[
				[0.132, -0.776, 0, 0.064],
				[0, -0.842, 0, 0.061]
			],
			[[0.179, 0.772, -0.082, 0.026]],
			[0.377, 0.19, -0.046]
		);
	}
);
