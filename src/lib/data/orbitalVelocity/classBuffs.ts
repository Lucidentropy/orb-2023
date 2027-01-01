import { ENERGY } from '$lib/orbitalVelocity/energy';
import { leapOf } from '$lib/orbitalVelocity/leaps';
import type { CareerId, ShipClassId } from '$lib/types/orbitalVelocity';
import type { EffectNow } from './ailments';
import { BULK } from './bulkMissions';
import { CREW_SEATS, MOST_SEATS } from './crew';
import { FACTIONS } from './factions';
import { FISHING } from './fishing';
import { EXPLORER_REACH, JUMP_FUEL, OUTFITS, ZONE_MAP_REACH } from './outfits';
import { minedRoomText, MINER_YIELD } from './mining';
import { LICENSES } from './prices';
import { LEAPS, NOMAD } from './shipCareers';
import { LOSS_SHARE } from './shipLoss';
import { SHIPS } from './ships';

const TONE = '#a9e5ff';
const percent = (share: number) => `${Math.round(share * 100)}%`;

export interface ClassBuff {
	/** The class whose ships have it. */
	career: CareerId;
	name: string;
	/** What it does in a line. */
	short: string;
	/** What it does in full, with its numbers. */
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
		about: () =>
			'Pirates and the warships of factions that are hostile to you never attack you unprovoked, and those factions don’t send ships after you. That goes for raids and pirate space too. If you start a fight, others of that faction nearby can join in until it’s over. Ships that a mission or an encounter sends after you still come.',
		shape:
			'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zM10.7 3.6a8.5 8.5 0 0 0-5.4 13.6l5.4-5.4zM13.3 3.6v8.2l5.4 5.4a8.5 8.5 0 0 0-5.4-13.6zM10.7 15.5l-3.6 3.6a8.5 8.5 0 0 0 3.6 1.3zM13.3 15.5v4.9a8.5 8.5 0 0 0 3.6-1.3z'
	},
	'pocket-change': {
		career: 'nomad',
		name: 'Pocket Change',
		short: 'Fuel and ammunition cost next to nothing.',
		about: () =>
			`Fuel and ammunition cost you ${percent(NOMAD.pays)} of the usual price at every port that sells them. Fuel you buy from another ship still costs the full price.`,
		shape:
			'M9 2a7 7 0 1 1 0 14A7 7 0 0 1 9 2zM9 4.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM17.8 8.2A7 7 0 1 1 8.2 17.8a9 9 0 0 0 3.2-.3 4.5 4.5 0 1 0 6.1-6.1 9 9 0 0 0 .3-3.2z'
	},
	'no-big-deal': {
		career: 'nomad',
		name: 'No Big Deal',
		short: 'Getting your ship back after losing it costs far less.',
		about: () =>
			`If your ship is destroyed, getting it back costs ${percent(LOSS_SHARE * NOMAD.pays)} of what a ship like it sells for, instead of ${percent(LOSS_SHARE)}. The goods in your hold are still lost.`,
		shape:
			'M12 2a10 10 0 1 1-9.5 6.9l2.4.8A7.5 7.5 0 1 0 12 4.5V8L6.5 4 12 0zM10.8 16.5L7 12.7l1.7-1.7 2.1 2.1 4.5-4.5 1.7 1.7z'
	},
	'slow-refill': {
		career: 'nomad',
		name: 'Slow Refill',
		short: 'The tanks fill themselves up while you fly.',
		about: () =>
			`Your tanks gather a jump of fuel every ${JUMP_FUEL / NOMAD.fuel} seconds in space, until they’re full. Other ships only gather fuel by themselves when they don’t have enough for a jump, and more slowly. A Fuel scoop adds to it.`,
		shape:
			'M12 1c4 5.5 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7.5 7-13zM12 5.3c-2.7 3.7-4.5 6.2-4.5 8.7h9c0-2.5-1.8-5-4.5-8.7z'
	},
	'gone-fishing': {
		career: 'nomad',
		name: 'Gone Fishing',
		short: 'Space fish bite sooner, and you have longer to click.',
		about: () =>
			`The waits before a nibble or a bite take ${percent(FISHING.nomad.waits)} of the usual time. Once something bites, you have ${FISHING.bite * FISHING.nomad.bite} seconds to click instead of ${FISHING.bite}. You still need a fishing rig.`,
		shape:
			'M1 12c3-5 7-7 11-7 3.5 0 6 2 7.5 4.5L23 6v12l-3.5-3.5C18 17 15.5 19 12 19c-4 0-8-2-11-7zM7 9.2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM12 8c1.5 2.5 1.5 5.5 0 8h2c1.5-2.5 1.5-5.5 0-8z'
	},
	'scenic-route': {
		career: 'nomad',
		name: 'Scenic Route',
		short: 'Earns a gold version of every stamp.',
		about: () =>
			'Being in a system with a stamp for its star, or landing at a station that has one, also gives you that stamp in gold. It works for stamps you already have, but you have to go there again. The gold ones show on the Stamps page and do nothing else.',
		shape:
			'M2 2h2.5a1.5 1.5 0 0 0 3 0h3a1.5 1.5 0 0 0 3 0h3a1.5 1.5 0 0 0 3 0H22v2.5a1.5 1.5 0 0 0 0 3v3a1.5 1.5 0 0 0 0 3v3a1.5 1.5 0 0 0 0 3V22h-2.5a1.5 1.5 0 0 0-3 0h-3a1.5 1.5 0 0 0-3 0h-3a1.5 1.5 0 0 0-3 0H2v-2.5a1.5 1.5 0 0 0 0-3v-3a1.5 1.5 0 0 0 0-3v-3a1.5 1.5 0 0 0 0-3zM12 6l-1.7 4H6l3.4 2.7L8 17l4-2.6 4 2.6-1.4-4.3L18 10h-4.3z'
	},
	'mother-lode': {
		career: 'miner',
		name: 'Mother Lode',
		short: `Rocks you break give you ${MINER_YIELD} times as much.`,
		about: (ship) => {
			const room = minedRoomText(ship);
			return `Ore, metals, gemstones and whatever else is in a rock come out at ${MINER_YIELD} times the usual weight. You need an ore scoop or a bulk scoop to pick it up. ${room && `${room} `}Wrecks give as much as they do anyone.`;
		},
		shape:
			'M12 1l4 5h-8zM7 7h10l5 6-10 10L2 13zM8.5 9L6 12.5h4zM15.5 9L18 12.5h-4zM12 9.5l-1.5 3h3zM6.5 14.5l4 4-1.5-4zM17.5 14.5l-4 4 1.5-4z'
	},
	'undesired-cargo': {
		career: 'miner',
		name: 'Undesired Cargo',
		short:
			'Because your cargo is rocks and scrap, pirates don’t hunt you or attack you unprovoked.',
		about: () =>
			'Pirates never attack you unprovoked, whatever is in your hold. That goes for raids and pirate space too. If you start a fight with pirates, others nearby can join in until it’s over. Pirates that a mission or an encounter sends after you still come.',
		shape: 'M7 3l8-1 6 7-2 9-8 4-8-5-1-8zM8 5l-3.5 4.5L10 11l4-6.8zM12 12l-1 7.5 6.5-3L19 10z'
	},
	'on-the-payroll': {
		career: 'trader',
		name: 'On the Payroll',
		short:
			'Can work for Tally Mercantile, which lets its staff through its freight gates for free.',
		about: () => {
			const { from } = LICENSES['tally-staff'];
			const { name } = FACTIONS[from!.faction];
			const price = LICENSES['freight-license'].price!.toLocaleString('en-US');
			return `With a standing of +${from!.standing} with ${name}, you can get its staff pass for free at its Port authorities. Its freight gates then let you through without the ${price} cr freight license. The pass only works while you fly a Trader class ship.`;
		},
		shape:
			'M9 1h6v4h5v18H4V5h5zM11 3v3h2V3zM12 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM7 20h10c0-3-2-4.5-5-4.5S7 17 7 20z'
	},
	'heavy-lifting': {
		career: 'freight-baron',
		name: 'Heavy Lifting',
		short: 'Takes contracts too big for any other class.',
		about: () =>
			`Only Freight baron class ships can take bulk contracts at Mission centers: resupplying planets, repairing stations and building colonies. A full hold pays ${percent(BULK.fee)} of the price of the ship the contract is sized for, plus ${percent(BULK.perJump)} for each jump, and a smaller load pays its share of that. About ${percent(BULK.rushShare)} of them have a deadline, and pay ${percent(BULK.rushPay - 1)} more.`,
		shape: 'M2 6h20v14H2zM4 8v10h7V8zM13 8v10h7V8zM8 2h8v3h-8z'
	},
	'full-complement': {
		career: 'passengers',
		name: 'Full Complement',
		short: `Every ship has ${MOST_SEATS} crew seats, as many as the biggest ships in the game.`,
		about: () => {
			const { small, light, medium, heavy, capital } = CREW_SEATS;
			return `This ship has ${MOST_SEATS} crew seats, whatever its size. In other classes, small ships have ${small}, light ones ${light}, medium ones ${medium}, heavy ones ${heavy}, and capital ships and up ${capital}.`;
		},
		shape:
			'M9 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM2 21v-3c0-3 3-5 7-5s7 2 7 5v3zM16 4a3.5 3.5 0 0 1 0 7c-.6 0-1.1-.1-1.6-.4a6 6 0 0 0 0-6.2c.5-.3 1-.4 1.6-.4zM18 21v-3c0-1.9-.7-3.5-2-4.7 3.5.2 6 2 6 4.7v3z'
	},
	'on-the-house': {
		career: 'passengers',
		name: 'On the House',
		short: 'Fuel is free at every port that sells it.',
		about: () =>
			'Fuel costs 0 cr at every port that sells it, however much you need. Fuel you buy from another ship still costs credits.',
		shape:
			'M3 2h11v9h2a3 3 0 0 1 3 3v4a1 1 0 0 0 2 0V9l-3-3 1.5-1.5L23 8v10a3 3 0 0 1-6 0v-4a1 1 0 0 0-1-1h-2v9H3zM5.5 4.5V9h6V4.5z'
	},
	wayfinder: {
		career: 'explorer',
		name: 'Wayfinder',
		short:
			'Fills in the map two jumps out wherever it goes, with no map to buy. Maps show it a jump more.',
		about: () => {
			const area = OUTFITS['area-map'].effects.charts!;
			return `The map fills in every system within ${EXPLORER_REACH} jumps of you, with no map aboard. With an Area map it’s ${area + 1} jumps instead of ${area}, and with a zone map ${ZONE_MAP_REACH + 1} instead of ${ZONE_MAP_REACH} while you’re in its region. It doesn’t work in dissonant space.`;
		},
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
		about: () =>
			'Patrols that scan you find nothing, so they can’t fine you or take your contraband, smuggling loads and illegal equipment included. Customs doesn’t look through your hold when you land either.',
		shape:
			'M3.4 2L22 20.6 20.6 22l-4-4A12 12 0 0 1 12 19C6 19 2.5 14.5 1 12a19 19 0 0 1 4.7-5.1L2 3.4zM12 5c6 0 9.5 4.5 11 7a19 19 0 0 1-3.6 4.2L16 12.8A4 4 0 0 0 11.2 8L8.8 5.6A11 11 0 0 1 12 5z'
	},
	'long-jump': {
		career: 'freelancer',
		name: 'Long Jump',
		short: `Goes ${LEAPS.freelancer} systems in one jump, and the ${SHIPS.azimuth.name} goes ${leapOf(SHIPS.azimuth)}.`,
		about: (ship) =>
			`This ship goes up to ${leapOf(SHIPS[ship])} systems in one jump. Other classes go 1. It takes one day, and a jump of fuel for each system. It doesn’t go past a stop you added, a system your mission is in or dissonant space.`,
		shape: 'M2 4l8 8-8 8v-5l3-3-3-3zM8 4l8 8-8 8v-5l3-3-3-3zM14 4l8 8-8 8v-5l3-3-3-3z'
	},
	'trinity-engine': {
		career: 'fighter-pilot',
		name: 'Trinity Engine',
		short:
			'Links shield, weapons, and afterburner to the same energy source for more damage, but higher risk.',
		about: () =>
			`Your shield, guns and afterburner share one bar of energy. Guns and turrets that don’t use ammo spend ${ENERGY.shot} energy for each point of damage, taking the average of their shield and hull damage. The afterburner is built in and takes no fuel. It burns ${percent(ENERGY.boost)} of a full bar a second and cuts out at ${percent(ENERGY.reserve)}. The bar refills once you’ve gone ${ENERGY.rest} seconds without shooting, boosting or being hit.`,
		shape:
			'M12 1a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM12 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 12a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM6 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM18 12a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM18 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'
	},
	'kill-recharge': {
		career: 'fighter-pilot',
		name: 'Kill recharge',
		short: 'Disabling a ship gives some energy back.',
		about: () =>
			`Disabling a ship gives you ${percent(ENERGY.kill)} of a full bar of energy right away, up to a full bar. Each ship only counts once, so finishing off one that’s already disabled gives nothing.`,
		shape: 'M2 6h17v4h3v4h-3v4H2zM4.5 8.5v7h12v-7zM11.5 9L6.5 12.5h3L8.5 15l5-3.5h-3z'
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
