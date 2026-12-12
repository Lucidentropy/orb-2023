import { orbitalVelocity } from '$lib/server/games/orbitalVelocity';
import type { GameDefinition } from '$lib/types/games';

export const gameDefinitions = new Map<string, GameDefinition>(
	[orbitalVelocity].map((game) => [game.slug, game])
);
