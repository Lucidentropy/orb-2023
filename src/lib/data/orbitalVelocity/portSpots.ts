import type { PortSpot } from '$lib/types/orbitalVelocity';

/** What a pilot in port is up to, as the list of who's online says it. */
export const PORT_SPOTS: Record<PortSpot, string> = {
	shipyard: 'Browsing the shipyard',
	outfitter: 'Shopping at the outfitter',
	ammo: 'Stocking up at the ammo depot',
	trade: 'Checking prices at the market',
	missions: 'Looking over the mission board',
	arena: 'Hanging around the arena',
	bout: 'Fighting in the arena',
	mail: 'Reading mail at the port authority',
	office: 'Doing paperwork at the port authority',
	room: 'Having a drink at the bar',
	person: 'Chatting with someone at the bar',
	talk: 'Eavesdropping at the bar',
	pilots: 'Meeting pilots for hire at the bar',
	bartender: 'Talking to the bartender',
	dice: 'Playing Space dice at the bar',
	cards: 'Playing Arcadian Stars at the bar',
	puck: 'Playing Cyberpuck 2070',
	deck: 'Looking for a card game at the bar',
	watch: 'Watching a card game at the bar',
	cell: 'Locked up'
};

export const readSpot = (spot: unknown): PortSpot | null =>
	typeof spot === 'string' && Object.hasOwn(PORT_SPOTS, spot) ? (spot as PortSpot) : null;

const BAR_SPOTS: PortSpot[] = [
	'room',
	'person',
	'talk',
	'pilots',
	'bartender',
	'dice',
	'cards',
	'puck',
	'deck',
	'watch'
];

export const isInBar = (spot: PortSpot | null | undefined): boolean =>
	!!spot && BAR_SPOTS.includes(spot);
