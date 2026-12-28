import type { Random } from '$lib/orbitalVelocity/random';
import type {
	CrewId,
	EncounterEventId,
	EncounterId,
	GoodId,
	PendingEvent,
	PilotSave,
	StarSystem,
	StoryChoice,
	StoryEvent
} from '$lib/types/orbitalVelocity';
import { aboard, CREW } from './crew';
import { FACTIONS } from './factions';
import { formatCredits, GOODS } from './goods';
import { pilotName } from './hiredEscorts';
import { CLASS_WORK } from './missionClasses';
import { cargoSpaceOf, fill, pick, roomFor } from './missions';
import { isMissionSquad, OUTLAW_NAMES } from './missionShips';
import { weaponsOn } from './outfits';
import { shiftStanding } from './record';
import { factionOf, regionOf } from './regions';
import { SHIPS } from './ships';
import { sizeClassOf } from './sizeClasses';
import { HOME_SYSTEM } from './systems/home';

export const ENCOUNTER = {
	/** The chance of running into something after a jump. */
	chance: 0.12,
	/** How many of the last ones don't come up again yet. */
	remembered: 8,
	/** What's at stake, as a share of a usual job's pay for the size of ship. */
	stake: 0.5,
	/** The share of the hold that a load takes up, and the most tons in one. */
	load: 0.05,
	mostTons: 25
};

interface Outcome {
	/** How likely it is next to the others. 1 if left out. */
	weight?: number;
	text: string;
	/** Credits the pilot gets, in times what's at stake. */
	pay?: number;
	/** Or in times what the load they gave away usually costs. */
	worth?: number;
	/** A load of this ends up in the hold, as far as there's room. */
	cargo?: GoodId;
	/** What it does to standing with whoever runs the system, if that isn't pirates. */
	standing?: number;
	/** Jumps of fuel. */
	fuel?: number;
	/** Pirates turn up once the pilot has read it. Only in encounters that are `wild`. */
	ambush?: true;
	/** It isn't over yet. Its text isn't shown then. */
	next?: EncounterId;
}

interface Option {
	label: string;
	note?: string;
	/** Costs what's at stake. */
	costs?: true;
	/** Takes a load of this out of the hold. */
	gives?: GoodId;
	/** Who has to be aboard for it. */
	crew?: CrewId;
	/** What can come of it. Without any, the pilot just flies on. */
	outcomes?: Outcome[];
}

interface Encounter extends Omit<StoryEvent, 'choices'> {
	/** `lawful` ones need a faction in charge, and `wild` ones never happen where new pilots start. Left out, it's anywhere. */
	where?: 'lawful' | 'wild';
	/** Only comes up as part of another one. */
	follows?: true;
	/** At least one has to work whatever the pilot has. */
	choices: [Option, Option?, Option?];
}

/**
 * Things that happen on the way, each with a few ways to deal with it. The gaps are filled in by
 * `encounterWords`: `{who}` and `{other}` are people, `{price}` is what's at stake and `{tons}` a load.
 */
export const ENCOUNTERS: Record<EncounterId, Encounter> = {
	'encounter-stalled': {
		title: 'A hauler with its lights off',
		kicker: 'In your way',
		helmet: {
			id: 'trucker',
			colors: { shell: '#7a4a2a', trim: '#d8c9a0', visor: '#e8a13c', suit: '#3d4a3a' }
		},
		text: [
			'“{who} here. The reactor made a noise, then it made a smell, and now it isn’t making anything. We’re drifting into the lane.”'
		],
		choices: [
			{
				label: 'Tow them out of the way',
				outcomes: [
					{
						weight: 3,
						text: 'It takes a while, and most of your paint. {Who} insists on paying for both.',
						pay: 1
					},
					{
						text: 'The cable snaps and takes one of their antennas along. {Who} thanks you anyway, a bit slowly.'
					}
				]
			},
			{
				label: 'Send your reactor tech over',
				crew: 'greta',
				outcomes: [
					{
						text: 'Greta comes back an hour later, covered in soot and very happy. Their reactor runs better than yours now.',
						pay: 2,
						standing: 2
					}
				]
			},
			{ label: 'Fly around them' }
		]
	},
	'encounter-pod': {
		title: 'An escape pod, beeping',
		kicker: 'Adrift',
		where: 'wild',
		text: [
			'It’s tumbling along on its own, a long way from any wreck. The beeping has a tune to it, if you listen for long enough.'
		],
		choices: [
			{
				label: 'Bring it aboard',
				outcomes: [
					{
						weight: 3,
						text: 'Inside is {who}, who’s been humming along for two days. There’s a reward for finding people, it turns out.',
						pay: 1.5,
						standing: 2
					},
					{
						text: 'Inside is a sandwich, a blanket and a note that says “back in five minutes”. You wait ten.'
					},
					{
						text: 'It’s empty, apart from a radio playing the beeping. Somebody put this here for people who stop.',
						ambush: true
					}
				]
			},
			{
				label: 'Tell the rescue service where it is',
				note: 'And keep going',
				outcomes: [
					{ text: 'They take down the details, and your name. They sound pleased.', standing: 1 }
				]
			},
			{ label: 'Leave it' }
		]
	},
	'encounter-derelict': {
		title: 'A ship with its door open',
		kicker: 'Adrift',
		where: 'wild',
		text: [
			'It’s dark, it’s cold and nobody answers. The outer door swings a little, although there’s no wind out here to do that.'
		],
		choices: [
			{
				label: 'Go aboard',
				outcomes: [{ text: '', next: 'encounter-derelict-inside' }]
			},
			{
				label: 'Pick up what’s floating around it',
				note: 'Up to {tons} t of metals',
				outcomes: [
					{
						text: 'Hull plates, mostly. Someone painted a flower on one of them.',
						cargo: 'metals'
					}
				]
			},
			{ label: 'Leave it alone' }
		]
	},
	'encounter-derelict-inside': {
		title: 'It’s very quiet in here',
		kicker: 'Aboard the derelict',
		where: 'wild',
		follows: true,
		text: [
			'The table is laid for four, and the soup has frozen solid. The hold is one way and the cockpit is the other. Your lamp is getting dim.'
		],
		choices: [
			{
				label: 'Try the hold',
				outcomes: [
					{
						weight: 2,
						text: 'Whoever left was in too much of a hurry to take the cargo.',
						cargo: 'machinery'
					},
					{ text: 'It’s full of chairs. Hundreds of them. You take a photo and go.' }
				]
			},
			{
				label: 'Try the cockpit',
				outcomes: [
					{
						weight: 3,
						text: 'The ship’s safe is under the seat, with the code taped to the lid.',
						pay: 2
					},
					{
						weight: 2,
						text: 'The radar here still works. It shows this ship, your ship, and some others that have just turned your way.',
						ambush: true
					}
				]
			},
			{ label: 'Get out of here' }
		]
	},
	'encounter-toll': {
		title: 'This is a toll lane',
		kicker: 'On the radio',
		where: 'wild',
		helmet: {
			id: 'bucket',
			colors: { shell: '#5b5f66', trim: '#b8432f', visor: '#ffcf5a', suit: '#2c2a33' }
		},
		text: [
			'“It’s been one since this morning,” says {who}. “{price}, please. We had a barrier, but somebody flew through it.”'
		],
		choices: [
			{
				label: 'Pay it',
				note: '{price}',
				costs: true,
				outcomes: [
					{ text: 'You get a receipt. It’s written on the back of a wanted poster of {who}.' }
				]
			},
			{
				label: 'Let your ex-pirate do the talking',
				crew: 'sam',
				outcomes: [
					{
						text: 'It goes very quiet over there. Then Sam gets an apology, and some money from a bet you’re not allowed to ask about.',
						pay: 1
					}
				]
			},
			{
				label: 'Tell them you’re not paying',
				outcomes: [
					{
						text: 'There’s some whispering. “All right,” says {who}. “Nobody’s ever said that before. Have a nice day.”'
					},
					{
						weight: 2,
						text: '“Then we’ll have to do this the usual way,” says {who}.',
						ambush: true
					}
				]
			}
		]
	},
	'encounter-form': {
		title: 'An inspector with a form',
		kicker: '{navy}',
		where: 'lawful',
		helmet: {
			id: 'parade',
			colors: { shell: '#2d3f66', trim: '#d6b25e', visor: '#9fc6ff', suit: '#1f2a44' }
		},
		text: [
			'“Routine questions,” says {who}. “Number one. Is this ship a ship?” There are ninety-four of them, and a queue is forming behind you.'
		],
		choices: [
			{
				label: 'Answer all of them',
				outcomes: [
					{
						text: 'Nobody has ever got to the end before. {Who} shakes your hand twice, and isn’t sure what to do with the form.',
						standing: 3
					}
				]
			},
			{
				label: 'Have your lawyer read it',
				crew: 'perpetua',
				outcomes: [
					{
						text: 'Perpetua finds a line at the bottom that says they have to pay you for your time. They do.',
						pay: 1.5
					}
				]
			},
			{
				label: 'Say you’re in a hurry',
				outcomes: [
					{ text: '“So is everyone,” says {who}, and waves you through.' },
					{
						text: '“That’s question ninety-five,” says {who}, and writes something down.',
						standing: -1
					}
				]
			}
		]
	},
	'encounter-fever': {
		title: 'Everyone aboard is sneezing',
		kicker: 'On the radio',
		helmet: {
			id: 'heron',
			colors: { shell: '#d9d4c5', trim: '#5f8f7a', visor: '#c4e3a2', suit: '#6d5a48' }
		},
		text: [
			'“Please don’t come any closer,” says {who}. “It’s only a cold, but there are sixty of us, one box of tissues, and the box is empty.”'
		],
		choices: [
			{
				label: 'Send medical supplies over',
				note: '{tons} t from your hold',
				gives: 'medical',
				outcomes: [
					{
						text: 'You can hear the cheering without the radio, which shouldn’t be possible. They pay well over the market price.',
						worth: 1.6,
						standing: 3
					}
				]
			},
			{
				label: 'Call a doctor for them',
				outcomes: [
					{
						weight: 2,
						text: 'One is on the way. {Who} promises to tell everyone about you, once they can talk again.',
						standing: 1
					},
					{ text: 'The doctor asks for your symptoms, and won’t believe it’s about somebody else.' }
				]
			},
			{ label: 'Wish them well and keep your distance' }
		]
	},
	'encounter-race': {
		title: '“Nice ship. Is it fast?”',
		kicker: 'On the radio',
		helmet: {
			id: 'rally',
			colors: { shell: '#c7362f', trim: '#f2efe6', visor: '#4fb3d9', suit: '#24262b' }
		},
		text: [
			'{Who} has pulled up beside you and keeps revving. “Once around that rock and back. Loser pays {price}.”'
		],
		choices: [
			{
				label: 'Race them',
				note: '{price} each',
				costs: true,
				outcomes: [
					{
						text: 'You win by the length of an antenna. {Who} asks for a photo of the antenna.',
						pay: 2
					},
					{ text: 'You lose by the length of an antenna. {Who} has a very long antenna.' }
				]
			},
			{
				label: 'Give your retired racer the stick',
				note: '{price} each',
				costs: true,
				crew: 'hattie',
				outcomes: [
					{
						weight: 9,
						text: 'Hattie is back before {who} has turned around, and makes tea. Nobody told them who they were racing.',
						pay: 2
					},
					{
						text: 'Hattie takes the scenic route, waves at a planet and loses. “Worth it,” says Hattie.'
					}
				]
			},
			{ label: 'Say it’s only for getting to work' }
		]
	},
	'encounter-crates': {
		title: 'Somebody’s crates',
		kicker: 'Adrift',
		where: 'lawful',
		text: [
			'There’s about {tons} t of electronics out here, in neat rows, with labels on. The labels say who to call if you find them.'
		],
		choices: [
			{
				label: 'Take them',
				note: 'Up to {tons} t of electronics',
				outcomes: [
					{
						weight: 2,
						text: 'You put them in the hold with the labels facing the wall.',
						cargo: 'electronics'
					},
					{
						text: 'The first crate clears its throat. “You are being recorded,” it says. You put it back, but it has already sent the recording.',
						standing: -3
					}
				]
			},
			{
				label: 'Call the number',
				outcomes: [
					{
						text: '“Oh, thank goodness,” says {who}. “I only stopped to look at a comet.” There’s a finder’s fee.',
						pay: 0.5,
						standing: 2
					}
				]
			},
			{ label: 'Leave them for someone else' }
		]
	},
	'encounter-pilgrims': {
		title: 'Forty people and one map',
		kicker: 'On the radio',
		helmet: {
			id: 'lighthouse',
			colors: { shell: '#e6e0d2', trim: '#b5432e', visor: '#ffe08a', suit: '#4a4f73' }
		},
		text: [
			'“We’re on a pilgrimage,” says {who}. “We’ve been to this star before. Twice, we think. Which way is the holy one?”'
		],
		choices: [
			{
				label: 'Point them at the brightest one',
				outcomes: [
					{
						weight: 2,
						text: 'They sing for you as they go. It’s a long song, and they have one microphone, and it’s broken.'
					},
					{
						text: '“Of course!” says {who}. “The bright one!” They take up a collection for you.',
						pay: 1
					}
				]
			},
			{
				label: 'Have your cartographer draw them a map',
				crew: 'cora',
				outcomes: [
					{
						text: 'Cora draws the whole way there, with the good places to eat. They’ll frame it, right after they’ve used it.',
						pay: 2,
						standing: 1
					}
				]
			},
			{ label: 'Say you’re not from around here' }
		]
	},
	'encounter-box': {
		title: 'One box, slightly used',
		kicker: 'On the radio',
		helmet: {
			id: 'raccoon',
			colors: { shell: '#6b6f78', trim: '#2b2d33', visor: '#8fe0b0', suit: '#574338' }
		},
		text: [
			'“{price}, and it’s yours,” says {who}. “No, I don’t know what’s in it. If I knew, it would cost more.”'
		],
		choices: [
			{
				label: 'Buy the box',
				note: '{price}',
				costs: true,
				outcomes: [
					{
						weight: 2,
						text: 'It’s full of old coins. The first collector you call offers you far more than you paid.',
						pay: 2.5
					},
					{
						weight: 2,
						text: 'There’s a smaller box in it. In that one is a note that says “sorry”.'
					},
					{ text: 'Somebody packed it very well, and very long ago.', cargo: 'luxuries' }
				]
			},
			{
				label: 'Let your trader handle it',
				note: '{price}',
				costs: true,
				crew: 'benno',
				outcomes: [
					{
						text: 'Benno shakes it, sniffs it, and sells it to someone else before you’ve even got the lid off. You split the difference.',
						pay: 2
					}
				]
			},
			{ label: 'You have enough boxes' }
		]
	},
	'encounter-countdown': {
		title: 'A voice, counting down',
		kicker: 'On an empty channel',
		text: [
			'“Thirty-one,” it says. “Thirty.” There’s no ship on the radar, and nobody else seems to hear it. “Twenty-nine.”'
		],
		choices: [
			{
				label: 'Wait for zero',
				outcomes: [
					{
						weight: 2,
						text: '“Zero,” it says. Nothing happens. “Forty,” it says.'
					},
					{
						text: 'At zero, a supply capsule wakes up right in front of you and opens. Whoever it was meant for is long gone.',
						fuel: 1,
						pay: 1
					}
				]
			},
			{
				label: 'Count along',
				outcomes: [
					{ text: 'It stops at eleven. “Who’s that?” it says, and hangs up.' },
					{
						text: 'You get to zero together. “Finally,” it says, and tells you where it kept its savings.',
						pay: 1.5
					}
				]
			},
			{ label: 'Be somewhere else by then' }
		]
	},
	'encounter-captains': {
		title: 'One ship, two captains',
		kicker: 'On the radio',
		text: [
			'“This is Captain {who}.” “No, this is Captain {other}.” They bought it together, it turns out, and never talked about it. They’d like you to decide.'
		],
		choices: [
			{
				label: 'Pick {who}',
				outcomes: [
					{ text: '{Who} pays you on the spot. {Other} says you’ll hear from a lawyer.', pay: 1 },
					{ text: '{Who} cries for joy. {Other} just cries. You feel you should go.' }
				]
			},
			{
				label: 'Pick {other}',
				outcomes: [
					{ text: '{Other} pays you on the spot. {Who} asks for half of it.', pay: 1 },
					{ text: '{Other} didn’t expect to win, and gives the job to {who}.' }
				]
			},
			{
				label: 'Tell them to take turns',
				outcomes: [
					{
						text: 'There’s a long silence. “We could do that,” says {who}. “Even days,” says {other}. You’ve made two friends.',
						standing: 1
					}
				]
			}
		]
	},
	'encounter-thirsty': {
		title: 'The tank has a hole in it',
		kicker: 'On the radio',
		helmet: {
			id: 'diver',
			colors: { shell: '#b08a4a', trim: '#3f6f73', visor: '#a8ecff', suit: '#3a4652' }
		},
		text: [
			'“We carry water,” says {who}. “Carried. It’s a very pretty cloud now. You can see it from here. Would you have any to spare?”'
		],
		choices: [
			{
				label: 'Give them some of yours',
				note: '{tons} t of water',
				gives: 'water',
				outcomes: [
					{
						text: 'They drink it from the good glasses. {Who} won’t let you leave without paying for it.',
						worth: 2,
						standing: 3
					}
				]
			},
			{
				label: 'Help them catch the cloud',
				outcomes: [
					{
						text: 'You fly through it with the hold open, over and over. By the end there’s enough for everyone, and some for you.',
						cargo: 'water',
						standing: 1
					},
					{ text: 'You catch about a cup. They’re very nice about it.' }
				]
			},
			{ label: 'Tell them it does look pretty' }
		]
	},
	'encounter-stowaway': {
		title: 'Someone’s been eating your lunch',
		kicker: 'In your own hold',
		helmet: {
			id: 'fishbowl',
			colors: { shell: '#8aa0a8', trim: '#e07a3f', visor: '#dff3ff', suit: '#6a5b3c' }
		},
		text: [
			'It’s {who}, behind the spare parts, holding your last sandwich. “I was going to say something,” says {who}. “Then it was too late to say something.”'
		],
		choices: [
			{
				label: 'Have them work for it',
				outcomes: [
					{
						weight: 2,
						text: '{Who} fixes a leak you didn’t know about, and there’s more fuel in the tank than there was.',
						fuel: 1
					},
					{ text: '{Who} fixes a door that wasn’t broken. It’s broken now.' }
				]
			},
			{
				label: 'Ask for the fare',
				outcomes: [
					{ text: '{Who} pays for the trip, the sandwich and a tip, out of one sock.', pay: 1 },
					{ text: '{Who} has a button, a bus ticket and some string. You let it go.' }
				]
			},
			{ label: 'Share the sandwich', note: 'They’ll get off at the next port' }
		]
	},
	'encounter-tanker': {
		title: '“Do you want some fuel?”',
		kicker: 'On the radio',
		helmet: {
			id: 'can',
			colors: { shell: '#c9a227', trim: '#3b3b3b', visor: '#ff8f5a', suit: '#4b5a66' }
		},
		text: [
			'“We’re too heavy for the gate,” says {who}, from a tanker with a very round belly. “They’ll weigh us in an hour. Help me out here.”'
		],
		choices: [
			{
				label: 'Fill up',
				outcomes: [
					{ weight: 3, text: 'It’s good stuff, too. {Who} asks if you know anyone else.', fuel: 1 },
					{ text: 'It’s dishwater. {Who} is as surprised as you are, and has to make some calls.' }
				]
			},
			{
				label: 'Offer to take it for a fee',
				outcomes: [
					{ text: '“Fine,” says {who}. “Fine! Take the money too.”', fuel: 1, pay: 0.5 },
					{ text: '“You’re the third one to try that,” says {who}, and calls the next ship.' }
				]
			},
			{ label: 'Say you’re on a diet too' }
		]
	},
	'encounter-collector': {
		title: 'You owe them money',
		kicker: 'On the radio',
		where: 'wild',
		helmet: {
			id: 'safe',
			colors: { shell: '#4d5560', trim: '#c9ab6b', visor: '#d9534f', suit: '#23262b' }
		},
		text: [
			'“{other}, isn’t it?” says {who}. “{price}, and it’s overdue.” You’re not {other}. You’ve never met {other}. There are several ships behind {who}.'
		],
		choices: [
			{
				label: 'Pay it anyway',
				note: '{price}',
				costs: true,
				outcomes: [
					{ weight: 3, text: '“Pleasure, {other},” says {who}, and crosses out a name.' },
					{
						text: 'An hour later the real {other} calls. They’ve heard what you did, and they’ve had a very good year.',
						pay: 4
					}
				]
			},
			{
				label: 'Tell them who you are',
				outcomes: [
					{
						text: '{Who} looks at a photo, at you, and at the photo again. “Sorry. It’s the lighting.”'
					},
					{
						text: '“That’s what {other} said you’d say,” says {who}. The ships behind them start moving.',
						ambush: true
					}
				]
			},
			{
				label: 'Say {other} moved to the next system',
				outcomes: [
					{
						weight: 2,
						text: 'They thank you and leave in a hurry. You hope there isn’t one there.'
					},
					{
						text: '“We’ve just come from there,” says {who}, and somebody sighs into the radio.',
						ambush: true
					}
				]
			}
		]
	}
};

export const isEncounter = (id: string): id is EncounterId => Object.hasOwn(ENCOUNTERS, id);

const starts = (Object.keys(ENCOUNTERS) as EncounterId[]).filter((id) => !ENCOUNTERS[id].follows);

/** Who runs a system, unless it's pirates. */
function lawIn(system: StarSystem) {
	const faction = factionOf(system);
	return faction === 'pirates' ? null : faction;
}

/** Who it is, and what's at stake for a pilot in their ship, for the gaps in the text and for what comes of it. */
export function encounterWords(
	random: Random,
	system: StarSystem,
	save: PilotSave
): Record<string, string> {
	const { fee, perJump, squads } = CLASS_WORK[sizeClassOf(SHIPS[save.ship.shipClass]).id];
	const stake = Math.round(((fee + perJump) * ENCOUNTER.stake) / 50) * 50;
	const load = Math.round(cargoSpaceOf(save) * ENCOUNTER.load);
	const law = lawIn(system);
	return {
		who: pilotName(random),
		other: pilotName(random),
		stake: `${stake}`,
		price: formatCredits(stake),
		tons: `${Math.max(1, Math.min(ENCOUNTER.mostTons, load))}`,
		faction: law ?? '',
		navy: law ? FACTIONS[law].name : 'Local',
		squad: squads[0].squad,
		foe: pick(random, OUTLAW_NAMES)
	};
}

/** What the pilot runs into in the system they've just reached, or null if they're busy. `recent` ones don't come up. */
export function encounterIn(
	random: Random,
	system: StarSystem,
	save: PilotSave,
	recent: string[] = []
): PendingEvent | null {
	if (save.quest || save.sentence || save.events.length) return null;
	const home = regionOf(system.id) === regionOf(HOME_SYSTEM.id);
	const law = lawIn(system);
	const open = starts.filter((id) => {
		const { where } = ENCOUNTERS[id];
		if (recent.includes(id)) return false;
		return where === 'wild' ? !home : where !== 'lawful' || !!law;
	});
	if (!open.length) return null;
	return { id: pick(random, open), words: encounterWords(random, system, save) };
}

function drawn(random: Random, outcomes: Outcome[]): Outcome {
	let left = random() * outcomes.reduce((sum, { weight = 1 }) => sum + weight, 0);
	return outcomes.find(({ weight = 1 }) => (left -= weight) < 0) ?? outcomes[0];
}

/** Why a pilot can't pick an option, or null if they can. */
function cantPick(
	save: PilotSave,
	{ costs, gives, crew }: Option,
	stake: number,
	tons: number
): string | null {
	if (crew && !aboard(save.crew, save.ship.shipClass).includes(crew))
		return `You need ${withArticle(CREW[crew].role)} in your crew for that`;
	if (costs && save.credits < stake) return `You only have ${formatCredits(save.credits)}`;
	if (gives && (save.cargo[gives] ?? 0) < tons)
		return `You need ${tons} t of ${GOODS[gives].name.toLowerCase()} for that`;
	return null;
}

function withArticle(role: string): string {
	return `${/^[aeiou]/i.test(role) ? 'an' : 'a'} ${role.toLowerCase()}`;
}

/** Adds to a good in the hold, or takes some out. */
function withGoods(save: PilotSave, good: GoodId, tons: number): PilotSave {
	const cargo = { ...save.cargo, [good]: (save.cargo[good] ?? 0) + tons };
	if (!cargo[good]) delete cargo[good];
	return { ...save, cargo };
}

/** A pilot's save once they've picked an option and heard what came of it, or why they can't. */
export function dealtWith(
	save: PilotSave,
	option: Option,
	words: Record<string, string>,
	random: Random = Math.random
): PilotSave | string {
	const stake = Number(words.stake) || 0;
	const tons = Number(words.tons) || 0;
	const refused = cantPick(save, option, stake, tons);
	if (refused) return refused;
	if (!option.outcomes) return save;
	const armed = weaponsOn(save.ship).length > 0;
	const {
		text,
		pay = 0,
		worth = 0,
		cargo,
		standing,
		fuel,
		ambush,
		next
	} = drawn(
		random,
		option.outcomes.filter((one) => armed || !one.ambush)
	);
	let after = option.costs ? { ...save, credits: save.credits - stake } : save;
	if (option.gives) after = withGoods(after, option.gives, -tons);
	if (next) return { ...after, events: [...after.events, { id: next, words }] };

	const news: string[] = [];
	const given = option.gives ? tons * GOODS[option.gives].base : 0;
	const credits = Math.round((stake * pay + given * worth) / 50) * 50;
	if (credits) {
		after = { ...after, credits: after.credits + credits };
		news.push(
			option.costs && credits > stake
				? `You come out ${formatCredits(credits - stake)} ahead.`
				: `You get ${formatCredits(credits)}.`
		);
	}
	if (cargo) {
		const taken = Math.min(tons, roomFor(after, cargo));
		if (taken) after = withGoods(after, cargo, taken);
		news.push(
			taken
				? `You take ${taken} t of ${GOODS[cargo].name.toLowerCase()} aboard.`
				: 'There’s no room in your hold, so you leave it there.'
		);
	}
	if (fuel)
		news.push(`You get up to ${fuel === 1 ? 'a jump’s worth' : `${fuel} jumps’ worth`} of fuel.`);
	const law = Object.values(FACTIONS).find(({ id }) => id === words.faction);
	if (standing && law) {
		after = { ...after, standing: shiftStanding(after.standing, law.id, standing) };
		news.push(`${law.name} thinks a little ${standing > 0 ? 'better' : 'less'} of you.`);
	}
	const said = {
		title: fill(option.label, words),
		text: fill(text, words),
		news: news.join(' '),
		...(fuel ? { fuel: `${fuel}` } : {}),
		...(ambush && words.squad ? { squad: words.squad, foe: words.foe } : {})
	};
	return { ...after, events: [...after.events, { id: 'encounter-over', words: said }] };
}

/** What the game has to do once the pilot has read how an encounter went. */
export function encounterLeaves({ fuel, squad, foe }: Record<string, string>) {
	return {
		fuel: Number(fuel) || 0,
		hunters: isMissionSquad(squad) ? { squad, name: foe } : null
	};
}

const choiceFor = (option: Option): StoryChoice => ({
	label: option.label,
	note:
		[option.crew && `Needs ${withArticle(CREW[option.crew].role)} aboard`, option.note]
			.filter(Boolean)
			.join(' · ') || undefined,
	does: option.outcomes && ((save, words) => dealtWith(save, option, words))
});

/** The dialogs of every encounter, and the one about how it went. */
export const ENCOUNTER_EVENTS: Record<EncounterEventId, StoryEvent> = {
	...(Object.fromEntries(
		Object.entries(ENCOUNTERS).map(([id, { title, kicker, text, helmet, choices }]) => [
			id,
			{
				title,
				kicker,
				text,
				helmet,
				choices: choices.flatMap((one) => (one ? choiceFor(one) : []))
			}
		])
	) as Record<EncounterId, StoryEvent>),
	'encounter-over': {
		title: '{title}',
		kicker: 'What came of it',
		text: ['{text}', '{news}'],
		choices: [{ label: 'OK' }]
	}
};
