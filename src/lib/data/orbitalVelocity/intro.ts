import type { IntroStep, PilotHelmet } from '$lib/types/orbitalVelocity';
import { offerOf } from './missions';

const WILMA: PilotHelmet = {
	id: 'standard',
	colors: { shell: '#f0702a', trim: '#f3e36b', visor: '#8fd0ff', suit: '#38506b' }
};

export const INTRO_SPEAKER = { name: 'Wilma Tack', role: 'Dockmaster', helmet: WILMA };

/** The dockmaster's own delivery: small enough for the starting ship, and without a jump. */
export const FIRST_JOB = offerOf({
	id: 'first-job',
	kind: 'delivery',
	source: 'bar',
	title: 'Coffee for Orb Prime',
	description:
		'“The landing crew on Orb Prime ran out of coffee this morning and they’re being unbearable about it. Take them these crates.”',
	done: 'The landing crew has the first crate open before you’ve shut the engines down. “Tell Wilma she’s forgiven,” one of them says, and pays you. There’s a mission board here too, if you’re after more work.',
	giver: { name: INTRO_SPEAKER.name, look: 'A clipboard in each hand.' },
	from: { system: 'home', port: 'orb-station' },
	to: { system: 'home', port: 'orb-prime' },
	cargo: { kind: 'goods', name: 'coffee', tons: 4, pickup: 'start' },
	pay: 1500,
	letter: 'first-job'
});

/**
 * What a new pilot hears before anything else, in order. `{name}` is the pilot's name,
 * `{ship}` their ship and `{credits}` what they start with.
 */
export const INTRO: IntroStep[] = [
	{
		shows: 'port',
		note: 'Dock nine. The dockmaster has a clipboard in each hand and isn’t reading either of them.',
		says: '{name}? You’re early. Nobody’s ever early. I run the docks here, and I’ve got something with your name on it.',
		choices: [
			{ label: 'Something good?', reply: 'Depends how picky you are.' },
			{ label: 'Is it a bill?', reply: 'Give it a week. No, it’s a ship.' }
		]
	},
	{
		shows: 'ship',
		says: 'That’s your {ship}, out there on the clamps. It’s had four owners, and three of them liked it. There’s no gun on it, so be nice to people.',
		choices: [
			{ label: 'What happened to the fourth?', reply: 'Bought a bigger one. They all do.' },
			{ label: 'What do I owe you?', reply: 'Nothing. It was taking up a dock.' }
		]
	},
	{
		shows: 'credits',
		says: 'There’s {credits} in the ship’s account too, and that’s yours. Buy something where it’s cheap and sell it where it isn’t, or lose it all at dice in the bar. I’d do the first one.',
		choices: [
			{
				label: 'Is there a catch?',
				reply: 'No catch. Be decent to people out there and we’re even.'
			},
			{ label: 'Where do I start?', reply: 'Somewhere close.' }
		]
	},
	{
		shows: 'job',
		says: 'I’ve got four tons of coffee for the landing crew on Orb Prime, and they’re getting unbearable about it. It’s right outside, and it’s hard to miss a planet. Want the job?',
		keys: [
			{ actions: ['land'], does: 'Take off' },
			{ actions: ['thrust'], does: 'Speed up' },
			{ actions: ['left', 'right'], does: 'Turn left and right' },
			{ actions: ['reverse'], does: 'Turn around, so you can slow down' },
			{
				actions: ['land'],
				does: 'Ask a planet if you can land, then land once you’re over it and going slowly'
			},
			{ actions: ['controls'], does: 'See every key, and change them' }
		],
		mouse: [
			{ how: 'Take off or Undock', does: 'Use the button on the port’s screen' },
			{ how: 'Click in space', does: 'Fly to that spot and stop there' },
			{
				how: 'Right-click a planet',
				does: 'Pick Land, and your ship flies over, slows down and lands'
			},
			{ how: 'Right-click anything', does: 'See what else you can do, such as hail it' },
			{
				how: 'Click “No course set”',
				does: 'Open the star map. Click a system there, then Jump'
			}
		],
		choices: [
			{ label: 'I’ll take it', opens: 'port', takesJob: true },
			{ label: 'I’ll find my own work', opens: 'missions' }
		]
	}
];
