import type { DeedId } from '$lib/types/orbitalVelocity';

/** What a pilot can go by once they've done what earns it, with `<Pilot>` where their name goes. */
export const TITLES: Record<DeedId, string> = {
	'destroy-ships': '<Pilot> the Gunner',
	'survey-planets': '<Pilot> the Surveyor',
	'plunder-ships': '<Pilot> the Plunderer',
	'play-dice': '<Pilot> the Regular',
	'make-jumps': '<Pilot> the Traveler',
	'lose-ships': 'Accident-Prone <Pilot>',
	'break-rocks': '<Pilot> the Rockbreaker',
	'finish-missions': '<Pilot> the Dependable',
	'scoop-cargo': '<Pilot> the Scavenger',
	'take-tribute': '<Pilot> the Conqueror',
	'fly-minutes': '<Pilot> the Restless',
	'get-fined': '<Pilot> the Usual Suspect',
	'disable-ships': '<Pilot> the Unplugger',
	'sell-goods': '<Pilot> the Merchant',
	land: '<Pilot> the Grounded',
	'capture-ships': '<Pilot> the Captor',
	'hire-escorts': 'Commander <Pilot>',
	'standing-blue': '<Pilot> the Lawful',
	'standing-red': '<Pilot> the Cooperative',
	'standing-gold': '<Pilot> the Shareholder',
	'standing-white': '<Pilot> the Registered',
	'standing-pirates': '<Pilot> the Outlaw',
	'standing-green': '<Pilot> the Test Subject',
	'standing-rose': '<Pilot> the Well-Connected',
	'standing-teal': '<Pilot> the Driller',
	'visit-systems': '<Pilot> the Wayfarer',
	'mission-pay': '<Pilot> the Wealthy',
	'catch-fish': '<Pilot> the Angler',
	'rob-ships': '<Pilot> the Robber',
	'combat-rating': '<Pilot> the Feared',
	'win-cards': '<Pilot> the Card Player',
	'days-alive': '<Pilot> the Survivor',
	'pirates-in-a-row': '<Pilot> the Pirate Hunter',
	'never-dark': '<Pilot> the Unblinking',
	'giant-killer': '<Pilot> the Giant Killer',
	'solo-tribute': '<Pilot> the One-Pilot Army',
	'on-time': '<Pilot> the Punctual',
	'no-harm': '<Pilot> the Harmless',
	'no-stops': '<Pilot> the Nonstop',
	'shuttle-pay': '<Pilot> the Thrifty',
	'escorts-home': '<Pilot> the Shepherd',
	smuggler: '<Pilot> the Smuggler',
	'big-sale': '<Pilot> the Tycoon',
	'hot-hand': '<Pilot> the High Roller',
	polyglot: '<Pilot> the Interpreter',
	'both-sides': '<Pilot> the Diplomat',
	'card-streak': '<Pilot> the Undefeated',
	'card-sharks': '<Pilot> the Shark Hunter',
	'captain-cards': '<Pilot> the Collector',
	'porch-light': '<Pilot> the Expected'
};

/** A pilot's name with the title they go by, if they have one. */
export const titled = (name: string, title?: DeedId | null): string =>
	title ? TITLES[title].replace('<Pilot>', () => name) : name;

export const readTitle = (value: unknown): DeedId | null =>
	typeof value === 'string' && Object.hasOwn(TITLES, value) ? (value as DeedId) : null;
