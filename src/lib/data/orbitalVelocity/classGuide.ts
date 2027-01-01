import { leapOf } from '$lib/orbitalVelocity/leaps';
import type { CareerId, ShipClass } from '$lib/types/orbitalVelocity';
import { BULK } from './bulkMissions';
import { careerShips, type Career } from './careers';
import type { CodexPage } from './codexLinks';
import { kitOf } from './fighterKits';
import { canFish } from './fishing';
import { formatCredits } from './goods';
import { OUTFITS, readFit, stockFit } from './outfits';
import { LICENSES, shipLicenses, shipPrice } from './prices';
import { isMiningShip } from './shipCareers';
import { tierOf } from './ships';
import { SMUGGLING } from './smuggling';

interface ClassGuide {
	/** What it's for and how it plays. */
	text: string;
	/** IDs of the kinds of missions that suit it. Any ship can take them. */
	work: string[];
	/** Pages on what its pilots do a lot. */
	pages: CodexPage[];
}

const mechanics = (...ids: string[]): CodexPage[] =>
	ids.map((id) => ({ section: 'mechanics', id }));

export const CLASS_GUIDES: Record<CareerId, ClassGuide> = {
	nomad: {
		text: 'Everyone starts in one of these. They’re small and most are cheap, so you can try a bit of everything: a few tons of goods, a few passengers, a look around. Hardly anyone bothers you unless you start something.',
		work: ['delivery', 'passengers'],
		pages: mechanics('fishing', 'losing-your-ship')
	},
	miner: {
		text: 'You break up asteroids and pick up what falls out, or take wrecks apart for what’s left in them. Most of the work happens in one spot, so a good field is worth remembering.',
		work: ['salvage'],
		pages: mechanics('mining-mode', 'salvaging')
	},
	trader: {
		text: 'You buy goods where they’re cheap and sell them where they aren’t. The holds aren’t huge, so picking a good route and keeping an eye on prices matters more than one big load.',
		work: ['delivery'],
		pages: mechanics('prices', 'events')
	},
	'freight-baron': {
		text: 'You make a few enormous hauls instead of many small ones. The ships are slow and cost millions, so most people work up to this from something smaller.',
		work: [],
		pages: mechanics('prices', 'escorts')
	},
	passengers: {
		text: 'You take people from port to port, or show a group around and bring them home. Some of them pay more if nobody shoots at you on the way, so you mostly stay out of fights.',
		work: ['passengers', 'tour'],
		pages: mechanics('crew-seats')
	},
	explorer: {
		text: 'You go a long way out, survey planets and fill in the map. The ships get many jumps out of a tank and have room for equipment, but they’re not made for fighting.',
		work: ['survey', 'search'],
		pages: mechanics('surveying', 'gas-clouds', 'jumping')
	},
	freelancer: {
		text: 'You take the jobs that are in a hurry, and the ones nobody wants to put in writing. The ships are fast and the holds are small, so you’re paid for getting there and not for how much you bring.',
		work: ['smuggling', 'delivery'],
		pages: mechanics('standing', 'jumping')
	},
	'fighter-pilot': {
		text: 'You fly something small and quick, and get in close. Each fighter comes with its own set of weapons that you can’t change. They don’t go far on a tank, so you fight near somewhere to land, and you’ll lose a few.',
		work: ['bounty'],
		pages: mechanics('fighter-energy')
	},
	'patrol-captain': {
		text: 'You fly patrols, go after pirates and look through other people’s holds. There are quick ships for the chase and heavier ones for what you catch up with.',
		work: ['patrol', 'bounty'],
		pages: mechanics('standing', 'disabling', 'boarding')
	},
	commander: {
		text: 'You bring a large warship to a large fight and stay in it. You hit harder the longer it goes on, so leaving early is a waste. Nothing here is quick.',
		work: ['strike'],
		pages: mechanics('shield-zones', 'heat')
	},
	'fleet-captain': {
		text: 'You fly the biggest warships there are and bring others along. Your escorts and fighters do a lot of the shooting, and your shield bonus only helps other ships, so it works best with company.',
		work: ['strike'],
		pages: mechanics('escorts')
	}
};

/** The ships of a class that players can buy, the best last. */
export const classShips = (career: Career): ShipClass[] =>
	careerShips(career).filter(({ special, notSold }) => !special && !notSold);

const namesOf = (ships: ShipClass[]) =>
	new Intl.ListFormat('en-US').format(ships.map(({ name }) => name));

function licensesText(ships: ShipClass[]): string {
	const needed = new Map<string, ShipClass[]>();
	for (const ship of ships) {
		const [license] = shipLicenses(ship);
		if (!license) continue;
		const { name } = LICENSES[license];
		needed.set(name, [...(needed.get(name) ?? []), ship]);
	}
	return [...needed].map(([name, own]) => `${name} for the ${namesOf(own)}.`).join(' ');
}

/** What a class can do, can't do and costs, as labels and text. Lines with nothing to say are left out. */
export function classFacts(career: Career): [string, string][] {
	const { id } = career;
	const ships = classShips(career);
	const cheapest = ships.toSorted((a, b) => shipPrice(a.id) - shipPrice(b.id))[0];
	const fishers = ships.filter((ship) => canFish(ship.id));
	const carriers = ships.filter(({ flags }) => flags.canHaveHangarBay);
	const leapers = ships.filter((ship) => leapOf(ship) > Math.min(...ships.map(leapOf)));
	const gear = Object.values(OUTFITS).filter(
		(outfit) =>
			outfit.careers?.includes(id) &&
			ships.some((ship) => {
				const mounts = kitOf(ship.id) ? stockFit(ship.id).mounts : [];
				return readFit(ship.id, { mounts, outfits: [outfit.id] });
			})
	);
	const facts: [string, string | false | undefined][] = [
		['Only for it', id === BULK.career && 'Bulk contracts. No other class can take them.'],
		['Only for it', fishers.length > 0 && `Space fishing, and only in the ${namesOf(fishers)}.`],
		[
			'Made for it',
			id === SMUGGLING.career &&
				'Smuggling jobs are sized for its holds, though any ship can take them.'
		],
		['Jumps furthest', leapers.length > 0 && namesOf(leapers)],
		['Has a hangar', carriers.length > 0 && carriers.map(({ name }) => name).join(', ')],
		['Can also fit', gear.length > 0 && gear.map(({ name }) => name).join(', ')],
		[
			'Can’t fit',
			ships.every((ship) => isMiningShip(ship.id)) &&
				'Weapons. Its hardpoints only take mining, salvage, tractor and repair tools.'
		],
		[
			'Cheapest way in',
			cheapest && `${cheapest.name}, for ${formatCredits(shipPrice(cheapest.id))}`
		],
		['License needed', licensesText(ships)]
	];
	return facts.filter((fact): fact is [string, string] => !!fact[1]);
}

/** The ships of a class under their tiers. */
export function classTiers(career: Career): { tier: number; ships: ShipClass[] }[] {
	const tiers = new Map<number, ShipClass[]>();
	for (const ship of classShips(career))
		tiers.set(tierOf(ship), [...(tiers.get(tierOf(ship)) ?? []), ship]);
	return [...tiers].map(([tier, ships]) => ({ tier, ships }));
}
