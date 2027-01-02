import { ENERGY } from '$lib/orbitalVelocity/energy';
import { MOST_PULL } from '$lib/orbitalVelocity/gravity';
import { coldHeat, heatEffects, heatSpecs } from '$lib/orbitalVelocity/heat';
import { leapOf } from '$lib/orbitalVelocity/leaps';
import { STRAIN_ZONES } from '$lib/orbitalVelocity/shieldStrain';
import { WRECK_RESERVE } from '$lib/orbitalVelocity/combat';
import type { MissionKind, OutfitId, ShipClassId, SystemEventId } from '$lib/types/orbitalVelocity';
import { ARENA } from './arena';
import { CARGO_TRAITS, VOLATILE_BLAST } from './cargoTraits';
import { BULK, bulkPay, bulkShips, bulkTons } from './bulkMissions';
import { CAREERS } from './careers';
import type { CodexEntry } from './codexTypes';
import { EVENT_EFFECTS } from './conditions';
import { CREW_SEATS, MOST_SEATS, SEASONED } from './crew';
import { FACTIONS } from './factions';
import { FISH_PER_TON, FISHING } from './fishing';
import { FORMATIONS } from './formations';
import { GAS_CLOUDS, INSIDE_NEBULAE, nebulaAround, NEBULA_NOTES } from './gasClouds';
import { formatCredits, GOODS, MARKET } from './goods';
import { captureOdds, ESCORT_ORDERS, ESCORTS } from './hiredEscorts';
import { JAMMING, LOCK_KINDS, LOCK_NAMES, lockOf } from './jamming';
import { LEARNING, skillName, speakingOdds } from './languages';
import { ALLY_SHARE, ENEMY_SHARE, LAW, RANKS, RATINGS, SALARY_CAP } from './law';
import { CLASS_WORK } from './missionClasses';
import { ENCOUNTERS } from './missionEncounters';
import { MISSION_KINDS, MISSIONS } from './missions';
import { MISSION_SQUADS, squadStrength } from './missionShips';
import { AFTERBURNER, OUTFITS } from './outfits';
import { PATROL_WORK } from './patrols';
import { SMUGGLING } from './smuggling';
import { PING } from './ping';
import { PLUNDER } from './plunder';
import { GEAR_PACE, SALVAGE, salvageIn } from './salvage';
import { PRISON } from './prison';
import { STANDINGS } from './record';
import { SEARCH } from './searches';
import { LOSS_SHARE, POD_INTERNALS, WRECKED_INTERNALS } from './shipLoss';
import { LEAPS, NOMAD } from './shipCareers';
import { SHIPS } from './ships';
import { classLabel, SIZE_CLASSES } from './sizeClasses';
import { SPECIAL } from './specialMissions';
import { PLANET_CLASSES, SURVEY } from './survey';
import { EVENT_KINDS } from './systemEvents';
import { COMPLAINTS, TOURS } from './tours';
import { TRIBUTE } from './tribute';
import { MINER_YIELD } from './mining';
import { rangeOf, WEAPONS } from './weapons';

const percent = (share: number) =>
	`${share < 0.1 ? Math.round(share * 1000) / 10 : Math.round(share * 100)}%`;
const percents = ([low, high]: [number, number]) => `${percent(low)} to ${percent(high)}`;
const span = ([low, high]: [number, number]) => (low === high ? `${low}` : `${low} to ${high}`);
const number = (value: number) => value.toLocaleString('en-US');
const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`.replace('-', '−'));
const minutes = (ms: number) => `${Math.round(ms / 60_000)} minutes`;

/** Ships of about every weight, to compare crews with. */
const BOARDERS: ShipClassId[] = [
	'shuttle',
	'heavy-fighter',
	'kestrel',
	'corvette',
	'destroyer',
	'cruiser',
	'battlecruiser',
	'dreadnought'
];
const TARGETS: ShipClassId[] = ['fighter', 'light-freighter', 'corvette', 'destroyer', 'cruiser'];

const boarding = (): CodexEntry => {
	const { capture } = ESCORTS;
	return {
		id: 'boarding',
		name: 'Boarding',
		group: 'Fighting',
		shows: 'boarding-crew',
		description:
			'A ship that has lost its power can be boarded. Stop beside it and press B to take what it has, or try to take the whole ship.',
		text: [
			'What’s aboard is settled before you get there. The same ship always has the same credits, cargo and equipment, so there’s nothing to gain from trying again.',
			`Capturing it is your crew against theirs. With crews of the same size the chance is ${percent(capture.even)}. A bigger crew makes it better and a smaller one makes it worse, but it’s never under ${percent(capture.least)} or over ${percent(capture.most)} before what your own crew members add.`,
			`A captured ship is patched up to ${percent(ESCORTS.capturedHull)} of its hull and joins your escorts, if you have room for it.`
		],
		facts: [
			[
				'Credits',
				`${percents(PLUNDER.credits)} of its price, ${formatCredits(PLUNDER.mostCredits)} at most`
			],
			['Freighter’s hold', `${percents(PLUNDER.freight)} full`],
			['Other holds', `${percents(PLUNDER.other)} full`],
			['Fuel', `${span(PLUNDER.fuel)} jumps’ worth`],
			[
				'Rounds',
				`${percents(PLUNDER.rounds)} of each of your magazines, from ships with two guns or more`
			],
			['Each weapon', `${percent(PLUNDER.salvage)} chance it comes off`],
			['When it does', `${percent(PLUNDER.damaged)} chance it’s damaged`],
			['Most equipment', `${PLUNDER.mostGear} pieces`],
			['Finding work aboard', `${percent(ENCOUNTERS.boarding)} chance`],
			['Standing', `${signed(PLUNDER.standing)} with a lawful owner`]
		],
		tables: [
			{
				title: 'Chance of capturing a ship',
				head: ['Your ship', ...TARGETS.map((id) => SHIPS[id].name)],
				rows: BOARDERS.map((own) => [
					SHIPS[own].name,
					...TARGETS.map((theirs) => percent(captureOdds(own, theirs)))
				])
			}
		]
	};
};

const disabling = (): CodexEntry => ({
	id: 'disabling',
	name: 'Disabling ships',
	group: 'Fighting',
	description: 'A ship that runs out of hull loses its power before it breaks up.',
	text: [
		'It drifts, can’t shoot, and can be boarded. Keep shooting and it comes apart, and what was aboard is mostly gone.',
		'Some weapons can’t break up a ship that has no power left. Their own pages say so.'
	],
	facts: [
		['Breaks up after', `Another ${percent(WRECK_RESERVE)} of its hull in damage`],
		['A freighter’s wreck', 'Always leaves crates'],
		['Other wrecks', `Leave crates ${percent(PLUNDER.spills)} of the time`],
		[
			'Cargo in the crates',
			`${percents(PLUNDER.spilled)} of its hold, ${PLUNDER.mostSpilled} t at most`
		],
		['An escort without power', `Is back after ${ESCORTS.restartSeconds} seconds`]
	]
});

const shields = (): CodexEntry => ({
	id: 'shield-zones',
	name: 'Shield zones',
	group: 'Fighting',
	shows: 'shield-capacitor',
	description: `A shield has ${STRAIN_ZONES} zones: four from stern to bow on each side.`,
	text: [
		'All of them share the same strength, but each one heats up where it’s hit and cools again. A hot zone wears the shield down faster, and one that gets too hot breaks. Until it cools, some of the damage goes straight through it to the hull while the rest of the shield still holds.',
		'So keep hitting the same side to get through, and turn a fresh side to whoever is doing it to you.'
	],
	facts: [['Zones', `${STRAIN_ZONES}`]]
});

const heat = (): CodexEntry => {
	const specs = heatSpecs({ shield: 100, health: 100 });
	const at = (share: number) =>
		heatEffects({ ...coldHeat(specs), now: specs.room * share, over: share > 1 });
	const row = (label: string, share: number) => {
		const { reload, recharge, power, turn } = at(share);
		return [label, `${reload.toFixed(1)}×`, percent(recharge), percent(power), percent(turn)];
	};
	return {
		id: 'heat',
		name: 'Heat',
		group: 'Fighting',
		shows: 'heat-sink',
		description:
			'Firing your weapons heats up your ship. So do lasers and plasma that hit it, and flying close to a star.',
		text: [
			'Nothing happens until it’s fairly hot. From there everything gets slower, and at the top the ship overheats and has to cool down before it works again. Heat sinks give it more room and radiators cool it faster.'
		],
		facts: [
			['Full to cold', `${Math.round(specs.room / specs.cooling)} seconds without radiators`]
		],
		tables: [
			{
				title: 'What heat does',
				head: ['Heat', 'Reloading takes', 'Shield recharge', 'Weapon power', 'Turning'],
				rows: [
					row('Up to 60%', 0.5),
					row('70%', 0.7),
					row('80%', 0.8),
					row('90%', 0.9),
					row('Overheated', 1.01)
				]
			}
		]
	};
};

const energy = (): CodexEntry => ({
	id: 'fighter-energy',
	name: 'Fighter energy',
	group: 'Fighting',
	description: 'A fighter’s shield, guns and afterburner share one bar of energy.',
	text: [
		'Everything you shoot comes off your shield. Pull away and stop shooting for a moment, and it fills back up.'
	],
	facts: [
		['Starts refilling after', `${ENERGY.rest} seconds without shooting, burning or being hit`],
		['Afterburner', `${percent(ENERGY.boost)} of the bar a second`],
		['Afterburner stops at', `${percent(ENERGY.reserve)} of the bar`],
		['Disabling a ship', `Gives back ${percent(ENERGY.kill)} of the bar`]
	]
});

const guidance = (): CodexEntry => {
	const guided = Object.values(WEAPONS).filter(({ homing, seeker }) => homing && seeker);
	const nameOf = (id: string) => OUTFITS[id as OutfitId]?.name;
	return {
		id: 'locks-and-jamming',
		name: 'Locks and jamming',
		group: 'Fighting',
		shows: 'ecm-suite',
		description:
			'Every guided weapon follows something: heat, radar, a wake or a field. A jammer works against one or more of those.',
		text: [
			`A jammer gets at a missile once it’s within ${JAMMING.reach} m. One that loses its lock flies on blind for ${JAMMING.seconds} seconds before it looks again. Two jammers against the same kind work together, up to ${percent(JAMMING.most)}.`
		],
		facts: [
			['Jammer’s reach', `${JAMMING.reach} m`],
			['At full strength', `Shakes a missile off ${JAMMING.rate} times a second`],
			['Most jamming', percent(JAMMING.most)]
		],
		tables: [
			{
				title: 'What follows what',
				head: ['Lock', 'Weapons'],
				rows: LOCK_KINDS.map((kind) => [
					LOCK_NAMES[kind],
					[
						...new Set(
							guided
								.filter((weapon) => lockOf(weapon) === kind)
								.flatMap(({ id }) => nameOf(id) ?? [])
						)
					].join(', ') || 'None'
				])
			}
		]
	};
};

const jumping = (): CodexEntry => ({
	id: 'jumping',
	name: 'Hyperspace jumps',
	group: 'Flying',
	shows: 'fold-coil',
	description: 'Get clear of planets and stars, set a course and press J.',
	text: [
		'The drive takes longer to charge on a bigger ship, and you can be hit while it does. The biggest ships are heavy enough to keep others close to them from jumping.'
	],
	facts: [
		['A jump takes', 'One day and one jump of fuel'],
		[
			'Fuel',
			'Sold at ports, but not on empty planets or at wrecked stations. The heavier your ship, the more it costs, and Passenger pilot ships pay nothing. Nomad ships pay very little, and their tanks also refill by themselves'
		],
		[
			'Freelancers',
			`Go up to ${LEAPS.freelancer} systems in one jump, or ${leapOf(SHIPS.azimuth)} in the ${SHIPS.azimuth.name}. It takes one day, and a jump of fuel for each system`
		],
		['Afterburner', `Burns ${AFTERBURNER.fuel}% of a jump’s fuel a second`]
	],
	tables: [
		{
			title: 'By size of ship',
			head: ['Size', 'Charges for', 'Keeps others from jumping'],
			rows: SIZE_CLASSES.map((size) => [
				classLabel(size),
				`${size.jump.chargeSeconds} s`,
				size.jump.blocksOthers ? 'Yes' : 'No'
			])
		}
	]
});

const gravity = (): CodexEntry => ({
	id: 'gravity',
	name: 'Gravity',
	group: 'Flying',
	description: 'Black holes always pull on your ship. In some systems planets and stars do too.',
	text: ['The pull never gets strong enough to trap you. Every ship can always fly away.'],
	facts: [
		[
			'The most it pulls',
			`${percent(MOST_PULL)} of your ship’s acceleration, at a system’s usual gravity`
		]
	]
});

const pinging = (): CodexEntry => ({
	id: 'pinging',
	name: 'Pings',
	group: 'Flying',
	shows: 'ping-amplifier',
	description:
		'R sends a ping out from your ship. It reads what it passes: ships, ore and anything cloaked that’s close.',
	text: ['A heavier ship sends a stronger ping, and some outfits add to it.'],
	facts: [
		['Reach', `${number(PING.reach)} m from a ${PING.mass} t ship`],
		['By ship', `${PING.strengths[0]} to ${PING.strengths[1]} times that`],
		['Time between two', `${PING.rest} seconds`],
		['Finds cloaked ships', `In the first ${percent(PING.cloaked)} of its reach`],
		['They stay in sight', `${PING.reveals} seconds`],
		['Ore stays marked', `${PING.marks} seconds`]
	]
});

const losing = (): CodexEntry => ({
	id: 'losing-your-ship',
	name: 'Losing your ship',
	group: 'Flying',
	shows: 'escape-pod',
	description: 'You get a destroyed ship back at the last port you landed at.',
	text: [
		'If that port has turned hostile you can pick the nearest friendly one. You keep your equipment and your missions, but the goods you had bought are gone. If you can’t pay the whole fee, it takes what you have. The insides work badly until you land.'
	],
	facts: [
		[
			'Costs',
			`${percent(LOSS_SHARE)} of what a ship like it sells for, or ${percent(LOSS_SHARE * NOMAD.pays)} for Nomad class ships`
		],
		['Insides afterwards', `Work at ${percent(WRECKED_INTERNALS)}`],
		['With an escape pod', `Work at ${percent(POD_INTERNALS)}`]
	]
});

const law = (): CodexEntry => ({
	id: 'standing',
	name: 'Standing and the law',
	group: 'Dealing with people',
	description: 'Every faction keeps track of what you do to it, and to its friends and enemies.',
	text: [
		`Whatever changes your standing with a faction also reaches its allies, at ${percent(ALLY_SHARE)} of the amount, and its enemies the other way around, at ${percent(ENEMY_SHARE)}.`,
		`Patrols that stop to look have to stay within ${LAW.scanReach} m of you for ${LAW.scanSeconds} seconds to read your hold. Get away before that and they find nothing.`
	],
	facts: [
		[
			'Patrols that scan you',
			`${percent(LAW.scans)}, or ${percent(LAW.blockadeScans)} in a blockade`
		],
		['Ships they can’t scan', 'Freelancer class'],
		[
			'A port’s bribe',
			`From ${percent(LAW.portBribe)} of your ship’s price, ${formatCredits(LAW.leastPortBribe)} at least`
		],
		[
			'A ship’s bribe',
			`${percent(LAW.shipBribe)} of its own price, ${formatCredits(LAW.leastShipBribe)} at least`
		],
		['A clean record', `${formatCredits(LAW.pardon)} a point, times the port’s tech level`],
		['Pirates leave you alone', `From ${LAW.pirateFriend} standing with them`]
	],
	tables: [
		{
			title: 'What each faction puts up with',
			head: ['Faction', 'Hostile at', 'Hunts you at', 'Fine', 'At least'],
			rows: Object.values(FACTIONS)
				.filter(({ id }) => id !== 'pirates')
				.map(({ name, law: { hostile, hunted, fine, leastFine } }) => [
					name,
					signed(hostile),
					signed(hunted),
					`${percent(fine)} of what the goods are worth`,
					formatCredits(leastFine)
				])
		},
		{
			title: 'What standing is called',
			head: ['From', 'Name'],
			rows: STANDINGS.map(({ from, name }) => [signed(from), name])
		}
	]
});

const ranks = (): CodexEntry => ({
	id: 'ranks',
	name: 'Ranks and combat rating',
	group: 'Dealing with people',
	description: 'Factions reward pilots they like, and everyone hears about pilots who win fights.',
	text: [
		'A rank comes with standing. It pays a little every day and takes something off the faction’s prices for ships and equipment. Every ship you destroy adds its strength to your combat rating.'
	],
	facts: [['No salary over', `${formatCredits(SALARY_CAP)} in the bank`]],
	tables: [
		{
			title: 'Ranks',
			head: ['Standing', 'Rank', 'A day', 'Discount'],
			rows: RANKS.map(({ from, title, salary, discount }) => [
				signed(from),
				`${title} the faction`,
				salary ? formatCredits(salary) : 'Nothing',
				percent(discount)
			])
		},
		{
			title: 'Combat ratings',
			head: ['Points', 'Rating'],
			rows: RATINGS.map(({ from, name }) => [number(from), name])
		}
	]
});

const languages = (): CodexEntry => ({
	id: 'learning-languages',
	name: 'Learning languages',
	group: 'Dealing with people',
	description:
		'Ships will teach you some of their language if you ask, and people like it when you try.',
	text: [
		'Your skill is also the share of the words you understand when someone speaks it. The first lesson teaches the most, and later ones less.'
	],
	facts: [
		['First lesson', `+${LEARNING.lesson}`],
		['You can try speaking from', `${LEARNING.speaks}`],
		['When it goes well', `+${LEARNING.favor} standing`],
		['Talk alone gets you to', `${LEARNING.mostFavor} standing`]
	],
	tables: [
		{
			title: 'Chance that speaking it goes well',
			head: ['Skill', 'Level', 'Chance'],
			rows: [10, 25, 50, 75, LEARNING.most].map((skill) => [
				`${skill}`,
				skillName(skill),
				percent(speakingOdds(skill))
			])
		}
	]
});

const escorts = (): CodexEntry => ({
	id: 'escorts',
	name: 'Escorts',
	group: 'Dealing with people',
	description:
		'Other ships can fly with you. Hire a pilot in a bar, or capture a ship by boarding it.',
	text: [
		'A pilot on a contract leaves when it’s up, and is gone if their ship is lost. One you took on for good can be brought back.'
	],
	facts: [
		['Most at once', `${ESCORTS.most}, and ${ESCORTS.forMissions} more for missions`],
		[
			'A contract',
			`${ESCORTS.contractJumps} jumps for ${percent(ESCORTS.contractShare)} of the ship’s price, ${formatCredits(ESCORTS.leastFee)} at least`
		],
		['For good', `${percent(ESCORTS.keepShare)} of the ship’s price`],
		[
			'Bringing one back',
			`${percent(ESCORTS.revive.share)} of the ship’s price, ${formatCredits(ESCORTS.revive.least)} at least`
		],
		['Pilots in a bar', `${span(ESCORTS.pilots)}, changing every ${minutes(ESCORTS.crowdMs)}`]
	],
	tables: [
		{
			title: 'Orders',
			head: ['Order', 'What they do'],
			rows: ESCORT_ORDERS.map(({ label, does }) => [label, does])
		},
		{
			title: 'Formations',
			head: ['Formation', 'Where they fly'],
			rows: FORMATIONS.map(({ label, does }) => [label, does])
		}
	]
});

const seats = (): CodexEntry => ({
	id: 'crew-seats',
	name: 'Crew seats',
	group: 'Dealing with people',
	description:
		'Crew members help while they have a seat on your ship, and get better with every day in it.',
	facts: [
		['As good as they get after', `${SEASONED} days`],
		['Seats on Passenger pilot class ships', `${MOST_SEATS}, whatever their size`]
	],
	tables: [
		{
			title: 'Seats by size of ship',
			head: ['Size', 'Seats'],
			rows: SIZE_CLASSES.map((size) => [classLabel(size), `${CREW_SEATS[size.id]}`])
		}
	]
});

const prices = (): CodexEntry => ({
	id: 'prices',
	name: 'Market prices',
	group: 'Making money',
	description: 'A port sells what’s made there for less and pays more for what it needs.',
	text: [
		'Your own trading moves the price, and it slowly comes back. You pay the average along the way, so buying and selling the same load on the spot earns nothing.'
	],
	facts: [
		['Every 100 t you trade', `Moves the price ${percent(MARKET.impact * 100)}`],
		[
			'The furthest it goes',
			`${signed(MARKET.pressure[0] * 100)}% to ${signed(MARKET.pressure[1] * 100)}%`
		],
		['Halfway back after', `${MARKET.halfLife / 3600_000} hours`]
	],
	tables: [
		{
			title: 'Price levels',
			head: ['Level', 'Of the usual price'],
			rows: Object.entries(MARKET.levels).map(([level, share]) => [
				level[0].toUpperCase() + level.slice(1),
				percent(share)
			])
		}
	]
});

const events = (): CodexEntry => {
	const pushed = (id: SystemEventId) =>
		Object.entries(EVENT_EFFECTS[id].prices ?? {})
			.map(
				([good, shift]) =>
					`${GOODS[good as keyof typeof GOODS].name} ${signed(Math.round(shift * 100))}%`
			)
			.join(', ') || 'No change';
	const also = (id: SystemEventId) => {
		const { closed, scans, raid, interference } = EVENT_EFFECTS[id];
		return (
			[
				closed && 'Ports are closed',
				scans && 'Every patrol scans',
				raid && 'Pirates attack unprovoked',
				interference && `${percent(interference)} static on the radar`
			]
				.filter(Boolean)
				.join(', ') || 'Nothing else'
		);
	};
	return {
		id: 'events',
		name: 'Events',
		group: 'Making money',
		description:
			'Things happen in a system for a few hours at a time. The map shows them, and people in bars talk about them.',
		facts: [],
		tables: [
			{
				title: 'What each one does',
				head: ['Event', 'Lasts', 'Prices', 'Also'],
				rows: (Object.keys(EVENT_KINDS) as SystemEventId[]).map((id) => [
					EVENT_KINDS[id].name,
					`${span(EVENT_KINDS[id].hours)} hours`,
					pushed(id),
					also(id)
				])
			}
		]
	};
};

const fishing = (): CodexEntry => ({
	id: 'fishing',
	name: 'Space fishing',
	group: 'Making money',
	description: 'Cast a bobber on a line, wait for a bite, and click at the right moment.',
	text: [
		`The ${SHIPS.puffin.name} is the only ship that can fish. Its gear is built in, so there’s nothing to buy. X casts toward the pointer, and so does Cast line here in the right-click menu.`,
		'Something usually has a look at the bobber first. Wait for the real bite.',
		'Space fish aren’t fish. They’re what’s left of some very simple machines that were built to make more of themselves, and never stopped. Nobody remembers who made them or what for. By now they’re everywhere, and thickest of all on water worlds.',
		'There’s no bait either. The bobber is a beacon, and it repeats one particular algorithm that they can’t leave alone. Nobody is sure what it says to them.',
		'The line is long for a reason. Pulling them in over that much cable gives the ambient radiation time to sanitize them, so they’re safe to store.',
		'What people pay for is the nanoroe inside: the tiny builders a space fish uses to make the next one. So fishing is really salvage, except that the salvage comes to you.'
	],
	facts: [
		['The line reaches', `${FISHING.range} m past your hull`],
		['It snaps at', `${FISHING.snaps} m`],
		['Nibbles before a bite', span(FISHING.nibbles)],
		['Time to click', `${FISHING.bite} seconds`],
		['Fish in a ton', `${FISH_PER_TON}`]
	]
});

const miningMode = (): CodexEntry => ({
	id: 'mining-mode',
	name: 'Mining mode',
	group: 'Making money',
	shows: 'mining-turret',
	description:
		'Miner class ships have no guns. Space turns their mining tools on and off instead, and a small built-in turret defends them.',
	text: [
		'While mining mode is on, mining turrets pick rocks they have a clear line to and cut them up by themselves. Fixed mining lasers run whenever there’s a rock in front of them. Your top speed is a quarter lower until you turn it off. On the Vulture, Space does the same for the salvage gear.',
		'These ships only take tools: mining and salvage tools, tractor beams, repair turrets, breaching charges and repair bots.',
		'The defense turret is part of the ship, takes no space and can’t be sold. It fires by itself at ships that are after you, with mining mode on or off, and its shots go past everyone else. It’s enough against one light pirate, not more.',
		'Ships of other classes that carry guns next to their mining tools have a mining mode tile too. Click it to turn mining on and off, while Space only fires the guns. Mining turrets set to Auto work on rocks either way. Without any guns, hold Space to mine.',
		'Mining beams go past your own escorts and fighters. Any other ship in the way stops them.',
		'A rock gives a Miner class ship far more than it gives anyone else. The Miner, Grizzly, Wolverine and Overburden also fit 10 t of what only comes out of rocks, such as copper and gemstones, in 1 t of space. Any other ship still gets its share, rare gems included.'
	],
	facts: [
		['Miner class ships get', `${MINER_YIELD} times as much from a rock`],
		['Top speed while mining', `${percent(GEAR_PACE)} of the usual`],
		['Defense turret reaches', `${Math.round(rangeOf(WEAPONS['autocannon-turret']))} m`]
	]
});

const salvaging = (): CodexEntry => ({
	id: 'salvaging',
	name: 'Salvaging wrecks',
	group: 'Making money',
	shows: 'salvage-arm',
	description:
		'Most ships leave a wreck when they’re destroyed. With a salvage tool you can target it, cut it up for scrap, or tow it in and sell it whole.',
	text: [
		'On a ship with salvage tools and no guns, like the Vulture, Space turns the gear on and off. While it’s on, amber lights go around and it takes apart any wreck in reach, targeted or not. A class A tractor beam pulls in crates by itself too, but gives the pieces you cut off a while to drift over first. Your top speed is a quarter lower with the gear on. Off, the arms fold away and you get it back. If you carry guns as well, Space fires those, and your tools work on the targeted wreck by themselves once you’re close.',
		' What comes off drifts over to you. Some of it is machinery or electronics, and now and then a weapon or other equipment comes out in one piece. Salvage arms are gentler than cutters, but have to be right next to it. Cutters slowly draw a wreck in, harder the further off it is, and hardly at all once it’s close.',
		'Press B next to a wreck to put it on your tow line. It can be a lot bigger than your ship, but it slows you down. Land somewhere that buys scrap to sell it.',
		'Old wrecks drift in some systems far from the center of things. The map says which, for systems you’ve been to or have a chart of.',
		'When a lot of ships have been destroyed in one place, salvage ships usually turn up to clean up. They circle the edge of a fight until it’s over, and leave alone what you’re working on. If you fly with salvage tools yourself, they mostly stay away.'
	],
	facts: [
		['A wreck lasts', `${SALVAGE.life / 60} minutes, or longer while it’s worked on`],
		['An old one lasts', `${SALVAGE.oldLife / 60} minutes after someone arrives`],
		['You can tow', `${SALVAGE.pulls} times your own weight`],
		['Towing it in pays', `${percent(SALVAGE.towed)} of what the scrap is worth`],
		['Your own wreck', `Worth ${percent(SALVAGE.ownShare)} of what losing the ship cost you, at most`]
	],
	tables: [
		{
			title: 'What’s in a wreck',
			head: ['Ship', 'Salvage'],
			rows: TARGETS.map((id) => [SHIPS[id].name, `${salvageIn(id)} t`])
		}
	]
});

const gasClouds = (): CodexEntry => ({
	id: 'gas-clouds',
	name: 'Gas clouds and nebulae',
	group: 'Making money',
	shows: 'gas-scoop',
	description:
		'Systems inside a nebula on the map have gas drifting around in them. Ships clear it as they fly through, and a gas scoop puts it in your hold.',
	text: [
		'Without a gas scoop the gas just gets out of your way. With one it goes into the hold, as long as there’s room. Bigger ships sweep up more at a time. Ships built for water and chemicals carry the most gas.',
		'A few systems lie right inside a nebula. Nobody lives there, the radar is full of static and the gas is worth the most. A signal filter helps with the static.',
		'Where the gas is thickest, ships fade out of sight and off the radar before long, and whoever is after you has to search for you too. Firing gives a ship away, and so does a ping that passes over it.'
	],
	facts: [['Cleared gas is back after', `About ${Math.round(GAS_CLOUDS.returns / 60)} minutes`]],
	tables: [
		{
			title: 'Where to find what',
			head: ['Gas', 'Where', 'Usual price'],
			rows: [
				[
					GOODS.hydrogen.name,
					'The outer parts of a nebula',
					`${formatCredits(GOODS.hydrogen.base)} a ton`
				],
				[GOODS.xenon.name, 'Deep in a nebula', `${formatCredits(GOODS.xenon.base)} a ton`],
				[
					GOODS.plasma.name,
					'Inside one, where nobody lives',
					`${formatCredits(GOODS.plasma.base)} a ton`
				]
			]
		},
		{
			title: 'Nebulae with a system inside',
			head: ['Nebula', 'What to expect'],
			rows: Object.entries(INSIDE_NEBULAE).map(([id, { weather }]) => [
				nebulaAround(id) ?? '',
				NEBULA_NOTES[weather].name
			])
		},
		{
			title: 'What goes on in there',
			head: ['', 'What it does'],
			rows: Object.values(NEBULA_NOTES).map(({ name, about }) => [name, about])
		}
	]
});

const surveying = (): CodexEntry => ({
	id: 'surveying',
	name: 'Surveying planets',
	group: 'Making money',
	shows: 'survey-probes',
	description: `Drop probes on a planet until ${percent(SURVEY.cover)} of it has been scanned.`,
	text: [
		'You only see half of a planet. Aim a probe a little past the edge and it swings around to land on the other half. Your first survey of each planet pays, and so do missions that ask for one.'
	],
	facts: [
		['Between two probes', `${SURVEY.reload} seconds`],
		['An unfinished scan is kept', `${SURVEY.keep} seconds`]
	],
	tables: [
		{
			title: 'What a first survey pays',
			head: ['Kind of world', 'Pays'],
			rows: Object.values(PLANET_CLASSES)
				.sort((a, b) => b.pay - a.pay)
				.map(({ name, pay }) => [name, formatCredits(pay)])
		}
	]
});

const tribute = (): CodexEntry => ({
	id: 'tribute',
	name: 'Tribute',
	group: 'Making money',
	description:
		'Demand tribute from a station and it sends out its defenders. Beat every wave and it pays you each day.',
	text: [
		'Stations with a higher tech level send out more and heavier ships. They don’t take you seriously without the combat rating for it, and whoever runs the station won’t forget it.'
	],
	facts: [
		['Most stations that pay you', `${TRIBUTE.most}`],
		[
			'Pays a day',
			`${formatCredits(TRIBUTE.perTech)} a tech level, and more for tougher defenders`
		],
		['For demanding', `${signed(TRIBUTE.demand)} standing`],
		['For winning', `${signed(TRIBUTE.won)} standing`]
	],
	tables: [
		{
			title: 'The rating it takes',
			head: ['Tech level', 'Combat rating'],
			rows: TRIBUTE.ratings.map((rating, i) => [`${i + 1}`, RATINGS[rating].name])
		}
	]
});

const prison = (): CodexEntry => ({
	id: 'prison',
	name: 'Prison',
	group: 'Dealing with people',
	description:
		'Land with contraband at a port that doesn’t trust you, and you can end up in a prison colony.',
	text: ['Work the days off, pay for them, or earn enough favors to sneak out.'],
	facts: [
		['Searched at', `${signed(PRISON.wanted)} standing or lower`],
		['A sentence', `${PRISON.days} days`],
		['Buying off a day', formatCredits(PRISON.fine)],
		['Favors to sneak out', `${PRISON.favors}`],
		['Sneaking out', `${signed(PRISON.escape)} standing`]
	]
});

const arena = (): CodexEntry => ({
	id: 'arena',
	name: 'The arena',
	group: 'Making money',
	description: 'Pick a ship and fight one wave after another for points and a prize.',
	facts: [
		['Repaired between waves', `${percent(ARENA.mended)} of the hull damage`],
		['A quick win', 'Up to double the points'],
		['No bonus after', `${ARENA.fast} seconds`],
		['Prize', `${formatCredits(ARENA.prize)} for each cleared wave, times its number`]
	]
});

/** How the game works, with the numbers it goes by. */
export const mechanics = (): CodexEntry[] => [
	boarding(),
	disabling(),
	shields(),
	heat(),
	energy(),
	guidance(),
	jumping(),
	gravity(),
	pinging(),
	losing(),
	law(),
	ranks(),
	escorts(),
	seats(),
	languages(),
	prison(),
	prices(),
	events(),
	surveying(),
	fishing(),
	miningMode(),
	salvaging(),
	gasClouds(),
	tribute(),
	arena()
];

type Job = Pick<CodexEntry, 'description' | 'text' | 'facts' | 'tables'>;

const bySize = (
	title: string,
	head: string[],
	cells: (work: (typeof CLASS_WORK)['small']) => string[]
) => ({
	title,
	head: ['Size', ...head],
	rows: SIZE_CLASSES.map((size) => [classLabel(size), ...cells(CLASS_WORK[size.id])])
});

/** Every kind of mission has to be here, so a new kind can't be left out. */
const JOBS: Record<MissionKind, () => Job> = {
	delivery: () => ({
		description: 'Take a load to another port.',
		text: [
			'Now and then a load has a catch. It might grow, melt, blow up when your hull is hit, or have to be there in a few minutes. Those pay more.'
		],
		facts: [
			['Usual reach', `Up to ${MISSIONS.reach} jumps`],
			['Long contracts', `${percent(MISSIONS.farShare)} of them, up to ${MISSIONS.farReach} jumps`],
			['In a hurry', `${percent(MISSIONS.rushShare)} of them, for ${MISSIONS.rushPay}× the pay`]
		],
		tables: [
			bySize('By size of ship', ['Load', 'Fee', 'Each jump'], ({ tons, fee, perJump }) => [
				`${span(tons)} t`,
				formatCredits(fee),
				formatCredits(perJump)
			]),
			{
				title: 'Loads with a catch',
				head: ['Kind', 'What it does', 'Pays'],
				rows: [
					...(['breeds', 'melts', 'volatile'] as const).map((trait) => [
						CARGO_TRAITS[trait].label,
						CARGO_TRAITS[trait].about,
						`${SPECIAL.pay[trait]}×`
					]),
					[
						'Timed',
						'Has to arrive before the clock runs out for the full pay',
						`${SPECIAL.pay.timed}×`
					]
				],
				note: `A volatile load takes ${percent(VOLATILE_BLAST)} of your hull with it.`
			}
		]
	}),
	bulk: () => ({
		description: 'Move enough for a whole planet or station in one trip.',
		text: [
			`Only ${CAREERS.find(({ id }) => id === BULK.career)!.name} ships can take these. Each contract nearly fills one of them, and pays by what that ship costs. Bigger ones can take the smaller contracts too.`
		],
		facts: [
			['Kinds', 'Resupplying planets, repairing stations and setting up colonies'],
			['Reach', `Up to ${MISSIONS.reach} jumps`],
			['In a hurry', `${percent(BULK.rushShare)} of them, for ${BULK.rushPay}× the pay`]
		],
		tables: [
			{
				title: 'By ship',
				head: ['Sized for', 'Load', 'Pay, 2 jumps away'],
				rows: bulkShips().map((ship) => {
					const loads = BULK.load.map((share) => bulkTons(ship, share));
					return [
						ship.name,
						`${loads.map(number).join(' to ')} t`,
						loads.map((tons) => formatCredits(bulkPay(ship, tons, 2))).join(' to ')
					];
				})
			}
		]
	}),
	smuggling: () => ({
		description: 'Bring contraband to a port where it’s illegal.',
		text: [
			'Any ship can take these. If a patrol scans you, though, it takes the load and fines you, and you lose the job. Patrols can’t scan Freelancer ships.',
			'Some have to be there a day sooner than a ship that goes one system at a time can manage. Those pay the most.'
		],
		facts: [
			['Pays', `${SMUGGLING.pay}× what an honest delivery of the same load does`],
			['Reach', `${span(SMUGGLING.reach)} jumps`],
			[
				'In a hurry',
				`${percent(SMUGGLING.rushShare)} of those ${SMUGGLING.rushFrom} jumps away or further, for ${SMUGGLING.rushPay}× the pay`
			]
		]
	}),
	passengers: () => ({
		description: 'Fly people to another port. Each of them needs a seat.',
		facts: [
			['Each passenger', `Adds up to ${formatCredits(MISSIONS.perPassenger)} a jump`],
			['Usual reach', `Up to ${MISSIONS.reach} jumps`]
		],
		tables: [
			bySize('By size of ship', ['Groups'], ({ parties }) => [
				parties.map(({ share, size }) => `${span(size)} people (${percent(share)})`).join(' or ')
			])
		]
	}),
	bounty: () => ({
		description: 'Find an outlaw’s ships, destroy them and come back for the reward.',
		facts: [['Harder ones', 'Come up less often']],
		tables: [
			bySize('By size of ship', ['Who it can be, easiest first'], ({ squads }) => [
				squads
					.map(({ squad, pay }) => `${MISSION_SQUADS[squad].leader.name} for ${formatCredits(pay)}`)
					.join(', ')
			])
		]
	}),
	strike: () => ({
		description:
			'Someone in a bar wants a score settled, and doesn’t want it on the mission board.',
		text: ['It works like a bounty, and pays more.'],
		facts: [['Offered', 'In bars']]
	}),
	repair: () => ({
		description:
			'Take a repair crew to a port where something has broken, then come back for the pay.',
		facts: [['Pay', 'Twice the usual fee, and the jumps both ways']],
		tables: [bySize('By size of ship', ['Crew'], ({ crew }) => [`${span(crew)} people`])]
	}),
	service: () => ({
		description: 'Work for whoever runs the system: sealed dispatches, or outlaws to clear out.',
		text: [
			'It pays less in credits than the same work for anyone else, but it’s how you gain standing with a faction.'
		],
		facts: [
			['Offered', `Above ${signed(MISSIONS.serviceStanding)} standing`],
			[
				'Failing or giving up',
				`Costs ${percent(MISSIONS.favorLost)} of the standing it would have paid`
			]
		]
	}),
	salvage: () => ({
		description:
			'A wreck has survivors to take home, or freight that somebody is still waiting for.',
		facts: [
			['Found', 'By boarding a ship without power'],
			['Chance', `${percent(ENCOUNTERS.boarding)} for a ship that has any work aboard`]
		]
	}),
	capture: () => ({
		description:
			'Hand over the crew of a ship that attacked you, or take back what a pirate stole.',
		facts: [
			['Found', 'By boarding a pirate, or a ship you were fighting'],
			['Chance', `${percent(ENCOUNTERS.boarding)} for a ship that has any work aboard`]
		]
	}),
	survey: () => ({
		description: 'Survey a planet with probes and bring the data back.',
		facts: [
			['Needs', 'A survey probe launcher'],
			[
				'Pay',
				`${formatCredits(SURVEY.fee)}, and ${formatCredits(SURVEY.perJump)} a jump, on top of the survey itself`
			]
		]
	}),
	patrol: () => ({
		description: `A faction rents you a ${SHIPS[PATROL_WORK.ship].name} with a contraband scanner. Search ships until one has something illegal aboard.`,
		text: ['Target a ship and stay close to it for a few seconds. Navy ships don’t count.'],
		facts: [
			['Ships to search', `${span(PATROL_WORK.searches)} at most`],
			['Reach', `Up to ${PATROL_WORK.reach} jumps`],
			['Standing', signed(PATROL_WORK.favor)],
			['Ship', SHIPS[PATROL_WORK.ship].name]
		]
	}),
	search: () => ({
		description: 'Follow clues from port to port to find someone, or something.',
		text: ['The clues never name the next place, and nothing marks it on the map.'],
		facts: [
			['Ports on the trail', span(SEARCH.stops)],
			['Jumps between them', span(SEARCH.apart)],
			['Pay', `${formatCredits(SEARCH.fee)}, and ${formatCredits(SEARCH.perJump)} a jump`]
		]
	}),
	tour: () => ({
		description: 'Fly passengers past a few sights and bring them home again.',
		text: [
			`They tip for a good trip. Each thing they complain about takes the same share off the tip, once: ${Object.values(
				COMPLAINTS
			)
				.map(({ name }) => name)
				.join(', ')}.`
		],
		facts: [
			['Sights', span(TOURS.sights)],
			['Seeing one takes', `${TOURS.seconds} seconds within ${TOURS.near} m`],
			['Fare', `${percent(TOURS.fare)} of a plain trip’s`],
			['Tip', `Up to ${percent(TOURS.tip)} of the fare`]
		]
	}),
	tow: () => ({
		description: 'Find a ship that has lost its engines and tow it to a port.',
		text: [
			'It’s marked in yellow once you’re in its system. Get beside it, slow down and attach a tow line: right-click it, or press B while it’s your target.',
			'It comes through hyperspace with you. You’re slower and turn less quickly until you let go, more so the heavier it is, and it can’t shoot back at anyone. If it’s destroyed, the mission fails.'
		],
		facts: [
			['At once', 'One'],
			['Ship to tow', 'The same size as the mission is for'],
			['Pay', 'By the jumps to the ship and on to the port']
		]
	}),
	escort: () => ({
		description:
			'Fly with a science ship while it visits what’s on its list, and get it home in one piece.',
		facts: [['Pay', `${SPECIAL.company}× a plain trip`]]
	}),
	story: () => ({
		description: 'Some people have more than one job for you, and remember how the last one went.',
		facts: [['Found', 'By talking to people']]
	}),
	project: () => ({
		description:
			'Everyone works on the same thing together, such as bringing supplies to rebuild a station.',
		facts: [['Finished', 'When enough pilots have delivered']]
	})
};

/** What a mission can be put together from, for whoever is planning new ones. */
const pieces = (): CodexEntry => ({
	id: 'mission-pieces',
	name: 'What missions are made of',
	group: 'For planning new missions',
	secret: true,
	description:
		'Everything the game can already do in a mission. Any of these can go together in one.',
	facts: [
		['Offered', 'On a board, in a bar, over the radio or by boarding a ship'],
		['Most at once', `${MISSIONS.most}`],
		['Boards change every', minutes(MISSIONS.boardMs)],
		['Ships that hail with work', percent(ENCOUNTERS.ships)],
		['Risky work brings a hunter', percent(ENCOUNTERS.hunted)]
	],
	tables: [
		{
			title: 'Pieces',
			head: ['Piece', 'What it can do'],
			rows: [
				['Places', 'Somewhere to go, and somewhere else to come back to for the pay'],
				['Cargo', 'Goods or passengers, picked up at the start or on the way'],
				['Cargo that changes', 'Grows, melts or blows up'],
				['Deadline', 'Days for the whole mission, or seconds for the full pay'],
				['Ships to deal with', 'A squad waiting in a system, to destroy or to board'],
				['Someone after you', 'A hunter who turns up along the way'],
				['Ships that join you', `Up to ${ESCORTS.forMissions}, some of them already damaged`],
				['Borrowed ship', 'The pilot flies something else until it’s over'],
				['Survey', 'A planet to scan with probes'],
				['Searching ships', 'Looking through holds until one has contraband'],
				['Ship to tow', 'One without engines, to find, hook up and bring to a port'],
				['Trail of clues', 'Ports to find without markers'],
				['Sights', 'Things to fly past, with a tip for a calm trip'],
				['No fighting', 'Extra pay if nobody shoots'],
				['Rewards', 'Credits, standing with a faction, or a license'],
				['Size of ship', 'Only for ships of a size or bigger']
			]
		},
		{
			title: 'Squads',
			head: ['Squad', 'Ships', 'Strength'],
			rows: Object.values(MISSION_SQUADS).map((squad) => [
				squad.leader.name,
				[
					SHIPS[squad.leader.ship].name,
					...(squad.wings as { ship: ShipClassId; count: number[] }[]).map(
						({ ship, count }) => `${span([count[0], count[1]])} × ${SHIPS[ship].name}`
					)
				].join(', '),
				number(Math.round(squadStrength(squad)))
			])
		}
	]
});

/** A page for every kind of mission, and for the admin what they're made of. */
export const missionGuide = (admin: boolean): CodexEntry[] => [
	...(Object.keys(MISSION_KINDS) as MissionKind[]).map((kind) => ({
		id: kind,
		name: MISSION_KINDS[kind],
		group: 'Kinds of missions',
		...JOBS[kind]()
	})),
	...(admin ? [pieces()] : [])
];
