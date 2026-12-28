import type {
	FactionId,
	HelmetColor,
	HelmetId,
	HelmetType,
	PilotHelmet,
	ShipClassId
} from '$lib/types/orbitalVelocity';
import { toHex } from '$lib/orbitalVelocity/colors';
import { hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import { FACTIONS } from './factions';
import { isObject } from './lookTuning';
import { SHIPS } from './ships';
import { temperamentOf } from './temperaments';

/** Nobody in the game has a face. This is what a pilot is known by instead. */
export const HELMETS: Record<HelmetId, HelmetType> = {
	standard: {
		name: 'Standard Issue',
		about: 'Comes free with the ship. Nearly everyone’s first helmet, and plenty of people’s last.'
	},
	fishbowl: {
		name: 'Fishbowl',
		about: 'All visor. A great view in every direction, and nowhere to hide a sandwich.'
	},
	welder: {
		name: 'Faceplate',
		about: 'Flat plates and a narrow slit, from a shipyard that had a lot of hull left over.'
	},
	bucket: {
		name: 'Bucket',
		about: 'Riveted, flat on top, and loud when it rains, which in space is never.'
	},
	wasp: {
		name: 'Wasp',
		about: 'Two big lenses and a pair of antennas. One of them gets the radio.'
	},
	diver: {
		name: 'Deep Diver',
		about: 'Built for the bottom of an ocean. It holds air in, so it works up here too.'
	},
	rally: {
		name: 'Rally',
		about: 'A peak against the sun and a chin that arrives before you do.'
	},
	parade: {
		name: 'Parade Crest',
		about: 'The brush has no use at all, and has to be combed.'
	},
	test: {
		name: 'Test Card',
		about: 'An old television with someone in it. Reception is best near a star.'
	},
	heron: {
		name: 'Heron',
		about: 'The beak is full of filters. Nobody asks what the last one was for.'
	},
	fighter: {
		name: 'Scramble',
		about:
			'For people who fly small ships very fast at larger ones. The hose reaches exactly as far as the seat.'
	},
	trooper: {
		name: 'Boarding Party',
		about:
			'The slit is narrow so nothing gets in. Peripheral vision is what the rest of the squad is for.'
	},
	trucker: {
		name: 'Long Hauler',
		about:
			'Marker lights, a sunshade and two exhausts. It gets the same mileage with or without them.'
	},
	prospector: {
		name: 'Rock Hound',
		about: 'The bars are for the big rocks. The small ones get in and stay with you.'
	},
	lab: {
		name: 'Clean Room',
		about:
			'Keeps you away from the experiment, or the experiment away from you. It depends on the day.'
	},
	ace: {
		name: 'Wing Leader',
		about:
			'What fighter pilots wear, with a mask that makes everything you say sound like an order.',
		unlock: 'destroy-ships'
	},
	stargazer: {
		name: 'Stargazer',
		about:
			'A telescope with room for a head. You see other galaxies fine, and doorframes not at all.',
		unlock: 'survey-planets'
	},
	corsair: {
		name: 'Corsair',
		about: 'Made to frighten freighter crews. The odd tooth cost more than the rest of it.',
		unlock: 'plunder-ships'
	},
	die: {
		name: 'Lucky Six',
		about: 'Always lands six side forward, which is why the bars ask you to take it off.',
		unlock: 'play-dice'
	},
	winged: {
		name: 'Wingfoot',
		about: 'The wings do nothing in space. You still get there faster, or it feels like it.',
		unlock: 'make-jumps'
	},
	dummy: {
		name: 'Crash Test',
		about: 'You are the leading expert on what a ship can’t take.',
		unlock: 'lose-ships'
	},
	boulder: {
		name: 'Boulder',
		about: 'Sit still in an asteroid field and nobody will ever find you.',
		unlock: 'break-rocks'
	},
	mailbox: {
		name: 'Return to Sender',
		about: 'People keep putting things in it. Some of them are even addressed.',
		unlock: 'finish-missions'
	},
	magnet: {
		name: 'Magnet',
		about: 'Keep it away from the instruments, the cutlery and other people’s belts.',
		unlock: 'scoop-cargo'
	},
	warlord: {
		name: 'Warlord',
		about: 'The horns don’t fit through most airlocks. That’s the airlock’s problem.',
		unlock: 'take-tribute'
	},
	owl: {
		name: 'Night Owl',
		about: 'Out here it’s always night, so there was never a good time to stop.',
		unlock: 'fly-minutes'
	},
	birdcage: {
		name: 'Jailbird',
		about: 'Issued by customs after the fifth time. The key is in evidence.',
		unlock: 'get-fined'
	},
	bulb: {
		name: 'Bright Spark',
		about: 'Everyone else’s lights went out. The sunglasses are for you.',
		unlock: 'disable-ships'
	},
	can: {
		name: 'Canned Goods',
		about: 'Best before the date on the bottom, which you can’t read from in there.',
		unlock: 'sell-goods'
	},
	cone: {
		name: 'Road Works',
		about: 'Nobody parks near it. Nobody asks where it came from either.',
		unlock: 'land'
	},
	shark: {
		name: 'Big Fish',
		about: 'It smells one drop of coolant from half a system away.',
		unlock: 'capture-ships'
	},
	duck: {
		name: 'Rubber Duck',
		about: 'Wherever it goes, a line of smaller ships follows.',
		unlock: 'hire-escorts'
	},
	riot: {
		name: 'Riot Act',
		about: 'Bastion hands these to people it would rather have on its side of the shield.',
		unlock: 'standing-blue'
	},
	canary: {
		name: 'Canary',
		about: 'If the bird stops singing, leave. If it starts complaining, that’s only the Shoals.',
		unlock: 'standing-red'
	},
	safe: {
		name: 'Strongbox',
		about: 'Tally keeps the combination, and charges a small fee to let you out for lunch.',
		unlock: 'standing-gold'
	},
	cabinet: {
		name: 'Filing Cabinet',
		about: 'The Registry’s highest honor. Your medal is in the second drawer, under M.',
		unlock: 'standing-white'
	},
	kraken: {
		name: 'Kraken',
		about: 'Every arm has a pocket in mind. They say it used to be a hat.',
		unlock: 'standing-pirates'
	},
	flowerpot: {
		name: 'Late Bloomer',
		about: 'Ostrander owns the flower. You only own the pot.',
		unlock: 'standing-green'
	},
	dish: {
		name: 'Good Reception',
		about: 'Farcall can hear you anywhere now. It could before, but now it’s polite about it.',
		unlock: 'standing-rose'
	},
	drill: {
		name: 'Face First',
		about: 'How Strata does everything, and what it calls a warm welcome.',
		unlock: 'standing-teal'
	},
	pumpkin: {
		name: 'Out of Season',
		about: 'Carved for one night a year and worn for the rest of it. It’s starting to go soft.',
		picked: true
	},
	frog: {
		name: 'Bullfrog',
		about:
			'Sees behind you without turning around. The mouth isn’t a smile, it just goes that way.',
		picked: true
	},
	burger: {
		name: 'Quarter Pounder',
		about: 'Two buns, one pilot. The sesame seeds are load-bearing.',
		picked: true
	},
	globe: {
		name: 'Globetrotter',
		about: 'Shows a planet nobody can place. It still spins if you sneeze.',
		unlock: 'visit-systems'
	},
	tophat: {
		name: 'Old Money',
		about: 'The money is as new as everyone else’s. The monocle is prescription.',
		unlock: 'mission-pay'
	},
	angler: {
		name: 'Anglerfish',
		about: 'The light is for the fish. Please don’t follow it.',
		unlock: 'catch-fish'
	},
	raccoon: {
		name: 'Finders Keepers',
		about: 'Nothing was locked, and nobody said not to.',
		unlock: 'rob-ships'
	},
	dragon: {
		name: 'Here Be Dragons',
		about: 'What old maps drew where nobody came back from. You came back.',
		unlock: 'combat-rating'
	},
	roach: {
		name: 'Roach',
		about: 'Whatever happens to everyone else, this will still be here, looking for crumbs.',
		unlock: 'days-alive'
	},
	skull: {
		name: 'Bad to the Bone',
		about: 'Pirates put this on their flag. It’s different when it’s looking back at them.',
		unlock: 'pirates-in-a-row'
	},
	lighthouse: {
		name: 'Lighthouse',
		about: 'The light has never gone out. Ships keep coming anyway.',
		unlock: 'never-dark'
	},
	underdog: {
		name: 'Underdog',
		about: 'The ears flap in a turn. Nobody bet on it, and somebody got rich.',
		unlock: 'giant-killer'
	},
	clock: {
		name: 'On the Dot',
		about: 'Rings at six, whatever six means out here. There’s no snooze.',
		unlock: 'on-time'
	},
	snail: {
		name: 'Homebody',
		about: 'Why land when you’ve brought the house?',
		unlock: 'no-stops'
	},
	eightball: {
		name: 'Ask Again Later',
		about: 'Knows how every throw will land, and answers in the vaguest way it can.',
		unlock: 'hot-hand'
	},
	teapot: {
		name: 'Storm in a Teacup',
		about: 'Whistles when it’s upset, which is as far as it ever goes.',
		unlock: 'no-harm'
	},
	crate: {
		name: 'This Side Up',
		about: 'It’s a box. There’s nothing in it, officer.',
		unlock: 'smuggler'
	},
	gramophone: {
		name: 'On Repeat',
		about: 'Says everything twice, and the second time in another language.',
		unlock: 'polyglot'
	},
	twoface: {
		name: 'Two Sides',
		about: 'One half smiles for the police and the other for the people they’re after.',
		unlock: 'both-sides'
	},
	piggy: {
		name: 'Piggy Bank',
		about: 'There’s a slot in the top. Shaking you for change is considered rude.',
		unlock: 'shuttle-pay'
	},
	cards: {
		name: 'Full Hand',
		about: 'Five cards, held up where everyone can see them. It’s a bold way to play.',
		unlock: 'win-cards'
	},
	turret: {
		name: 'Broadside',
		about: 'Three big guns that only fire when it’s your turn. Mind your head in doorways.',
		unlock: 'card-streak'
	},
	geode: {
		name: 'Geode',
		about: 'Plain rock on the outside. You’d have to break a lot of them to find another one.',
		found: 'Turns up inside an asteroid, once in a very long while'
	},
	admiral: {
		name: 'Flag Officer',
		about: 'Finely crafted for a special someone. It’s out there somewhere.',
		reserved: true
	},
	dingo: {
		name: 'Stray',
		about: 'Only one was ever made, and it’s still flying around out there.',
		reserved: true
	},
	coronet: {
		name: 'Coronet',
		about: 'Made to measure, for one head only. You’ll know it when you see it.',
		reserved: true
	},
	moon: {
		name: 'Not a Moon',
		about: 'Not sold anywhere. Somebody out there has it on right now.',
		reserved: true
	},
	robot: {
		name: 'Rocket Head',
		about: 'One of a kind. Keep flying and you might run into it.',
		reserved: true
	},
	cat: {
		name: 'Here Kitty',
		about: 'The whiskers are said to be for docking. Only one pilot out there would know.',
		reserved: true
	}
};

export const HELMET_IDS = Object.keys(HELMETS) as HelmetId[];

/** The ones anybody can wear from the start. */
export const OPEN_HELMETS = HELMET_IDS.filter(
	(id) => !HELMETS[id].unlock && !HELMETS[id].found && !HELMETS[id].reserved
);
const CAT_STAND_IN: HelmetId = 'fishbowl';
/** What people wear who haven't picked one, and crews that fly for nobody. */
const USUAL_HELMETS = [...OPEN_HELMETS.filter((id) => !HELMETS[id].picked), CAT_STAND_IN];
export const EARNED_HELMETS = HELMET_IDS.filter((id) => HELMETS[id].unlock);
export const FOUND_HELMETS = HELMET_IDS.filter((id) => HELMETS[id].found);
export const RESERVED_HELMETS = HELMET_IDS.filter((id) => HELMETS[id].reserved);

/** All that a player could ever wear, in the order the Pilot page has them. */
export const PLAYER_HELMETS = [...OPEN_HELMETS, ...EARNED_HELMETS, ...FOUND_HELMETS];

/** Whether a player who has earned or found these may wear a helmet. */
export const mayWear = (id: HelmetId, earned: HelmetId[]): boolean =>
	!HELMETS[id].reserved && ((!HELMETS[id].unlock && !HELMETS[id].found) || earned.includes(id));

export const readEarned = (value: unknown): HelmetId[] =>
	Array.isArray(value)
		? [...EARNED_HELMETS, ...FOUND_HELMETS].filter((id) => value.includes(id))
		: [];

export const HELMET_COLORS: Record<HelmetColor, string> = {
	shell: 'Helmet',
	trim: 'Trim',
	visor: 'Visor',
	suit: 'Suit'
};

const COLOR_IDS = Object.keys(HELMET_COLORS) as HelmetColor[];

/** Colors that go together: helmet, trim, visor and suit. */
const SCHEMES: [shell: string, trim: string, visor: string, suit: string][] = [
	['#e8e6df', '#d9622b', '#f0a63c', '#4b5866'],
	['#2f5f9e', '#e9e4d4', '#ffb648', '#27303d'],
	['#b3312c', '#ece7da', '#5fc4e8', '#3a3d45'],
	['#e3b23c', '#2b2d33', '#59d0c4', '#54483a'],
	['#3f7d5c', '#e6d9b0', '#f2c14e', '#38433d'],
	['#26282e', '#c9a14a', '#e0483e', '#3b3e47'],
	['#8f98a3', '#3d6fb4', '#7fd4ff', '#2f3a4c'],
	['#6b4a8c', '#e7c65a', '#ff8fc7', '#322b40'],
	['#d98a9e', '#f4efe6', '#8fe3ff', '#5b4a5c'],
	['#c07a3e', '#5b3a29', '#9be0a8', '#6a5a45'],
	['#e4ded0', '#2f7f86', '#ff9a5a', '#2e5358'],
	['#5a6b3c', '#d8cfa8', '#f0803c', '#474a35'],
	['#f1f3f5', '#23262c', '#4aa3ff', '#d5dadf'],
	['#17324d', '#ff7a45', '#7df0d0', '#b9c2c9']
];

/** Any of these helmets, in colors that go together. */
export function randomHelmet(
	random: Random = Math.random,
	from: HelmetId[] = USUAL_HELMETS
): PilotHelmet {
	const id = from[Math.floor(random() * from.length)];
	const [shell, trim, visor, suit] = SCHEMES[Math.floor(random() * SCHEMES.length)];
	return { id, colors: { shell, trim, visor, suit } };
}

/** The helmet a pilot wears, which goes by their name until they've picked one. */
export const helmetOf = (picked: PilotHelmet | null | undefined, name: string): PilotHelmet =>
	picked ?? randomHelmet(seededRandom(hashText(`helmet:${name}`)));

/** What a faction's own pilots wear with its color: helmet and suit. */
const UNIFORMS: [shell: string, suit: string][] = [
	['#e4e1d8', '#3d434c'],
	['#8d939b', '#2c3038'],
	['#3a3d44', '#565c66']
];

/** What the crews of armed ships wear, whoever they fly for: small ones and the rest. */
const FIGHTERS: HelmetId[] = ['fighter', 'fighter', 'fighter', 'standard'];
const MILITARY: HelmetId[] = ['trooper', 'trooper', 'fighter', 'welder', 'parade'];
/** Ships shorter than this are fighters, if they're armed for it. */
const FIGHTER_LENGTH = 75;
/** What the crews of freighters wear now and then, besides what their faction does. */
const HAULERS: HelmetId[] = ['trucker', 'trucker', 'trucker'];
/** What everyone else who flies for a faction wears, which goes by what it does. */
const TRADES: Record<FactionId, HelmetId[]> = {
	blue: ['standard', 'trooper', 'rally'],
	red: ['prospector', 'prospector', 'welder', 'bucket'],
	gold: ['trucker', 'standard', 'rally', 'fishbowl'],
	white: ['parade', 'standard', 'fishbowl'],
	pirates: ['corsair', 'corsair', 'bucket', 'welder', 'heron'],
	green: ['lab', 'lab', 'heron', 'fishbowl'],
	rose: ['test', 'wasp', 'standard'],
	teal: ['prospector', 'prospector', 'diver', 'welder']
};

function wornBy(faction?: FactionId | null, shipClass?: ShipClassId): HelmetId[] {
	const usual = faction ? TRADES[faction] : USUAL_HELMETS;
	if (faction === 'pirates' || !shipClass) return usual;
	const ship = SHIPS[shipClass];
	const { id } = temperamentOf(ship, faction);
	if (id === 'warship') return ship.stats.length < FIGHTER_LENGTH ? FIGHTERS : MILITARY;
	return id === 'trader' || id === 'hauler' ? [...HAULERS, ...usual] : usual;
}

/**
 * The helmet of someone nobody is playing, always the same for the same `seed` and ship. It shows
 * what they do, and those who fly for a faction have its color on it.
 */
export function crewHelmet(
	seed: string,
	faction?: FactionId | null,
	shipClass?: ShipClassId
): PilotHelmet {
	const random = seededRandom(hashText(`crew:${seed}`));
	const helmet = randomHelmet(random, wornBy(faction, shipClass));
	if (!faction) return helmet;
	const [shell, suit] = UNIFORMS[Math.floor(random() * UNIFORMS.length)];
	const trim = toHex(FACTIONS[faction].color);
	return { ...helmet, colors: { ...helmet.colors, shell, trim, suit } };
}

/** Reads a helmet that was saved or sent, or null if there's anything wrong with it. */
export function readHelmet(value: unknown): PilotHelmet | null {
	if (!isObject(value) || !isObject(value.colors)) return null;
	const { id, colors } = value;
	const known = HELMET_IDS.find((helmet) => helmet === id);
	const read = COLOR_IDS.map((part) => colors[part]);
	if (!known || !read.every((color) => typeof color === 'string' && /^#[\da-f]{6}$/i.test(color)))
		return null;
	const [shell, trim, visor, suit] = read as string[];
	return { id: known, colors: { shell, trim, visor, suit } };
}
