import type { ShipFit, TestShip } from '$lib/types/orbitalVelocity';
import { hardpointsOf, readFit } from './outfits';

/** Picked from Tune ship by testers. Each has to fit in its ship's outfit space, or it can't be picked. */
export const TEST_SHIPS: TestShip[] = [
	{
		id: 'dogfight',
		name: 'Dogfight',
		purpose:
			'A fighter with four forward guns and an afterburner, for dogfights and fighter passes.',
		shipClass: 'fighter',
		gun: ['pulse-laser', 'autocannon'],
		outfits: [
			'extra-racking',
			'afterburner',
			'vectored-thrusters',
			'engine-tune',
			'shield-booster',
			'nav-computer'
		]
	},
	{
		id: 'missile-boat',
		name: 'Missile boat',
		purpose:
			'A corvette with every kind of launcher, and point defense and flak turrets to shoot them down.',
		shipClass: 'corvette',
		gun: ['missile-launcher', 'stiletto-launcher', 'swarm-rack', 'interceptor-launcher'],
		turret: ['point-defense', 'flak-turret', 'missile-turret'],
		outfits: [
			'extra-racking',
			'afterburner',
			'shield-booster',
			'retro-thrusters',
			'nav-computer',
			'mass-scanner',
			'faction-scanner'
		]
	},
	{
		id: 'gun-line',
		name: 'Gun line',
		purpose:
			'A destroyer with one of each heavy gun and turret, and armor against every damage type.',
		shipClass: 'destroyer',
		gun: ['heavy-laser', 'railgun', 'plasma-cannon', 'ion-cannon'],
		turret: [
			'beam-turret',
			'autocannon-turret',
			'flak-turret',
			'ion-turret',
			'plasma-turret',
			'rail-turret'
		],
		outfits: [
			'extra-racking',
			'shield-booster',
			'shield-capacitor',
			'hull-plating',
			'reactive-armor',
			'hardened-circuits',
			'repair-drones',
			'nav-computer',
			'mass-scanner',
			'faction-scanner'
		]
	},
	{
		id: 'mining-rig',
		name: 'Mining rig',
		purpose: 'A miner with mining lasers and turrets, for breaking up rocks.',
		shipClass: 'miner',
		gun: ['mining-laser'],
		turret: ['mining-turret'],
		outfits: [
			'extra-racking',
			'hull-plating',
			'fuel-tank',
			'nav-computer',
			'mass-scanner',
			'area-map'
		]
	},
	{
		id: 'long-range',
		name: 'Long range',
		purpose:
			'A pathfinder with every drive and fuel upgrade, for jumps, hyperspace and long trips.',
		shipClass: 'pathfinder',
		gun: ['pulse-laser', 'laser'],
		turret: ['laser-turret'],
		outfits: [
			'extra-racking',
			'fuel-tank',
			'fuel-scoop',
			'mass-damper',
			'fold-coil',
			'running-start',
			'inertialess-drive',
			'overdrive',
			'engine-tune',
			'shield-booster',
			'fade',
			'area-map',
			'nav-computer',
			'mass-scanner',
			'faction-scanner'
		]
	},
	{
		id: 'fighter-carrier',
		name: 'Fighter carrier',
		purpose:
			'The Old Bulwark, the smallest ship with fighters, with point defense and a few guns, for trying out its wing: G launches them and calls them back.',
		shipClass: 'bulwark',
		gun: ['pulse-laser', 'missile-launcher'],
		turret: ['point-defense', 'flak-turret', 'laser-turret'],
		outfits: ['shield-booster', 'hull-plating', 'repair-drones', 'afterburner', 'nav-computer']
	},
	{
		id: 'carrier',
		name: 'Carrier',
		purpose:
			'The Dreadnought with heavy guns, launchers and a ring of defense turrets, for flying a carrier.',
		shipClass: 'dreadnought',
		gun: ['lance', 'plasma-cannon', 'swarm-rack', 'torpedo-tube'],
		turret: ['point-defense', 'flak-turret', 'missile-turret', 'beam-turret', 'plasma-turret'],
		outfits: [
			'extra-racking',
			'shield-booster',
			'shield-capacitor',
			'hull-plating',
			'reactive-armor',
			'repair-drones',
			'nav-computer',
			'mass-scanner',
			'faction-scanner',
			'area-map'
		]
	},
	{
		id: 'capital-batteries',
		name: 'Capital batteries',
		purpose:
			'The Breakwater with its four artillery batteries and 48 mixed turrets, for capital ship fights.',
		shipClass: 'breakwater',
		gun: ['lance'],
		turret: ['flak-turret', 'point-defense', 'beam-turret', 'autocannon-turret'],
		outfits: [
			'extra-racking',
			'shield-booster',
			'shield-capacitor',
			'hull-plating',
			'reactive-armor',
			'repair-drones',
			'nav-computer',
			'mass-scanner',
			'faction-scanner',
			'area-map'
		]
	}
];

/** What a test ship is fitted with, or null if that wouldn't be allowed on its ship. */
export function testShipFit(test: TestShip): ShipFit | null {
	const used = { gun: 0, turret: 0, heavy: 0 };
	const mounts = hardpointsOf(test.shipClass).map(({ mount, outfit }) => {
		const list = test[mount];
		if (!list) return mount === 'heavy' ? (outfit ?? null) : null;
		return list[used[mount]++ % list.length] ?? null;
	});
	return readFit(test.shipClass, { mounts, outfits: test.outfits });
}
