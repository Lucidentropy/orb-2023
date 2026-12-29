import type { Good, RareGoodId } from '$lib/types/orbitalVelocity';

export const RARE = {
	/** How much more a ton sells for with each jump from where it's from, as a share of its usual price. */
	perJump: 0.2,
	/** Jumps after which going farther adds nothing. */
	farthest: 12,
	/** What the system it's from pays for it, as a share off the usual price. */
	atHome: -0.2,
	/** How long an empty shelf takes to fill up again, a bit at a time, in ms. */
	refill: 24 * 3600_000
};

/** Goods that only one port sells, a few tons at a time for all players together. */
export const RARE_GOODS: Record<RareGoodId, Good> = {
	hotsauce: {
		id: 'hotsauce',
		name: 'Mess hall hot sauce',
		base: 1400,
		description: 'The cooks won’t say what’s in it. They wear gloves.',
		rare: { system: 'muster', port: 'muster-station-1', stock: 9 }
	},
	gaugeblocks: {
		id: 'gaugeblocks',
		name: 'Gauge blocks',
		base: 1500,
		description:
			'Steel ground so flat that the blocks stick together. One person makes them, slowly.',
		rare: { system: 'tolerance', port: 'tolerance-shipyard', stock: 8 }
	},
	singingsalt: {
		id: 'singingsalt',
		name: 'Singing salt',
		base: 1500,
		description:
			'It hums when it warms up. Cooks like it more than anyone who has to sleep near it.',
		rare: { system: 'saltmarsh', port: 'saltmarsh-station-1', stock: 8 }
	},
	lanternglass: {
		id: 'lanternglass',
		name: 'Lantern glass',
		base: 1600,
		description: 'Blown by hand on the lower deck. Leave it in the light and it glows for days.',
		rare: { system: 'lantern', port: 'lantern-station-1', stock: 6 }
	},
	bluehoney: {
		id: 'bluehoney',
		name: 'Blue honey',
		base: 1700,
		description: 'The bees started doing this by themselves. Nobody has asked them to stop.',
		rare: { system: 'topsoil', port: 'topsoil-habitat', stock: 7 }
	},
	papercharts: {
		id: 'papercharts',
		name: 'Paper star charts',
		base: 2000,
		description: 'Drawn by hand on night shifts, coffee rings included.',
		rare: { system: 'longlisten', port: 'longlisten-observatory', stock: 5 }
	},
	pickles: {
		id: 'pickles',
		name: 'Twelve-year pickles',
		base: 2200,
		description: 'From the shelf behind the diner’s counter. The jars are older than some ships.',
		rare: { system: 'edge96', port: 'edge96-diner', stock: 5 }
	},
	trucequilts: {
		id: 'trucequilts',
		name: 'Truce quilts',
		base: 2400,
		description: 'Sewn from old flags of people who used to shoot at each other. Very warm.',
		rare: { system: 'truce', port: 'truce-market', stock: 4 }
	}
};

/** Tons still missing from a shelf that was short of `taken` a while ago, as it fills up again. */
export const stillTaken = (taken: number, stock: number, since: number, now: number): number =>
	Math.max(0, taken - (stock * Math.max(0, now - since)) / RARE.refill);
