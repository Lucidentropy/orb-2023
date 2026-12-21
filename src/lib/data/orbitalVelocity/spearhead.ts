import type { ModelPart, PlatePart } from '$lib/types/orbitalVelocity';
import {
	band,
	block,
	bothSides,
	drive,
	engineType,
	lathe,
	mast,
	MIRROR,
	pair,
	plate,
	retroDrive,
	sideLights,
	type ShipDesign
} from './shipParts';

type Paint = ModelPart['color'];
const fine = { ...MIRROR, closeUp: true };
const ports = { surface: 'ports', mirror: true } as const;
const lit = { light: 'steady', mirror: true } as const;
const batteries = [-0.6, -0.48, -0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36, 0.48];
const spearEdge = (y: number) => 0.018 + (0.382 * (0.98 - y)) / 1.7;

/** A pair of runs following a sloping deck, specified on their centre lines. */
function run(
	color: Paint,
	line: (y: number) => number,
	back: number,
	front: number,
	width: number,
	z: number,
	height: number,
	more: Partial<PlatePart> = {}
) {
	const a = line(back),
		b = line(front),
		r = width / 2;
	return plate(
		color,
		[
			[a - r, back],
			[b - r, front],
			[b + r, front],
			[a + r, back]
		],
		[z, z + height],
		{ mirror: true, ...more }
	);
}

/** Low circular housings, with fewer sides on the small fittings. */
function drum(
	color: Paint,
	x: number,
	y: number,
	z: number,
	r: number,
	h: number,
	sides = 10,
	top = 1
) {
	const plan = Array.from({ length: sides }, (_, i): [number, number] => {
		const a = ((i + 0.5) * 2 * Math.PI) / sides;
		return [x + Math.cos(a) * r, y + Math.sin(a) * r];
	});
	return plate(color, plan, [z, z + h], { top, mirror: x !== 0, closeUp: r < 0.05 });
}

/** Recessed heat exchanger between two raised headers. */
function cooler(x: number, y: number, z: number, w: number, l: number): ModelPart[] {
	const mirror = x !== 0;
	return [
		block('glass', [x, y, z + 0.001], [w, l, 0.004], { mirror }),
		block('plating', [x, y, z + 0.003], [w * 0.81, l - 0.006, 0.005], {
			surface: 'radiator',
			mirror
		}),
		...[-1, 1].map((side) =>
			block('hull', [x + side * w * 0.47, y, z + 0.004], [w * 0.09, l + 0.003, 0.008], {
				mirror,
				closeUp: true
			})
		)
	];
}

/** Gun pits share their centres with the working hardpoints. The two feeds sit behind the turret. */
function battery(y: number, i: number): ModelPart[] {
	const x = spearEdge(y) - 0.05;
	const parts: ModelPart[] = [
		drum('glass', x, y, 0.045, 0.024, 0.004, 10),
		drum('hull', x, y, 0.048, 0.021, 0.006, 10, 0.84),
		drum('nozzles', x, y, 0.053, 0.015, 0.002, 8),
		block('plating', [x, y, 0.054], [0.017, 0.019, 0.003], fine),
		...[-1, 1].flatMap((side) => [
			block('hull', [x + side * 0.009, y - 0.025, 0.05], [0.006, 0.028, 0.009], fine),
			block('trim', [x + side * 0.009, y - 0.023, 0.055], [0.002, 0.014, 0.002], fine),
			block('plating', [x + side * 0.016, y, 0.056], [0.006, 0.015, 0.007], fine)
		]),
		block('faction', [x, y + 0.017, 0.054], [0.01, 0.004, 0.003], fine),
		block('windows', [x + 0.024, y, 0.051], [0.004, 0.021, 0.004], ports)
	];
	if (i < 8)
		parts.push(
			block('nozzles', [x + 0.012, y - 0.053, 0.048], [0.03, 0.03, 0.006], fine),
			block('plating', [x + 0.011, y - 0.053, 0.053], [0.019, 0.027, 0.005], {
				...fine,
				surface: 'radiator'
			}),
			block('faction', [x + 0.024, y - 0.053, 0.053], [0.004, 0.028, 0.005], fine)
		);
	return parts;
}

function hull(): ModelPart[] {
	const edge = (inset: number) => (y: number) => spearEdge(y) - inset;
	const wedge = (inset: number, nose: number) =>
		bothSides([
			[edge(inset)(nose), nose],
			[0.4 - inset, -0.72],
			[0.4 - inset, -0.8]
		]);
	const parts: ModelPart[] = [
		plate('hull', wedge(0, 0.99), [-0.09, -0.033], { top: 0.986 }),
		plate('glass', wedge(0.013, 0.96), [-0.033, 0.004]),
		plate('hull', wedge(0, 0.98), [0.004, 0.047], { top: 0.98 }),
		run('windows', edge(0.012), -0.72, 0.914, 0.004, -0.026, 0.022, ports),
		run('plating', edge(0.007), -0.72, 0.92, 0.012, -0.033, 0.005),
		run('plating', edge(0.006), -0.72, 0.92, 0.011, 0.001, 0.005),
		// Dark gap between the outer deflector rail and the battery deck.
		run('glass', edge(0.022), -0.72, 0.91, 0.019, 0.046, 0.002),
		run('hull', edge(0.014), -0.72, 0.91, 0.012, 0.047, 0.008),
		run('faction', edge(0.012), -0.72, 0.91, 0.004, 0.055, 0.001),
		run('windows', edge(0.024), -0.715, 0.896, 0.004, 0.048, 0.002, ports),
		...batteries.flatMap(battery),
		...sideLights(0.4, -0.76, -0.016, 0.16),
		...sideLights(0.023, 0.95, -0.014, 0.095)
	];
	// Airlocks, mooring jaws and recessed boat bays along the equatorial trench.
	for (let i = 0; i < 13; i++) {
		const y = -0.688 + i * 0.121,
			x = spearEdge(y);
		parts.push(
			run('nozzles', edge(0.009), y - 0.024, y + 0.024, 0.013, -0.03, 0.032),
			run('plating', edge(0.006), y - 0.017, y + 0.017, 0.01, -0.024, 0.018, fine),
			run('windows', edge(0.0005), y - 0.014, y + 0.014, 0.002, -0.017, 0.006, ports),
			...[-1, 1].map((side) =>
				block(
					'hull',
					[edge(0.006)(y + side * 0.023), y + side * 0.023, -0.013],
					[0.019, 0.007, 0.043],
					fine
				)
			),
			block('plating', [x - 0.018, y, 0.051], [0.023, 0.015, 0.012], fine),
			block(i % 3 ? 'hull' : 'faction', [x - 0.018, y, 0.058], [0.021, 0.006, 0.003], fine)
		);
	}
	return parts;
}

/** A parked interceptor. Keep its wings and cockpit just large enough to count at full zoom. */
function interceptor(x: number, y: number, z: number): ModelPart[] {
	return [
		plate(
			'hull',
			[
				[x - 0.011, y - 0.008],
				[x - 0.002, y + 0.006],
				[x + 0.002, y + 0.006],
				[x + 0.011, y - 0.008]
			],
			[z, z + 0.002],
			fine
		),
		block('trim', [x, y, z + 0.003], [0.007, 0.024, 0.005], { ...fine, front: [0.24, 0.4] }),
		block('glass', [x, y + 0.002, z + 0.006], [0.003, 0.007, 0.002], fine),
		block('windows', [x, y - 0.012, z + 0.003], [0.005, 0.002, 0.002], lit)
	];
}

/** Trenches either side of the spine. The travelling crossheads move with the door-length control. */
function slipways(doors: number): ModelPart[] {
	const back = -0.25,
		front = back + 0.75 * doors;
	const track = (dx: number) => (y: number) => 0.126 - 0.177 * y + dx;
	const count = Math.round(doors * 12);
	const parts: ModelPart[] = [
		run('glass', track(0), back, front, 0.039, 0.046, 0.002),
		run('nozzles', track(0), back, front, 0.022, 0.048, 0.002),
		run('plating', track(0), back, front, 0.004, 0.05, 0.001),
		run('faction', track(0), front - 0.012, front, 0.04, 0.051, 0.004)
	];
	for (const side of [-1, 1]) {
		parts.push(
			run('hull', track(side * 0.021), back - 0.012, front, 0.007, 0.046, 0.015),
			run('windows', track(side * 0.015), back, front, 0.004, 0.049, 0.005, ports),
			run('plating', track(side * 0.009), back, front, 0.002, 0.05, 0.002, fine)
		);
	}
	for (let i = 0; i < count; i++) {
		const y = back + ((i + 0.5) * (front - back)) / count;
		const x = track(0)(y);
		if (i % 4 === 0) {
			parts.push(
				block('plating', [x, y, 0.062], [0.056, 0.016, 0.009], MIRROR),
				block('hull', [x, y, 0.067], [0.055, 0.009, 0.004], fine),
				block('accent', [x, y, 0.07], [0.019, 0.01, 0.003], fine)
			);
		} else {
			for (const s of [-1, 1])
				parts.push(
					block('plating', [x + s * 0.022, y, 0.06], [0.014, 0.016, 0.012], fine),
					block('windows', [x + s * 0.014, y, 0.061], [0.003, 0.005, 0.004], lit)
				);
			if (i === 1 || i === 2 || i === 6) parts.push(...interceptor(x, y, 0.052));
		}
	}
	return parts;
}

/** Layered circular tracking array with a broken guard ring and a recessed optical head. */
function trackingArray(x: number, y: number, z: number, r: number): ModelPart[] {
	const parts: ModelPart[] = [
		drum('glass', x, y, z, r, 0.006, 20),
		drum('hull', x, y, z + 0.005, r * 0.94, 0.01, 20, 0.86),
		drum('nozzles', x, y, z + 0.015, r * 0.74, 0.004, 20),
		drum('plating', x, y, z + 0.018, r * 0.52, 0.009, 16, 0.81),
		drum('glass', x, y, z + 0.027, r * 0.32, 0.002, 12),
		drum('trim', x, y, z + 0.029, r * 0.18, 0.003, 8)
	];
	for (let i = 0; i < 16; i++) {
		const a = (i * Math.PI) / 8;
		const point = (d: number, t: number): [number, number] => [
			x + Math.cos(a + t) * d * r,
			y + Math.sin(a + t) * d * r
		];
		parts.push(
			plate(
				i % 4 ? 'hull' : 'faction',
				[point(0.55, -0.12), point(0.55, 0.12), point(0.85, 0.15), point(0.85, -0.15)],
				[z + 0.017, z + (i % 4 ? 0.021 : 0.024)],
				{ mirror: x !== 0, closeUp: true }
			)
		);
	}
	return parts;
}

function prow(): ModelPart[] {
	const line = (dx: number) => (y: number) => 0.085 - 0.098 * y + dx;
	const parts: ModelPart[] = [
		plate(
			'plating',
			bothSides([
				[0.008, 0.95],
				[0.052, 0.55],
				[0.045, 0.36]
			]),
			[0.047, 0.057],
			{ top: 0.95 }
		),
		plate(
			'hull',
			bothSides([
				[0.009, 0.945],
				[0.027, 0.69],
				[0.031, 0.45]
			]),
			[0.057, 0.067],
			{ top: 0.88 }
		),
		plate(
			'faction',
			bothSides([
				[0.009, 0.946],
				[0.022, 0.817]
			]),
			[0.066, 0.069]
		),
		run('nozzles', line(0.017), 0.527, 0.802, 0.013, 0.047, 0.009),
		run('windows', line(0.017), 0.536, 0.79, 0.004, 0.056, 0.003, ports),
		run('hull', line(0.028), 0.54, 0.76, 0.01, 0.047, 0.015),
		...cooler(0, 0.694, 0.067, 0.021, 0.143),
		...trackingArray(0, 0.566, 0.067, 0.025)
	];
	for (let i = 0; i < 5; i++) {
		const y = 0.553 + i * 0.053;
		parts.push(
			block('hull', [line(0.015)(y), y, 0.059], [0.026, 0.012, 0.008], fine),
			block('plating', [line(0.015)(y), y, 0.064], [0.012, 0.009, 0.004], fine)
		);
	}
	return parts;
}

/** An open flight deck running forward out of the tower foundation. */
function flightDeck(z: number): ModelPart[] {
	const parts: ModelPart[] = [
		block('glass', [0, -0.388, z + 0.001], [0.138, 0.268, 0.004]),
		block('nozzles', [0, -0.388, z + 0.004], [0.104, 0.264, 0.003]),
		block('plating', [0, -0.389, z + 0.006], [0.038, 0.258, 0.002]),
		block('windows', [0.056, -0.39, z + 0.006], [0.004, 0.256, 0.003], ports),
		block('hull', [0.066, -0.393, z + 0.009], [0.009, 0.249, 0.018], {
			...MIRROR,
			front: [0.8, 0.45],
			drop: 0.005
		}),
		block('hull', [0.019, -0.39, z + 0.007], [0.002, 0.255, 0.002], fine),
		// Cantilevered roof over the hangar mouth, two control booths and a recessed back wall.
		block('glass', [0, -0.518, z + 0.031], [0.131, 0.016, 0.049]),
		block('windows', [0, -0.509, z + 0.036], [0.104, 0.004, 0.01], { surface: 'ports' }),
		block('plating', [0, -0.501, z + 0.054], [0.15, 0.048, 0.014], { bevel: 0.004 }),
		block('hull', [0, -0.504, z + 0.062], [0.133, 0.04, 0.006], { front: [0.85, 1] }),
		block('faction', [0, -0.49, z + 0.066], [0.049, 0.005, 0.002]),
		...cooler(0.042, -0.505, z + 0.065, 0.023, 0.03),
		block('windows', [0, -0.509, z + 0.066], [0.047, 0.007, 0.003], { surface: 'ports' }),
		block('windows', [0, -0.479, z + 0.048], [0.12, 0.005, 0.003], { light: 'steady' }),
		block('plating', [0.068, -0.496, z + 0.026], [0.014, 0.046, 0.052], MIRROR),
		block('hull', [0.066, -0.472, z + 0.026], [0.024, 0.017, 0.021], { ...MIRROR, bevel: 0.004 }),
		block('windows', [0.066, -0.462, z + 0.028], [0.02, 0.004, 0.006], ports)
	];
	for (let i = 0; i < 5; i++) {
		const y = -0.454 + i * 0.04;
		parts.push(
			...interceptor(0.037, y, z + 0.006),
			block('faction', [0.037, y - 0.016, z + 0.006], [0.028, 0.002, 0.001], fine),
			block('windows', [0.018, y, z + 0.009], [0.003, 0.007, 0.002], lit),
			run(
				'hull',
				(t) => 0.002 + (y + 0.006 - t) * 1.35,
				y - 0.002,
				y + 0.006,
				0.004,
				z + 0.007,
				0.001,
				fine
			)
		);
	}
	return parts;
}

function spineDeck(rise: number): ModelPart[] {
	const mid = 0.05 + rise,
		top = mid + rise;
	const lower = bothSides([
		[0.012, 0.54],
		[0.167, -0.43],
		[0.18, -0.76]
	]);
	const upper = bothSides([
		[0.009, 0.369],
		[0.12, -0.45],
		[0.12, -0.743]
	]);
	const line = (dx: number) => (y: number) => 0.096 - 0.158 * y + dx;
	const parts: ModelPart[] = [
		plate('plating', lower, [0.047, mid], { top: 0.976 }),
		plate('hull', upper, [mid, top], { top: 0.963 }),
		run('windows', line(-0.001), -0.42, 0.41, 0.005, 0.049, rise * 0.56, ports),
		run('nozzles', line(-0.018), -0.396, 0.34, 0.021, mid, 0.002),
		run('hull', line(-0.008), -0.416, 0.38, 0.006, mid, 0.01),
		run('windows', line(-0.022), -0.398, 0.322, 0.004, mid + 0.002, 0.003, ports),
		run('faction', line(-0.013), -0.384, 0.297, 0.003, mid + 0.002, 0.002, fine),
		...flightDeck(top),
		...trackingArray(0, -0.085, top, 0.055),
		...cooler(0, 0.099, top, 0.039, 0.19),
		plate(
			'faction',
			bothSides([
				[0.004, 0.336],
				[0.016, 0.22]
			]),
			[top, top + 0.003]
		),
		block('plating', [0, -0.198, top + 0.002], [0.063, 0.092, 0.004], { front: [0.65, 1] }),
		// Guide lights end at the arresting gear on the forward edge of the runway.
		drum('nozzles', 0, -0.2, top + 0.004, 0.021, 0.003, 12),
		drum('hull', 0, -0.2, top + 0.007, 0.014, 0.002, 10),
		block('windows', [0, -0.237, top + 0.005], [0.047, 0.004, 0.002], { surface: 'ports' }),
		...[-0.228, -0.17, -0.163].map((y) =>
			block('hull', [0, y, top + 0.006], [0.034, 0.003, 0.003], { closeUp: true })
		),
		// Split fairing for the forward battery, with two braces over the cable trench.
		block('nozzles', [0, 0.416, mid + 0.001], [0.025, 0.111, 0.003]),
		block('windows', [0.009, 0.421, mid + 0.004], [0.004, 0.103, 0.003], ports),
		...[0.384, 0.449].flatMap((y) => [
			block('hull', [0, y, mid + 0.006], [0.037, 0.009, 0.009], { bevel: 0.003, closeUp: true }),
			block('faction', [0, y, mid + 0.011], [0.016, 0.006, 0.002], { closeUp: true })
		]),
		block('plating', [0.019, 0.409, mid + 0.004], [0.009, 0.097, 0.009], {
			...fine,
			front: [0.45, 1]
		}),
		block('plating', [0, 0.485, mid + 0.003], [0.031, 0.054, 0.012], { front: [0.44, 0.8] }),
		block('faction', [0, 0.485, mid + 0.01], [0.012, 0.054, 0.004], { front: [0.3, 1] }),
		block('windows', [0.011, 0.457, mid + 0.01], [0.005, 0.004, 0.003], lit),
		...cooler(0.042, -0.192, top, 0.016, 0.073),
		...[-0.5, -0.3].flatMap((y) => [
			drum('nozzles', 0.16, y, mid - 0.001, 0.018, 0.003),
			drum('hull', 0.16, y, mid + 0.002, 0.014, 0.004, 10, 0.84),
			drum('plating', 0.16, y, mid + 0.006, 0.009, 0.001, 8)
		])
	];
	// Stepped equipment galleries. Keep the central optical well and runway clear.
	for (let i = 0; i < 10; i++) {
		const y = -0.373 + i * 0.071;
		const x = line(-0.018)(y);
		const h = i % 3 === 0 ? 0.019 : 0.011;
		parts.push(
			block('hull', [x, y, mid + h / 2], [0.024, 0.032, h], { ...MIRROR, front: [0.72, 1] }),
			block('nozzles', [x, y, mid + h + 0.001], [0.012, 0.021, 0.003], fine),
			block('windows', [x, y + 0.017, mid + h * 0.55], [0.016, 0.004, 0.005], ports),
			block('plating', [x - 0.006, y + 0.032, mid + 0.006], [0.019, 0.008, 0.01], fine)
		);
	}
	for (let i = 0; i < 8; i++) {
		const y = -0.353 + i * 0.073;
		const x = 0.048 - 0.126 * y;
		parts.push(
			block('plating', [x, y, top + 0.005], [0.017, 0.057, 0.012], {
				...MIRROR,
				front: [0.75, 0.77]
			}),
			block('windows', [x, y, top + 0.012], [0.005, 0.044, 0.003], ports),
			block('hull', [x - 0.004, y + 0.008, top + 0.016], [0.018, 0.013, 0.009], fine)
		);
	}
	return parts;
}

/** A flat radar array tilted up on a mast, and a small tracking head beside it. */
function radar(x: number, y: number, z: number, size: number): ModelPart[] {
	return [
		mast([x, y, z], size * 1.2, MIRROR),
		block('trim', [x, y + size * 0.1, z + size * 1.3], [size * 1.4, size * 0.12, size * 0.7], {
			front: [1, 0.6],
			mirror: true
		}),
		block('plating', [x + size * 0.9, y, z + size * 0.25], [size * 0.4, size * 0.4, size * 0.5], {
			bevel: size * 0.05,
			mirror: true
		}),
		block(
			'nozzles',
			[x + size * 0.9, y + size * 0.1, z + size * 0.65],
			[size * 0.3, size * 0.3, size * 0.3],
			{
				round: true,
				mirror: true
			}
		)
	];
}

/** Twin sensor spheres on a broad, undercut bridge with a central antenna comb. */
function commandTower(z: number, height: number): ModelPart[] {
	const h = 0.12 * height,
		roof = z + h;
	const neck = block('hull', [0, -0.665, z + h * 0.4], [0.085, 0.099, h * 0.8], {
		front: [0.78, 1],
		bevel: 0.009
	});
	const parts: ModelPart[] = [
		block('plating', [0, -0.667, z + 0.008], [0.14, 0.127, 0.021], {
			front: [0.8, 0.84],
			bevel: 0.008
		}),
		neck,
		...Array.from({ length: 4 }, (_, i) =>
			band(neck, [0.08 + i * 0.24, 0.15 + i * 0.24], 'plating', 0.006)
		),
		block('glass', [0, -0.663, roof - 0.025], [0.184, 0.064, 0.018], {
			bevel: 0.007,
			front: [0.74, 1]
		}),
		block('hull', [0, -0.655, roof - 0.014], [0.222, 0.076, 0.026], {
			bevel: 0.007,
			front: [0.74, 0.57]
		}),
		block('windows', [0, -0.654, roof - 0.009], [0.223, 0.081, 0.008], {
			front: [0.74, 1],
			surface: 'ports'
		}),
		block('plating', [0, -0.656, roof], [0.216, 0.078, 0.012], {
			front: [0.74, 0.72],
			bevel: 0.003
		}),
		block('hull', [0, -0.66, roof + 0.009], [0.184, 0.056, 0.011], { front: [0.8, 1] }),
		block('faction', [0.096, -0.684, roof + 0.005], [0.009, 0.017, 0.006], fine),
		block('nozzles', [0, -0.658, roof + 0.016], [0.056, 0.046, 0.006], { front: [0.55, 1] }),
		block('plating', [0, -0.668, roof + 0.024], [0.042, 0.021, 0.013]),
		block('windows', [0, -0.657, roof + 0.024], [0.038, 0.004, 0.006], { surface: 'ports' }),
		block('trim', [0, -0.668, roof + 0.046], [0.067, 0.004, 0.003]),
		mast([0, -0.668, roof + 0.03], 0.071),
		block('leftLight', [0, -0.668, roof + 0.102], [0.004, 0.005, 0.004], { light: 'steady' }),
		block('plating', [0.055, -0.664, roof + 0.028], [0.035, 0.035, 0.031], {
			...MIRROR,
			bevel: 0.006
		}),
		...trackingArray(0.055, -0.664, roof + 0.014, 0.022),
		lathe(
			'hull',
			[0.055, roof + 0.058],
			Array.from({ length: 9 }, (_, i): [number, number] => [
				-0.664 - 0.017 * Math.cos((i * Math.PI) / 8),
				0.017 * Math.sin((i * Math.PI) / 8)
			]),
			MIRROR
		),
		drum('plating', 0.055, -0.664, roof + 0.056, 0.0178, 0.003, 16),
		mast([0.055, -0.664, roof + 0.074], 0.012, MIRROR)
	];
	for (let i = 1; i < 5; i++)
		parts.push(mast([0.0075 * i, -0.668, roof + 0.044], 0.045 - 0.008 * i, fine));
	return parts;
}

/** Terraced command district. Smaller auxiliary towers flank the main bridge. */
function citadel(z: number, height: number): ModelPart[] {
	const parts: ModelPart[] = [
		block('plating', [0, -0.645, z + 0.015], [0.264, 0.249, 0.033], {
			front: [0.69, 1],
			bevel: 0.008
		}),
		block('windows', [0, -0.645, z + 0.027], [0.265, 0.25, 0.012], {
			surface: 'ports',
			front: [0.69, 1]
		}),
		block('hull', [0, -0.645, z + 0.043], [0.259, 0.241, 0.022], {
			front: [0.69, 1],
			bevel: 0.006
		}),
		block('plating', [0, -0.646, z + 0.054], [0.204, 0.195, 0.016], { front: [0.77, 1] }),
		...commandTower(z + 0.062, height),
		...radar(0.104, -0.734, z + 0.063, 0.018),
		...radar(0.052, -0.567, z + 0.062, 0.013),
		...cooler(0, -0.57, z + 0.062, 0.052, 0.054),
		block('windows', [0, -0.74, z + 0.06], [0.118, 0.007, 0.007], { surface: 'ports' }),
		...cooler(0.078, -0.67, z + 0.062, 0.016, 0.091),
		block('windows', [0.058, -0.587, z + 0.065], [0.024, 0.005, 0.004], ports)
	];
	for (let i = 0; i < 4; i++) {
		const x = 0.086 + i * 0.011,
			y = -0.59 - i * 0.045,
			h = [0.019, 0.035, 0.021, 0.011][i];
		parts.push(
			block('plating', [x, y, z + 0.05], [0.03, 0.039, 0.026], MIRROR),
			block('hull', [x, y, z + 0.061 + h / 2], [0.022, 0.032, h], { ...MIRROR, bevel: 0.003 }),
			block('windows', [x, y, z + 0.056 + h], [0.023, 0.033, 0.006], ports),
			block('nozzles', [x, y, z + 0.062 + h], [0.013, 0.02, 0.003], fine),
			mast([x, y, z + 0.063 + h], 0.012 + 0.006 * i, fine)
		);
	}
	return parts;
}

/** Exposed coolant trunks feeding the three main engines, with cross-braces over the pipes. */
function manifold(
	x: number,
	y: number,
	z: number,
	w: number,
	l: number,
	mirror: boolean
): ModelPart[] {
	const parts: ModelPart[] = [
		block('glass', [x, y, z], [w, l, 0.006], { mirror }),
		block('plating', [x, y, z + 0.003], [w * 0.85, l, 0.003], { mirror, surface: 'radiator' })
	];
	for (let i = -2; i <= 2; i++) {
		const d = i === 0 ? 0.014 : 0.007;
		parts.push(
			block(
				i === 0 ? 'faction' : i % 2 ? 'plating' : 'hull',
				[x + i * 0.16 * w, y, z + 0.008],
				[d, l - 0.004, d],
				{ mirror, bevel: d * 0.28, closeUp: true }
			)
		);
	}
	for (const t of [-0.45, -0.19, 0.27, 0.45]) {
		parts.push(
			block('hull', [x, y + l * t, z + 0.013], [w + 0.004, 0.009, 0.009], {
				mirror,
				closeUp: true
			}),
			block('nozzles', [x, y + l * t, z + 0.019], [w * 0.52, 0.006, 0.004], {
				mirror,
				closeUp: true
			})
		);
	}
	return parts;
}

function engineering(mid: number): ModelPart[] {
	const parts: ModelPart[] = [
		block('hull', [0, -0.84, -0.025], [0.78, 0.14, 0.17], { front: [1, 0.85], bevel: 0.03 }),
		block('plating', [0.2, -0.84, -0.02], [0.194, 0.16, 0.19], { bevel: 0.03, mirror: true }),
		block('plating', [0, -0.842, -0.02], [0.188, 0.173, 0.19], { bevel: 0.029 }),
		...manifold(0, -0.834, 0.075, 0.08, 0.155, false),
		...manifold(0.2, -0.842, 0.075, 0.073, 0.143, true),
		...cooler(0.332, -0.84, 0.06, 0.047, 0.11),
		...cooler(0.102, -0.834, 0.06, 0.048, 0.12),
		...cooler(0.053, -0.835, 0.075, 0.02, 0.14),
		...cooler(0.26, -0.841, 0.075, 0.033, 0.117),
		block('windows', [0, -0.911, 0.024], [0.75, 0.004, 0.015], { surface: 'ports' }),
		block('windows', [0.337, -0.894, 0.061], [0.036, 0.006, 0.004], ports),
		block('faction', [0.341, -0.768, 0.055], [0.06, 0.021, 0.009], MIRROR),
		// Swept shoulders around the machinery. The diagonal gap separates it from the battery deck.
		plate(
			'plating',
			[
				[0.18, -0.268],
				[0.208, -0.268],
				[0.313, -0.72],
				[0.306, -0.781],
				[0.18, -0.781]
			],
			[0.047, 0.059],
			{ ...MIRROR, top: 0.97 }
		),
		block('hull', [0.201, -0.526, 0.061], [0.041, 0.495, 0.016], {
			...MIRROR,
			front: [0.5, 0.4],
			drop: 0.005
		}),
		...manifold(0.202, -0.63, 0.066, 0.034, 0.238, true),
		...cooler(0.204, -0.395, 0.063, 0.022, 0.17),
		...trackingArray(0.26, -0.685, 0.059, 0.046),
		...cooler(0.24, -0.548, 0.059, 0.035, 0.141),
		...cooler(0.27, -0.59, 0.059, 0.014, 0.072),
		block('windows', [0.182, -0.522, 0.068], [0.005, 0.47, 0.009], ports),
		...cooler(0.149, -0.648, mid, 0.03, 0.136),
		...radar(0.148, -0.575, mid, 0.014),
		...trackingArray(0.144, -0.417, mid, 0.029)
	];
	for (let i = 0; i < 6; i++) {
		const y = -0.719 + i * 0.072;
		const x = spearEdge(y) - 0.092;
		parts.push(
			block('hull', [x, y, 0.061], [0.017, 0.049, 0.017], { ...MIRROR, front: [0.46, 0.8] }),
			block('windows', [x, y, 0.07], [0.006, 0.032, 0.003], ports),
			block('plating', [x - 0.007, y - 0.014, 0.07], [0.021, 0.012, 0.006], fine)
		);
	}
	return parts;
}

function propulsion(engine: number) {
	const main = drive(engine, [
		[0, -0.93, -0.02, 0.075],
		[0.2, -0.92, -0.02, 0.075],
		[0.34, -0.9, -0.035, 0.04]
	]);
	const segments = engine === 4 ? 24 : 48;
	for (const disc of main.engines) disc.segments = segments;
	for (const part of main.nozzles) {
		if (!('size' in part) || !part.round) continue;
		part.segments = segments;
		if (!part.hollow) continue;
		part.surface = 'bell';
		if (engine !== 0) continue;
		// The lip projects past the engine block, exposing the cooling hoops from overhead.
		const [x, y, z] = part.at;
		const [diameter, length] = part.size;
		for (const [at, r, w, color] of [
			[0.056, 0.994, 0.078, 'hull'],
			[0.31, 0.897, 0.042, 'plating'],
			[0.66, 0.763, 0.08, 'faction']
		] as const) {
			main.nozzles.push({
				color,
				ring: (diameter * r) / 2,
				at: [x, y + length * (at - 0.5), z],
				tube: [diameter * 0.038, length * w],
				mirror: part.mirror,
				closeUp: true
			});
		}
	}
	return main;
}

export const SPEARHEAD: ShipDesign = {
	id: 'spearhead',
	name: 'Spearhead',
	maker: 'corran',
	tier: 7,
	description:
		'A flying arrowhead with a hangar down its back. It carries more fighters than some systems have pilots.',
	model: {
		finish: 4,
		colors: {
			hull: [0.47, 0.48, 0.49],
			plating: [0.084, 0.098, 0.128],
			nozzles: [0.028, 0.033, 0.044]
		},
		details: {
			engine: engineType('Bells'),
			spine: { label: 'Spine height', min: 0.5, max: 1.6, step: 0.05, start: 1 },
			tower: { label: 'Bridge height', min: 0.5, max: 1.8, step: 0.05, start: 1 },
			doors: { label: 'Hangar door length', min: 0.4, max: 1, step: 0.05, start: 1 }
		},
		build: ({ engine, spine, tower, doors }) => {
			const rise = 0.03 * spine;
			const top = 0.05 + rise * 2;

			const slowing = retroDrive([
				[0.05, 0.86, -0.055, 0.005],
				...[0.6, 0.35, 0.1, -0.15, -0.4, -0.62].map(
					(y): [number, number, number, number, boolean] => [
						spearEdge(y) - 0.012,
						y,
						-0.065,
						0.006,
						true
					]
				)
			]);

			const main = propulsion(engine);
			return {
				parts: [
					...hull(),
					...slipways(doors),
					...prow(),
					...spineDeck(rise),
					...citadel(top, tower),
					...engineering(0.05 + rise),
					...main.nozzles,
					...slowing.nozzles
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: [
						...pair(0.03, 0.9, 0.03),
						...pair(0.06, 0.8, 0.03),
						...pair(0.09, 0.7, 0.03),
						...pair(0.12, 0.6, 0.03),
						...pair(0.15, 0.5, 0.03),
						...pair(0.18, 0.4, 0.03)
					],
					turrets: [
						...batteries.flatMap((y) => pair(spearEdge(y) - 0.05, y, 0.05)),
						...pair(0.16, -0.5, 0.05 + rise),
						...pair(0.16, -0.3, 0.05 + rise),
						...pair(0.09, -0.55, top),
						...pair(0.09, -0.4, top),
						...pair(0.3, -0.8, 0.06),
						[0, 0.4, 0.05],
						[0, -0.2, top]
					]
				}
			};
		}
	}
};
