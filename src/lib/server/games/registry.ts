import { dev } from '$app/environment';
import { sessionOf } from '$lib/data/orbitalVelocity/sandbox';
import { orbitalVelocity, orbitalVelocitySandbox } from '$lib/server/games/orbitalVelocity';
import type { GameDefinition } from '$lib/types/games';

const games = new Map<string, GameDefinition>([[orbitalVelocity.slug, orbitalVelocity]]);

/** The game with a slug. Each session of the dev-only Sandbox is a game of its own. */
export function findGame(slug: string): GameDefinition | undefined {
	const session = dev ? sessionOf(slug) : undefined;
	return session === undefined ? games.get(slug) : orbitalVelocitySandbox(session);
}
