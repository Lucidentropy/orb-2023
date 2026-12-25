/** Her ID in `SPECIAL_PILOTS`. */
export const HECTOR = 'capn-hector';

/** Days of the trial that Cap'n Hector keeps count of. */
export const TRIAL_DAYS = 30;

/** Hours of quiet flying before Hector first turns up and before the next time. */
export const HECTOR_WAIT: Record<'first' | 'again', [number, number]> = {
	first: [2, 4],
	again: [6, 12]
};
/** Seconds before she comes after a pilot who got away, which she does once a visit. */
export const HECTOR_FOLLOW: [number, number] = [20, 45];
/** How far off Hector drops out of hyperspace, and how close she comes before she calls, in pixels. */
export const HECTOR_DISTANCE = 1500;
export const HECTOR_REACH = 650;
/** Seconds Hector chases the pilot before giving up, and waits for an answer. */
export const HECTOR_CHASE = 90;
export const HECTOR_CALL = 45;

/** What Hector says, with a line for a trial that's still running and one for a trial that's over. */
type TrialLines = Record<'trial' | 'expired', string[]>;

const CALLS: TrialLines = {
	trial: [
		'Ahoy, {player}! Cap’n Hector here. It’s day {day} of your {trial}-day trial and you haven’t registered.',
		'Squawk! Is that an unregistered {ship} I see? Pick up, {player}.',
		'There you are, {player}. Day {day}. Not that I’m counting. I’m counting.'
	],
	expired: [
		'{player}! Your {trial}-day trial is over. This is day {day}. Squawk!',
		'Cap’n Hector here. Day {day} of {trial}, {player}. Have a think about that sum.',
		'Still flying that {ship}, and still not registered. Pick up, {player}.'
	]
};

const ANSWERS: TrialLines = {
	trial: [
		'That’s day {day} of {trial}. Would you like to register your copy of space?',
		'Friendly reminder, and I’m only friendly for {trial} days: please register.'
	],
	expired: [
		'Day {day} of a {trial}-day trial. In the old days I’d have opened fire by now. Please register.',
		'I’ve asked nicely, and I’ve asked loudly. I’ve only got the two. Will you register?'
	]
};

/** Said when a shot lands, which does nothing to her. */
export const HECTOR_SHRUGS = [
	'That tickles. Registered pilots don’t have to shoot at me.',
	'Better pilots than you have tried that since 1996.',
	'Squawk! Mind the feathers.'
];

export const HECTOR_SAYS = {
	ignored: 'Not picking up? Fine. I know what your ship looks like.',
	lost: 'You can’t outrun a reminder, {player}!',
	registered:
		'Registered! That’ll be nothing at all. I’ve never got this far before, I don’t know what happens now. Fly safe, {player}.',
	later: 'That’s what they all say. I’ll be back. I’m always back.',
	why: 'Because somebody has to ask. I did the same job in another galaxy, back in 1996. I was named after the office parrot. Now, about that registration.'
};

const pick = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)];
const stage = (day: number) => (day > TRIAL_DAYS ? 'expired' : 'trial');

export const hectorCall = (day: number) => pick(CALLS[stage(day)]);
export const hectorAnswer = (day: number) => pick(ANSWERS[stage(day)]);
