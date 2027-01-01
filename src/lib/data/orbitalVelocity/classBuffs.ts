import { leapOf } from '$lib/orbitalVelocity/leaps';
import type { CareerId, ShipClassId } from '$lib/types/orbitalVelocity';
import type { EffectNow } from './ailments';
import { MOST_SEATS } from './crew';
import { MINER_YIELD } from './mining';
import { HARDENED, LEAPS, NOMAD } from './shipCareers';
import { SHIPS } from './ships';

const TONE = '#a9e5ff';
const percent = (share: number) => `${Math.round(share * 100)}%`;

export interface ClassBuff {
	/** The class whose ships have it. */
	career: CareerId;
	name: string;
	/** What it does in a line. */
	short: string;
	/** What it does, for its tip and the Codex. */
	about: (ship: ShipClassId) => string;
	/** A drawing on a 24 by 24 grid. */
	shape: string;
}

/** Every class bonus that's in the game, in the order they're listed. */
export const CLASS_BUFFS = {
	'live-and-let-live': {
		career: 'nomad',
		name: 'Live and Let Live',
		short: 'Pirates and other hostile ships leave you alone, as long as you do the same.',
		about: () => 'Pirates and hostile factions won’t attack you unless you start it.',
		shape:
			'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zM10.7 3.6a8.5 8.5 0 0 0-5.4 13.6l5.4-5.4zM13.3 3.6v8.2l5.4 5.4a8.5 8.5 0 0 0-5.4-13.6zM10.7 15.5l-3.6 3.6a8.5 8.5 0 0 0 3.6 1.3zM13.3 15.5v4.9a8.5 8.5 0 0 0 3.6-1.3z'
	},
	'small-expenses': {
		career: 'nomad',
		name: 'Small Expenses',
		short: 'Fuel, ammunition and getting your ship back cost next to nothing.',
		about: () =>
			`Fuel, ammo and replacing a lost ship cost ${percent(1 - NOMAD.pays)} less.`,
		shape:
			'M9 2a7 7 0 1 1 0 14A7 7 0 0 1 9 2zM9 4.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM17.8 8.2A7 7 0 1 1 8.2 17.8a9 9 0 0 0 3.2-.3 4.5 4.5 0 1 0 6.1-6.1 9 9 0 0 0 .3-3.2z'
	},
	'slow-refill': {
		career: 'nomad',
		name: 'Slow Refill',
		short: 'The tanks fill themselves up while you fly.',
		about: () => 'Your tanks slowly refill while you’re in space.',
		shape:
			'M12 1c4 5.5 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7.5 7-13zM12 5.3c-2.7 3.7-4.5 6.2-4.5 8.7h9c0-2.5-1.8-5-4.5-8.7z'
	},
	'nomad-stamp': {
		career: 'nomad',
		name: 'Nomad Stamp',
		short: 'Earn the golden version of every stamp, the Nomad stamp.',
		about: () => 'Visiting a system in a Nomad class ship gives you an exclusive golden stamp.',
		shape:
			'M2 2h2.5a1.5 1.5 0 0 0 3 0h3a1.5 1.5 0 0 0 3 0h3a1.5 1.5 0 0 0 3 0H22v2.5a1.5 1.5 0 0 0 0 3v3a1.5 1.5 0 0 0 0 3v3a1.5 1.5 0 0 0 0 3V22h-2.5a1.5 1.5 0 0 0-3 0h-3a1.5 1.5 0 0 0-3 0h-3a1.5 1.5 0 0 0-3 0H2v-2.5a1.5 1.5 0 0 0 0-3v-3a1.5 1.5 0 0 0 0-3v-3a1.5 1.5 0 0 0 0-3zM12 6l-1.7 4H6l3.4 2.7L8 17l4-2.6 4 2.6-1.4-4.3L18 10h-4.3z'
	},
	'mother-lode': {
		career: 'miner',
		name: 'Mother Lode',
		short: `Rocks you break give you ${MINER_YIELD} times as much.`,
		about: () => `Rocks you mine give ${MINER_YIELD} times the usual amount.`,
		shape:
			'M12 1l4 5h-8zM7 7h10l5 6-10 10L2 13zM8.5 9L6 12.5h4zM15.5 9L18 12.5h-4zM12 9.5l-1.5 3h3zM6.5 14.5l4 4-1.5-4zM17.5 14.5l-4 4 1.5-4z'
	},
	'undesired-cargo': {
		career: 'miner',
		name: 'Undesired Cargo',
		short:
			'Because your cargo is rocks and scrap, pirates don’t hunt you or attack you unprovoked.',
		about: () => 'Pirates won’t attack you unless you start it, whatever you’re carrying.',
		shape: 'M7 3l8-1 6 7-2 9-8 4-8-5-1-8zM8 5l-3.5 4.5L10 11l4-6.8zM12 12l-1 7.5 6.5-3L19 10z'
	},
	'on-the-payroll': {
		career: 'trader',
		name: 'On the Payroll',
		short:
			'Can work for Tally Mercantile, which lets its staff through its freight gates for free.',
		about: () => 'Good standing with Tally Mercantile gets you a free pass to its freight gates.',
		shape:
			'M9 1h6v4h5v18H4V5h5zM11 3v3h2V3zM12 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM7 20h10c0-3-2-4.5-5-4.5S7 17 7 20z'
	},
	'heavy-lifting': {
		career: 'freight-baron',
		name: 'Heavy Lifting',
		short: 'Takes contracts too big for any other class.',
		about: () => 'Only Freight barons can take bulk contracts at Mission centers.',
		shape: 'M2 6h20v14H2zM4 8v10h7V8zM13 8v10h7V8zM8 2h8v3h-8z'
	},
	'full-complement': {
		career: 'passengers',
		name: 'Full Complement',
		short: `Every ship has ${MOST_SEATS} crew seats, as many as the biggest ships in the game.`,
		about: () => `This ship has ${MOST_SEATS} crew seats, whatever its size.`,
		shape:
			'M9 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM2 21v-3c0-3 3-5 7-5s7 2 7 5v3zM16 4a3.5 3.5 0 0 1 0 7c-.6 0-1.1-.1-1.6-.4a6 6 0 0 0 0-6.2c.5-.3 1-.4 1.6-.4zM18 21v-3c0-1.9-.7-3.5-2-4.7 3.5.2 6 2 6 4.7v3z'
	},
	'on-the-house': {
		career: 'passengers',
		name: 'On the House',
		short: 'Fuel is free at every port that sells it.',
		about: () => 'You never pay for fuel in port.',
		shape:
			'M3 2h11v9h2a3 3 0 0 1 3 3v4a1 1 0 0 0 2 0V9l-3-3 1.5-1.5L23 8v10a3 3 0 0 1-6 0v-4a1 1 0 0 0-1-1h-2v9H3zM5.5 4.5V9h6V4.5z'
	},
	wayfinder: {
		career: 'explorer',
		name: 'Wayfinder',
		short:
			'Fills in the map two jumps out wherever it goes, with no map to buy. Maps show it a jump more.',
		about: () => 'The map fills in around you as you fly, and maps you buy reach a jump further.',
		shape:
			'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zM12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM17.5 6.5l-3.3 7.7-7.7 3.3 3.3-7.7zM12 10.7a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z'
	},
	'resilient-sensors': {
		career: 'explorer',
		name: 'Resilient Sensors',
		short: 'Reduced effects in dissonant space.',
		about: () => 'This ship experiences reduced effects in dissonant space.',
		shape:
			'M12 1l9 3.5V11c0 5.5-3.6 9.8-9 12-5.4-2.2-9-6.5-9-12V4.5zM12 3.7L5.5 6.2V11c0 4.2 2.5 7.4 6.5 9.3 4-1.9 6.5-5.1 6.5-9.3V6.2zM12 7a5 5 0 0 1 5 5h-2a3 3 0 0 0-6 0H7a5 5 0 0 1 5-5zM12 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z'
	},
	'no-questions-asked': {
		career: 'freelancer',
		name: 'No Questions Asked',
		short:
			'Patrols and customs can’t scan you, so you can count on getting smuggling jobs through.',
		about: () => 'Patrols and customs never find anything on you.',
		shape:
			'M3.4 2L22 20.6 20.6 22l-4-4A12 12 0 0 1 12 19C6 19 2.5 14.5 1 12a19 19 0 0 1 4.7-5.1L2 3.4zM12 5c6 0 9.5 4.5 11 7a19 19 0 0 1-3.6 4.2L16 12.8A4 4 0 0 0 11.2 8L8.8 5.6A11 11 0 0 1 12 5z'
	},
	'long-jump': {
		career: 'freelancer',
		name: 'Long Jump',
		short: `Goes ${LEAPS.freelancer} systems in one jump, and the ${SHIPS.azimuth.name} goes ${leapOf(SHIPS.azimuth)}.`,
		about: (ship) => {
			const most = leapOf(SHIPS.azimuth);
			const leap = leapOf(SHIPS[ship]);
			const engines = `${SHIPS.azimuth.name} grade Jump engines go`;
			return leap < most
				? `This ship goes up to ${leap} systems in one jump. ${engines} ${most}.`
				: `Its ${engines} up to ${leap} systems in one jump.`;
		},
		shape: 'M2 4l8 8-8 8v-5l3-3-3-3zM8 4l8 8-8 8v-5l3-3-3-3zM14 4l8 8-8 8v-5l3-3-3-3z'
	},
	'trinity-engine': {
		career: 'fighter-pilot',
		name: 'Trinity Engine',
		short:
			'Links shield, weapons, and afterburner to the same energy source for more damage, but higher risk.',
		about: () => 'Your shield, guns and afterburner share one bar of energy.',
		shape:
			'M12 1a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM12 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 12a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM6 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM18 12a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM18 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'
	},
	'kill-recharge': {
		career: 'fighter-pilot',
		name: 'Kill Recharge',
		short: 'Disabling a ship gives some energy back.',
		about: () => 'Each ship you disable fills half your energy bar.',
		shape: 'M2 6h17v4h3v4h-3v4H2zM4.5 8.5v7h12v-7zM11.5 9L6.5 12.5h3L8.5 15l5-3.5h-3z'
	},
	shakedown: {
		career: 'patrol-captain',
		name: 'Shakedown',
		short: 'Scans ships for contraband, and takes a bribe from those that have some.',
		about: () => 'Scan a ship up close, and if it has contraband, hail it for a bribe.',
		shape:
			'M10 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM10 4.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM16.5 14.7L22 20.2 20.2 22l-5.5-5.5zM7 7.6h6v1.6H7zM7 10.8h6v1.6H7z'
	},
	'battle-hardened': {
		career: 'commander',
		name: 'Battle Hardened',
		short: 'You deal more damage the longer you’re in combat.',
		about: () => `Your damage climbs the longer you fight, up to ${percent(HARDENED.most)} more.`,
		shape:
			'M12 1l9 3.5V11c0 5.5-3.6 9.8-9 12-5.4-2.2-9-6.5-9-12V4.5zM12 5.5l-5 5v3l5-5 5 5v-3zM12 11.5l-4 4v3l4-4 4 4v-3z'
	},
	flagship: {
		career: 'fleet-captain',
		name: 'Flagship',
		short: 'Friendly ships near you get their shields back faster.',
		about: () => 'Your escorts, fighters and other friendly ships nearby recover shield faster.',
		shape: 'M4 2h2.5v20H4zM8 3h13l-4 5 4 5H8z'
	},
	'fresh-wings': {
		career: 'fleet-captain',
		name: 'Fresh Wings',
		short: 'Fighters you lose are replaced while you fly.',
		about: (ship) =>
			`Lost fighters are replaced while you fly, instead of when you land.${SHIPS[ship].flags.canHaveHangarBay ? '' : ` The ${SHIPS[ship].name} has no hangar, so it does nothing here.`}`,
		shape:
			'M12 2a10 10 0 1 1-9.5 6.9l2.4.8A7.5 7.5 0 1 0 12 4.5V8L6.5 4 12 0zM12 9.5l4 7.5-4-1.8L8 17z'
	}
} satisfies Record<string, ClassBuff>;

export type ClassBuffId = keyof typeof CLASS_BUFFS;

/** The bonuses that a class's ships have. */
export const buffsOf = (career: CareerId | null | undefined): (ClassBuff & { id: ClassBuffId })[] =>
	(Object.keys(CLASS_BUFFS) as ClassBuffId[])
		.map((id) => ({ id, ...CLASS_BUFFS[id] }))
		.filter((buff) => buff.career === career);

/** The bonuses of a ship's class, as effects that never run out. */
export const classBuffs = (ship: ShipClassId): EffectNow[] =>
	buffsOf(SHIPS[ship].career).map(({ id, name, about, shape }) => ({
		id: `class:${id}`,
		name,
		about: about(ship),
		shape,
		tone: TONE,
		good: true,
		left: null,
		full: 0
	}));
