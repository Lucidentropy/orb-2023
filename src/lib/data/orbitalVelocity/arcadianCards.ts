import type { AceId, ArcadianCard, CardId, CardRarity, LastingKind } from '$lib/types/ovArcadian';

export const CARD_GAME = 'Arcadian Stars';

export const CARDS: Record<CardId, ArcadianCard> = {
	'pulse-laser': {
		name: 'Pulse laser',
		kind: 'cannon',
		rarity: 'common',
		cost: 3,
		power: 90,
		aim: 0.85,
		weapon: 'pulse-laser',
		text: 'Lands the round you fire it.'
	},
	autocannon: {
		name: 'Autocannon',
		kind: 'repeater',
		rarity: 'common',
		cost: 2,
		power: 50,
		aim: 0.82,
		most: 3,
		weapon: 'autocannon',
		text: 'Fires for up to 3 rounds. Each one costs 2.'
	},
	torpedo: {
		name: 'Torpedo',
		kind: 'torpedo',
		rarity: 'common',
		cost: 3,
		power: 120,
		aim: 0.65,
		reach: [1, 4],
		weapon: 'torpedo',
		text: 'Lands 1 to 4 rounds later. You pick which.'
	},
	'naval-battery': {
		name: 'Naval battery',
		kind: 'heavy',
		rarity: 'common',
		cost: 11,
		power: 330,
		aim: 1,
		weapon: 'naval-gun',
		text: 'Never misses. Only fires in a big gun round.'
	},
	'evasive-burn': {
		name: 'Evasive burn',
		kind: 'guard',
		rarity: 'common',
		cost: 1,
		effects: [{ kind: 'dodge', by: 0.6, rounds: 2 }],
		text: 'Shots at you are 60% likelier to miss, this round and the next.'
	},
	'spare-shield': {
		name: 'Spare shield',
		kind: 'guard',
		rarity: 'common',
		cost: 2,
		effects: [{ kind: 'absorb', by: 160 }],
		text: 'Takes the next 160 damage for you.'
	},
	'emp-missile': {
		name: 'EMP missile',
		kind: 'torpedo',
		rarity: 'common',
		cost: 2,
		power: 45,
		aim: 0.75,
		reach: [1, 3],
		effects: [{ kind: 'jam', rounds: 1 }],
		electronic: true,
		weapon: 'emp-missile',
		text: 'If it hits, their shield is gone and their next round does nothing. Lands 1 to 3 rounds later.'
	},
	'sensor-jammer': {
		name: 'Sensor jam',
		kind: 'guard',
		rarity: 'common',
		cost: 2,
		effects: [{ kind: 'dodge', by: 0.3, rounds: 2 }],
		electronic: true,
		text: 'Shots at you are 30% likelier to miss, this round and the next.'
	},
	'patch-kit': {
		name: 'Patch kit',
		kind: 'repair',
		rarity: 'common',
		cost: 2,
		effects: [{ kind: 'repair', by: 170 }],
		text: 'Repairs 170 hull.'
	},
	'close-in': {
		name: 'Close in',
		kind: 'maneuver',
		rarity: 'common',
		cost: 3,
		effects: [{ kind: 'maneuver', maneuver: 'close-in' }],
		text: 'All damage is 30% more for 3 turns from the next one, yours and theirs.'
	},
	'pull-away': {
		name: 'Pull away',
		kind: 'maneuver',
		rarity: 'common',
		cost: 3,
		effects: [{ kind: 'maneuver', maneuver: 'pull-away' }],
		text: 'All damage is 30% less for 3 turns from the next one, yours and theirs.'
	},
	'hold-steady': {
		name: 'Hold steady',
		kind: 'maneuver',
		rarity: 'uncommon',
		cost: 2,
		effects: [{ kind: 'maneuver', maneuver: 'hold-steady' }],
		text: 'Ends the maneuver that’s on, whoever played it. From the next turn there is none.'
	},
	'into-clouds': {
		name: 'Into the clouds',
		kind: 'maneuver',
		rarity: 'uncommon',
		cost: 4,
		effects: [{ kind: 'maneuver', maneuver: 'into-clouds' }],
		text: 'For 3 turns from the next one, both ships get 2 more rounds in cover, and guns are 25% likelier to miss.'
	},
	'get-behind': {
		name: 'Get behind them',
		kind: 'maneuver',
		rarity: 'rare',
		cost: 6,
		effects: [{ kind: 'maneuver', maneuver: 'get-behind' }],
		text: 'For 3 turns from the next one, you get another target lock each turn and they get one less.'
	},
	'spare-cells': {
		name: 'Spare cells',
		kind: 'repair',
		rarity: 'common',
		cost: 0,
		effects: [{ kind: 'charge', by: 10 }],
		text: '10 charge, right away.'
	},
	'fire-bomb': {
		name: 'Fire bomb',
		kind: 'torpedo',
		rarity: 'common',
		cost: 3,
		power: 60,
		aim: 0.8,
		reach: [1, 3],
		effects: [{ kind: 'burn', by: 55, rounds: 4 }],
		weapon: 'torpedo',
		text: 'If it hits, they burn for 55 a round for 4 rounds. Any repair puts it out.'
	},
	'decoy-flares': {
		name: 'Decoy flares',
		kind: 'guard',
		rarity: 'common',
		cost: 1,
		effects: [{ kind: 'decoy', by: 1, rounds: 3 }],
		text: 'Torpedoes and missiles that reach you in these 3 rounds go for the flares.'
	},
	dazzler: {
		name: 'Dazzler',
		kind: 'guard',
		rarity: 'common',
		cost: 2,
		effects: [{ kind: 'blind', by: 0.4, rounds: 3 }],
		electronic: true,
		text: 'Blinds them. Their shots are 40% likelier to miss for 3 rounds.'
	},
	reboot: {
		name: 'Reboot',
		kind: 'repair',
		rarity: 'common',
		cost: 0,
		effects: [{ kind: 'cleanse' }, { kind: 'charge', by: 4 }],
		text: 'Ends everything that’s wrong with your ship. 4 charge too.'
	},

	'heavy-laser': {
		name: 'Heavy laser',
		kind: 'cannon',
		rarity: 'uncommon',
		cost: 5,
		power: 200,
		aim: 0.86,
		weapon: 'heavy-laser',
		text: 'Lands the round you fire it.'
	},
	'mass-driver': {
		name: 'Mass driver',
		kind: 'cannon',
		rarity: 'uncommon',
		cost: 5,
		power: 180,
		aim: 0.85,
		pierces: true,
		weapon: 'mass-driver',
		text: 'Goes right through a brace.'
	},
	'scatter-gun': {
		name: 'Scatter gun',
		kind: 'cannon',
		rarity: 'uncommon',
		cost: 3,
		power: 56,
		aim: 0.6,
		hits: 4,
		weapon: 'scatter-gun',
		text: '4 pellets, and each one can miss.'
	},
	'rotary-cannon': {
		name: 'Rotary cannon',
		kind: 'repeater',
		rarity: 'uncommon',
		cost: 2,
		power: 72,
		aim: 0.8,
		most: 5,
		weapon: 'rotary-cannon',
		text: 'Fires for up to 5 rounds. Each one costs 2.'
	},
	'missile-swarm': {
		name: 'Missile swarm',
		kind: 'torpedo',
		rarity: 'uncommon',
		cost: 4,
		power: 54,
		aim: 0.7,
		hits: 5,
		reach: [1, 3],
		weapon: 'swarm',
		text: '5 small missiles that land 1 to 3 rounds later.'
	},
	'emp-torpedo': {
		name: 'EMP torpedo',
		kind: 'torpedo',
		rarity: 'uncommon',
		cost: 3,
		power: 100,
		aim: 0.75,
		reach: [1, 4],
		effects: [
			{ kind: 'jam', rounds: 1 },
			{ kind: 'drain', by: 5 }
		],
		electronic: true,
		weapon: 'emp-torpedo',
		text: 'If it hits, their shield is gone, their next round does nothing and they lose 5 charge.'
	},
	'sensor-disruptor': {
		name: 'Sensor disruptor',
		kind: 'guard',
		rarity: 'uncommon',
		cost: 2,
		effects: [{ kind: 'dodge', by: 0.55, rounds: 4 }],
		electronic: true,
		text: 'Shots at you are 55% likelier to miss for 4 rounds.'
	},
	'signal-scrambler': {
		name: 'Signal scrambler',
		kind: 'guard',
		rarity: 'uncommon',
		cost: 2,
		effects: [{ kind: 'scramble' }, { kind: 'drain', by: 6 }],
		electronic: true,
		text: 'Ends everything that’s helping them, and costs them 6 charge.'
	},
	'power-siphon': {
		name: 'Power siphon',
		kind: 'repair',
		rarity: 'uncommon',
		cost: 0,
		effects: [{ kind: 'steal', by: 5 }],
		electronic: true,
		text: 'Takes 5 of their charge for you.'
	},
	'ion-beam': {
		name: 'Ion beam',
		kind: 'cannon',
		rarity: 'rare',
		cost: 5,
		power: 190,
		aim: 0.95,
		effects: [{ kind: 'drain', by: 6 }],
		electronic: true,
		weapon: 'ion-cannon',
		text: 'If it hits, their shield is gone and they lose 6 charge.'
	},
	'hacking-probe': {
		name: 'Hacking probe',
		kind: 'guard',
		rarity: 'rare',
		cost: 5,
		effects: [{ kind: 'jam', rounds: 2 }],
		electronic: true,
		text: 'Gets into their computer. Their next 2 rounds do nothing.'
	},
	'system-crash': {
		name: 'System crash',
		kind: 'guard',
		rarity: 'legendary',
		cost: 8,
		effects: [{ kind: 'jam', rounds: 4 }],
		electronic: true,
		text: 'Everything over there restarts. Their next 4 rounds do nothing.'
	},
	'free-drink': {
		name: 'Buy them a drink',
		kind: 'guard',
		rarity: 'uncommon',
		cost: 2,
		effects: [{ kind: 'dodge', by: 0.4, rounds: 8 }],
		alone: true,
		text: 'Nobody else gets an order this turn. Their shots are 40% likelier to miss for 8 rounds.'
	},
	'tractor-beam': {
		name: 'Tractor beam',
		kind: 'guard',
		rarity: 'uncommon',
		cost: 1,
		effects: [
			{ kind: 'pin', by: 1, rounds: 4 },
			{ kind: 'drain', by: 3 }
		],
		text: 'Holds them for 4 rounds, so they can’t dodge anything. Costs them 3 charge.'
	},
	'hull-breaker': {
		name: 'Hull breaker',
		kind: 'cannon',
		rarity: 'uncommon',
		cost: 4,
		power: 110,
		aim: 0.85,
		effects: [{ kind: 'crack', by: 0.4, rounds: 4 }],
		weapon: 'mass-driver',
		text: 'If it hits, everything does 40% more to them for the next 4 rounds.'
	},
	'mirror-plating': {
		name: 'Mirror plating',
		kind: 'guard',
		rarity: 'uncommon',
		cost: 2,
		effects: [{ kind: 'mirror', by: 0.5, rounds: 4 }],
		text: 'Half of what cannons do to you goes back to them, for 4 rounds.'
	},
	'bolted-plates': {
		name: 'Bolted plates',
		kind: 'guard',
		rarity: 'uncommon',
		cost: 2,
		effects: [{ kind: 'guard', by: 0.45, rounds: 4 }],
		text: 'Hits do 45% less to you for 4 rounds. Armor-piercing ones go right through.'
	},
	'coolant-leak': {
		name: 'Coolant leak',
		kind: 'guard',
		rarity: 'uncommon',
		cost: 2,
		effects: [{ kind: 'leak', by: 3, rounds: 5 }],
		electronic: true,
		text: 'They lose 3 charge a round for 5 rounds.'
	},
	firewall: {
		name: 'Firewall',
		kind: 'guard',
		rarity: 'uncommon',
		cost: 1,
		effects: [{ kind: 'cleanse' }, { kind: 'hard', by: 1, rounds: 6 }],
		electronic: true,
		text: 'Ends what’s wrong with your ship, and nothing new sticks to it for 6 rounds.'
	},
	'lance-battery': {
		name: 'Lance battery',
		kind: 'heavy',
		rarity: 'uncommon',
		cost: 13,
		power: 420,
		aim: 1,
		weapon: 'lance-battery',
		text: 'Never misses. Only fires in a big gun round.'
	},
	'point-defense': {
		name: 'Point defense',
		kind: 'guard',
		rarity: 'uncommon',
		cost: 2,
		effects: [{ kind: 'intercept' }],
		weapon: 'point-defense',
		text: 'Shoots down every torpedo on its way to you.'
	},
	'welding-crew': {
		name: 'Welding crew',
		kind: 'repair',
		rarity: 'uncommon',
		cost: 3,
		effects: [{ kind: 'mend', by: 75, rounds: 4 }],
		text: 'Repairs 75 hull a round for 4 rounds.'
	},
	'targeting-computer': {
		name: 'Targeting computer',
		kind: 'repair',
		rarity: 'uncommon',
		cost: 2,
		effects: [{ kind: 'aim', by: 0.3, rounds: 4 }],
		text: 'Your shots are 30% likelier to hit for 4 rounds.'
	},

	'gun-deck': {
		name: 'Gun deck',
		kind: 'repair',
		rarity: 'uncommon',
		cost: 1,
		effects: [{ kind: 'gun', rounds: 3 }],
		text: 'Big guns can fire for the next 3 rounds.'
	},
	'range-finder': {
		name: 'Range finder',
		kind: 'repair',
		rarity: 'rare',
		cost: 3,
		effects: [{ kind: 'opening', rounds: 1 }],
		text: 'A target lock in the next round.'
	},
	'reactor-overload': {
		name: 'Reactor overload',
		kind: 'repair',
		rarity: 'uncommon',
		cost: 0,
		effects: [
			{ kind: 'charge', by: 14 },
			{ kind: 'strain', by: 100 }
		],
		text: '14 charge, and 100 damage to your own hull.'
	},

	'plasma-cannon': {
		name: 'Plasma cannon',
		kind: 'cannon',
		rarity: 'rare',
		cost: 6,
		power: 280,
		aim: 0.86,
		weapon: 'plasma-cannon',
		text: 'Lands the round you fire it.'
	},
	railgun: {
		name: 'Railgun',
		kind: 'cannon',
		rarity: 'rare',
		cost: 7,
		power: 250,
		aim: 0.97,
		pierces: true,
		weapon: 'railgun',
		text: 'Hardly ever misses, and goes right through a brace.'
	},
	'particle-beam': {
		name: 'Particle beam',
		kind: 'repeater',
		rarity: 'rare',
		cost: 3,
		power: 110,
		aim: 0.88,
		most: 4,
		weapon: 'particle-beam',
		text: 'Fires for up to 4 rounds. Each one costs 3.'
	},
	'heavy-torpedo': {
		name: 'Heavy torpedo',
		kind: 'torpedo',
		rarity: 'rare',
		cost: 5,
		power: 290,
		aim: 0.6,
		reach: [2, 6],
		weapon: 'heavy-torpedo',
		text: 'Slow. Lands 2 to 6 rounds later.'
	},
	'cruise-missile': {
		name: 'Cruise missile',
		kind: 'torpedo',
		rarity: 'rare',
		cost: 5,
		power: 220,
		aim: 0.9,
		reach: [3, 7],
		weapon: 'cruise-missile',
		text: 'Rarely misses, but takes 3 to 7 rounds to get there.'
	},
	'rail-battery': {
		name: 'Rail battery',
		kind: 'heavy',
		rarity: 'rare',
		cost: 14,
		power: 500,
		aim: 1,
		pierces: true,
		weapon: 'rail-battery',
		text: 'Never misses, and goes through a brace. Only fires in a big gun round.'
	},
	'dry-dock': {
		name: 'Dry dock',
		kind: 'repair',
		rarity: 'rare',
		cost: 3,
		effects: [{ kind: 'calm', by: 650, rounds: 5, limit: 150 }],
		text: 'Repairs 650 hull 4 rounds from now, unless more than 150 damage gets to your hull first.'
	},
	'plasma-fire': {
		name: 'Plasma fire',
		kind: 'torpedo',
		rarity: 'rare',
		cost: 5,
		power: 110,
		aim: 0.8,
		reach: [1, 4],
		effects: [{ kind: 'burn', by: 100, rounds: 4 }],
		weapon: 'heavy-torpedo',
		text: 'If it hits, they burn for 100 a round for 4 rounds. Any repair puts it out.'
	},
	blackout: {
		name: 'Blackout',
		kind: 'guard',
		rarity: 'rare',
		cost: 4,
		effects: [
			{ kind: 'blind', by: 0.6, rounds: 4 },
			{ kind: 'leak', by: 2, rounds: 4 }
		],
		electronic: true,
		text: 'For 4 rounds, their shots are 60% likelier to miss and they lose 2 charge a round.'
	},
	'acid-spray': {
		name: 'Acid spray',
		kind: 'guard',
		rarity: 'rare',
		cost: 3,
		effects: [{ kind: 'crack', by: 0.6, rounds: 4 }],
		text: 'Eats their armor. Everything does 60% more to them for 4 rounds.'
	},
	'decoy-drones': {
		name: 'Decoy drones',
		kind: 'guard',
		rarity: 'rare',
		cost: 3,
		effects: [
			{ kind: 'decoy', by: 1, rounds: 6 },
			{ kind: 'dodge', by: 0.35, rounds: 6 }
		],
		text: 'For 6 rounds, torpedoes and missiles go for the drones, and other shots are 35% likelier to miss.'
	},
	'boarding-party': {
		name: 'Boarding party',
		kind: 'guard',
		rarity: 'rare',
		cost: 5,
		effects: [
			{ kind: 'scramble' },
			{ kind: 'burn', by: 70, rounds: 4 },
			{ kind: 'pin', by: 1, rounds: 4 }
		],
		text: 'Ends what’s helping them, sets them on fire for 70 a round and holds them, all for 4 rounds.'
	},
	'cloaking-field': {
		name: 'Cloaking field',
		kind: 'guard',
		rarity: 'rare',
		cost: 4,
		effects: [{ kind: 'dodge', by: 0.7, rounds: 3 }],
		text: 'Shots at you are 70% likelier to miss for 3 rounds.'
	},

	'gunnery-drill': {
		name: 'Gunnery drill',
		kind: 'crew',
		rarity: 'uncommon',
		cost: 1,
		effects: [{ kind: 'train', skill: 'power', by: 0.2 }],
		text: 'Whoever plays this does 20% more damage for the rest of the battle.'
	},
	'target-practice': {
		name: 'Target practice',
		kind: 'crew',
		rarity: 'uncommon',
		cost: 1,
		effects: [{ kind: 'train', skill: 'aim', by: 0.25 }],
		text: 'Whoever plays this is 25% likelier to hit for the rest of the battle.'
	},
	'damage-control': {
		name: 'Damage control',
		kind: 'crew',
		rarity: 'uncommon',
		cost: 1,
		effects: [{ kind: 'train', skill: 'care', by: 0.4 }],
		text: 'Repairs, shields, armor, mirrors, braces and charge cards from whoever plays this do 40% more for the rest of the battle.'
	},
	shortcuts: {
		name: 'Shortcuts',
		kind: 'crew',
		rarity: 'rare',
		cost: 1,
		effects: [{ kind: 'train', skill: 'thrift', by: 1 }],
		text: 'Every order from whoever plays this costs 1 less for the rest of the battle.'
	},
	'crew-marta': {
		name: 'Marta Crane',
		kind: 'crew',
		rarity: 'rare',
		cost: 2,
		effects: [{ kind: 'boost', by: 0.3, rounds: 4 }],
		crew: 'marta',
		text: 'Your shots do 30% more for 4 rounds.'
	},
	'crew-milo': {
		name: 'Milo Penhallow',
		kind: 'crew',
		rarity: 'rare',
		cost: 2,
		effects: [{ kind: 'absorb', by: 320 }],
		crew: 'milo',
		text: 'Hums at the shield. It takes the next 320 damage.'
	},
	'crew-ingrid': {
		name: 'Ingrid Bloom',
		kind: 'crew',
		rarity: 'rare',
		cost: 2,
		effects: [{ kind: 'repair', by: 310 }],
		crew: 'ingrid',
		text: 'Repairs 310 hull.'
	},
	'crew-greta': {
		name: 'Greta Hollis',
		kind: 'crew',
		rarity: 'rare',
		cost: 0,
		effects: [{ kind: 'charge', by: 16 }],
		crew: 'greta',
		text: 'Rewires the reactor for 16 charge.'
	},
	'crew-ada': {
		name: 'Ada Thorne',
		kind: 'crew',
		rarity: 'rare',
		cost: 2,
		effects: [{ kind: 'dodge', by: 0.4, rounds: 4 }],
		crew: 'ada',
		text: 'Shots at you are 40% likelier to miss for 4 rounds.'
	},
	'crew-sam': {
		name: 'Sam Tuck',
		kind: 'crew',
		rarity: 'rare',
		cost: 1,
		effects: [{ kind: 'steal', by: 6 }],
		crew: 'sam',
		text: 'Knows somebody over there. Takes 6 of their charge for you.'
	},

	'pilot-quickstep': {
		name: 'Quickstep',
		kind: 'crew',
		rarity: 'uncommon',
		cost: 3,
		effects: [{ kind: 'twist', twist: 'late', rounds: 3 }],
		captain: true,
		pilot: 'quickstep',
		text: 'Always one step ahead. Nothing lands on you for 3 rounds, and then all of it lands at once.'
	},
	'pilot-old-marrow': {
		name: 'Old Marrow',
		kind: 'crew',
		rarity: 'uncommon',
		cost: 1,
		effects: [{ kind: 'twist', twist: 'scrap', rounds: 4 }],
		captain: true,
		pilot: 'old-marrow',
		text: 'Sells what falls off. For 4 rounds, you get 1 charge for every 20 damage your hull takes.'
	},
	'pilot-doorstep-dot': {
		name: 'Doorstep Dot',
		kind: 'crew',
		rarity: 'uncommon',
		cost: 1,
		effects: [{ kind: 'deal', by: 3 }],
		captain: true,
		pilot: 'doorstep-dot',
		text: 'Sign here. Three cards from your deck come to your hand at once, even if it’s full.'
	},
	'pilot-lucky-gus': {
		name: 'Lucky Gus',
		kind: 'crew',
		rarity: 'rare',
		cost: 2,
		effects: [{ kind: 'twist', twist: 'coin', rounds: 4 }],
		captain: true,
		pilot: 'lucky-gus',
		text: 'Feeling lucky. For 4 rounds, every shot of yours that hits has an even chance of doing double.'
	},
	'pilot-widow-tern': {
		name: 'Widow Tern',
		kind: 'crew',
		rarity: 'legendary',
		cost: 3,
		effects: [{ kind: 'twist', twist: 'certain', rounds: 4 }],
		captain: true,
		pilot: 'widow-tern',
		text: 'None of your shots miss for 4 rounds, and everything that hits you does 20% less.'
	},
	'pilot-captain-vesper': {
		name: 'Captain Vesper',
		kind: 'crew',
		rarity: 'rare',
		cost: 2,
		effects: [{ kind: 'swap' }],
		captain: true,
		pilot: 'captain-vesper',
		text: 'Holds up a mirror. Every status on your ship and on theirs changes places.'
	},
	'pilot-grandmother-ash': {
		name: 'Grandmother Ash',
		kind: 'crew',
		rarity: 'legendary',
		cost: 6,
		effects: [{ kind: 'twist', twist: 'kind', rounds: 3 }],
		captain: true,
		pilot: 'grandmother-ash',
		text: 'Patches you up with whatever they throw. For 3 rounds, every hit on you repairs you instead.'
	},
	'pilot-karinasaurus': {
		name: 'Karinasaurus',
		kind: 'crew',
		rarity: 'rare',
		cost: 3,
		effects: [{ kind: 'twist', twist: 'lives', rounds: 8 }],
		captain: true,
		pilot: 'karinasaurus',
		text: 'Has a few lives left. If your ship goes down in the next 8 rounds, it’s back with 300 hull.'
	},
	'pilot-red-seven': {
		name: 'Red Seven',
		kind: 'crew',
		rarity: 'legendary',
		cost: 2,
		effects: [{ kind: 'twist', twist: 'twice', rounds: 2 }],
		captain: true,
		pilot: 'red-seven',
		text: 'There were two of them all along. Your orders in the next 2 rounds happen twice, for the price of one.'
	},
	'pilot-iron-bettina': {
		name: 'Iron Bettina',
		kind: 'crew',
		rarity: 'legendary',
		cost: 3,
		effects: [{ kind: 'twist', twist: 'even', rounds: 4 }],
		captain: true,
		pilot: 'iron-bettina',
		text: 'Doesn’t do small. For 4 rounds, every shot of yours that hits does at least 150, whatever fired it.'
	},
	'pilot-two-penny-joe': {
		name: 'Two-Penny Joe',
		kind: 'crew',
		rarity: 'uncommon',
		cost: 0,
		effects: [{ kind: 'trade' }],
		captain: true,
		pilot: 'two-penny-joe',
		text: 'A fair swap, he says. Your charge and theirs change places.'
	},
	'pilot-doctor-lumen': {
		name: 'Doctor Lumen',
		kind: 'crew',
		rarity: 'rare',
		cost: 3,
		effects: [{ kind: 'reverse' }],
		captain: true,
		pilot: 'doctor-lumen',
		text: 'Every torpedo on its way to you turns around.'
	},
	'pilot-the-duchess': {
		name: 'The Duchess',
		kind: 'crew',
		rarity: 'rare',
		cost: 1,
		effects: [{ kind: 'twist', twist: 'toll', rounds: 4 }],
		captain: true,
		pilot: 'the-duchess',
		text: 'One pays to hit a lady. For 4 rounds, every hit on you costs them 4 charge.'
	},
	'pilot-the-commodore': {
		name: 'The Commodore',
		kind: 'crew',
		rarity: 'rare',
		cost: 2,
		effects: [{ kind: 'twist', twist: 'underdog', rounds: 5 }],
		captain: true,
		pilot: 'the-commodore',
		text: 'Likes a fair fight. For 5 rounds, whoever has less of their hull left does half as much again.'
	},
	'pilot-lefty-the-dingo': {
		name: 'Lefty the Dingo',
		kind: 'crew',
		rarity: 'legendary',
		cost: 1,
		effects: [{ kind: 'snatch', by: 2 }],
		captain: true,
		pilot: 'lefty-the-dingo',
		text: 'Takes two cards out of their hand and puts them in yours. You don’t get to pick.'
	},
	'pilot-admiral-merrow': {
		name: 'Admiral Merrow',
		kind: 'crew',
		rarity: 'legendary',
		cost: 3,
		effects: [{ kind: 'now' }],
		captain: true,
		pilot: 'admiral-merrow',
		text: 'Everything that’s still on its way lands right now. Yours does half as much again, and theirs half.'
	},
	'crew-lev': {
		name: 'Lev Dorran',
		kind: 'crew',
		rarity: 'legendary',
		cost: 3,
		effects: [{ kind: 'twist', twist: 'opposite', rounds: 3 }],
		captain: true,
		crew: 'lev',
		text: 'The dice are loaded, just not yours. For 3 rounds, every shot of theirs that would hit misses, and every miss hits.'
	},
	'player-jim': {
		name: 'Jim',
		kind: 'crew',
		rarity: 'legendary',
		cost: 1,
		effects: [{ kind: 'mark', rounds: 2 }],
		reach: [1, 7],
		captain: true,
		player: 'jim',
		text: 'Sharp-eyed Jim. Pick one of the next 7 rounds. All you land in it and the round after hits, for half as much again.'
	},
	'player-pell': {
		name: 'Mudlark Pell',
		kind: 'crew',
		rarity: 'legendary',
		cost: 2,
		effects: [{ kind: 'twist', twist: 'again', rounds: 5 }],
		captain: true,
		player: 'pell',
		text: 'Never throws anything away. For 5 rounds, every shot of yours that misses turns around and tries again a round later.'
	},
	'player-odile': {
		name: 'Big Odile',
		kind: 'crew',
		rarity: 'legendary',
		cost: 3,
		effects: [{ kind: 'ram', by: 0.25 }],
		captain: true,
		player: 'odile',
		text: 'Doesn’t steer around things. Rams them, and both ships lose a quarter of the hull they have left.'
	},
	'player-ines': {
		name: 'Countdown Ines',
		kind: 'crew',
		rarity: 'legendary',
		cost: 3,
		effects: [{ kind: 'twist', twist: 'parcel', rounds: 6 }],
		captain: true,
		player: 'ines',
		text: 'Leaves something ticking on their ship. Whoever has it hands it over by landing a hit. In the 6th round it goes off for 500.'
	},
	'player-parrish': {
		name: 'Echo Parrish',
		kind: 'crew',
		rarity: 'legendary',
		cost: 2,
		effects: [{ kind: 'echo' }],
		captain: true,
		player: 'parrish',
		text: 'Says it right back. The last card they played happens again, this time for you, and for free.'
	},
	'player-nadim': {
		name: 'Thirsty Nadim',
		kind: 'crew',
		rarity: 'legendary',
		cost: 3,
		effects: [{ kind: 'twist', twist: 'leech', rounds: 5 }],
		captain: true,
		player: 'nadim',
		text: 'Doesn’t waste a drop. For 5 rounds, you get back half of what your shots take off their hull.'
	},
	'player-wick': {
		name: 'Registrar Wick',
		kind: 'crew',
		rarity: 'legendary',
		cost: 2,
		effects: [{ kind: 'twist', twist: 'once', rounds: 6 }],
		captain: true,
		player: 'wick',
		text: 'One at a time, please. For 6 rounds, only the first hit on you in each round counts.'
	},
	'pilot-capn-hector': {
		name: 'Cap’n Hector',
		kind: 'crew',
		rarity: 'legendary',
		cost: 2,
		effects: [{ kind: 'twist', twist: 'squawk', rounds: 4 }],
		captain: true,
		pilot: 'capn-hector',
		text: 'The parrot picks a ship every round for 4 rounds, and nothing that ship lands then hits. Squawk!'
	}
};

/** What card sharks have up their sleeve, which more than one can share. Each has a way around it. */
export const ACES: Record<AceId, { name: string; by: number; text: string }> = {
	chaff: {
		name: 'Chaff',
		by: 0.5,
		text: 'Half of the torpedoes and missiles that reach them come to nothing. Guns get through.'
	},
	thief: {
		name: 'Sticky fingers',
		by: 2,
		text: 'Every hit on you takes 2 of your charge for them. Dodge, use decoys, and don’t spend your last charge.'
	},
	fixer: {
		name: 'Always fixing',
		by: 25,
		text: 'Repairs 25 hull every round, but not while they’re on fire.'
	},
	plates: {
		name: 'Thick plates',
		by: 0.5,
		text: 'Shots of less than 100 damage only do half to them. Bring bigger guns, or something armor-piercing.'
	},
	shields: {
		name: 'Shields up',
		by: 600,
		text: 'Starts with a shield of 600. One hit from an electronic weapon takes it down.'
	},
	warheads: {
		name: 'Big warheads',
		by: 0.5,
		text: 'Their torpedoes and missiles do 50% more. Decoys and point defense stop them.'
	}
};

/** What every ship can do in any round, as often as there's charge for it. These aren't in anyone's deck. */
export const STANDING: CardId[] = [
	'pulse-laser',
	'autocannon',
	'torpedo',
	'patch-kit',
	'close-in',
	'pull-away'
];

export const HURTS: LastingKind[] = ['jam', 'burn', 'leak', 'blind', 'crack', 'pin'];

/** Whether a card changes how things are on a ship for a while, or puts that right. */
export const isStatus = (id: CardId) =>
	!!CARDS[id].effects?.some(
		(one) => 'rounds' in one || ['cleanse', 'scramble', 'train', 'maneuver'].includes(one.kind)
	);

export const isStanding = (value: unknown): value is CardId => STANDING.includes(value as CardId);

/** The cards there are to find. */
export const CARD_IDS = Object.keys(CARDS).filter((id) => !isStanding(id));

export const isCard = (value: unknown): value is CardId =>
	typeof value === 'string' && Object.hasOwn(CARDS, value) && !isStanding(value);

/** Captains and crew, who there's only one of. */
export const isPerson = (id: CardId) => !!(CARDS[id].captain || CARDS[id].crew);

export const COPIES: Record<CardRarity, number> = {
	common: 3,
	uncommon: 3,
	rare: 2,
	legendary: 1
};

export const mostOf = (id: CardId): number => (isPerson(id) ? 1 : COPIES[CARDS[id].rarity]);

export const RARITY_NAMES: Record<CardRarity, string> = {
	common: 'Common',
	uncommon: 'Uncommon',
	rare: 'Rare',
	legendary: 'Legendary'
};

export const DECK_SIZE = 20;

export const STARTER: Record<CardId, number> = {
	'evasive-burn': 2,
	'spare-shield': 2,
	'spare-cells': 2,
	'naval-battery': 1,
	'heavy-laser': 1,
	'missile-swarm': 1,
	'emp-missile': 2,
	'sensor-jammer': 1,
	'fire-bomb': 2,
	'decoy-flares': 1,
	dazzler: 1,
	reboot: 1,
	'tractor-beam': 1,
	'hull-breaker': 1,
	'mirror-plating': 1
};

export const spread = (counts: Record<CardId, number>): CardId[] =>
	Object.entries(counts).flatMap(([id, count]) => Array<CardId>(count).fill(id));

export const STARTER_DECK: CardId[] = spread(STARTER);

export const tally = (cards: CardId[]): Record<CardId, number> => {
	const counts: Record<CardId, number> = {};
	for (const id of cards) counts[id] = (counts[id] ?? 0) + 1;
	return counts;
};
