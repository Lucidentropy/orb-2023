import type {
	FactionId,
	HelmetColor,
	HelmetId,
	HelmetType,
	PilotHelmet,
	PilotSave,
	ShipClassId
} from '$lib/types/orbitalVelocity';
import { toHex } from '$lib/orbitalVelocity/colors';
import { hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import { FACTIONS } from './factions';
import { isObject } from './lookTuning';
import { STANDING_LIMIT } from './record';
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
	cat: {
		name: 'Here Kitty',
		about: 'The whiskers are said to be for docking. The bow is just a bow.'
	},
	ace: {
		name: 'Wing Leader',
		about:
			'What fighter pilots wear, with a mask that makes everything you say sound like an order.',
		unlock: { by: { record: 'shipsDestroyed' }, count: 25, how: 'Destroy 25 ships' }
	},
	stargazer: {
		name: 'Stargazer',
		about:
			'A telescope with room for a head. You see other galaxies fine, and doorframes not at all.',
		unlock: { by: { record: 'planetsSurveyed' }, count: 10, how: 'Survey 10 planets' }
	},
	corsair: {
		name: 'Corsair',
		about: 'Made to frighten freighter crews. The odd tooth cost more than the rest of it.',
		unlock: { by: { record: 'shipsPlundered' }, count: 5, how: 'Plunder 5 boarded ships' }
	},
	die: {
		name: 'Lucky Six',
		about: 'Always lands six side forward, which is why the bars ask you to take it off.',
		unlock: { by: { record: 'gamesPlayed' }, count: 20, how: 'Play 20 games in bars' }
	},
	winged: {
		name: 'Wingfoot',
		about: 'The wings do nothing in space. You still get there faster, or it feels like it.',
		unlock: { by: { record: 'jumps' }, count: 100, how: 'Make 100 jumps' }
	},
	dummy: {
		name: 'Crash Test',
		about: 'You are the leading expert on what a ship can’t take.',
		unlock: {
			by: { record: 'timesDestroyed' },
			count: 10,
			how: 'Have your ship destroyed 10 times'
		}
	},
	boulder: {
		name: 'Boulder',
		about: 'Sit still in an asteroid field and nobody will ever find you.',
		unlock: { by: { record: 'rocksBroken' }, count: 100, how: 'Break 100 rocks' }
	},
	mailbox: {
		name: 'Return to Sender',
		about: 'People keep putting things in it. Some of them are even addressed.',
		unlock: { by: { record: 'missionsDone' }, count: 50, how: 'Finish 50 missions' }
	},
	magnet: {
		name: 'Magnet',
		about: 'Keep it away from the instruments, the cutlery and other people’s belts.',
		unlock: { by: { record: 'tonsScooped' }, count: 100, how: 'Pick up 100 tons in space' }
	},
	warlord: {
		name: 'Warlord',
		about: 'The horns don’t fit through most airlocks. That’s the airlock’s problem.',
		unlock: { by: { record: 'portsDominated' }, count: 3, how: 'Make 3 ports pay you tribute' }
	},
	owl: {
		name: 'Night Owl',
		about: 'Out here it’s always night, so there was never a good time to stop.',
		unlock: { by: { record: 'minutesPlayed' }, count: 1200, how: 'Fly for 1,200 minutes' }
	},
	birdcage: {
		name: 'Jailbird',
		about: 'Issued by customs after the fifth time. The key is in evidence.',
		unlock: { by: { record: 'timesFined' }, count: 5, how: 'Get caught with contraband 5 times' }
	},
	bulb: {
		name: 'Bright Spark',
		about: 'Everyone else’s lights went out. The sunglasses are for you.',
		unlock: { by: { record: 'shipsDisabled' }, count: 50, how: 'Disable 50 ships' }
	},
	can: {
		name: 'Canned Goods',
		about: 'Best before the date on the bottom, which you can’t read from in there.',
		unlock: { by: { record: 'tonsSold' }, count: 1000, how: 'Sell 1,000 tons of goods' }
	},
	cone: {
		name: 'Road Works',
		about: 'Nobody parks near it. Nobody asks where it came from either.',
		unlock: { by: { record: 'landings' }, count: 200, how: 'Land 200 times' }
	},
	shark: {
		name: 'Big Fish',
		about: 'It smells one drop of coolant from half a system away.',
		unlock: { by: { record: 'shipsCaptured' }, count: 5, how: 'Capture 5 ships' }
	},
	duck: {
		name: 'Rubber Duck',
		about: 'Wherever it goes, a line of smaller ships follows.',
		unlock: { by: { record: 'escortsHired' }, count: 10, how: 'Hire 10 escorts' }
	},
	riot: {
		name: 'Riot Act',
		about: 'Bastion hands these to people it would rather have on its side of the shield.',
		unlock: {
			by: { standing: 'blue' },
			count: STANDING_LIMIT,
			how: 'Get your standing with Bastion Fleet Services as high as it goes'
		}
	},
	canary: {
		name: 'Canary',
		about: 'If the bird stops singing, leave. If it starts complaining, that’s only the Shoals.',
		unlock: {
			by: { standing: 'red' },
			count: STANDING_LIMIT,
			how: 'Get your standing with the Shoals Cooperative as high as it goes'
		}
	},
	safe: {
		name: 'Strongbox',
		about: 'Tally keeps the combination, and charges a small fee to let you out for lunch.',
		unlock: {
			by: { standing: 'gold' },
			count: STANDING_LIMIT,
			how: 'Get your standing with Tally Mercantile as high as it goes'
		}
	},
	cabinet: {
		name: 'Filing Cabinet',
		about: 'The Registry’s highest honor. Your medal is in the second drawer, under M.',
		unlock: {
			by: { standing: 'white' },
			count: STANDING_LIMIT,
			how: 'Get your standing with the Crown Registry as high as it goes'
		}
	},
	kraken: {
		name: 'Kraken',
		about: 'Every arm has a pocket in mind. They say it used to be a hat.',
		unlock: {
			by: { standing: 'pirates' },
			count: STANDING_LIMIT,
			how: 'Get your standing with the pirates as high as it goes'
		}
	},
	flowerpot: {
		name: 'Late Bloomer',
		about: 'Ostrander owns the flower. You only own the pot.',
		unlock: {
			by: { standing: 'green' },
			count: STANDING_LIMIT,
			how: 'Get your standing with Ostrander Life Sciences as high as it goes'
		}
	},
	dish: {
		name: 'Good Reception',
		about: 'Farcall can hear you anywhere now. It could before, but now it’s polite about it.',
		unlock: {
			by: { standing: 'rose' },
			count: STANDING_LIMIT,
			how: 'Get your standing with Farcall Relay as high as it goes'
		}
	},
	drill: {
		name: 'Face First',
		about: 'How Strata does everything, and what it calls a warm welcome.',
		unlock: {
			by: { standing: 'teal' },
			count: STANDING_LIMIT,
			how: 'Get your standing with Strata Consolidated as high as it goes'
		}
	},
	admiral: {
		name: 'Flag Officer',
		about:
			'A cap for a helmet that already has a top. The moustache is brass and regulation length.',
		reserved: true
	},
	dingo: {
		name: 'Dingo',
		about: 'The bite out of the ear was there when he got it. The teeth he added.',
		reserved: true
	},
	coronet: {
		name: 'Coronet',
		about:
			'Airtight to nine points. The pearls are real and there is a list of who has touched them.',
		reserved: true
	},
	moon: {
		name: 'Not a Moon',
		about: 'Fully operational, with a trench at eye height that is not to be discussed.',
		reserved: true
	},
	robot: {
		name: 'Rocket Head',
		about: 'Matches the robot. If it’s lost, the robot has a bigger one.',
		reserved: true
	}
};

export const HELMET_IDS = Object.keys(HELMETS) as HelmetId[];

/** The ones anybody can wear from the start. */
export const OPEN_HELMETS = HELMET_IDS.filter((id) => !HELMETS[id].unlock && !HELMETS[id].reserved);
export const EARNED_HELMETS = HELMET_IDS.filter((id) => HELMETS[id].unlock);
export const RESERVED_HELMETS = HELMET_IDS.filter((id) => HELMETS[id].reserved);

/** All that a player could ever wear, in the order the Helmet tab has them. */
export const PLAYER_HELMETS = [...OPEN_HELMETS, ...EARNED_HELMETS];

/** Whether a player who has earned these may wear a helmet. */
export const mayWear = (id: HelmetId, earned: HelmetId[]): boolean =>
	!HELMETS[id].reserved && (!HELMETS[id].unlock || earned.includes(id));

type Deeds = Pick<PilotSave, 'record' | 'standing' | 'helmets'>;

/** How far a pilot is toward a helmet, up to what it takes. */
export function progressOf(id: HelmetId, { record, standing, helmets }: Deeds): number {
	const { unlock } = HELMETS[id];
	if (!unlock) return 0;
	if (helmets.includes(id)) return unlock.count;
	const { by } = unlock;
	const so = ('record' in by ? record[by.record] : standing[by.standing]) ?? 0;
	return Math.max(0, Math.min(unlock.count, Math.floor(so)));
}

/** Gives a pilot the helmets they've done enough for. */
export function withEarned<Save extends Deeds>(save: Save): Save {
	const earned = EARNED_HELMETS.filter(
		(id) => !save.helmets.includes(id) && progressOf(id, save) >= HELMETS[id].unlock!.count
	);
	return earned.length ? { ...save, helmets: [...save.helmets, ...earned] } : save;
}

export const readEarned = (value: unknown): HelmetId[] =>
	Array.isArray(value) ? EARNED_HELMETS.filter((id) => value.includes(id)) : [];

export const HELMET_COLORS: Record<HelmetColor, string> = {
	shell: 'Helmet',
	trim: 'Trim',
	visor: 'Visor and lights',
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
	from: HelmetId[] = OPEN_HELMETS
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
	const usual = faction ? TRADES[faction] : OPEN_HELMETS;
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
