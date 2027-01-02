import { sharesEnergy } from '$lib/orbitalVelocity/energy';
import { heatSpecs, type HeatSpecs } from '$lib/orbitalVelocity/heat';
import { applyCodexEdits } from './codexEdits';
import type {
	CareerId,
	CloakEffect,
	DamageType,
	Jamming,
	Hardpoint,
	MountKind,
	Outfit,
	OutfitGroup,
	OutfitEffects,
	OutfitId,
	SavedShip,
	ShipClassId,
	ShipFit,
	ShipLook,
	ShipSpecs,
	Spare,
	Weapon,
	WeaponEditionId
} from '$lib/types/orbitalVelocity';
import { ROCK_HITS } from './asteroids';
import { FIGHTER_KITS, KIT_SHIPS, kitLaunchers, kitOf } from './fighterKits';
import { jamTogether } from './jamming';
import { isObject } from './lookTuning';
import { SHIPS } from './ships';
import { JUMP_DISTANCE } from './space';
import { regionOf } from './regions';
import { SHIP_ARMS } from './shipArms';
import { isMiningShip, isPatrolCaptain } from './shipCareers';
import { armedCount, tierArms } from './tierArms';
import { WEAPON_EDITIONS, WEAPONS, withEdition } from './weapons';

/** A map of one region, sold only there. */
function zoneMap(
	id: OutfitId,
	region: string,
	name: string,
	place: string,
	price: number,
	soldBy: Outfit['soldBy']
): Outfit {
	return {
		id,
		group: 'electronics',
		name,
		description: `Fills in the map three jumps out from wherever you are, as long as you’re in ${place}. It’s no use anywhere else.`,
		mass: 1,
		price,
		mount: null,
		weapon: null,
		soldBy,
		effects: { zoneMaps: [region] }
	};
}

/** How many jumps out a map of a region shows while its ship is there. */
export const ZONE_MAP_REACH = 3;

/** How many jumps out an explorer fills in the map without one. */
export const EXPLORER_REACH = 2;

/** How many jumps out a ship's maps show from a system. Explorers see a jump further. */
export function mapReach(ship: SavedShip, systemId: string): number {
	const { charts, zoneMaps } = effectsOf(ship);
	const region = regionOf(systemId)?.id;
	const reach = region && zoneMaps.includes(region) ? Math.max(ZONE_MAP_REACH, charts) : charts;
	return SHIPS[ship.shipClass].career === 'explorer' ? Math.max(EXPLORER_REACH, reach + 1) : reach;
}

/** The fighters that something is built into. */
const shipsWith = (outfit: OutfitId): ShipClassId[] =>
	KIT_SHIPS.filter((id) => {
		const kit = FIGHTER_KITS[id]!;
		return kit.bolt === outfit || kitLaunchers(kit).some((one) => one === outfit);
	});

/** The classes whose ships can carry a cloak. */
const CLOAK_CAREERS: CareerId[] = [
	'freelancer',
	'fighter-pilot',
	'patrol-captain',
	'commander',
	'fleet-captain'
];

/** Everything a ship can be fitted with, in the order the outfitter lists it. */
export const OUTFITS: Record<OutfitId, Outfit> = {
	laser: {
		id: 'laser',
		group: 'guns',
		name: 'Laser',
		description:
			'The plain one. Quick bolts that fly straight ahead, about as good against shields as against hulls.',
		mass: 1,
		price: 5000,
		mount: 'gun',
		weapon: 'laser',
		effects: {}
	},
	'laser-turret': {
		id: 'laser-turret',
		group: 'turrets',
		name: 'Laser turret',
		description:
			'A laser that aims itself, whichever way the ship points. It goes for the ship you’ve targeted, or else the closest one you’re fighting.',
		mass: 3,
		price: 22000,
		mount: 'turret',
		weapon: 'laser-turret',
		effects: {}
	},
	'point-defense': {
		id: 'point-defense',
		group: 'turrets',
		name: 'Point defense gun',
		description:
			'A tiny, twitchy turret that shoots down missiles and torpedoes on their way in. With none around it picks at whatever is close.',
		mass: 2,
		price: 18000,
		mount: 'turret',
		weapon: 'point-defense',
		effects: {}
	},
	'naval-battery': {
		id: 'naval-battery',
		group: 'turrets',
		name: 'Naval battery',
		description:
			'Two very large guns in one very heavy turret. It takes its time turning, and hits like nothing smaller does.',
		mass: 45,
		price: 600000,
		mount: 'heavy',
		weapon: 'naval-gun',
		effects: {}
	},
	'particle-beam': {
		id: 'particle-beam',
		group: 'guns',
		name: 'Particle beam',
		description:
			'A beam that reaches its whole range the moment it fires, so there’s no leading a target. Hold it on something to cut it apart.',
		mass: 4,
		price: 38000,
		mount: 'gun',
		weapon: 'particle-beam',
		effects: {}
	},
	'rocket-pod': {
		id: 'rocket-pod',
		group: 'launchers',
		name: 'Rocket pod',
		description:
			'Rockets that leave slowly and keep speeding up. They don’t steer, but they hit hard if you aim well.',
		mass: 0,
		price: 26000,
		sizeClass: 'small',
		mount: 'secondary',
		weapon: 'rocket',
		effects: {}
	},
	'missile-launcher': {
		id: 'missile-launcher',
		group: 'launchers',
		name: 'Missile launcher',
		description:
			'Missiles that steer after the ship you’ve targeted, or else the closest one you’re fighting.',
		mass: 0,
		price: 60000,
		sizeClass: 'light',
		mount: 'secondary',
		weapon: 'missile',
		effects: {}
	},
	'dart-launcher': {
		id: 'dart-launcher',
		group: 'launchers',
		name: 'Dart launcher',
		description:
			'Very fast little missiles that barely turn. Get them pointed roughly right first.',
		mass: 0,
		price: 44000,
		sizeClass: 'small',
		mount: 'secondary',
		weapon: 'dart-missile',
		effects: {}
	},
	'torpedo-tube': {
		id: 'torpedo-tube',
		group: 'launchers',
		name: 'Torpedo tube',
		description:
			'Slow, heavy torpedoes for big things. They take their time, and can’t follow anything small.',
		mass: 0,
		price: 140000,
		sizeClass: 'medium',
		mount: 'secondary',
		weapon: 'torpedo',
		effects: {}
	},
	'bomb-rack': {
		id: 'bomb-rack',
		group: 'launchers',
		name: 'Bomb rack',
		description:
			'Drops bombs that drift along behind the ship and go off when a rock or a ship comes close.',
		mass: 0,
		price: 32000,
		sizeClass: 'light',
		mount: 'secondary',
		weapon: 'bomb',
		effects: {}
	},
	afterburner: {
		id: 'afterburner',
		group: 'engines',
		name: 'Afterburner',
		description:
			'A hard push past top speed for as long as you hold Z. It burns the same fuel as the jump drive.',
		mass: 3,
		price: 30000,
		mount: null,
		weapon: null,
		effects: { afterburner: true }
	},
	'mass-damper': {
		id: 'mass-damper',
		group: 'engines',
		name: 'Mass damper',
		description:
			'Hides most of the ship’s weight from hyperspace, so it can jump from much closer in.',
		mass: 3,
		price: 45000,
		mount: null,
		weapon: null,
		effects: { jumpMass: 0.2 }
	},
	'shield-booster': {
		id: 'shield-booster',
		group: 'defense',
		name: 'Shield booster',
		description: 'A bigger shield that also comes back faster.',
		mass: 4,
		price: 28000,
		mount: null,
		weapon: null,
		effects: { shield: 40, shieldRecharge: 2 }
	},
	'hull-plating': {
		id: 'hull-plating',
		group: 'defense',
		name: 'Hull plating',
		description: 'Extra plates bolted over the important parts. Heavy.',
		mass: 5,
		price: 18000,
		mount: null,
		weapon: null,
		effects: { health: 60 }
	},
	'mass-scanner': {
		id: 'mass-scanner',
		group: 'electronics',
		name: 'Mass scanner',
		description: 'Shows heavy ships as larger dots on the radar, and light ones as smaller dots.',
		mass: 1,
		price: 9000,
		mount: null,
		weapon: null,
		effects: { scanMass: true }
	},
	'faction-scanner': {
		id: 'faction-scanner',
		group: 'electronics',
		name: 'Faction scanner',
		description: 'Colors ships on the radar by who they fly for.',
		mass: 1,
		price: 16000,
		mount: null,
		weapon: null,
		effects: { scanFaction: true }
	},
	'threat-analyzer': {
		id: 'threat-analyzer',
		group: 'electronics',
		name: 'Threat analyzer',
		description:
			'An IFF decoder, for identifying friend or foe. On the radar, friends are green, neutral ships blue, hostile ones red and ships without power gray. While it’s fitted, these take the place of a faction scanner’s colors.',
		mass: 1,
		price: 12000,
		mount: null,
		weapon: null,
		effects: { scanThreats: true }
	},
	'retro-thrusters': {
		id: 'retro-thrusters',
		group: 'engines',
		name: 'Retro thrusters',
		description:
			'Small engines that point every way but back. Hold S or Down to brake to a stop without turning around.',
		mass: 8,
		price: 70000,
		mount: null,
		weapon: null,
		needs: 'canUseRetroThrusters',
		effects: { retroThrusters: true }
	},
	'inertia-dampeners': {
		id: 'inertia-dampeners',
		group: 'engines',
		name: 'Inertia dampeners',
		description: 'Slowly brings the ship to a stop on its own whenever you let off the thrust.',
		mass: 4,
		price: 30000,
		mount: null,
		weapon: null,
		effects: { inertiaDampeners: true }
	},
	'fuel-tank': {
		id: 'fuel-tank',
		group: 'engines',
		name: 'Fuel tank',
		description: 'Room for another jump’s worth of fuel.',
		mass: 3,
		price: 8000,
		mount: null,
		weapon: null,
		effects: { fuel: 100 }
	},
	'fuel-scoop': {
		id: 'fuel-scoop',
		group: 'engines',
		name: 'Fuel scoop',
		description:
			'Gathers the thin gas between planets into the tanks. Slowly out in the dark, and many times faster close to a star, most of all a big bright one.',
		mass: 4,
		price: 24000,
		mount: null,
		weapon: null,
		effects: { fuelRegen: 0.25 }
	},
	'engine-tune': {
		id: 'engine-tune',
		group: 'engines',
		name: 'Engine tune-up',
		description: 'A good clean and some careful adjusting. A little faster everywhere.',
		mass: 0,
		price: 12000,
		mount: null,
		weapon: null,
		effects: { speed: 0.08, acceleration: 0.08, turning: 0.05 }
	},
	overdrive: {
		id: 'overdrive',
		group: 'engines',
		name: 'Overdrive',
		description: 'Runs the engines well past what they were built for. Much faster, and heavy.',
		mass: 6,
		price: 40000,
		mount: null,
		weapon: null,
		effects: { speed: 0.25, acceleration: 0.2 }
	},
	'vectored-thrusters': {
		id: 'vectored-thrusters',
		group: 'engines',
		name: 'Vectored thrusters',
		description: 'Engines that swivel, so the ship turns a lot faster.',
		mass: 3,
		price: 25000,
		mount: null,
		weapon: null,
		effects: { turning: 0.3 }
	},
	'repair-drones': {
		id: 'repair-drones',
		group: 'defense',
		name: 'Repair drones',
		description: 'Little robots that crawl over the hull mending it, even in flight.',
		mass: 3,
		price: 35000,
		mount: null,
		weapon: null,
		effects: { healthRepair: 1 }
	},
	'shield-capacitor': {
		id: 'shield-capacitor',
		group: 'defense',
		name: 'Shield capacitor',
		description: 'Brings the shield back much faster, without making it any bigger.',
		mass: 2,
		price: 20000,
		mount: null,
		weapon: null,
		effects: { shieldRecharge: 3 }
	},
	'hyperspace-computer': {
		id: 'hyperspace-computer',
		group: 'electronics',
		name: 'Hyperspace computer',
		description:
			'Set a course with several jumps in it and make the first one. The ship makes the rest by itself, one after another. Fly by hand or press J to stop it.',
		mass: 1,
		price: 30000,
		mount: null,
		weapon: null,
		effects: { autoJump: true }
	},
	fade: {
		id: 'fade',
		group: 'electronics',
		name: 'Fade',
		description:
			'Press F and the ship fades out for a few seconds. Whoever was shooting at it forgets it was ever there. Nobody is quite sure how it works, including whoever sold it.',
		mass: 2,
		price: 450000,
		mount: null,
		weapon: null,
		effects: { fade: true }
	},
	'pulse-laser': {
		id: 'pulse-laser',
		group: 'guns',
		name: 'Pulse laser',
		description:
			'Saves up each shot for longer than the laser does. Fewer bolts, and each one counts.',
		mass: 2,
		price: 14000,
		mount: 'gun',
		weapon: 'pulse-laser',
		effects: {}
	},
	'heavy-laser': {
		id: 'heavy-laser',
		group: 'guns',
		name: 'Heavy laser',
		description:
			'A laser the size of a small ship’s engine. Slow to fire, with long bolts that hit hard.',
		mass: 6,
		price: 52000,
		mount: 'gun',
		weapon: 'heavy-laser',
		effects: {}
	},
	lance: {
		id: 'lance',
		group: 'guns',
		name: 'Lance',
		description:
			'Charges for a couple of seconds, then burns a line through whatever is in front of it.',
		mass: 9,
		price: 90000,
		mount: 'gun',
		weapon: 'lance',
		effects: {}
	},
	'ion-cannon': {
		id: 'ion-cannon',
		group: 'guns',
		name: 'Ion cannon',
		description:
			'Balls of charge that strip shields and keep them from coming back. Useless on a bare hull.',
		mass: 5,
		price: 46000,
		mount: 'gun',
		weapon: 'ion-cannon',
		effects: {}
	},
	'plasma-cannon': {
		id: 'plasma-cannon',
		group: 'guns',
		name: 'Plasma cannon',
		description: 'Slow green blobs that melt plating. Short range, so get close.',
		mass: 7,
		price: 64000,
		mount: 'gun',
		weapon: 'plasma-cannon',
		effects: {}
	},
	autocannon: {
		id: 'autocannon',
		group: 'guns',
		name: 'Autocannon',
		description: 'Throws a steady line of slugs. Shields shrug them off, hulls and rocks don’t.',
		mass: 2,
		price: 7000,
		mount: 'gun',
		weapon: 'autocannon',
		effects: {}
	},
	'rotary-cannon': {
		id: 'rotary-cannon',
		group: 'guns',
		name: 'Rotary cannon',
		description: 'Six barrels, far too many rounds and no real idea where they go.',
		mass: 4,
		price: 21000,
		mount: 'gun',
		weapon: 'rotary-cannon',
		effects: {}
	},
	'mass-driver': {
		id: 'mass-driver',
		group: 'guns',
		name: 'Mass driver',
		description: 'One heavy slug at a time. It shoves whatever it hits.',
		mass: 6,
		price: 34000,
		mount: 'gun',
		weapon: 'mass-driver',
		effects: {}
	},
	'scatter-gun': {
		id: 'scatter-gun',
		group: 'guns',
		name: 'Scatter gun',
		description: 'Eight slugs in a wide cone. Hard to miss with up close, pointless from far away.',
		mass: 3,
		price: 16000,
		mount: 'gun',
		weapon: 'scatter-gun',
		effects: {}
	},
	railgun: {
		id: 'railgun',
		group: 'guns',
		name: 'Railgun',
		description:
			'A slug that crosses the screen before you’ve let go of the trigger, and keeps going through what it hits. Takes a while to charge.',
		mass: 12,
		price: 180000,
		mount: 'gun',
		weapon: 'railgun',
		effects: {}
	},
	'autocannon-turret': {
		id: 'autocannon-turret',
		group: 'turrets',
		name: 'Autocannon turret',
		description: 'Twin autocannons that follow whatever you’re fighting.',
		mass: 4,
		price: 26000,
		mount: 'turret',
		weapon: 'autocannon-turret',
		effects: {}
	},
	'beam-turret': {
		id: 'beam-turret',
		group: 'turrets',
		name: 'Beam turret',
		description: 'Holds a thin beam on its target for as long as you hold the trigger.',
		mass: 6,
		price: 58000,
		mount: 'turret',
		weapon: 'beam-turret',
		effects: {}
	},
	'flak-turret': {
		id: 'flak-turret',
		group: 'turrets',
		name: 'Flak turret',
		description: 'Shells that burst near what they’re aimed at. For missiles and fighters.',
		mass: 5,
		price: 40000,
		mount: 'turret',
		weapon: 'flak-turret',
		effects: {}
	},
	'ion-turret': {
		id: 'ion-turret',
		group: 'turrets',
		name: 'Ion turret',
		description: 'An ion cannon that aims itself. It only bothers with ships.',
		mass: 6,
		price: 62000,
		mount: 'turret',
		weapon: 'ion-turret',
		effects: {}
	},
	'plasma-turret': {
		id: 'plasma-turret',
		group: 'turrets',
		name: 'Plasma turret',
		description: 'A plasma cannon on a slow mount. Good against anything too big to dodge.',
		mass: 9,
		price: 88000,
		mount: 'turret',
		weapon: 'plasma-turret',
		effects: {}
	},
	'missile-turret': {
		id: 'missile-turret',
		group: 'turrets',
		name: 'Missile turret',
		description: 'A box of missiles that points itself the right way before letting one go.',
		mass: 7,
		price: 76000,
		mount: 'turret',
		weapon: 'missile-turret',
		effects: {}
	},
	'rail-turret': {
		id: 'rail-turret',
		group: 'turrets',
		name: 'Railgun turret',
		description:
			'A railgun on a mount that turns very slowly. It picks something big and waits for the shot.',
		mass: 16,
		price: 260000,
		mount: 'turret',
		weapon: 'rail-turret',
		effects: {}
	},
	'rail-battery': {
		id: 'rail-battery',
		group: 'turrets',
		name: 'Rail battery',
		description:
			'Two rails as long as a small ship, for hitting things on the far side of a system.',
		mass: 55,
		price: 900000,
		mount: 'heavy',
		weapon: 'rail-battery',
		effects: {}
	},
	'lance-battery': {
		id: 'lance-battery',
		group: 'turrets',
		name: 'Lance battery',
		description: 'A capital ship’s cutting beam. Half a second of it is usually enough.',
		mass: 50,
		price: 820000,
		mount: 'heavy',
		weapon: 'lance-battery',
		effects: {}
	},
	'mortar-battery': {
		id: 'mortar-battery',
		group: 'turrets',
		name: 'Mortar battery',
		description: 'Lobs slow shells that go off near their target and take the neighbours with it.',
		mass: 42,
		price: 540000,
		mount: 'heavy',
		weapon: 'mortar-battery',
		effects: {}
	},
	'artillery-battery': {
		id: 'artillery-battery',
		group: 'turrets',
		name: 'Artillery battery',
		description:
			'Three very long guns in a slow turret that only turns a little way, so the ship has to come about to aim it. It fires all three in a row, and the shells reach across most of a system. Only the Breakwater is heavy enough to stand the recoil.',
		mass: 70,
		price: 1400000,
		sizeClass: 'capital',
		onlyOn: ['breakwater'],
		mount: 'heavy',
		weapon: 'artillery',
		effects: {}
	},
	'hammer-rockets': {
		id: 'hammer-rockets',
		group: 'launchers',
		name: 'Hammer rockets',
		description: 'Rockets three times the size of the usual ones, two to a pod.',
		mass: 0,
		price: 48000,
		sizeClass: 'light',
		mount: 'secondary',
		weapon: 'hammer-rocket',
		effects: {}
	},
	'stiletto-launcher': {
		id: 'stiletto-launcher',
		group: 'launchers',
		name: 'Stiletto launcher',
		description:
			'Small, very fast missiles that turn hard. Made for fighters, and they ignore anything big.',
		mass: 0,
		price: 72000,
		sizeClass: 'light',
		mount: 'secondary',
		weapon: 'stiletto',
		effects: {}
	},
	'swarm-rack': {
		id: 'swarm-rack',
		group: 'launchers',
		name: 'Swarm rack',
		description: 'Eight little missiles at once, each taking its own way there.',
		mass: 0,
		price: 95000,
		sizeClass: 'medium',
		mount: 'secondary',
		weapon: 'swarm',
		effects: {}
	},
	'deluge-rack': {
		id: 'deluge-rack',
		group: 'launchers',
		name: 'Deluge rack',
		description: 'Twenty-four of them. It takes a while to reload, for obvious reasons.',
		mass: 0,
		price: 240000,
		sizeClass: 'heavy',
		mount: 'secondary',
		weapon: 'deluge',
		effects: {}
	},
	'heavy-torpedo-tube': {
		id: 'heavy-torpedo-tube',
		group: 'launchers',
		name: 'Heavy torpedo tube',
		description:
			'A torpedo the size of a shuttle. Very slow, and only worth firing at something huge.',
		mass: 0,
		price: 320000,
		sizeClass: 'heavy',
		mount: 'secondary',
		weapon: 'heavy-torpedo',
		effects: {}
	},
	'emp-torpedo-tube': {
		id: 'emp-torpedo-tube',
		group: 'launchers',
		name: 'EMP torpedo tube',
		description: 'Goes off in a wide burst that takes down shields and leaves hulls alone.',
		mass: 0,
		price: 170000,
		sizeClass: 'medium',
		mount: 'secondary',
		weapon: 'emp-torpedo',
		effects: {}
	},
	'disabling-torpedo-tube': {
		id: 'disabling-torpedo-tube',
		group: 'launchers',
		name: 'Disabling torpedo tube',
		description:
			'Takes a ship’s power and leaves the rest of it whole, so you can board it. A ship that’s already without power takes no damage from these.',
		mass: 0,
		price: 175000,
		sizeClass: 'medium',
		mount: 'secondary',
		weapon: 'disabling-torpedo',
		effects: {}
	},
	'interceptor-launcher': {
		id: 'interceptor-launcher',
		group: 'launchers',
		name: 'Interceptor launcher',
		description: 'Fires by itself at missiles and torpedoes coming in, and bursts next to them.',
		mass: 0,
		price: 66000,
		sizeClass: 'light',
		mount: 'secondary',
		weapon: 'interceptor',
		effects: {}
	},
	'cluster-launcher': {
		id: 'cluster-launcher',
		group: 'launchers',
		name: 'Cluster launcher',
		description: 'A missile that breaks up into seven small rockets just before it arrives.',
		mass: 0,
		price: 110000,
		sizeClass: 'medium',
		mount: 'secondary',
		weapon: 'cluster',
		effects: {}
	},
	'mine-layer': {
		id: 'mine-layer',
		group: 'launchers',
		name: 'Mine layer',
		description: 'Leaves mines behind that wait most of a minute for something to come near.',
		mass: 0,
		price: 54000,
		sizeClass: 'light',
		mount: 'secondary',
		weapon: 'mine',
		effects: {}
	},
	'emp-mine-layer': {
		id: 'emp-mine-layer',
		group: 'launchers',
		name: 'EMP mine layer',
		description:
			'Leaves mines behind you that drain the shield of whatever sets them off and scramble its systems.',
		mass: 0,
		price: 72000,
		sizeClass: 'light',
		mount: 'secondary',
		weapon: 'emp-mine',
		effects: {}
	},
	'repair-bot-bay': {
		id: 'repair-bot-bay',
		group: 'launchers',
		name: 'Repair bot bay',
		description:
			'Sends out a repair bot that circles your ship and welds its hull and damaged systems for a while. Several can work at once.',
		mass: 0,
		price: 40000,
		sizeClass: 'small',
		mount: 'secondary',
		weapon: 'repair-bot',
		effects: {}
	},
	'mining-laser': {
		id: 'mining-laser',
		group: 'tools',
		name: 'Mining laser',
		description:
			'A cutting beam for rocks. It goes through them many times faster than a gun, and barely marks a ship.',
		mass: 3,
		price: 18000,
		mount: 'gun',
		weapon: 'mining-laser',
		effects: {}
	},
	'mining-turret': {
		id: 'mining-turret',
		group: 'tools',
		name: 'Mining turret',
		description: 'A mining laser that finds the nearest big rock on its own.',
		mass: 6,
		price: 42000,
		mount: 'turret',
		weapon: 'mining-turret',
		effects: {}
	},
	'heavy-mining-laser': {
		id: 'heavy-mining-laser',
		group: 'tools',
		name: 'Heavy mining laser',
		description:
			'About three mining lasers’ worth of cutting in one housing. It’s for ships that do nothing else.',
		mass: 10,
		price: 95000,
		mount: 'gun',
		weapon: 'heavy-mining-laser',
		effects: {}
	},
	'heavy-mining-turret': {
		id: 'heavy-mining-turret',
		group: 'tools',
		name: 'Heavy mining turret',
		description: 'A heavy mining laser on a turntable. It finds the nearest big rock on its own.',
		mass: 16,
		price: 160000,
		mount: 'turret',
		weapon: 'heavy-mining-turret',
		effects: {}
	},
	'salvage-cutter': {
		id: 'salvage-cutter',
		group: 'tools',
		name: 'Salvage cutter',
		description:
			'Lets you target wrecks and cut them up for scrap from a distance. It slowly draws them in too, harder the further off they are. It does nothing to rocks, or to ships that are still in one piece.',
		mass: 4,
		price: 30000,
		mount: 'gun',
		weapon: 'salvage-cutter',
		effects: {}
	},
	'salvage-turret': {
		id: 'salvage-turret',
		group: 'tools',
		name: 'Salvage turret',
		description: 'A salvage cutter on a turntable. It stays on the wreck you’ve targeted by itself.',
		mass: 7,
		price: 70000,
		mount: 'turret',
		weapon: 'salvage-turret',
		effects: {}
	},
	'salvage-arm': {
		id: 'salvage-arm',
		group: 'tools',
		name: 'Salvage arm',
		description:
			'A robot arm with a claw on the end. Get it right up to a wreck and it pulls the thing apart fast, and more of the equipment inside comes out working.',
		mass: 14,
		price: 180000,
		mount: 'turret',
		weapon: 'salvage-arm',
		effects: {}
	},
	'breaching-charges': {
		id: 'breaching-charges',
		group: 'launchers',
		name: 'Breaching charges',
		description: 'Shaped charges for cracking big rocks open. Drop one and back off.',
		mass: 0,
		price: 15000,
		sizeClass: 'small',
		mount: 'secondary',
		weapon: 'breaching-charge',
		effects: {}
	},
	repulsor: {
		id: 'repulsor',
		group: 'tools',
		name: 'Repulsor',
		description: 'Does no damage at all. It pushes rocks out of the way.',
		mass: 4,
		price: 22000,
		mount: 'gun',
		weapon: 'repulsor',
		effects: {}
	},
	'hornet-pod': {
		id: 'hornet-pod',
		group: 'launchers',
		name: 'Hornet pod',
		description:
			'Five tiny missiles at a time, each finding its own way to whatever is closest. Good against fighters.',
		mass: 0,
		price: 38000,
		sizeClass: 'small',
		mount: 'secondary',
		weapon: 'hornet',
		effects: {}
	},
	'cruise-launcher': {
		id: 'cruise-launcher',
		group: 'launchers',
		name: 'Cruise missile launcher',
		description:
			'A missile the size of a shuttle. It is slow and turns like one, and whatever big ship it reaches will know about it.',
		mass: 0,
		price: 240000,
		sizeClass: 'medium',
		mount: 'secondary',
		weapon: 'cruise-missile',
		effects: {}
	},
	'javelin-launcher': {
		id: 'javelin-launcher',
		group: 'launchers',
		name: 'Javelin launcher',
		description:
			'The missile drifts out, turns to where its target will be, then lights and goes there in a straight line faster than anything can dodge.',
		mass: 0,
		price: 96000,
		sizeClass: 'light',
		mount: 'secondary',
		weapon: 'javelin',
		effects: {}
	},
	'breaker-launcher': {
		id: 'breaker-launcher',
		group: 'launchers',
		name: 'Breaker launcher',
		description:
			'Missiles made to overload shields. They do little to a hull, but the shield where they land heats up three times as fast.',
		mass: 0,
		price: 84000,
		sizeClass: 'light',
		mount: 'secondary',
		weapon: 'breaker',
		effects: {}
	},
	'emp-launcher': {
		id: 'emp-launcher',
		group: 'launchers',
		name: 'EMP missile launcher',
		description:
			'A hit takes the weapons of a ship offline for a few seconds and keeps its shield from recharging. A shield that holds takes half of it.',
		mass: 0,
		price: 90000,
		sizeClass: 'light',
		mount: 'secondary',
		weapon: 'emp-missile',
		effects: {}
	},
	'scorcher-launcher': {
		id: 'scorcher-launcher',
		group: 'launchers',
		name: 'Scorcher launcher',
		description:
			'Incendiary missiles. They heat up whatever they hit, and start a fire on bare hull.',
		mass: 0,
		price: 88000,
		sizeClass: 'light',
		mount: 'secondary',
		weapon: 'scorcher',
		effects: {}
	},
	'snare-launcher': {
		id: 'snare-launcher',
		group: 'launchers',
		name: 'Snare launcher',
		description:
			'Missiles that do almost no damage and leave a ship at well under half its speed for a few seconds.',
		mass: 0,
		price: 70000,
		sizeClass: 'light',
		mount: 'secondary',
		weapon: 'snare',
		effects: {}
	},
	'anchor-launcher': {
		id: 'anchor-launcher',
		group: 'launchers',
		name: 'Anchor launcher',
		description: 'A ship hit by one cannot jump to hyperspace until it wears off.',
		mass: 0,
		price: 110000,
		sizeClass: 'light',
		mount: 'secondary',
		weapon: 'anchor',
		effects: {}
	},
	'phase-cannon': {
		id: 'phase-cannon',
		group: 'guns',
		name: 'Phase cannon',
		description:
			'Its shots go through a shield and burst behind it, so most of the damage reaches the hull while the shield is still up.',
		mass: 6,
		price: 92000,
		mount: 'gun',
		weapon: 'phase-cannon',
		effects: {}
	},
	'phase-turret': {
		id: 'phase-turret',
		group: 'turrets',
		name: 'Phase turret',
		description: 'A phase cannon that aims itself.',
		mass: 8,
		price: 128000,
		mount: 'turret',
		weapon: 'phase-turret',
		effects: {}
	},
	needler: {
		id: 'needler',
		group: 'guns',
		name: 'Needler',
		description:
			'A stream of slivers. They glance off shields and fly on, and stick in bare hull and burn.',
		mass: 4,
		price: 52000,
		mount: 'gun',
		weapon: 'needler',
		effects: {}
	},
	scrambler: {
		id: 'scrambler',
		group: 'guns',
		name: 'Scrambler',
		description:
			'Does next to no damage. A ship it hits has its instruments and its aim thrown off for a few seconds.',
		mass: 4,
		price: 58000,
		mount: 'gun',
		weapon: 'scrambler',
		effects: {}
	},
	corroder: {
		id: 'corroder',
		group: 'guns',
		name: 'Corroder',
		description:
			'Spits globs of acid. On bare hull they keep eating for a while after they land, and a big hull loses as much of itself as a small one.',
		mass: 4,
		price: 64000,
		mount: 'gun',
		weapon: 'corroder',
		effects: {}
	},
	'tank-piercer': {
		id: 'tank-piercer',
		group: 'guns',
		name: 'Tank piercer',
		description:
			'A long, thin dart that goes for the fuel tanks. A holed ship leaks fuel and loses some of its thrust until it seals.',
		mass: 5,
		price: 72000,
		mount: 'gun',
		weapon: 'tank-piercer',
		effects: {}
	},
	disruptor: {
		id: 'disruptor',
		group: 'guns',
		name: 'Disruptor',
		description:
			'Does little by itself. A shield it hits gives way much faster to everything else for a few seconds.',
		mass: 5,
		price: 82000,
		mount: 'gun',
		weapon: 'disruptor',
		effects: {}
	},
	'breach-turret': {
		id: 'breach-turret',
		group: 'turrets',
		name: 'Breach turret',
		description:
			'A slow, heavy slug that does far more when it goes through a part of the shield that has just broken.',
		mass: 9,
		price: 140000,
		mount: 'turret',
		weapon: 'breach-turret',
		effects: {}
	},
	'shadow-rail': {
		id: 'shadow-rail',
		group: 'guns',
		name: 'Shadow rail',
		description:
			'A railgun that fires a black slug with no light in it at all. Hits harder than the ordinary one, and nobody sees it coming unless it crosses something bright.',
		mass: 13,
		price: 240000,
		mount: 'gun',
		weapon: 'shadow-rail',
		effects: {}
	},
	'shadow-turret': {
		id: 'shadow-turret',
		group: 'turrets',
		name: 'Shadow rail turret',
		description: 'The black slug on a slow mount. It picks something big and waits for the shot.',
		mass: 17,
		price: 320000,
		mount: 'turret',
		weapon: 'shadow-turret',
		effects: {}
	},
	'furnace-cannon': {
		id: 'furnace-cannon',
		group: 'guns',
		name: 'Furnace cannon',
		description:
			'An autocannon that heats its rounds until they glow red. They do little to a shield and keep burning in a bare hull.',
		mass: 3,
		price: 22000,
		mount: 'gun',
		weapon: 'furnace-cannon',
		effects: {}
	},
	'furnace-turret': {
		id: 'furnace-turret',
		group: 'turrets',
		name: 'Furnace turret',
		description: 'Red-hot rounds from a turret, which go on burning where they land.',
		mass: 5,
		price: 34000,
		mount: 'turret',
		weapon: 'furnace-turret',
		effects: {}
	},
	'slag-gun': {
		id: 'slag-gun',
		group: 'guns',
		name: 'Slag gun',
		description: 'Ten lumps of glowing scrap in a wide cone. Up close it sets a hull alight.',
		mass: 4,
		price: 26000,
		mount: 'gun',
		weapon: 'slag-gun',
		effects: {}
	},
	melter: {
		id: 'melter',
		group: 'guns',
		name: 'Melter',
		description:
			'A short beam of heat that strips shields and heats them quickly, best at point-blank. It does very little to a hull.',
		mass: 5,
		price: 66000,
		mount: 'gun',
		weapon: 'melter',
		effects: {}
	},
	'melter-turret': {
		id: 'melter-turret',
		group: 'turrets',
		name: 'Melter turret',
		description: 'A melter that aims itself.',
		mass: 7,
		price: 98000,
		mount: 'turret',
		weapon: 'melter-turret',
		effects: {}
	},
	'prism-turret': {
		id: 'prism-turret',
		group: 'turrets',
		name: 'Prism turret',
		description: 'A beam in every color at once, as good against shields as against hull.',
		mass: 7,
		price: 104000,
		mount: 'turret',
		weapon: 'prism-turret',
		effects: {}
	},
	longbow: {
		id: 'longbow',
		group: 'guns',
		name: 'Longbow',
		description:
			'A very long beam that comes to a focus at the end of its reach. It gets weaker the closer its target is.',
		mass: 8,
		price: 150000,
		mount: 'gun',
		weapon: 'longbow',
		effects: {}
	},
	'helix-turret': {
		id: 'helix-turret',
		group: 'turrets',
		name: 'Helix turret',
		description:
			'Two beams wound together that cut hull and do little to shields. They do twice as much through a broken part of the shield.',
		mass: 8,
		price: 120000,
		mount: 'turret',
		weapon: 'helix-turret',
		effects: {}
	},
	'tractor-beam': {
		id: 'tractor-beam',
		group: 'tools',
		name: 'Tractor beam class A',
		description: 'Pulls in the crate you’ve targeted. It does nothing to ships.',
		mass: 4,
		price: 48000,
		mount: 'gun',
		weapon: 'tractor-beam',
		effects: {}
	},
	'tractor-turret': {
		id: 'tractor-turret',
		group: 'tools',
		name: 'Tractor turret class A',
		description:
			'A stronger tractor beam that aims itself, so it pulls in crates from any side and from further away. It does nothing to ships.',
		mass: 9,
		price: 130000,
		mount: 'turret',
		weapon: 'tractor-turret',
		effects: {}
	},
	'tractor-beam-b': {
		id: 'tractor-beam-b',
		group: 'tools',
		name: 'Tractor beam class B',
		description:
			'Pulls in ships that are hostile or have lost their power, up to twice the weight of yours. Keep your nose toward what you’re pulling. It does nothing to crates. Outfitters don’t have it, but elite captains sometimes do.',
		mass: 7,
		price: 160000,
		mount: 'gun',
		weapon: 'tractor-beam-b',
		notSold: true,
		effects: {}
	},
	'tractor-turret-b': {
		id: 'tractor-turret-b',
		group: 'tools',
		name: 'Tractor turret class B',
		description:
			'The strongest tractor beam there is, and it aims itself. It pulls in ships that are hostile or have lost their power, up to twice the weight of yours, and does nothing to crates. Outfitters don’t have it, but elite captains sometimes do.',
		mass: 14,
		price: 380000,
		mount: 'turret',
		weapon: 'tractor-turret-b',
		notSold: true,
		effects: {}
	},
	'repair-turret': {
		id: 'repair-turret',
		group: 'tools',
		name: 'Repair turret',
		description:
			'Mends the shield and hull of ships on your side that are close by. It does nothing to anyone else.',
		mass: 7,
		price: 115000,
		mount: 'turret',
		weapon: 'repair-turret',
		effects: {}
	},
	'reactive-armor': {
		id: 'reactive-armor',
		group: 'defense',
		name: 'Reactive armor',
		description: 'Plates that push back. Slugs and blasts do a quarter less to your shield and hull.',
		mass: 8,
		price: 46000,
		mount: null,
		weapon: null,
		effects: { resist: { kinetic: 0.25, explosive: 0.25 } }
	},
	'hardened-circuits': {
		id: 'hardened-circuits',
		group: 'defense',
		name: 'Hardened circuits',
		description: 'Shielded wiring, so ion and EMP weapons do far less.',
		mass: 2,
		price: 32000,
		mount: null,
		weapon: null,
		effects: { resist: { emp: 0.6 } }
	},
	'heat-sink': {
		id: 'heat-sink',
		group: 'defense',
		name: 'Heat sink',
		description:
			'Blocks of metal that soak up heat, so the ship holds half as much again before it overheats. All of it still has to cool off afterward.',
		mass: 4,
		price: 24000,
		mount: null,
		weapon: null,
		effects: { heatRoom: 0.5 }
	},
	radiators: {
		id: 'radiators',
		group: 'defense',
		name: 'Radiators',
		description: 'Fins that glow a dull red and cool the ship half as fast again.',
		mass: 4,
		price: 30000,
		mount: null,
		weapon: null,
		effects: { cooling: 0.5 }
	},
	'reflective-plating': {
		id: 'reflective-plating',
		group: 'defense',
		name: 'Reflective plating',
		description:
			'Polished plates that send a third of the heat from lasers and plasma back out. The damage still gets through.',
		mass: 6,
		price: 52000,
		mount: null,
		weapon: null,
		effects: { heatResist: 0.35 }
	},
	'coolant-flush': {
		id: 'coolant-flush',
		group: 'defense',
		name: 'Coolant flush',
		description:
			'Press V to vent hot coolant into space, and most of the ship’s heat with it. The tank takes 40 seconds to fill again.',
		mass: 3,
		price: 38000,
		mount: null,
		weapon: null,
		effects: { coolantFlush: 0.8 }
	},
	'escape-pod': {
		id: 'escape-pod',
		group: 'defense',
		name: 'Escape pod',
		description:
			'A Dinghy in a tube. If the ship is destroyed it carries you clear, nobody shoots at it, and the ship comes back with less damage to its internals.',
		mass: 2,
		price: 18000,
		mount: null,
		weapon: null,
		effects: { escapePod: true }
	},
	'inertialess-drive': {
		id: 'inertialess-drive',
		group: 'engines',
		name: 'Inertialess drive',
		description:
			'The ship goes wherever it points, with no drifting. It keeps its speed when you let off the thrust, and brakes without turning around.',
		mass: 6,
		price: 240000,
		mount: null,
		weapon: null,
		effects: { inertialess: true }
	},
	'running-start': {
		id: 'running-start',
		group: 'engines',
		name: 'Running start',
		description: 'Jumps to hyperspace at whatever speed you’re going, without stopping first.',
		mass: 4,
		price: 150000,
		mount: null,
		weapon: null,
		effects: { runningJump: true }
	},
	'fold-coil': {
		id: 'fold-coil',
		group: 'engines',
		name: 'Fold coil',
		description: 'Halves the time it takes to charge a jump, and the time spent in hyperspace.',
		mass: 3,
		price: 90000,
		mount: null,
		weapon: null,
		effects: { jumpTime: 0.5 }
	},
	'area-map': {
		id: 'area-map',
		group: 'electronics',
		name: 'Area map',
		description:
			'Fills in the map two jumps out from wherever you are. What it has shown stays on your map.',
		mass: 1,
		price: 4000,
		mount: null,
		weapon: null,
		effects: { charts: 2 }
	},
	'map-inner': zoneMap('map-inner', 'inner', 'Inner Run map', 'the Inner Run', 6000, {
		region: 'inner'
	}),
	'map-hallam-reach': zoneMap(
		'map-hallam-reach',
		'hallam-reach',
		'Hallam Reach map',
		'Hallam Reach',
		10000,
		{ region: 'hallam-reach', faction: 'gold', standing: 10 }
	),
	'map-cordon': zoneMap('map-cordon', 'cordon', 'Cordon map', 'the Cordon', 10000, {
		region: 'cordon',
		faction: 'blue',
		standing: 15
	}),
	'map-array': zoneMap('map-array', 'array', 'Farcall map', 'Farcall Space', 12000, {
		region: 'array',
		faction: 'rose',
		standing: 10
	}),
	'map-orchard': zoneMap('map-orchard', 'orchard', 'Farm map', 'Ostrander Farms', 10000, {
		region: 'orchard',
		faction: 'green',
		standing: 10
	}),
	'map-shoals': zoneMap('map-shoals', 'shoals', 'Shoals map', 'the Far Shoals', 10000, {
		region: 'shoals',
		faction: 'red',
		standing: 10
	}),
	'map-free': zoneMap('map-free', 'free', 'Independents’ map', 'the Independent Systems', 14000, {
		region: 'free'
	}),
	'map-gutter': zoneMap('map-gutter', 'gutter', 'Gutter map', 'the Gutter', 18000, {
		region: 'gutter',
		faction: 'pirates',
		standing: 10
	}),
	'map-border': zoneMap('map-border', 'border', 'Border map', 'the Border', 20000, {
		region: 'border'
	}),
	'survey-probes': {
		id: 'survey-probes',
		group: 'electronics',
		name: 'Survey probes Mk I',
		description:
			'Launches probes at a planet with P, or Send probe in its right-click menu. They go in pairs: one comes down where you aimed and the other swings around the planet to the opposite side. Each scans the ground around where it comes down, and a planet is surveyed once 95% of it is covered. A small moon takes one pair, and a big planet four or so.',
		mass: 2,
		price: 9000,
		mount: null,
		weapon: null,
		effects: { probes: 1 }
	},
	'survey-probes-2': {
		id: 'survey-probes-2',
		group: 'electronics',
		name: 'Survey probes Mk II',
		description:
			'A survey probe launcher with better scanners in its probes. Each one scans more of a big planet than a Mk I probe, so a gas giant takes two or three pairs. Small moons are the same.',
		mass: 3,
		price: 32000,
		mount: null,
		weapon: null,
		effects: { probes: 2 }
	},
	'survey-probes-3': {
		id: 'survey-probes-3',
		group: 'electronics',
		name: 'Survey probes Mk III',
		description:
			'The best survey probes sold. Each one scans half of any planet, however big, so one pair is a whole survey.',
		mass: 4,
		price: 95000,
		mount: null,
		weapon: null,
		effects: { probes: 3 }
	},
	'cloaking-device': {
		id: 'cloaking-device',
		group: 'electronics',
		name: 'Cloaking device',
		description:
			'Press F and the ship goes out of sight until you press F again. It burns fuel all the while, the shield comes down, and it drops the moment you fire or get hit. Whoever was after you loses you. Patrols take a dim view of finding one fitted.',
		mass: 14,
		price: 220000,
		mount: null,
		weapon: null,
		tech: 6,
		illegal: ['blue', 'white'],
		careers: CLOAK_CAREERS,
		effects: { cloak: { fuel: 4, shield: 0, fade: 1.6, dropsShield: true, breaksOnHit: true } }
	},
	shroud: {
		id: 'shroud',
		group: 'electronics',
		name: 'Shroud',
		description:
			'A cloak that leaves the shield up and takes a hit without dropping. It runs off the shield instead of the tanks, so the shield drains while it’s on and it switches off when there’s none left. Firing still gives you away.',
		mass: 22,
		price: 480000,
		mount: null,
		weapon: null,
		tech: 7,
		illegal: ['blue', 'white', 'gold'],
		careers: CLOAK_CAREERS,
		effects: { cloak: { fuel: 0, shield: 0.04, fade: 0.9, dropsShield: false, breaksOnHit: false } }
	},
	'cloak-scanner': {
		id: 'cloak-scanner',
		group: 'electronics',
		name: 'Cloak scanner',
		description:
			'Shows cloaked ships as a faint outline and puts them on the radar, so they can be targeted and shot at like anyone else.',
		mass: 4,
		price: 75000,
		mount: null,
		weapon: null,
		effects: { seesCloaked: true }
	},
	'ping-amplifier': {
		id: 'ping-amplifier',
		group: 'electronics',
		name: 'Ping amplifier',
		description:
			'Makes your radar ping half again as strong. It finds cloaked ships and hidden signals from further away. Everyone else gets a better look at it too.',
		mass: 3,
		price: 26000,
		mount: null,
		weapon: null,
		effects: { pingPower: 0.5 }
	},
	'ping-capacitor': {
		id: 'ping-capacitor',
		group: 'electronics',
		name: 'Ping capacitor',
		description: 'Has the radar ready to ping again in about ten seconds rather than fifteen.',
		mass: 2,
		price: 34000,
		mount: null,
		weapon: null,
		effects: { pingRest: 0.7 }
	},
	'ore-pinger': {
		id: 'ore-pinger',
		group: 'tools',
		name: 'Ore pinger',
		description:
			'Tunes the radar ping to rock. It still picks up ships, and for a while after it the rocks worth breaking are marked: an open diamond for ore, a filled one for anything better, in its own color. You need an ore scoop to pick any of it up.',
		mass: 2,
		price: 14000,
		mount: null,
		weapon: null,
		effects: { pingOre: true }
	},
	'cargo-scoop': {
		id: 'cargo-scoop',
		group: 'tools',
		name: 'Ore scoop',
		description:
			'Rocks you break drop whatever was in them, and it’s pulled into the hold when you’re close. Without one it’s all just gravel.',
		mass: 3,
		price: 12000,
		mount: null,
		weapon: null,
		effects: { scoop: 240 }
	},
	'bulk-scoop': {
		id: 'bulk-scoop',
		group: 'tools',
		name: 'Bulk scoop',
		description:
			'An ore scoop for big ships. It pulls in what falls out of rocks from three times as far, so the ship can stay where it is.',
		mass: 10,
		price: 60000,
		mount: null,
		weapon: null,
		effects: { scoop: 720 }
	},
	'gas-scoop': {
		id: 'gas-scoop',
		group: 'tools',
		name: 'Gas scoop',
		description:
			'Pulls in gas as you fly through a cloud and puts it in the hold. Without one the gas just gets out of your way. Look for clouds in systems inside a nebula on the map.',
		mass: 4,
		price: 15000,
		mount: null,
		weapon: null,
		effects: { gasScoop: 90 }
	},
	'lightning-rod': {
		id: 'lightning-rod',
		group: 'defense',
		name: 'Lightning rod',
		description:
			'Takes the lightning that hits your ship, so it does no damage and your instruments keep working. Now and then a hit leaves a ton of fused nebula plasma in the hold.',
		mass: 6,
		price: 240000,
		mount: null,
		weapon: null,
		notSold: true,
		secret: true,
		effects: { catchesLightning: true }
	},
	'signal-filter': {
		id: 'signal-filter',
		group: 'electronics',
		name: 'Signal filter',
		description:
			'Cleans most of the static off the radar in systems with sensor interference, such as the Gutter or anywhere under an ion storm.',
		mass: 2,
		price: 28000,
		mount: null,
		weapon: null,
		effects: { clearsInterference: 0.75 }
	},
	'boarding-crew': {
		id: 'boarding-crew',
		group: 'tools',
		name: 'Boarding crew',
		description:
			'Six people who are good at doors. Adds ten points to the chance of capturing a ship you’ve boarded, and more with each crew.',
		mass: 6,
		price: 45000,
		mount: null,
		weapon: null,
		effects: { boarding: 0.1 }
	},
	'hold-extension': {
		id: 'hold-extension',
		group: 'tools',
		name: 'Hold extension',
		description:
			'Bulkheads moved and equipment bays turned over to freight. Adds 15 tons to the hold, and takes as much room as it gives.',
		mass: 15,
		price: 12000,
		mount: null,
		weapon: null,
		effects: { cargo: 15 }
	},
	'cloak-relay': {
		id: 'cloak-relay',
		group: 'electronics',
		name: 'Cloak relay',
		description:
			'Stretches your ship’s cloak over the escorts flying with you, so they go out of sight when you do. It does nothing without a cloak of your own.',
		mass: 9,
		price: 140000,
		mount: null,
		weapon: null,
		tech: 6,
		illegal: ['blue', 'white'],
		effects: { cloakEscorts: true }
	},
	'cargo-scanner': {
		id: 'cargo-scanner',
		group: 'electronics',
		name: 'Cargo scanner',
		description:
			'The target readout shows what a ship is carrying, so you know whether it’s worth the trouble before you start any.',
		mass: 2,
		price: 16000,
		mount: null,
		weapon: null,
		effects: { scanCargo: true }
	},
	'contraband-scanner': {
		id: 'contraband-scanner',
		group: 'electronics',
		name: 'Contraband scanner',
		description:
			'What patrols look through holds with. Stay close to the ship you’ve targeted for a few seconds, and it tells you whether there’s anything illegal aboard. Only patrols get them.',
		mass: 2,
		price: 40000,
		mount: null,
		weapon: null,
		notSold: true,
		effects: { scanContraband: true }
	},
	'flare-launcher': {
		id: 'flare-launcher',
		group: 'defense',
		name: 'Flare launcher',
		description:
			'Throws hot flares when a heat seeking missile closes in, which most of them go after instead. Does nothing against the other kinds.',
		mass: 3,
		price: 18000,
		mount: null,
		weapon: null,
		effects: { jam: { heat: 0.6 } }
	},
	'radar-jammer': {
		id: 'radar-jammer',
		group: 'defense',
		name: 'Radar jammer',
		description:
			'Fills the band radar guided missiles listen on, so they lose you and wander off for a moment. Swarms, stilettos, javelins and breakers are radar guided.',
		mass: 4,
		price: 32000,
		mount: null,
		weapon: null,
		effects: { jam: { radar: 0.6 } }
	},
	'wake-masker': {
		id: 'wake-masker',
		group: 'defense',
		name: 'Wake masker',
		description: 'Smears the trail your engines leave, which torpedoes and cruise missiles follow.',
		mass: 6,
		price: 46000,
		mount: null,
		weapon: null,
		effects: { jam: { wake: 0.6 } }
	},
	'field-damper': {
		id: 'field-damper',
		group: 'defense',
		name: 'Field damper',
		description:
			'Hides the ship’s power field from EMP, snare and anchor warheads, which home on it.',
		mass: 5,
		price: 40000,
		mount: null,
		weapon: null,
		effects: { jam: { field: 0.6 } }
	},
	'ecm-suite': {
		id: 'ecm-suite',
		group: 'defense',
		name: 'Countermeasures suite',
		description:
			'One cabinet that works against every kind of guided missile, though not as well as a jammer built for one kind. It adds to any of those you carry.',
		mass: 14,
		price: 160000,
		mount: null,
		weapon: null,
		tech: 5,
		effects: { jam: { heat: 0.4, radar: 0.4, wake: 0.4, field: 0.4 } }
	},
	'extra-racking': {
		id: 'extra-racking',
		group: 'electronics',
		name: 'Extra racking',
		description:
			'Finds 15% more upgrade space in corners nobody was using, and never less than 4 tons.',
		mass: 0,
		price: 60000,
		mount: null,
		weapon: null,
		effects: { space: 0.15 }
	},
	'passenger-cabin': {
		id: 'passenger-cabin',
		group: 'cabins',
		name: 'Passenger cabin',
		description: 'Four bunks, a fold-down table and a door that shuts. Room for 4 more passengers.',
		mass: 2,
		price: 8000,
		mount: null,
		weapon: null,
		effects: { passengers: 4 }
	},
	'cabin-block': {
		id: 'cabin-block',
		group: 'cabins',
		name: 'Cabin block',
		description: 'Two rows of cabins with a small galley at the end. Room for 16 more passengers.',
		mass: 7,
		price: 28000,
		mount: null,
		weapon: null,
		effects: { passengers: 16 }
	},
	'passenger-deck': {
		id: 'passenger-deck',
		group: 'cabins',
		name: 'Passenger deck',
		description:
			'A whole deck of cabins, with a canteen and somewhere to sit. Room for 60 more passengers.',
		mass: 24,
		price: 95000,
		sizeClass: 'medium',
		mount: null,
		weapon: null,
		effects: { passengers: 60 }
	},
	'passenger-wing': {
		id: 'passenger-wing',
		group: 'cabins',
		name: 'Passenger wing',
		description:
			'Several decks of cabins with their own air, kitchens and stewards. Room for 200 more passengers, on ships big enough to hold it.',
		mass: 75,
		price: 290000,
		sizeClass: 'heavy',
		mount: null,
		weapon: null,
		effects: { passengers: 200 }
	},
	'yellow-bolt': {
		id: 'yellow-bolt',
		group: 'guns',
		name: 'Yellow bullets',
		description:
			'The gun built into light fighters. Every bullet costs energy, out of the same bar as the shield.',
		mass: 0,
		price: 0,
		mount: 'gun',
		weapon: 'yellow-bolt',
		onlyOn: shipsWith('yellow-bolt'),
		notSold: true,
		effects: {}
	},
	'blue-bolt': {
		id: 'blue-bolt',
		group: 'guns',
		name: 'Blue bullets',
		description:
			'The gun built into the harder-hitting fighters. A third more damage a bullet than the yellow ones, and a third more energy.',
		mass: 0,
		price: 0,
		mount: 'gun',
		weapon: 'blue-bolt',
		onlyOn: shipsWith('blue-bolt'),
		notSold: true,
		effects: {}
	},
	'blue-fan': {
		id: 'blue-fan',
		group: 'launchers',
		name: 'Multi-fire',
		description:
			'Three blue bullets in a fan, in place of two ahead.',
		mass: 0,
		price: 0,
		mount: 'secondary',
		weapon: 'blue-fan',
		onlyOn: shipsWith('blue-fan'),
		notSold: true,
		effects: {}
	},
	'slow-bomb': {
		id: 'slow-bomb',
		group: 'launchers',
		name: 'Heavy bomb',
		description:
			'A big bomb that takes its time getting there.',
		mass: 0,
		price: 0,
		mount: 'secondary',
		weapon: 'slow-bomb',
		onlyOn: shipsWith('slow-bomb'),
		notSold: true,
		effects: {}
	},
	'fast-bomb': {
		id: 'fast-bomb',
		group: 'launchers',
		name: 'Fast bomb',
		description:
			'A bomb that leaves about three times as fast as the usual ones.',
		mass: 0,
		price: 0,
		mount: 'secondary',
		weapon: 'fast-bomb',
		onlyOn: shipsWith('fast-bomb'),
		notSold: true,
		effects: {}
	},
	'emp-bomb': {
		id: 'emp-bomb',
		group: 'launchers',
		name: 'EMP bomb',
		description:
			'Does little damage, and stops whatever it hits from getting energy back for a few seconds.',
		mass: 0,
		price: 0,
		mount: 'secondary',
		weapon: 'emp-bomb',
		onlyOn: shipsWith('emp-bomb'),
		notSold: true,
		effects: {}
	},
	'cockpit-mine': {
		id: 'cockpit-mine',
		group: 'launchers',
		name: 'Fighter mine',
		description:
			'Stays where it’s dropped and goes off beside whatever comes near.',
		mass: 0,
		price: 0,
		mount: 'secondary',
		weapon: 'cockpit-mine',
		onlyOn: shipsWith('cockpit-mine'),
		notSold: true,
		effects: {}
	},
	'cockpit-emp-mine': {
		id: 'cockpit-emp-mine',
		group: 'launchers',
		name: 'Fighter EMP mine',
		description:
			'Stays where it’s dropped, and stops whatever sets it off from getting energy back for a few seconds.',
		mass: 0,
		price: 0,
		mount: 'secondary',
		weapon: 'cockpit-emp-mine',
		onlyOn: shipsWith('cockpit-emp-mine'),
		notSold: true,
		effects: {}
	},
	burst: {
		id: 'burst',
		group: 'launchers',
		name: 'Burst',
		description:
			'A ring of bullets in every direction.',
		mass: 0,
		price: 0,
		mount: 'secondary',
		weapon: 'burst',
		onlyOn: shipsWith('burst'),
		notSold: true,
		effects: {}
	},
	repel: {
		id: 'repel',
		group: 'launchers',
		name: 'Repel',
		description:
			'Shoves ships, bullets and missiles away.',
		mass: 0,
		price: 0,
		mount: 'secondary',
		weapon: 'repel',
		onlyOn: shipsWith('repel'),
		notSold: true,
		effects: {}
	},
	antiwarp: {
		id: 'antiwarp',
		group: 'launchers',
		name: 'Antiwarp field',
		description:
			'Keeps every ship nearby out of hyperspace.',
		mass: 0,
		price: 0,
		mount: 'secondary',
		weapon: 'antiwarp',
		onlyOn: shipsWith('antiwarp'),
		notSold: true,
		effects: {}
	},
	decoy: {
		id: 'decoy',
		group: 'launchers',
		name: 'Decoy',
		description:
			'A copy of the ship that draws fire for a few seconds.',
		mass: 0,
		price: 0,
		mount: 'secondary',
		weapon: 'decoy',
		onlyOn: shipsWith('decoy'),
		notSold: true,
		effects: {}
	}
};

/** What each kind of hardpoint is called. */
export const MOUNTS: Record<MountKind, string> = {
	gun: 'Gun',
	turret: 'Turret',
	heavy: 'Heavy turret',
	secondary: 'Secondary'
};

/** What one jump burns. */
export const JUMP_FUEL = 100;

/** The fuel a ship holds: enough for the jumps its class is good for, and whatever its tanks add. */
export const fuelCapacityOf = (ship: ShipFit & { shipClass: ShipClassId }): number =>
	SHIPS[ship.shipClass].specs.fuel * JUMP_FUEL + effectsOf(ship).fuel;

/** How many passengers a ship has room for, cabins included. */
export const passengerRoomOf = (ship: ShipFit & { shipClass: ShipClassId }): number =>
	SHIPS[ship.shipClass].specs.passengers + effectsOf(ship).passengers;

/** The outfitter's sections, in the order it shows them, much as Escape Velocity sorts its outfits. */
/** The groups that hold weapons. The rest are the ship's own systems. */
export const WEAPON_GROUPS: OutfitGroup[] = ['guns', 'turrets', 'launchers', 'tools'];

export const OUTFIT_GROUPS: Record<OutfitGroup, string> = {
	guns: 'Guns',
	turrets: 'Turrets',
	launchers: 'Secondaries',
	tools: 'Mining and tools',
	defense: 'Shields and armor',
	engines: 'Engines',
	electronics: 'Electronics',
	cabins: 'Passenger cabins'
};

/** Whether a ship's class is one an outfit is for. */
export function suitsCareer(id: ShipClassId, { careers }: Outfit): boolean {
	const { career } = SHIPS[id];
	return !careers || (!!career && careers.includes(career));
}

/** Whether something is a weapon that a mining ship doesn't take, as it isn't a tool. */
export function isGunOnMiner(id: ShipClassId, { weapon }: Outfit): boolean {
	if (!weapon || !isMiningShip(id)) return false;
	const { rocks = 1, tractor, salvage, mends, repairs } = WEAPONS[weapon];
	return rocks <= 2 && !tractor && !salvage && !mends && !repairs;
}

/** Whether a ship is built in a way that takes an outfit, whatever room it has left. */
export function canCarry(id: ShipClassId, outfit: Outfit): boolean {
	const { needs, effects, onlyOn } = outfit;
	const { flags } = SHIPS[id];
	if (onlyOn && !onlyOn.includes(id)) return false;
	if (!suitsCareer(id, outfit) || isGunOnMiner(id, outfit)) return false;
	if (effects.retroThrusters && flags.hasRetroThrusters) return false;
	if (effects.inertiaDampeners && flags.hasInertiaDampeners) return false;
	if (effects.afterburner && sharesEnergy(SHIPS[id])) return false;
	return !needs || flags[needs];
}

/** What an afterburner does. It burns for as long as it's held and there's fuel, or energy on a fighter. */
export const AFTERBURNER = {
	/** Fuel it burns each second, out of the same tanks as jumps. */
	fuel: 5,
	/** Heats the ship by this share of what its class holds each second, but never past `hottest`. */
	heat: 0.12,
	hottest: 0.5,
	/** Multiplies the ship's acceleration and top speed. */
	acceleration: 3,
	speed: 1.7,
	/** Pixels per second lost each second once it's out, until the ship is back at its top speed. */
	slowing: 260
};

/** Tons of a ship that jumps from exactly `JUMP_DISTANCE`. */
const JUMP_MASS = 60;
/** The least and most it can be, in pixels from the middle of a system. */
const JUMP_LIMITS = [400, 2500];

const points = new Map<ShipClassId, { look: ShipLook; specs: ShipSpecs; list: Hardpoint[] }>();

/** Where a ship's weapons go: its guns, its turrets, its main battery, then its secondaries. A ship's mounts are in the same order. */
export function hardpointsOf(id: ShipClassId): Hardpoint[] {
	const { look, specs, model } = SHIPS[id];
	const known = points.get(id);
	if (known?.look === look && known.specs === specs) return known.list;
	const { guns, turrets, heavy = [], size } = model.build(look.details).hardpoints;
	const list = [
		...guns.slice(0, specs.guns).map((at): Hardpoint => ({ mount: 'gun', at, size })),
		...turrets.slice(0, specs.turrets).map((at): Hardpoint => ({ mount: 'turret', at, size })),
		...heavy.map((place): Hardpoint => ({ mount: 'heavy', ...place }))
	];
	const kit = kitOf(id);
	if (kit) {
		const nose = Math.max(...list.map(({ at }) => at[1]));
		for (const gun of list) gun.outfit = kit.bolt;
		for (const outfit of kitLaunchers(kit)) {
			const { around, guidance } = WEAPONS[outfit];
			const y = around ? 0 : guidance === 'bomb' ? -0.5 : nose;
			list.push({ mount: 'secondary', at: [0, y, 0], size, outfit });
		}
	}
	// Secondaries are inside the hull, and leave it from beside its other weapons.
	const outlets = list.length ? list.map(({ at }) => at) : [[0, 0, 0] as Hardpoint['at']];
	for (let i = 0; i < specs.secondaries; i++)
		list.push({
			mount: 'secondary',
			at: outlets[Math.floor((i * outlets.length) / specs.secondaries)],
			size
		});
	points.set(id, { look, specs, list });
	return list;
}

/** For each hardpoint, the one of the same kind mirroring it across the ship, so pairs are armed together. */
export function partnersOf(hardpoints: Hardpoint[]): (number | null)[] {
	return hardpoints.map(({ mount, at: [x, y, z] }, i) => {
		if (mount === 'secondary' || Math.abs(x) < 1e-6) return null;
		const at = hardpoints.findIndex(
			(other, j) =>
				j !== i &&
				other.mount === mount &&
				Math.abs(other.at[0] + x) < 1e-6 &&
				Math.abs(other.at[1] - y) < 1e-6 &&
				Math.abs(other.at[2] - z) < 1e-6
		);
		return at < 0 ? null : at;
	});
}

/** A weapon on one of a ship's hardpoints. */
export interface MountedWeapon extends Hardpoint {
	/** Which of the ship's hardpoints it's on. */
	index: number;
	weapon: Weapon;
	/** Built in, and fires by itself at ships that are after this one, whatever the trigger does. */
	guard?: boolean;
}

/** Whether a ship has mining tools next to guns, and so a tile for mining mode while Space fires the guns. */
export function minesBesideGuns(ship: Pick<SavedShip, 'shipClass' | 'mounts'>): boolean {
	if (isMiningShip(ship.shipClass)) return false;
	const weapons = weaponsOn(ship).map(({ weapon }) => weapon);
	return (
		weapons.some(({ shot }) => shot === 'mining') &&
		weapons.some(
			({ secondary, auto, shot, tractor, salvage, mends }) =>
				!(secondary || auto || shot === 'mining' || tractor || salvage || mends)
		)
	);
}

/** The defense turret built into a ship, which comes after its hardpoints, or null without one. */
export function guardOf(id: ShipClassId): MountedWeapon | null {
	const at = SHIP_ARMS[id]?.defense;
	if (!at) return null;
	const hardpoints = hardpointsOf(id);
	return {
		mount: 'turret',
		at,
		size: hardpoints[0]?.size,
		index: hardpoints.length,
		weapon: WEAPONS['autocannon-turret'],
		guard: true
	};
}

export function weaponsOn({
	shipClass,
	mounts,
	editions
}: Pick<SavedShip, 'shipClass' | 'mounts' | 'editions'>): MountedWeapon[] {
	const kit = kitOf(shipClass);
	const guard = guardOf(shipClass);
	const fitted = hardpointsOf(shipClass).flatMap((hardpoint, index): MountedWeapon[] => {
		if (kit && hardpoint.outfit) {
			const weapon = WEAPONS[OUTFITS[hardpoint.outfit].weapon!];
			const shots = hardpoint.mount === 'gun' || weapon.id === 'blue-fan';
			const { reload, boltSpeed: speed } = kit;
			return [{ ...hardpoint, index, weapon: shots ? { ...weapon, reload, speed } : weapon }];
		}
		const outfit = mounts[index];
		const weapon = outfit && OUTFITS[outfit].weapon;
		if (!weapon) return [];
		return [{ ...hardpoint, index, weapon: withEdition(WEAPONS[weapon], editions?.[index]) }];
	});
	return guard ? [...fitted, guard] : fitted;
}

/** What the weapon on a hardpoint is called, with its edition in front. */
export function mountName({ mounts, editions }: ShipFit, index: number): string | null {
	const outfit = mounts[index];
	if (!outfit) return null;
	const edition = editions?.[index];
	const { name } = OUTFITS[outfit];
	return edition ? `${WEAPON_EDITIONS[edition].name} ${name.toLowerCase()}` : name;
}

function isOutfit(id: unknown): id is OutfitId {
	return typeof id === 'string' && Object.hasOwn(OUTFITS, id);
}

const fitted = ({ mounts, outfits }: ShipFit): Outfit[] =>
	[...mounts, ...outfits].flatMap((id) => (id ? [OUTFITS[id]] : []));

/** What the weapon on one hardpoint weighs, which depends on its edition. */
export function mountMass({ mounts, editions }: ShipFit, index: number): number {
	const outfit = mounts[index];
	if (!outfit) return 0;
	const edition = editions?.[index];
	return Math.round(OUTFITS[outfit].mass * (edition ? WEAPON_EDITIONS[edition].mass : 1));
}

/** Tons a piece of equipment takes up in a hold, which is never nothing. */
export const spareMass = ({ id, edition }: Spare): number =>
	Math.max(1, Math.round(OUTFITS[id].mass * (edition ? WEAPON_EDITIONS[edition].mass : 1)));

/** Tons of upgrades on a ship. */
export function spaceUsed(fit: ShipFit): number {
	const inside = fit.outfits.reduce((sum, id) => sum + OUTFITS[id].mass, 0);
	return fit.mounts.reduce((sum, _, index) => sum + mountMass(fit, index), inside);
}

/** The least that an outfit which adds upgrade space makes room for, in tons. */
const LEAST_EXTRA_SPACE = 4;

/** Tons of upgrades a ship has room for, with whatever its outfits add. */
export function spaceOf(id: ShipClassId, fit: ShipFit): number {
	const { upgradeSpace } = SHIPS[id].specs;
	const { space } = effectsOf(fit);
	return upgradeSpace + (space && Math.max(LEAST_EXTRA_SPACE, Math.round(upgradeSpace * space)));
}

/** The lightest rock that a ship clears out of its way, as a share of its own weight. */
const CLEARS_SHARE = 0.02;

/**
 * The hardpoint of the turret that keeps rocks off a ship of a class, what's on it, and the radius
 * of the smallest rock it's for. The ship just pushes through smaller ones.
 */
export function clearingTurret(
	id: ShipClassId
): { index: number; outfit: OutfitId; smallest: number } | null {
	const clearing = SHIP_ARMS[id]?.clearing;
	if (!clearing) return null;
	const index = hardpointsOf(id).findIndex(({ mount }) => mount === 'turret') + clearing.turret;
	const smallest = Math.cbrt((CLEARS_SHARE * SHIPS[id].specs.mass) / ROCK_HITS.density);
	return { index, outfit: clearing.outfit, smallest };
}

/** The share of its upgrade space a ship's own weapons (`SHIP_ARMS`) may fill past what its tier arms. */
const OWN_ARMS_SPACE = 0.8;

const SLOW_TURN_RATE = 0.7;
/** Slow ships with at least this many turrets give one up for a tractor turret if they have no place free. */
const SPARES_A_TURRET = 8;

/** Whether something is part of a fighter, which doesn't come off. */
export const isBuiltIn = (id: OutfitId): boolean => shipsWith(id).length > 0;

const builtIn = (id: ShipClassId): (OutfitId | null)[] | null =>
	kitOf(id) ? hardpointsOf(id).map(({ outfit }) => outfit ?? null) : null;

/**
 * What a ship of a class comes with: its main battery, and as much as its tier and role give it
 * (`tierArms`), as far as there's room. One with weapons of its own (`SHIP_ARMS`) carries those,
 * each of them at least once, and the secondaries it lists. One that turns slowly or lists one gets a tractor
 * turret if it has a place and room left for it, or in place of its cheapest one if it has many.
 */
export function stockFit(id: ShipClassId): ShipFit {
	const fixed = builtIn(id);
	if (fixed) return { mounts: fixed, outfits: [] };
	const ship = SHIPS[id];
	const { upgradeSpace } = ship.specs;
	const left = { gun: 0, turret: 0, heavy: 0, secondary: 0 };
	const hardpoints = hardpointsOf(id);
	for (const { mount } of hardpoints) left[mount]++;
	left.gun = armedCount(ship, 'gun', left.gun);
	left.turret = armedCount(ship, 'turret', left.turret);
	const arms = tierArms(ship);
	const stock: Record<Exclude<MountKind, 'secondary'>, OutfitId> = {
		gun: arms.gun[0],
		turret: arms.turret[0],
		heavy: 'naval-battery'
	};
	let room = upgradeSpace;
	const known = SHIP_ARMS[id];
	const picked = { gun: 0, turret: 0, heavy: 0, secondary: 0 };
	const partners = partnersOf(hardpoints);
	const mounts: (OutfitId | null)[] = hardpoints.map(() => null);
	hardpoints.forEach(({ mount, outfit: own }, i) => {
		if (mount === 'secondary') {
			mounts[i] = known?.secondary?.[picked.secondary++] ?? null;
			return;
		}
		const partner = partners[i];
		if (partner !== null && partner < i) return;
		const list = mount === 'heavy' ? undefined : known?.[mount];
		const pick = picked[mount]++;
		const bow = mount === 'turret' ? known?.bow : undefined;
		const place = bow ? pick - 1 : pick;
		const outfit = own ?? (place < 0 ? bow : list?.[place % list.length]) ?? stock[mount];
		const count = partner === null ? 1 : 2;
		const mass = OUTFITS[outfit].mass * count;
		const listed =
			!!list && place < list.length && room - mass >= upgradeSpace * (1 - OWN_ARMS_SPACE);
		if ((left[mount] < count && !listed) || mass > room) return;
		left[mount] = Math.max(0, left[mount] - count);
		room -= mass;
		mounts[i] = outfit;
		if (partner !== null) mounts[partner] = hardpoints[partner].outfit ?? outfit;
	});
	const clearing = clearingTurret(id);
	if (clearing) mounts[clearing.index] = clearing.outfit;
	const hauls = mounts.some((outfit) => outfit && WEAPONS[OUTFITS[outfit].weapon!].tractor);
	const wants = ship.stats.turnRate < SLOW_TURN_RATE || known?.turret?.includes('tractor-turret');
	if (wants && !hauls) {
		const turrets = hardpoints.flatMap(({ mount, outfit }, i) =>
			mount === 'turret' && !outfit && i !== clearing?.index ? [i] : []
		);
		const free = turrets.filter((i) => !mounts[i]);
		const priceAt = (i: number) => OUTFITS[mounts[i]!].price;
		const spare =
			free.length || turrets.length < SPARES_A_TURRET
				? free
				: turrets.filter((i) => turrets.every((j) => priceAt(i) <= priceAt(j))).reverse();
		const at = spare.find((i) => partners[i] === null) ?? spare[0];
		if (at !== undefined) {
			const swapped = mounts.with(at, 'tractor-turret');
			if (spaceUsed({ mounts: swapped, outfits: [] }) <= upgradeSpace)
				return { mounts: swapped, outfits: [] };
		}
	}
	return { mounts, outfits: [] };
}

/** Reads what a ship is fitted with, or null if it isn't something the class can carry. */
export function readFit(id: ShipClassId, value: unknown): ShipFit | null {
	if (!isObject(value) || !Array.isArray(value.mounts) || !Array.isArray(value.outfits))
		return null;
	const hardpoints = hardpointsOf(id);
	const given: unknown[] = value.mounts;
	if (given.length > hardpoints.length) return null;
	const fixed = builtIn(id);
	if (fixed?.some((outfit, i) => given[i] !== outfit)) return null;
	const mounts: (OutfitId | null)[] = [];
	for (const [i, { mount }] of hardpoints.entries()) {
		const outfit = given[i] ?? null;
		if (outfit !== null && (!isOutfit(outfit) || OUTFITS[outfit].mount !== mount)) return null;
		if (outfit !== null && OUTFITS[outfit].onlyOn?.includes(id) === false) return null;
		if (outfit !== null && isGunOnMiner(id, OUTFITS[outfit])) return null;
		mounts.push(outfit);
	}
	const outfits: OutfitId[] = [];
	for (const outfit of value.outfits as unknown[]) {
		if (!isOutfit(outfit) || OUTFITS[outfit].mount || outfits.includes(outfit)) return null;
		if (!canCarry(id, OUTFITS[outfit])) return null;
		outfits.push(outfit);
	}
	const fit: ShipFit = { mounts, outfits };
	if (value.editions !== undefined) {
		if (!Array.isArray(value.editions) || value.editions.length > mounts.length) return null;
		const editions = mounts.map((outfit, i): WeaponEditionId | null => {
			const edition: unknown = (value.editions as unknown[])[i] ?? null;
			const known = typeof edition === 'string' && Object.hasOwn(WEAPON_EDITIONS, edition);
			return outfit && known ? (edition as WeaponEditionId) : null;
		});
		if (editions.some(Boolean)) fit.editions = editions;
	}
	return spaceUsed(fit) <= spaceOf(id, fit) ? fit : null;
}

/**
 * Reads a saved ship's fit one piece at a time if its class has changed since. What still fits stays
 * aboard, the dearest first, on another hardpoint if need be, and the rest is returned in `left`.
 */
export function salvageFit(id: ShipClassId, value: unknown): { fit: ShipFit; left: Spare[] } {
	const whole = readFit(id, value);
	if (whole) return { fit: whole, left: [] };
	if (!isObject(value) || !Array.isArray(value.mounts) || !Array.isArray(value.outfits))
		return { fit: stockFit(id), left: [] };
	const editions: unknown[] = Array.isArray(value.editions) ? value.editions : [];
	const saved: { spare: Spare; slot: number | null }[] = [
		...value.mounts.flatMap((outfit: unknown, slot) => {
			if (!isOutfit(outfit) || !OUTFITS[outfit].mount) return [];
			const edition = editions[slot];
			const known = typeof edition === 'string' && Object.hasOwn(WEAPON_EDITIONS, edition);
			const spare = known ? { id: outfit, edition: edition as WeaponEditionId } : { id: outfit };
			return [{ spare, slot }];
		}),
		...value.outfits.flatMap((outfit: unknown) =>
			isOutfit(outfit) && !OUTFITS[outfit].mount ? [{ spare: { id: outfit }, slot: null }] : []
		)
	];
	const rank = ({ spare }: { spare: Spare }) => {
		const { mount, effects, price } = OUTFITS[spare.id];
		return effects.space || mount === 'heavy' ? Infinity : price;
	};
	const hardpoints = hardpointsOf(id);
	const left: Spare[] = [];
	let fit: ShipFit = { mounts: builtIn(id) ?? hardpoints.map(() => null), outfits: [] };
	const withPiece = ({ id: outfit, edition }: Spare, slot: number | null): ShipFit | null => {
		const { mount } = OUTFITS[outfit];
		if (!mount) return readFit(id, { ...fit, outfits: [...fit.outfits, outfit] });
		const free = (at: number) => hardpoints[at]?.mount === mount && !fit.mounts[at];
		const at = slot !== null && free(slot) ? slot : hardpoints.findIndex((_, i) => free(i));
		if (at < 0) return null;
		return readFit(id, {
			outfits: fit.outfits,
			mounts: fit.mounts.with(at, outfit),
			editions: hardpoints.map((_, i) => (i === at ? edition : fit.editions?.[i]) ?? null)
		});
	};
	for (const piece of saved.toSorted((a, b) => (rank(a) === rank(b) ? 0 : rank(b) - rank(a)))) {
		const next = withPiece(piece.spare, piece.slot);
		if (next) fit = next;
		else left.push(piece.spare);
	}
	return { fit, left };
}

/** The cloak built into a fighter, which runs on its energy. */
const KIT_CLOAK: CloakEffect = {
	fuel: 0,
	shield: 0.045,
	fade: 0.7,
	dropsShield: false,
	breaksOnHit: false
};

/** Everything a ship's outfits do, added up, with what its class has built in. */
export function effectsOf(ship: ShipFit & { shipClass?: ShipClassId }): Required<OutfitEffects> {
	const all = {
		afterburner: !!ship.shipClass && sharesEnergy(SHIPS[ship.shipClass]),
		jumpMass: 1,
		shield: 0,
		shieldRecharge: 0,
		health: 0,
		scanMass: false,
		scanFaction: false,
		scanThreats: false,
		retroThrusters: !!ship.shipClass && SHIPS[ship.shipClass].flags.hasRetroThrusters,
		inertiaDampeners: !!ship.shipClass && SHIPS[ship.shipClass].flags.hasInertiaDampeners,
		fuel: 0,
		passengers: 0,
		fuelRegen: 0,
		speed: 0,
		acceleration: 0,
		turning: 0,
		healthRepair: 0,
		autoJump: false,
		fade: false,
		probes: 0,
		cloak: (ship.shipClass && kitOf(ship.shipClass)?.special === 'cloak'
			? KIT_CLOAK
			: null) as CloakEffect | null,
		seesCloaked: false,
		pingPower: 0,
		pingRest: 1,
		pingOre: false,
		scoop: 0,
		gasScoop: 0,
		catchesLightning: false,
		clearsInterference: 0,
		boarding: 0,
		scanCargo: false,
		scanContraband: !!ship.shipClass && isPatrolCaptain(ship.shipClass),
		jam: {} as Jamming,
		inertialess: false,
		runningJump: false,
		jumpTime: 1,
		charts: 0,
		zoneMaps: [] as string[],
		space: 0,
		cargo: 0,
		cloakEscorts: false,
		resist: {} as Partial<Record<DamageType, number>>,
		heatRoom: 0,
		cooling: 0,
		heatResist: 0,
		coolantFlush: 0,
		escapePod: false
	};
	for (const { effects } of fitted(ship)) {
		all.afterburner ||= effects.afterburner ?? false;
		all.jumpMass *= effects.jumpMass ?? 1;
		all.shield += effects.shield ?? 0;
		all.shieldRecharge += effects.shieldRecharge ?? 0;
		all.health += effects.health ?? 0;
		all.scanMass ||= effects.scanMass ?? false;
		all.scanFaction ||= effects.scanFaction ?? false;
		all.scanThreats ||= effects.scanThreats ?? false;
		all.retroThrusters ||= effects.retroThrusters ?? false;
		all.inertiaDampeners ||= effects.inertiaDampeners ?? false;
		all.fuel += effects.fuel ?? 0;
		all.passengers += effects.passengers ?? 0;
		all.fuelRegen += effects.fuelRegen ?? 0;
		all.speed += effects.speed ?? 0;
		all.acceleration += effects.acceleration ?? 0;
		all.turning += effects.turning ?? 0;
		all.healthRepair += effects.healthRepair ?? 0;
		all.autoJump ||= effects.autoJump ?? false;
		all.fade ||= effects.fade ?? false;
		all.probes = Math.max(all.probes, effects.probes ?? 0);
		// The dearer cloak wins where a ship has two.
		if (effects.cloak && (!all.cloak || !effects.cloak.dropsShield)) all.cloak = effects.cloak;
		all.seesCloaked ||= effects.seesCloaked ?? false;
		all.pingPower += effects.pingPower ?? 0;
		all.pingRest *= effects.pingRest ?? 1;
		all.pingOre ||= effects.pingOre ?? false;
		all.scoop = Math.max(all.scoop, effects.scoop ?? 0);
		all.gasScoop = Math.max(all.gasScoop, effects.gasScoop ?? 0);
		all.catchesLightning ||= effects.catchesLightning ?? false;
		all.clearsInterference = Math.max(all.clearsInterference, effects.clearsInterference ?? 0);
		all.boarding += effects.boarding ?? 0;
		all.scanCargo ||= effects.scanCargo ?? false;
		all.scanContraband ||= effects.scanContraband ?? false;
		if (effects.jam) all.jam = jamTogether(all.jam, effects.jam);
		all.inertialess ||= effects.inertialess ?? false;
		all.runningJump ||= effects.runningJump ?? false;
		all.jumpTime *= effects.jumpTime ?? 1;
		all.charts = Math.max(all.charts, effects.charts ?? 0);
		all.zoneMaps.push(...(effects.zoneMaps ?? []));
		all.space += effects.space ?? 0;
		all.cargo += effects.cargo ?? 0;
		all.cloakEscorts ||= effects.cloakEscorts ?? false;
		all.heatRoom += effects.heatRoom ?? 0;
		all.cooling += effects.cooling ?? 0;
		all.heatResist = 1 - (1 - all.heatResist) * (1 - (effects.heatResist ?? 0));
		all.coolantFlush = Math.max(all.coolantFlush, effects.coolantFlush ?? 0);
		all.escapePod ||= effects.escapePod ?? false;
		// Two of the same stack as shares of what's left, so nothing ever reaches all of it.
		for (const [type, share] of Object.entries(effects.resist ?? {}) as [DamageType, number][])
			all.resist[type] = 1 - (1 - (all.resist[type] ?? 0)) * (1 - share);
	}
	return all;
}

/** What a pilot's ship can take, its outfits included. */
export function toughnessOf(
	ship: SavedShip
): Pick<ShipSpecs, 'health' | 'healthRepair' | 'shield' | 'shieldRecharge'> {
	const { health, healthRepair, shield, shieldRecharge } = SHIPS[ship.shipClass].specs;
	const extra = effectsOf(ship);
	return {
		health: health + extra.health,
		healthRepair: healthRepair + extra.healthRepair,
		shield: shield + extra.shield,
		shieldRecharge: shieldRecharge + extra.shieldRecharge
	};
}

/** How a ship deals with heat. It goes by the shield and hull of its class, so boosters and plating add no room for it. */
export const heatSpecsOf = (ship: ShipFit & { shipClass: ShipClassId }): HeatSpecs =>
	heatSpecs(SHIPS[ship.shipClass].specs, effectsOf(ship));

/** What a pilot's ship weighs with everything on it, in tons. */
export function massOf(ship: SavedShip): number {
	return SHIPS[ship.shipClass].specs.mass + spaceUsed(ship);
}

/** How far from the middle of a system a ship has to be to jump. Heavier ships have to go further out. */
export function jumpDistanceOf(ship: SavedShip): number {
	// It would never get anywhere otherwise.
	if (SHIPS[ship.shipClass].flags.stationary) return 0;
	const mass = massOf(ship) * effectsOf(ship).jumpMass;
	const [least, most] = JUMP_LIMITS;
	const distance = JUMP_DISTANCE * Math.cbrt(mass / JUMP_MASS);
	return Math.round(Math.min(most, Math.max(least, distance)));
}

applyCodexEdits('outfit', OUTFITS);
