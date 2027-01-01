import type { Hardpoint, OutfitId, ShipClassId } from '$lib/types/orbitalVelocity';

/**
 * What a ship is known for carrying. Each list arms its hardpoints pair by pair, in order, and
 * starts over when it runs out.
 */
export interface ShipArms {
	gun?: OutfitId[];
	turret?: OutfitId[];
	/** One for each secondary, in order. Any left over start empty. */
	secondary?: OutfitId[];
	/** The turret that keeps rocks off it, on one hardpoint whatever else the ship carries. */
	clearing?: { outfit: OutfitId; turret: number };
	/** Where its built-in defense turret is. */
	defense?: Hardpoint['at'];
	/** What ships nobody is playing pick from instead, if the shipyard's are lighter. */
	traffic?: Pick<ShipArms, 'gun' | 'turret' | 'secondary'>;
}

/**
 * The shipyard fits these, and ships nobody is playing pick from them. A ship left out takes what
 * its tier gives it (`tierArms`).
 */
export const SHIP_ARMS: Partial<Record<ShipClassId, ShipArms>> = {
	scout: { gun: ['laser'] },
	courier: { gun: ['laser'], turret: ['point-defense'], secondary: ['repair-bot-bay'] },
	fighter: { gun: ['pulse-laser'], secondary: ['dart-launcher', 'rocket-pod'] },
	'heavy-fighter': {
		gun: ['autocannon'],
		secondary: ['missile-launcher', 'rocket-pod', 'repair-bot-bay']
	},
	gunboat: {
		gun: ['rotary-cannon'],
		turret: ['autocannon-turret'],
		secondary: ['rocket-pod', 'hornet-pod', 'mine-layer']
	},
	miner: {
		gun: ['mining-laser'],
		turret: ['mining-turret'],
		secondary: ['breaching-charges', 'repair-bot-bay'],
		defense: [0, -0.05, 0.2]
	},
	magpie: {
		gun: ['salvage-cutter'],
		turret: ['salvage-arm', 'tractor-turret'],
		secondary: ['breaching-charges', 'repair-bot-bay'],
		defense: [0, -0.75, 0.22]
	},
	grizzly: {
		gun: ['heavy-mining-laser', 'mining-laser'],
		turret: ['mining-turret'],
		secondary: ['breaching-charges', 'breaching-charges', 'repair-bot-bay'],
		defense: [0, -0.75, 0.25]
	},
	overburden: {
		gun: ['heavy-mining-laser'],
		turret: ['heavy-mining-turret', 'heavy-mining-turret', 'mining-turret'],
		secondary: ['breaching-charges', 'breaching-charges', 'repair-bot-bay'],
		defense: [0, 0.3, 0.15]
	},
	'light-freighter': { gun: ['laser'], turret: ['laser-turret'], secondary: ['mine-layer'] },
	kestrel: {
		gun: ['needler'],
		turret: ['laser-turret'],
		secondary: ['stiletto-launcher', 'dart-launcher', 'snare-launcher', 'repair-bot-bay']
	},
	lighter: { turret: ['laser-turret'], secondary: ['repair-bot-bay'] },
	moth: { turret: ['point-defense', 'laser-turret'], secondary: ['mine-layer', 'repair-bot-bay'] },
	puffin: {
		gun: ['tractor-beam'],
		turret: ['laser-turret'],
		secondary: ['repair-bot-bay', 'snare-launcher']
	},
	clipper: {
		gun: ['pulse-laser'],
		turret: ['autocannon-turret'],
		secondary: ['dart-launcher', 'mine-layer', 'repair-bot-bay']
	},
	'blockade-runner': {
		gun: ['scrambler'],
		turret: ['point-defense', 'laser-turret'],
		secondary: ['emp-mine-layer', 'snare-launcher', 'repair-bot-bay']
	},
	corvette: {
		gun: ['heavy-laser'],
		turret: ['autocannon-turret', 'point-defense'],
		secondary: ['missile-launcher', 'hornet-pod', 'interceptor-launcher', 'repair-bot-bay']
	},
	lancet: {
		gun: ['longbow', 'railgun'],
		turret: ['laser-turret', 'point-defense'],
		secondary: ['javelin-launcher', 'cruise-launcher', 'interceptor-launcher', 'repair-bot-bay']
	},
	parallax: {
		gun: ['laser'],
		turret: ['point-defense'],
		secondary: ['interceptor-launcher', 'repair-bot-bay']
	},
	nacre: {
		gun: ['laser'],
		turret: ['point-defense'],
		traffic: {
			gun: ['scrambler'],
			turret: ['ion-turret', 'laser-turret'],
			secondary: ['emp-launcher', 'emp-mine-layer', 'stiletto-launcher', 'repair-bot-bay']
		}
	},
	petrel: { turret: ['point-defense'], secondary: ['interceptor-launcher', 'repair-bot-bay'] },
	excursion: { turret: ['point-defense'], secondary: ['interceptor-launcher', 'repair-bot-bay'] },
	belvedere: { turret: ['point-defense'], secondary: ['interceptor-launcher', 'repair-bot-bay'] },
	liner: { turret: ['point-defense'], secondary: ['interceptor-launcher', 'repair-bot-bay'] },
	tanker: {
		turret: ['point-defense', 'tractor-turret'],
		secondary: ['mine-layer', 'repair-bot-bay'],
		clearing: { outfit: 'mining-turret', turret: 2 }
	},
	'heavy-freighter': {
		turret: ['tractor-turret', 'point-defense'],
		secondary: ['mine-layer', 'interceptor-launcher', 'repair-bot-bay'],
		clearing: { outfit: 'mining-turret', turret: 2 }
	},
	pathfinder: {
		gun: ['pulse-laser'],
		turret: ['laser-turret', 'point-defense'],
		secondary: ['missile-launcher', 'interceptor-launcher', 'repair-bot-bay']
	},
	destroyer: {
		gun: ['mass-driver'],
		turret: ['breach-turret', 'autocannon-turret', 'flak-turret'],
		secondary: ['torpedo-tube', 'missile-launcher', 'mine-layer', 'repair-bot-bay']
	},
	'bulk-hauler': {
		turret: ['autocannon-turret', 'point-defense', 'flak-turret'],
		secondary: ['mine-layer', 'emp-mine-layer', 'interceptor-launcher', 'repair-bot-bay'],
		clearing: { outfit: 'heavy-mining-turret', turret: 4 }
	},
	longhaul: {
		gun: ['heavy-laser'],
		turret: ['beam-turret', 'point-defense', 'autocannon-turret', 'flak-turret', 'missile-turret'],
		secondary: ['missile-launcher', 'mine-layer', 'interceptor-launcher', 'repair-bot-bay'],
		clearing: { outfit: 'heavy-mining-turret', turret: 16 }
	},
	battlecruiser: {
		gun: ['lance', 'phase-cannon'],
		turret: ['beam-turret', 'helix-turret', 'point-defense', 'missile-turret'],
		secondary: ['javelin-launcher', 'swarm-rack', 'torpedo-tube', 'repair-bot-bay']
	},
	cruiser: {
		gun: ['plasma-cannon'],
		turret: ['beam-turret', 'flak-turret', 'plasma-turret'],
		secondary: ['missile-launcher', 'swarm-rack', 'torpedo-tube', 'repair-bot-bay']
	},
	sounding: {
		gun: ['particle-beam'],
		turret: ['prism-turret', 'ion-turret', 'repair-turret'],
		secondary: ['emp-launcher', 'emp-torpedo-tube', 'interceptor-launcher', 'repair-bot-bay']
	},
	perennial: {
		gun: ['particle-beam'],
		turret: ['point-defense', 'prism-turret', 'laser-turret', 'repair-turret'],
		secondary: ['interceptor-launcher', 'emp-launcher', 'missile-launcher', 'repair-bot-bay'],
		clearing: { outfit: 'heavy-mining-turret', turret: 4 }
	},
	waybill: {
		turret: ['laser-turret', 'point-defense', 'tractor-turret'],
		secondary: ['mine-layer', 'interceptor-launcher', 'repair-bot-bay'],
		clearing: { outfit: 'heavy-mining-turret', turret: 4 }
	},
	vise: {
		turret: ['autocannon-turret', 'point-defense', 'flak-turret', 'tractor-turret'],
		secondary: ['mine-layer', 'hammer-rockets', 'interceptor-launcher', 'repair-bot-bay'],
		clearing: { outfit: 'heavy-mining-turret', turret: 4 }
	},
	hinterland: {
		turret: ['flak-turret', 'point-defense', 'autocannon-turret', 'beam-turret', 'tractor-turret'],
		secondary: ['mine-layer', 'missile-launcher', 'interceptor-launcher', 'repair-bot-bay'],
		clearing: { outfit: 'heavy-mining-turret', turret: 6 }
	},
	mantle: {
		gun: ['mass-driver', 'furnace-cannon'],
		turret: ['breach-turret', 'furnace-turret', 'autocannon-turret', 'flak-turret'],
		secondary: ['hammer-rockets', 'scorcher-launcher', 'mine-layer', 'repair-bot-bay']
	},
	caliper: {
		gun: ['phase-cannon'],
		turret: ['melter-turret', 'phase-turret', 'point-defense'],
		secondary: ['breaker-launcher', 'javelin-launcher', 'emp-torpedo-tube', 'repair-bot-bay']
	},
	dreadnought: {
		gun: ['lance', 'railgun'],
		turret: [
			'plasma-turret',
			'beam-turret',
			'point-defense',
			'rail-turret',
			'helix-turret',
			'flak-turret',
			'missile-turret',
			'breach-turret'
		],
		secondary: ['heavy-torpedo-tube', 'cruise-launcher', 'deluge-rack', 'repair-bot-bay']
	},
	anvil: {
		gun: ['furnace-cannon', 'railgun'],
		turret: [
			'furnace-turret',
			'plasma-turret',
			'breach-turret',
			'flak-turret',
			'point-defense',
			'rail-turret'
		],
		secondary: ['heavy-torpedo-tube', 'breaker-launcher', 'scorcher-launcher', 'repair-bot-bay']
	},
	breakwater: {
		gun: ['heavy-laser'],
		turret: [
			'flak-turret',
			'point-defense',
			'missile-turret',
			'beam-turret',
			'repair-turret',
			'autocannon-turret'
		],
		secondary: ['interceptor-launcher', 'swarm-rack', 'mine-layer', 'repair-bot-bay']
	},
	spearhead: {
		gun: ['lance', 'shadow-rail', 'plasma-cannon'],
		turret: [
			'plasma-turret',
			'shadow-turret',
			'point-defense',
			'helix-turret',
			'prism-turret',
			'flak-turret',
			'missile-turret',
			'tractor-turret'
		],
		secondary: ['cluster-launcher', 'torpedo-tube', 'deluge-rack', 'repair-bot-bay']
	},
	jitney: { gun: ['laser'], turret: ['point-defense'], secondary: ['repair-bot-bay'] },
	handcart: { gun: ['laser'], secondary: ['mine-layer'] },
	doorstop: { gun: ['autocannon'], secondary: ['rocket-pod', 'mine-layer'] },
	zenith: {
		gun: ['pulse-laser'],
		secondary: ['dart-launcher', 'hornet-pod', 'interceptor-launcher', 'repair-bot-bay']
	},
	picket: { gun: ['pulse-laser'], secondary: ['dart-launcher', 'repair-bot-bay'] },
	sledge: {
		gun: ['autocannon'],
		turret: ['autocannon-turret'],
		secondary: ['torpedo-tube', 'bomb-rack', 'rocket-pod']
	},
	transit: {
		gun: ['pulse-laser'],
		turret: ['autocannon-turret'],
		secondary: ['missile-launcher', 'mine-layer', 'repair-bot-bay']
	},
	sextant: {
		gun: ['phase-cannon'],
		turret: ['tractor-turret'],
		secondary: ['anchor-launcher', 'snare-launcher', 'javelin-launcher', 'repair-bot-bay']
	},
	chandler: {
		gun: ['mass-driver'],
		turret: ['autocannon-turret', 'flak-turret'],
		secondary: ['mine-layer', 'interceptor-launcher', 'repair-bot-bay'],
		clearing: { outfit: 'mining-turret', turret: 3 }
	},
	warden: {
		gun: ['heavy-laser'],
		turret: ['flak-turret', 'point-defense'],
		secondary: ['interceptor-launcher', 'missile-launcher', 'emp-mine-layer', 'repair-bot-bay']
	},
	drover: {
		turret: ['laser-turret', 'point-defense'],
		secondary: ['mine-layer', 'interceptor-launcher', 'repair-bot-bay'],
		clearing: { outfit: 'mining-turret', turret: 3 }
	},
	mortar: {
		gun: ['longbow', 'mass-driver'],
		turret: ['breach-turret', 'point-defense'],
		secondary: ['cruise-launcher', 'heavy-torpedo-tube', 'mine-layer', 'repair-bot-bay']
	},
	caravan: {
		turret: ['autocannon-turret', 'point-defense', 'tractor-turret'],
		secondary: ['interceptor-launcher', 'mine-layer', 'repair-bot-bay'],
		clearing: { outfit: 'heavy-mining-turret', turret: 5 }
	},
	crucible: {
		gun: ['plasma-cannon', 'furnace-cannon'],
		turret: [
			'plasma-turret',
			'furnace-turret',
			'flak-turret',
			'point-defense',
			'melter-turret',
			'breach-turret'
		],
		secondary: ['breaker-launcher', 'scorcher-launcher', 'torpedo-tube', 'repair-bot-bay']
	},
	nutcracker: {
		gun: ['mass-driver', 'plasma-cannon'],
		turret: ['plasma-turret', 'flak-turret', 'point-defense'],
		secondary: ['hammer-rockets', 'breaker-launcher', 'torpedo-tube', 'repair-bot-bay']
	},
	truncheon: {
		gun: ['autocannon', 'pulse-laser'],
		turret: ['tractor-turret'],
		secondary: ['snare-launcher', 'hornet-pod', 'repair-bot-bay']
	},
	bellwether: {
		gun: ['phase-cannon'],
		turret: ['phase-turret', 'ion-turret'],
		secondary: ['emp-launcher', 'interceptor-launcher', 'emp-torpedo-tube', 'repair-bot-bay']
	},
	'late-show': {
		gun: ['laser'],
		turret: ['laser-turret'],
		secondary: ['interceptor-launcher', 'repair-bot-bay']
	},
	freelancer: { gun: ['laser'], turret: ['point-defense'], secondary: ['rocket-pod'] },
	'night-dial': {
		gun: ['particle-beam'],
		turret: ['beam-turret', 'ion-turret'],
		secondary: ['missile-launcher', 'emp-launcher', 'mine-layer', 'repair-bot-bay']
	},
	'rock-auger': {
		gun: ['mining-laser', 'lance'],
		turret: ['mining-turret', 'beam-turret', 'flak-turret'],
		secondary: ['breaching-charges', 'torpedo-tube', 'missile-launcher', 'repair-bot-bay']
	},
	switchback: {
		gun: ['pulse-laser'],
		turret: ['laser-turret'],
		secondary: ['dart-launcher', 'rocket-pod', 'repair-bot-bay']
	},
	afterlight: {
		gun: ['particle-beam'],
		turret: ['prism-turret', 'laser-turret'],
		secondary: ['stiletto-launcher', 'interceptor-launcher', 'repair-bot-bay']
	},
	'red-kite': { gun: ['pulse-laser'], secondary: ['dart-launcher', 'rocket-pod'] },
	'iron-squall': {
		gun: ['rotary-cannon'],
		turret: ['autocannon-turret'],
		secondary: ['rocket-pod', 'hammer-rockets', 'repair-bot-bay']
	},
	piggyback: { turret: ['laser-turret'], secondary: ['interceptor-launcher', 'repair-bot-bay'] },
	'blue-sound': {
		gun: ['lance'],
		turret: ['plasma-turret', 'flak-turret', 'point-defense', 'missile-turret', 'breach-turret'],
		secondary: ['torpedo-tube', 'missile-launcher', 'mine-layer', 'repair-bot-bay']
	},
	gimcrack: {
		gun: ['pulse-laser'],
		turret: ['laser-turret'],
		secondary: ['snare-launcher', 'repair-bot-bay']
	},
	'rose-arc': {
		gun: ['pulse-laser'],
		turret: ['laser-turret'],
		secondary: ['missile-launcher', 'snare-launcher', 'repair-bot-bay']
	},
	cinnabar: {
		gun: ['pulse-laser'],
		turret: ['laser-turret'],
		secondary: ['missile-launcher', 'repair-bot-bay']
	},
	reprieve: {
		gun: ['plasma-cannon', 'phase-cannon'],
		turret: ['plasma-turret', 'ion-turret', 'point-defense'],
		secondary: ['scorcher-launcher', 'emp-launcher', 'interceptor-launcher', 'repair-bot-bay']
	},
	'sun-streak': {
		gun: ['pulse-laser'],
		turret: ['laser-turret'],
		secondary: ['missile-launcher', 'rocket-pod', 'repair-bot-bay']
	},
	'last-watch': {
		gun: ['pulse-laser'],
		turret: ['laser-turret'],
		secondary: ['hornet-pod', 'swarm-rack', 'rocket-pod']
	},
	skylark: {
		gun: ['laser'],
		turret: ['laser-turret'],
		secondary: ['dart-launcher', 'rocket-pod', 'repair-bot-bay']
	},
	'long-exposure': {
		turret: ['point-defense', 'laser-turret'],
		secondary: ['interceptor-launcher', 'repair-bot-bay']
	},
	cleft: {
		gun: ['lance'],
		turret: ['helix-turret', 'missile-turret', 'point-defense', 'beam-turret', 'phase-turret'],
		secondary: ['swarm-rack', 'missile-launcher', 'cruise-launcher', 'repair-bot-bay']
	},
	driftwood: { turret: ['laser-turret'], secondary: ['interceptor-launcher', 'repair-bot-bay'] },
	'dawn-wheel': {
		gun: ['pulse-laser', 'laser'],
		turret: ['laser-turret', 'point-defense'],
		secondary: ['interceptor-launcher', 'mine-layer', 'repair-bot-bay']
	},
	'hall-pass': {
		gun: ['laser'],
		turret: ['laser-turret'],
		secondary: ['rocket-pod', 'repair-bot-bay']
	},
	'double-lift': {
		gun: ['pulse-laser'],
		turret: ['autocannon-turret', 'point-defense'],
		secondary: ['rocket-pod', 'missile-launcher', 'interceptor-launcher', 'repair-bot-bay']
	},
	crossjack: {
		gun: ['heavy-laser'],
		turret: ['beam-turret', 'autocannon-turret', 'point-defense'],
		secondary: ['bomb-rack', 'missile-launcher', 'torpedo-tube', 'repair-bot-bay']
	},
	turnstone: {
		gun: ['pulse-laser'],
		turret: ['laser-turret', 'point-defense'],
		secondary: ['missile-launcher', 'mine-layer', 'repair-bot-bay']
	},
	'brass-tacks': {
		gun: ['heavy-laser'],
		turret: ['laser-turret', 'point-defense'],
		secondary: ['stiletto-launcher', 'mine-layer', 'repair-bot-bay']
	},
	snowline: {
		gun: ['pulse-laser'],
		turret: ['beam-turret', 'missile-turret'],
		secondary: ['missile-launcher', 'swarm-rack', 'repair-bot-bay']
	},
	lockbox: {
		gun: ['ion-cannon'],
		turret: ['beam-turret', 'laser-turret', 'point-defense'],
		secondary: ['stiletto-launcher', 'emp-launcher', 'emp-mine-layer', 'repair-bot-bay']
	},
	offcut: {
		gun: ['tractor-beam'],
		turret: ['laser-turret'],
		secondary: ['breaching-charges', 'repair-bot-bay']
	},
	quill: {
		gun: ['lance'],
		turret: ['beam-turret', 'helix-turret', 'point-defense', 'prism-turret'],
		secondary: ['deluge-rack', 'torpedo-tube', 'interceptor-launcher', 'repair-bot-bay']
	},
	'long-weekend': {
		gun: ['laser'],
		turret: ['laser-turret'],
		secondary: ['bomb-rack', 'breaching-charges', 'repair-bot-bay']
	},
	'far-shore': {
		gun: ['heavy-laser'],
		turret: ['beam-turret', 'flak-turret'],
		secondary: ['torpedo-tube', 'missile-launcher', 'interceptor-launcher', 'repair-bot-bay']
	},
	paperweight: {
		gun: ['particle-beam'],
		turret: ['laser-turret'],
		secondary: ['dart-launcher', 'missile-launcher', 'repair-bot-bay']
	},
	'long-way-home': {
		gun: ['lance'],
		turret: ['beam-turret', 'prism-turret', 'point-defense', 'laser-turret'],
		secondary: ['missile-launcher', 'javelin-launcher', 'interceptor-launcher', 'repair-bot-bay']
	},
	allotment: {
		turret: ['point-defense', 'laser-turret'],
		secondary: ['mine-layer', 'repair-bot-bay']
	},
	'lost-property': {
		gun: ['mining-laser'],
		turret: ['point-defense', 'laser-turret'],
		secondary: ['breaching-charges', 'mine-layer', 'interceptor-launcher', 'repair-bot-bay']
	},
	'high-water': {
		gun: ['laser'],
		turret: ['laser-turret'],
		secondary: ['mine-layer', 'repair-bot-bay']
	},
	'hazard-pay': {
		gun: ['mass-driver'],
		turret: ['autocannon-turret', 'flak-turret'],
		secondary: ['hammer-rockets', 'mine-layer', 'breaching-charges', 'repair-bot-bay']
	},
	parcel: { gun: ['laser'], turret: ['laser-turret'], secondary: ['rocket-pod', 'repair-bot-bay'] },
	pigeon: {
		gun: ['pulse-laser'],
		turret: ['laser-turret'],
		secondary: ['missile-launcher', 'torpedo-tube', 'mine-layer', 'repair-bot-bay']
	},
	'field-trip': {
		gun: ['phase-cannon'],
		turret: ['phase-turret', 'point-defense'],
		secondary: ['torpedo-tube', 'missile-launcher', 'repair-bot-bay']
	},
	'milk-run': { gun: ['laser'], turret: ['laser-turret'], secondary: ['rocket-pod'] },
	'night-mail': {
		gun: ['pulse-laser'],
		turret: ['laser-turret'],
		secondary: ['mine-layer', 'repair-bot-bay']
	},
	'slow-goods': {
		gun: ['pulse-laser'],
		turret: ['laser-turret', 'point-defense'],
		secondary: ['missile-launcher', 'mine-layer', 'repair-bot-bay']
	},
	kingfisher: {
		gun: ['pulse-laser'],
		turret: ['laser-turret', 'point-defense'],
		secondary: ['rocket-pod', 'missile-launcher', 'interceptor-launcher', 'repair-bot-bay']
	},
	bulwark: {
		gun: ['mass-driver'],
		turret: [
			'flak-turret',
			'autocannon-turret',
			'point-defense',
			'breach-turret',
			'missile-turret'
		],
		secondary: ['heavy-torpedo-tube', 'cluster-launcher', 'interceptor-launcher', 'repair-bot-bay']
	},
	camper: { gun: ['laser'], turret: ['laser-turret'], secondary: ['repair-bot-bay'] },
	jawbone: {
		gun: ['furnace-cannon', 'slag-gun'],
		turret: ['furnace-turret', 'autocannon-turret', 'tractor-turret', 'flak-turret'],
		secondary: ['breaker-launcher', 'anchor-launcher', 'scorcher-launcher', 'repair-bot-bay']
	},
	knucklebone: {
		gun: ['slag-gun'],
		turret: ['autocannon-turret'],
		secondary: ['hammer-rockets', 'anchor-launcher', 'mine-layer']
	},
	wishbone: { gun: ['autocannon'], secondary: ['snare-launcher', 'rocket-pod'] },
	hambone: {
		turret: ['autocannon-turret'],
		secondary: ['mine-layer', 'interceptor-launcher', 'repair-bot-bay']
	},
	fairwind: {
		gun: ['mass-driver'],
		turret: ['autocannon-turret'],
		secondary: ['rocket-pod', 'mine-layer', 'repair-bot-bay']
	},
	evensong: {
		gun: ['lance'],
		turret: ['breach-turret', 'flak-turret', 'point-defense', 'plasma-turret', 'missile-turret'],
		secondary: ['torpedo-tube', 'scorcher-launcher', 'deluge-rack', 'repair-bot-bay']
	},
	'blargh-cube': {
		gun: ['melter', 'tractor-beam'],
		turret: ['tractor-turret', 'melter-turret', 'beam-turret', 'repair-turret'],
		secondary: ['anchor-launcher', 'emp-torpedo-tube', 'emp-mine-layer', 'repair-bot-bay']
	},
	'the-orb': {
		gun: ['lance'],
		turret: ['laser-turret', 'beam-turret', 'point-defense', 'tractor-turret'],
		secondary: ['interceptor-launcher', 'missile-launcher', 'mine-layer', 'repair-bot-bay']
	},
	chaperone: {
		gun: ['ion-cannon'],
		turret: ['ion-turret', 'beam-turret'],
		secondary: ['emp-launcher', 'emp-torpedo-tube', 'interceptor-launcher', 'repair-bot-bay']
	},
	'extra-wing': {
		gun: ['pulse-laser', 'pulse-laser'],
		secondary: ['torpedo-tube', 'dart-launcher', 'repair-bot-bay']
	},
	'toe-stubber': { gun: ['laser'], secondary: ['bomb-rack', 'missile-launcher'] },
	'toe-fighter': { gun: ['laser'], secondary: ['rocket-pod'] },
	'toe-biter': { gun: ['pulse-laser'], secondary: ['dart-launcher', 'rocket-pod'] },
	'spring-clean': {
		gun: ['tractor-beam'],
		turret: ['tractor-turret', 'laser-turret'],
		secondary: ['mine-layer', 'interceptor-launcher', 'repair-bot-bay']
	},
	'maiden-voyage': {
		turret: ['point-defense'],
		secondary: ['interceptor-launcher', 'repair-bot-bay']
	},
	'space-robot': {
		gun: ['plasma-cannon'],
		turret: ['beam-turret', 'point-defense'],
		secondary: ['hornet-pod', 'swarm-rack', 'hammer-rockets', 'repair-bot-bay']
	},
	threshold: {
		gun: ['phase-cannon'],
		turret: ['phase-turret', 'ion-turret'],
		secondary: ['anchor-launcher', 'emp-torpedo-tube', 'emp-mine-layer', 'repair-bot-bay']
	},
	wren: { secondary: ['mine-layer', 'repair-bot-bay'] },
	'defense-platform': { secondary: ['missile-launcher', 'interceptor-launcher'] },
	'fender-drone': { secondary: ['interceptor-launcher'] },
	'mole-drone': { secondary: ['dart-launcher', 'rocket-pod'] }
};
