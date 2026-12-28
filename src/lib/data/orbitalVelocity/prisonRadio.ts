import type { PRISON_PLACES } from './prisonPlaces';

/** Seconds and distances for what's said on the radio in a system with a prison colony. */
export const PRISON_RADIO = {
	/** How long after a pilot jumps in they're warned, and when it's too late to bother. */
	welcome: 4,
	late: 40,
	/** How close to the colony's planet is too close, in its radii from its edge, and how far away counts as gone. */
	close: 2,
	clear: 3,
	/** The least time between two warnings about that. */
	again: 180,
	/** How long until a guard says something, at first and after that, and from how near, in pixels. */
	firstTalk: [25, 60] as [number, number],
	talk: [70, 150] as [number, number],
	reach: 1600
};

/** What the watch post says to pilots who jump in, by who runs the colony. */
export const PRISON_WELCOMES: Record<keyof typeof PRISON_PLACES, string[]> = {
	blue: [
		'You’re in a prison system. Keep your speed down, your hands visible and your hatches shut.',
		'This is a prison system, pilot. If anyone asks you for a ride, the answer is no, and so is the next one.'
	],
	red: [
		'This is a prison system. We voted, and you’re not to pick anyone up.',
		'Prison system. There was a motion to be friendlier about it. It’s been tabled.'
	],
	gold: [
		'Prison system. You’ve been counted on the way in, and you’ll be counted on the way out.',
		'This is a prison system. Anyone you leave with who you didn’t arrive with will be itemized.'
	],
	green: [
		'You are entering a prison system. By reading this far you’ve agreed to the terms.',
		'This is a prison system. Please don’t feed, water or talk to anything under the glass.'
	],
	rose: [
		'Welcome to a prison system. For visiting hours, please hold. There are no visiting hours.',
		'You’ve reached a prison system. If you know the number of the person you came for, please forget it.'
	],
	teal: [
		'Prison system. If you’re here to start work, you’re late. If not, keep moving.',
		'This is a prison system. Lost shovels are to be handed in, along with whoever is holding them.'
	]
};

/** What it says to pilots who fly close to the colony. */
export const TOO_CLOSE = [
	'That’s close enough. Nobody lands there who isn’t staying.',
	'Back it up, pilot. They can see you from the yard, and it gives them ideas.',
	'You’re very near the fence. It’s a long fence, so that took some doing.'
];
