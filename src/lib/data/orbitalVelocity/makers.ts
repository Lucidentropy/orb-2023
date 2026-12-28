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
			'Orla Vey built racing skiffs, and when she retired her four daughters split the ship between them: hull, drives, cabin and books. They have been arguing about weight ever since. The daughters in charge now are the fourth set, and two of them are sons. Every part is weighed, door handles included, and one that can’t explain itself is left off. The Drover came of a bet between two sisters over whether a big freighter could be a light ship. It can, but the yard asks you not to fill it to the top.',
		drive: { name: 'Sky blue', color: [0.22, 0.6, 1] }
	},
	corran: {
		name: 'Cartwright Fleetworks',
		description: 'Builds for navies first and sells the leftovers to anyone with the money.',
		seat: 'Quartermaster, in the Cordon',
		slogan: 'Built to specification.',
		background:
			'Cartwright began with a few school friends, a borrowed Burch frame and a notebook full of warships. They only meant to change a few things. By the time they were done it was a different ship with a much bigger war to fly it in, and the navy wanted all of them. The drawings are still stamped Override, for when the yard thinks it knows better than the order. When the Crown Registry stopped paying, the dock was full of half-finished warships, and those went to whoever turned up with the money. Bastion is still the best customer and gets the flagships. Most of the rest is for sale to anyone with a license, which is how smugglers came to fly the same Truncheons that chase them. Every year somebody asks for a list of buyers, and every year it’s being looked for.',
		drive: { name: 'Red', color: [1, 0.22, 0.1] }
	},
	tessaly: {
		name: 'Atmos Orbital',
		description: 'Spins its hulls into rings, and has opinions about everyone who doesn’t.',
		seat: 'Hollow Crown, in the Inner Run',
		slogan: 'What goes around.',
		background:
			'Atmos was three students on an island a long way south of everything, making a refit kit for Cartwright ships. The kit kept growing until there was more of it than ship, so they threw out the ship and called what was left Nova. They had also worked out what goes wrong on long trips. People need weight under their feet and somewhere to go for a walk, so everything Atmos builds turns. A Pathfinder gets home from further away than anything else on sale, and a Hercules has street signs. Atmos thinks flat decks are a fashion that will pass, and says so in the manuals. It will fit guns if you ask, with a sigh.',
		drive: { name: 'Green', color: [0.3, 1, 0.45] }
	},
	nightjar: {
		name: 'Ambrosia Tech',
		description:
			'A small shop that turns its hulls on a lathe instead of plating them. Few ships, all smooth, all fast, and one with a pool.',
		seat: 'It would rather not say',
		slogan: 'By appointment.',
		background:
			'Ambrosia is eleven people, three lathes and a parrot. Each hull is turned in one piece, so there are no seams to leak or rattle, and it can’t be hurried. Every ship goes out on a thirty-day trial, on your honor, and the parrot keeps track of who hasn’t paid. The Liner came of a bet in the workshop over whether a fast ship could have a pool. The Blockade runner is sold as a freighter, and nobody there has ever asked why a freighter would need to leave so early. Customs has inspected the place twice and found everything in order, coffee included. The card of whoever’s in charge says President and Thaumaturgist.',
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
		name: 'Burch Industries',
		description:
			'Builds the ships most pilots start in, and four armed ones to trade up to. Those are cut from the same lines: a rounded hull, swept wings with marked tips and a pair of fins leaning outward. The Kestrel is theirs too, and looks like nothing else they make.',
		seat: 'Sol, in the Inner Run',
		slogan: 'The same in every port.',
		background:
			'The first Burch was a little ship for shooting rocks out of the way, marked Merc on the test papers. That was meant to be all it did. Then somebody asked if it could carry cargo, and somebody else asked how far it could go, and the yard never really found the place to stop. The Shuttlecraft came out of that, and half the pilots flying today learned in one. The armed ships only change when all three can, so a door off a Zenith fits a Sextant. What’s under the floor is good enough that other yards borrow it: Cartwright started with it, and so did Atmos.',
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
