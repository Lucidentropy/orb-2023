import type { ShipFit, TestShip } from '$lib/types/orbitalVelocity';
import { hardpointsOf, readFit, stockFit } from './outfits';

/** One ship for each way to play, picked by testers with Change ship. Each has to fit in its ship's outfit space, or it can't be picked. */
export const TEST_SHIPS: TestShip[] = [
	{
		id: 'fighter',
		name: 'Fighter',
		purpose: 'Small, quick and all guns, for dogfights and flying up close.',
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
		id: 'bounty-hunter',
		name: 'Bounty hunter',
		purpose: 'Guns and missiles for bounties, with scanners to find who you’re after.',
		shipClass: 'corvette',
		gun: ['heavy-laser', 'ion-cannon'],
		secondary: ['missile-launcher', 'stiletto-launcher', 'snare-launcher', 'repair-bot-bay'],
		turret: ['autocannon-turret', 'point-defense'],
		outfits: [
			'afterburner',
			'shield-booster',
			'mass-scanner',
			'faction-scanner',
			'cloak-scanner',
			'nav-computer',
			'area-map'
		]
	},
	{
		id: 'trader',
		name: 'Trader',
		purpose: 'A big hold and a few turrets, for buying, selling and deliveries.',
		shipClass: 'heavy-freighter',
		turret: ['autocannon-turret', 'point-defense'],
		outfits: ['hold-extension', 'fuel-tank', 'shield-booster', 'nav-computer', 'area-map']
	},
	{
		id: 'miner',
		name: 'Miner',
		purpose: 'Heavy mining lasers and a bulk scoop, for breaking up rocks and selling the ore.',
		shipClass: 'grizzly',
		gun: ['heavy-mining-laser', 'heavy-mining-laser', 'mining-laser', 'mining-laser'],
		turret: ['mining-turret', 'mining-turret', 'point-defense', 'point-defense'],
		outfits: ['bulk-scoop', 'ore-pinger', 'hull-plating', 'nav-computer', 'area-map']
	},
	{
		id: 'smuggler',
		name: 'Smuggler',
		purpose: 'Fast, and hard to scan or hit with missiles, for running illegal goods past patrols.',
		shipClass: 'blockade-runner',
		gun: ['scrambler'],
		turret: ['point-defense', 'laser-turret'],
		outfits: [
			'signal-filter',
			'afterburner',
			'radar-jammer',
			'wake-masker',
			'engine-tune',
			'nav-computer',
			'area-map'
		]
	},
	{
		id: 'pirate',
		name: 'Pirate',
		purpose:
			'A cloak, ion weapons and a boarding crew, for disabling ships and taking what they carry.',
		shipClass: 'destroyer',
		gun: ['heavy-laser', 'ion-cannon'],
		turret: ['beam-turret', 'ion-turret'],
		outfits: [
			'cloaking-device',
			'boarding-crew',
			'cargo-scanner',
			'cargo-scoop',
			'signal-filter',
			'faction-scanner',
			'nav-computer',
			'area-map'
		]
	},
	{
		id: 'explorer',
		name: 'Explorer',
		purpose: 'The best survey probes and the longest range, for scanning planets and long trips.',
		shipClass: 'pathfinder',
		gun: ['pulse-laser'],
		turret: ['laser-turret', 'point-defense'],
		outfits: [
			'survey-probes-3',
			'fuel-tank',
			'fuel-scoop',
			'mass-damper',
			'fold-coil',
			'shield-booster',
			'nav-computer',
			'area-map'
		]
	},
	{
		id: 'passengers',
		name: 'Passenger pilot',
		purpose:
			'A cruise ship with an extra deck of cabins, for the biggest groups on the mission boards.',
		shipClass: 'liner',
		turret: ['point-defense'],
		outfits: ['passenger-deck', 'fuel-tank', 'shield-booster', 'nav-computer', 'area-map']
	},
	{
		id: 'warship',
		name: 'Warship',
		purpose:
			'Heavy guns, turrets on every side and torpedoes, for big fights and demanding tribute.',
		shipClass: 'cruiser',
		gun: ['plasma-cannon', 'railgun'],
		secondary: ['torpedo-tube', 'swarm-rack', 'interceptor-launcher', 'repair-bot-bay'],
		turret: ['beam-turret', 'flak-turret', 'plasma-turret', 'point-defense'],
		outfits: [
			'shield-booster',
			'shield-capacitor',
			'hull-plating',
			'reactive-armor',
			'repair-drones',
			'faction-scanner',
			'nav-computer',
			'area-map'
		]
	},
	{
		id: 'carrier',
		name: 'Carrier',
		purpose: 'A capital ship with fighters aboard. 5 launches them and calls them back.',
		shipClass: 'dreadnought',
		gun: ['lance', 'plasma-cannon'],
		secondary: ['swarm-rack', 'torpedo-tube', 'mine-layer', 'repair-bot-bay'],
		turret: ['point-defense', 'flak-turret', 'missile-turret', 'beam-turret', 'plasma-turret'],
		outfits: [
			'shield-booster',
			'shield-capacitor',
			'hull-plating',
			'reactive-armor',
			'repair-drones',
			'faction-scanner',
			'nav-computer',
			'area-map'
		]
	}
];

/** What a test ship is fitted with, or null if that wouldn't be allowed on its ship. */
export function testShipFit(test: TestShip): ShipFit | null {
	const used = { gun: 0, turret: 0, heavy: 0, secondary: 0 };
	const stock = stockFit(test.shipClass).mounts;
	const mounts = hardpointsOf(test.shipClass).map(({ mount, outfit }, index) => {
		const list = test[mount];
		if (!list && mount === 'secondary') return stock[index];
		if (!list) return mount === 'heavy' ? (outfit ?? null) : null;
		return list[used[mount]++ % list.length] ?? null;
	});
	return readFit(test.shipClass, { mounts, outfits: test.outfits });
}
