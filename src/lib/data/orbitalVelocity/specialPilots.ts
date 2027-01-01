import { applyCodexEdits } from './codexEdits';
import type { FactionId, PilotHelmet, ShipClassId, ShipLook } from '$lib/types/orbitalVelocity';
import type { RarityId } from './rarities';
import { SHIPS, type SavedShipLook } from './ships';
import { SPECIAL_SHIP_PILOTS } from './specialShipPilots';

/** Someone with a name and a ship that always looks the same. There's only ever one of each around. */
export interface SpecialPilot {
	id: string;
	name: string;
	everydayName?: boolean;
	/** What they wear, shown when they're hailed. */
	helmet: PilotHelmet;
	ship: ShipClassId;
	faction?: FactionId;
	/** What they say when they're hailed. */
	greeting: string;
	/** What they say first when the player comes near: `{player}` is their name and `{ship}` their kind of ship. */
	opener: string;
	/** What they say as they leave, for those who only ever come to protect someone. */
	farewell?: string;
	/** What's different from others of its class. */
	look: SavedShipLook;
	/** Always arrives with the escorts of its ship's fleet in `FLEETS`. */
	escorted?: boolean;
	/** What their escorts of a class are called, if not by the pilot's name. */
	escortNames?: Partial<Record<ShipClassId, string>>;
	/** What their ship launches from its hangar instead of the usual craft, each with a number after the name. */
	launches?: { ship: ShipClassId; name: string };
	/** The ID of the one system they're ever in, where they're always around. Anywhere if left out. */
	home?: string;
	/** Changed from the Codex. */
	rarity: RarityId;
}

export const SPECIAL_PILOTS: SpecialPilot[] = [
	{
		id: 'old-marrow',
		helmet: {
			id: 'diver',
			colors: { shell: '#8a4f2c', trim: '#4a423a', visor: '#c9a35a', suit: '#3d3530' }
		},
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
		helmet: {
			id: 'parade',
			colors: { shell: '#4a1d6b', trim: '#d0a650', visor: '#ff9ad5', suit: '#2b2333' }
		},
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
		helmet: {
			id: 'coronet',
			colors: { shell: '#efe6d0', trim: '#c9993f', visor: '#a8324f', suit: '#6a1730' }
		},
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
		helmet: {
			id: 'welder',
			colors: { shell: '#3b3c3f', trim: '#8e2018', visor: '#ff5a3c', suit: '#2a2a2d' }
		},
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
		helmet: {
			id: 'admiral',
			colors: { shell: '#22365e', trim: '#e8e2d0', visor: '#d6b35a', suit: '#1b2740' }
		},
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
		helmet: {
			id: 'bucket',
			colors: { shell: '#7d8f4a', trim: '#a0622e', visor: '#ffd257', suit: '#6b4a2c' }
		},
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
		helmet: {
			id: 'stargazer',
			colors: { shell: '#dfe6e4', trim: '#2a9a96', visor: '#7dffd8', suit: '#2f6f70' }
		},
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
		helmet: {
			id: 'standard',
			colors: { shell: '#6b655e', trim: '#c8642a', visor: '#ffb468', suit: '#8a7a68' }
		},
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
		helmet: {
			id: 'winged',
			colors: { shell: '#1fae62', trim: '#f0f0ea', visor: '#c8ff5a', suit: '#1d2321' }
		},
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
		helmet: {
			id: 'heron',
			colors: { shell: '#17181b', trim: '#d8dade', visor: '#9fb4c8', suit: '#101114' }
		},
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
		helmet: {
			id: 'die',
			colors: { shell: '#8a93a0', trim: '#e0795a', visor: '#9be0c0', suit: '#4c5560' }
		},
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
		helmet: {
			id: 'standard',
			colors: { shell: '#f2b91d', trim: '#23262c', visor: '#8fd8ff', suit: '#3a5f8a' }
		},
		greeting: 'Hello, this is the captain. Yes, a real one. No, you can’t speak to a grown-up.',
		opener:
			'Attention, {ship}! We’re on a school trip. Everybody wave! No, Timmy, not that button.',
		name: 'The Substitute',
		ship: 'field-trip',
		rarity: 'mythical',
		look: {}
	},
	{
		id: 'lefty-the-dingo',
		helmet: {
			id: 'dingo',
			colors: { shell: '#e0641c', trim: '#ece0c4', visor: '#e03a2c', suit: '#3a2a22' }
		},
		greeting:
			'Lefty the Dingo. Yes, the one you’ve heard about. Hand over the cargo and we all go home.',
		opener:
			'One {ship}, all on its own. Don’t mind us, {player}, we’re only guessing what’s in your hold.',
		name: 'Lefty the Dingo',
		ship: 'jawbone',
		rarity: 'rare',
		faction: 'pirates',
		escorted: true,
		escortNames: { knucklebone: 'Milo', hambone: 'Mochi' },
		launches: { ship: 'wishbone', name: 'Lefty’s Wrath' },
		look: {}
	},
	{
		id: 'the-committee',
		helmet: {
			id: 'test',
			colors: { shell: '#3a403c', trim: '#5fae5a', visor: '#7dff6a', suit: '#23282a' }
		},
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
		helmet: {
			id: 'moon',
			colors: { shell: '#9aa0a6', trim: '#3a3f45', visor: '#ff6a5a', suit: '#2a2d31' }
		},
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
		helmet: {
			id: 'heron',
			colors: { shell: '#f0dde2', trim: '#8f5d7c', visor: '#d8c6ff', suit: '#6b5570' }
		},
		greeting: 'Scanning your transmission for indecency. Oh. Oh my. Please hold while I look away.',
		opener: 'Good day, {player}. I notice your engines are showing. I shall say no more about it.',
		name: 'Miss Prim',
		ship: 'chaperone',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'red-seven',
		helmet: {
			id: 'ace',
			colors: { shell: '#eceae2', trim: '#c8322a', visor: '#f0a43c', suit: '#d87a30' }
		},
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
		helmet: {
			id: 'ace',
			colors: { shell: '#5c6470', trim: '#23262b', visor: '#5fe07a', suit: '#33383f' }
		},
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
		helmet: {
			id: 'fishbowl',
			colors: { shell: '#8a929c', trim: '#3c434c', visor: '#9be0ff', suit: '#4b525b' }
		},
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
		helmet: {
			id: 'wasp',
			colors: { shell: '#4e5660', trim: '#e6e2d6', visor: '#ff5a4a', suit: '#2c3036' }
		},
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
		helmet: {
			id: 'diver',
			colors: { shell: '#d0a24a', trim: '#7a1f2e', visor: '#9fd8c8', suit: '#2a2540' }
		},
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
		helmet: {
			id: 'diver',
			colors: { shell: '#f4f6f7', trim: '#4aa7c8', visor: '#bff0ff', suit: '#3b7f9c' }
		},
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
		helmet: {
			id: 'robot',
			colors: { shell: '#f3f3ef', trim: '#d8342c', visor: '#ffd23c', suit: '#2d55b0' }
		},
		greeting: 'ROCKET! SALUTE! GREETING! Sorry, the robot only answers if I shout what it’s doing.',
		opener: 'ROBOT! WAVE! There, did it wave? Hello, {player}!',
		name: 'Kenji Blaze',
		ship: 'space-robot',
		rarity: 'rare',
		faction: 'white',
		look: {}
	},
	{
		id: 'capn-hector',
		helmet: {
			id: 'heron',
			colors: { shell: '#c8281e', trim: '#f2c230', visor: '#ffe9a8', suit: '#1f5fae' }
		},
		greeting: 'Cap’n Hector here. Have you registered yet? Squawk!',
		opener: 'Ahoy, {player}! That’s a fine {ship}. Is it registered?',
		name: 'Cap’n Hector',
		ship: 'kingfisher',
		rarity: 'never',
		look: {
			finish: 2,
			colors: { hull: [0.5, 0.03, 0.02], plating: [0.03, 0.12, 0.42], trim: [0.8, 0.48, 0.03] }
		}
	},
	{
		id: 'admiral-merrow',
		helmet: {
			id: 'standard',
			colors: { shell: '#1d2024', trim: '#8c2f22', visor: '#e8ecef', suit: '#3a3f45' }
		},
		greeting: 'Bastion wants this ship back. Bastion is welcome to come and ask.',
		opener: 'Small ship, {player}. Bring friends if you mean to try anything.',
		name: 'Admiral Merrow',
		ship: 'dreadnought',
		rarity: 'never',
		look: {
			finish: 1,
			wear: 0.7,
			damage: 0.1,
			seed: 71,
			colors: { hull: [0.05, 0.055, 0.06], plating: [0.13, 0.13, 0.14], trim: [0.42, 0.06, 0.03] }
		}
	},
	{
		id: 'aunt-verity',
		helmet: {
			id: 'trucker',
			colors: { shell: '#7a3f6d', trim: '#f0d9a8', visor: '#bfe6ff', suit: '#3c2a44' }
		},
		greeting: 'I’m not anybody’s aunt, dear. It just stuck.',
		opener: 'Not on my shift. Get behind me, {player}, and mind your shield.',
		farewell: 'There. Eat something, {player}, and get that hull looked at.',
		name: 'Aunt Verity',
		ship: 'corvette',
		rarity: 'never',
		look: {
			finish: 2,
			wear: 0.3,
			colors: { hull: [0.22, 0.05, 0.18], plating: [0.1, 0.05, 0.1], trim: [0.78, 0.6, 0.3] }
		}
	},
	{
		id: 'sir-tobias-quill',
		helmet: {
			id: 'parade',
			colors: { shell: '#dfe4ea', trim: '#2f6fd0', visor: '#ffe08a', suit: '#1f3358' }
		},
		greeting: 'Sir Tobias Quill, at your service. The title is real. The estate is not.',
		opener: 'Unhand that {ship}! I say, {player}, do leave one for me.',
		farewell: 'Splendid sport, {player}. No thanks needed. A small statue, perhaps.',
		name: 'Sir Tobias Quill',
		ship: 'kestrel',
		rarity: 'never',
		look: {
			finish: 2,
			shine: 2,
			colors: { hull: [0.72, 0.75, 0.8], plating: [0.04, 0.12, 0.42], trim: [0.8, 0.6, 0.12] }
		}
	},
	{
		id: 'the-lamplighter',
		helmet: {
			id: 'bulb',
			colors: { shell: '#23262b', trim: '#ffb545', visor: '#ffd98a', suit: '#15171a' }
		},
		greeting: '… You’re all right now. Go on.',
		opener: 'I saw your light, {player}. Stay close.',
		farewell: 'Keep your light on, {player}.',
		name: 'The Lamplighter',
		ship: 'sextant',
		rarity: 'never',
		look: {
			finish: 3,
			wear: 0.5,
			colors: { hull: [0.02, 0.022, 0.026], plating: [0.05, 0.05, 0.055], trim: [1, 0.5, 0.08] }
		}
	},
	{
		id: 'brass-magda',
		helmet: {
			id: 'welder',
			colors: { shell: '#b8862f', trim: '#3b2a18', visor: '#7df0c8', suit: '#5a3a22' }
		},
		greeting: 'Somebody helped me out once, when I was flying something that small. Pass it on.',
		opener: 'Pick on something with guns! {player}, sit back. This won’t take long.',
		farewell: 'That’s them told. Your turn next time, {player}. Not for me. For somebody.',
		name: 'Brass Magda',
		ship: 'destroyer',
		rarity: 'never',
		look: {
			finish: 1,
			wear: 0.45,
			seed: 33,
			colors: { hull: [0.42, 0.24, 0.05], plating: [0.12, 0.08, 0.05], trim: [0.1, 0.5, 0.36] }
		}
	},
	{
		id: 'barnaby-plume',
		helmet: {
			id: 'tophat',
			colors: { shell: '#4a1838', trim: '#e0a63c', visor: '#8ff0e2', suit: '#1f5a5c' }
		},
		greeting:
			'Ah, a customer! Or a thief. Come closer either way. Nothing I sell is useful, and all of it is expensive.',
		opener:
			'{player}! Of all the places we could have run into each other. Do you like nice things?',
		name: 'Barnaby Plume',
		ship: 'gimcrack',
		rarity: 'never',
		look: {}
	},
	...SPECIAL_SHIP_PILOTS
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

/** Those whose ship doesn't look like the others of its class. */
export const PAINTED_PILOTS = SPECIAL_PILOTS.filter(({ look }) => Object.keys(look).length);
