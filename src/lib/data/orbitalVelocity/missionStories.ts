import type { Random } from '$lib/orbitalVelocity/random';
import type { MissionOffer, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { portFaction } from './law';
import { MISSIONS, offerOf, pick, placeAt, type Reach } from './missions';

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
 * whatever job that ship would have had, with `chance`.
 */
export interface StoryStep {
	id: string;
	needs: string[];
	source: 'bar' | 'ship';
	chance: number;
	/** The mission, or null where it can't be offered, such as with nowhere to send the pilot. */
	offer: (scene: StoryScene) => Omit<MissionOffer, 'id' | 'source' | 'kind' | 'story'> | null;
}

const far = (places: Reach[], least: number) => {
	const fits = places.filter(({ jumps }) => jumps >= least);
	return fits.length ? fits : places;
};

const ODILE = {
	name: 'Odile Ferrant',
	look: 'A relay engineer with a toolkit on the stool beside her, as if it had bought its own drink.'
};

const POSTMASTER = {
	name: 'Ines Okoro',
	look: 'A Mail Corps cap, a stack of forms and a pen on a chain she brought herself.'
};

export const STORY_STEPS: StoryStep[] = [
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
	active: { story?: string }[]
): StoryStep[] {
	return STORY_STEPS.filter(
		(step) =>
			step.source === source &&
			!bits.includes(step.id) &&
			step.needs.every((bit) => bits.includes(bit)) &&
			!active.some(({ story }) => story === step.id)
	);
}

export const isStoryStep = (value: unknown): value is string =>
	STORY_STEPS.some(({ id }) => id === value);
