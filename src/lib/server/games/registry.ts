import { dev } from '$app/environment';
import { orbitalVelocity, orbitalVelocitySandbox } from '$lib/server/games/orbitalVelocity';
import type { GameDefinition } from '$lib/types/games';

export const gameDefinitions = new Map<string, GameDefinition>(
	[orbitalVelocity, ...(dev ? [orbitalVelocitySandbox] : [])].map((game) => [game.slug, game])
);
