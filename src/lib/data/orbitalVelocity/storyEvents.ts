import type {
	Mission,
	MissionMoment,
	PendingEvent,
	PilotSave,
	PrisonJobId,
	StoryEvent,
	StoryEventId
} from '$lib/types/orbitalVelocity';
import { joined } from './allies';
import { CREW } from './crew';
import { PATHFINDER, withRescued } from './farSide';
import { formatCredits } from './goods';
import { choiceWords, clipperRun, hasChosen, withClipperChoice } from './lentClipper';
import { isObject } from './lookTuning';
import { cargoText } from './missions';
import { colonyOf, daysOff, lockUp, shiftWorked, withFavors } from './prison';
import { shiftStanding } from './record';
import { ENCOUNTER_EVENTS } from './spaceEncounters';
import { SCIENTIST_HELMET, STRANGER_HELMET } from './storyHelmets';

const LOAN = 500;

/** What he says about Lucan Vey, whatever became of the Clipper. */
const HOW_HE_GOT_THERE =
	'“I never told you how I ended up in that black hole. It was Lucan. He called it a test flight. What he wanted was a way to move crates where no patrol would ever look, and he needed somebody to find out if it went anywhere. He didn’t pay you to rescue me. He paid to hear what I’d found.”';

const DISSONANT_SPACE: StoryEvent = {
	title: 'You have now entered dissonant space.',
	kicker: 'Ship computer',
	text: [
		'Nav computer unable to write to memory. Cause unknown.',
		'Sensor range is extremely inhibited. Cause unknown.',
		'Shields are draining. Cause unknown.',
		'Fuel is rising. Cause unknown.'
	],
	choices: [{ label: 'Continue' }]
};

/** What Farcall pays for its equipment, and the standing with them that comes with it. */
const RETURNED = { pay: 5000, standing: 6 };

/** Every event that can come up. Those starting with `sample` are only for the Sandbox. */
export const STORY_EVENTS: Record<StoryEventId, StoryEvent> = {
	'sample-notice': {
		title: 'The cargo has spoiled',
		kicker: 'Sample event',
		text: [
			'The crates started to smell two systems ago. Now they’ve started to leak.',
			'Nobody is going to sign for them.'
		],
		choices: [{ label: 'OK' }]
	},
	'sample-choice': {
		title: 'Someone sits down across from you',
		kicker: 'Sample event',
		helmet: {
			id: 'corsair',
			colors: { shell: '#2f4a4a', trim: '#d9a441', visor: '#7fd6c2', suit: '#4a3340' }
		},
		text: [
			'“I’ve been watching you play. I fix engines, I’m good at it, and I owe someone in this bar more than I have on me.”'
		],
		choices: [
			{
				label: 'Pay what they owe',
				note: formatCredits(LOAN),
				does: (save) =>
					save.credits < LOAN
						? `You only have ${formatCredits(save.credits)}`
						: withEvent({ ...save, credits: save.credits - LOAN }, 'sample-thanks')
			},
			{ label: 'Ask who they owe', does: (save) => withEvent(save, 'sample-notice') },
			{ label: 'Go back to your game', note: 'They’ll find someone else' }
		]
	},
	'sample-thanks': {
		title: 'Paid in full',
		kicker: 'Sample event',
		text: ['They count it twice, nod, and go to settle up.'],
		choices: [{ label: 'OK' }]
	},
	'wreck-found': {
		title: 'Somebody knocks back',
		kicker: 'Aboard the wreck',
		mission: true,
		helmet: CREW[PATHFINDER].helmet,
		text: [
			'The ship has no power and not much hull. You knock on what’s left of the airlock, and after a while somebody knocks back.',
			`“You’re real? I’ve had nine days to think about who’d turn up, and you weren’t on the list. I’m ${CREW[PATHFINDER].name}. I’ve been watching that hole the whole time, and I’ve worked out how to fly it. I can’t do it in this, though.”`,
			'The moment he’s across, what’s left of his ship comes apart.'
		],
		choices: [{ label: 'Come aboard', does: withRescued }]
	},
	'stranger-asks': {
		title: 'Lucan Vey has some questions',
		kicker: 'In the bar',
		mission: true,
		helmet: STRANGER_HELMET,
		text: [
			`“There he is. Good to see you, ${CREW[PATHFINDER].name.split(' ')[0]}.” He’s looking at you when he says it.`,
			'“So what’s over there? Any patrols? How wide is it, at the narrowest? Say you had something bigger than yours, a freighter for instance. Would it fit?”',
			'“Never mind. I’ll have more work for you soon. I’m in one bar or another at Home, most days.”'
		],
		choices: [
			{
				label: 'There’s nothing there at all',
				note: 'He writes that down, and looks pleased',
				does: (save) => withEvent(save, 'pathfinder-stays')
			},
			{
				label: 'Why do you ask?',
				note: '“No reason. I like to know things.”',
				does: (save) => withEvent(save, 'pathfinder-stays')
			}
		]
	},
	'pathfinder-stays': {
		title: `${CREW[PATHFINDER].name} waits until he’s gone`,
		kicker: 'In the bar',
		mission: true,
		helmet: CREW[PATHFINDER].helmet,
		text: [
			'“He didn’t ask how I was. Did you notice that?”',
			'“If it’s all the same to you, I’d sooner stay on. I get into less trouble with you than I do with him. And as long as I’ve got a seat, I can take us through that black hole again, either way.”'
		],
		choices: [{ label: 'Glad to have you' }]
	},
	'clipper-crate': {
		title: 'The clerk opens a can',
		kicker: 'On Muster Wheel',
		mission: true,
		text: [
			'A supply clerk called Tibor Lunt signs for the crates without counting them. He checks the corridor, levers the lid off the nearest one and opens a can.',
			'There are no peaches in it. It’s packed with stims, and so is the next one. A single can would get you arrested on a Bastion station like this.',
			'“Don’t look like that, you’re fine,” he says. “Why do you think he made you take the Clipper? Nobody can scan a Freelancer ship. In anything else, the first patrol would have had you.”'
		],
		choices: [
			{
				label: 'Those aren’t peaches',
				does: (save) =>
					clipperRun(save)
						? withEvent(
								save,
								hasChosen(save) ? 'clipper-again' : 'clipper-choice',
								choiceWords(save)
							)
						: save
			}
		]
	},
	'clipper-choice': {
		title: 'What do you do with the Clipper?',
		kicker: 'On Muster Wheel',
		mission: true,
		text: [
			'“Fly it back and he’ll pay you. He always does,” says Tibor, and he’s off down the corridor with the first crate.',
			'The Clipper is on its pad outside. The name on its papers isn’t Lucan’s.'
		],
		choices: [
			{
				label: 'Fly it back to Lucan',
				note: 'He pays {pay} when you land at {port}, and you get your {own} back there',
				does: (save) => withClipperChoice(save, 'clipper-returned')
			},
			{
				label: 'Keep it',
				note: 'No pay, and no more work from Lucan. The Clipper is your own ship from now on, though no yard will buy it. Your {own} waits at {yard}',
				does: (save) => withClipperChoice(save, 'clipper-kept')
			},
			{
				label: 'Report him to Bastion',
				note: 'They take the Clipper and pay you {reward}. You get your {own} back right here, and no more work from Lucan',
				does: (save, words) =>
					clipperRun(save) && !hasChosen(save)
						? withEvent(withClipperChoice(save, 'clipper-reported'), 'clipper-reported', words)
						: save
			}
		]
	},
	'clipper-again': {
		title: 'Peaches again',
		kicker: 'On Muster Wheel',
		mission: true,
		text: [
			'Tibor doesn’t bother opening one this time. “He’ll want the Clipper back,” he says. “Same as you told him.”'
		],
		choices: [{ label: 'I know the way' }]
	},
	'clipper-reported': {
		title: 'Lieutenant Hart takes notes',
		kicker: 'On Muster Wheel',
		mission: true,
		text: [
			'“Lucan Vey. We’ve waited three years for somebody to say that name out loud.” Two of her people are already towing the Clipper away, and somebody else is after Tibor.',
			'“That’s {reward} for you, and your {own} is on the next pad. If you’d like to do more of this, I have a Bailiff with nobody in it. I’ll be in the bar.”'
		],
		choices: [{ label: 'Good to know' }]
	},
	'dov-returned': {
		title: `${CREW[PATHFINDER].name} has something to say`,
		kicker: 'Aboard your ship',
		mission: true,
		helmet: CREW[PATHFINDER].helmet,
		text: [
			HOW_HE_GOT_THERE,
			'“He does pay, I’ll give him that, and you fly for who you like. Just look in the crates first. And thanks for coming to get me. He wouldn’t have.”'
		],
		choices: [{ label: 'I’ll keep an eye on him' }]
	},
	'dov-kept': {
		title: `${CREW[PATHFINDER].name} pats the Clipper`,
		kicker: 'Aboard your ship',
		mission: true,
		helmet: CREW[PATHFINDER].helmet,
		text: [
			HOW_HE_GOT_THERE,
			'“So no, I don’t feel bad about his Clipper. He left me out there with worse. I’m glad it was you who turned up.”'
		],
		choices: [{ label: 'So am I' }]
	},
	'dov-reported': {
		title: `${CREW[PATHFINDER].name} heard what you did`,
		kicker: 'Aboard your ship',
		mission: true,
		helmet: CREW[PATHFINDER].helmet,
		text: [
			HOW_HE_GOT_THERE,
			'“I should have told somebody myself. You did it instead, so thanks for that. And for coming to get me. Nobody else was going to.”'
		],
		choices: [{ label: 'Anytime' }]
	},
	'equipment-found': {
		title: 'Somebody’s equipment',
		kicker: 'Adrift',
		mission: true,
		text: [
			'It’s a metal case with a cable hanging off it, and one light on it is still blinking. You strap it in behind your seat.',
			'There’s no name on it, only half of a shipping label. It says “Tarazed Observatory”, and the rest is burned off.'
		],
		choices: [{ label: 'OK' }]
	},
	'farcall-tracker': {
		title: 'A handset beeps at you',
		kicker: 'In the bar on Tarazed Observatory',
		mission: true,
		bar: 'partyline-observatory',
		helmet: SCIENTIST_HELMET,
		text: [
			'You haven’t even picked a seat in the bar when a woman walks straight up to you, holding a handset that beeps faster with every step.',
			'“Our equipment tracker led us to you. Can you return our part, please?”'
		],
		choices: [
			{
				label: 'Here you go',
				does: (save) =>
					withEvent(
						{
							...save,
							credits: save.credits + RETURNED.pay,
							standing: shiftStanding(save.standing, 'rose', RETURNED.standing)
						},
						'farcall-thanks'
					)
			}
		]
	},
	'farcall-thanks': {
		title: 'Imke Solberg, Farcall',
		kicker: 'In the bar on Tarazed Observatory',
		mission: true,
		helmet: SCIENTIST_HELMET,
		text: [
			'She turns the case over twice and holds it up to the light. “It went into Hollow Crown months ago, and it’s been going places ever since. We thought the tracker was broken.”',
			`She pays you ${formatCredits(RETURNED.pay)} for the trouble. “I have work for somebody who finds things like this. Ask for me here.”`
		],
		choices: [{ label: 'OK' }]
	},
	'arrested-crate': {
		title: 'You’re under arrest',
		kicker: 'Customs',
		text: [
			'Customs is waiting on the pad, and they open the sealed crate before you’ve shut the engines down. There’s another sealed crate inside. They don’t like that at all.',
			'“Anything you’d like to say?” You say it isn’t yours. Everyone laughs, and somebody writes it on the wall under the others.'
		],
		choices: [{ label: 'OK', does: (save) => lockUp(save) }]
	},
	'arrested-contraband': {
		title: 'You’re under arrest',
		kicker: 'Customs',
		text: [
			'The people who run {port} already had their eye on you, so customs looks through your hold as soon as you’re down. They find {goods}, and take it away.',
			'You tell them it’s for personal use. They write that down very slowly.'
		],
		choices: [{ label: 'OK', does: (save) => lockUp(save) }]
	},
	'prison-wrench': {
		title: 'There’s a wrench in your bucket',
		kicker: '{colony}',
		text: [
			'It wasn’t there this morning. Two people are looking at you and whistling different tunes.'
		],
		choices: [
			{ label: 'Hand it in', note: 'A day off', does: (save) => lessTime(save) },
			{ label: 'Leave it where it is', note: 'Someone owes you a favor', does: owed }
		]
	},
	'prison-tray': {
		title: 'Somebody threw a tray',
		kicker: '{colony}',
		text: [
			'It hit the warden’s portrait square on the nose. The guard would like to know who has an arm like that. You saw the whole thing.'
		],
		choices: [
			{ label: 'Say who it was', note: 'A day off', does: (save) => lessTime(save) },
			{ label: 'Say it was the wind', note: 'Someone owes you a favor', does: owed }
		]
	},
	'prison-letter': {
		title: 'A guard needs help with a letter',
		kicker: '{colony}',
		text: [
			'It’s to someone in the kitchen at another colony. So far it says “Dear”, and he’s been at it since spring.'
		],
		choices: [
			{ label: 'Write him a good one', note: 'A day off', does: (save) => lessTime(save) },
			{
				label: 'Write one and read it to the whole block',
				note: 'Someone owes you a favor',
				does: owed
			}
		]
	},
	'prison-parade': {
		title: 'The parade has left',
		kicker: '{colony}',
		text: [
			'It went out through the gate, nobody has told it to stop, and it’s getting smaller. The sergeant has lost their voice, and is looking at you.'
		],
		choices: [
			{ label: 'Shout for them to halt', note: 'A day off', does: (save) => lessTime(save) },
			{ label: 'Wave', note: 'Someone owes you a favor', does: owed }
		]
	},
	'prison-vote': {
		title: 'They’re voting on the soup',
		kicker: '{colony}',
		text: [
			'It’s nine for and nine against, and has been since lunch. Both sides have noticed that you haven’t put your hand up yet.'
		],
		choices: [
			{ label: 'Vote, so everyone can go', note: 'A day off', does: (save) => lessTime(save) },
			{ label: 'Ask for a recount', note: 'Someone owes you a favor', does: owed }
		]
	},
	'prison-coin': {
		title: 'The count is one coin short',
		kicker: '{colony}',
		text: [
			'The clerk has locked the doors until it turns up. You can see it from here. It’s under somebody’s boot.'
		],
		choices: [
			{ label: 'Point at the boot', note: 'A day off', does: (save) => lessTime(save) },
			{ label: 'Look somewhere else', note: 'Someone owes you a favor', does: owed }
		]
	},
	'prison-plant': {
		title: 'One of the plants is humming',
		kicker: '{colony}',
		text: [
			'It isn’t on the list, and someone has given it a name. The gardener would like it gone by lunch.'
		],
		choices: [
			{ label: 'Pull it up', note: 'A day off', does: (save) => lessTime(save) },
			{ label: 'Hide it behind the beans', note: 'Someone owes you a favor', does: owed }
		]
	},
	'prison-caller': {
		title: 'A caller has been waiting for eleven years',
		kicker: '{colony}',
		text: [
			'They don’t remember who they rang for. The supervisor wants the line cleared, but everyone on your row has got to know them, and they’re all listening.'
		],
		choices: [
			{ label: 'Clear the line', note: 'A day off', does: (save) => lessTime(save) },
			{ label: 'Ask how their sister is', note: 'Someone owes you a favor', does: owed }
		]
	},
	'prison-meter': {
		title: 'The meter runs backward',
		kicker: '{colony}',
		text: [
			'Light is charged by the hour here, and someone has found a way to be paid for it. The foreman has seen the numbers and can’t make sense of them.'
		],
		choices: [
			{ label: 'Explain it to the foreman', note: 'A day off', does: (save) => lessTime(save) },
			{ label: 'Explain it to everyone else', note: 'Someone owes you a favor', does: owed }
		]
	},
	freed: {
		title: 'You’ve done your time',
		kicker: 'Released',
		text: [
			'They give you back your boots, and a pair that isn’t yours. A transport drops you off beside your ship.',
			'Whoever locked you up thinks a little better of you now.'
		],
		choices: [{ label: 'OK' }]
	},
	'fine-paid': {
		title: 'All paid up',
		kicker: 'Released',
		text: [
			'The clerk counts it, stamps a form and stops calling you by a number. A transport drops you off beside your ship.'
		],
		choices: [{ label: 'OK' }]
	},
	escaped: {
		title: 'Out with the laundry',
		kicker: 'Escaped',
		text: [
			'Nobody looks twice at a cart of jumpsuits, even one that sneezes. You climb out a few hours later, folded, on the same dock as your ship.',
			'Whoever locked you up has noticed, and thinks less of you for it.'
		],
		choices: [{ label: 'OK' }]
	},
	'escaped-shuttle': {
		title: 'Out with the repair crew',
		kicker: 'Escaped',
		text: [
			'You carry a ladder to the shuttle, and nobody has ever stopped anyone with a ladder. The crew is one too many when it leaves, and exactly right again once it has dropped you off beside your ship.',
			'Whoever locked you up has noticed, and thinks less of you for it.'
		],
		choices: [{ label: 'OK' }]
	},
	'escaped-courier': {
		title: 'Signed for',
		kicker: 'Escaped',
		text: [
			'You go out in a mail sack, with a stamp on your forehead and no return address. The courier drops you beside your ship, and needs a signature. You sign.',
			'Whoever locked you up has noticed, and thinks less of you for it.'
		],
		choices: [{ label: 'OK' }]
	},
	'escaped-barge': {
		title: 'Taken out with the trash',
		kicker: 'Escaped',
		text: [
			'Nobody searches the garbage twice. You climb out on the dock beside your ship, and people give you plenty of room.',
			'Whoever locked you up has noticed, and thinks less of you for it.'
		],
		choices: [{ label: 'OK' }]
	},
	'artifact-found': {
		title: '{name}',
		kicker: 'Artifact',
		artifact: true,
		text: ['{about}', '{count}'],
		choices: [{ label: 'Keep it' }]
	},
	'dissonant-space': {
		...DISSONANT_SPACE,
		text: [...DISSONANT_SPACE.text, 'No ports or ships in range.']
	},
	'dissonant-settled': DISSONANT_SPACE,
	'recorder-found': {
		title: 'The last thing on the recorder',
		kicker: 'Flight recorder',
		text: ['{words}', 'Someone who collects these paid {pay} for it.'],
		choices: [{ label: 'OK' }]
	},
	'allies-pair': {
		title: 'Going the same way',
		mission: true,
		kicker: 'On the radio',
		text: [
			'“{who} here, with {other}. We’re headed for {to}, and nobody likes this stretch alone. Mind if we tag along?”',
			'They have a Fighter each, and they’ll fight for you on the way.'
		],
		choices: [
			{
				label: 'Fly together',
				note: 'They follow you until you land there',
				does: (save, words) => joined(save, 'allies-pair', words)
			},
			{ label: 'Not today' }
		]
	},
	'allies-hauler': {
		title: 'A hauler on its own',
		mission: true,
		kicker: 'On the radio',
		text: [
			'“This is {who}. I’ve got a hold full of pumps for {to}, and an escort that never turned up. Let me follow you there and I’ll pay {pay}.”'
		],
		choices: [
			{
				label: 'Stay close to me',
				note: '{pay} when you land there',
				does: (save, words) => joined(save, 'allies-hauler', words)
			},
			{ label: 'I’m going another way' }
		]
	},
	'allies-patrol': {
		title: 'A patrol with time to spare',
		mission: true,
		kicker: '{navy}',
		text: [
			'“{who}, {navy} patrol. I’ve been posted to {to}, and nobody’s meant to fly alone this week, me included. Want some company?”'
		],
		choices: [
			{
				label: 'Glad to have you',
				note: 'A Corvette, until you land there',
				does: (save, words) => joined(save, 'allies-patrol', words)
			},
			{ label: 'I’d rather fly alone' }
		]
	},
	...ENCOUNTER_EVENTS
};

const INCIDENTS: StoryEventId[] = ['prison-wrench', 'prison-tray', 'prison-letter'];

function owed(save: PilotSave): PilotSave {
	return withFavors(save, 1);
}

/** A pilot's save with a day off their sentence, and what they're told if that was the last one. */
function lessTime(save: PilotSave): PilotSave {
	const after = daysOff(save, 1);
	return save.sentence && !after.sentence ? withEvent(after, 'freed') : after;
}

/** A pilot's save after a shift at a prison colony, where something always happens unless they're let go. */
export function afterShift(save: PilotSave, job: PrisonJobId): PilotSave {
	if (!save.sentence) return save;
	const after = shiftWorked(save, job);
	if (!after.sentence) return withEvent(after, 'freed');
	const { name, incident } = colonyOf(save.sentence);
	const incidents = incident ? [incident, ...INCIDENTS] : INCIDENTS;
	return withEvent(after, incidents[save.sentence.shifts % incidents.length], { colony: name });
}

export const isStoryEvent = (value: unknown): value is StoryEventId =>
	typeof value === 'string' && Object.hasOwn(STORY_EVENTS, value);

/** A pilot's save with an event waiting for them, unless it already is. `words` fill the gaps in its text. */
export const withEvent = (
	save: PilotSave,
	id: StoryEventId,
	words?: Record<string, string>
): PilotSave =>
	save.events.some((waiting) => waiting.id === id)
		? save
		: { ...save, events: [...save.events, { id, ...(words ? { words } : {}) }] };

/** The same with the events that missions have for something that has just happened to them. */
export const withMissionEvents = (
	save: PilotSave,
	missions: Mission[],
	moment: MissionMoment
): PilotSave =>
	missions.reduce((after, { events, title, cargo }) => {
		const id = events?.[moment];
		return id
			? withEvent(after, id, { mission: title, cargo: cargo ? cargoText(cargo) : '' })
			: after;
	}, save);

/** The next event to ask a pilot about, given the port whose bar they're in, if any. Those for the bar come first there. */
export const nextEvent = (events: PendingEvent[], bar: string | null): PendingEvent | null =>
	events.find(({ id }) => bar !== null && STORY_EVENTS[id].bar === bar) ??
	events.find(({ id }) => !STORY_EVENTS[id].bar) ??
	null;

/** A pilot's save once they've picked a choice, why they can't, or null if they weren't being asked that. */
export function answered(save: PilotSave, id: unknown, choice: unknown): PilotSave | string | null {
	const asked = [save.landed, null]
		.map((bar) => nextEvent(save.events, bar))
		.find((next) => next?.id === id);
	if (!asked || typeof choice !== 'number') return null;
	const events = save.events.filter((waiting) => waiting !== asked);
	const picked = STORY_EVENTS[asked.id].choices[choice];
	if (!picked) return null;
	const after = { ...save, events };
	return picked.does?.(after, asked.words ?? {}) ?? after;
}

export const readEvents = (value: unknown): PendingEvent[] =>
	Array.isArray(value)
		? value.flatMap((one) => {
				if (!isObject(one) || !isStoryEvent(one.id)) return [];
				if (!isObject(one.words)) return [{ id: one.id }];
				const words = Object.entries(one.words).filter(
					(word): word is [string, string] => typeof word[1] === 'string'
				);
				return [{ id: one.id, words: Object.fromEntries(words) }];
			})
		: [];

const MOMENTS: MissionMoment[] = ['taken', 'arrived', 'late', 'done', 'failed'];

export function readMissionEvents(value: unknown): Mission['events'] {
	if (!isObject(value)) return undefined;
	const events = MOMENTS.flatMap((moment) => {
		const id = value[moment];
		return isStoryEvent(id) ? [[moment, id] as const] : [];
	});
	return events.length ? Object.fromEntries(events) : undefined;
}
