import { between, hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type { LinearColor, SectorId, StarSystem, SystemSky } from '$lib/types/orbitalVelocity';
import type { AsteroidAmount } from '../asteroids';
import { DISSONANT_PLACES, LIVABLE, SECTORS, type DissonantPlace } from '../dissonant';
import { DEFAULT_LIGHT } from '../lighting';
import { placePhenomenon } from '../phenomena';
import { chartedSystem } from './charted';
import { offering, type ChartedSystem, type ChartedWorld, type StarKind } from './galaxy';

/** The share of systems with nothing in the middle, and the most worlds one has. */
const NOTHING = 0.42;
const MOST_WORLDS = 2;
const FULL_TURN = Math.PI * 2;

const STARS: StarKind[] = [
	'blackHole',
	'blackHole',
	'magnetar',
	'neutron',
	'microquasar',
	'feedingPair',
	'twins',
	'flattened',
	'dimming',
	'nova',
	'redGiant',
	'blueGiant',
	'whiteDwarf',
	'redDwarf',
	'dusty'
];
const HUGE_STARS: StarKind[] = ['redGiant', 'blueGiant', 'yellowGiant', 'orangeGiant'];

const WORLDS: ChartedWorld['look'][] = [
	'eyeball',
	'twoFaced',
	'hotGiant',
	'stormGiant',
	'volcanic',
	'lava',
	'metalWorld',
	'carbonWorld',
	'veiledWorld',
	'frozenDwarf',
	'tigerMoon',
	'basinMoon',
	'ringedGiant'
];

const ABOUT = [
	'The scan comes back different every time.',
	'It isn’t on any chart, and the charts are old.',
	'Nobody has been here. The tracks are probably ice.',
	'It turns the wrong way for its orbit.',
	'The instruments agree that it’s there, and on nothing else.',
	'Quiet on every band.'
];

/** The strongest part of each of a sky's colors. The usual ones are about 0.03, 0.03 and 0.11. */
const GLOW: Record<SectorId, number> = {
	null: 0.7,
	barren: 1.3,
	abyss: 1.4,
	absent: 1,
	void: 0,
	forsaken: 1.2,
	lacuna: 1.1,
	blank: 1.7
};
/** How many times its usual size a star in the Blank sector is. */
const TOO_BIG = 1.9;

const PURPLE: LinearColor = [0.34, 0.1, 0.75];

const pick = <T>(random: Random, list: readonly T[]): T => list[Math.floor(random() * list.length)];

function skyOf(sector: SectorId, random: Random): SystemSky {
	const seed = Math.floor(random() * 900) + 1;
	if (sector === 'void') return { seed, nebula: null, fog: 0, starDensity: 0 };
	const { color } = SECTORS[sector];
	const most = Math.max(...color);
	const own = color.map((part) => (part / most) ** 2.2) as LinearColor;
	const tint = (base: LinearColor, strength: number) =>
		base.map((part) => part * strength * GLOW[sector]) as LinearColor;
	return {
		seed,
		nebula: {
			brightness: between(random, [0.9, 1.5]),
			zoom: between(random, [0.9, 2.4]),
			softness: sector === 'abyss' ? 0.8 : between(random, [0.05, 0.4]),
			cloud: tint(own, 0.034),
			accent: tint(PURPLE, 0.034),
			core: tint(own, 0.12)
		},
		fog: sector === 'abyss' ? 1 : between(random, [0.4, 0.9]),
		starDensity: between(random, sector === 'null' ? [0.2, 0.5] : [0.5, 1.1])
	};
}

function recipeOf({ id, name, map, sector }: DissonantPlace, random: Random): ChartedSystem {
	const recipe = { id, name, map, links: [], region: '', seed: hashText(id) % 100_000 };
	if (id === LIVABLE)
		return {
			...recipe,
			rocks: 'none',
			star: 'redDwarf',
			about: 'Small and dim, and the only thing here that keeps still.',
			worlds: [
				{
					name: 'The Porch',
					look: 'hazyMoon',
					about:
						'One pad, one fuel line and one lamp over the door. Whoever runs the place tops up your tank, patches your hull and doesn’t ask how you got here. There’s a second cup on the table.'
				}
			]
		};
	const star =
		sector === 'void'
			? 'none'
			: sector === 'blank'
				? pick(random, HUGE_STARS)
				: random() < NOTHING
					? 'none'
					: pick(random, STARS);
	const count = Math.floor(random() ** (sector === 'lacuna' ? 0.6 : 1.6) * (MOST_WORLDS + 1));
	const rocks: AsteroidAmount =
		sector === 'lacuna' ? pick(random, ['few', 'some', 'some']) : random() < 0.12 ? 'few' : 'none';
	return {
		...recipe,
		rocks,
		star,
		about: star === 'none' ? undefined : pick(random, ABOUT),
		comet: random() < 0.1,
		worlds: Array.from(
			{ length: sector === 'lacuna' ? Math.max(1, count) : count },
			(_, i): ChartedWorld => ({
				name: `${name}-${i + 1}`,
				look: pick(random, WORLDS),
				about: pick(random, ABOUT),
				closed: true,
				...(random() < 0.2 ? { rings: 'great' } : {}),
				...(sector === 'lacuna'
					? {
							broken: {
								broken: between(random, [0.5, 0.75]),
								debris: between(random, [0.7, 1]),
								embers: between(random, [0.2, 0.6])
							}
						}
					: {})
			})
		)
	};
}

/** Where a system's wormhole is, which is past everything else in it. */
function wormholeIn({ id, wormhole }: DissonantPlace, empty: boolean) {
	if (!wormhole) return [];
	const random = seededRandom(hashText(`${id}-wormhole`));
	const way = random() * FULL_TURN;
	const away = empty ? 2200 : 5200;
	return [
		placePhenomenon(`${id}-wormhole`, {
			name: 'Wormhole',
			description: 'It goes somewhere. It has that much in common with the others.',
			x: Math.round(Math.cos(way) * away),
			y: Math.round(Math.sin(way) * away),
			radius: 85,
			gateway: { system: wormhole, object: `${wormhole}-wormhole` },
			look: { phenomenon: 'wormhole' }
		})
	];
}

function build(place: DissonantPlace): StarSystem {
	const { id, sector } = place;
	const random = seededRandom(hashText(`dissonant:${id}`));
	const recipe = recipeOf(place, random);
	const empty = recipe.star === 'none' && !recipe.worlds?.length;
	const system = chartedSystem(recipe, {}, {}, wormholeIn(place, empty));
	const dark = sector === 'void';
	return {
		...system,
		objects: system.objects.map((object) => {
			if (object.id === `${id}-star` && sector === 'blank' && id !== LIVABLE)
				return { ...object, radius: Math.round(object.radius * TOO_BIG) };
			if (id === LIVABLE && object.id === `${id}-1`)
				return { ...object, landable: true, waystation: true };
			if (object.gateway) return object;
			return offering({ ...object, landable: false });
		}),
		light: dark ? { ...DEFAULT_LIGHT, global: true, strength: 0.05 } : system.light,
		traffic: null,
		sky: skyOf(sector, random)
	};
}

const built = new Map<string, StarSystem>();

/** One of the systems that are on no list, made the first time somebody gets there. */
export function dissonantSystem(id: unknown): StarSystem | null {
	const place = DISSONANT_PLACES.get(id as string);
	if (!place) return null;
	const system = built.get(place.id) ?? build(place);
	built.set(place.id, system);
	return system;
}
