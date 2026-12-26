import { describe } from 'node:test';

// Keep the shared Vite loader alive until every suite has registered its tests.
describe('Orbital Velocity', async () => {
	await import('./orbital-velocity/flight.mjs');
	await import('./orbital-velocity/gravity.mjs');
	await import('./orbital-velocity/ships.mjs');
	await import('./orbital-velocity/systems.mjs');
	await import('./orbital-velocity/combat.mjs');
	await import('./orbital-velocity/fights.mjs');
	await import('./orbital-velocity/multiplayer.mjs');
	await import('./orbital-velocity/server.mjs');
	await import('./orbital-velocity/licenses.mjs');
	await import('./orbital-velocity/projects.mjs');
	await import('./orbital-velocity/money.mjs');
	await import('./orbital-velocity/tribute.mjs');
	await import('./orbital-velocity/encounters.mjs');
	await import('./orbital-velocity/sandbox.mjs');
	await import('./orbital-velocity/fishing.mjs');
	await import('./orbital-velocity/mining.mjs');
	await import('./orbital-velocity/cargo.mjs');
	await import('./orbital-velocity/debris.mjs');
	await import('./orbital-velocity/beacons.mjs');
	await import('./orbital-velocity/radial.mjs');
	await import('./orbital-velocity/bar.mjs');
	await import('./orbital-velocity/helmets.mjs');
	await import('./orbital-velocity/deeds.mjs');
	await import('./orbital-velocity/crew.mjs');
	await import('./orbital-velocity/mail.mjs');
	await import('./orbital-velocity/events.mjs');
	await import('./orbital-velocity/flags.mjs');
	await import('./orbital-velocity/questShip.mjs');
	await import('./orbital-velocity/arena.mjs');
	await import('./orbital-velocity/prison.mjs');
	await import('./orbital-velocity/patrols.mjs');
	await import('./orbital-velocity/searches.mjs');
	await import('./orbital-velocity/tours.mjs');
	await import('./orbital-velocity/page.mjs');
});
