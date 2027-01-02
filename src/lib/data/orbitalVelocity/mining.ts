import { isMiningShip } from './shipCareers';
import { hashText } from '$lib/orbitalVelocity/random';
import type {
	Asteroid,
	AsteroidMaterial,
	FactionId,
	GoodId,
	ShipClassId
} from '$lib/types/orbitalVelocity';

export const MINING_SHIPS: ShipClassId[] = ['miner', 'grizzly', 'wolverine', 'overburden'];

export const LODES: Record<AsteroidMaterial, Partial<Record<GoodId, number>>> = {
	stone: { ore: 7, metals: 2, titanium: 1 },
	brown: { ore: 6, copper: 2, earths: 1 },
	rust: { metals: 5, ore: 4, titanium: 1 },
	carbon: { ore: 5, earths: 2, gemstones: 1 },
	ice: { helium: 8, voidglass: 0.4 },
	metal: { metals: 5, titanium: 4, platinum: 1.5 },
	copper: { copper: 8, metals: 1, platinum: 0.5 },
	crystal: { gemstones: 6, earths: 3, voidglass: 1 }
};

export const LODE = {
	chance: 0.5,
	mixedChance: 0.8,
	size: 18,
	smallest: 13
};

type Rock = Pick<Asteroid, 'phase' | 'radius' | 'material' | 'mixed'>;

/** What's in a rock, if anything. It's always the same for the same rock, so a ping can find it first. */
export function lodeOf(rock: Rock): { good: GoodId; tons: number } | null {
	const { phase, radius, material = 'stone', mixed } = rock;
	const roll = (what: string) => (hashText(`${phase}:${what}`) % 10007) / 10007;
	if (radius < LODE.smallest) return null;
	if (roll('lode') >= (mixed ? LODE.mixedChance : LODE.chance)) return null;
	const inside = LODES[mixed && roll('vein') < 0.5 ? mixed : material];
	const shares = Object.entries(inside) as [GoodId, number][];
	let left = roll('good') * shares.reduce((sum, [, share]) => sum + share, 0);
	const [good] = shares.find(([, share]) => (left -= share) < 0) ?? shares[0];
	return { good, tons: Math.max(1, Math.round((radius / LODE.size) * (0.5 + roll('tons')))) };
}

export const MINED_ROOM = 10;

export const minedRoomText = (shipClass: ShipClassId): string =>
	MINING_SHIPS.includes(shipClass)
		? `What only comes out of rocks, such as copper and gemstones, takes even less: ${MINED_ROOM} t in 1 t of space.`
		: '';

export const MINER_YIELD = 10;

export function minedFrom(rock: Rock, shipClass: ShipClassId): ReturnType<typeof lodeOf> {
	const lode = lodeOf(rock);
	return lode && isMiningShip(shipClass) ? { ...lode, tons: lode.tons * MINER_YIELD } : lode;
}

export const LODE_COLORS: Partial<Record<GoodId, string>> = {
	ore: '#b08a63',
	metals: '#c3cad2',
	scrap: '#b7ada0',
	copper: '#e0824a',
	titanium: '#8fb4d6',
	helium: '#a8f0ff',
	earths: '#d9d36a',
	gemstones: '#c77dff',
	platinum: '#f4f1e6',
	voidglass: '#5cf2a4',
	hydrogen: '#ff9db0',
	xenon: '#8fa8ff',
	plasma: '#e58cff',
	fusedplasma: '#b9a8ff'
};

export const MINERS = {
	faction: 'red' as FactionId,
	perPoint: 10_000
};
