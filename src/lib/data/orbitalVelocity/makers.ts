import { applyCodexEdits } from './codexEdits';
import type { ShipMaker, ShipMakerId } from '$lib/types/orbitalVelocity';

/** The yards that build ships. Each has its own way of putting one together. */
export const SHIP_MAKERS: Record<ShipMakerId, ShipMaker> = {
	sund: {
		name: 'Sund Marine',
		description:
			'A harbor yard turned naval contractor. Look for pale shells, exposed dark frames and a single band around each drive.',
		drive: { name: 'Ice blue', color: [0.12, 0.82, 1] }
	},
	hallam: {
		name: 'Hallam Yards',
		description: 'Boxes, plates and bolts. Their ships are ugly, cheap to fix and never retired.',
		drive: { name: 'Orange', color: [1, 0.45, 0.14] }
	},
	vey: {
		name: 'Vey & Daughters',
		description: 'A family yard that builds light, quick ships for people in a hurry.',
		drive: { name: 'Sky blue', color: [0.22, 0.6, 1] }
	},
	corran: {
		name: 'Corran Fleetworks',
		description: 'Builds for navies first and sells the leftovers to anyone with the money.',
		drive: { name: 'Red', color: [1, 0.22, 0.1] }
	},
	tessaly: {
		name: 'Tessaly Orbital',
		description: 'Spins its hulls into rings, and has opinions about everyone who doesn’t.',
		drive: { name: 'Green', color: [0.3, 1, 0.45] }
	},
	nightjar: {
		name: 'Nightjar Atelier',
		description:
			'A small shop that turns its hulls on a lathe instead of plating them. Few ships, all smooth, all fast.',
		drive: { name: 'Violet', color: [0.65, 0.35, 1] }
	},
	marlow: {
		name: 'Marlow Roundhouse',
		description:
			'Built the round freighters of the Circuit, a mail and freight line that kept to its timetable until it went broke. The hold is a turntable, so everything in it can reach the one door.',
		drive: { name: 'Yellow', color: [1, 0.8, 0.22] }
	},
	meridian: {
		name: 'Meridian Standard',
		description:
			'Sells one catalog of four armed ships in every port, all cut from the same lines: a rounded hull, swept wings with marked tips and a pair of fins leaning outward.',
		drive: { name: 'Rose', color: [1, 0.3, 0.6] }
	},
	harrow: {
		name: 'Harrow Forge',
		description:
			'A foundry that builds ships the way it casts ingots: flat faces, thick plate and no wings. Slow, heavy and very hard to stop.',
		drive: { name: 'White', color: [1, 0.9, 0.72] }
	}
};

applyCodexEdits('maker', SHIP_MAKERS);
