import type { ShipFit, TestShip } from '$lib/types/orbitalVelocity';
import { hardpointsOf, readFit, stockFit } from './outfits';

/** Picked from Tune ship by testers. Each has to fit in its ship's outfit space, or it can't be picked. */
export const TEST_SHIPS: TestShip[] = [
	{
		id: 'survey',
		name: 'Survey',
		purpose: 'A pathfinder with Mk I survey probes, for surveying planets and survey missions.',
		shipClass: 'pathfinder',
		outfits: ['survey-probes', 'nav-computer', 'area-map', 'afterburner']
	},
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
			'A corvette with missiles, stilettos, swarms and interceptors, and point defense and flak turrets to shoot missiles down.',
		shipClass: 'corvette',
		gun: ['pulse-laser'],
		secondary: ['missile-launcher', 'stiletto-launcher', 'swarm-rack', 'interceptor-launcher'],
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
		id: 'new-missiles',
		name: 'Special missiles',
		purpose:
			'A corvette with hornets, javelins, breakers and snares, and a repair and a tractor turret.',
		shipClass: 'corvette',
		gun: ['pulse-laser'],
		secondary: ['hornet-pod', 'javelin-launcher', 'breaker-launcher', 'snare-launcher'],
		turret: ['repair-turret', 'tractor-turret', 'point-defense'],
		outfits: ['extra-racking', 'afterburner', 'shield-booster', 'nav-computer']
	},
	{
		id: 'beam-line',
		name: 'Beams and breakers',
		purpose:
			'A destroyer with the melter, longbow, phase cannon and needler, every new turret, and EMP, scorcher, anchor and cruise missiles to switch between.',
		shipClass: 'destroyer',
		gun: ['melter', 'longbow', 'phase-cannon', 'needler'],
		secondary: ['emp-launcher', 'scorcher-launcher', 'anchor-launcher', 'cruise-launcher'],
		turret: [
			'melter-turret',
			'breach-turret',
			'prism-turret',
			'helix-turret',
			'phase-turret',
			'tractor-turret'
		],
		outfits: ['extra-racking', 'shield-booster', 'shield-capacitor', 'nav-computer']
	},
	{
		id: 'slug-line',
		name: 'Slugs and hot rounds',
		purpose:
			'A destroyer with the shadow rail, furnace cannon and slag gun, and shadow rail and furnace turrets.',
		shipClass: 'destroyer',
		gun: ['shadow-rail', 'furnace-cannon', 'slag-gun', 'railgun'],
		turret: ['furnace-turret', 'shadow-turret', 'furnace-turret'],
		outfits: ['extra-racking', 'shield-booster', 'nav-computer']
	},
	{
		id: 'mining-rig',
		name: 'Mining rig',
		purpose: 'A miner with mining lasers and turrets and an ore scoop, for breaking up rocks.',
		shipClass: 'miner',
		gun: ['mining-laser'],
		turret: ['mining-turret'],
		outfits: [
			'extra-racking',
			'hull-plating',
			'cargo-scoop',
			'ore-pinger',
			'nav-computer',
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
			'The Old Bulwark, the smallest ship with fighters, with point defense and a few guns, for trying out its wing: 5 launches them and calls them back.',
		shipClass: 'bulwark',
		gun: ['pulse-laser'],
		turret: ['point-defense', 'flak-turret', 'laser-turret'],
		outfits: ['shield-booster', 'hull-plating', 'repair-drones', 'afterburner', 'nav-computer']
	},
	{
		id: 'carrier',
		name: 'Carrier',
		purpose:
			'The Dreadnought with heavy guns, launchers and a ring of defense turrets, for flying a carrier.',
		shipClass: 'dreadnought',
		gun: ['lance', 'plasma-cannon'],
		secondary: ['swarm-rack', 'torpedo-tube', 'mine-layer', 'repair-bot-bay'],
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
	},
	{
		id: 'raider',
		name: 'Raider',
		purpose:
			'A destroyer with a cloaking device, a cargo scoop, a boarding crew and both scanners, for plunder, piracy and tribute.',
		shipClass: 'destroyer',
		gun: ['heavy-laser', 'ion-cannon'],
		turret: ['beam-turret', 'ion-turret'],
		outfits: [
			'extra-racking',
			'cloaking-device',
			'cloak-scanner',
			'cargo-scoop',
			'boarding-crew',
			'cargo-scanner',
			'signal-filter',
			'ecm-suite',
			'faction-scanner',
			'nav-computer'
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
