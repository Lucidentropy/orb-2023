import { drum, form, near } from './hullForms';
import { block, engineType, mast, MIRROR, type ShipDesign } from './shipParts';
import { yard } from './sund';

/** The core: a cone from the collar back, with an eight-sided section. Slices are y, half width, top, waist, underside, roundness. */
const CORE = [
	[0.862, 0.098, 0.098, 0, -0.098, 1],
	[0.84, 0.118, 0.118, 0, -0.118, 0.9],
	[0.8, 0.13, 0.13, 0, -0.13, 0.7],
	[0.72, 0.135, 0.135, 0, -0.135, 0.5],
	[-0.5, 0.2, 0.2, 0, -0.2, 0.5],
	[-0.6, 0.18, 0.18, 0, -0.18, 0.5]
];
/** The four lobes around the core, each ending in a drive. */
/** The pointed tip in front of the collar. */
const TIP: [number, number][] = [
	[1, 0.004],
	[0.97, 0.034],
	[0.92, 0.07],
	[0.87, 0.097],
	[0.858, 0.1]
];
const LOBE = 0.15;
const LOBE_PROFILE: [number, number][] = [
	[0.7, 0.008],
	[0.62, 0.06],
	[0.42, 0.1],
	[0.1, 0.13],
	[-0.4, 0.142],
	[-0.55, 0.135],
	[-0.62, 0.11]
];

export const high_water: ShipDesign = {
	id: 'high-water',
	name: 'High Water',
	maker: 'sund',
	tier: 3,
	special: true,
	description:
		'A ribbed ascent ferry with replaceable strap-on drives. Most spend retirement on short orbital crossings.',
	model: {
		colors: {
			hull: [0.88, 0.88, 0.86],
			trim: [0.68, 0.7, 0.72],
			plating: [0.3, 0.31, 0.33],
			nozzles: [0.03, 0.03, 0.035],
			glass: [0.03, 0.05, 0.07],
			crates: [0.95, 0.66, 0.08],
			otherCrates: [0.2, 0.21, 0.23],
			windows: [1, 0.84, 0.5]
		},
		details: { engine: engineType('Bells') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, station, battery, finish } = k;
			const core = form(CORE);
			parts.push(
				...core.body('plating'),
				...drum([0, 0], TIP).body('crates'),
				core.hoop('otherCrates', [0.745, 0.848], 0.006),
				core.hoop('plating', [0.72, 0.745], 0.008)
			);
			// A ring of small ports in the collar, for the crew of four.
			parts.push(...core.windows(8, [0.79, 0.81], [62, 118]));
			parts.push(...core.windows(6, [0.79, 0.81], [-24, 24], MIRROR));

			// Four lobes, fluted along their length, meeting in dark grooves.
			for (const [x, z] of [
				[LOBE * 0.7071, LOBE * 0.7071],
				[LOBE * 0.7071, -LOBE * 0.7071]
			]) {
				const lobe = drum([x, z], LOBE_PROFILE, 1, 0.92);
				const outward = Math.atan2(z, x) * (180 / Math.PI);
				parts.push(...lobe.body('hull', {}, MIRROR));
				for (const turn of [-60, -36, -12, 12, 36, 60])
					parts.push(
						lobe.plate('trim', [-0.52, 0.5], [outward + turn - 1.4, outward + turn + 1.4], 0.008, {
							...MIRROR,
							...near
						})
					);
				parts.push(
					lobe.hoop('plating', [-0.5, -0.47], 0.006, MIRROR),
					lobe.hoop('plating', [0.18, 0.2], 0.005, MIRROR),
					...lobe.louvre(4, [-0.44, -0.3], [outward - 14, outward + 14], MIRROR),
					lobe.plate('otherCrates', [-0.1, 0.06], [outward - 10, outward + 10], 0.01, MIRROR)
				);
			}
			// A hatch and a step on the flank.
			box('trim', 0.2, 0.25, 0, 0.012, 0.1, 0.08, 0.004);
			box('plating', 0.21, 0.25, 0.0, 0.006, 0.08, 0.06);

			// The engine bay: a dark ring around the four bells and the one in the middle.
			box('plating', 0, -0.6, 0, 0.36, 0.05, 0.36, 0.06);
			for (const [x, z] of [
				[LOBE * 0.7071, LOBE * 0.7071],
				[LOBE * 0.7071, -LOBE * 0.7071]
			])
				parts.push(
					block('trim', [x, -0.66, z], [0.13, 0.08, 0.13], { ...MIRROR, round: true }),
					block('plating', [x, -0.7, z], [0.15, 0.012, 0.15], { ...MIRROR, round: true })
				);
			parts.push(mast([0, 0.6, 0.13], 0.06));

			battery(0, 0.99, -0.02, 0.01);
			station(LOBE * 0.7071, 0.2, LOBE * 0.7071 + 0.13, 0.024);
			const bell = LOBE * 0.7071;
			return finish(
				engine,
				[
					[bell, -0.72, bell, 0.06],
					[bell, -0.72, -bell, 0.06],
					[0, -0.68, 0, 0.065]
				],
				[[0.1, 0.78, -0.05, 0.012]],
				[0.25, -0.4, 0]
			);
		}
	}
};
