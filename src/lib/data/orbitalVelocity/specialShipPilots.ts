import type { SpecialPilot } from './specialPilots';

/** Whoever flies each special ship that has no other way into the game. */
export const SPECIAL_SHIP_PILOTS: SpecialPilot[] = [
	{
		id: 'missing-crew',
		helmet: {
			id: 'fishbowl',
			colors: { shell: '#1c1f22', trim: '#3a1414', visor: '#120808', suit: '#0c0d0f' }
		},
		greeting: '… … Hello. Has it been long?',
		opener: '{player}. We have a cabin with your name on it. It has always been there.',
		name: 'Nobody',
		everydayName: true,
		ship: 'threshold',
		rarity: 'mythical',
		look: {}
	},
	{
		id: 'night-projectionist',
		helmet: {
			id: 'can',
			colors: { shell: '#b8a04a', trim: '#2b2d33', visor: '#ff8fc7', suit: '#54483a' }
		},
		greeting:
			'You’re just in time. We’re halfway through the worst film ever made, and we have seven more.',
		opener: 'Down in front, {ship}! Some of us are trying not to enjoy this.',
		name: 'The Night Projectionist',
		ship: 'late-show',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'fare-dodger-finn',
		helmet: {
			id: 'rally',
			colors: { shell: '#3d6fb4', trim: '#e8e6df', visor: '#ffd257', suit: '#2f3a4c' }
		},
		greeting: 'I had twenty minutes in port and no job. Now I’ve got a ship and still no job.',
		opener: 'Hey, {player}, is anyone hiring? I do hauling, escorts and standing about in bars.',
		name: 'Fare Dodger Finn',
		ship: 'freelancer',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'major-tock',
		helmet: {
			id: 'dish',
			colors: { shell: '#d5dadf', trim: '#23262c', visor: '#9be0ff', suit: '#3b3e47' }
		},
		greeting:
			'Patrol saucer here. We’re dancing in the mess at eight. The steps are odd, but you’ll pick them up.',
		opener: 'All stations, a {ship} on our left. Or our right. We go round, so give it a minute.',
		name: 'Major Tock',
		ship: 'night-dial',
		rarity: 'rare',
		faction: 'blue',
		look: {}
	},
	{
		id: 'deep-ivor',
		helmet: {
			id: 'drill',
			colors: { shell: '#c9a14a', trim: '#5b3a29', visor: '#ff9a5a', suit: '#54483a' }
		},
		greeting: 'If you hear a loud grinding noise, that’s us. If it stops, start worrying.',
		opener: 'Is that a wall, {player}? No? Shame. We’ve come all this way with the drill.',
		name: 'Deep Ivor',
		ship: 'rock-auger',
		rarity: 'rare',
		faction: 'teal',
		look: {}
	},
	{
		id: 'officer-pell',
		helmet: {
			id: 'mailbox',
			colors: { shell: '#e9e4d4', trim: '#d9622b', visor: '#7fd4ff', suit: '#8f98a3' }
		},
		greeting:
			'Supplies for the moon base. Yes, there’s a moon base. No, we’ve lost track of the moon.',
		opener: '{player}, you haven’t passed a moon, have you? It would be going quite fast.',
		name: 'Supply Officer Pell',
		ship: 'switchback',
		rarity: 'rare',
		faction: 'white',
		look: {}
	},
	{
		id: 'professor-dusk',
		helmet: {
			id: 'lab',
			colors: { shell: '#f4efe6', trim: '#c9a14a', visor: '#ffd23c', suit: '#6a5a45' }
		},
		greeting: 'We’ve gone so far that my sister is now older than our mother. She sends her love.',
		opener: 'A {ship}! Do tell us, {player}, what year is it where you’re from?',
		name: 'Professor Dusk',
		ship: 'afterlight',
		rarity: 'rare',
		faction: 'white',
		look: {}
	},
	{
		id: 'lucky-gus',
		helmet: {
			id: 'wasp',
			colors: { shell: '#b3312c', trim: '#e6d9b0', visor: '#ffb648', suit: '#3a3d45' }
		},
		greeting: 'Fastest reload in the business. The flying in between is the bit I’m working on.',
		opener: 'Keep it under five minutes, {player}. I’ve got a ground crew on a stopwatch.',
		name: 'Lucky Gus',
		ship: 'red-kite',
		rarity: 'rare',
		faction: 'red',
		look: {}
	},
	{
		id: 'full-sail-fran',
		helmet: {
			id: 'trooper',
			colors: { shell: '#5a6b3c', trim: '#d8cfa8', visor: '#f0803c', suit: '#474a35' }
		},
		greeting: 'Doors open, cells loaded, kettle on. What do you need?',
		opener: 'Full sail, everyone! Oh, it’s only a {ship}. Half sail. Morning, {player}.',
		name: 'Full Sail Fran',
		ship: 'iron-squall',
		rarity: 'rare',
		faction: 'blue',
		look: {}
	},
	{
		id: 'the-top-half',
		helmet: {
			id: 'birdcage',
			colors: { shell: '#e8e6df', trim: '#b3312c', visor: '#5fc4e8', suit: '#4b5866' }
		},
		greeting:
			'This is the top half speaking. The bottom half has its own radio and its own opinions.',
		opener: 'Room for one more, {player}, if they don’t mind which half goes home.',
		name: 'The Top Half',
		ship: 'piggyback',
		rarity: 'rare',
		faction: 'gold',
		look: {}
	},
	{
		id: 'admiral-brine',
		helmet: {
			id: 'diver',
			colors: { shell: '#2f5f9e', trim: '#b3312c', visor: '#7df0d0', suit: '#17324d' }
		},
		greeting:
			'Up periscope. We know there’s no sea. The yard put one in and we’ve grown fond of it.',
		opener: 'Surface contact! It’s all surface out here. Good day to you, {ship}.',
		name: 'Admiral Brine',
		ship: 'blue-sound',
		rarity: 'mythical',
		look: {}
	},
	{
		id: 'karinasaurus',
		helmet: {
			id: 'cat',
			colors: { shell: '#f2a7c3', trim: '#fff4f7', visor: '#7de3d8', suit: '#8c3f5e' }
		},
		greeting:
			'Rawr! That’s dinosaur for hello. Yes, the ears are a cat’s. Nobody makes the other kind.',
		opener: 'Rawr, {player}! Did I scare you? Be honest. I’ve been practicing on {ship}s all week.',
		name: 'Karinasaurus',
		ship: 'rose-arc',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'bea-kiln',
		helmet: {
			id: 'rally',
			colors: { shell: '#a45030', trim: '#d6b17e', visor: '#96d6df', suit: '#352b28' }
		},
		greeting: 'I can fly this route blindfolded. The ship reminds me of that every time I miss a turn.',
		opener: '{player}, have you got a place to stop? My port spar has started singing again.',
		name: 'Bea Kiln',
		ship: 'cinnabar',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'number-nine',
		helmet: {
			id: 'riot',
			colors: { shell: '#26282e', trim: '#c9a14a', visor: '#59d0c4', suit: '#3b3e47' }
		},
		greeting: 'Officially this ship is still locked up. So are we, so everybody’s happy.',
		opener: 'You’re not a prison guard, are you, {player}? You’d have to tell us if you were.',
		name: 'Number Nine',
		ship: 'reprieve',
		rarity: 'mythical',
		look: {}
	},
	{
		id: 'captain-sparkler',
		helmet: {
			id: 'bulb',
			colors: { shell: '#ffd23c', trim: '#b3312c', visor: '#5fc4e8', suit: '#e8e6df' }
		},
		greeting: 'Patrol rocket on patrol! The nose comes off, but only on purpose.',
		opener: 'Three, two, one, hello! Sorry, {player}, everything here starts with a countdown.',
		name: 'Captain Sparkler',
		ship: 'sun-streak',
		rarity: 'rare',
		faction: 'blue',
		look: {}
	},
	{
		id: 'top-score',
		helmet: {
			id: 'die',
			colors: { shell: '#3d6fb4', trim: '#e3b23c', visor: '#7dff6a', suit: '#27303d' }
		},
		greeting: 'I got this job off a game machine in a trailer park. Nobody mentioned the war.',
		opener: '{player}! What’s your high score? No reason. We’re short of about a hundred pilots.',
		name: 'Top Score',
		ship: 'last-watch',
		rarity: 'rare',
		faction: 'white',
		look: {}
	},
	{
		id: 'instructor-mabel',
		helmet: {
			id: 'cone',
			colors: { shell: '#e0795a', trim: '#f1f3f5', visor: '#ffd257', suit: '#3a5f8a' }
		},
		greeting: 'Hands on the wheel, eyes on the stars. Not you, dear, I’m talking to the student.',
		opener: 'Give us plenty of room, {ship}. It’s their first lesson and my last nerve.',
		name: 'Instructor Mabel',
		ship: 'skylark',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'curator-oslo',
		helmet: {
			id: 'stargazer',
			colors: { shell: '#26282e', trim: '#c9a14a', visor: '#9be0ff', suit: '#2f3a4c' }
		},
		greeting: 'Eleven years of tinned pears. Please tell me you have something that isn’t a pear.',
		opener: 'Smile, {player}! It’s a nine-month exposure, so if you could hold it.',
		name: 'Curator Oslo',
		ship: 'long-exposure',
		rarity: 'mythical',
		faction: 'white',
		look: {}
	},
	{
		id: 'captain-hyphen',
		helmet: {
			id: 'parade',
			colors: { shell: '#e8e6df', trim: '#3d6fb4', visor: '#ff8fc7', suit: '#322b40' }
		},
		greeting: 'Everyone aboard is the best at what they do. None of them do what I say.',
		opener: 'Main gun’s charging, {player}. It’s fine, it’s always charging. Lovely {ship}.',
		name: 'Captain Hyphen',
		ship: 'cleft',
		rarity: 'mythical',
		faction: 'blue',
		look: {}
	},
	{
		id: 'lonely-bjorn',
		helmet: {
			id: 'owl',
			colors: { shell: '#8f98a3', trim: '#5b3a29', visor: '#f0803c', suit: '#38433d' }
		},
		greeting: 'We’re looking for signs of life. You’ll do.',
		opener:
			'Careful where you go, {player}. We passed a very large hole back there and somebody waved out of it.',
		name: 'Lonely Björn',
		ship: 'driftwood',
		rarity: 'rare',
		faction: 'white',
		look: {}
	},
	{
		id: 'captain-anya',
		helmet: {
			id: 'ace',
			colors: { shell: '#b3312c', trim: '#f4efe6', visor: '#8fe3ff', suit: '#5b6b7c' }
		},
		greeting:
			'The mission takes sixty years, so they sent the youngest crew they could find. Bedtime is still at nine.',
		opener: 'A {ship}! Everyone to the window! Sorry, {player}, it’s been a slow decade.',
		name: 'Captain Anya, Age 14',
		ship: 'dawn-wheel',
		rarity: 'mythical',
		look: {}
	},
	{
		id: 'mister-chalk',
		helmet: {
			id: 'cabinet',
			colors: { shell: '#3f7d5c', trim: '#e6d9b0', visor: '#ffd257', suit: '#38433d' }
		},
		greeting: 'You’d better have a note for being out here at this hour.',
		opener: 'No running in the shipping lanes, {player}. That goes for the {ship} too.',
		name: 'Mister Chalk',
		ship: 'hall-pass',
		rarity: 'rare',
		faction: 'white',
		look: {}
	},
	{
		id: 'left-and-right',
		helmet: {
			id: 'magnet',
			colors: { shell: '#b3312c', trim: '#f1f3f5', visor: '#7fd4ff', suit: '#2f5f9e' }
		},
		greeting: 'Left wing speaking. Right wing says hello. Right wing always says hello.',
		opener: 'We’d wave, {player}, but we’d have to agree which side.',
		name: 'Left and Right',
		ship: 'double-lift',
		rarity: 'rare',
		faction: 'gold',
		look: {}
	},
	{
		id: 'colonel-string',
		helmet: {
			id: 'dummy',
			colors: { shell: '#e8d6b8', trim: '#b3312c', visor: '#59d0c4', suit: '#27303d' }
		},
		greeting: 'Forgive the stiff wrists. We’re all a little wooden in this crew.',
		opener: 'Hold steady, {ship}. You’d be surprised who’s pulling the strings out here.',
		name: 'Colonel String',
		ship: 'crossjack',
		rarity: 'rare',
		faction: 'blue',
		look: {}
	},
	{
		id: 'junkyard-kay',
		helmet: {
			id: 'welder',
			colors: { shell: '#c07a3e', trim: '#2f7f86', visor: '#9be0a8', suit: '#474a35' }
		},
		greeting: 'There’s a map in my hand. No, really, hold on, I’ll take the glove off.',
		opener: 'Got any drive seals, {player}? I’ll swap you for a planet. It’s in kit form.',
		name: 'Junkyard Kay',
		ship: 'turnstone',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'slow-verity',
		helmet: {
			id: 'bucket',
			colors: { shell: '#8f98a3', trim: '#8e2018', visor: '#59d0c4', suit: '#3a3d45' }
		},
		greeting: 'She’s ugly, she’s slow, and she talks too much. The ship’s not great either.',
		opener:
			'{player}. The computer aboard says hello. The computer is afraid of you, but it’s afraid of everyone.',
		name: 'Slow Verity',
		ship: 'brass-tacks',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'frostbite-lou',
		helmet: {
			id: 'heron',
			colors: { shell: '#e4ded0', trim: '#2f7f86', visor: '#7fd4ff', suit: '#2e5358' }
		},
		greeting: 'Seeds in the cold hold, crew in the warm one. We only got it backwards the once.',
		opener: 'Coming through, {player}! These tomatoes had to be on a moon yesterday.',
		name: 'Frostbite Lou',
		ship: 'snowline',
		rarity: 'rare',
		faction: 'gold',
		look: {}
	},
	{
		id: 'inspector-shell',
		helmet: {
			id: 'safe',
			colors: { shell: '#5a6b3c', trim: '#c9a14a', visor: '#e0483e', suit: '#38433d' }
		},
		greeting: 'Customs. There’s a boarding party in the walls, so do try to be polite.',
		opener: 'Anything to declare, {player}? Take your time. We’ve got two hulls and all day.',
		name: 'Inspector Shell',
		ship: 'lockbox',
		rarity: 'rare',
		faction: 'white',
		look: {}
	},
	{
		id: 'ledger-annie',
		helmet: {
			id: 'magnet',
			colors: { shell: '#e3b23c', trim: '#2b2d33', visor: '#9be0a8', suit: '#54483a' }
		},
		greeting:
			'Forty thousand and six bolts. If you make me lose count I’ll charge you for all of them.',
		opener:
			'Mind the screw on your left, {player}. No, your other left. I’ve been after that one since spring.',
		name: 'Ledger Annie',
		ship: 'offcut',
		rarity: 'rare',
		faction: 'gold',
		look: {}
	},
	{
		id: 'relay-ruth',
		helmet: {
			id: 'dish',
			colors: { shell: '#6b4a8c', trim: '#e7c65a', visor: '#8fe3ff', suit: '#322b40' }
		},
		greeting: 'I can hear everyone from here. You hum when you think nobody’s listening.',
		opener: '{player}, the station you just left would like you to know you forgot your gloves.',
		name: 'Relay Ruth',
		ship: 'quill',
		rarity: 'mythical',
		faction: 'rose',
		look: {}
	},
	{
		id: 'drifter-dell',
		helmet: {
			id: 'trucker',
			colors: { shell: '#2f7f86', trim: '#ff9a5a', visor: '#ffd257', suit: '#2e5358' }
		},
		greeting:
			'Twenty years mapping, and one of the instruments has started asking what it’s all for. Don’t encourage it.',
		opener:
			'Hey, {player}. Is the surf any good where you’re headed? I’ve got the board and everything.',
		name: 'Drifter Dell',
		ship: 'long-weekend',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'captain-longwalk',
		helmet: {
			id: 'standard',
			colors: { shell: '#e4ded0', trim: '#3d6fb4', visor: '#59d0c4', suit: '#5b3a29' }
		},
		greeting: 'One moment, I was in the engine room. It’s a forty-minute walk.',
		opener:
			'Log entry: met a {ship}. The pilot seems to be called {player}. Setting off to tell the engineers.',
		name: 'Captain Longwalk',
		ship: 'far-shore',
		rarity: 'rare',
		faction: 'white',
		look: {}
	},
	{
		id: 'professor-pebble',
		helmet: {
			id: 'boulder',
			colors: { shell: '#8f98a3', trim: '#e3b23c', visor: '#ff9a5a', suit: '#322b40' }
		},
		greeting: 'I keep a brain, a robot and a rubber man aboard. The brain does the washing up.',
		opener: 'Splendid to see you, {player}! Is there a crime? There’s usually a crime.',
		name: 'Professor Pebble',
		ship: 'paperweight',
		rarity: 'rare',
		faction: 'white',
		look: {}
	},
	{
		id: 'forty-first-archivist',
		helmet: {
			id: 'cabinet',
			colors: { shell: '#5b3a29', trim: '#c9a14a', visor: '#9be0a8', suit: '#38433d' }
		},
		greeting: 'We’re on our way home. My great-grandmother was too.',
		opener:
			'Name, please, for the archive. {player}. And one {ship}. That’s page nine million, line four.',
		name: 'The Forty-First Archivist',
		ship: 'long-way-home',
		rarity: 'mythical',
		look: {}
	},
	{
		id: 'orchard-olive',
		helmet: {
			id: 'flowerpot',
			colors: { shell: '#c07a3e', trim: '#3f7d5c', visor: '#c8ff5a', suit: '#5a6b3c' }
		},
		greeting:
			'They told me to come back without the trees. I’ve had trouble with my radio ever since.',
		opener: 'Hello, {player}! Would you like a plum? They’re a bit nervous around {ship} engines.',
		name: 'Olive of the Orchard',
		ship: 'allotment',
		rarity: 'mythical',
		faction: 'green',
		look: {}
	},
	{
		id: 'mayor-of-dome-six',
		helmet: {
			id: 'birdcage',
			colors: { shell: '#6b655e', trim: '#c9a14a', visor: '#ffb468', suit: '#3d3530' }
		},
		greeting: 'I’m the mayor of all of this, as far as anybody here knows. What’s a “ship”?',
		opener: 'A light in the sky says its name is {player}. The council is going to need a minute.',
		name: 'The Mayor of Dome Six',
		ship: 'lost-property',
		rarity: 'time-lost',
		look: {}
	},
	{
		id: 'stan-upward',
		helmet: {
			id: 'prospector',
			colors: { shell: '#d9622b', trim: '#e8e6df', visor: '#5fc4e8', suit: '#4b5866' }
		},
		greeting: 'Straight up, straight down. I retired from sideways.',
		opener: 'Lovely view from up here, eh, {player}? Seen one exactly like it from the other side.',
		name: 'Stan Upward',
		ship: 'high-water',
		rarity: 'rare',
		faction: 'gold',
		look: {}
	},
	{
		id: 'stripes',
		helmet: {
			id: 'canary',
			colors: { shell: '#ffd23c', trim: '#23262c', visor: '#ff5a3c', suit: '#4b5866' }
		},
		greeting: 'Yes, we’re very colorful. No, the cargo isn’t dangerous. Yes, that’s a lie.',
		opener: 'If the stripes start to glow, {player}, that’s your cue to be somewhere else.',
		name: 'Stripes',
		ship: 'hazard-pay',
		rarity: 'rare',
		faction: 'teal',
		look: {}
	},
	{
		id: 'bent-nail',
		helmet: {
			id: 'can',
			colors: { shell: '#8f98a3', trim: '#3f7d5c', visor: '#ffffff', suit: '#3b3e47' }
		},
		greeting: 'Good news! Your parcel’s nearly here. Bad news, it’s not the one you ordered.',
		opener: 'Sign here, {player}. It says “{ship}”, but we can fit it round the back.',
		name: 'Bent Nail',
		ship: 'parcel',
		rarity: 'rare',
		faction: 'gold',
		look: {}
	},
	{
		id: 'doorstep-dot',
		helmet: {
			id: 'bucket',
			colors: { shell: '#f1f3f5', trim: '#3d6fb4', visor: '#9be0ff', suit: '#d5dadf' }
		},
		greeting: 'Two pints and a box of screws. You weren’t in, so I left them on an asteroid.',
		opener:
			'Milk’s here, {player}! It’s been on the road since the line shut down, so give it a sniff.',
		name: 'Doorstep Dot',
		ship: 'milk-run',
		rarity: 'rare',
		faction: 'gold',
		look: {}
	},
	{
		id: 'midnight-otto',
		helmet: {
			id: 'mailbox',
			colors: { shell: '#17324d', trim: '#c9a14a', visor: '#ffb648', suit: '#26282e' }
		},
		greeting:
			'Can’t stop, there are nine hundred letters to sort before the next jump and two are for me.',
		opener: 'Post for {player}! No, sorry. Post for someone with better handwriting.',
		name: 'Midnight Otto',
		ship: 'night-mail',
		rarity: 'rare',
		faction: 'gold',
		look: {}
	},
	{
		id: 'conductor-plum',
		helmet: {
			id: 'trucker',
			colors: { shell: '#6b4a8c', trim: '#e7c65a', visor: '#ff9a5a', suit: '#4a423a' }
		},
		greeting: 'We left with nine cars and we’ve got seven. Or eleven. I’ll walk back and count.',
		opener: 'Mind the gap, {ship}. There’s a train coming, and it’ll be coming for a while.',
		name: 'Conductor Plum',
		ship: 'slow-goods',
		rarity: 'rare',
		faction: 'gold',
		look: {}
	},
	{
		id: 'commander-ives',
		helmet: {
			id: 'warlord',
			colors: { shell: '#8f98a3', trim: '#22365e', visor: '#e0483e', suit: '#27303d' }
		},
		greeting: 'The war’s over, they tell me. We’ll finish the drill anyway.',
		opener: 'Unknown {ship}, this is a drill. It’s always a drill. Well flown, {player}.',
		name: 'Commander Ives',
		ship: 'bulwark',
		rarity: 'mythical',
		faction: 'blue',
		look: {}
	},
	{
		id: 'the-holidaymakers',
		helmet: {
			id: 'duck',
			colors: { shell: '#ffd23c', trim: '#d9622b', visor: '#5fc4e8', suit: '#3d6fb4' }
		},
		greeting: 'We’re not lost, we’re seeing the sights. Is this the way to the beach?',
		opener: 'Honk if you like {ship}s! You can’t hear it, but we’re honking, {player}.',
		name: 'The Holidaymakers',
		ship: 'camper',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'captain-barnaby-swell',
		helmet: {
			id: 'corsair',
			colors: { shell: '#5b3a29', trim: '#c9a14a', visor: '#59d0c4', suit: '#2f5f9e' }
		},
		greeting: 'Fair winds! There isn’t any wind, I know. It’s the thought that counts.',
		opener:
			'Ahoy, {player}! Mind the rigging, it’s older than your {ship} and it’s holding more up.',
		name: 'Captain Barnaby Swell',
		ship: 'fairwind',
		rarity: 'rare',
		look: {}
	},
	{
		id: 'sister-carillon',
		helmet: {
			id: 'warlord',
			colors: { shell: '#c9a14a', trim: '#8e2018', visor: '#ffb468', suit: '#26282e' }
		},
		greeting: 'Services are at six. The guns are at seven. Please don’t mix them up.',
		opener:
			'Bless you, {player}, and your little {ship}. We’ll ring the bell once. Do cover your ears.',
		name: 'Sister Carillon',
		ship: 'evensong',
		rarity: 'mythical',
		look: {}
	},
	{
		id: 'terry-the-builder',
		helmet: {
			id: 'boulder',
			colors: { shell: '#b3522c', trim: '#8f98a3', visor: '#ffd257', suit: '#6b4a2c' }
		},
		greeting: 'It’s a brick. It does what bricks do. You should see it land.',
		opener: 'Nice {ship}, {player}. Very pointy. You don’t get the same insulation, though.',
		name: 'Terry the Builder',
		ship: 'brick',
		rarity: 'rare',
		look: {}
	}
];
