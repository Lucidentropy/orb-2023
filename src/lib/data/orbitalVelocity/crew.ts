import type {
	CrewBonusId,
	CrewBook,
	CrewId,
	CrewMember,
	GoodId,
	Mission,
	PilotSave,
	RecordId,
	ShipClassId,
	ShipStats,
	SizeClassId
} from '$lib/types/orbitalVelocity';
import { GOOD_IDS } from './goods';
import { isObject } from './lookTuning';
import { hasFullComplement } from './shipCareers';
import { flownStats, SHIPS } from './ships';
import { sizeClassOf } from './sizeClasses';

/** How many crew each size of ship has seats for. */
export const CREW_SEATS: Record<SizeClassId, number> = {
	small: 1,
	light: 2,
	medium: 3,
	heavy: 4,
	capital: 5,
	supercapital: 5
};

export const MOST_SEATS = Math.max(...Object.values(CREW_SEATS));

/** The days in a seat after which a crew member is as good as they get. */
export const SEASONED = 60;

const share = (value: number) => `${Math.round(value * 100)}%`;

/** What each bonus says it does, at a share of 0 to 1. */
export const CREW_BONUSES: Record<CrewBonusId, (value: number) => string> = {
	reload: (value) => `Weapons reload ${share(value)} faster`,
	power: (value) => `Weapon power recharges ${share(value)} faster`,
	shields: (value) => `Shield recharges ${share(value)} faster`,
	hull: (value) => `Mends ${share(value)} of the hull a minute`,
	armor: (value) => `Weapons do ${share(value)} less damage to you`,
	cooling: (value) => `Ship cools ${share(value)} faster`,
	speed: (value) => `+${share(value)} top speed`,
	acceleration: (value) => `+${share(value)} acceleration`,
	turning: (value) => `Turns ${share(value)} faster`,
	fuel: (value) => `Jumps use ${share(value)} less fuel`,
	afterburner: (value) => `Afterburner uses ${share(value)} less fuel`,
	capture: (value) => `+${share(value)} better odds of capturing ships`,
	plunder: (value) => `+${share(value)} credits from boarded ships`,
	scans: (value) => `${share(value)} fewer patrols scan your hold`,
	fines: (value) => `Fines are ${share(value)} lower`,
	profit: (value) => `+${share(value)} profit on goods you sell`,
	missions: (value) => `+${share(value)} mission pay`,
	surveys: (value) => `+${share(value)} pay for survey data`,
	lessons: (value) => `Language lessons teach ${share(value)} more`,
	income: (value) => `+${share(value)} from tribute and salaries`,
	pings: (value) => `Radar pings are ready ${share(value)} sooner`
};

/** Everyone who can join a pilot's crew. There's only one of each, and no two have the same bonus. */
export const CREW: Record<CrewId, CrewMember> = {
	sam: {
		name: 'Sam Tuck',
		role: 'Ex-pirate',
		about:
			'Flew with pirates for nine years and got left behind when the ship lost power. Still knows most of them by name.',
		helmet: {
			id: 'corsair',
			colors: { shell: '#3b3f45', trim: '#b8452e', visor: '#e0b04a', suit: '#5b4636' }
		},
		bonus: { kind: 'plunder', from: 0.05, to: 0.25 },
		truce: true,
		find: { in: 'boarding', faction: 'pirates', chance: 0.12, sure: 12 },
		hint: 'Hiding aboard a pirate ship that has lost power. Board enough of them and you’ll run into Sam.',
		quote:
			'Don’t shoot. They left without me. I can tell you where the safe is, and I can tell the others to leave you alone.'
	},
	marta: {
		name: 'Marta Crane',
		role: 'Gunner',
		about: 'Served twenty years on the guns of a Bastion cruiser. Counts reloads in her sleep.',
		helmet: {
			id: 'trooper',
			colors: { shell: '#46607a', trim: '#d9dee3', visor: '#e2703a', suit: '#2f3d4c' }
		},
		bonus: { kind: 'reload', from: 0.05, to: 0.25 },
		find: {
			in: 'bar',
			port: 'muster-station-1',
			when: ({ record }) => (record.shipsDestroyed ?? 0) >= 25,
			waits: 'Come back when you’ve been in some real fights. Say, 25 ships.'
		},
		hint: 'Drinks at the bar on the Muster Wheel. Only flies with pilots who have destroyed 25 ships.',
		quote: 'You’re slow between shots. Everyone is. I can fix that.'
	},
	greta: {
		name: 'Greta Hollis',
		role: 'Reactor tech',
		about: 'Rewires anything she’s allowed near, and some things she isn’t.',
		helmet: {
			id: 'lab',
			colors: { shell: '#e8e6df', trim: '#3f8f6b', visor: '#7fe0b0', suit: '#c9b98f' }
		},
		bonus: { kind: 'power', from: 0.05, to: 0.25 },
		find: {
			in: 'bar',
			port: 'quartermaster-station-2',
			when: ({ record }) => (record.outfitSpend ?? 0) >= 50_000,
			waits: 'What have you got on that ship? No, never mind. Buy some proper equipment first.'
		},
		hint: 'At the bar on the Quartermaster Ring. Wants to see 50,000 cr spent on equipment first.',
		quote: 'That’s good equipment, and whoever wired it up should be ashamed. Give me a week.'
	},
	milo: {
		name: 'Milo Penhallow',
		role: 'Shield tech',
		about: 'Hums while he works, always the same song. The shield seems to like it.',
		helmet: {
			id: 'fishbowl',
			colors: { shell: '#d8dde2', trim: '#4a8fd0', visor: '#9fd4ff', suit: '#e07b39' }
		},
		bonus: { kind: 'shields', from: 0.05, to: 0.25 },
		find: { in: 'missions', kinds: ['repair', 'service'], chance: 0.15, sure: 8 },
		hint: 'Works on repair crews. Finish repair missions and faction work until he asks to come along.',
		quote: 'We’re done here, and I was thinking. You’ve got a free bunk, and your shield hums flat.'
	},
	ingrid: {
		name: 'Ingrid Bloom',
		role: 'Salvager',
		about:
			'Has lived inside more wrecks than ships. Can patch a hull with whatever is lying around.',
		helmet: {
			id: 'welder',
			colors: { shell: '#8a6a3c', trim: '#2c2f33', visor: '#ffcf5a', suit: '#6d3b2a' }
		},
		bonus: { kind: 'hull', from: 0.05, to: 0.25 },
		find: { in: 'missions', kinds: ['salvage'], chance: 0.25, sure: 5 },
		hint: 'Follows salvage work around. Finish salvage missions until the two of you meet.',
		quote: 'I got here first, but you’ve got a ship and I’ve got a welder. Let’s call it even.'
	},
	bruno: {
		name: 'Bruno Stroud',
		role: 'Armorer',
		about: 'Was hit by a missile once and took it personally.',
		helmet: {
			id: 'bucket',
			colors: { shell: '#6f7680', trim: '#a33a34', visor: '#f2e6c8', suit: '#3a3f46' }
		},
		bonus: { kind: 'armor', from: 0.03, to: 0.15 },
		find: { in: 'missions', kinds: ['bounty', 'strike'], chance: 0.12, sure: 8 },
		hint: 'Looks for pilots who get shot at. Finish bounty and strike missions until he turns up.',
		quote: 'I saw the dents when you came in. You’re angling your plates wrong. Let me show you.'
	},
	fenn: {
		name: 'Fenn Garrow',
		role: 'Stoker',
		about: 'Kept Strata furnaces running for years. Finds everywhere else a bit cold.',
		helmet: {
			id: 'diver',
			colors: { shell: '#2f6f73', trim: '#d98a3d', visor: '#ffb36b', suit: '#4a4038' }
		},
		bonus: { kind: 'cooling', from: 0.1, to: 0.4 },
		find: { in: 'boarding', faction: 'teal', chance: 0.12, sure: 8 },
		hint: 'Stuck in the engine room of a Strata Consolidated ship. Board ones that have lost power.',
		quote:
			'Is it over? They told me to stay with the reactor. Nobody told me what to do after that.'
	},
	hattie: {
		name: 'Hattie Rusk',
		role: 'Retired racer',
		about: 'Won the Lantern Run four times. Banned from it once.',
		helmet: {
			id: 'rally',
			colors: { shell: '#d2453a', trim: '#f4f1e8', visor: '#2b2f3a', suit: '#d2453a' }
		},
		bonus: { kind: 'speed', from: 0.03, to: 0.12 },
		find: { in: 'missions', kinds: ['passengers', 'tour'], chance: 0.1, sure: 10 },
		hint: 'Travels as a passenger these days. Finish passenger missions until she likes how you fly.',
		quote:
			'That wasn’t bad. You brake too early. I think I’ll stay aboard until you stop doing that.'
	},
	dill: {
		name: 'Dill Haverty',
		role: 'Rescue pilot',
		about: 'Used to pick up escape pods. Got tired of arriving afterward.',
		helmet: {
			id: 'heron',
			colors: { shell: '#e8a13a', trim: '#3c4048', visor: '#cfe8f5', suit: '#d9602f' }
		},
		bonus: { kind: 'acceleration', from: 0.05, to: 0.25 },
		find: {
			in: 'bar',
			port: 'lantern-station-1',
			when: ({ record }) => (record.timesDestroyed ?? 0) >= 1,
			waits: 'You’ve never lost a ship? Then you don’t need me yet.'
		},
		hint: 'At the bar in Lantern Spaceport. Looks after pilots who have lost a ship.',
		quote:
			'I read the report on your ship. You had time to get out of there, you just didn’t have the push.'
	},
	ada: {
		name: 'Ada Thorne',
		role: 'Helmsman',
		about: 'Docked a bulk hauler sideways on a bet, and has been turning down jobs ever since.',
		helmet: {
			id: 'fighter',
			colors: { shell: '#f0efe9', trim: '#6a4fa3', visor: '#b9a4f0', suit: '#4b4f5c' }
		},
		bonus: { kind: 'turning', from: 0.05, to: 0.25 },
		find: {
			in: 'bar',
			port: 'ember-station-1',
			when: ({ record }) => (record.jumps ?? 0) >= 40,
			waits: 'You’re still new at this. Make 40 jumps and then ask me again.'
		},
		hint: 'At the bar in Low Ember Spaceport. Talks to pilots with 40 jumps behind them.',
		quote: 'Forty jumps and the hull’s still straight. All right, move over.'
	},
	per: {
		name: 'Per Anders',
		role: 'Fisher',
		about: 'Has been out here longer than most of the stations. Never in a hurry, always on time.',
		helmet: {
			id: 'angler',
			colors: { shell: '#3f6a58', trim: '#d8c48a', visor: '#fff0a8', suit: '#7a6a4a' }
		},
		bonus: { kind: 'fuel', from: 0.05, to: 0.25 },
		find: { in: 'record', count: 'fishCaught', chance: 0.08, sure: 12 },
		hint: 'Goes where the space fish are. Keep fishing and he’ll come over to look at your catch.',
		quote: 'Nice one. You burned a lot of fuel to get out here, though. There’s a trick to it.'
	},
	bo: {
		name: 'Bo Granger',
		role: 'Rock miner',
		about: 'Steers by burning things off in short bursts, and explains it at length.',
		helmet: {
			id: 'prospector',
			colors: { shell: '#c9a23b', trim: '#3a3a3a', visor: '#fff3c4', suit: '#5c5348' }
		},
		bonus: { kind: 'afterburner', from: 0.1, to: 0.5 },
		find: { in: 'record', count: 'rocksBroken', chance: 0.02, sure: 60 },
		hint: 'Works alone in the asteroids. Break enough rocks and you’ll break one Bo was sitting on.',
		quote: 'Hey! I was on that one! Well, you owe me a ride now.'
	},
	lev: {
		name: 'Lev Dorran',
		role: 'Card player',
		about: 'Talked his way onto every ship he’s ever owned, and lost all of them at dice.',
		helmet: {
			id: 'die',
			colors: { shell: '#f3efe4', trim: '#b02a3a', visor: '#1f2226', suit: '#2f2a3a' }
		},
		bonus: { kind: 'capture', from: 0.05, to: 0.25 },
		find: {
			in: 'bar',
			port: 'gull-2',
			when: ({ record }) => (record.gamesPlayed ?? 0) >= 10,
			waits: 'I don’t talk to people who don’t play. Throw some dice, ten games or so.'
		},
		hint: 'At the bar on Gull II. Only talks to people who have played 10 games of dice.',
		quote: 'You lose well. That’s rare. Most crews will hand you their ship if you ask them right.'
	},
	oona: {
		name: 'Oona Flint',
		role: 'Smuggler',
		about: 'Knows where every patrol eats lunch.',
		helmet: {
			id: 'crate',
			colors: { shell: '#2b2d33', trim: '#7a2f45', visor: '#9be08a', suit: '#3b3340' }
		},
		bonus: { kind: 'scans', from: 0.1, to: 0.5 },
		find: {
			in: 'bar',
			port: 'farthing-station-1',
			when: ({ record }) => (record.timesFined ?? 0) >= 1,
			waits: 'Clean record? Then I don’t know what you’re talking about.'
		},
		hint: 'At the bar in Farthing Market. Trusts people who have been caught with contraband.',
		quote: 'I heard they fined you. Amateur. Next time, you go when I say go.'
	},
	perpetua: {
		name: 'Perpetua Finch',
		role: 'Lawyer',
		about: 'Has read every faction’s laws all the way through, which none of the factions have.',
		helmet: {
			id: 'parade',
			colors: { shell: '#20242c', trim: '#c8b06a', visor: '#e9e3d2', suit: '#20242c' }
		},
		bonus: { kind: 'fines', from: 0.1, to: 0.5 },
		find: {
			in: 'bar',
			port: 'sol-orbital',
			when: ({ record }) => (record.finesPaid ?? 0) >= 2000,
			waits: 'You’ve hardly paid a fine in your life. Come back when they’ve really had you.'
		},
		hint: 'At the bar on Earth Orbital. Takes on pilots who have paid 2,000 cr in fines.',
		quote: 'You paid that? All of it? Oh dear. Don’t say another word without me.'
	},
	benno: {
		name: 'Benno Lark',
		role: 'Trader',
		about: 'Remembers the price of everything he has ever sold, and will tell you.',
		helmet: {
			id: 'trucker',
			colors: { shell: '#b98a2f', trim: '#efe6cf', visor: '#6b4a2a', suit: '#7d5a34' }
		},
		bonus: { kind: 'profit', from: 0.05, to: 0.25 },
		find: {
			in: 'bar',
			port: 'rivet-station-1',
			when: ({ record }) => (record.tonsSold ?? 0) >= 200,
			waits: 'Sell something first. 200 tons, any goods you like, and then we’ll talk.'
		},
		hint: 'At the bar in Rivet Market. Talks business with pilots who have sold 200 tons of goods.',
		quote: 'You sold it for how much? No, no. From now on, I do the talking.'
	},
	wes: {
		name: 'Wes Tolliver',
		role: 'Dispatcher',
		about: 'Spent years writing the job offers, so he knows how much they leave out.',
		helmet: {
			id: 'standard',
			colors: { shell: '#d8d2c2', trim: '#3f7f9c', visor: '#f0b35a', suit: '#3f7f9c' }
		},
		bonus: { kind: 'missions', from: 0.05, to: 0.25 },
		find: { in: 'missions', kinds: ['delivery'], chance: 0.06, sure: 15 },
		hint: 'Hands out deliveries. Keep finishing them and one day he’ll quit and come with you.',
		quote:
			'You’re the only one who brings these in on time. They always pay less than they could, too.'
	},
	cora: {
		name: 'Cora Maddox',
		role: 'Cartographer',
		about: 'Draws every map by hand first. Won’t say why.',
		helmet: {
			id: 'test',
			colors: { shell: '#4f7a5b', trim: '#e9dcc0', visor: '#8fd0e6', suit: '#8a7350' }
		},
		bonus: { kind: 'surveys', from: 0.1, to: 0.5 },
		find: { in: 'record', count: 'planetsSurveyed', chance: 0.15, sure: 8 },
		hint: 'Out surveying the same planets as you. Survey new ones until your probes find her.',
		quote:
			'Those are your probes? They’ve been circling my camp all morning. Your maps are terrible.'
	},
	oswin: {
		name: 'Oswin Tace',
		role: 'Translator',
		about: 'Speaks nine languages and is quiet in all of them.',
		helmet: {
			id: 'wasp',
			colors: { shell: '#7a8c4a', trim: '#e6dfc4', visor: '#d8f07a', suit: '#5d5a40' }
		},
		bonus: { kind: 'lessons', from: 0.2, to: 1 },
		find: {
			in: 'bar',
			port: 'quillon-station-1',
			when: ({ languages }) => Object.values(languages).filter((skill) => skill >= 20).length >= 2,
			waits: 'You only speak the one, don’t you? Learn a fifth of two others and come see me.'
		},
		hint: 'At the bar in Quillon Habitat. Likes people who know 20% of two languages.',
		quote: 'Your accent is dreadful, in both. I would be glad to help.'
	},
	alder: {
		name: 'Alder Whitlock',
		role: 'Collector',
		about: 'Collects what’s owed. Very polite about it, which makes it worse.',
		helmet: {
			id: 'tophat',
			colors: { shell: '#2a2a33', trim: '#8c2f45', visor: '#d9c7a0', suit: '#3d2f3f' }
		},
		bonus: { kind: 'income', from: 0.1, to: 0.5 },
		find: { in: 'record', count: 'portsDominated', chance: 1, sure: 1 },
		hint: 'Works for whoever is owed the most. Make a station pay you tribute and he’ll offer his services.',
		quote: 'I understand this port pays you now. Allow me to make sure that it does.'
	},
	dov: {
		name: 'Dov Marlin',
		role: 'Test pilot',
		about: 'Flies into places to see if they come out somewhere. So far they all have.',
		helmet: {
			id: 'dummy',
			colors: { shell: '#e0c23a', trim: '#2f3440', visor: '#8fe0e8', suit: '#56606e' }
		},
		bonus: { kind: 'pings', from: 0.05, to: 0.25 },
		find: { in: 'story' },
		hint: 'Nobody has heard from him in a while. A friend of his drinks in the bars around Home.',
		quote: 'I know the way back out. I’ll need a proper seat, though, and something to hold on to.'
	}
};

export const CREW_IDS = Object.keys(CREW) as CrewId[];
export const isCrew = (id: unknown): id is CrewId =>
	typeof id === 'string' && Object.hasOwn(CREW, id);

export const NEW_CREW: CrewBook = { days: {}, seats: [], tries: {}, paid: {} };

export const seatsOn = (shipClass: ShipClassId): number =>
	hasFullComplement(shipClass) ? MOST_SEATS : CREW_SEATS[sizeClassOf(SHIPS[shipClass]).id];

/** Who's aboard. Those past the last seat wait for a bigger ship. */
export const aboard = ({ seats }: CrewBook, shipClass: ShipClassId): CrewId[] =>
	seats.slice(0, seatsOn(shipClass));

/** What a crew member's bonus comes to after some days in a seat, in whole percents. */
export function bonusAfter(id: CrewId, days: number): number {
	const { from, to } = CREW[id].bonus;
	return Math.floor((from + (to - from) * Math.min(1, days / SEASONED)) * 100 + 1e-6) / 100;
}

export const bonusText = (id: CrewId, days: number): string =>
	CREW_BONUSES[CREW[id].bonus.kind](bonusAfter(id, days));

/** What the crew aboard adds of one kind, from 0. */
export function crewBonus(crew: CrewBook, shipClass: ShipClassId, kind: CrewBonusId): number {
	const id = aboard(crew, shipClass).find((one) => CREW[one].bonus.kind === kind);
	return id ? bonusAfter(id, crew.days[id] ?? 0) : 0;
}

/** What a boarded ship's safe comes to with the crew aboard. */
export const plunderedCredits = (credits: number, crew: CrewBook, shipClass: ShipClassId): number =>
	Math.round(credits * (1 + crewBonus(crew, shipClass, 'plunder')));

/** Whether someone aboard keeps the pirates off the pilot's back. */
export const pirateTruce = (crew: CrewBook, shipClass: ShipClassId): boolean =>
	aboard(crew, shipClass).some((id) => CREW[id].truce);

/** A ship's stats with its crew aboard. */
export function crewedStats(stats: ShipStats, crew: CrewBook, shipClass: ShipClassId): ShipStats {
	const more = (kind: CrewBonusId) => 1 + crewBonus(crew, shipClass, kind);
	return flownStats(SHIPS[shipClass], {
		...stats,
		maxSpeed: stats.maxSpeed * more('speed'),
		acceleration: stats.acceleration * more('acceleration'),
		turnRate: stats.turnRate * more('turning')
	});
}

/** Someone new in the crew, in a seat if there's one free. */
export function withCrew(crew: CrewBook, id: CrewId, shipClass: ShipClassId): CrewBook {
	if (id in crew.days) return crew;
	const tries = { ...crew.tries };
	delete tries[id];
	const free = crew.seats.length < seatsOn(shipClass);
	return {
		...crew,
		days: { ...crew.days, [id]: 0 },
		seats: free ? [...crew.seats, id] : crew.seats,
		tries
	};
}

/** Another day in their seats for those aboard. */
export function crewAfterDay(crew: CrewBook, shipClass: ShipClassId): CrewBook {
	const serving = aboard(crew, shipClass).filter((id) => (crew.days[id] ?? 0) < SEASONED);
	if (!serving.length) return crew;
	const served = serving.map((id) => [id, (crew.days[id] ?? 0) + 1]);
	return { ...crew, days: { ...crew.days, ...Object.fromEntries(served) } };
}

/** Looks for the crew members that `fits`, once for each of `times`. */
function search(
	crew: CrewBook,
	shipClass: ShipClassId,
	times: (find: CrewMember['find']) => number
): CrewBook {
	let after = crew;
	for (const id of CREW_IDS) {
		const { find } = CREW[id];
		if (id in crew.days || find.in === 'bar' || find.in === 'story') continue;
		for (let left = times(find); left > 0; left--) {
			const tries = (after.tries[id] ?? 0) + 1;
			if (tries >= find.sure || Math.random() < find.chance) {
				after = withCrew(after, id, shipClass);
				break;
			}
			after = { ...after, tries: { ...after.tries, [id]: tries } };
		}
	}
	return after;
}

/** Who a boarding party runs into. */
export const crewAfterBoarding = (crew: CrewBook, shipClass: ShipClassId, faction: unknown) =>
	search(crew, shipClass, (find) => (find.in === 'boarding' && find.faction === faction ? 1 : 0));

/** Who the pilot gets to know by finishing missions. */
export const crewAfterMissions = (crew: CrewBook, shipClass: ShipClassId, done: Mission[]) =>
	search(crew, shipClass, (find) =>
		find.in === 'missions' ? done.filter(({ kind }) => find.kinds.includes(kind)).length : 0
	);

/** Who turns up because of what went up in the pilot's record. */
export const crewAfterDeeds = (
	crew: CrewBook,
	shipClass: ShipClassId,
	grew: (id: RecordId) => number
) => search(crew, shipClass, (find) => (find.in === 'record' ? grew(find.count) : 0));

type Seeker = Pick<PilotSave, 'crew' | 'record' | 'languages'>;

/** The crew members in a port's bar whom the pilot hasn't taken on, and whether they'd come along. */
export const crewInBar = (port: string, pilot: Seeker): { id: CrewId; ready: boolean }[] =>
	CREW_IDS.flatMap((id) => {
		const { find } = CREW[id];
		return find.in === 'bar' && find.port === port && !(id in pilot.crew.days)
			? [{ id, ready: find.when(pilot) }]
			: [];
	});

/** Tons of a good that are the pilot's, with what waits in their own ship while they fly another. */
export const tonsOwned = ({ cargo, quest }: Pick<PilotSave, 'cargo' | 'quest'>, good: GoodId) =>
	(cargo[good] ?? 0) + (quest?.kept.cargo[good] ?? 0);

/** What the pilot paid for some of a good, where each ton they have cost the average. */
export const costOf = (paid: CrewBook['paid'], good: GoodId, sold: number, held: number): number =>
	Math.ceil(((paid[good] ?? 0) * sold) / held);

/**
 * A pilot's save after a change to it, without what they paid for goods that were lost. Trades and
 * spoiling change what was paid themselves, so those goods are left alone.
 */
export function withoutLost(before: PilotSave, next: PilotSave): PilotSave {
	const paid = { ...next.crew.paid };
	let lost = false;
	for (const good of GOOD_IDS) {
		const cost = paid[good];
		if (!cost || cost !== before.crew.paid[good]) continue;
		const held = tonsOwned(next, good);
		const had = tonsOwned(before, good);
		if (held && held >= had) continue;
		const left = held ? Math.round((cost * held) / had) : 0;
		if (left) paid[good] = left;
		else delete paid[good];
		lost = true;
	}
	return lost ? { ...next, crew: { ...next.crew, paid } } : next;
}

/** What selling some of a good made over what the pilot paid for it, and what's left of what they paid. */
export function profitOn(
	paid: CrewBook['paid'],
	good: GoodId,
	{ sold, held, credits }: { sold: number; held: number; credits: number }
): { profit: number; paid: CrewBook['paid'] } {
	const cost = costOf(paid, good, sold, held);
	const left = { ...paid, [good]: (paid[good] ?? 0) - cost };
	if (sold >= held || left[good]! <= 0) delete left[good];
	return { profit: Math.max(0, credits - cost), paid: left };
}

/** Reads a saved crew. Anyone who isn't in the game any more is left out. */
export function readCrew(value: unknown): CrewBook {
	const { days, seats, tries, paid } = isObject(value) ? value : {};
	const counts = <T extends string>(given: unknown, ids: readonly T[], least: number) =>
		Object.fromEntries(
			ids.flatMap((id) => {
				const count = isObject(given) ? given[id] : null;
				return typeof count === 'number' && Number.isFinite(count) && count >= least
					? [[id, Math.floor(count)]]
					: [];
			})
		) as Partial<Record<T, number>>;
	const found = counts(days, CREW_IDS, 0);
	for (const id of CREW_IDS) if (found[id]) found[id] = Math.min(SEASONED, found[id]);
	return {
		days: found,
		seats: Array.isArray(seats)
			? [...new Set(seats.filter((id): id is CrewId => isCrew(id) && id in found))].slice(0, 5)
			: [],
		tries: counts(
			tries,
			CREW_IDS.filter((id) => !(id in found)),
			1
		),
		paid: counts(paid, GOOD_IDS, 1)
	};
}

/** A pilot's save after a change to it, with whoever that change made turn up. */
export function withFound(before: PilotSave, next: PilotSave): PilotSave {
	const grew = (id: RecordId) => Math.max(0, (next.record[id] ?? 0) - (before.record[id] ?? 0));
	const crew = crewAfterDeeds(next.crew, next.ship.shipClass, grew);
	return crew === next.crew ? next : { ...next, crew };
}

export const newCrew = (before: PilotSave, next: PilotSave): CrewId[] =>
	CREW_IDS.filter((id) => id in next.crew.days && !(id in before.crew.days));
