import type {
	Hardpoint,
	ModelPart,
	ShipEngine,
	ShipShape
} from '$lib/types/orbitalVelocity';
import { block, plate, slab, lathe, retroDrive, MIRROR, pair, type ShipDesign } from './shipParts';
import { beam, sheet, type Point, type Paint } from './solidParts';
import { design } from './sund';

type Span = [number, number];
type Jets = Parameters<typeof retroDrive>[0];

/** The flight deck's top. Everything on it stands on this. */
const DECK = 0.104;
/** Where each launch deck starts and ends along the ship, bow first. */
const LAUNCH_DECKS: Span[] = [
	[0.385, 0.215],
	[0.155, -0.015],
	[-0.075, -0.245],
	[-0.305, -0.475]
];
/** Launch lanes run from the feed line out to the deck edge. */
const LANE_FROM = 0.236;
const EDGE = 0.448;
const LANE_PITCH = 0.013;
/** The citadel amidships, from its forward end to its after one, and the top of its gun deck. */
const CITADEL: Span = [0.395, -0.075];
const GUN_DECK = DECK + 0.052;
/**
 * The broadside: two pairs of artillery turrets, back to back across the middle line and trained
 * out over the launch decks. Each is `BATTERY_OUT` from the middle, at these places along the ship.
 */
const BATTERIES = [0.285, 0.035];
const BATTERY_OUT = 0.088;
const BATTERY_HIGH = DECK + 0.075;
const ARTILLERY = 0.11;
const ARTILLERY_ARC = 0.75;
/** Where the stern ends and the drive bells begin. */
const STERN = -0.905;
/** Each drive bell: how far out, how high and how big. */
const DRIVES: [number, number, number][] = [
	[0, 0, 0.06],
	[0.135, 0, 0.046],
	[0.224, 0.026, 0.021],
	[0.224, -0.03, 0.021]
];
const JET = 0.0055;

const carrier = design(
	'breakwater',
	'Breakwater',
	6,
	'Bastion’s fleet carrier, with launch lanes down both sides, drone works at both ends of its spine and an island crowded with radar to keep track of the traffic. Its middle is a citadel for four artillery turrets, two to a side, that reach across most of a system.\n\nNo other hull carries guns this size. A broadside shoves the ship that fires it sideways, and anything lighter than a Breakwater is pushed off its course, or turned right around. Here the two guns of a pair are braced back to back on one frame through the keel, and rows of small thrusters along the deck edge push against each salvo. The turrets only turn a little way, so the whole ship has to come about to bring them to bear.',
	'Slots',
	({ parts, box, panel, link, battery, finish }, e) => {
		const turrets: Hardpoint['at'][] = [];
		const turning: NonNullable<ShipShape['turning']> = [];
		const sparks: Hardpoint['at'][] = [];
		/** Something that turns on the deck at `x` and `y`, and its twin on the other side turning the other way. */
		function turns(x: number, y: number, speed: number, make: (side: number) => ModelPart[]) {
			for (const side of x ? [1, -1] : [1])
				turning.push({ parts: make(side), at: [x * side, y], speed: speed * side });
		}
		/** A row of indicator lamps `across` the ship or along it, each going on and off at its own pace. */
		function blips(x: number, y: number, z: number, count: number, across = true, gap = 0.0034) {
			for (let i = 0; i < count; i++) {
				const d = (i - (count - 1) / 2) * gap;
				fine(
					block(
						i % 3 ? 'windows' : 'accent',
						across ? [x + d, y, z] : [x, y + d, z],
						[0.0018, 0.0018, 0.0018],
						{ light: 'blips' }
					),
					x
				);
			}
		}
		const fine = (part: ModelPart, x: number) => {
			part.closeUp = true;
			if (x) part.mirror = true;
			parts.push(part);
		};
		/** A flat strip on a surface, from `x0` to `x1` across and `y0` to `y1` along. */
		function strip(
			color: Paint,
			[x0, x1]: Span,
			[y0, y1]: Span,
			z: number,
			lit?: 'steady' | 'blink'
		) {
			parts.push({
				color,
				mirror: x0 > 0,
				closeUp: true,
				light: lit,
				skin: [
					[
						[x0, y0, z],
						[x1, y0, z]
					],
					[
						[x0, y1, z],
						[x1, y1, z]
					]
				]
			});
		}
		function lamp(
			x: number,
			y: number,
			z: number,
			size = 0.002,
			lit: 'steady' | 'blink' = 'steady'
		) {
			fine(block('windows', [x, y, z], [size, size, size], { light: lit }), x);
		}
		const ring = (x: number, y: number, r: number, sides = 8, turn = 0.5): Span[] =>
			Array.from({ length: sides }, (_, i) => {
				const a = ((i + turn) * 2 * Math.PI) / sides;
				return [x + r * Math.cos(a), y + r * Math.sin(a)];
			});
		/** A point defense mount: a low drum with a turret seat on top. */
		function defense(x: number, y: number, z = DECK) {
			parts.push(
				plate('plating', ring(x, y, 0.012), [z - 0.002, z + 0.004], { mirror: !!x, top: 0.9 }),
				plate('nozzles', ring(x, y, 0.0085), [z + 0.004, z + 0.0055], {
					mirror: !!x,
					closeUp: true
				})
			);
			for (const k of [0, 2, 4, 6]) {
				const [a, b] = ring(x, y, 0.0115)[k];
				fine(block('trim', [a, b, z + 0.002], [0.0025, 0.0025, 0.004]), x);
			}
			turrets.push(...(x ? pair(x, y, z + 0.006) : [[0, y, z + 0.006] as Hardpoint['at']]));
		}
		/** A lattice radar tower with yards, an array and a warning light. */
		function radar(x: number, y: number, z: number, high: number, w = 0.005, face = 0) {
			const top = z + high;
			const legs = [
				[-1, -1],
				[1, -1],
				[1, 1],
				[-1, 1]
			].map(([i, j]): Point[] => [
				[x + i * w, y + j * w, z],
				[x + i * w * 0.35, y + j * w * 0.35, top]
			]);
			const more = { mirror: !!x, closeUp: true };
			for (const [a, b] of legs) parts.push(beam('trim', a, b, 0.0009, 0.0007, more));
			for (const level of [0.3, 0.6, 0.85]) {
				const s = w * (1 - level * 0.65);
				const h = z + high * level;
				const c: Point[] = [
					[x - s, y - s, h],
					[x + s, y - s, h],
					[x + s, y + s, h],
					[x - s, y + s, h]
				];
				for (let i = 0; i < 4; i++)
					parts.push(beam('trim', c[i], c[(i + 1) % 4], 0.0006, 0.0006, more));
			}
			fine(block('plating', [x, y, top - high * 0.12], [w * 1.6, w * 1.6, 0.003]), x);
			fine(block('trim', [x, y, top - high * 0.05], [w * 5, 0.0012, 0.0012]), x);
			fine(block('trim', [x, y, top - high * 0.3], [w * 3.6, 0.0012, 0.0012]), x);
			// The search array leans back a little, and starts out turned to `face`. Taller towers turn slower.
			turns(x, y, 0.9 - high * 3.5, (side) => {
				const [c, s] = [Math.cos(face * side), Math.sin(face * side)];
				const across = (u: number, v: number, h: number): Point => [
					x * side + u * c - v * s,
					y + u * s + v * c,
					top + h
				];
				return [
					sheet(
						'plating',
						[
							across(-w * 2.2, 0, 0.001),
							across(w * 2.2, 0, 0.001),
							across(w * 2.2, -0.0025, 0.009),
							across(-w * 2.2, -0.0025, 0.009)
						],
						0.0012,
						{ closeUp: true }
					)
				];
			});
			lamp(x, y, top + 0.011, 0.0022, 'blink');
		}
		/** A radar dome on a short tower. */
		function radome(x: number, y: number, z: number, r: number, stand = 0.012) {
			parts.push(
				block('plating', [x, y, z + stand / 2], [r * 0.7, r * 0.7, stand], {
					round: true,
					mirror: !!x
				}),
				lathe(
					'trim',
					[x, z + stand + r * 0.8],
					Array.from({ length: 9 }, (_, i): Span => {
						const a = Math.PI * (1 - i / 8);
						return [y + r * Math.cos(a), Math.max(0.0008, r * Math.sin(a))];
					}),
					{ mirror: !!x }
				)
			);
			fine(
				block('plating', [x, y, z + stand + r * 0.1], [r * 1.3, r * 1.3, 0.003], { round: true }),
				x
			);
		}
		/** A drone works: a long hall with a sawtooth roof of north lights, stacks and a lit floor line. */
		function works(x: number, [y1, y0]: Span, w: number, high = 0.026) {
			const l = y1 - y0,
				y = (y0 + y1) / 2,
				z = DECK + high;
			parts.push(
				block('hull', [x, y, DECK + high / 2], [w, l, high], { mirror: !!x, bevel: 0.002 }),
				block('plating', [x, y, DECK + 0.002], [w + 0.006, l + 0.006, 0.004], { mirror: !!x })
			);
			fine(
				block('windows', [x + w / 2, y, DECK + high * 0.55], [0.001, l * 0.94, high * 0.45], {
					surface: 'ports'
				}),
				x
			);
			fine(
				block('windows', [x - w / 2, y, DECK + high * 0.55], [0.001, l * 0.94, high * 0.45], {
					surface: 'ports'
				}),
				x
			);
			const tooth = 0.011;
			const teeth = Math.floor((l - 0.008) / tooth);
			for (let i = 0; i < teeth; i++) {
				const a = y0 + 0.004 + i * tooth;
				fine(
					slab(
						'plating',
						[
							[a, z],
							[a + tooth, z],
							[a + tooth, z + 0.007]
						],
						x,
						w * 0.92
					),
					x
				);
				fine(
					block('glass', [x, a + tooth + 0.0004, z + 0.0034], [w * 0.9, 0.0008, 0.0056], {
						gloss: 1
					}),
					x
				);
				if (i % 2 === 0)
					fine(
						block('windows', [x, a + tooth + 0.0009, z + 0.0012], [w * 0.84, 0.0006, 0.0012], {
							light: 'steady'
						}),
						x
					);
				// A welder at work under some of the north lights.
				else if (i % 3 === 0)
					fine(
						block(
							'windows',
							[x + w * (0.3 - (i % 4) * 0.2), a + tooth + 0.0009, z + 0.0012],
							[w * 0.14, 0.0008, 0.0016],
							{ light: 'arc' }
						),
						x
					);
			}
			for (const [dx, dy] of [
				[w * 0.3, l * 0.42],
				[-w * 0.3, l * 0.42]
			]) {
				fine(
					block('plating', [x + dx, y + dy, z + 0.01], [0.007, 0.007, 0.02], { round: true }),
					x
				);
				fine(
					block('nozzles', [x + dx, y + dy, z + 0.021], [0.0072, 0.0072, 0.003], {
						round: true,
						hollow: 0.7,
						open: 'front'
					}),
					x
				);
			}
		}
		/** An octagonal lift with a striped collar. */
		function lift(x: number, y: number, r: number) {
			parts.push(
				plate('plating', ring(x, y, r * 1.25), [DECK - 0.002, DECK + 0.002], { mirror: !!x }),
				plate('nozzles', ring(x, y, r), [DECK + 0.002, DECK + 0.0028], {
					mirror: !!x,
					closeUp: true
				})
			);
			for (let k = 0; k < 8; k++) {
				const [a, b] = ring(x, y, r * 1.13)[k];
				fine(block(k % 2 ? 'accent' : 'trim', [a, b, DECK + 0.0026], [0.003, 0.003, 0.001]), x);
			}
			strip('trim', [x - r * 0.7, x + r * 0.7], [y - 0.0006, y + 0.0006], DECK + 0.003);
		}

		// The lower hull, from the armored keel to the underside of the flight deck.
		const footprint: Span[] = [
			[0.214, 0.981],
			[0.351, 0.532],
			[0.355, -0.575],
			[0.261, -0.892]
		];
		const section = (w: number, l: number, z: number): Point[] =>
			[
				...footprint,
				...footprint
					.slice()
					.reverse()
					.map(([x, y]): Span => [-x, y])
			].map(([x, y]) => [x * w, y * l, z]);
		for (const [w, l, z, W, L, Z, c] of [
			[0.24, 0.71, -0.231, 0.46, 0.81, -0.17, 'hull'],
			[0.46, 0.81, -0.17, 0.54, 0.85, -0.149, 'nozzles'],
			[0.54, 0.85, -0.149, 0.98, 0.988, -0.012, 'plating'],
			[0.98, 0.988, -0.012, 1, 1, 0.063, 'hull']
		] as const)
			parts.push({ color: c, low: section(w, l, z), high: section(W, L, Z) });
		for (let i = 0; i < 14; i++) {
			const y = 0.56 - i * 0.085;
			box('nozzles', 0, y, -0.234, 0.124, 0.06, 0.012);
			for (let j = -2; j <= 2; j++)
				box('plating', 0, y + j * 0.01, -0.242, 0.109, 0.004, 0.005, 0, true);
			box('trim', 0.071, y, -0.238, 0.004, 0.05, 0.005, 0, true);
		}
		// Hangar mouths in rows along the hull under the overhang.
		for (let i = 0; i < 52; i++) {
			const y = 0.515 - i * 0.0205;
			for (const z of [0.012, 0.038]) {
				box('nozzles', 0.355, y, z, 0.004, 0.014, 0.014, 0, true);
				box('windows', 0.357, y, z + 0.0075, 0.002, 0.014, 0.0015, 0, true);
			}
		}
		const rim: Span[] = [
			[0, 0.99],
			[0.259, 0.99],
			[0.448, 0.535],
			[0.448, -0.56],
			[0.312, -0.91],
			[0, -0.91]
		];
		panel('nozzles', rim, 0.046, 0.081);
		panel('hull', rim, 0.08, DECK, 0.994);
		for (let i = 0; i < 11; i++) {
			const y = 0.52 - i * 0.104;
			link([0.43, y, 0.05], [0.356, y - 0.052, -0.01], 0.008, 'trim');
			link([0.356, y - 0.052, -0.01], [0.43, y - 0.104, 0.05], 0.007, 'hull');
		}

		// The armored foredeck around the two forward turrets.
		const bow: Span[] = [
			[0, 0.975],
			[0.25, 0.975],
			[0.425, 0.56],
			[0, 0.56]
		];
		panel('plating', bow, DECK, DECK + 0.008, 0.99);
		panel(
			'hull',
			[
				[0, 0.95],
				[0.11, 0.95],
				[0.13, 0.58],
				[0, 0.58]
			],
			DECK + 0.008,
			DECK + 0.022,
			0.95
		);
		// A wave wall across the foredeck, and behind it rows of launch cells under armored hatches.
		parts.push(
			beam('plating', [0, 0.925, DECK + 0.03], [0.108, 0.8, DECK + 0.03], 0.004, 0.004, MIRROR, 2.6)
		);
		for (let i = 0; i < 9; i++) {
			const y = 0.84 - i * 0.026;
			for (const x of [0.014, 0.04, 0.066, 0.092]) {
				if (x > 0.02 + (0.925 - y) * 0.86) continue;
				box('nozzles', x, y, DECK + 0.023, 0.021, 0.021, 0.003, 0, true);
				box('plating', x, y, DECK + 0.0252, 0.017, 0.017, 0.002, 0.003, true);
				box('trim', x, y + 0.0092, DECK + 0.0258, 0.012, 0.0014, 0.0014, 0, true);
			}
			if (i % 3 === 1) blips(0.112, y, DECK + 0.0232, 4, false);
		}
		// The forward fire control tower, with its directors and search arrays.
		parts.push(
			block('hull', [0, 0.585, DECK + 0.04], [0.06, 0.03, 0.036], { bevel: 0.004 }),
			block('plating', [0, 0.585, DECK + 0.064], [0.044, 0.022, 0.014], { bevel: 0.003 })
		);
		fine(
			block('windows', [0, 0.6, DECK + 0.048], [0.05, 0.001, 0.012], {
				surface: 'ports'
			}),
			0
		);
		radar(0, 0.582, DECK + 0.071, 0.07, 0.006);
		for (const x of [0.02]) {
			fine(block('plating', [x, 0.596, DECK + 0.075], [0.008, 0.012, 0.006], { round: true }), x);
			fine(
				block('windows', [x, 0.603, DECK + 0.075], [0.004, 0.001, 0.002], { light: 'steady' }),
				x
			);
		}
		// The two forward guns sit low in the bow face.
		battery(0.135, 0.999, 0.067, 0.008);
		for (const [x, y] of [
			[0.27, 0.93],
			[0.31, 0.83],
			[0.35, 0.735],
			[0.385, 0.65],
			[0.405, 0.585],
			[0.19, 0.93]
		])
			defense(x, y, DECK + 0.008);
		radar(0.3, 0.75, DECK + 0.008, 0.045, 0.004, 0.4);

		// The citadel: sloped armor around a gun deck, with the four barbettes standing out of it.
		const [front, back] = CITADEL;
		const walls = (w: number, inset: number, cut: number): Span[] => [
			[0, front - inset],
			[w - cut, front - inset],
			[w, front - inset - cut],
			[w, back + inset + cut],
			[w - cut, back + inset],
			[0, back + inset]
		];
		panel('hull', walls(0.186, 0, 0.036), DECK, DECK + 0.03, 0.95);
		panel('plating', walls(0.178, 0.008, 0.03), DECK + 0.03, GUN_DECK, 0.97);
		panel('nozzles', walls(0.172, 0.014, 0.028), GUN_DECK, GUN_DECK + 0.0012);
		for (let y = back + 0.05; y < front - 0.04; y += 0.03) {
			box('plating', 0.185, y, DECK + 0.015, 0.004, 0.024, 0.02, 0.001, true);
			box('windows', 0.1875, y, DECK + 0.024, 0.001, 0.016, 0.0016, 0, true);
		}
		for (const y of BATTERIES) {
			const [x, z] = [BATTERY_OUT, BATTERY_HIGH];
			parts.push(
				plate('nozzles', ring(x, y, 0.091, 16), [GUN_DECK, z - 0.012], MIRROR),
				plate('plating', ring(x, y, 0.087, 16), [z - 0.012, z - 0.002], { ...MIRROR, top: 0.96 }),
				plate('trim', ring(x, y, 0.082, 16), [z - 0.002, z], { ...MIRROR, closeUp: true })
			);
			for (const [a, b] of ring(x, y, 0.09, 16))
				if (a > 0.03) fine(block('trim', [a, b, z - 0.008], [0.004, 0.004, 0.008]), a);
			// The recoil frame: a ram across the ship ahead of and behind each pair, which the two
			// guns push against from opposite sides, and struts carrying the rest out to the deck.
			for (const end of [-0.098, 0.098]) {
				const at = y + end;
				parts.push(
					beam('plating', [-0.166, at, GUN_DECK + 0.01], [0.166, at, GUN_DECK + 0.01], 0.008),
					block('nozzles', [0, at, GUN_DECK + 0.01], [0.05, 0.022, 0.022], { bevel: 0.004 })
				);
				for (const out of [0.05, 0.095, 0.14])
					fine(block('hull', [out, at, GUN_DECK + 0.01], [0.006, 0.02, 0.02], { bevel: 0.003 }), 1);
				link([0.164, at, GUN_DECK + 0.006], [0.192, at, DECK + 0.002], 0.006, 'hull');
				lamp(0.166, at, GUN_DECK + 0.02, 0.002, 'blink');
			}
			// Shell hoists beside each barbette, under striped hatches.
			for (const along of [-0.05, 0.05]) {
				box('plating', 0.02, y + along, GUN_DECK + 0.003, 0.02, 0.026, 0.006, 0.002, true);
				box('accent', 0.02, y + along, GUN_DECK + 0.0064, 0.014, 0.003, 0.001, 0, true);
			}
		}
		// The gun director between the pairs, with a rangefinder arm out to each side.
		const director = (BATTERIES[0] + BATTERIES[1]) / 2;
		parts.push(
			block('hull', [0, director, GUN_DECK + 0.03], [0.056, 0.044, 0.06], { bevel: 0.005 }),
			block('plating', [0, director, GUN_DECK + 0.068], [0.04, 0.032, 0.016], { bevel: 0.004 }),
			block('plating', [0, director, GUN_DECK + 0.082], [0.2, 0.011, 0.011], { bevel: 0.003 })
		);
		fine(block('trim', [0.1, director, GUN_DECK + 0.082], [0.006, 0.015, 0.015], { bevel: 0.003 }), 1);
		fine(
			block('windows', [0.1035, director, GUN_DECK + 0.082], [0.001, 0.008, 0.008], {
				light: 'steady'
			}),
			1
		);
		for (const [face, wide] of [
			[0.0225, 0.05],
			[-0.0225, 0.05]
		]) {
			fine(
				block('windows', [0, director + face, GUN_DECK + 0.04], [wide, 0.001, 0.01], {
					surface: 'ports'
				}),
				0
			);
			for (const z of [0.016, 0.021, 0.026]) blips(0, director + face * 1.03, GUN_DECK + z, 12);
		}
		for (const z of [0.018, 0.026, 0.034, 0.042]) blips(0.0287, director, GUN_DECK + z, 9, false);
		turns(0, director, 0.7, () => [
			block('plating', [0, director, GUN_DECK + 0.094], [0.01, 0.01, 0.014], { round: true }),
			block('plating', [0, director, GUN_DECK + 0.108], [0.072, 0.005, 0.014], { bevel: 0.0015 }),
			block('trim', [0, director + 0.003, GUN_DECK + 0.108], [0.068, 0.001, 0.011], {
				surface: 'radiator',
				closeUp: true
			})
		]);

		// Launch decks: lanes running out to the deck edge, fed by the drone works inboard.
		for (const [front, back] of LAUNCH_DECKS) {
			const lanes = Math.floor((front - back) / LANE_PITCH);
			panel(
				'plating',
				[
					[0.196, front],
					[EDGE - 0.002, front],
					[EDGE - 0.002, back],
					[0.196, back]
				],
				DECK,
				DECK + 0.005
			);
			const z = DECK + 0.0052;
			// The feed line, with a crossing for each lane.
			strip('nozzles', [0.2, 0.226], [back + 0.003, front - 0.003], z);
			strip('trim', [0.207, 0.209], [back + 0.004, front - 0.004], z + 0.0006);
			strip('trim', [0.217, 0.219], [back + 0.004, front - 0.004], z + 0.0006);
			for (let i = 0; i < lanes; i++) {
				const y = back + LANE_PITCH * (i + 0.5) + (front - back - lanes * LANE_PITCH) / 2;
				strip('nozzles', [LANE_FROM, EDGE - 0.004], [y - 0.0042, y + 0.0042], z);
				strip('trim', [LANE_FROM, EDGE - 0.004], [y - 0.0036, y - 0.0028], z + 0.0006);
				strip('trim', [LANE_FROM, EDGE - 0.004], [y + 0.0028, y + 0.0036], z + 0.0006);
				strip('plating', [0.209, LANE_FROM], [y - 0.002, y + 0.002], z + 0.0009);
				for (let j = 0; j < 8; j++) {
					const x = LANE_FROM + 0.03 + j * 0.022;
					strip('windows', [x, x + 0.006], [y - 0.0006, y + 0.0006], z + 0.0012, 'steady');
				}
				// The cradle waits at the inboard end behind its blast shield.
				fine(block('accent', [LANE_FROM + 0.009, y, z + 0.0012], [0.008, 0.0048, 0.0024]), 1);
				fine(
					block('plating', [LANE_FROM + 0.002, y, z + 0.003], [0.0016, 0.0078, 0.006], {
						front: [1, 0.4]
					}),
					1
				);
				box('nozzles', EDGE + 0.0004, y, DECK - 0.018, 0.002, 0.0084, 0.022, 0, true);
				box('windows', EDGE + 0.0008, y, DECK - 0.0065, 0.0014, 0.0084, 0.0012, 0, true);
				lamp(EDGE - 0.006, y + 0.0036, z + 0.0008, 0.0012);
			}
			// Flight control for the deck, looking out over its lanes.
			const at = front - 0.016;
			parts.push(
				block('plating', [0.205, at, DECK + 0.02], [0.022, 0.02, 0.03], { ...MIRROR, bevel: 0.002 })
			);
			fine(block('glass', [0.205, at, DECK + 0.03], [0.0236, 0.0216, 0.008], { gloss: 1 }), 1);
			fine(
				block('windows', [0.205, at, DECK + 0.016], [0.0234, 0.0214, 0.012], {
					surface: 'ports'
				}),
				1
			);
			fine(block('hull', [0.205, at, DECK + 0.0365], [0.026, 0.024, 0.003]), 1);
			radar(0.205, at, DECK + 0.038, 0.03, 0.0025, 0.2);
		}
		// Between the launch decks: point defense, and radar towers for the traffic.
		for (let k = 0; k < LAUNCH_DECKS.length - 1; k++) {
			const y = (LAUNCH_DECKS[k][1] + LAUNCH_DECKS[k + 1][0]) / 2;
			defense(0.27, y);
			defense(0.42, y);
			radar(0.345, y, DECK, 0.055, 0.0045, k * 0.5);
			strip('accent', [0.2, EDGE - 0.004], [y - 0.0008, y + 0.0008], DECK + 0.0006);
		}
		defense(0.3, -0.515);
		defense(0.42, -0.52);

		// The drone works along the spine, each one beside the feed lines it supplies.
		works(0.07, [0.52, 0.4], 0.05);
		works(0.15, [0.52, 0.4], 0.06, 0.03);
		for (const span of [
			[-0.09, -0.2],
			[-0.215, -0.36],
			[-0.375, -0.52]
		] as Span[])
			works(0.155, span, 0.05, 0.028);
		// Gantries over the works carry finished frames to the feed lines.
		for (const y of [0.53, -0.21, -0.37]) {
			const inner = y > 0 ? 0.04 : 0.118;
			const hoist = y > 0 ? 0.12 : 0.155;
			for (const x of [inner, 0.188]) {
				parts.push(
					beam('trim', [x, y, DECK], [x, y, DECK + 0.042], 0.0016, 0.0016, {
						mirror: true,
						closeUp: true
					})
				);
			}
			parts.push(
				beam('trim', [inner, y, DECK + 0.042], [0.188, y, DECK + 0.042], 0.0018, 0.0018, {
					mirror: true,
					closeUp: true
				})
			);
			fine(block('accent', [hoist, y, DECK + 0.039], [0.012, 0.006, 0.004]), 1);
			fine(
				block('windows', [hoist, y, DECK + 0.0355], [0.004, 0.004, 0.002], { light: 'arc' }),
				1
			);
			sparks.push([hoist, y, DECK + 0.034], [-hoist, y, DECK + 0.034]);
		}
		// The spine itself: a service trench between the works.
		strip('nozzles', [-0.03, 0.03], [0.4, 0.53], DECK + 0.0006);
		for (let i = 0; i < 4; i++) {
			const y = 0.515 - i * 0.03;
			box('plating', 0, y, DECK + 0.004, 0.036, 0.022, 0.008, 0.002, true);
			box('trim', 0.012, y, DECK + 0.0085, 0.003, 0.018, 0.0015, 0, true);
			lamp(0, y + 0.013, DECK + 0.001, 0.0016);
		}

		// The island: five tiers of offices, flight control and fleet command under the main masts.
		const tiers: [number, Span, number, Paint][] = [
			[0.105, [-0.15, -0.52], 0.056, 'hull'],
			[0.084, [-0.19, -0.49], 0.063, 'plating'],
			[0.064, [-0.23, -0.45], 0.063, 'hull'],
			[0.046, [-0.265, -0.415], 0.056, 'plating'],
			[0.032, [-0.295, -0.382], 0.04, 'hull']
		];
		const floorOf = (n: number) => DECK + tiers.slice(0, n).reduce((sum, [, , h]) => sum + h, 0);
		/** A tier's outline, with its front corners cut back further than its rear ones. */
		const outline = (w: number, front: number, back: number, grow = 0): Span[] => {
			const cut = w * 0.35;
			const [W, F, B] = [w + grow, front + grow, back - grow];
			return [
				[W - cut, F],
				[W, F - cut],
				[W, B + cut * 0.5],
				[W - cut * 0.5, B],
				[-W + cut * 0.5, B],
				[-W, B + cut * 0.5],
				[-W, F - cut],
				[-W + cut, F]
			];
		};
		for (const [n, [w, [front, back], h, c]] of tiers.entries()) {
			const z = floorOf(n);
			parts.push(plate(c, outline(w, front, back), [z, z + h]));
			// One row of windows for each deck of the tier.
			for (let fz = z + 0.004; fz < z + h - 0.004; fz += 0.007) {
				fine(
					block(
						'windows',
						[w + 0.0004, (front + back) / 2, fz],
						[0.001, (front - back) * 0.7, 0.0022],
						{
							surface: 'ports'
						}
					),
					1
				);
				fine(
					block('windows', [0, front + 0.0004, fz], [w * 1.2, 0.001, 0.0022], { surface: 'ports' }),
					0
				);
			}
			strip('trim', [-w + 0.006, w - 0.006], [back + 0.006, back + 0.008], z + h + 0.0006);
			// Status boards along each roof's edge.
			if (n < 4) blips(w - 0.007, (front + back) / 2, z + h + 0.001, 6 + n * 2, false);
		}
		// Fleet command's wraparound glass.
		const [cw, [cf, cb], ch] = tiers[4];
		const cz = floorOf(4);
		parts.push(
			plate('glass', outline(cw, cf, cb, 0.0008), [cz + ch * 0.4, cz + ch * 0.78], {
				gloss: 1,
				closeUp: true
			})
		);
		// Phased array faces on the cut corners of the middle tiers, leaning back.
		for (let n = 1; n <= 3; n++) {
			const [w, [front, back], h] = tiers[n];
			const z = floorOf(n);
			const cut = w * 0.35;
			const [low, high] = [z + h * 0.15, z + h * 0.9];
			const face = (a: Span, b: Span, lean: number): Point[] => {
				const out = [a[1] - b[1], b[0] - a[0]];
				const length = Math.hypot(out[0], out[1]);
				const off = (k: number): Span => [(out[0] / length) * k, (out[1] / length) * k];
				const [p, q] = [off(0.0025), off(0.0025 - lean)];
				return [
					[a[0] + p[0], a[1] + p[1], low],
					[b[0] + p[0], b[1] + p[1], low],
					[b[0] + q[0], b[1] + q[1], high],
					[a[0] + q[0], a[1] + q[1], high]
				];
			};
			parts.push(
				sheet(
					'plating',
					face([w - cut * 0.85, front], [w, front - cut * 0.85], 0.004),
					0.002,
					MIRROR
				),
				sheet('plating', face([w, back + cut * 0.5], [w - cut * 0.5, back], 0.003), 0.002, MIRROR)
			);
		}
		const roof = cz + ch;
		radar(0, -0.338, roof, 0.17, 0.009);
		radar(0.02, -0.37, roof, 0.1, 0.004, 0.6);
		radar(0.035, -0.275, floorOf(4), 0.08, 0.004, -0.4);
		radar(0.05, -0.43, floorOf(3), 0.09, 0.0045, 0.9);
		radar(0.068, -0.215, floorOf(2), 0.07, 0.004, -0.2);
		radar(0.088, -0.17, floorOf(1), 0.05, 0.004, 0.3);
		// The long-range air search array turns on a pedestal behind the masts.
		const search = floorOf(4);
		parts.push(block('plating', [0, -0.4, search + 0.008], [0.012, 0.012, 0.016], { round: true }));
		turns(0, -0.4, 0.45, () => [
			block('plating', [0, -0.4, search + 0.022], [0.09, 0.006, 0.016], { bevel: 0.002 }),
			block('trim', [0, -0.397, search + 0.022], [0.086, 0.001, 0.012], {
				surface: 'radiator',
				closeUp: true
			})
		]);
		radome(0.03, -0.436, floorOf(3), 0.009);
		// Dish antennas on the second tier's corners.
		for (const [y, toward] of [
			[-0.21, 1],
			[-0.47, -1]
		] as const) {
			const [x, z, r] = [0.062, floorOf(2), 0.012];
			parts.push(
				lathe(
					'trim',
					[x, z + r],
					toward > 0
						? [
								[y, 0.002],
								[y + 0.006, r]
							]
						: [
								[y - 0.006, r],
								[y, 0.002]
							],
					{ mirror: true, closeUp: true }
				)
			);
			fine(block('plating', [x, y, z + r / 2], [0.003, 0.003, r]), x);
		}
		// Whip antennas along the lower roofs.
		for (const [y, z] of [
			[-0.25, floorOf(1)],
			[-0.32, floorOf(1)],
			[-0.39, floorOf(1)],
			[-0.28, floorOf(2)],
			[-0.37, floorOf(2)]
		])
			for (let i = 0; i < 4; i++) {
				const x = (z > floorOf(1) ? 0.074 : 0.095) + (i % 2) * 0.004;
				const at = y + i * 0.008;
				parts.push(
					beam('trim', [x, at, z], [x, at, z + 0.018 + (i % 3) * 0.008], 0.0006, 0.0003, {
						mirror: true,
						closeUp: true
					})
				);
			}
		defense(0.07, -0.17, floorOf(1));
		defense(0.07, -0.505, floorOf(1));
		defense(0.19, 0.535);
		defense(0.06, -0.112);
		radome(0.215, -0.5, DECK, 0.012, 0.02);
		radome(0.22, 0.7, DECK + 0.008, 0.012, 0.016);
		radome(0.27, -0.86, DECK, 0.011, 0.016);

		// Drone cells in the bow and stern quarters, in blocks of four by four with walkways between.
		const keepClear: [number, number, number][] = [
			[0.22, 0.7, 0.022],
			[0.3, 0.75, 0.018],
			[0.27, 0.93, 0.02],
			[0.31, 0.83, 0.02],
			[0.35, 0.735, 0.02],
			[0.385, 0.65, 0.02],
			[0.405, 0.585, 0.02],
			[0.19, 0.93, 0.02],
			[0.37, -0.6, 0.02],
			[0.35, -0.68, 0.02],
			[0.33, -0.76, 0.02],
			[0.3, -0.84, 0.02],
			[0.3, -0.555, 0.018],
			[0.27, -0.86, 0.022]
		];
		function cells([x0, x1]: Span, [y0, y1]: Span, z: number, edge: (y: number) => number) {
			const pitch = 0.0105;
			for (let i = 0; x0 + i * pitch < x1; i++) {
				if (i % 5 === 4) continue;
				for (let j = 0; y0 + j * pitch < y1; j++) {
					if (j % 5 === 4) continue;
					const [x, y] = [x0 + i * pitch, y0 + j * pitch];
					if (x > edge(y) || keepClear.some(([a, b, r]) => Math.hypot(x - a, y - b) < r)) continue;
					strip('nozzles', [x - 0.0041, x + 0.0041], [y - 0.0041, y + 0.0041], z);
					strip('plating', [x - 0.0032, x + 0.0032], [y - 0.0006, y + 0.0006], z + 0.0005);
					if ((i * 7 + j * 3) % 4 === 0)
						strip(
							'windows',
							[x - 0.001, x + 0.001],
							[y + 0.0018, y + 0.0032],
							z + 0.0005,
							'steady'
						);
				}
			}
		}
		cells(
			[0.152, 0.42],
			[0.578, 0.96],
			DECK + 0.0086,
			(y) => 0.425 - ((y - 0.56) / 0.415) * 0.175 - 0.025
		);
		cells(
			[0.255, 0.44],
			[-0.858, -0.548],
			DECK + 0.0006,
			(y) => 0.448 - ((-0.56 - y) / 0.35) * 0.136 - 0.03
		);

		// The recovery deck at the stern: lit approach lanes into the hangars, and the lifts between them.
		for (const x of [0.1, 0.225]) {
			const w = 0.032;
			const tail = x > 0.2 ? -0.83 : -0.885;
			strip('nozzles', [x - w / 2, x + w / 2], [tail, -0.535], DECK + 0.0006);
			strip('trim', [x - w / 2, x - w / 2 + 0.0015], [tail, -0.535], DECK + 0.0011);
			strip('trim', [x + w / 2 - 0.0015, x + w / 2], [tail, -0.535], DECK + 0.0011);
			for (let y = tail + 0.006; y < -0.545; y += 0.016) {
				strip(
					'windows',
					[x - w / 2 + 0.002, x - w / 2 + 0.004],
					[y, y + 0.004],
					DECK + 0.0016,
					'steady'
				);
				strip(
					'windows',
					[x + w / 2 - 0.004, x + w / 2 - 0.002],
					[y, y + 0.004],
					DECK + 0.0016,
					'steady'
				);
				strip('windows', [x - 0.0008, x + 0.0008], [y + 0.004, y + 0.01], DECK + 0.0016, 'steady');
			}
			for (let i = 0; i < 4; i++) {
				const y = -0.62 - i * 0.03;
				strip('accent', [x - w / 2 + 0.003, x + w / 2 - 0.003], [y, y + 0.0012], DECK + 0.0016);
			}
			fine(block('nozzles', [x, -0.53, DECK + 0.012], [w, 0.006, 0.024], { bevel: 0.002 }), x);
			fine(
				block('windows', [x, -0.534, DECK + 0.025], [w * 1.05, 0.002, 0.002], { light: 'steady' }),
				x
			);
			for (let i = -2; i <= 2; i++)
				lamp(x + i * 0.005, tail - 0.004, DECK + 0.0015, 0.002, i ? 'steady' : 'blink');
		}
		for (const y of [-0.6, -0.69, -0.78]) lift(0, y, 0.022);
		for (const y of [-0.6, -0.7]) lift(0.162, y, 0.018);
		for (const [x, y] of [
			[0.37, -0.6],
			[0.35, -0.68],
			[0.33, -0.76],
			[0.3, -0.84],
			[0.16, -0.885],
			[0.04, -0.895]
		])
			defense(x, y);
		radar(0.3, -0.555, DECK, 0.05, 0.004, -0.5);
		radar(0.16, -0.8, DECK, 0.06, 0.0045, 0.3);
		radar(0, -0.86, DECK, 0.075, 0.005);

		const heavy = BATTERIES.flatMap((y) =>
			[1, -1].map((side) => ({
				at: [side * BATTERY_OUT, y, BATTERY_HIGH] as Point,
				facing: (side * Math.PI) / 2,
				size: ARTILLERY,
				arc: ARTILLERY_ARC,
				outfit: 'artillery-battery' as const
			}))
		);

		// The engine house: the drive bells stand in a row under an armored hood, with fins between them.
		panel(
			'plating',
			[
				[0, -0.85],
				[0.262, -0.85],
				[0.256, STERN],
				[0, STERN]
			],
			-0.07,
			0.075
		);
		panel(
			'hull',
			[
				[0, -0.9],
				[0.268, -0.9],
				[0.256, -0.932],
				[0, -0.94]
			],
			0.078,
			0.1,
			0.97
		);
		for (let i = 0; i < 9; i++) {
			const x = 0.014 + i * 0.027;
			box('nozzles', x, -0.919, 0.1012, 0.018, 0.028, 0.0016, 0, true);
			if (i % 2) lamp(x, -0.906, 0.1014, 0.0022);
		}
		for (const [x, long] of [
			[0.078, 0.07],
			[0.19, 0.05]
		]) {
			box('plating', x, STERN - long / 2, 0.004, 0.011, long, 0.146, 0.003);
			fine(
				block('windows', [x, STERN - long - 0.0006, 0.004], [0.004, 0.001, 0.1], { light: 'pulse' }),
				x
			);
		}
		const engines: ShipEngine[] = [];
		for (const [x, z, r] of DRIVES) {
			const round = { round: true, mirror: !!x, segments: 32 };
			const at = (back: number): Point => [x, STERN - r * back, z];
			parts.push(
				block('plating', at(0.2), [r * 2.25, r * 0.7, r * 2.25], round),
				block('trim', at(0.5), [r * 2.4, r * 0.14, r * 2.4], round),
				block('nozzles', at(0.95), [r * 2.6, r * 1.1, r * 2.6], {
					...round,
					front: [0.74, 0.74],
					hollow: 0.88,
					surface: 'bell'
				}),
				block('trim', at(0.85), [r * 0.26, r * 1.1, r * 0.26], { ...round, front: [3, 3] })
			);
			for (const [back, wide] of [
				[0.62, 2.02],
				[1.1, 2.36]
			])
				parts.push({
					color: 'plating',
					ring: (r * wide) / 2,
					at: at(back),
					tube: [r * 0.1, r * 0.09],
					mirror: !!x,
					closeUp: true
				});
			for (const side of x ? [-1, 1] : [1])
				engines.push({ at: [x * side, STERN - r * 0.85, z], radius: r * 0.98, segments: 32 });
		}

		// Many small thrusters rather than a few big ones: across the bow and down its shoulders for
		// slowing, and in pairs along the deck edge and the quarters for turning and for the guns' recoil.
		const jets: Jets = [];
		for (const x of [0.03, 0.075, 0.165, 0.2]) jets.push([x, 0.984, 0.026, JET]);
		for (let i = 0; i < 7; i++) {
			const t = 0.1 + i * 0.13;
			jets.push([0.256 + 0.189 * t, 0.992 - 0.455 * t, 0.063, JET]);
		}
		for (const y of [0.5, 0.2, -0.03, -0.26, -0.515])
			for (const d of [-0.012, 0.012]) jets.push([EDGE, y + d, 0.06, JET, true]);
		for (const t of [0.2, 0.5, 0.8])
			jets.push([EDGE - 0.136 * t, -0.56 - 0.35 * t, 0.06, JET, true]);

		const built = finish(e, [], jets, [0.444, 0.525, 0.098]);
		built.engines.push(...engines);
		return {
			...built,
			turning,
			sparks,
			panels: 3,
			hardpoints: { guns: built.hardpoints.guns, turrets, heavy, size: 0.009 }
		};
	},
	true
);

/** Its drive is its own, so there is no engine type to pick. */
export const BREAKWATER: ShipDesign = {
	...carrier,
	model: { ...carrier.model, details: {} }
};
