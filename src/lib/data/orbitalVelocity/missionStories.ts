import { leapOf } from '$lib/orbitalVelocity/leaps';
import type { Random } from '$lib/orbitalVelocity/random';
import type {
	GoodId,
	MissionGiver,
	MissionKind,
	MissionOffer,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { CREW } from './crew';
import { EQUIPMENT_STEP, HOLLOW_CROWN, PATHFINDER } from './farSide';
import { FIRST_JOB, INTRO_SPEAKER } from './intro';
import { portFaction } from './law';
import { CLIPPER, CLIPPER_RUN, MUSTER_WHEEL } from './lentClipper';
import { isSafeTrip, MISSIONS, offerOf, patrol, pick, placeAt, type Reach } from './missions';
import { SHIPS } from './ships';
import { smugglingRun } from './smuggling';
import { SCIENTIST_HELMET, STRANGER_HELMET } from './storyHelmets';
import { findSystem, pathBetween } from './systems';
import { HOME_SYSTEM } from './systems/home';

/** Where a story step is being offered, and what's around it. */
export interface StoryScene {
	random: Random;
	system: StarSystem;
	/** The port whose bar it's offered in, or null out in space. */
	port: SystemObject | null;
	/** Other ports within reach, the closest first. */
	places: Reach[];
	/** Systems within reach that a mission's ships could wait in. */
	systems: { system: StarSystem; jumps: number }[];
}

/**
 * One mission of a story. Like the Bible's control bits, finishing a step sets its `id`, and a step
 * is only offered once everything in `needs` is set and its own `id` isn't. Steps offered in a bar
 * turn up there with `chance` each time the bar changes; steps offered by a ship take the place of
 * whatever job that ship would have had, with `chance`. Those to `find` come with something the
 * pilot picks up.
 */
export interface StoryStep {
	id: string;
	needs: string[];
	/** The ID of a mission that it waits for the end of, however that one goes. */
	after?: string;
	source: 'bar' | 'ship' | 'find';
	/** What kind of work it is, if it isn't only a story. */
	kind?: MissionKind;
	chance: number;
	/** The mission, or null where it can't be offered, such as with nowhere to send the pilot. */
	offer: (scene: StoryScene) => Omit<MissionOffer, 'id' | 'source' | 'kind' | 'story'> | null;
}

const far = (places: Reach[], least: number) => {
	const fits = places.filter(({ jumps }) => jumps >= least);
	return fits.length ? fits : places;
};

/** Where Cartwright Fleetworks builds its flagships, and the fewest jumps from there that it asks for help. */
const CARTWRIGHT = { system: 'quartermaster', port: 'quartermaster-3', least: 4 };

/** Where Farcall's scientists drink. */
const TARAZED = { system: 'partyline', port: 'partyline-observatory' };

const VEY: MissionGiver = {
	name: 'Lucan Vey',
	look: 'An expensive coat, a cheap drink, and a smile that turns up a moment after he does.',
	helmet: STRANGER_HELMET
};

const IMKE: MissionGiver = {
	name: 'Imke Solberg',
	look: 'A Farcall scientist with a notebook, a second notebook and a handset that won’t stop beeping.',
	helmet: SCIENTIST_HELMET
};

const HART: MissionGiver = {
	name: 'Lieutenant Hart',
	look: 'Bastion uniform, off duty, and still sitting up straight.'
};

/** How many jumps from Home a bar is, or null if there's no way there. */
const fromHome = (system: StarSystem) => pathBetween(HOME_SYSTEM, system)?.length ?? Infinity;

/** One of Lucan Vey's loads, small enough for any ship. */
function veysLoad(
	{ random, system, port, places }: StoryScene,
	good: GoodId,
	tons: number
): { offer: MissionOffer; to: string } | null {
	if (!port || fromHome(system) > 1) return null;
	const away = places.filter(({ jumps }) => jumps >= 2);
	const from = { system, port };
	const offer = smugglingRun(random, '', from, away, SHIPS.clipper, { good, tons });
	const to = away.find((place) => place.port.id === offer?.to?.port);
	return offer && to ? { offer, to: to.port.name } : null;
}

const ODILE = {
	name: 'Odile Ferrant',
	look: 'A relay engineer with a toolkit on the stool beside her, as if it had bought its own drink.'
};

const POSTMASTER = {
	name: 'Ines Okoro',
	look: 'A Mail Corps cap, a stack of forms and a pen on a chain she brought herself.'
};

export const STORY_STEPS: StoryStep[] = [
	// The stranger's friend: an errand next door, then somebody to fetch out of a black hole.
	{
		id: 'errand',
		needs: [],
		after: FIRST_JOB.id,
		source: 'bar',
		chance: 1,
		offer({ system, port }) {
			if (!port || system.id !== HOME_SYSTEM.id) return null;
			return offerOf({
				id: '',
				kind: 'story',
				title: 'A box for Hester',
				description:
					'“My sister Hester works the desk at Low Ember Spaceport, and she’s not answering my calls. Take her this box, would you? It’s one jump. Open the star map, click Low Ember, then press Jump. Right-click the spaceport and hail it when you’re there, or she’ll say nobody told her you were coming.”',
				done: 'Hester looks in the box, sighs and closes it again. “Tell Wilma I’m still not talking to her.” She pays you anyway, then nods at the bar. “There’s a man in there asking for a pilot who can follow directions. I suppose that’s you.”',
				giver: {
					name: INTRO_SPEAKER.name,
					look: 'Off duty, with a clipboard in one hand and a drink in the other.',
					helmet: INTRO_SPEAKER.helmet
				},
				from: placeAt({ system, port }),
				to: { system: 'ember', port: 'ember-station-1' },
				pay: 2500,
				jumps: 1
			});
		}
	},
	{
		id: 'into-the-dark',
		needs: ['errand'],
		source: 'bar',
		chance: 1,
		offer({ system, port }) {
			const away = pathBetween(HOME_SYSTEM, system)?.length ?? Infinity;
			const hole = findSystem(HOLLOW_CROWN.system);
			if (!port || !hole || away > 1) return null;
			const { name } = CREW[PATHFINDER];
			return offerOf({
				id: '',
				kind: 'story',
				title: 'Into the dark',
				description: `“You look like somebody who gets there. My friend ${name} flew into the black hole at Hollow Crown nine days ago, and I still get a signal from him. A faint one. So it comes out somewhere, and I’d like him back. I won’t lie to you, it could go badly. That’s why it pays what it does. Fly in close, go through, and find his ship.” He’s already put the money on the table, which is a bit odd.`,
				done: `${VEY.name} pays all of it. He has some questions, too.`,
				giver: VEY,
				from: placeAt({ system, port }),
				back: placeAt({ system, port }),
				rescue: { who: name, ...HOLLOW_CROWN },
				events: { done: 'stranger-asks' },
				pay: 40_000,
				jumps: pathBetween(system, hole)?.length ?? 0
			});
		}
	},

	// The borrowed Clipper: a delivery, and what the pilot's choice at the end of it leads to.
	{
		id: CLIPPER_RUN,
		needs: ['into-the-dark'],
		source: 'bar',
		chance: 1,
		offer({ system, port }) {
			const there = findSystem(MUSTER_WHEEL.system);
			const jumps = there && pathBetween(system, there)?.length;
			if (!port || !there || !jumps || fromHome(system) > 1) return null;
			if (Math.ceil(jumps / leapOf(SHIPS.clipper)) !== 2) return null;
			const wheel = there.objects.find(({ id }) => id === MUSTER_WHEEL.port);
			if (!wheel) return null;
			return offerOf({
				id: '',
				kind: 'story',
				title: 'Peaches for Muster',
				description: `“Just who I was hoping for. An easy one this time. The canteen on ${wheel.name} wants canned peaches, and it’s ${jumps} systems away. Take my Clipper. No, I insist. She gets stiff if nobody flies her, and she does two systems to a jump, so it’s only two jumps. Patrols will want to look at you. They’re like that with everybody up there. Bring her back in one piece and I’ll pay you.”`,
				arrived: 'The crates are off the ship, and a clerk is signing for them.',
				done: 'Lucan walks once around the Clipper, finds nothing wrong with it and pays you in full. “So you know what was in them. And you still brought her back. I like that. There’s more where that came from, and I’m never far from Home.”',
				failed: 'Lucan says these things happen. He isn’t smiling when he says it.',
				giver: VEY,
				from: placeAt({ system, port }),
				to: MUSTER_WHEEL,
				back: placeAt({ system, port }),
				cargo: { kind: 'goods', name: 'canned peaches', tons: 12, pickup: 'start' },
				lends: { shipClass: 'clipper', waits: true },
				events: { arrived: 'clipper-crate' },
				pay: CLIPPER.pay,
				jumps
			});
		}
	},
	{
		id: 'vey-1',
		needs: [CLIPPER_RUN, 'clipper-returned'],
		source: 'bar',
		kind: 'smuggling',
		chance: 1,
		offer(scene) {
			const load = veysLoad(scene, 'stims', 4);
			return (
				load && {
					...load.offer,
					title: 'More peaches',
					description: `“Four tons for ${load.to}. They’re not peaches, and we both know it, so I’ll save us the time. Your own ship this time, and patrols can see into that one. Stay away from them and you’ll be fine.”`,
					done: 'Somebody takes the crates without asking your name, and Lucan’s money is there before you’re back in your seat. He’ll have one more for you.',
					failed:
						'Lucan’s buyer never got the crates. He says he’ll find you some more, and that he’s counting.',
					giver: VEY,
					pay: 12_000
				}
			);
		}
	},
	{
		id: 'vey-2',
		needs: ['vey-1'],
		source: 'bar',
		kind: 'smuggling',
		chance: 1,
		offer(scene) {
			const load = veysLoad(scene, 'arms', 6);
			return (
				load && {
					...load.offer,
					title: 'Something heavier',
					description: `“Six tons for ${load.to}, and this lot is heavier than peaches. Don’t drop it. Do this one and I’ll put in a word for you with some friends of mine in the Gutter. Good people. Mostly.”`,
					done: 'The buyer counts the crates, then hands you half a playing card. “From Lucan’s friends. Show it and they’ll leave you be. Shoot at them and it’s just a card.”',
					failed:
						'Lucan’s buyer never got the crates. He says he’ll find you some more, and that he’s counting.',
					giver: VEY,
					pay: 18_000,
					license: 'gutter-pass'
				}
			);
		}
	},
	{
		id: 'first-patrol',
		needs: ['clipper-reported'],
		source: 'bar',
		kind: 'patrol',
		chance: 1,
		offer({ random, system, port }) {
			if (port?.id !== MUSTER_WHEEL.port) return null;
			const offer = patrol({ random, id: '', system, port }, 'blue', 'chandler');
			if (!offer?.patrol) return null;
			return {
				...offer,
				title: 'Your first patrol',
				description: `“There you are. The ${SHIPS.chandler.name} is fueled up and the scanner works, most days. Target ships in the ${system.name} system and stay close to each one for a few seconds, until you find one with something illegal aboard. Then come back here. No rent this time. You’ve earned it.”`,
				arrived: `That’s one Lucan won’t be getting back. Bring the ${SHIPS.chandler.name} home to ${port.name} for the pay.`,
				done: 'Lieutenant Hart signs the form and keeps the pen. “You’re good at this. Ports that Bastion runs put patrols like that on their mission boards. Tell them I sent you, or don’t. They’ll take anybody who can sit still.”',
				failed: 'Bastion has its ship back. Lieutenant Hart says the next one will go better.',
				giver: HART,
				patrol: { system: system.id, searches: 3 },
				pay: 6000,
				jumps: 0
			};
		}
	},

	// Farcall's science: a part that drifted off, then company for a closer look.
	{
		id: EQUIPMENT_STEP,
		needs: [],
		source: 'find',
		chance: 1,
		offer: ({ system }) =>
			offerOf({
				id: '',
				kind: 'story',
				title: 'Somebody’s equipment',
				description:
					'You found it drifting a very long way from anywhere. There’s no name on it, only half of a shipping label: “Tarazed Observatory”, and then it’s burned off. Somebody there might know what it is.',
				done: 'Nobody on the docks has ever seen one of these. Try the bar.',
				from: { system: system.id, port: '' },
				to: TARAZED,
				events: { done: 'farcall-tracker' },
				jumps: 1
			})
	},
	{
		id: 'farcall-science-1',
		needs: [EQUIPMENT_STEP],
		source: 'bar',
		chance: 1,
		offer({ system, port }) {
			if (port?.id !== TARAZED.port) return null;
			return offerOf({
				id: '',
				kind: 'story',
				title: 'A closer look',
				description:
					'“The part you brought back was still recording, and the numbers don’t make sense. I’d like to get some better ones at Hollow Crown. Our ship, the Margin of Error, has every instrument there is and not one gun. Fly with her, stay near the black hole until she’s done, and bring her home.”',
				arrived: 'The Margin of Error has what it came for. Take it back to Tarazed Observatory.',
				done: 'Imke reads the numbers, turns the page over and reads them again. “Good news, we weren’t wrong the first time. Bad news, we weren’t wrong the first time.” She pays you and says there’ll be more of this.',
				failed: 'The Margin of Error is gone, and so is everything it had written down.',
				giver: IMKE,
				from: placeAt({ system, port }),
				back: placeAt({ system, port }),
				tour: { stops: [HOLLOW_CROWN], tip: 0, days: 5 },
				escorts: [{ shipClass: 'sounding', name: 'Margin of Error' }],
				pay: 9000,
				favor: { faction: 'rose', amount: 6 },
				jumps: 1
			});
		}
	},

	// The quiet relay: an engineer, a stolen part and the people who stole it.
	{
		id: 'relay-1',
		needs: [],
		source: 'bar',
		chance: 0.3,
		offer({ random, system, port, places }) {
			if (!port || !places.length) return null;
			const to = pick(random, far(places, 2));
			return offerOf({
				id: '',
				kind: 'story',
				title: 'The quiet relay',
				description: `“The navigation relay on ${to.port.name} went quiet nine days ago, and I’m the one who gets sent. My ride cancelled. Fly me and my toolkit out there and the relay office pays you when we land.”`,
				done: `Odile has the relay’s cover off before your engines have cooled. “Somebody’s had the core out of this,” she says. “Cut clean. I’ll be in a bar somewhere, working out who.”`,
				giver: ODILE,
				from: placeAt({ system, port }),
				to: placeAt(to),
				cargo: {
					kind: 'passengers',
					name: 'Odile Ferrant and her toolkit',
					count: 1,
					pickup: 'start'
				},
				pay: 3500 + to.jumps * MISSIONS.perJump,
				jumps: to.jumps
			});
		}
	},
	{
		id: 'relay-2',
		needs: ['relay-1'],
		source: 'bar',
		chance: 0.6,
		offer({ random, system, port, systems }) {
			if (!port || !systems.length) return null;
			const away = systems.filter(({ jumps }) => jumps > 0 && jumps <= 2);
			const where = pick(random, away.length ? away : systems);
			return offerOf({
				id: '',
				kind: 'story',
				title: 'Brass Mallory’s scrap',
				description: `“Found it. A scrapper called Brass Mallory sold a relay core that isn’t hers to sell, except the buyer hasn’t collected yet. She’s sitting in the ${where.system.name} system with it. Knock out her ship, go aboard and bring the core back here. Don’t blow her up, or the core goes with her.”`,
				afterShips: `The relay core is in a crate marked SPARES. Mallory watches you carry it out and says she knows people. Bring it back to ${port.name}.`,
				done: `Odile checks the core over twice. “It’s ours. Scratched, but ours.” She pays you out of the relay office’s account and says she’ll need one more flight.`,
				failed: 'The core is gone, and so is whatever Odile thought of you.',
				giver: ODILE,
				from: placeAt({ system, port }),
				back: placeAt({ system, port }),
				cargo: { kind: 'goods', name: 'the relay core', tons: 2, pickup: 'ship' },
				ships: {
					squad: 'scrapper',
					name: 'Brass Mallory',
					system: where.system.id,
					goal: 'board'
				},
				pay: 9000,
				jumps: where.jumps
			});
		}
	},
	{
		id: 'relay-3',
		needs: ['relay-2'],
		source: 'bar',
		chance: 0.6,
		offer({ random, system, port, places }) {
			if (!port || !places.length) return null;
			const to = pick(random, far(places, 2));
			return offerOf({
				id: '',
				kind: 'story',
				title: 'Lights back on',
				description: `“One more. The core goes back in the relay on ${to.port.name}, and I go with it. Mallory’s buyer has heard, and he’s sent someone called Cato Pell to get it before we land. He’ll find us wherever we are, so fly like you mean it.”`,
				done: `The relay comes back on with a noise like a kettle. Ships three systems away get their bearings again, and the relay office pays you as if it had been your idea all along.`,
				failed: 'The relay stays dark, and the relay office stops returning your calls.',
				giver: ODILE,
				from: placeAt({ system, port }),
				to: placeAt(to),
				cargo: {
					kind: 'passengers',
					name: 'Odile Ferrant and the relay core',
					count: 1,
					pickup: 'start'
				},
				hunter: { squad: 'raiders', name: 'Cato Pell' },
				pay: 16000 + to.jumps * MISSIONS.perJump,
				favor: { faction: 'white', amount: 10 },
				jumps: to.jumps,
				canAbort: false
			});
		}
	},

	// The stowaway: starts with a ship calling over the radio.
	{
		id: 'stowaway-1',
		needs: [],
		source: 'ship',
		chance: 0.35,
		offer({ random, system, places }) {
			if (!places.length) return null;
			const to = pick(random, far(places, 1));
			return offerOf({
				id: '',
				kind: 'story',
				title: 'The stowaway',
				description: `“Glad you called. We found a kid in the hold this morning, about twelve, says her name is Pip and she lives on ${to.port.name}. We’re headed the other way and can’t turn round. Take her home? We’ll send her over in the shuttle, and her family can sort out the fare.”`,
				done: `Pip is off the ship before the ramp is down. A woman at the gate hugs her, shouts at her, then presses money into your hand and says her sister owes you a drink, if you ever see her in a bar.`,
				giver: {
					name: 'The freighter’s captain',
					look: 'Tired, and talking a little too fast.'
				},
				from: { system: system.id, port: '' },
				to: placeAt(to),
				cargo: { kind: 'passengers', name: 'Pip, a stowaway', count: 1, pickup: 'start' },
				pay: 1800 + to.jumps * 700,
				jumps: to.jumps
			});
		}
	},
	{
		id: 'stowaway-2',
		needs: ['stowaway-1'],
		source: 'bar',
		chance: 0.5,
		offer({ random, system, port, systems }) {
			if (!port || !systems.length) return null;
			const away = systems.filter(({ jumps }) => jumps > 0 && jumps <= 2);
			const where = pick(random, away.length ? away : systems);
			return offerOf({
				id: '',
				kind: 'story',
				title: 'Pip’s aunt',
				description: `“You’re the one who brought Pip home. She didn’t stow away for fun. A man called Silas Brine has been leaning on my sister’s shop, and Pip went to find me. He works out of the ${where.system.name} system. I’d like him to stop, and I’m not fussy about how.”`,
				afterShips: `Silas Brine won’t be leaning on anyone. Go and tell Pip’s aunt on ${port.name}.`,
				done: `She listens, nods once and pays you more than she said she would. “Pip wants to be a pilot now. I’m blaming you for that.”`,
				giver: {
					name: 'Pip’s aunt',
					look: 'A dock foreman with her sleeves rolled up, who looks at you for a long moment before she waves you over.'
				},
				from: placeAt({ system, port }),
				back: placeAt({ system, port }),
				ships: { squad: 'pair', name: 'Silas Brine', system: where.system.id, goal: 'destroy' },
				pay: 11000,
				jumps: where.jumps
			});
		}
	},

	// The Mail Corps: two rounds to be hired, and the pass for its wormholes.
	{
		id: 'mail-1',
		needs: [],
		source: 'bar',
		chance: 0.3,
		offer({ random, system, port, places }) {
			if (!port || !places.length) return null;
			const to = pick(random, far(places, 1));
			return offerOf({
				id: '',
				kind: 'story',
				title: 'The late post',
				description: `“Mail Corps. We’re three carriers short and I have two tons of letters for ${to.port.name} that were due last week. Get them there and I’ll put you down as a level 1 carrier. It comes with a badge. The badge is a sticker.”`,
				done: `The clerk at ${to.port.name} stamps your form, stamps your hand by accident and gives you the sticker. You’re a level 1 carrier. Level 2 is the one with the pass, and Ines will be in a bar somewhere when she has a round for you.`,
				giver: POSTMASTER,
				from: placeAt({ system, port }),
				to: placeAt(to),
				cargo: { kind: 'goods', name: 'late letters', tons: 2, pickup: 'start' },
				pay: 2500 + to.jumps * MISSIONS.perJump,
				jumps: to.jumps
			});
		}
	},
	{
		id: 'mail-2',
		needs: ['mail-1'],
		source: 'bar',
		chance: 0.6,
		offer({ random, system, port, places }) {
			if (!port || !places.length) return null;
			const to = pick(random, far(places, 2));
			return offerOf({
				id: '',
				kind: 'story',
				title: 'Registered delivery',
				description: `“There’s my level 1. This is the level 2 test: go to ${to.port.name}, pick up a registered bag and bring it back here to me, and the clock runs the whole way. Make it and you can use our wormholes, same as any carrier.”`,
				arrived: `The bag is aboard, signed for in triplicate. Take it back to Ines on ${port.name}.`,
				done: 'Ines checks the seal against the clock and slides a real badge across the bar. “Level 2. The wormholes at Rivet, Muster and Shoal will let you through now. Don’t hold up the queue.”',
				failed: 'The bag is late, so it doesn’t count. Ines says you can take the test again.',
				giver: POSTMASTER,
				from: placeAt({ system, port }),
				to: placeAt(to),
				back: placeAt({ system, port }),
				cargo: { kind: 'goods', name: 'registered mail', tons: 1, pickup: 'travel' },
				pay: 5000 + to.jumps * 2 * MISSIONS.perJump,
				license: 'mail-corps',
				jumps: to.jumps,
				days: to.jumps * 2 + 2
			});
		}
	},

	// The Gutter's good books: beat somebody the pirates can't, and they leave the pilot alone.
	{
		id: 'gutter-1',
		needs: [],
		source: 'bar',
		chance: 0.15,
		offer({ random, system, port, systems }) {
			if (!port || !systems.length) return null;
			const away = systems.filter(({ jumps }) => jumps > 0 && jumps <= 2);
			const where = pick(random, away.length ? away : systems);
			return offerOf({
				id: '',
				kind: 'story',
				title: 'The Gutter’s good books',
				description: `“I speak for some people in the Gutter. One of ours, Hob Lannick, robs his own side now, and nobody at home will fly against him. He’s in the ${where.system.name} system with his crew. Deal with him and you’ll have a pass. Show it, and our lot leave you be.”`,
				afterShips: `Hob Lannick won’t be robbing anyone. Go back to ${port.name} for your pass.`,
				done: 'She counts out the money, then hands you half a playing card. “That’s the pass. Everyone has seen the other half. Shoot at us and it’s just a card.”',
				giver: {
					name: 'A woman from the Gutter',
					look: 'Very good boots, and two friends by the door pretending not to know her.'
				},
				from: placeAt({ system, port }),
				back: placeAt({ system, port }),
				ships: { squad: 'crew', name: 'Hob Lannick', system: where.system.id, goal: 'destroy' },
				pay: 14000,
				license: 'gutter-pass',
				jumps: where.jumps
			});
		}
	},

	// Two flagships on their way back to the yard that built them, one of them in pieces.
	{
		id: 'flagships',
		needs: [],
		source: 'bar',
		chance: 0.12,
		offer({ random, system, port, places }) {
			const yard = findSystem(CARTWRIGHT.system);
			const dock = yard?.objects.find(({ id }) => id === CARTWRIGHT.port);
			if (!port || !yard || !dock || !isSafeTrip(system, yard)) return null;
			if ((pathBetween(system, yard)?.length ?? 0) < CARTWRIGHT.least) return null;
			const stops = places.filter(
				({ system: to, port }) => port.outfitter && to !== yard && isSafeTrip(to, yard, system)
			);
			if (!stops.length) return null;
			const to = pick(random, far(stops, 2));
			const jumps = to.jumps + (pathBetween(to.system, yard)?.length ?? 0);
			return offerOf({
				id: '',
				kind: 'story',
				title: 'Two flagships home',
				description: `“I have two Dreadnoughts outside and a crew and a half between them. Paramount can fight. Steadfast has no shield, no guns and most of a hull. The only dock that can fix her is the one that built her, Cartwright’s, on ${dock.name}. We stop at ${to.port.name} for plates on the way. They’ll follow you, and so will Marguerite Flint. She knows what a broken flagship sells for, and she has more ships than you’d like.”`,
				arrived: `The plates are aboard Steadfast, and some of them are even bolted down. Next is Cartwright’s dock on ${dock.name}. Marguerite Flint hasn’t given up.`,
				done: `Every horn in Cartwright’s dock goes off at once when Steadfast comes in. Somebody hands you a bolt from her hull in a small box. The money is less sentimental, and there’s a lot of it.`,
				failed: 'Only one of the flagships will ever see Cartwright’s dock again, and not today.',
				giver: {
					name: 'Adaeze Thorne',
					look: 'A captain’s jacket over dock overalls, and a cold cup of coffee in each hand.'
				},
				from: placeAt({ system, port }),
				to: placeAt(to),
				back: { system: yard.id, port: dock.id },
				escorts: [
					{ shipClass: 'dreadnought', name: 'Paramount' },
					{ shipClass: 'dreadnought', name: 'Steadfast', broken: true }
				],
				hunter: { squad: 'company', name: 'Marguerite Flint', returns: true },
				pay: 40000 + jumps * MISSIONS.perJump * 2,
				favor: { faction: 'blue', amount: 10 },
				jumps
			});
		}
	},

	// A crate that gets whoever delivers it arrested.
	{
		id: 'sealed-crate',
		needs: [],
		source: 'bar',
		chance: 0.12,
		offer({ random, system, port, places }) {
			const lawful = places.filter(({ port }) => (portFaction(port) ?? 'pirates') !== 'pirates');
			if (!port || !lawful.length) return null;
			const to = pick(random, far(lawful, 1));
			return offerOf({
				id: '',
				kind: 'story',
				title: 'A sealed crate',
				description: `“One crate to ${to.port.name}. It’s sealed, so you don’t have to wonder what’s in it, and I’d rather you didn’t. Come back here after and I’ll pay you. Whatever happens. That’s just a thing I say.”`,
				arrived: `Customs has the crate now. Someone on ${port.name} still owes you for it.`,
				done: '“You came back,” he says, and he sounds surprised. He pays all of it, and adds a bit for the jumpsuit.',
				giver: {
					name: 'A man with no luggage',
					look: 'He has picked the seat nearest the door, and he’s wearing a coat indoors.'
				},
				from: placeAt({ system, port }),
				to: placeAt(to),
				back: placeAt({ system, port }),
				cargo: { kind: 'goods', name: 'a sealed crate', tons: 1, pickup: 'start' },
				events: { arrived: 'arrested-crate' },
				pay: 15000 + to.jumps * MISSIONS.perJump,
				jumps: to.jumps
			});
		}
	}
];

/** The steps a pilot could be offered now: not done, not under way, and with all they need done. */
export function openSteps(
	source: StoryStep['source'],
	bits: string[],
	active: { id?: string; story?: string }[]
): StoryStep[] {
	return STORY_STEPS.filter(
		(step) =>
			step.source === source &&
			!bits.includes(step.id) &&
			step.needs.every((bit) => bits.includes(bit)) &&
			!active.some(({ id, story }) => story === step.id || (!!step.after && id === step.after))
	);
}

export const isStoryStep = (value: unknown): value is string =>
	STORY_STEPS.some(({ id }) => id === value);
