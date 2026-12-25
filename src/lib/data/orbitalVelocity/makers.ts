import { applyCodexEdits } from './codexEdits';
import type { ShipMaker, ShipMakerId } from '$lib/types/orbitalVelocity';

/** The yards that build ships. Each has its own way of putting one together. */
export const SHIP_MAKERS: Record<ShipMakerId, ShipMaker> = {
	sund: {
		name: 'Sund Marine',
		description:
			'A harbor yard turned naval contractor. Look for pale shells, exposed dark frames and a single band around each drive.',
		seat: 'Tidewrack, in the Inner Run',
		slogan: 'Safe in harbor.',
		background:
			'Sund made pilot boats and lifeboats, and the habits stuck. Whatever might break is on the outside, where a mechanic can reach it, and the shells are pale so that damage shows. Then the navy ordered one transport, liked it and kept asking for something a little bigger, until the yard looked up and found that it had built the Breakwater. Half the staff would still rather be making tugs. Every Sund ship leaves with more lifeboats than the rules ask for, and the yard would like to hear that you never used them.',
		drive: { name: 'Ice blue', color: [0.12, 0.82, 1] }
	},
	hallam: {
		name: 'Hallam Yards',
		description: 'Boxes, plates and bolts. Their ships are ugly, cheap to fix and never retired.',
		seat: 'Hallamgate, in Hallam Reach',
		slogan: 'Still flying.',
		background:
			'Hallam fixed other yards’ freighters until it got tired of waiting for parts and made its own. Then it made ships to go around them. Every Hallam since takes the same bolts, so a hundred-year-old one can be mended in any port that has a wrench. The yard built the gate that gave the Reach its name, just to get its hulls to market. Its counting room did so well out of the loans that it left and became Tally Mercantile, and Hallam still owes it money. Curves are allowed if somebody can say what they’re for.',
		drive: { name: 'Orange', color: [1, 0.45, 0.14] }
	},
	vey: {
		name: 'Vey & Daughters',
		description: 'A family yard that builds light, quick ships for people in a hurry.',
		seat: 'Low Ember, in the Inner Run',
		slogan: 'Already on its way.',
		background:
			'Orla Vey built racing skiffs, and when she retired her four daughters split the ship between them: hull, drives, cabin and books. They have been arguing about weight ever since. The daughters in charge now are the fourth set, and two of them are sons. Every part is weighed, door handles included, and one that can’t explain itself is left off. The Liner came of a bet between two sisters over whether a light ship could have a pool. It can, but the yard asks you not to fill it to the top.',
		drive: { name: 'Sky blue', color: [0.22, 0.6, 1] }
	},
	corran: {
		name: 'Corran Fleetworks',
		description: 'Builds for navies first and sells the leftovers to anyone with the money.',
		seat: 'Quartermaster, in the Cordon',
		slogan: 'Built to specification.',
		background:
			'For three generations the navy drew what it wanted, Corran built it, and the Crown Registry paid. When the Registry stopped paying, Corran had a dock full of half-finished warships, and sold them to whoever turned up with the money. It never quite stopped. Bastion is still the best customer and gets the flagships. Most of the rest is for sale to anyone with a license, which is how smugglers came to fly the same Truncheons that chase them. Every year somebody asks Corran for a list of its buyers, and every year it’s being looked for.',
		drive: { name: 'Red', color: [1, 0.22, 0.1] }
	},
	tessaly: {
		name: 'Tessaly Orbital',
		description: 'Spins its hulls into rings, and has opinions about everyone who doesn’t.',
		seat: 'Hollow Crown, in the Inner Run',
		slogan: 'What goes around.',
		background:
			'Tessaly was a university department, set up to find out why crews on long trips stopped talking to each other. Its answer was that people need weight under their feet and somewhere to go for a walk, so it began building ships that turn. The yard plans for years out rather than weeks. A Pathfinder gets home from further away than anything else on sale, and a Hercules has street signs. Tessaly thinks flat decks are a fashion that will pass, and says so in the manuals. It will fit guns if you ask, with a sigh.',
		drive: { name: 'Green', color: [0.3, 1, 0.45] }
	},
	nightjar: {
		name: 'Nightjar Atelier',
		description:
			'A small shop that turns its hulls on a lathe instead of plating them. Few ships, all smooth, all fast.',
		seat: 'It would rather not say',
		slogan: 'By appointment.',
		background:
			'Nightjar is eleven people and three lathes. Each hull is turned in one piece, so there are no seams to leak or rattle. It takes six weeks and can’t be hurried. The shop sells the Blockade runner as a fast freighter, rated for cargo, and has never asked why a freighter would need to leave so early. Customs has inspected the place twice and found everything in order, coffee included. There are no brochures and no sign on the door. People who need a Nightjar seem to find it, usually at night and usually in a hurry.',
		drive: { name: 'Violet', color: [0.65, 0.35, 1] }
	},
	marlow: {
		name: 'Marlow Roundhouse',
		description:
			'Built the round freighters of the Circuit, a mail and freight line that kept to its timetable until it went broke. The hold is a turntable, so everything in it can reach the one door.',
		seat: 'Washer, in Hallam Reach, until it closed',
		slogan: 'To the minute.',
		background:
			'The Circuit ran mail and freight around the settled systems and printed its timetable a year ahead. Marlow was its workshop. A ship with ninety stops can’t dig for a crate at each one, so the hold turns until the right one is at the door. For sixty years people set their clocks by it. Then the gates opened, freight went the short way around, and the line spent the last of its money on one very fast ship. The roundhouse is shut now. The ships that are left belong to people who couldn’t bear to stop, and they still keep the timetable.',
		drive: { name: 'Yellow', color: [1, 0.8, 0.22] }
	},
	meridian: {
		name: 'Meridian Standard',
		description:
			'Sells one catalog of four armed ships in every port, all cut from the same lines: a rounded hull, swept wings with marked tips and a pair of fins leaning outward.',
		seat: 'Sol, in the Inner Run',
		slogan: 'The same in every port.',
		background:
			'Meridian sold spare parts by mail, until a customer noticed that the catalog had one of everything and ordered a whole ship. It flew, more or less, so the yard drew a proper one the year after. It has sold the same four for a long time now, and only changes one when it can change them all, so a door off an Azimuth fits a Sextant. There’s a dealer in every port and a polite letter for every complaint. Militias, bounty hunters and people on their first armed ship all pay the same price, and none of them are asked what it’s for.',
		drive: { name: 'Rose', color: [1, 0.3, 0.6] }
	},
	harrow: {
		name: 'Harrow Forge',
		description:
			'A foundry that builds ships the way it casts ingots: flat faces, thick plate and no wings. Slow, heavy and very hard to stop.',
		seat: 'Slagheap, in Hallam Reach',
		slogan: 'Go through it.',
		background:
			'Harrow cast drill heads and furnace doors for Strata’s mines, until a crew sat out a pirate raid behind one of the doors. The first Doorstop was that door with a seat in it. The foundry still pours its hulls in slabs, and tests them by dropping other hulls on them. When the miners of the Shoals walked out on Strata, Harrow went on selling to both: a Crucible a year for Strata, Mortars and the Anvil for the Cooperative. Each has written to complain about the other’s order. Harrow answers every letter with a price list.',
		drive: { name: 'White', color: [1, 0.9, 0.72] }
	}
};

applyCodexEdits('maker', SHIP_MAKERS);
