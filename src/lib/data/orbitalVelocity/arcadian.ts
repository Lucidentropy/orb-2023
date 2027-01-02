import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { CrewId, PilotSave, RecordId, SystemObject } from '$lib/types/orbitalVelocity';
import type { CardBook, CardId, CardInvite, CardRarity, Opponent } from '$lib/types/ovArcadian';
import {
	CARD_GAME,
	CARD_IDS,
	CARDS,
	DECK_SIZE,
	isCard,
	isPerson,
	isStatus,
	mostOf,
	spread,
	STARTER,
	tally
} from './arcadianCards';
import { turnAt } from './barLife';
import { CREW } from './crew';
import { HECTOR } from './hector';
import { isObject } from './lookTuning';
import { REGIONS } from './regions';
import { ROAMERS, roamersIn } from './roamers';
import { SHIPS } from './ships';
import { SPECIAL_PILOTS, type SpecialPilot } from './specialPilots';
import { findSystem, SYSTEMS } from './systems';

type Player = Omit<Opponent, 'helmet' | 'deck'> &
	Partial<Pick<Opponent, 'helmet'>> & {
		deck: Record<CardId, number>;
		/** Only turns up where the pilot of that name is. */
		travels?: boolean;
	};

const REGULARS: Player[] = [
	{
		id: 'nils',
		name: 'Nils',
		about:
			'Loads freighters at the docks. Plays on his break, which has been going on for a while.',
		helmet: {
			id: 'trucker',
			colors: { shell: '#c9772f', trim: '#e9e2d0', visor: '#6b4a2a', suit: '#4f5a66' }
		},
		shipClass: 'handcart',
		level: 1,
		hull: 1950,
		reactor: 6,
		deck: { 'pulse-laser': 4, autocannon: 3, torpedo: 1, 'patch-kit': 2, 'spare-shield': 2 },
		opener: 'Sit down, sit down. I’ve got ten minutes. I’ve always got ten minutes.',
		wins: 'Well, would you look at that. Same again?',
		loses: 'Ah, my break’s over anyway.'
	},
	{
		id: 'pia',
		name: 'Pia',
		about: 'Fixes landing gear all day. Would rather break something for once.',
		helmet: {
			id: 'welder',
			colors: { shell: '#5f7a52', trim: '#e0b84a', visor: '#ffcf5a', suit: '#39424c' }
		},
		shipClass: 'jitney',
		level: 1,
		hull: 2100,
		reactor: 6,
		deck: {
			'pulse-laser': 3,
			autocannon: 4,
			'patch-kit': 3,
			'naval-battery': 1,
			'spare-cells': 2,
			'bolted-plates': 1
		},
		opener: 'I’ve fixed forty ships this week. Let me shoot at one.',
		wins: 'That felt great. No offense.',
		loses: 'I could fix that, you know. Your turn to buy.'
	},
	{
		id: 'ollo',
		name: 'Ollo',
		about: 'A courier with a parcel on the next stool. Looks at the clock a lot.',
		helmet: {
			id: 'rally',
			colors: { shell: '#3f8fb5', trim: '#f0efe9', visor: '#20242c', suit: '#c14f3a' }
		},
		shipClass: 'courier',
		level: 1,
		hull: 2100,
		reactor: 7,
		deck: { torpedo: 4, 'pulse-laser': 3, 'evasive-burn': 3, 'spare-cells': 2, 'decoy-flares': 1 },
		opener: 'Quick one? It has to be a quick one.',
		wins: 'Ha! And I’m still on time. Nearly.',
		loses: 'If anyone asks, I was never here.'
	},
	{
		id: 'bex',
		name: 'Bex',
		about: 'Runs the kitchen in the back. Something is always about to burn.',
		helmet: {
			id: 'teapot',
			colors: { shell: '#d8d3c4', trim: '#b5472f', visor: '#2a2320', suit: '#7a8a5c' }
		},
		shipClass: 'milk-run',
		level: 2,
		hull: 3450,
		reactor: 9,
		deck: {
			'fire-bomb': 3,
			'pulse-laser': 3,
			torpedo: 2,
			'rotary-cannon': 2,
			'patch-kit': 2,
			'spare-cells': 1
		},
		opener: 'Quick, before the soup boils over.',
		wins: 'And the soup’s fine! Best day all week.',
		loses: 'That’s the soup gone, then. Worth it.'
	},
	{
		id: 'tomas',
		name: 'Tomas',
		about: 'Retired from hauling ore. Tells you about it while he deals.',
		helmet: {
			id: 'prospector',
			colors: { shell: '#b08a3e', trim: '#4a4038', visor: '#8fd0c8', suit: '#6a4a38' }
		},
		shipClass: 'light-freighter',
		level: 2,
		hull: 3800,
		reactor: 9,
		deck: {
			'heavy-laser': 3,
			'bolted-plates': 3,
			autocannon: 3,
			'patch-kit': 2,
			'mass-driver': 1,
			'spare-cells': 1
		},
		opener: 'Did I tell you about the time with the two moons? No? Sit.',
		wins: 'Forty years of hauling. You learn to wait.',
		loses: 'Reminds me of a rock I lost once. Good rock.'
	},
	{
		id: 'yun',
		name: 'Yun',
		about: 'Works the scanners on the night shift, and hasn’t gone to bed yet.',
		helmet: {
			id: 'dish',
			colors: { shell: '#7466a8', trim: '#d9d6e8', visor: '#6fe0d0', suit: '#30384a' }
		},
		shipClass: 'courier',
		level: 2,
		hull: 3900,
		reactor: 9,
		deck: {
			'sensor-disruptor': 2,
			'pulse-laser': 2,
			'heavy-laser': 3,
			'plasma-cannon': 1,
			'emp-torpedo': 2,
			torpedo: 2,
			'spare-cells': 2,
			'evasive-burn': 1,
			'decoy-flares': 1,
			'into-clouds': 1
		},
		opener: 'I saw you coming four hours ago. Professionally.',
		wins: 'Picked it up on the scanner. Good night.',
		loses: 'Okay. That one I didn’t see. Bed.'
	}
];

const NAMED: Player[] = [
	{
		id: 'quickstep',
		name: 'Quickstep',
		about: 'Never sits down. Plays standing up, one hand on the door.',
		shipClass: 'scout',
		level: 2,
		hull: 4300,
		reactor: 9,
		deck: {
			'rotary-cannon': 3,
			'sensor-disruptor': 1,
			torpedo: 2,
			'heavy-laser': 3,
			'plasma-cannon': 2,
			'missile-swarm': 2,
			'spare-cells': 2,
			'evasive-burn': 1,
			'get-behind': 1
		},
		opener: 'Ready? I started without you.',
		wins: 'Too slow. Everyone is.',
		loses: 'You got lucky. I got bored. Take the card.',
		prize: 'pilot-quickstep'
	},
	{
		id: 'old-marrow',
		name: 'Old Marrow',
		about: 'The cards are rusty. Nobody knows how that’s possible.',
		shipClass: 'blockade-runner',
		level: 2,
		hull: 3800,
		reactor: 11,
		deck: {
			'pulse-laser': 4,
			'heavy-laser': 2,
			'patch-kit': 2,
			'spare-shield': 2,
			'naval-battery': 1,
			'bolted-plates': 2
		},
		opener: 'Mind the table. It’s held up by my leg.',
		wins: 'Still flying. Still winning.',
		loses: 'Bits of me are proud of you. That bit there, on the floor.',
		prize: 'pilot-old-marrow'
	},
	{
		id: 'doorstep-dot',
		name: 'Doorstep Dot',
		about: 'Deals the cards one at a time, right to where you’re sitting.',
		shipClass: 'milk-run',
		level: 2,
		hull: 3800,
		reactor: 9,
		deck: {
			torpedo: 3,
			'heavy-torpedo': 2,
			'heavy-laser': 3,
			'spare-cells': 2,
			'patch-kit': 1,
			'fire-bomb': 2
		},
		opener: 'Morning! It’s always morning somewhere. Shall I deal?',
		wins: 'There you are, dear. One loss, delivered.',
		loses: 'Sign here. No, I’m joking. It’s yours.',
		prize: 'pilot-doorstep-dot'
	},
	{
		id: 'lucky-gus',
		name: 'Lucky Gus',
		about: 'Has lost eleven ships and counts every one as a near miss.',
		shipClass: 'red-kite',
		level: 3,
		hull: 3700,
		reactor: 11,
		deck: {
			'scatter-gun': 3,
			'missile-swarm': 3,
			'heavy-laser': 2,
			'plasma-cannon': 2,
			'spare-cells': 1,
			'fire-bomb': 2,
			reboot: 1
		},
		opener: 'I’ve got a good feeling about this. I had one last time, too.',
		wins: 'What did I tell you?',
		loses: 'Could have been worse. It usually is.',
		prize: 'pilot-lucky-gus'
	},
	{
		id: 'widow-tern',
		name: 'Widow Tern',
		about: 'Doesn’t talk while she plays, and doesn’t blink much either.',
		shipClass: 'heavy-fighter',
		level: 4,
		shark: true,
		ace: 'shields',
		port: 'edge68-outpost',
		hull: 5700,
		reactor: 18,
		deck: {
			torpedo: 2,
			'heavy-torpedo': 3,
			'heavy-laser': 3,
			'plasma-cannon': 1,
			'tractor-beam': 1,
			'acid-spray': 1
		},
		opener: 'Deal.',
		wins: 'Hm.',
		loses: 'Good. That was good.',
		prize: 'pilot-widow-tern'
	},
	{
		id: 'captain-vesper',
		name: 'Captain Vesper',
		about: 'Plays with a mirror on the table. It isn’t for cheating.',
		shipClass: 'kestrel',
		level: 3,
		hull: 4600,
		reactor: 11,
		deck: {
			'heavy-laser': 3,
			'emp-torpedo': 3,
			'rotary-cannon': 2,
			'plasma-cannon': 2,
			'spare-cells': 2,
			'sensor-disruptor': 1,
			dazzler: 1,
			'mirror-plating': 1
		},
		opener: 'Do try to look at your cards, and not at me.',
		wins: 'You were distracted. I understand completely.',
		loses: 'Fine. Keep it somewhere people will see it.',
		prize: 'pilot-captain-vesper'
	},
	{
		id: 'grandmother-ash',
		name: 'Grandmother Ash',
		about: 'Has been playing since before the rules were written down.',
		shipClass: 'tanker',
		level: 4,
		shark: true,
		ace: 'fixer',
		port: 'foundry-station-1',
		hull: 2800,
		reactor: 12,
		deck: {
			'mass-driver': 3,
			'heavy-laser': 3,
			'plasma-cannon': 2,
			'lance-battery': 1,
			'welding-crew': 2,
			'spare-cells': 2,
			'coolant-leak': 1,
			firewall: 1,
			'hold-steady': 1
		},
		opener: 'Take your time, dear. I’m going to.',
		wins: 'You’ll get there. Have you eaten?',
		loses: 'Oh, well played. Your turn to do the washing up.',
		prize: 'pilot-grandmother-ash'
	},
	{
		id: 'karinasaurus',
		name: 'Karinasaurus',
		about: 'The ears stay on. The ears always stay on.',
		shipClass: 'rose-arc',
		level: 3,
		hull: 4300,
		reactor: 12,
		deck: {
			'missile-swarm': 3,
			'heavy-laser': 2,
			'rotary-cannon': 2,
			'evasive-burn': 2,
			'spare-shield': 2,
			'decoy-flares': 2
		},
		opener: 'Okay, but if I win, you have to say the ship is cute.',
		wins: 'Say it.',
		loses: 'Rude! Good game, though.',
		prize: 'pilot-karinasaurus'
	},
	{
		id: 'red-seven',
		name: 'Red Seven',
		about: 'Calls out every card as if six other people were listening.',
		shipClass: 'extra-wing',
		level: 4,
		shark: true,
		ace: 'warheads',
		port: 'orb-prime',
		hull: 4750,
		reactor: 15,
		deck: {
			torpedo: 3,
			'heavy-torpedo': 2,
			'heavy-laser': 3,
			'targeting-computer': 1,
			'decoy-flares': 1,
			'hull-breaker': 1,
			'get-behind': 1
		},
		opener: 'Red Seven, standing by.',
		wins: 'Direct hit. Heading home.',
		loses: 'I’ve lost the whole back half! Pulling out!',
		prize: 'pilot-red-seven'
	},
	{
		id: 'iron-bettina',
		name: 'Iron Bettina',
		about: 'Puts each card down hard enough to spill the drinks.',
		shipClass: 'gunboat',
		level: 4,
		shark: true,
		ace: 'plates',
		port: 'edge125-outpost',
		hull: 4450,
		reactor: 14,
		deck: {
			'plasma-cannon': 2,
			'heavy-laser': 3,
			'mass-driver': 3,
			'lance-battery': 1,
			'spare-cells': 2,
			'bolted-plates': 2,
			'tractor-beam': 1
		},
		opener: 'I’m not here to make friends. Cut the deck.',
		wins: 'Done. Next.',
		loses: 'Take it and stop smiling.',
		prize: 'pilot-iron-bettina'
	},
	{
		id: 'lev',
		name: 'Lev Dorran',
		about: 'Shuffles with one hand. Talks with the other, so you’ll look at it.',
		shipClass: 'freelancer',
		level: 4,
		shark: true,
		ace: 'chaff',
		hull: 3550,
		reactor: 14,
		port: 'gull-2',
		deck: {
			railgun: 2,
			'heavy-torpedo': 2,
			'particle-beam': 1,
			'heavy-laser': 2,
			'spare-cells': 2,
			'mirror-plating': 1,
			dazzler: 1,
			reboot: 1
		},
		opener: 'Friendly game? I only play friendly games.',
		wins: 'You lose well. That’s rare.',
		loses: 'Now, where did you learn that? No, really. Where?',
		prize: 'crew-lev'
	},
	{
		id: 'two-penny-joe',
		name: 'Two-Penny Joe',
		about: 'Some of the cards are coasters he drew on.',
		shipClass: 'light-freighter',
		level: 2,
		hull: 2600,
		reactor: 8,
		travels: true,
		deck: {
			'scatter-gun': 3,
			'rotary-cannon': 2,
			'heavy-laser': 3,
			'naval-battery': 1,
			'power-siphon': 1,
			'fire-bomb': 1,
			'coolant-leak': 1
		},
		opener: 'I’ll play you for the crumbs. No? For fun, then.',
		wins: 'And that’s with a coaster!',
		loses: 'Here. It’s one of the good ones. It’s printed.',
		prize: 'pilot-two-penny-joe'
	},
	{
		id: 'doctor-lumen',
		name: 'Doctor Lumen',
		about: 'Takes notes on every hand. Yours too.',
		shipClass: 'pathfinder',
		level: 3,
		hull: 3000,
		reactor: 10,
		travels: true,
		deck: {
			'particle-beam': 3,
			'heavy-laser': 3,
			'emp-torpedo': 2,
			'ion-beam': 1,
			'hacking-probe': 1,
			'point-defense': 1,
			firewall: 1,
			blackout: 1,
			'into-clouds': 1
		},
		opener: 'Fascinating. You hold them in your left hand.',
		wins: 'As predicted, within a margin.',
		loses: 'Now that I did not predict. May I write that down?',
		prize: 'pilot-doctor-lumen'
	},
	{
		id: 'the-duchess',
		name: 'The Duchess',
		about: 'Somebody else holds the cards for her.',
		shipClass: 'liner',
		level: 3,
		hull: 4700,
		reactor: 12,
		travels: true,
		deck: {
			'heavy-laser': 3,
			'cruise-missile': 2,
			'spare-shield': 3,
			'welding-crew': 1,
			'lance-battery': 1,
			'mirror-plating': 2
		},
		opener: 'One plays a little. You may begin.',
		wins: 'How brave of you to sit there.',
		loses: 'You may keep it. You may also go.',
		prize: 'pilot-the-duchess'
	},
	{
		id: 'the-commodore',
		name: 'The Commodore',
		about: 'Lines the cards up with a ruler before every turn.',
		shipClass: 'cruiser',
		level: 3,
		hull: 5100,
		reactor: 13,
		travels: true,
		deck: {
			'lance-battery': 2,
			'mass-driver': 2,
			'signal-scrambler': 1,
			'heavy-laser': 2,
			'targeting-computer': 1,
			'spare-cells': 3,
			'tractor-beam': 1,
			'hull-breaker': 1,
			'hold-steady': 1
		},
		opener: 'Back straight. Cards level. Now we may fight.',
		wins: 'Your formation was a disgrace. Dismissed.',
		loses: 'Well fought. I’ll have the crew salute you.',
		prize: 'pilot-the-commodore'
	},
	{
		id: 'lefty-the-dingo',
		name: 'Lefty the Dingo',
		about: 'Your drink is closer to him than it was a minute ago.',
		shipClass: 'jawbone',
		level: 5,
		shark: true,
		ace: 'thief',
		port: 'edge115-drydock',
		hull: 4500,
		reactor: 15,
		deck: {
			'particle-beam': 2,
			'rotary-cannon': 2,
			'heavy-torpedo': 2,
			'plasma-cannon': 2,
			'emp-torpedo': 2,
			'acid-spray': 1,
			'cloaking-field': 1,
			'decoy-drones': 1,
			'spare-cells': 2,
			'get-behind': 1
		},
		opener: 'Count your cards. Go on. Now count them again.',
		wins: 'Thanks for the game. And the drink. And the wallet, that was a joke.',
		loses: 'Fair’s fair. Take it. Check it’s all there.',
		prize: 'pilot-lefty-the-dingo'
	},
	{
		id: 'jim',
		name: 'Jim',
		about: 'Just Jim. Flies the same Shuttlecraft as everyone else, and hardly ever loses with it.',
		helmet: {
			id: 'bucket',
			colors: { shell: '#8d959c', trim: '#c9b98f', visor: '#9fd0e8', suit: '#54606b' }
		},
		shipClass: 'shuttle',
		level: 5,
		shark: true,
		ace: 'fixer',
		hull: 3150,
		reactor: 14,
		port: 'sol-earth',
		deck: {
			railgun: 2,
			'plasma-cannon': 2,
			'heavy-laser': 3,
			'heavy-torpedo': 2,
			'particle-beam': 2,
			'hull-breaker': 1,
			'hacking-probe': 1,
			'spare-cells': 3,
			firewall: 1
		},
		opener: 'Hi. I’m Jim. Do you want to play?',
		wins: 'Good game. You nearly had me. You didn’t, but it was close to nearly.',
		loses: 'Huh. So that’s what that’s like. Here, you’ve earned it.',
		prize: 'player-jim'
	},
	{
		id: 'pell',
		name: 'Mudlark Pell',
		about: 'Came by to fix a landing leg. The swamp still has the ship.',
		helmet: {
			id: 'frog',
			colors: { shell: '#5f7d3a', trim: '#c8c27a', visor: '#f2c14e', suit: '#4a4433' }
		},
		shipClass: 'moth',
		level: 5,
		shark: true,
		ace: 'fixer',
		port: 'edge131-outpost',
		hull: 3600,
		reactor: 14,
		deck: {
			'heavy-laser': 3,
			'plasma-cannon': 2,
			'heavy-torpedo': 2,
			railgun: 2,
			'particle-beam': 1,
			'acid-spray': 1,
			'spare-cells': 2,
			reboot: 1,
			'into-clouds': 1
		},
		opener: 'Boots off. No, keep them on. You’ll want them on.',
		wins: 'Sank without a sound. They all do.',
		loses: 'Well, drain my boots. Here, it’s only a little damp.',
		prize: 'player-pell'
	},
	{
		id: 'odile',
		name: 'Big Odile',
		about: 'Broke the last table. This one is bolted down.',
		helmet: {
			id: 'drill',
			colors: { shell: '#c98a2b', trim: '#3a3d45', visor: '#7fd4ff', suit: '#5b4636' }
		},
		shipClass: 'grizzly',
		level: 4,
		shark: true,
		ace: 'plates',
		port: 'edge33-mine',
		hull: 4100,
		reactor: 13,
		deck: {
			'mass-driver': 3,
			'heavy-laser': 3,
			'plasma-cannon': 2,
			'hull-breaker': 2,
			'bolted-plates': 2,
			'spare-cells': 2,
			'lance-battery': 1
		},
		opener: 'Sit. Hold on to something.',
		wins: 'And that’s how you open a mountain.',
		loses: 'Ha! Nobody’s cracked me in years. Take it.',
		prize: 'player-odile'
	},
	{
		id: 'ines',
		name: 'Countdown Ines',
		about: 'Sits by the window with a stopwatch. The star outside is due any day now.',
		helmet: {
			id: 'clock',
			colors: { shell: '#8e2f2a', trim: '#e7c65a', visor: '#f0efe9', suit: '#2f2a33' }
		},
		shipClass: 'mortar',
		level: 4,
		shark: true,
		ace: 'warheads',
		port: 'betelgeuse-depot',
		hull: 4400,
		reactor: 14,
		deck: {
			torpedo: 3,
			'heavy-torpedo': 2,
			'missile-swarm': 2,
			'plasma-fire': 1,
			'heavy-laser': 3,
			'spare-cells': 2,
			'decoy-flares': 1
		},
		opener: 'We have time for one game. Probably.',
		wins: 'And that’s time.',
		loses: 'Early. I didn’t think you’d be early.',
		prize: 'player-ines'
	},
	{
		id: 'parrish',
		name: 'Echo Parrish',
		about: 'Orders whatever you order. Laughs a second after you do.',
		helmet: {
			id: 'gramophone',
			colors: { shell: '#7a4a8c', trim: '#e7c65a', visor: '#ff8fc7', suit: '#322b40' }
		},
		shipClass: 'switchback',
		level: 5,
		shark: true,
		ace: 'thief',
		port: 'secondchance-ring',
		hull: 3900,
		reactor: 15,
		deck: {
			'particle-beam': 2,
			'rotary-cannon': 3,
			'plasma-cannon': 2,
			'heavy-laser': 3,
			'power-siphon': 1,
			'mirror-plating': 1,
			'spare-cells': 2
		},
		opener: 'Shall we play? Shall we play.',
		wins: 'Good game. Good game.',
		loses: 'You win. No, that’s just you this time.',
		prize: 'player-parrish'
	},
	{
		id: 'nadim',
		name: 'Thirsty Nadim',
		about: 'Has been on the same glass of water all day, and keeps looking at yours.',
		helmet: {
			id: 'can',
			colors: { shell: '#c9a45c', trim: '#7a3b2a', visor: '#59d0c4', suit: '#6b5a45' }
		},
		shipClass: 'caravan',
		level: 4,
		shark: true,
		ace: 'shields',
		port: 'canopus-refinery',
		hull: 4200,
		reactor: 14,
		deck: {
			'heavy-laser': 3,
			'plasma-cannon': 2,
			'mass-driver': 2,
			'fire-bomb': 2,
			'coolant-leak': 1,
			firewall: 1,
			'spare-cells': 2
		},
		opener: 'You’re going to finish that, are you?',
		wins: 'Not a drop wasted.',
		loses: 'Beaten, and still thirsty. Take it.',
		prize: 'player-nadim'
	},
	{
		id: 'wick',
		name: 'Registrar Wick',
		about: 'Stamps every card before it’s played. Has another stamp for yours.',
		helmet: {
			id: 'cabinet',
			colors: { shell: '#6f7f86', trim: '#c9b98f', visor: '#b8e0d2', suit: '#3a4650' }
		},
		shipClass: 'sextant',
		level: 4,
		shark: true,
		ace: 'chaff',
		port: 'carrier-observatory',
		hull: 3100,
		reactor: 13,
		deck: {
			railgun: 1,
			'particle-beam': 2,
			'heavy-laser': 3,
			'ion-beam': 1,
			'emp-torpedo': 1,
			'targeting-computer': 1,
			dazzler: 1,
			'spare-cells': 2,
			'hold-steady': 1
		},
		opener: 'Name, ship and reason for losing.',
		wins: 'Filed under L.',
		loses: 'This is highly irregular. Sign for it, please.',
		prize: 'player-wick'
	},
	{
		id: 'admiral-merrow',
		name: 'Admiral Merrow',
		about: 'The room went quiet when they sat down. It’s still quiet.',
		shipClass: 'dreadnought',
		level: 5,
		shark: true,
		ace: 'shields',
		hull: 2950,
		reactor: 9,
		travels: true,
		deck: {
			'rail-battery': 2,
			'plasma-cannon': 2,
			railgun: 2,
			'cruise-missile': 2,
			'spare-cells': 3,
			'acid-spray': 1,
			'boarding-party': 1
		},
		opener: 'Few people ask me to sit down. Fewer ask me to play.',
		wins: 'As expected.',
		loses: 'I’ll be telling people about this. Not many. But some.',
		prize: 'pilot-admiral-merrow'
	}
];

const madeOf = (player: Player): Opponent => {
	const next: Opponent & Pick<Player, 'travels'> = {
		...player,
		helmet: (player.helmet ??
			SPECIAL_PILOTS.find(({ id }) => id === player.id)?.helmet ??
			CREW[player.id as CrewId]?.helmet)!,
		deck: spread(player.deck)
	};
	delete next.travels;
	return next;
};

export const OPPONENTS: Record<string, Opponent> = Object.fromEntries(
	[...REGULARS, ...NAMED].map((player) => [player.id, madeOf(player)])
);

/** The few who are much harder to beat than anyone else, and only lose their card that way. */
export const SHARKS = Object.values(OPPONENTS).filter(({ shark }) => shark);

const WANDERERS = NAMED.filter(({ port, travels }) => !port && !travels);

/** Regulars at every table, and the chance of a named pilot and of a second one. */
export const SEATS = { regulars: 2, named: 0.35, second: 0.15 };

/** Milliseconds that a pilot who was asked for a game waits in the bar. */
export const INVITE_MS = 20 * 60_000;

/** The pilot flying a ship, if they'd play a game when asked. */
export const playerOf = (pilot: string | undefined): Opponent | undefined =>
	SPECIAL_PILOTS.some(({ id }) => id === pilot) && Object.hasOwn(OPPONENTS, pilot!)
		? OPPONENTS[pilot!]
		: undefined;

/** Who's up for a game in a port's bar, with those the pilot asked to come. They change along with the talk. */
export function opponentsAt(
	system: { id: string },
	port: Pick<SystemObject, 'id'>,
	turn: number,
	now = Date.now(),
	asked: string[] = []
): Opponent[] {
	const random = seededRandom(hashText(`cards:${port.id}:${turn}`));
	const first = WANDERERS[Math.floor(random() * WANDERERS.length)];
	const others = WANDERERS.filter((one) => one !== first);
	const second = others[Math.floor(random() * others.length)];
	const here = roamersIn(system.id, now).map(({ roamer }) => roamer.pilot.id);
	const named = NAMED.filter(
		(one) => one.port === port.id || (one.travels && here.includes(one.id))
	);
	const start = Math.floor(random() * REGULARS.length);
	const step = 1 + Math.floor(random() * (REGULARS.length - 1));
	const regulars = Array.from(
		{ length: SEATS.regulars },
		(_, at) => REGULARS[(start + at * step) % REGULARS.length]
	);
	const [comes, joins] = [random() < SEATS.named, random() < SEATS.second];
	const seated = [...named, ...regulars, ...(comes ? [first] : []), ...(joins ? [second] : [])];
	return [...new Set([...asked, ...seated.map(({ id }) => id)])].map((id) => OPPONENTS[id]);
}

export const seatedAt = (
	system: { id: string },
	port: Pick<SystemObject, 'id'>,
	now: number,
	asked: string[] = []
) => opponentsAt(system, port, turnAt(now), now, asked);

/** Who a pilot asked to a port's bar and is still waiting there. */
export const askedTo = (invites: CardInvite[], port: string, now: number): string[] =>
	invites.filter((one) => one.port === port && one.until > now).map(({ opponent }) => opponent);

export const NEW_CARDS: CardBook = { found: {}, deck: null, beaten: {} };

export const crewCard = (id: string): CardId | undefined =>
	isCard(`crew-${id}`) ? `crew-${id}` : undefined;

/** Every card a pilot has, with how many of each. */
export function cardsOf({
	cards,
	crew
}: Pick<PilotSave, 'cards' | 'crew'>): Record<CardId, number> {
	const owned = { ...STARTER };
	for (const [id, count] of Object.entries(cards.found)) owned[id] = (owned[id] ?? 0) + count;
	for (const member of Object.keys(crew.days)) {
		const id = crewCard(member);
		if (id && !OPPONENTS[member]?.shark) owned[id] = 1;
	}
	for (const id of Object.keys(owned)) owned[id] = Math.min(mostOf(id), owned[id]);
	return owned;
}

/** Why a deck can't be played, or null if it can. */
export function deckProblem(deck: CardId[], owned: Record<CardId, number>): string | null {
	const short = DECK_SIZE - deck.length;
	if (short > 0) return `Needs ${short} more ${short === 1 ? 'card' : 'cards'}`;
	if (short < 0) return `Take out ${-short} ${short === -1 ? 'card' : 'cards'}`;
	return Object.entries(tally(deck)).every(([id, count]) => count <= (owned[id] ?? 0))
		? null
		: 'Has cards you don’t own';
}

export const deckOf = (save: Pick<PilotSave, 'cards' | 'crew'>): CardId[] => {
	const { deck } = save.cards;
	return deck && !deckProblem(deck, cardsOf(save)) ? deck : spread(STARTER);
};

/** The card a named pilot hands over when they're hailed. Card sharks only lose theirs at a table. */
export function giftFrom(pilot: string, save: Pick<PilotSave, 'cards' | 'crew'>): CardId | null {
	if (OPPONENTS[pilot]?.shark) return null;
	const card = `pilot-${pilot}`;
	return isCard(card) && !cardsOf(save)[card] ? card : null;
}

/** A hint for a card that the pilot hasn't got. */
export function whereToFind(id: CardId): string {
	const { pilot, crew, rarity } = CARDS[id];
	const shark = SHARKS.find(({ prize }) => prize === id);
	if (shark) return tableOf(shark);
	const who = SPECIAL_PILOTS.find((one) => one.id === pilot);
	if (who)
		return `${whereabouts(who)} Hail them${OPPONENTS[who.id] ? ', or beat them at the table' : ''}.`;
	if (crew) return CREW[crew].hint;
	return rarity === 'uncommon'
		? 'Boarding, missions and surveys turn it up now and then.'
		: rarity === 'legendary'
			? 'They say it’s inside an asteroid somewhere.'
			: 'Hard to find. Artifacts often have a card with them.';
}

/** Where a named pilot flies around, in words. */
export function whereabouts({ id, name, ship, home, rarity }: SpecialPilot): string {
	if (id === HECTOR) return 'Somebody who cares a lot about registering.';
	if (home) return `${name} never leaves ${findSystem(home)?.name}.`;
	const roamer = ROAMERS.find(({ pilot }) => pilot.id === id);
	if (roamer) {
		const places = REGIONS.filter((region) => roamer.regions?.includes(region.id))
			.map((region) => region.name.replace(/^The /, 'the '))
			.join(' and ');
		return places ? `${name} travels ${places}.` : `${name} travels from system to system.`;
	}
	if (rarity === 'time-lost' || rarity === 'never') return 'Somebody hardly anyone has met.';
	if (rarity === 'mythical') return `Hardly anyone has met them. Flies the ${SHIPS[ship].name}.`;
	return `${name} flies the ${SHIPS[ship].name}, and could be anywhere with traffic.`;
}

/** Where a card shark plays. */
export function tableOf({ name, port }: Opponent): string {
	const system = SYSTEMS.find(({ objects }) => objects.some(({ id }) => id === port));
	const bar = system?.objects.find(({ id }) => id === port);
	return bar
		? `${name} plays at the bar on ${bar.name}${bar.name.includes(system!.name) ? '' : `, in the ${system!.name} system`}. Beat them there.`
		: `${name} plays wherever they’ve docked. Beat them to get it.`;
}

/** The cards of captains, who each have a rule of their own. */
export const CAPTAIN_CARD_IDS = CARD_IDS.filter((id) => CARDS[id].captain);

/** The cards of the named pilots who hand theirs over. */
export const PILOT_CARD_IDS = CARD_IDS.filter(
	(id) => CARDS[id].pilot && !OPPONENTS[CARDS[id].pilot]?.shark
);

export const withCard = <T extends Pick<PilotSave, 'cards'>>(save: T, id: CardId): T => ({
	...save,
	cards: { ...save.cards, found: { ...save.cards.found, [id]: (save.cards.found[id] ?? 0) + 1 } }
});

const TRIED_CAPTAINS = [
	'pilot-lucky-gus',
	'pilot-doorstep-dot',
	'pilot-karinasaurus',
	'pilot-the-duchess'
];

/** Every second card there is to find, and all the captains and those that change a ship's status, for trying out decks. Crew and card sharks keep theirs. A deck without captains gets a few. */
export function withHalfTheCards(save: PilotSave): PilotSave {
	const ids = CARD_IDS.filter((id) => {
		const { crew, pilot, player, rarity } = CARDS[id];
		return !crew && rarity !== 'common' && !OPPONENTS[pilot ?? player ?? '']?.shark;
	});
	const found = { ...save.cards.found };
	for (const id of ids.filter((one, at) => at % 2 === 0 || CARDS[one].captain || isStatus(one)))
		found[id] = Math.max(found[id] ?? 0, Math.min(2, mostOf(id)));
	const deck = [...deckOf(save)];
	if (!deck.some((id) => CARDS[id].captain))
		for (const captain of TRIED_CAPTAINS) {
			const spare = deck.findLastIndex((id, at) => deck.indexOf(id) < at);
			deck[spare < 0 ? deck.findLastIndex((id) => !CARDS[id].captain) : spare] = captain;
		}
	return { ...save, cards: { ...save.cards, found, deck } };
}

const ODDS: Record<CardRarity, number> = { common: 0, uncommon: 72, rare: 28, legendary: 0 };

/** A card that turns up by chance: never one that belongs to somebody, or that the pilot has enough of. */
export function strayCard(
	save: Pick<PilotSave, 'cards' | 'crew'>,
	random = Math.random,
	odds = ODDS
): CardId | null {
	const owned = cardsOf(save);
	const left = CARD_IDS.filter((id) => !isPerson(id) && (owned[id] ?? 0) < mostOf(id));
	const weights = left.map((id) => odds[CARDS[id].rarity] / countOf(CARDS[id].rarity));
	let at = random() * weights.reduce((sum, weight) => sum + weight, 0);
	return left.find((_, index) => weights[index] > 0 && (at -= weights[index]) <= 0) ?? null;
}

const countOf = (rarity: CardRarity) =>
	CARD_IDS.filter((id) => CARDS[id].rarity === rarity && !isPerson(id)).length;

/** How likely a card turns up each time one of these counts goes up. */
export const FINDS: Partial<Record<RecordId, number>> = {
	shipsBoarded: 0.12,
	missionsDone: 0.08,
	planetsSurveyed: 0.12,
	piratesDestroyed: 0.03,
	fishCaught: 0.01
};

/** A pilot's save after a change to it, with any card that turned up along the way. */
export function withStrays(before: PilotSave, next: PilotSave, random = Math.random): PilotSave {
	let chance = 1;
	for (const [id, odds] of Object.entries(FINDS) as [RecordId, number][]) {
		const grew = Math.max(0, (next.record[id] ?? 0) - (before.record[id] ?? 0));
		chance *= (1 - odds) ** Math.min(grew, 20);
	}
	if (next.artifacts.length > before.artifacts.length) chance *= 0.5;
	if (chance === 1 || random() < chance) return next;
	const card = strayCard(next, random);
	return card ? withCard(next, card) : next;
}

/** The cards a pilot has more of than before. */
export function newCards(before: PilotSave, next: PilotSave): CardId[] {
	if (before.cards === next.cards && before.crew === next.crew) return [];
	const [had, has] = [cardsOf(before), cardsOf(next)];
	return Object.keys(has).filter((id) => has[id] > (had[id] ?? 0));
}

/** What a pilot is told when cards turn up. */
export const cardNote = (cards: CardId[]): string => {
	if (cards.length > 6) return `You found ${cards.length} cards for ${CARD_GAME}`;
	const names = new Intl.ListFormat('en-GB').format(cards.map((id) => CARDS[id].name));
	return `You found ${cards.length === 1 ? 'a card' : `${cards.length} cards`} for ${CARD_GAME}: ${names}`;
};

export const PRIZES = {
	/** The chance that a captain hands over their card, and the win that always does it. A shark's first loss does. */
	own: 0.5,
	sure: 3,
	/** The chance of some other card, for each level they are. */
	other: 0.2
};

/** The chance that beating someone now gets their own card, or null if there's none to get. */
export function chanceOf(
	save: Pick<PilotSave, 'cards' | 'crew'>,
	{ id, prize, shark }: Opponent
): number | null {
	if (!prize || cardsOf(save)[prize]) return null;
	return shark || (save.cards.beaten[id] ?? 0) + 1 >= PRIZES.sure ? 1 : PRIZES.own;
}

/** What a pilot gets for beating someone. */
export function prizeFor(
	save: PilotSave,
	opponent: Opponent,
	random = Math.random
): { save: PilotSave; card: CardId | null } {
	const { id, prize, level } = opponent;
	const beaten = (save.cards.beaten[id] ?? 0) + 1;
	const after = prize
		? { ...save, cards: { ...save.cards, beaten: { ...save.cards.beaten, [id]: beaten } } }
		: save;
	const card =
		prize && random() < (chanceOf(save, opponent) ?? 0)
			? prize
			: random() < PRIZES.other * level
				? strayCard(save, random)
				: null;
	return { save: card ? withCard(after, card) : after, card };
}

export function readCards(value: unknown): CardBook {
	if (!isObject(value)) return NEW_CARDS;
	const counts = (given: unknown, known: (id: string) => boolean, most: (id: string) => number) =>
		Object.fromEntries(
			Object.entries(isObject(given) ? given : {}).flatMap(([id, count]) =>
				known(id) && typeof count === 'number' && count >= 1
					? [[id, Math.min(most(id), Math.floor(count))]]
					: []
			)
		);
	const { deck } = value;
	return {
		found: counts(value.found, isCard, mostOf),
		deck: Array.isArray(deck) && deck.length === DECK_SIZE && deck.every(isCard) ? deck : null,
		beaten: counts(
			value.beaten,
			(id) => Object.hasOwn(OPPONENTS, id),
			() => 9999
		)
	};
}
