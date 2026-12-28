import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { FishBuyer, SystemObject } from '$lib/types/orbitalVelocity';
import { isDerelict } from './projects';

/** Credits for one space fish, from the port that pays the least to the one that pays the most. */
export const FISH_PRICES = { least: 60, most: 120, step: 5 };
/** The share of bars where someone buys fish. */
const SHARE = 0.2;
/** There's always someone at the port where new pilots start, who pays the least. */
const ALWAYS = 'orb-station';

const NAMES = [
	'Opal Finch',
	'Barnaby Roe',
	'Winnie Skerry',
	'Tobias Gill',
	'Maud Herring',
	'Cyrus Pike',
	'Nettie Brine',
	'Old Sal'
];

const PEOPLE: Pick<FishBuyer, 'look' | 'quote' | 'empty' | 'thanks'>[] = [
	{
		look: 'Rubber apron, rubber boots, and a table to themselves.',
		quote: 'Is that space fish I smell? Don’t be shy. I’ll take every one you’ve got.',
		empty: 'I buy space fish. You haven’t got any. Get a rig from an outfitter and try again.',
		thanks: 'Lovely. Look at the eyes on that one. All of them.'
	},
	{
		look: 'Has a cool box under the table, and something in it is knocking.',
		quote: 'Fish? Keep your voice down. Yes. All of it. Don’t ask who it’s for.',
		empty: 'Come back with some space fish and we’ll talk. Until then, I’m only here for the soup.',
		thanks: 'Pleasure. You never saw the box.'
	},
	{
		look: 'Runs a kitchen two decks down, going by the hat.',
		quote: 'I’ve a full dining room and nothing to put on the plates. How many have you got?',
		empty: 'I can’t cook what you haven’t caught. Bring me some space fish.',
		thanks:
			'That’s tonight’s menu saved. Nobody has worked out how to fry them yet, but we’re close.'
	},
	{
		look: 'Taking notes on a napkin, with a tape measure around their neck.',
		quote: 'Space fish! For research. I need a lot of them, as the last lot got out.',
		empty: 'I study space fish. It’s slow work without any. Would you catch me some?',
		thanks: 'Remarkable. No two of them agree on where the fins go.'
	}
];

/** Who buys space fish in a port's bar, or null if nobody does. Always the same person for the same place. */
export function fishBuyerAt(port: SystemObject): FishBuyer | null {
	if (port.quiet || !port.landable || port.gateway || isDerelict(port)) return null;
	const random = seededRandom(hashText(`fish:${port.id}`));
	const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)];
	const always = port.id === ALWAYS;
	if (random() >= SHARE && !always) return null;
	const { least, most, step } = FISH_PRICES;
	return {
		name: pick(NAMES),
		...pick(PEOPLE),
		price: always ? least : least + step * Math.floor(random() * ((most - least) / step + 1))
	};
}
