import { design } from './catalogKit';
import { cockpit } from './catalogParts';
import { belly } from './kitParts';
import { tailFin } from './hullForms';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, mast } from './shipParts';

/** A cutter's hull: a fine, flared bow and a long straight run aft. */
const HULL: Station[] = [
	[0.99, 0.02, 0.02, -0.05, 0.4],
	[0.9, 0.075, 0.055, -0.085, 0.35],
	[0.72, 0.13, 0.09, -0.11, 0.3],
	[0.4, 0.165, 0.11, -0.12, 0.26],
	[-0.6, 0.17, 0.11, -0.12, 0.26],
	[-0.78, 0.15, 0.1, -0.11, 0.3],
	[-0.87, 0.115, 0.08, -0.085, 0.36]
];
/** The deckhouse behind the bridge. */
const HOUSE: Station[] = [
	[0.4, 0.07, 0.16, 0.1, 0.3],
	[0.32, 0.1, 0.18, 0.1, 0.25],
	[-0.2, 0.1, 0.18, 0.1, 0.25],
	[-0.3, 0.08, 0.16, 0.1, 0.3]
];
/** A boarding boat slung on each side. */
const BOAT: Station[] = [
	[-0.06, 0.02, 0.02, -0.02, 0.5],
	[-0.12, 0.04, 0.035, -0.035, 0.45],
	[-0.4, 0.04, 0.035, -0.035, 0.45],
	[-0.44, 0.03, 0.025, -0.025, 0.5]
];

export const bailiff = design(
	'bailiff',
	'Bailiff',
	'corran',
	3,
	'Slots',
	'The Crown Registry’s patrol cutter, for customs stops and traffic duty. It can outrun most freighters and outgun most of what it cannot outrun.',
	(k, e, length) => {
		const { parts, box, link, battery, station, finish } = k;
		const hull = prismHull(HULL);
		const house = prismHull(HOUSE);
		const boat = prismHull(BOAT, 0.215);
		parts.push(...hull.body('hull'), ...house.body('hull'), ...boat.body('trim'));

		// The bridge: three seats behind a wide band of glass, ahead of the deckhouse.
		parts.push(...cockpit(0.6, stationAt(HULL, 0.5)[2], length, { seats: 3 }));

		// The cutter's mark: a broad slanted stripe across the bow, in front of a thin one.
		for (const face of [2, 6, 1, 7]) {
			const top = face === 1 || face === 7;
			for (let i = 0; i < 6; i++) {
				const [l, r] = top ? [0, 1] : [i / 6, (i + 1) / 6];
				const shift = top ? 0.06 : (5 - i) * 0.012;
				parts.push(
					hull.panel('crates', [0.4 + shift, 0.5 + shift], face, [l, r], 0.004),
					hull.panel('faction', [0.34 + shift, 0.36 + shift], face, [l, r], 0.004)
				);
				if (top) break;
			}
		}
		// Hull plating, portholes for the crew and a rubbing strake along each side.
		for (const face of [2, 6])
			parts.push(
				...hull.windows(12, [-0.5, 0.26], face, [0.12, 0.32]),
				hull.panel('plating', [-0.84, 0.86], face, [0.5, 0.58], 0.008),
				hull.panel('plating', [-0.7, -0.52], face, [0.62, 0.92], 0.004),
				...hull.ribs('nozzles', 6, [-0.68, -0.54], face, [0.66, 0.88], 0.008, 0.006)
			);
		parts.push(
			hull.panel('plating', [-0.84, 0.3], 0, [0.06, 0.94], 0.003),
			...hull.ribs('trim', 22, [-0.8, 0.26], 0, [0.08, 0.2], 0.012, 0.006),
			...hull.ribs('trim', 22, [-0.8, 0.26], 0, [0.8, 0.92], 0.012, 0.006),
			hull.band('plating', [-0.87, -0.82], 0.006)
		);

		// The deckhouse: windows, a hatch, and a mast with a light bar and a radar.
		for (const face of [2, 6])
			parts.push(
				...house.windows(6, [-0.16, 0.28], face, [0.2, 0.6]),
				house.panel('plating', [-0.28, -0.2], face, [0.1, 0.9], 0.004)
			);
		parts.push(house.panel('plating', [-0.24, 0.3], 0, [0.15, 0.85], 0.004));
		const roof = stationAt(HOUSE, 0)[2];
		parts.push(
			mast([0, -0.06, roof], 0.16),
			block('plating', [0, 0.02, roof + 0.012], [0.12, 0.03, 0.02], { bevel: 0.004 }),
			block('crates', [0.035, 0.02, roof + 0.026], [0.04, 0.022, 0.014], { light: 'blink' }),
			block('otherCrates', [-0.035, 0.02, roof + 0.026], [0.04, 0.022, 0.014], { light: 'blink' }),
			block('trim', [0, -0.16, roof + 0.05], [0.12, 0.012, 0.03], {})
		);
		// A searchlight on the bow.
		box('plating', 0, 0.8, stationAt(HULL, 0.8)[2] + 0.012, 0.04, 0.04, 0.03, 0.008);
		parts.push(
			block('windows', [0, 0.822, stationAt(HULL, 0.8)[2] + 0.014], [0.026, 0.006, 0.02], {
				light: 'steady'
			})
		);

		// The boats, on davits, ready to put a boarding party across.
		parts.push(
			boat.band('crates', [-0.2, -0.17], 0.004),
			boat.panel('glass', [-0.18, -0.13], 0, [0.2, 0.8], 0.004, { gloss: 1 }),
			boat.panel('plating', [-0.42, -0.2], 0, [0.15, 0.85], 0.004)
		);
		for (const y of [-0.14, -0.38]) link([0.13, y, 0.1], [0.215, y, 0.035], 0.008, 'plating');

		// Engines in a pod each side of the stern, on short pylons, and one tall fin.
		k.pod(0.27, -0.87, 0.0, 0.07, 0.36, 'hull');
		link([0.15, -0.66, 0], [0.24, -0.7, 0], 0.03, 'hull');
		parts.push(
			...tailFin(0.22, { rear: -0.84, front: -0.5, z: 0.1, sweep: 0.08, thick: 0.018, seed: 17 })
		);
		belly(k, [-0.66, 0.5], 0.12, -0.11, 0.04, 61);

		battery(0.055, 0.88, -0.05, 0.014);
		station(0.085, -0.58, stationAt(HULL, -0.58)[2] + 0.022, 0.035);
		station(0, 0.2, roof + 0.022, 0.035);
		return finish(
			e,
			[
				[0.27, -0.87, 0, 0.055],
				[0, -0.87, 0, 0.07]
			],
			[[0.13, 0.66, -0.03, 0.018]],
			[0.34, -0.7, 0]
		);
	}
);
