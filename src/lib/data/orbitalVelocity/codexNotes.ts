import {
	CORRODES,
	DISRUPTED,
	LEAKS,
	MOST_SLOW,
	ON_HULL,
	SHIELDED
} from '$lib/orbitalVelocity/combat';
import { MOST_PULL } from '$lib/orbitalVelocity/gravity';
import { heatIn } from '$lib/orbitalVelocity/heat';
import type {
	AilmentKind,
	AsteroidMaterial,
	BehaviorClass,
	CargoGroupId,
	CrewId,
	DamageType,
	Faction,
	FactionId,
	GoodId,
	MapRegion,
	Outfit,
	OutfitEffects,
	PriceLevel,
	ShipClass,
	StationClassId,
	SystemObject,
	Weapon
} from '$lib/types/orbitalVelocity';
import { AILMENTS, HAZARDS } from './ailments';
import { AMMO, ammoOf } from './ammo';
import { ROCK_KINDS } from './asteroids';
import { CAREERS, careerShips, type Career } from './careers';
import { CARGO_GROUPS } from './cargoGroups';
import { RARE } from './rareGoods';
import type { CodexNotes } from './codexTypes';
import { bonusText, CREW, SEASONED } from './crew';
import { FACTIONS } from './factions';
import {
	formatCredits,
	GOOD_IDS,
	GOODS,
	isContraband,
	MARKET,
	onlyBought,
	REGION_GOODS,
	STATION_GOODS
} from './goods';
import { AID } from './helpers';
import { LOCK_KINDS, LOCK_NAMES, lockOf } from './jamming';
import { ALLY_SHARE, ENEMY_SHARE, LAW, RANKS, RELATIONS, SALARY_CAP } from './law';
import { LODE, LODES } from './mining';
import { AFTERBURNER, JUMP_FUEL, OUTFITS, ZONE_MAP_REACH } from './outfits';
import { isBlackHole, isSun } from './phenomena';
import { growthOf } from './planets';
import { LICENSES, outfitLicense } from './prices';
import { REGIONS } from './regions';
import { POD_INTERNALS, WRECKED_INTERNALS } from './shipLoss';
import { SHIPS } from './ships';
import { classLabel, sizeClassOf } from './sizeClasses';
import { sizeNotes } from './sizeNotes';
import { richnessOf, scoopRate } from './stars';
import { STATIONS } from './stations';
import { canSurvey, PLANET_CLASSES, SURVEY, surveyPay } from './survey';
import { temperamentIn } from './temperaments';
import { WEAPONS } from './weapons';

const amount = (value: number) => value.toLocaleString('en-US');

const edgeOf = ({ edge, edgeBuilt }: Career) => (edgeBuilt ? edge : undefined);

/** What a ship's size and class mean for whoever flies it. */
export function shipNotes(ship: ShipClass): CodexNotes[] {
	const size = { title: classLabel(sizeClassOf(ship)), ...sizeNotes(ship) };
	const career = CAREERS.find(({ id }) => id === ship.career);
	if (!career) return [size];
	return [
		size,
		{
			title: `${career.name} class`,
			career: career.id,
			text: `${career.about}. ${career.plays}`,
			edge: edgeOf(career)
		}
	];
}

/** What the best ship of a class has the most of, by the label of the stat. */
const LEADS: Record<string, (name: string, most: string) => string> = {
	Haul: (name, most) => `The ${name} brings home the most, ${most} t.`,
	Cargo: (name, most) => `The ${name} holds the most, ${most} t.`,
	Seats: (name, most) => `The ${name} has the most seats, ${most}.`,
	Jumps: (name, most) => `The ${name} goes the furthest, ${most} jumps on a full tank.`,
	Speed: (name, most) => `The ${name} is the fastest, at ${most} m/s.`,
	Turrets: (name, most) => `The ${name} has the most turrets, ${most}.`
};

/** What a class of ships has to offer, from the ships in it that are for sale. */
export function classNotes(career: Career): CodexNotes[] {
	const ships = careerShips(career).filter(({ special, notSold }) => !special && !notSold);
	const notes: CodexNotes = { edge: edgeOf(career) };
	if (ships.length) {
		const [main] = career.stats;
		const best = ships.reduce((a, b) => (main.value(b) > main.value(a) ? b : a));
		const cheapest = ships.reduce((a, b) => (b.specs.price < a.specs.price ? b : a));
		notes.good = [LEADS[main.label]?.(best.name, amount(main.value(best)))].filter(
			(line) => !!line
		);
		notes.bad = [
			ships.length > 1
				? `The cheapest one, the ${cheapest.name}, costs ${formatCredits(cheapest.specs.price)}.`
				: `The ${cheapest.name} is the only one for sale, and costs ${formatCredits(cheapest.specs.price)}.`
		];
	}
	return notes.edge || notes.good ? [notes] : [];
}

const percent = (share: number) => `${Math.round(Math.abs(share) * 1000) / 10}%`;
const tenths = (value: number) => Math.round(value * 10) / 10;
const times = (value: number) => (tenths(value) === 2 ? 'twice' : `${tenths(value)} times`);
const signed = (value: number) => `${value}`.replace('-', '−');
const listed = (names: string[]) => new Intl.ListFormat('en-US').format(names);
const goodsNamed = (ids: GoodId[]) => listed(ids.map((id) => GOODS[id].name));
const factionsNamed = (ids: FactionId[]) => listed(ids.map((id) => FACTIONS[id].name));

interface Lines {
	good: string[];
	bad: string[];
}
const asNotes = (...all: Partial<Lines>[]): CodexNotes[] => {
	const good = all.flatMap((lines) => lines.good ?? []);
	const bad = all.flatMap((lines) => lines.bad ?? []);
	return good.length || bad.length ? [{ good, bad }] : [];
};

/** How many times as much a weapon does to one as to the other before it's worth a line, and before the other one hardly feels it. */
const STRONGER = 1.5;
const FAR_STRONGER = 3.2;

/** What the shots of a weapon are good at and bad at. */
function shotLines(weapon: Weapon): Lines {
	const good: string[] = [];
	const bad: string[] = [];
	const { damage, effect, burn, falloff, mends, stall, bypass, strain, breach } = weapon;
	const { shield, hull } = damage;
	if (shield && hull) {
		const [strong, weak, least] =
			shield > hull ? ['shields', 'hulls', hull] : ['hulls', 'shields', shield];
		const ratio = Math.max(shield, hull) / least;
		if (ratio >= STRONGER) good.push(`Does ${times(ratio)} as much to ${strong} as to ${weak}.`);
		if (ratio >= FAR_STRONGER) bad.push(`Weak against ${weak}. A hit takes off ${least}.`);
	}
	if (weapon.rocks) good.push(`Does ${weapon.rocks} times as much to rocks as to hulls.`);
	if (mends) good.push(`Each hit mends ${mends.shield} shield and ${mends.hull} hull.`);
	if (weapon.repairs)
		good.push(`Each one mends up to ${percent(weapon.repairs)} of a ship’s hull.`);
	if (weapon.homing) {
		good.push('Steers for its target.');
		bad.push(
			`A jammer against ${LOCK_NAMES[lockOf(weapon)].toLowerCase()} weapons can shake it off.`
		);
	}
	if ((weapon.durability ?? 1) > 1) good.push(`Takes ${weapon.durability} hits to shoot down.`);
	if (weapon.splits)
		good.push(`Breaks up into ${weapon.splits.count} smaller ones close to its target.`);
	if (effect) {
		const { name, does } = AILMENTS[effect.kind];
		const by =
			effect.kind === 'slow' && effect.seconds ? ` by ${percent(effect.strength ?? 1)}` : '';
		good.push(
			`${name}: ${does[0].toLowerCase()}${does.slice(1)}${by}${effect.seconds ? `, for ${effect.seconds} s` : ', more with every hit'}.`
		);
	}
	if (weapon.salvage)
		good.push(
			`Lets you target wrecks, and cuts ${Math.round((weapon.salvage.tons / weapon.reload) * 10) / 10} t a second off one.`,
			`Equipment inside a wreck has a ${percent(weapon.salvage.care)} chance to come out in one piece.`
		);
	if (weapon.pullsShips) good.push('Pulls in ships that are hostile or without power.');
	else if (weapon.tractor) good.push('Pulls in the crate you’ve targeted.');
	if (weapon.heat) good.push('Heats up the ship it hits.');
	if (burn)
		good.push(`Sets a bare hull on fire, for ${burn.hull} more damage over ${burn.seconds} s.`);
	if (stall) good.push(`A hit keeps a shield from recharging for ${stall} s.`);
	if (bypass) good.push(`${percent(bypass)} of its hull damage goes right through a shield.`);
	if (strain) good.push(`Heats up shield zones ${strain} times as fast as other weapons.`);
	if (breach) good.push(`Does ${breach} times the hull damage through a broken shield zone.`);
	if (weapon.pierce)
		good.push(
			`Goes through what it hits, with ${percent(weapon.pierce)} of its damage left each time.`
		);
	if (falloff) {
		const [near, far] = falloff;
		const [best, worst] =
			near > far
				? ['up close', 'at the end of its reach']
				: ['at the end of its reach', 'up close'];
		good.push(`Does ${Math.max(near, far)} times its damage ${best}.`);
		bad.push(`Does only ${percent(Math.min(near, far))} of its damage ${worst}.`);
	}
	if (weapon.sparesWrecks)
		good.push('Never breaks up a ship that has lost its power, so you can board it.');
	if (weapon.ricochet)
		bad.push(`Glances off shields, which take only ${percent(weapon.ricochet)} of its damage.`);
	return { good, bad };
}

/** What it takes to have an outfit, whatever it does. */
function costLines(outfit: Outfit): Lines {
	const { mass, illegal } = outfit;
	const license = outfitLicense(outfit);
	const bad: string[] = [];
	if (mass) bad.push(`Takes up ${mass} t of upgrade space.`);
	if (license) bad.push(`You need the ${LICENSES[license].name} to buy it.`);
	if (illegal?.length) {
		const least = Math.min(...illegal.map((id) => FACTIONS[id].law.leastFine * 2));
		bad.push(
			`It’s illegal in some places. A patrol that finds it fines you ${formatCredits(least)} or more.`
		);
	}
	return { good: [], bad };
}

export function weaponNotes(outfit: Outfit, weapon: Weapon): CodexNotes[] {
	const { turret, auto } = weapon;
	const ammo = ammoOf(weapon);
	const good: string[] = [];
	const bad: string[] = [];
	if (turret || auto) good.push('Aims and fires by itself.');
	if (turret?.intercepts) good.push('Shoots down missiles and torpedoes.');
	if (turret?.targets) bad.push(`Only aims at ${turret.targets}.`);
	if (ammo) bad.push(`Each shot costs ${formatCredits(AMMO[ammo].price)}.`);
	else good.push('Needs no ammunition.');
	return asNotes(shotLines(weapon), { good, bad }, costLines(outfit));
}

export const ammoNotes = (weapon: Weapon | undefined): CodexNotes[] =>
	weapon ? asNotes(shotLines(weapon)) : [];

const middle = (values: number[]) =>
	values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];

/** What a kind of damage is good against, going by the weapons on sale that do it. */
export function damageNotes(type: DamageType): CodexNotes[] {
	const sold = Object.values(OUTFITS).filter(({ notSold }) => !notSold);
	const weapons = sold.flatMap(({ weapon }) => {
		const one = weapon && WEAPONS[weapon];
		return one && one.type === type && one.damage.shield && one.damage.hull ? [one] : [];
	});
	const good: string[] = [];
	const bad: string[] = [];
	if (weapons.length) {
		const ratio = middle(weapons.map(({ damage }) => damage.hull / damage.shield));
		if (ratio >= STRONGER)
			good.push(`Its weapons do about ${times(ratio)} as much to hulls as to shields.`);
		else if (1 / ratio >= STRONGER)
			good.push(`Its weapons do about ${times(1 / ratio)} as much to shields as to hulls.`);
		else good.push('Its weapons do about as much to shields as to hulls.');
		if (ratio >= FAR_STRONGER) bad.push('Weak against shields.');
		if (1 / ratio >= FAR_STRONGER) bad.push('Weak against hulls.');
		const stall = Math.max(...weapons.map((weapon) => weapon.stall ?? 0));
		if (stall) good.push(`Keeps shields from recharging, for up to ${stall} s a hit.`);
	}
	const heat = heatIn({ type, damage: { shield: 1, hull: 1 } });
	if (heat) good.push(`Heats up the ship it hits, by ${heat} for each point of damage.`);
	else bad.push('Doesn’t heat up the ship it hits.');
	for (const { name, effects } of sold) {
		const share = effects.resist?.[type];
		if (share) bad.push(`A ship with ${name} shrugs off ${percent(share)} of it.`);
	}
	return asNotes({ good, bad });
}

const AILING: Record<AilmentKind, string> = {
	emp: 'None of your weapons fire.',
	slow: `Takes up to ${percent(MOST_SLOW)} off your thrust and top speed.`,
	interdict: 'You can’t jump.',
	scramble: 'Throws off your aim and your instruments.',
	corrode: `Eats ${percent(CORRODES)} of your hull a second.`,
	leak: `You lose ${percent(LEAKS.fuel / JUMP_FUEL)} of a jump’s fuel a second, and ${percent(LEAKS.drive)} of your thrust and top speed.`,
	disrupt: `Hits take up to ${percent(DISRUPTED)} more off your shield.`
};

/** What an effect does to a pilot's ship, and what helps against it. */
export function effectNotes(kind: AilmentKind): CodexNotes[] {
	const longest = Math.max(
		0,
		...Object.values(OUTFITS).flatMap(({ weapon, notSold }) => {
			const effect = weapon && !notSold && WEAPONS[weapon].effect;
			return effect && effect.kind === kind ? [effect.seconds] : [];
		})
	);
	const good: string[] = [];
	if (ON_HULL.includes(kind)) good.push('Can’t get to you while your shield holds.');
	else if (kind !== 'disrupt')
		good.push(`Lasts only ${percent(SHIELDED)} as long if your shield takes the hit.`);
	if (kind === 'slow') good.push('A heavy ship hardly feels a tractor beam.');
	return asNotes({
		good,
		bad: [AILING[kind], ...(longest ? [`Lasts up to ${longest} s after a hit.`] : [])]
	});
}

const gain = (share: number, what: string): Partial<Lines> =>
	share > 0
		? { good: [`${percent(share)} more ${what}.`] }
		: { bad: [`${percent(share)} less ${what}.`] };
const adds = (amount: number, what: string): Partial<Lines> =>
	amount > 0 ? { good: [`Adds ${amount} ${what}.`] } : { bad: [`Takes away ${-amount} ${what}.`] };
const does = (...good: string[]): Partial<Lines> => ({ good });

/** What each effect of a ship system means for the ship it's on. */
const SYSTEMS_DO: {
	[Key in keyof Required<OutfitEffects>]: (
		value: NonNullable<OutfitEffects[Key]>
	) => Partial<Lines>;
} = {
	afterburner: () => ({
		good: [
			`${AFTERBURNER.speed} times the top speed and ${AFTERBURNER.acceleration} times the acceleration while it burns.`
		],
		bad: [`Burns ${percent(AFTERBURNER.fuel / JUMP_FUEL)} of a jump’s fuel a second.`]
	}),
	jumpMass: (share) =>
		does(`You can jump closer to planets, as only ${percent(share)} of your ship’s mass counts.`),
	shield: (amount) => adds(amount, 'to your shield'),
	shieldRecharge: (amount) => adds(amount, 'a second to how fast your shield recharges'),
	health: (amount) => adds(amount, 'to your hull'),
	scanMass: () => does('Your pings show how heavy each ship is.'),
	scanFaction: () => does('Your pings show who each ship flies for.'),
	scanThreats: () => does('Your radar shows which ships are friends, neutral or hostile.'),
	retroThrusters: () => does('Brakes without turning the ship around.'),
	inertiaDampeners: () => does('Slows the ship to a stop when the engines are off.'),
	inertialess: () => does('The ship always moves the way it points, and never drifts.'),
	runningJump: () => does('You can jump at any speed, without stopping first.'),
	jumpTime: (share) =>
		share < 1
			? does(`Jumps take ${percent(1 - share)} less time.`)
			: { bad: [`Jumps take ${percent(share - 1)} more time.`] },
	charts: (jumps) => does(`Fills in the map ${jumps} jumps out from wherever you are.`),
	zoneMaps: (ids) => ({
		good: [`Fills in the map ${ZONE_MAP_REACH} jumps out.`],
		bad: [
			`Only works in ${listed(ids.flatMap((id) => REGIONS.find((region) => region.id === id)?.name.replace(/^The /, 'the ') ?? []))}.`
		]
	}),
	space: (share) => gain(share, 'upgrade space'),
	cargo: (tons) => adds(tons, 't to your hold'),
	cloakEscorts: () => does('Your cloak hides your escorts too.'),
	fuel: (amount) =>
		does(
			`Holds enough fuel for ${tenths(amount / JUMP_FUEL)} more ${amount === JUMP_FUEL ? 'jump' : 'jumps'}.`
		),
	passengers: (people) => adds(people, 'seats for passengers'),
	fuelRegen: (amount) =>
		does(
			`Gathers a jump’s worth of fuel in ${Math.round(JUMP_FUEL / amount)} s, or in ${Math.round(JUMP_FUEL / amount / scoopRate(1))} s over an ordinary star.`
		),
	speed: (share) => gain(share, 'top speed'),
	acceleration: (share) => gain(share, 'acceleration'),
	turning: (share) =>
		share > 0
			? does(`Turns ${percent(share)} faster.`)
			: { bad: [`Turns ${percent(share)} slower.`] },
	healthRepair: (amount) => does(`Mends ${amount} hull a second.`),
	clickToFly: () => does('Click in space and the ship flies there by itself.'),
	autoJump: () => does('Makes every jump after the first on your course by itself.'),
	fade: () => does('Anyone after you loses track of you when you use it.'),
	probes: (grade) => {
		const [basic] = SURVEY.reachLarge;
		const reach = SURVEY.reachLarge[grade - 1];
		const pay = Object.values(PLANET_CLASSES).map((kind) => kind.pay);
		return does(
			`Lets you survey planets, which pays ${amount(Math.min(...pay))} to ${formatCredits(Math.max(...pay))} the first time.`,
			...(reach > basic
				? [`Each probe reaches ${percent(reach / basic - 1)} further on big planets.`]
				: [])
		);
	},
	cloak: ({ fuel, shield, dropsShield, breaksOnHit }) => ({
		good: [
			'Hides your ship.',
			...(dropsShield ? [] : ['Your shield stays up while it’s on.']),
			...(breaksOnHit ? [] : ['A hit doesn’t end it.'])
		],
		bad: [
			...(fuel ? [`Burns ${percent(fuel / JUMP_FUEL)} of a jump’s fuel a second.`] : []),
			...(shield ? [`Drains ${percent(shield)} of your shield a second.`] : []),
			...(dropsShield ? ['Your shield is down while it’s on.'] : []),
			...(breaksOnHit ? ['A hit ends it.'] : [])
		]
	}),
	seesCloaked: () => does('Shows you cloaked ships.'),
	pingPower: (share) => does(`Your pings are ${percent(share)} stronger.`),
	pingRest: (share) => does(`You wait ${percent(1 - share)} less between pings.`),
	pingOre: () => does('Your pings mark the rocks that have something in them.'),
	scoop: (reach) => does(`Pulls in what falls out of the rocks you break, from ${reach} m away.`),
	fishing: () => does('Lets you fish in space.'),
	clearsInterference: (share) => does(`Takes away ${percent(share)} of the static on your radar.`),
	boarding: (share) =>
		does(`Adds ${Math.round(share * 100)} points to your chance of capturing a ship.`),
	scanCargo: () => does('Shows what a targeted ship is carrying.'),
	scanContraband: () => does('Shows whether a targeted ship close by carries anything illegal.'),
	jam: (jam) =>
		does(
			...LOCK_KINDS.filter((kind) => jam[kind]).map(
				(kind) =>
					`Jams ${LOCK_NAMES[kind].toLowerCase()} weapons at ${percent(jam[kind]!)} strength.`
			)
		),
	resist: (kinds) =>
		does(
			...(Object.entries(kinds) as [DamageType, number][]).map(
				([type, share]) =>
					`${percent(share)} less damage from ${type === 'emp' ? 'EMP' : type} weapons.`
			)
		),
	heatRoom: (share) => does(`Your ship can hold ${percent(share)} more heat.`),
	cooling: (share) => does(`Your ship cools ${percent(share)} faster.`),
	heatResist: (share) => does(`Hits heat up your ship ${percent(share)} less.`),
	coolantFlush: (share) => does(`Gets rid of ${percent(share)} of your ship’s heat at once.`),
	escapePod: () =>
		does(
			`If you lose the ship, its insides come back working at ${percent(POD_INTERNALS)} instead of ${percent(WRECKED_INTERNALS)}.`
		)
};

export const systemNotes = (outfit: Outfit): CodexNotes[] =>
	asNotes(
		...(Object.keys(SYSTEMS_DO) as (keyof OutfitEffects)[]).flatMap((key) => {
			const value = outfit.effects[key];
			return value ? [(SYSTEMS_DO[key] as (value: unknown) => Partial<Lines>)(value)] : [];
		}),
		costLines(outfit)
	);

const contrabandOf = (id: FactionId) => GOOD_IDS.filter((good) => isContraband(good, id));

/** What a faction does for a pilot it likes, and to one it doesn't. */
export function factionNotes({ id, law }: Faction): CodexNotes[] {
	const { allies, enemies } = RELATIONS[id];
	const { start, hostile, hunted, fine, leastFine, penalties, skill, jam } = law;
	const good: string[] = [];
	const bad: string[] = [];
	if (id === 'pirates') {
		good.push(`Leave you alone from ${LAW.pirateFriend} standing with them.`);
		good.push(
			`What you do against them counts for ${percent(ENEMY_SHARE)} as much in your favor with ${factionsNamed(enemies)}.`
		);
		bad.push('Attack you without a reason, wherever they turn up.');
	} else {
		const first = RANKS[0];
		const last = RANKS.at(-1)!;
		const illegal = contrabandOf(id);
		good.push(
			`Takes ${percent(first.discount)} off ships and equipment from ${first.from} standing, and ${percent(last.discount)} from ${last.from}.`
		);
		good.push(
			`Pays you up to ${formatCredits(last.salary)} a day, while you have less than ${formatCredits(SALARY_CAP)}.`
		);
		if (allies.length)
			good.push(`Its allies like you ${percent(ALLY_SHARE)} as much for what you do for it.`);
		if (enemies.length)
			bad.push(`Its enemies hold ${percent(ENEMY_SHARE)} of what you do for it against you.`);
		bad.push(
			`Turns you away from its ports and shoots at you at ${signed(hostile)} standing, and hunts you at ${signed(hunted)}.`
		);
		bad.push(
			`Destroying one of its ships costs you ${-penalties.destroyed} standing, and capturing one ${-penalties.captured}.`
		);
		if (illegal.length)
			bad.push(
				`Fines you for ${goodsNamed(illegal)}: ${percent(fine)} of their worth, and ${formatCredits(leastFine)} at least.`
			);
	}
	if (start < 0) bad.push(`You start out at ${signed(start)} standing.`);
	const whose = id === 'pirates' ? 'Their' : 'Its';
	if (skill > 1)
		bad.push(`${whose} pilots speed up and turn ${percent(skill - 1)} quicker than most.`);
	if (skill < 1)
		good.push(`${whose} pilots speed up and turn ${percent(1 - skill)} slower than most.`);
	const jams = LOCK_KINDS.filter((kind) => jam[kind]);
	if (jams.length)
		bad.push(
			`Its warships jam ${listed(jams.map((kind) => LOCK_NAMES[kind].toLowerCase()))} weapons, at ${percent(jam[jams[0]]!)} strength.`
		);
	return asNotes({ good, bad });
}

const atLevel = (levels: Partial<Record<GoodId, PriceLevel>>, level: PriceLevel) =>
	(Object.keys(levels) as GoodId[]).filter((id) => levels[id] === level);

function tradeLines(levels: Partial<Record<GoodId, PriceLevel>>, who: string): string[] {
	const low = atLevel(levels, 'low');
	const high = atLevel(levels, 'high');
	return [
		...(low.length
			? [`${who} sell ${goodsNamed(low)} for ${percent(1 - MARKET.levels.low)} less than usual.`]
			: []),
		...(high.length
			? [`${who} pay ${percent(MARKET.levels.high - 1)} more than usual for ${goodsNamed(high)}.`]
			: [])
	];
}

export function regionNotes({ kind, faction, hostile, raided, systems }: MapRegion): CodexNotes[] {
	const illegal = faction && faction !== 'pirates' ? contrabandOf(faction) : [];
	return asNotes({
		good: [
			...(raided
				? [`Pirate raids only reach ${raided.length} of its ${systems.length} systems.`]
				: []),
			...tradeLines(REGION_GOODS[kind], 'Many of its ports')
		],
		bad: [
			...(hostile
				? [
						`Pirates come for you on sight here, ${times(hostile.ambush / LAW.piracy)} as often as elsewhere.`
					]
				: []),
			...(illegal.length ? [`Its patrols fine you for ${goodsNamed(illegal)}.`] : [])
		]
	});
}

export function crewNotes(id: CrewId): CodexNotes[] {
	return asNotes({
		good: [
			`When they join: ${bonusText(id, 0)}.`,
			`After ${SEASONED} days in a seat: ${bonusText(id, SEASONED)}.`,
			...(CREW[id].truce ? ['Pirates leave you alone while they’re aboard.'] : [])
		],
		bad: ['Only helps while they have a seat, and the smallest ships have just one.']
	});
}

/** What a star or anything that shines like one does to ships close to it. */
function starLines(object: SystemObject): Partial<Lines> {
	if (!isSun(object)) return {};
	const heat = HAZARDS.star.heat / growthOf(object);
	return {
		good: [`Fuel scoops fill up to ${times(scoopRate(richnessOf(object)))} as fast close to it.`],
		bad: [
			`Flying right over it heats your ship by about ${percent(Math.round(heat * 100) / 100)} of what it can hold each second.`
		]
	};
}

export function worldNotes(object: SystemObject): CodexNotes[] {
	return asNotes(
		starLines(object),
		canSurvey(object)
			? { good: [`Your first survey of one pays ${formatCredits(surveyPay(object))}.`] }
			: {},
		isBlackHole(object)
			? {
					bad: [
						`Pulls your ship in with up to ${percent(MOST_PULL)} of its own acceleration, so you can always get away.`
					]
				}
			: {}
	);
}

export function stationNotes(id: StationClassId): CodexNotes[] {
	const { landable, shipyard, outfitter, postOffice } = STATIONS[id];
	if (!landable) return asNotes({ bad: ['You can’t dock at it.'] });
	const offers = [
		...(shipyard ? ['a shipyard'] : []),
		...(outfitter ? ['an outfitter'] : []),
		...(postOffice ? ['mail'] : [])
	];
	const lacks = [
		...(shipyard ? [] : ['a shipyard']),
		...(outfitter ? [] : ['an outfitter']),
		...(postOffice ? [] : ['mail'])
	];
	return asNotes({
		good: [
			offers.length ? `You can dock, and it usually has ${listed(offers)}.` : 'You can dock at it.',
			...tradeLines(STATION_GOODS[id] ?? {}, 'Most of them')
		],
		bad: lacks.length
			? [
					`Usually doesn’t have ${new Intl.ListFormat('en-US', { type: 'disjunction' }).format(lacks)}.`
				]
			: []
	});
}

export function asteroidNotes(material: AsteroidMaterial): CodexNotes[] {
	const lodes = Object.entries(LODES[material]) as [GoodId, number][];
	const total = lodes.reduce((sum, [, share]) => sum + share, 0);
	const inside = lodes.map(
		([id, share]) => `${GOODS[id].name} (${Math.round((share / total) * 100)}%)`
	);
	const { tough } = ROCK_KINDS[material];
	const scoops = Object.values(OUTFITS).filter(({ effects, notSold }) => effects.scoop && !notSold);
	return asNotes({
		good: [
			`${percent(LODE.chance)} of them have something inside: ${listed(inside)}.`,
			...(tough < 1 ? [`Takes ${percent(1 - tough)} less to break than plain stone.`] : [])
		],
		bad: [
			...(tough > 1 ? [`Takes ${percent(tough - 1)} more to break than plain stone.`] : []),
			`You can’t gather what’s inside without a scoop. There’s the ${scoops.map(({ name }) => name).join(' and the ')}.`,
			`Those less than ${LODE.smallest * 2} m across are always empty.`
		]
	});
}

export function goodNotes(id: GoodId): CodexNotes[] {
	const { base, illegal, mined, turns, rare } = GOODS[id];
	const good: string[] = [];
	const bad: string[] = [];
	if (mined) good.push('You can mine it yourself.');
	if (onlyBought(id)) bad.push('Ports buy it from you, but don’t sell it.');
	if (rare) {
		good.push(
			`Sells for ${formatCredits(base * RARE.perJump)} a ton more with each jump from where it’s from, up to ${RARE.farthest} jumps.`
		);
		bad.push('Only one port sells it, a few tons at a time, and everyone shares those.');
	}
	if (turns) {
		const change = GOODS[turns.into].base - base;
		(change > 0 ? good : bad).push(
			`Worth ${formatCredits(Math.abs(change))} a ton ${change > 0 ? 'more' : 'less'} after ${turns.days} days in your hold.`
		);
	}
	if (illegal?.length) {
		const most = Math.max(...illegal.map((one) => FACTIONS[one].law.fine));
		bad.push(`It’s illegal in some places. The fine is up to ${percent(most)} of what it’s worth.`);
	}
	return asNotes({ good, bad });
}

export function cargoNotes(id: CargoGroupId): CodexNotes[] {
	const { goods } = CARGO_GROUPS[id];
	const rooms = Object.values(SHIPS)
		.filter(
			({ special, notSold, specs }) => !special && !notSold && specs.cargo && specs.specialty === id
		)
		.map(({ specs }) => specs.specialtyRoom);
	const [least, most] = [Math.min(...rooms), Math.max(...rooms)];
	const spoils = goods.filter((good) => {
		const { turns, base } = GOODS[good];
		return turns && GOODS[turns.into].base < base;
	});
	const illegal = goods.filter((good) => GOODS[good].illegal?.length);
	return asNotes({
		good:
			rooms.length && most > 1
				? [
						`Ships built for it hold ${least === most ? times(most) : `${tenths(least)} to ${times(most)}`} as much of it as of anything else.`
					]
				: [],
		bad: [
			...(spoils.length ? [`${goodsNamed(spoils)} won’t keep forever.`] : []),
			...(illegal.length ? [`Some factions fine you for ${goodsNamed(illegal)}.`] : [])
		]
	});
}

/** What to expect from a ship that behaves this way. */
export function behaviorNotes({
	id,
	shuns,
	helps = [],
	skill = 1,
	seeks,
	show,
	temperament
}: BehaviorClass): CodexNotes[] {
	const { joins, runs, breaks, patience, temper } = temperamentIn(id);
	const good: string[] = [];
	const bad: string[] = [];
	const pirates = show?.faction === 'pirates';
	if (seeks)
		return asNotes({
			good: [
				'Comes to help you.',
				...(breaks ? [] : ['Never gives up a fight, however little hull it has left.']),
				...(skill > 1 ? [`Speeds up and turns ${percent(skill - 1)} quicker than most.`] : [])
			]
		});
	const often = percent(AID.chance + (pirates ? LAW.pirateFriend * AID.liking : 0));
	const terms = pirates
		? `if you have ${LAW.pirateFriend} standing with pirates`
		: 'if its faction has nothing against you';
	if (helps.includes('supply'))
		good.push(
			`Brings you fuel or charges your shield when you’re in trouble, ${often} of the time or more ${terms}.`
		);
	if (helps.includes('defend'))
		good.push(`Joins a fight on your side, ${often} of the time or more ${terms}.`);
	if (runs)
		good.push(runs === 1 ? 'Always runs from a fight.' : `Runs from ${percent(runs)} of fights.`);
	if (temper > 1) good.push(`Puts up with ${times(temper)} the usual before it shoots back.`);
	else bad.push(`Shoots back after ${percent(temper)} of what others put up with.`);
	if (breaks && runs < 1) good.push(`Gives up a fight at ${percent(breaks)} of its hull.`);
	if (!breaks) bad.push('Never gives up a fight, however little hull it has left.');
	if (shuns) good.push(`Stays ${shuns} m away from you.`);
	if (joins === 1) bad.push('Always joins in when one of its own is attacked close by.');
	if (skill > 1) bad.push(`Speeds up and turns ${percent(skill - 1)} quicker than most.`);
	if (runs < 1) bad.push(`Stays after you for ${patience} s once you’re out of its reach.`);
	if (temperament === 'warship' && !pirates && id !== 'craft')
		bad.push(`${percent(LAW.scans)} of them scan your hold for anything illegal.`);
	return asNotes({ good, bad });
}
