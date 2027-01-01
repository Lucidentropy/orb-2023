import type {
	DamageType,
	Outfit,
	OutfitEffects,
	OutfitGroup,
	ShipFlags,
	Weapon
} from '$lib/types/orbitalVelocity';
import { AMMO, WEAPON_AMMO } from './ammo';
import { careerNames } from './careers';
import { weaponFacts } from './codex';
import { FACTIONS } from './factions';
import { LOCK_KINDS, LOCK_NAMES, lockOf } from './jamming';
import { REGIONS } from './regions';
import {
	AFTERBURNER,
	isGunOnMiner,
	JUMP_FUEL,
	MOUNTS,
	OUTFIT_GROUPS,
	OUTFITS,
	ZONE_MAP_REACH
} from './outfits';
import { LICENSES, outfitLicense, outfitTech } from './prices';
import { SHIPS } from './ships';
import { classTag } from './sizeClasses';
import { outfitClass } from './systemClasses';
import { DAMAGE_TYPES, WEAPONS } from './weapons';

type Fact = [string, string];

export interface GuideEntry {
	outfit: Outfit;
	weapon: Weapon | null;
	/** A few words each: where it goes, and what it takes to buy. */
	tags: { label: string; warning?: boolean }[];
	/** What it does, then what it takes to have one. */
	facts: Fact[];
	/** Everything a search looks through, in lower case. */
	words: string;
}

export interface GuideGroup {
	group: OutfitGroup;
	name: string;
	entries: GuideEntry[];
}

const percent = (share: number) => `${Math.round(Math.abs(share) * 100)}%`;
const more = (share: number) => `${percent(share)} ${share < 0 ? 'less' : 'more'}`;
const listed = (names: string[]) => new Intl.ListFormat('en-US').format(names);

/**
 * What each effect of an outfit does, as a label and value. Every effect has an entry, so the type
 * check asks for one when the game gets a new effect.
 */
const EFFECTS: {
	[Key in keyof Required<OutfitEffects>]: (value: NonNullable<OutfitEffects[Key]>) => Fact;
} = {
	afterburner: () => [
		'Afterburner',
		`${AFTERBURNER.speed}× top speed and ${AFTERBURNER.acceleration}× acceleration while Z is held, for ${AFTERBURNER.fuel} fuel a second`
	],
	jumpMass: (share) => ['Counts toward jumps', `Only ${percent(share)} of the ship’s mass`],
	shield: (amount) => ['Shield', `+${amount}`],
	shieldRecharge: (amount) => ['Shield recharge', `+${amount} a second`],
	health: (amount) => ['Hull', `+${amount}`],
	scanMass: () => ['Radar shows', 'How heavy each ship is'],
	scanFaction: () => ['Radar shows', 'Who each ship flies for'],
	scanThreats: () => ['Radar shows', 'Friend or foe'],
	retroThrusters: () => ['Braking', 'S or Down stops the ship without turning around'],
	inertiaDampeners: () => ['Drifting', 'Slows to a stop when the engines are off'],
	inertialess: () => ['Drifting', 'None. The ship moves the way it points'],
	runningJump: () => ['Jumping', 'At any speed'],
	jumpTime: (share) => ['Time to jump', more(share - 1)],
	charts: (jumps) => ['Map', `Fills in ${jumps} ${jumps === 1 ? 'jump' : 'jumps'} out`],
	zoneMaps: (ids) => [
		'Map',
		`Fills in ${ZONE_MAP_REACH} jumps out, in ${listed(ids.map((id) => REGIONS.find((region) => region.id === id)!.name.replace(/^The /, 'the ')))}`
	],
	space: (share) => ['Upgrade space', more(share)],
	cargo: (tons) => ['Hold', `+${tons} t`],
	cloakEscorts: () => ['Cloak covers', 'Your escorts too'],
	fuel: (amount) => [
		'Fuel',
		`+${amount}, enough for ${amount / JUMP_FUEL} more ${amount === JUMP_FUEL ? 'jump' : 'jumps'}`
	],
	passengers: (people) => ['Passengers', `+${people}`],
	fuelRegen: (amount) => ['Fuel gathered', `${amount} a second, and far more near a star`],
	speed: (share) => ['Top speed', more(share)],
	acceleration: (share) => ['Acceleration', more(share)],
	turning: (share) => ['Turning', `${percent(share)} ${share < 0 ? 'slower' : 'faster'}`],
	healthRepair: (amount) => ['Hull repair', `+${amount} a second`],
	autoJump: () => ['Jumping', 'Goes on to the end of your course by itself'],
	fade: () => ['Used with', 'F'],
	probes: () => ['Used with', 'P, near a planet'],
	cloak: ({ fuel, shield, dropsShield, breaksOnHit }) => [
		'Cloak',
		[
			...(fuel ? [`burns ${fuel} fuel a second`] : []),
			...(shield ? [`drains ${percent(shield)} of the shield a second`] : []),
			dropsShield ? 'takes the shield down' : 'leaves the shield up',
			breaksOnHit ? 'ends when hit' : 'holds when hit'
		]
			.join(', ')
			.replace(/^./, (first) => first.toUpperCase())
	],
	seesCloaked: () => ['Shows', 'Cloaked ships'],
	pingPower: (share) => ['Ping strength', more(share)],
	pingRest: (share) => ['Time between pings', more(share - 1)],
	pingOre: () => ['Ping shows', 'Rocks with ore or metals in them'],
	scoop: (reach) => ['Pulls in', `What falls out of rocks, within ${reach} m`],
	gasScoop: (reach) => ['Takes in', `Gas within ${reach} m of the hull`],
	catchesLightning: () => ['Takes', 'Lightning that hits the ship'],
	clearsInterference: (share) => ['Radar static', more(-share)],
	boarding: (share) => ['Capturing ships', `+${Math.round(share * 100)} points`],
	scanCargo: () => ['Shows', 'What a targeted ship carries'],
	scanContraband: () => ['Shows', 'Whether a targeted ship close by carries anything illegal'],
	jam: (jam) => [
		'Jams',
		LOCK_KINDS.filter((kind) => jam[kind])
			.map((kind) => `${LOCK_NAMES[kind]} ${percent(jam[kind]!)}`)
			.join(', ')
	],
	resist: (kinds) => [
		'Resists',
		(Object.entries(kinds) as [DamageType, number][])
			.map(([type, share]) => `${DAMAGE_TYPES[type].name} ${percent(share)}`)
			.join(', ')
	],
	heatRoom: (share) => ['Heat it can hold', more(share)],
	cooling: (share) => ['Cooling', `${percent(share)} faster`],
	heatResist: (share) => ['Heat from hits', more(-share)],
	coolantFlush: (share) => ['Used with', `V, to lose ${percent(share)} of the heat`],
	escapePod: () => ['Used', 'By itself, when the ship is destroyed']
};

/** What an outfit does for the ship it's on, as label and value pairs. */
export function effectFacts({ effects }: Pick<Outfit, 'effects'>): Fact[] {
	return (Object.keys(EFFECTS) as (keyof OutfitEffects)[]).flatMap((key) => {
		const value = effects[key];
		return value ? [(EFFECTS[key] as (value: unknown) => Fact)(value)] : [];
	});
}

/** Puts facts with the same label into one. */
function merged(facts: Fact[]): Fact[] {
	const all = new Map<string, string>();
	for (const [label, value] of facts)
		all.set(label, all.has(label) ? `${all.get(label)}. ${value}` : value);
	return [...all];
}

const NEEDS: Partial<Record<keyof ShipFlags, string>> = {
	canUseRetroThrusters: 'Medium ships that can take them. The largest have them built in'
};

function entryOf(outfit: Outfit): GuideEntry {
	const { name, description, group, mass, price, mount, onlyOn, needs, illegal = [] } = outfit;
	const { careers } = outfit;
	const weapon = outfit.weapon && WEAPONS[outfit.weapon];
	const license = outfitLicense(outfit);
	const ammo = weapon && WEAPON_AMMO[weapon.id];
	const harmless = !!weapon && !weapon.damage.shield && !weapon.damage.hull;
	// The guide shows damage and range as bars.
	const shownElsewhere = ['Damage', 'Range', ...(harmless ? ['Damage type'] : [])];
	const tags = [
		{
			label: mount ? `${MOUNTS[mount]} ${mount === 'secondary' ? 'slot' : 'hardpoint'}` : 'Inside'
		},
		{ label: classTag(outfitClass(outfit)) },
		...(license ? [{ label: LICENSES[license].name, warning: true }] : [])
	];
	const facts: Fact[] = [...effectFacts(outfit)];
	if (weapon)
		facts.push(...weaponFacts(weapon).filter(([label]) => !shownElsewhere.includes(label)));
	if (weapon?.homing) facts.push(['Guided by', LOCK_NAMES[lockOf(weapon)]]);
	if (ammo) facts.push(['Ammunition', `${AMMO[ammo.ammo].name}, ${AMMO[ammo.ammo].price} cr each`]);
	facts.push(
		...(outfit.notSold ? [] : [['Price', `${price.toLocaleString('en-US')} cr`] as Fact]),
		['Space', mass ? `${mass} t` : 'None'],
		['Sold from', outfit.notSold ? 'Nowhere' : `Tech level ${outfitTech(outfit)}`]
	);
	if (onlyOn) facts.push(['Fits', `Only the ${listed(onlyOn.map((id) => SHIPS[id].name))}`]);
	else if (careers) facts.push(['Fits', `Only ${listed(careerNames(careers))} class ships`]);
	else if (needs) facts.push(['Fits', NEEDS[needs] ?? 'Ships built for it']);
	else if (isGunOnMiner('miner', outfit)) facts.push(['Fits', 'Every class but Miner']);
	if (illegal.length) facts.push(['Illegal to', listed(illegal.map((id) => FACTIONS[id].name))]);
	const words = [name, description, OUTFIT_GROUPS[group], ...tags.map(({ label }) => label)];
	return {
		outfit,
		weapon,
		tags,
		facts: merged(facts),
		words: [...words, ...facts.flat()].join(' ').toLowerCase()
	};
}

/** Everything a ship can be fitted with, by group and from cheap to expensive, read from the game's data. */
export const outfitGuide = (): GuideGroup[] =>
	(Object.keys(OUTFIT_GROUPS) as OutfitGroup[])
		.map((group) => ({
			group,
			name: OUTFIT_GROUPS[group],
			entries: Object.values(OUTFITS)
				.filter((outfit) => outfit.group === group && !outfit.secret)
				.sort((a, b) => a.price - b.price)
				.map(entryOf)
		}))
		.filter(({ entries }) => entries.length);
