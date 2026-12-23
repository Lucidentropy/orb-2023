import type { StarSystem } from '$lib/types/orbitalVelocity';
import { withAdded } from '../addedObjects';
import { savedLight } from '../lighting';
import { savedClasses } from '../systemClasses';
import arena from './arena.json';
import { HOME_SYSTEM } from './home';

export const ARENA_SYSTEM = 'arena';

/**
 * Empty space for trying out fights: nothing in it, and no ships but those spawned from its window.
 * Only exists in development, like the Testbed.
 */
export const arenaSystem = (): StarSystem => ({
	id: ARENA_SYSTEM,
	name: 'Arena',
	map: { x: -215, y: -60 },
	links: ['testbed'],
	objects: withAdded(arena, []),
	light: savedLight(arena, { global: true }),
	traffic: null,
	classes: savedClasses(arena),
	sky: HOME_SYSTEM.sky,
	asteroids: null
});
