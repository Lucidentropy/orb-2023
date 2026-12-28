import type { CardRarity } from '$lib/types/ovArcadian';
import type { PilotSave, RockFind } from '$lib/types/orbitalVelocity';
import { strayCard, withCard } from './arcadian';
import { CARDS } from './arcadianCards';
import { FOUND_HELMETS, HELMETS } from './helmets';

/** How likely each kind of find is every time a pilot breaks a rock. `card` is any that turns up by chance elsewhere. */
export const ROCK_FINDS = { helmet: 1 / 5000, rare: 1 / 1000, card: 1 / 500 };
/** The share of the rare cards that are a legendary one instead, until the pilot has it. */
const LEGENDARY_SHARE = 0.1;

const only = (rarity: CardRarity): Record<CardRarity, number> => ({
	common: 0,
	uncommon: 0,
	rare: 0,
	legendary: 0,
	[rarity]: 1
});

/** What falls out of a rock that a pilot broke, which is nothing nearly every time. */
export function findIn(
	save: Pick<PilotSave, 'cards' | 'crew' | 'helmets'>,
	random = Math.random
): RockFind | null {
	const { helmet: helmetOdds, rare, card: cardOdds } = ROCK_FINDS;
	const roll = random();
	const helmet = FOUND_HELMETS.find((id) => !save.helmets.includes(id));
	if (roll < helmetOdds) return helmet ? { helmet } : null;
	const past = roll - helmetOdds;
	if (past >= rare + cardOdds) return null;
	const legendary = past < rare * LEGENDARY_SHARE && strayCard(save, random, only('legendary'));
	const card = legendary || strayCard(save, random, past < rare ? only('rare') : undefined);
	return card ? { card } : null;
}

export function withRockFind(save: PilotSave, find: RockFind): PilotSave {
	if ('card' in find) return withCard(save, find.card);
	return { ...save, helmets: [...new Set([...save.helmets, find.helmet])] };
}

export const rockFindName = (find: RockFind): string =>
	'card' in find ? `${CARDS[find.card].name} card` : `${HELMETS[find.helmet].name} helmet`;
