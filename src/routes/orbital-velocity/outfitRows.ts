import { weaponFacts } from '$lib/data/orbitalVelocity/codex';
import { LOCK_KINDS, LOCK_NAMES } from '$lib/data/orbitalVelocity/jamming';
import { effectFacts } from '$lib/data/orbitalVelocity/outfitGuide';
import { AFTERBURNER, OUTFITS, toughnessOf } from '$lib/data/orbitalVelocity/outfits';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { reachOf, SURVEY } from '$lib/data/orbitalVelocity/survey';
import { DAMAGE_TYPES } from '$lib/data/orbitalVelocity/weapons';
import { mendsOf } from '$lib/orbitalVelocity/combat';
import type {
	DamageType,
	Outfit,
	OutfitEffects,
	SavedShip,
	Weapon,
	WeaponSeeker
} from '$lib/types/orbitalVelocity';
import { amount, gaugesOf, signed, type Reading } from './outfitting';
import { FLUSH_REST } from './shipCondition';
import { BLOCKS, blocksOf, type Gauge } from './ui/Gauges.svelte';

/** One thing about an item, as a line in a list. */
export interface ItemRow {
	label: string;
	value: string;
	bar?: { lit: number; was?: number; of?: number; tone?: string };
	/** Lines for its tooltip. */
	notes?: string[];
	/** Which longer tooltip it has instead, for the screen to fill in. */
	about?: 'sale' | 'size' | 'mass' | 'ammo';
}

type Effect<Key extends keyof OutfitEffects> = NonNullable<OutfitEffects[Key]>;

const percent = (part: number) => `${Math.round(Math.abs(part) * 100)}%`;
const share = (part: number) => `${part < 0 ? '−' : '+'}${percent(part)}`;
const full = (part: number) => ({ lit: blocksOf(Math.abs(part), { most: 1 }) });

/** What the outfit guide says about an effect. */
const said = (effects: OutfitEffects): string[] =>
	effectFacts({ effects }).map(([label, value]) => `${label}: ${value}`);
const inWords = (label: string, value: string) => (): ItemRow[] => [{ label, value }];
/** How far a map reaches, and where. */
const mapped = (effects: OutfitEffects): ItemRow[] =>
	effectFacts({ effects }).map(([, value]) => ({
		label: 'Fills in your map',
		value: value.replace(/^Fills in /, '')
	}));

/** The share of a planet that one probe of a grade scans: everything within its reach, on a ball. */
const scannedBy = (radius: number, grade: number) => (1 - Math.cos(reachOf({ radius }, grade))) / 2;

/** A bar up to the most that anything sold adds, if more than one thing does. */
function upTo(key: keyof OutfitEffects, value: number, tone?: string): ItemRow['bar'] {
	const all = Object.values(OUTFITS).flatMap(({ effects, notSold }) => {
		const one = effects[key];
		return !notSold && typeof one === 'number' && one ? [Math.abs(one)] : [];
	});
	return all.length > 1
		? { lit: blocksOf(Math.abs(value), { most: Math.max(...all) }), tone }
		: undefined;
}

/** Something it adds to one of the ship's own numbers, as what that comes to on this ship. */
const adds =
	(key: keyof OutfitEffects, label: string, otherwise: (value: number) => string, tone?: string) =>
	(value: number, change?: Reading): ItemRow[] => [
		{
			label,
			value: change ? `${signed(change)}${change.unit ? ` ${change.unit}` : ''}` : otherwise(value),
			bar: upTo(key, value, tone),
			notes: change && [`${amount(change.was)} without it, ${amount(change.value)} with it`]
		}
	];
const plus = (value: number) => `+${amount(value)}`;
const each = (value: number) => `+${amount(value)} /s`;

/**
 * The lines for each effect of an outfit. Every effect has an entry, so the type check asks for one
 * when the game gets a new effect. `change` is what it does to the ship's own number, if it has one.
 */
const ROWS: {
	[Key in keyof Required<OutfitEffects>]: (value: Effect<Key>, change?: Reading) => ItemRow[];
} = {
	shield: adds('shield', 'Shield', plus, 'var(--game-shield)'),
	health: adds('health', 'Hull', plus, 'var(--game-hull)'),
	shieldRecharge: adds('shieldRecharge', 'Shield recharge', each, 'var(--game-shield)'),
	healthRepair: adds('healthRepair', 'Hull repair', each, 'var(--game-hull)'),
	resist: (kinds) =>
		(Object.entries(kinds) as [DamageType, number][]).map(([type, part]) => ({
			label: `${DAMAGE_TYPES[type].name} damage taken`,
			value: share(-part),
			bar: full(part),
			notes: ['Your shield and hull both take that much less of it.']
		})),
	speed: adds('speed', 'Top speed', share),
	acceleration: adds('acceleration', 'Acceleration', share),
	turning: adds('turning', 'Turning', share),
	afterburner: () => [
		{
			label: 'Top speed',
			value: `${AFTERBURNER.speed}×`,
			notes: ['Only while you hold Z.']
		},
		{
			label: 'Acceleration',
			value: `${AFTERBURNER.acceleration}×`,
			notes: ['Only while you hold Z.']
		},
		{ label: 'Burns fuel', value: `${AFTERBURNER.fuel} /s`, notes: ['Only while you hold Z.'] },
		{ label: 'Turn on', value: 'Hold Z' }
	],
	retroThrusters: inWords('Braking', 'Without turning around'),
	inertiaDampeners: inWords('Without thrust', 'Slows to a stop'),
	inertialess: inWords('Always flies', 'Where it points'),
	fuel: (value, change) =>
		adds(
			'fuel',
			'Fuel',
			plus
		)(value, change).map((row) => ({
			...row,
			notes: [...(row.notes ?? []), ...said({ fuel: value })]
		})),
	fuelRegen: (value) => [
		{ label: 'Fuel gathered', value: `+${value} /s`, notes: ['Far more near a star.'] }
	],
	jumpMass: (part, change) => [
		...(change
			? [
					{
						label: 'Distance to jump',
						value: `${signed(change)} m`,
						notes: [`${amount(change.was)} m without it, ${amount(change.value)} m with it`]
					}
				]
			: []),
		{
			label: 'Weight when jumping',
			value: share(part - 1),
			bar: full(1 - part),
			notes: said({ jumpMass: part })
		}
	],
	jumpTime: (part) => [{ label: 'Time to jump', value: share(part - 1), bar: full(1 - part) }],
	runningJump: inWords('Jumping', 'At any speed'),
	autoJump: inWords('Autopilot', 'Makes your next jumps'),
	heatRoom: (part) => [{ label: 'Heat it can hold', value: share(part) }],
	cooling: (part) => [{ label: 'Cooling', value: share(part) }],
	heatResist: (part) => [
		{
			label: 'Heat from hits',
			value: share(-part),
			bar: { ...full(part), tone: 'var(--game-heat)' }
		}
	],
	coolantFlush: (part) => [
		{
			label: 'Heat vented',
			value: percent(part),
			bar: { ...full(part), tone: 'var(--game-heat)' }
		},
		{ label: 'Vent heat', value: 'Press V' },
		{ label: 'Ready again after', value: `${FLUSH_REST} s` }
	],
	jam: (jam) =>
		LOCK_KINDS.filter((kind) => jam[kind]).map((kind) => ({
			label: `Jams ${kind} missiles`,
			value: percent(jam[kind]!),
			bar: full(jam[kind]!),
			notes: [
				`How strongly it throws off ${LOCK_NAMES[kind].toLowerCase()} missiles that are after you.`
			]
		})),
	cloak: ({ fuel, shield, fade, dropsShield, breaksOnHit }) => [
		...(fuel ? [{ label: 'Burns fuel', value: `${fuel} /s`, notes: ['While it’s on.'] }] : []),
		...(shield
			? [{ label: 'Drains shield', value: `${percent(shield)} /s`, notes: ['While it’s on.'] }]
			: []),
		{ label: 'Time to vanish', value: `${fade} s` },
		{ label: 'Shield while hidden', value: dropsShield ? 'Down' : 'Up' },
		{ label: 'If you’re hit', value: breaksOnHit ? 'It turns off' : 'It stays on' },
		{ label: 'Turn on', value: 'Press F' }
	],
	cloakEscorts: inWords('Cloak covers', 'Your escorts too'),
	fade: inWords('Vanish for a moment', 'Press F'),
	seesCloaked: inWords('Lets you see', 'Cloaked ships'),
	scanMass: inWords('Radar shows', 'How heavy ships are'),
	scanFaction: inWords('Radar shows', 'Who ships fly for'),
	scanThreats: inWords('Radar shows', 'Friend or foe'),
	scanCargo: inWords('Shows a target’s', 'Cargo'),
	scanContraband: inWords('Shows a target’s', 'Illegal cargo'),
	pingPower: (part) => [{ label: 'Radar ping strength', value: share(part) }],
	pingRest: (part) => [
		{ label: 'Wait between pings', value: share(part - 1), bar: full(1 - part) }
	],
	pingOre: inWords('Radar ping shows', 'Rocks with ore'),
	clearsInterference: (part) => [
		{ label: 'Static on radar', value: share(-part), bar: full(part) }
	],
	charts: (jumps) => mapped({ charts: jumps }),
	zoneMaps: (ids) => mapped({ zoneMaps: ids }),
	probes: (grade) => [
		{
			label: 'Scanner grade',
			value: `${grade} of ${SURVEY.reachLarge.length}`,
			bar: { lit: grade, of: SURVEY.reachLarge.length }
		},
		...SURVEY.radii.map((radius, at) => {
			const part = scannedBy(radius, grade);
			return {
				label: at ? 'Scans the largest' : 'Scans small planets',
				value: `${percent(part)} a probe`,
				bar: full(part),
				notes: [
					`How much of ${at ? 'the largest planets' : 'a small planet'} one probe scans. A survey takes ${percent(SURVEY.cover)}.`
				]
			};
		}),
		{ label: 'Launch probes', value: 'Press P' }
	],
	scoop: (reach) => [
		{
			label: 'Pulls in ore from',
			value: `${reach} m`,
			bar: upTo('scoop', reach),
			notes: said({ scoop: reach })
		}
	],
	gasScoop: (reach) => [
		{
			label: 'Takes in gas from',
			value: `${reach} m`,
			bar: upTo('gasScoop', reach),
			notes: said({ gasScoop: reach })
		}
	],
	catchesLightning: inWords('Takes', 'Lightning that hits the ship'),
	boarding: (part) => [
		{ label: 'Chance to capture ships', value: `+${Math.round(part * 100)} points` }
	],
	cargo: (tons) => [{ label: 'Cargo', value: `+${tons} t` }],
	space: (part, change) => [
		{
			label: 'Free space',
			value: change ? `${signed(change)} t` : share(part),
			about: 'mass'
		}
	],
	passengers: adds('passengers', 'Passengers', plus),
	escapePod: inWords('If you’re destroyed', 'You get away')
};

/** What it does, line by line, given what it changes about the ship's own numbers. */
export function effectRows({ effects }: Pick<Outfit, 'effects'>, changes: Reading[]): ItemRow[] {
	return (Object.keys(ROWS) as (keyof OutfitEffects)[]).flatMap((key) => {
		const value = effects[key];
		const row = ROWS[key] as (value: unknown, change?: Reading) => ItemRow[];
		return value
			? row(
					value,
					changes.find(({ by }) => by === key)
				)
			: [];
	});
}

/** The changes that an outfit only makes by what it weighs. */
export const sideEffects = ({ effects }: Pick<Outfit, 'effects'>, changes: Reading[]): Reading[] =>
	changes.filter(({ by }) => !by || !effects[by]);

const bySelf = ['Damage', 'Damage type', 'Range', 'Reload', 'Fires', 'Fired with', 'Follows'];

/** What a hit that mends gives this ship. */
function mendRows(weapon: Weapon, ship: SavedShip): ItemRow[] {
	const { health } = toughnessOf(ship);
	const { shield = 0, hull = 0 } =
		mendsOf(weapon, health, SHIPS[ship.shipClass].stats.length) ?? {};
	const row = (label: string, value: number): ItemRow[] =>
		value ? [{ label, value: `${amount(Math.round(value))} a hit` }] : [];
	if (!weapon.repairs) return [...row('Shield mended', shield), ...row('Hull mended', hull)];
	return [
		{
			label: 'Each bot mends',
			value: `${amount(Math.round(hull))} hull`,
			notes: [`Your ship’s hull is ${amount(health)}.`]
		}
	];
}

const SOLD = Object.values(SHIPS)
	.filter(({ special, notSold }) => !special && !notSold)
	.sort((a, b) => a.stats.length - b.stats.length);

/** What a guided weapon goes after, with the ships it can't follow in its tooltip. */
function seekRow({ ships, shots, smallest, largest = Infinity }: WeaponSeeker): ItemRow {
	const label = 'Homes in on';
	if (!ships) return { label, value: 'Incoming missiles' };
	const able = SOLD.filter(({ stats }) => stats.length >= smallest && stats.length <= largest);
	const [least, most] = [able[0], able.at(-1)!];
	const limits = [
		...(least === SOLD[0] ? [] : [`It can’t follow ships smaller than the ${least.name}.`]),
		...(most === SOLD.at(-1) ? [] : [`It can’t follow ships bigger than the ${most.name}.`])
	];
	return {
		label,
		value: shots ? 'Incoming missiles, then your target' : 'Your target',
		notes: [
			'Without a target, it goes after the closest hostile ship ahead of it.',
			...(limits.length ? limits : ['It can follow ships of any size.'])
		]
	};
}

/** Clearer names for some of a weapon's facts, where they stand on their own. */
const CLEARER: Record<string, string> = {
	Speed: 'Shot speed',
	Turning: 'Shots turn',
	Blast: 'Blast reaches',
	Salvo: 'Fires in bursts of',
	Covers: 'Can aim across',
	'Goes through': 'After going through'
};

/** What a weapon that harms nothing is for, if it doesn't mend. */
function useRow({ tractor, pullsShips, salvage }: Weapon): ItemRow | null {
	if (salvage) return { label: 'Cuts up', value: 'Wrecks' };
	if (tractor) return { label: 'Pulls in', value: pullsShips ? 'Ships' : 'Crates' };
	return null;
}

/** What defines a weapon on this ship, next to the one it would replace. */
export function weaponRows(
	weapon: Weapon,
	ship: SavedShip,
	old: { name: string; weapon: Weapon } | null
): ItemRow[] {
	const facts = weaponFacts(weapon);
	const fires = facts.filter(([label]) => ['Fires', 'Fired with'].includes(label));
	const notes = fires.map(([label, value]) => `${label}: ${value}`);
	const less = (label: string, value: string) => {
		if (label === 'Goes through') return `${Math.round(weapon.pierce! * 100)}% damage`;
		if (label === 'Salvo') return value.split(',')[0];
		if (label === 'Aims at' && weapon.mends) return 'Ships on your side';
		if (label === 'Ships without power') return 'No hull damage';
		return value[0].toUpperCase() + value.slice(1);
	};
	const more: ItemRow[] = facts
		.filter(([label]) => !bySelf.includes(label) && !(label === 'Aims at' && weapon.tractor))
		.map(([label, value]) => ({
			label: CLEARER[label] ?? label,
			value: less(label, value)
		}));
	if (weapon.seeker) more.push(seekRow(weapon.seeker));
	const mends = mendRows(weapon, ship);
	const use = useRow(weapon);
	if (weapon.repairs) return [...mends, { label: 'Reload', value: `${weapon.reload} s` }, ...more];
	const { name, description } = DAMAGE_TYPES[weapon.type];
	const gauge = (one: Gauge, about: string[] = []): ItemRow => {
		const { label, value, unit = '', was, tone } = one;
		return {
			label,
			value: `${amount(value)}${unit}`,
			bar: { lit: blocksOf(value, one), was: was === undefined ? was : blocksOf(was, one), tone },
			notes: [
				...about,
				...(old && was !== undefined && was !== value
					? [`Your ${old.name.toLowerCase()} has ${amount(was)}${unit}.`]
					: [])
			]
		};
	};
	const { damage, pellets, reload } = weapon;
	const [shield, hull, range] = gaugesOf(weapon, old?.weapon ?? null);
	const perHit = (value: number) => [`${amount(value)} for each ${pellets ? 'pellet' : 'hit'}.`];
	return [
		...(damage.shield || damage.hull
			? [
					gauge(shield, perHit(damage.shield)),
					gauge(hull, perHit(damage.hull)),
					{ label: 'Damage type', value: name, notes: [description, ...notes] }
				]
			: mends.length
				? mends
				: [...(use ? [use] : []), { label: 'Damage', value: 'None', notes }]),
		{ label: 'Reload', value: `${reload} s` },
		gauge(range),
		...more
	];
}

/** How much of the ship's upgrade space something takes, in blocks. */
export const massBar = (tons: number, space: number) =>
	tons ? { lit: blocksOf(tons, { most: space }), of: BLOCKS } : undefined;
