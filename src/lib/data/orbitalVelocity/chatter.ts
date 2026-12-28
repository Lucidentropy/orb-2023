import type { TemperamentId } from '$lib/types/orbitalVelocity';

/** When a ship that nobody is playing speaks up in a fight. */
export type ChatterKind =
	| 'stray'
	| 'warning'
	| 'provoked'
	| 'joins'
	| 'runs'
	| 'gives-up'
	| 'escaped'
	| 'hailed'
	| 'ambush'
	| 'hunter-arrives'
	| 'hunter-joins'
	| 'hunter-gives-up'
	| 'hunter-hailed'
	| 'splashed'
	| 'out-of-ammo'
	| 'out-of-everything'
	| 'recharging'
	| 'recharged'
	| 'overheated'
	| 'launches'
	| 'launches-fighters'
	| 'recalls'
	| 'lost'
	| 'feud'
	| 'feud-runs'
	| 'escort-trouble'
	| 'escort-pulls-back'
	| 'escort-rejoins'
	| 'escort-kill'
	| 'helps'
	| 'helped'
	| 'guard';

/** Words put into a line: `{player}` is the player's name and `{friend}` the ship being helped, or the one whose blast hit. */
export interface ChatterFill {
	player?: string;
	friend?: string;
}

/** A line is one of each list in a row, so the same thing comes out a different way most times. */
type Recipe = string[][];

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

const OPENERS = [
	'Hey!',
	'Whoa!',
	'Oi!',
	'Easy!',
	'Ow!',
	'Careful!',
	'Hey, hey, hey!',
	'Excuse me?',
	'Seriously?',
	'Ah!',
	'Yikes!',
	'Ouch!',
	'Hold it!',
	'Um.',
	'',
	''
];

const STRAY: Record<TemperamentId, string[]> = {
	warship: [
		'Check your fire, pilot.',
		'You are firing on a patrol ship.',
		'Watch where you’re shooting.',
		'Cease fire. Now.',
		'Mind your aim around us.',
		'That’s a fine waiting to happen.',
		'Point those guns somewhere else.'
	],
	raider: [
		'Watch where you’re shooting.',
		'You’ve got some nerve.',
		'Careful. I shoot back.',
		'Bad idea, friend.',
		'Looking for trouble?',
		'Do that again, I dare you.',
		'You scratched my paint.'
	],
	trader: [
		'Watch where you’re shooting!',
		'We’re just a cargo ship!',
		'My insurance doesn’t cover this!',
		'Do I look like a rock to you?',
		'That’s not a rock, that’s us!',
		'Mind your aim!',
		'You’re hitting me, you know.',
		'There’s cargo in here!'
	],
	hauler: [
		'Watch where you’re shooting!',
		'This hull is older than you are!',
		'We’re a freighter, not target practice!',
		'That was the good container!',
		'Please aim literally anywhere else.',
		'You’re denting the merchandise!'
	],
	civilian: [
		'Watch where you’re shooting!',
		'There are people on board!',
		'We’re not armed, you know!',
		'Who taught you to aim?',
		'Point it somewhere else!',
		'I felt that one!',
		'Friendly ship here!'
	]
};

const TAILS = [
	'',
	'',
	'',
	'',
	'Honestly.',
	'Unbelievable.',
	'Jeez.',
	'Some of us are working here.',
	'First week flying?',
	'I’m writing your name down.',
	'Was that on purpose?',
	'Rude.',
	'I just had this polished.',
	'Is your targeting computer on backwards?'
];

const WARNINGS = [
	'One more and we have a problem.',
	'Last warning.',
	'Do that again and see what happens.',
	'Keep it up and I’ll take it personally.',
	'That’s two. There won’t be a three.',
	'I’m counting, you know.',
	'Getting really tired of this.',
	'You want a fight? Because that’s how you get one.'
];

const PROVOKED: Record<TemperamentId, string[]> = {
	warship: [
		'Weapons free.',
		'You were warned.',
		'Hostile contact. Engaging.',
		'All right. You asked for it.',
		'That’s enough. Weapons hot.'
	],
	raider: [
		'That’s it!',
		'Right. You’re mine.',
		'Oh, now you’ve done it.',
		'Fresh meat!',
		'I was hoping you’d do that.',
		'Let’s dance.'
	],
	trader: [
		'That’s it, guns out!',
		'Okay, now I’m angry.',
		'You’ll regret that!',
		'Fine, have it your way!',
		'We’re not as helpless as we look!'
	],
	hauler: ['That’s it!', 'Okay, now I’m angry.', 'Turrets, make them go away.'],
	civilian: ['Okay, that’s enough!', 'Fine. Have it your way.', 'You’ll regret that!']
};

const JOINS = [
	'Leave them alone!',
	'Hey! That’s one of ours!',
	'Hold on, {friend}, I’m coming!',
	'Picking on {friend}? Try me.',
	'Nobody shoots at {friend} on my watch.',
	'I’ve got your back, {friend}.',
	'Coming about. Let’s see how you like it.',
	'You just made a mistake.'
];

const RUNS = [
	'Mayday, mayday! We’re under attack!',
	'Full power to the engines!',
	'We’re not stopping, don’t even ask!',
	'Somebody help! Anybody!',
	'Everybody hold on to something!',
	'Nope. Nope nope nope.',
	'Turrets, cover us! We’re getting out of here!',
	'Get us out of here!'
];

const GIVES_UP = [
	'Not worth the fuel.',
	'Fine. Run, then.',
	'You’re lucky I’ve got somewhere to be.',
	'Next time.',
	'I’ll remember that ship.',
	'Bah. Forget it.',
	'Go on, get lost.',
	'And stay away!',
	'Losing them. Breaking off.',
	'Not chasing that all day.'
];

const ESCAPED = [
	'Phew.',
	'We made it!',
	'Never doing that run again.',
	'Is it gone? I think it’s gone.',
	'I need a very long nap.',
	'Okay. Breathing again.'
];

const HAILED = [
	'You’ve got nothing to say I want to hear.',
	'Talk to my guns.',
	'Bit late for that, isn’t it?',
	'Hold still and we can talk after.',
	'Not now, I’m busy shooting at you.',
	'Oh, so now you want to chat.'
];

/** A pirate in lawless space who picks a fight with the player for no reason at all. */
const AMBUSH = [
	'Nice ship, {player}. Bit wasted on you.',
	'Wrong neighborhood, {player}.',
	'Hold still, {player}. This won’t take long.',
	'Toll’s due, {player}. Everything you’ve got.',
	'Look what drifted in.',
	'Fresh meat on the scope!',
	'Nobody comes out here unless they’re lost or rich. Which are you?',
	'Cut your engines and nobody gets hurt. Much.'
];

const HUNTER_ARRIVES = [
	'There you are, {player}. Took long enough.',
	'{player}! Someone’s paying good money for you.',
	'Found you, {player}. Nowhere to run now.',
	'Eyes on {player}. It’s payday, everyone.',
	'Well, well. {player}, in the flesh.',
	'Hello, {player}. Remember us? No? You will.',
	'Target sighted: {player}. Light them up.',
	'Thought you could hide out here, {player}?',
	'{player}, you’re a hard one to find. Not hard enough.',
	'Nice ship, {player}. We’ll take it from here.'
];

const HUNTER_JOINS = [
	'Right behind you, boss.',
	'On your wing.',
	'Let’s make this quick.',
	'I’ve got the left side.',
	'Is that them? Doesn’t look like much.',
	'Ready when you are.'
];

const HUNTER_GIVES_UP = [
	'We’ll find you again, {player}.',
	'This isn’t over, {player}.',
	'Run while you can, {player}.',
	'Pull back. We’ll catch them another day.',
	'Lost them. The boss won’t like this.',
	'Plenty of systems, {player}. We’ll be in all of them.'
];

const HUNTER_HAILED = [
	'Nothing to talk about, {player}. Hold still.',
	'Begging already, {player}?',
	'The price on you says no.',
	'Sorry, {player}. Nothing personal. Well, a bit personal.'
];

const SPLASHED = [
	'Watch the blast radius, {friend}!',
	'Hey! Some of us aren’t in this fight, {friend}.',
	'{friend}, you just singed my paint.',
	'Take it somewhere else, {friend}!',
	'Who taught you to fire into a crowd, {friend}?',
	'I’m sending you the repair bill, {friend}.',
	'Not near me, not near me!',
	'Can we keep the explosions over there, please?'
];

const OUT_OF_AMMO = [
	'Last one gone. Guns only now.',
	'Rack’s empty.',
	'That was my last missile.',
	'Out of the good stuff. Switching to guns.',
	'Magazine’s dry.',
	'No more where that came from.'
];

const OUT_OF_EVERYTHING = [
	'I’m out of everything. Pulling out.',
	'Nothing left to throw at you. This isn’t over.',
	'Dry. Breaking off.',
	'That’s all I had. Leaving.',
	'Out of rounds, out of here.'
];

const RECHARGING = [
	'Power’s low, backing off.',
	'Capacitors are drained. Give me a moment.',
	'Running hot. Pulling back to recharge.',
	'Guns are dry. Falling back.',
	'Need to let the cells catch up.',
	'Stand by, recharging.'
];

const OVERHEATED = [
	'We’re cooking in here. Backing off.',
	'Too hot. Give me a minute.',
	'Everything’s glowing that shouldn’t be.',
	'Heat’s through the roof. Breaking off to cool down.',
	'Someone open a window.'
];

const RECHARGED = [
	'Charged up. Going back in.',
	'Cells are full. Round two.',
	'Back to full power.',
	'Okay, where were we?',
	'Recharged. Here I come.'
];

const LAUNCHES = [
	'Launching drones.',
	'All lanes, launch.',
	'Deck crews, put them in the air.',
	'Swarm is away.',
	'Drones out. Let’s see you dodge all of them.',
	'Launch bays open.'
];

const LAUNCHES_FIGHTERS = [
	'Scramble the fighters.',
	'Flight deck, launch everything.',
	'Fighters away.',
	'All squadrons, you are cleared to launch.',
	'Get the wing up. Now.',
	'Launching fighters. Keep them off the hull.'
];

const RECALLS = [
	'All wings, return to the hangar.',
	'Recalling fighters.',
	'Bring them home, deck crews.',
	'Fighters, form up and land.',
	'That’ll do. Everyone back aboard.',
	'Clear the sky, we’re done here.'
];

const LOST = [
	'Where did they go?',
	'Lost them. Must have been a sensor ghost.',
	'Contact gone. Standing down.',
	'Huh. Nothing on the scope.',
	'I could have sworn there was someone there.',
	'Target’s vanished. Forget it.',
	'What were we shooting at again?'
];

const FEUD = [
	'{friend}, you’re a long way from home.',
	'There they are. Open fire.',
	'{friend}, turn around or lose the ship.',
	'Not in this system. Not today.',
	'I know that paint job. Guns up.',
	'We’ve got company, and it’s the wrong kind.',
	'{friend}, this is your only warning. That was it.',
	'All ships, engage {friend}.'
];

const FEUD_RUNS = [
	'They’re shooting at us! Anyone out there?',
	'We’re under attack! Could use some help here.',
	'Get us out of here!',
	'Hostiles! Full burn, go, go!',
	'Any ship in range, we’re taking fire!'
];

const ESCORT_TROUBLE = [
	'Shield’s gone. Could use a hand here.',
	'I’m taking a lot of fire, {player}.',
	'They’re all over me!',
	'No shield left. This is getting ugly.',
	'A little help would be nice.'
];

const ESCORT_PULLS_BACK = [
	'I’m hurt. Falling back behind you.',
	'Can’t take much more. Coming to you, {player}.',
	'Hull’s in bad shape. I need a minute.',
	'Pulling back. Cover me.',
	'That’s enough holes for now. Backing off.'
];

const ESCORT_REJOINS = [
	'Shield’s back up. Going in.',
	'I’m good again. Where are they?',
	'Patched up enough. Back to it.',
	'Okay, round two.',
	'Back with you, {player}.'
];

const ESCORT_KILL = [
	'Got one!',
	'That one’s done.',
	'Scratch one.',
	'They’re out of the fight.',
	'One less to worry about.',
	'That’s how it’s done.'
];

const HELPS = [
	'Leave {player} alone!',
	'Hang on, {player}. We’re coming in.',
	'That’s a friend of ours you’re shooting at.',
	'We’ve got you, {player}. Get your shield back up.',
	'Pick on somebody your own size. Us, for example.'
];

const HELPED = [
	'That’s the last of it. Fly safe, {player}.',
	'All clear. You owe us one, {player}. Not really.',
	'Right, back to work. Look after yourself.',
	'You’re clear, {player}. Go and get that looked at.'
];

/** Said by patrols and transports around a prison colony. */
const GUARD = [
	'Count’s off by one. Count again.',
	'Nobody has ever escaped from here. Not on my shift.',
	'Laundry cart’s heavy today.',
	'Somebody’s waving at me from the yard. I’m not supposed to wave back.',
	'Whose turn is it to check the fence? It’s mine, isn’t it.',
	'Two more for the colony. One of them says it’s a misunderstanding. So does the other one.',
	'They’ve asked for more spoons down there. I’m not saying it means anything.',
	'All quiet. I don’t like it. I also don’t like it when it isn’t.'
];

const RECIPES: Record<ChatterKind, (temperament: TemperamentId) => Recipe> = {
	stray: (temperament) => [OPENERS, STRAY[temperament], TAILS],
	warning: (temperament) => [OPENERS, [...WARNINGS, ...STRAY[temperament]], WARNINGS],
	provoked: (temperament) => [PROVOKED[temperament]],
	joins: () => [JOINS],
	runs: () => [RUNS],
	'gives-up': () => [GIVES_UP],
	escaped: () => [ESCAPED],
	hailed: () => [HAILED],
	ambush: () => [AMBUSH],
	'hunter-arrives': () => [HUNTER_ARRIVES],
	'hunter-joins': () => [HUNTER_JOINS],
	'hunter-gives-up': () => [HUNTER_GIVES_UP],
	'hunter-hailed': () => [HUNTER_HAILED],
	splashed: () => [SPLASHED],
	'out-of-ammo': () => [OUT_OF_AMMO],
	'out-of-everything': () => [OUT_OF_EVERYTHING],
	recharging: () => [RECHARGING],
	recharged: () => [RECHARGED],
	overheated: () => [OVERHEATED],
	launches: () => [LAUNCHES],
	'launches-fighters': () => [LAUNCHES_FIGHTERS],
	recalls: () => [RECALLS],
	lost: () => [LOST],
	feud: () => [FEUD],
	'feud-runs': () => [FEUD_RUNS],
	'escort-trouble': () => [ESCORT_TROUBLE],
	'escort-pulls-back': () => [ESCORT_PULLS_BACK],
	'escort-rejoins': () => [ESCORT_REJOINS],
	'escort-kill': () => [ESCORT_KILL],
	helps: () => [HELPS],
	helped: () => [HELPED],
	guard: () => [GUARD]
};

/** A line for a ship to say, put together at random. */
export function chatterLine(
	kind: ChatterKind,
	temperament: TemperamentId,
	{ player = 'pilot', friend = 'them' }: ChatterFill = {}
): string {
	const parts = RECIPES[kind](temperament).map(pick);
	const line = [...new Set(parts)].filter(Boolean).join(' ');
	return line.replaceAll('{player}', player).replaceAll('{friend}', friend);
}
