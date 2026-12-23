import type { OutfitId, ShipClassId } from '$lib/types/orbitalVelocity';

/**
 * What a ship is known for carrying. Each list arms its hardpoints pair by pair, in order, and
 * starts over when it runs out. Launchers go in `gun`, since they take a gun hardpoint.
 */
export interface ShipArms {
	gun?: OutfitId[];
	turret?: OutfitId[];
}

/**
 * The shipyard fits these, and ships nobody is playing pick from them. A ship left out takes what
 * its tier gives it (`tierArms`).
 */
export const SHIP_ARMS: Partial<Record<ShipClassId, ShipArms>> = {
	shuttle: { gun: ['laser'] },
	scout: { gun: ['pulse-laser'] },
	courier: { gun: ['laser'], turret: ['point-defense'] },
	fighter: { gun: ['pulse-laser', 'dart-launcher'] },
	'heavy-fighter': { gun: ['autocannon', 'missile-launcher'] },
	gunboat: { gun: ['rotary-cannon', 'rocket-pod'], turret: ['autocannon-turret'] },
	miner: { gun: ['mining-laser'], turret: ['mining-turret'] },
	'light-freighter': { gun: ['laser'], turret: ['laser-turret'] },
	kestrel: { gun: ['needler', 'stiletto-launcher'], turret: ['laser-turret'] },
	lighter: { turret: ['laser-turret'] },
	moth: { turret: ['point-defense', 'laser-turret'] },
	puffin: { gun: ['tractor-beam'], turret: ['laser-turret'] },
	clipper: { gun: ['pulse-laser'], turret: ['autocannon-turret'] },
	'blockade-runner': { gun: ['scrambler'], turret: ['point-defense', 'laser-turret'] },
	corvette: {
		gun: ['heavy-laser', 'missile-launcher'],
		turret: ['autocannon-turret', 'point-defense']
	},
	lancet: { gun: ['longbow', 'railgun'], turret: ['laser-turret', 'point-defense'] },
	nacre: { gun: ['scrambler', 'emp-launcher'], turret: ['ion-turret', 'laser-turret'] },
	petrel: {
		gun: ['autocannon', 'interceptor-launcher'],
		turret: ['flak-turret', 'autocannon-turret']
	},
	liner: { turret: ['point-defense'] },
	tanker: { turret: ['point-defense', 'laser-turret'] },
	'heavy-freighter': { turret: ['autocannon-turret', 'point-defense'] },
	pathfinder: { gun: ['pulse-laser'], turret: ['laser-turret', 'point-defense'] },
	destroyer: {
		gun: ['mass-driver', 'torpedo-tube'],
		turret: ['breach-turret', 'autocannon-turret', 'flak-turret']
	},
	'bulk-hauler': { turret: ['autocannon-turret', 'point-defense', 'flak-turret'] },
	longhaul: {
		gun: ['heavy-laser'],
		turret: ['beam-turret', 'point-defense', 'autocannon-turret', 'flak-turret', 'missile-turret']
	},
	battlecruiser: {
		gun: ['lance', 'phase-cannon', 'javelin-launcher'],
		turret: ['beam-turret', 'helix-turret', 'point-defense', 'missile-turret']
	},
	cruiser: {
		gun: ['plasma-cannon', 'missile-launcher'],
		turret: ['beam-turret', 'flak-turret', 'plasma-turret']
	},
	sounding: {
		gun: ['particle-beam', 'emp-launcher'],
		turret: ['prism-turret', 'ion-turret', 'repair-turret']
	},
	waybill: { turret: ['laser-turret', 'point-defense', 'tractor-turret'] },
	mantle: {
		gun: ['mass-driver', 'furnace-cannon', 'hammer-rockets'],
		turret: ['breach-turret', 'furnace-turret', 'autocannon-turret', 'flak-turret']
	},
	caliper: {
		gun: ['phase-cannon', 'breaker-launcher'],
		turret: ['melter-turret', 'phase-turret', 'point-defense']
	},
	dreadnought: {
		gun: ['lance', 'railgun', 'heavy-torpedo-tube', 'cruise-launcher'],
		turret: [
			'plasma-turret',
			'beam-turret',
			'point-defense',
			'rail-turret',
			'helix-turret',
			'flak-turret',
			'missile-turret',
			'breach-turret'
		]
	},
	breakwater: {
		gun: ['interceptor-launcher'],
		turret: [
			'flak-turret',
			'point-defense',
			'missile-turret',
			'beam-turret',
			'repair-turret',
			'autocannon-turret'
		]
	},
	spearhead: {
		gun: [
			'lance',
			'shadow-rail',
			'plasma-cannon',
			'cruise-launcher',
			'deluge-rack',
			'heavy-torpedo-tube'
		],
		turret: [
			'plasma-turret',
			'shadow-turret',
			'point-defense',
			'helix-turret',
			'prism-turret',
			'flak-turret',
			'missile-turret',
			'tractor-turret'
		]
	},
	jitney: { gun: ['laser'], turret: ['point-defense'] },
	handcart: { gun: ['laser'] },
	doorstop: { gun: ['autocannon'] },
	azimuth: { gun: ['pulse-laser'] },
	zenith: { gun: ['pulse-laser', 'dart-launcher'] },
	picket: { gun: ['pulse-laser'] },
	sledge: { gun: ['torpedo-tube'], turret: ['autocannon-turret'] },
	bailiff: { gun: ['scrambler'], turret: ['tractor-turret', 'laser-turret'] },
	transit: { gun: ['pulse-laser'], turret: ['autocannon-turret'] },
	sextant: { gun: ['phase-cannon', 'anchor-launcher'], turret: ['tractor-turret'] },
	chandler: { gun: ['mass-driver'], turret: ['autocannon-turret', 'flak-turret'] },
	warden: {
		gun: ['heavy-laser', 'interceptor-launcher'],
		turret: ['flak-turret', 'point-defense']
	},
	drover: { turret: ['laser-turret', 'point-defense'] },
	mortar: {
		gun: ['longbow', 'cruise-launcher', 'mass-driver'],
		turret: ['breach-turret', 'point-defense']
	},
	caravan: { turret: ['autocannon-turret', 'point-defense', 'flak-turret'] },
	crucible: {
		gun: ['plasma-cannon', 'furnace-cannon', 'breaker-launcher'],
		turret: [
			'plasma-turret',
			'furnace-turret',
			'flak-turret',
			'point-defense',
			'melter-turret',
			'breach-turret'
		]
	},
	nutcracker: {
		gun: ['mass-driver', 'plasma-cannon'],
		turret: ['plasma-turret', 'flak-turret', 'point-defense']
	},
	truncheon: { gun: ['autocannon', 'pulse-laser'], turret: ['tractor-turret'] },
	bellwether: {
		gun: ['emp-launcher'],
		turret: ['ion-turret', 'repair-turret', 'point-defense']
	},

	threshold: { gun: ['phase-cannon'], turret: ['phase-turret', 'ion-turret'] },
	'late-show': { gun: ['laser'], turret: ['laser-turret'] },
	freelancer: { gun: ['laser'], turret: ['point-defense'] },
	'night-dial': { gun: ['particle-beam'], turret: ['beam-turret', 'ion-turret'] },
	'rock-auger': {
		gun: ['mining-laser', 'lance'],
		turret: ['mining-turret', 'beam-turret', 'flak-turret']
	},
	switchback: { gun: ['pulse-laser'], turret: ['laser-turret'] },
	afterlight: { gun: ['particle-beam'], turret: ['prism-turret', 'laser-turret'] },
	'red-kite': { gun: ['pulse-laser', 'dart-launcher'] },
	'iron-squall': { gun: ['rotary-cannon', 'rocket-pod'], turret: ['autocannon-turret'] },
	piggyback: { turret: ['laser-turret'] },
	'blue-sound': {
		gun: ['lance'],
		turret: ['plasma-turret', 'flak-turret', 'point-defense', 'missile-turret', 'breach-turret']
	},
	'rose-arc': { gun: ['pulse-laser'], turret: ['laser-turret'] },
	reprieve: {
		gun: ['plasma-cannon', 'phase-cannon'],
		turret: ['plasma-turret', 'ion-turret', 'point-defense']
	},
	'sun-streak': { gun: ['pulse-laser'], turret: ['laser-turret'] },
	'last-watch': { gun: ['pulse-laser', 'hornet-pod'], turret: ['laser-turret'] },
	skylark: { gun: ['laser'], turret: ['laser-turret'] },
	'long-exposure': { turret: ['point-defense', 'laser-turret'] },
	cleft: {
		gun: ['lance'],
		turret: ['helix-turret', 'missile-turret', 'point-defense', 'beam-turret', 'phase-turret']
	},
	driftwood: { turret: ['laser-turret'] },
	'dawn-wheel': { gun: ['pulse-laser', 'laser'], turret: ['laser-turret', 'point-defense'] },
	'hall-pass': { gun: ['laser'], turret: ['laser-turret'] },
	'double-lift': {
		gun: ['pulse-laser', 'rocket-pod'],
		turret: ['autocannon-turret', 'point-defense']
	},
	crossjack: {
		gun: ['heavy-laser', 'bomb-rack'],
		turret: ['beam-turret', 'autocannon-turret', 'point-defense']
	},
	turnstone: { gun: ['pulse-laser'], turret: ['laser-turret', 'point-defense'] },
	'brass-tacks': { gun: ['heavy-laser'], turret: ['laser-turret', 'point-defense'] },
	snowline: { gun: ['pulse-laser'], turret: ['beam-turret', 'missile-turret'] },
	lockbox: {
		gun: ['ion-cannon', 'stiletto-launcher'],
		turret: ['beam-turret', 'laser-turret', 'point-defense']
	},
	offcut: { gun: ['tractor-beam'], turret: ['laser-turret'] },
	quill: {
		gun: ['lance'],
		turret: ['beam-turret', 'helix-turret', 'point-defense', 'prism-turret']
	},
	'long-weekend': { gun: ['bomb-rack'], turret: ['laser-turret'] },
	'far-shore': { gun: ['heavy-laser'], turret: ['beam-turret', 'flak-turret'] },
	paperweight: { gun: ['particle-beam', 'dart-launcher'], turret: ['laser-turret'] },
	'long-way-home': {
		gun: ['lance'],
		turret: ['beam-turret', 'prism-turret', 'point-defense', 'laser-turret']
	},
	allotment: { turret: ['point-defense', 'laser-turret'] },
	'lost-property': { gun: ['mining-laser'], turret: ['point-defense', 'laser-turret'] },
	'high-water': { gun: ['laser'], turret: ['laser-turret'] },
	'hazard-pay': { gun: ['mass-driver'], turret: ['autocannon-turret', 'flak-turret'] },
	parcel: { gun: ['laser'], turret: ['laser-turret'] },
	pigeon: { gun: ['missile-launcher'], turret: ['laser-turret'] },
	'field-trip': { gun: ['phase-cannon'], turret: ['phase-turret', 'point-defense'] },
	'milk-run': { gun: ['laser'], turret: ['laser-turret'] },
	'night-mail': { gun: ['pulse-laser'], turret: ['laser-turret'] },
	'slow-goods': { gun: ['pulse-laser'], turret: ['laser-turret', 'point-defense'] },
	kingfisher: { gun: ['pulse-laser', 'rocket-pod'], turret: ['laser-turret', 'point-defense'] },
	bulwark: {
		gun: ['mass-driver', 'heavy-torpedo-tube'],
		turret: ['flak-turret', 'autocannon-turret', 'point-defense', 'breach-turret', 'missile-turret']
	},
	camper: { gun: ['laser'], turret: ['laser-turret'] },
	jawbone: {
		gun: ['furnace-cannon', 'slag-gun', 'breaker-launcher'],
		turret: ['furnace-turret', 'autocannon-turret', 'tractor-turret', 'flak-turret']
	},
	knucklebone: { gun: ['slag-gun'], turret: ['autocannon-turret'] },
	wishbone: { gun: ['autocannon'] },
	hambone: { turret: ['autocannon-turret'] },
	fairwind: { gun: ['mass-driver'], turret: ['autocannon-turret'] },
	evensong: {
		gun: ['lance'],
		turret: ['breach-turret', 'flak-turret', 'point-defense', 'plasma-turret', 'missile-turret']
	},
	'blargh-cube': {
		gun: ['melter', 'tractor-beam'],
		turret: ['tractor-turret', 'melter-turret', 'beam-turret', 'repair-turret']
	},
	'the-orb': {
		gun: ['lance'],
		turret: ['laser-turret', 'beam-turret', 'point-defense', 'tractor-turret']
	},
	chaperone: { gun: ['ion-cannon'], turret: ['ion-turret', 'beam-turret'] },
	'extra-wing': { gun: ['pulse-laser', 'pulse-laser', 'dart-launcher'] },
	'toe-stubber': { gun: ['bomb-rack'] },
	'toe-fighter': { gun: ['laser'] },
	'toe-biter': { gun: ['pulse-laser'] },
	'spring-clean': { gun: ['tractor-beam'], turret: ['tractor-turret', 'laser-turret'] },
	'maiden-voyage': { turret: ['point-defense'] },
	'space-robot': {
		gun: ['plasma-cannon', 'hornet-pod'],
		turret: ['beam-turret', 'point-defense']
	}
};
