import { applyCodexEdits } from './codexEdits';
import type { ShipMaker, ShipMakerId } from '$lib/types/orbitalVelocity';

/** The yards that build ships. Each has its own way of putting one together. */
export const SHIP_MAKERS: Record<ShipMakerId, ShipMaker> = {
	hallam: {
		name: 'Hallam Yards',
		description: 'Boxes, plates and bolts. Their ships are ugly, cheap to fix and never retired.'
	},
	vey: {
		name: 'Vey & Daughters',
		description: 'A family yard that builds light, quick ships for people in a hurry.'
	},
	corran: {
		name: 'Corran Fleetworks',
		description: 'Builds for navies first and sells the leftovers to anyone with the money.'
	},
	tessaly: {
		name: 'Tessaly Orbital',
		description: 'Spins its hulls into rings, and has opinions about everyone who doesn’t.'
	},
	nightjar: {
		name: 'Nightjar Atelier',
		description:
			'A small shop that turns its hulls on a lathe instead of plating them. Few ships, all smooth, all fast.'
	}
};

applyCodexEdits('maker', SHIP_MAKERS);
