import { applyCodexEdits } from './codexEdits';
import type { FactionId, ShipClassId, ShipLook } from '$lib/types/orbitalVelocity';
import type { RarityId } from './rarities';
import { SHIPS, type SavedShipLook } from './ships';

/** Someone with a name and a ship that always looks the same. There's only ever one of each around. */
export interface SpecialPilot {
	id: string;
	name: string;
	ship: ShipClassId;
	faction?: FactionId;
	/** What they say when they're hailed. */
	greeting: string;
	/** What they say first when the player comes near: `{player}` is their name and `{ship}` their kind of ship. */
	opener: string;
	/** What's different from others of its class. */
	look: SavedShipLook;
	/** Always arrives with the escorts of its ship's fleet in `FLEETS`. */
	escorted?: boolean;
	/** The ID of the one system they're ever in, where they're always around. Anywhere if left out. */
	home?: string;
	/** Changed from the Codex. */
	rarity: RarityId;
}

export const SPECIAL_PILOTS: SpecialPilot[] = [
	{
		id: 'old-marrow',
		greeting: 'Still flying, still rusting. What do you want?',
		opener: 'That you, {player}? Mind the bits falling off me. I’ll be back for them.',
		name: 'Old Marrow',
		ship: 'blockade-runner',
		rarity: 'common',
		look: {
			finish: 3,
			wear: 0.85,
			damage: 0.12,
			seed: 14,
			colors: { hull: [0.3, 0.16, 0.08], plating: [0.1, 0.09, 0.08], trim: [0.36, 0.27, 0.14] }
		}
	},
	{
		id: 'captain-vesper',
		greeting: 'You have excellent taste in people to call.',
		opener: 'Do slow down, {player}. You’ll want to remember seeing this ship.',
		name: 'Captain Vesper',
		ship: 'kestrel',
		rarity: 'common',
		faction: 'gold',
		look: {
			finish: 2,
			shine: 2,
			panelLines: 0.2,
			colors: { hull: [0.1, 0.02, 0.16], plating: [0.04, 0.03, 0.07], trim: [0.55, 0.38, 0.12] }
		}
	},
	{
		id: 'the-duchess',
		greeting: 'One does not usually take calls. But go on.',
		opener: 'You there, in the {ship}. You may wave as we pass. Once will do.',
		name: 'The Duchess',
		ship: 'liner',
		rarity: 'common',
		faction: 'gold',
		look: {
			finish: 2,
			shine: 1.8,
			panelLines: 0.15,
			colors: { hull: [0.78, 0.74, 0.66], plating: [0.3, 0.02, 0.06], trim: [0.65, 0.45, 0.14] }
		}
	},
	{
		id: 'iron-bettina',
		greeting: 'Make it quick. I’m not in the mood, and I’m never in the mood.',
		opener: 'I see you, {ship}. Keep your distance and we’ll get along fine.',
		name: 'Iron Bettina',
		ship: 'gunboat',
		rarity: 'common',
		faction: 'red',
		home: 'lowtide',
		look: {
			finish: 1,
			wear: 0.5,
			seed: 33,
			colors: { hull: [0.12, 0.12, 0.13], plating: [0.28, 0.03, 0.02], trim: [0.5, 0.48, 0.45] }
		}
	},
	{
		id: 'the-commodore',
		greeting: 'The Commodore speaking. Stand up straight, I can hear it.',
		opener: 'You in the {ship}! Straighten up that course. Better. Carry on.',
		name: 'The Commodore',
		ship: 'cruiser',
		rarity: 'common',
		faction: 'blue',
		look: {
			finish: 1,
			shine: 1.4,
			colors: { hull: [0.05, 0.09, 0.2], plating: [0.5, 0.5, 0.48], trim: [0.6, 0.44, 0.15] }
		}
	},
	{
		id: 'two-penny-joe',
		greeting: 'Got anything you don’t want? I’ll give you two for it.',
		opener:
			'{player}! Just who I was after. You haven’t seen a crate go by? Slightly dented, definitely mine.',
		name: 'Two-Penny Joe',
		ship: 'light-freighter',
		rarity: 'common',
		look: {
			wear: 1,
			seed: 8,
			colors: {
				hull: [0.2, 0.28, 0.12],
				plating: [0.26, 0.12, 0.05],
				crates: [0.4, 0.3, 0.05],
				otherCrates: [0.3, 0.06, 0.18]
			}
		}
	},
	{
		id: 'doctor-lumen',
		greeting: 'Oh, hello! Are you seeing these readings too?',
		opener:
			'Hello, {player}! Would you mind holding still? You’re in front of a very interesting star.',
		name: 'Doctor Lumen',
		ship: 'pathfinder',
		rarity: 'common',
		faction: 'white',
		look: {
			finish: 2,
			shine: 1.6,
			colors: { hull: [0.08, 0.3, 0.3], plating: [0.6, 0.6, 0.58], windows: [0.4, 1, 0.85] }
		}
	},
	{
		id: 'grandmother-ash',
		greeting: 'Are you eating enough, dear? You look thin on the scanner.',
		opener: 'There you are, {player}. Have you got a spare jumper on board? It’s cold out here.',
		name: 'Grandmother Ash',
		ship: 'tanker',
		rarity: 'common',
		faction: 'gold',
		look: {
			finish: 3,
			wear: 0.6,
			seed: 21,
			colors: { hull: [0.09, 0.085, 0.08], plating: [0.35, 0.33, 0.3], trim: [0.5, 0.2, 0.04] }
		}
	},
	{
		id: 'quickstep',
		greeting: 'Hi! Can’t stop! Bye!',
		opener: 'Behind you! Beside you! Past you! Morning, {player}!',
		name: 'Quickstep',
		ship: 'scout',
		rarity: 'common',
		look: {
			finish: 2,
			shine: 2.2,
			panelLines: 0.1,
			colors: { hull: [0.02, 0.4, 0.16], plating: [0.7, 0.7, 0.66], trim: [0.06, 0.06, 0.07] }
		}
	},
	{
		id: 'widow-tern',
		greeting: '… I’m listening.',
		opener: '{player}. … Fly safe.',
		name: 'Widow Tern',
		ship: 'heavy-fighter',
		rarity: 'common',
		faction: 'white',
		look: {
			finish: 3,
			damage: 0.18,
			wear: 0.4,
			seed: 27,
			colors: { hull: [0.02, 0.02, 0.025], plating: [0.05, 0.05, 0.06], trim: [0.7, 0.7, 0.72] }
		}
	},
	{
		id: 'shortcut-cass',
		greeting:
			'Yes, it’s supposed to make that noise. And whatever they say I owe, I already paid it.',
		opener: 'Hey, {player}! If anyone asks, I went the other way. I was very quick about it.',
		name: 'Shortcut Cass',
		ship: 'pigeon',
		rarity: 'mythical',
		look: {}
	},
	{
		id: 'the-substitute',
		greeting:
			'Hello, this is the captain. Yes, a real one. No, you can’t speak to a grown-up.',
		opener:
			'Attention, {ship}! We’re on a school trip. Everybody wave! No, Timmy, not that button.',
		name: 'The Substitute',
		ship: 'field-trip',
		rarity: 'mythical',
		look: {}
	},
	{
		id: 'lefty-the-dingo',
		greeting:
			'Lefty the Dingo. Yes, the one you’ve heard about. Hand over the cargo and we all go home.',
		opener:
			'One {ship}, all on its own. Don’t mind us, {player}, we’re only guessing what’s in your hold.',
		name: 'Lefty the Dingo',
		ship: 'jawbone',
		rarity: 'rare',
		faction: 'pirates',
		escorted: true,
		look: {}
	},
	{
		id: 'the-committee',
		greeting:
			'We are the Blargh. We have voted, and you will be joining us. Objecting is pointless, but there is a form.',
		opener: 'Attention, {ship}. A motion to greet you has passed, eleven votes to four. Greetings.',
		name: 'The Committee',
		ship: 'blargh-cube',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'station-manager-grint',
		greeting:
			'This is not a moon, and that is not a weak point. Move along before I have to fill in a report.',
		opener: '{ship}, you’re in a no-parking zone. All of this is a no-parking zone.',
		name: 'Station Manager Grint',
		ship: 'the-orb',
		rarity: 'time-lost',
		look: {}
	},
	{
		id: 'miss-prim',
		greeting:
			'Scanning your transmission for indecency. Oh. Oh my. Please hold while I look away.',
		opener: 'Good day, {player}. I notice your engines are showing. I shall say no more about it.',
		name: 'Miss Prim',
		ship: 'chaperone',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'red-seven',
		greeting: 'Red Seven standing by. Has anyone seen Red Six? He had the map.',
		opener:
			'Red Six, is that you? No? Sorry, {player}. If you see him, tell him we’re still waiting.',
		name: 'Red Seven',
		ship: 'extra-wing',
		rarity: 'rare',
		faction: 'red',
		look: {}
	},
	{
		id: 'pilot-4471',
		greeting:
			'Bomber 4471 reporting. I clipped the hangar door again, so if anyone asks, it was like that already.',
		opener: 'Heads up, {ship}, wide load coming through. I’m told it’s the wings.',
		name: 'Pilot 4471',
		ship: 'toe-stubber',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'pilot-4472',
		greeting:
			'Fighter 4472. No shield, no jump drive, and 4471 has the only map. This is fine. Everything is fine.',
		opener:
			'Hi, {player}. Could I fly next to you for a bit? You have a shield. I’d like to be near a shield.',
		name: 'Pilot 4472',
		ship: 'toe-fighter',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'nibbles',
		greeting:
			'Interceptor 4473. The call sign is Nibbles. I did not pick it, and I only bit the one freighter.',
		opener: 'Nice {ship}. Looks crunchy. Sorry! Sorry. Force of habit.',
		name: 'Nibbles',
		ship: 'toe-biter',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'captain-velour',
		greeting:
			'Captain Velour speaking. She’s built like a banquet hall and handles like a tea room. Now, has anyone seen a comet about?',
		opener:
			'Good evening, {player}. The band is playing and the soup is hot. Do keep the {ship} off the promenade deck.',
		name: 'Captain Velour',
		ship: 'maiden-voyage',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'head-housekeeper',
		greeting:
			'Stand clear of the nozzle. Last week someone left it on blow and we buried a moon in dust.',
		opener: 'Look at the state of that {ship}. Hold still, {player}, this will only take a minute.',
		name: 'The Head Housekeeper',
		ship: 'spring-clean',
		rarity: 'mythical',
		look: {}
	},
	{
		id: 'kenji-blaze',
		greeting:
			'ROCKET! SALUTE! GREETING! Sorry, the robot only answers if I shout what it’s doing.',
		opener: 'ROBOT! WAVE! There, did it wave? Hello, {player}!',
		name: 'Kenji Blaze',
		ship: 'space-robot',
		rarity: 'rare',
		faction: 'white',
		look: {}
	}
];

export function specialLook(id: string): ShipLook | null {
	const pilot = SPECIAL_PILOTS.find((one) => one.id === id);
	if (!pilot) return null;
	const { look } = SHIPS[pilot.ship];
	return {
		...look,
		...pilot.look,
		colors: { ...look.colors, ...pilot.look.colors },
		details: { ...look.details, ...pilot.look.details }
	};
}

applyCodexEdits('pilot', SPECIAL_PILOTS);
