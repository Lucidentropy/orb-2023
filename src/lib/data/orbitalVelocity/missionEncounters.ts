import { hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type {
	Mission,
	MissionGiver,
	MissionOffer,
	PilotSave,
	ShipClassId,
	SizeClassId,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { GOODS, TRADE_GOODS } from './goods';
import { CLASS_WORK } from './missionClasses';
import {
	boardTime,
	fill,
	MISSIONS,
	offerOf,
	pick,
	placeAt,
	huntingGrounds,
	portsWithin,
	taken,
	tonsFor,
	type Reach
} from './missions';
import { OUTLAW_NAMES } from './missionShips';
import { openSteps, type StoryScene, type StoryStep } from './missionStories';
import { factionOf } from './regions';
import { SHIPS } from './ships';
import { sizeClassOf } from './sizeClasses';
import { hasClass } from './systemClasses';

/**
 * Missions that aren't on a board, by where the Bible's `AvailLoc` and `përs` resources offer them:
 * from someone in a bar, from a ship that's hailed, and aboard a ship that's been boarded.
 */
export const ENCOUNTERS = {
	/** The chance of a first and of a second person with work in a bar, each time it changes. */
	bar: [0.65, 0.3],
	/** The share of ships nobody is playing that have a job for whoever hails them. */
	ships: 0.12,
	/** Seconds that a ship calling the pilot waits for an answer, and stays once it has one. */
	call: 90,
	answered: 30,
	/** The chance that boarding a ship without power turns up something to do. */
	boarding: 0.5,
	/** How far a ship or a boarding sends the pilot, in jumps. */
	reach: 3,
	/** The chance that risky work has someone come after the pilot. */
	hunted: 0.45
};

type Pilot = Pick<PilotSave, 'missions' | 'bits'>;

const rounded = (pay: number) => Math.max(50, Math.round(pay / 50) * 50);

const PATRONS: MissionGiver[] = [
	{ name: 'A woman in a flight jacket', look: 'She has been watching the door since you came in.' },
	{ name: 'An old man with a ledger', look: 'He writes something down, then waves you over.' },
	{ name: 'A dockhand', look: 'Still in work gloves, and buying for the whole table.' },
	{ name: 'A well-dressed stranger', look: 'Far too tidy for this bar, and aware of it.' },
	{ name: 'A ship’s cook', look: 'Halfway through a story that stops when you sit down.' },
	{ name: 'A young mechanic', look: 'Grease to the elbows, counting coins on the table.' },
	{ name: 'A quiet pair in the corner booth', look: 'One of them does all the talking.' }
];

const CHARTER = [
	'“I need to be on {to} and I’d rather not be on anybody’s passenger list. Cash when we land.”',
	'“There’s {count} of us for {to}. The liner asks questions. You don’t look like you do.”'
];
const CHARTER_ONE = [
	CHARTER[0],
	'“I need to get to {to}. The liner asks questions. You don’t look like you do.”'
];
const CHARTER_HUNTED =
	' “One thing. A man called {hunter} would like {us} not to arrive, and he has a ship.”';
const HOT_CARGO = [
	'“{Tons} of {good} for {to}, there in {days}. It pays double because {hunter} thinks it belongs to them. It doesn’t. Mostly.”',
	'“I’ve got {tons} of {good} that has to reach {to} within {days}. {Hunter} will come looking for it. That’s what the money is for.”'
];
const SCORE = [
	'“{Name} cut my brother’s ship in half for forty tons of ore. They’re in the {system} system. I’ve saved up.”',
	'“You fly something with guns? {Name} is in the {system} system and I want them gone. Come back and I’ll pay you every credit.”'
];

function charter(random: Random, id: string, giver: MissionGiver, from: Reach, places: Reach[]) {
	const to = pick(random, places);
	const count = 1 + Math.floor(random() * 4);
	const hunter = random() < ENCOUNTERS.hunted ? pick(random, OUTLAW_NAMES) : null;
	const words = { to: to.port.name, count: `${count}`, us: count === 1 ? 'me' : 'us', hunter: hunter ?? '' };
	const pay =
		(MISSIONS.fee * 2 + Math.max(1, to.jumps) * (MISSIONS.perJump + count * MISSIONS.perPassenger * 2)) *
		(hunter ? 1.8 : 1.2);
	return offerOf({
		id,
		kind: 'passengers',
		source: 'bar',
		title: `Quiet passage to ${to.port.name}`,
		description:
			fill(pick(random, count === 1 ? CHARTER_ONE : CHARTER), words) +
			(hunter ? fill(CHARTER_HUNTED, words) : ''),
		done: 'They’re down the ramp and gone before you’ve shut the engines off. The money is on the seat.',
		failed:
			count === 1
				? 'Your passenger has made other arrangements, and they aren’t happy about it.'
				: 'Your passengers have made other arrangements, and they aren’t happy about it.',
		giver,
		from: placeAt(from),
		to: placeAt(to),
		cargo: {
			kind: 'passengers',
			name: count === 1 ? 'a passenger who’d rather not be named' : 'passengers who’d rather not be named',
			count,
			pickup: 'start'
		},
		hunter: hunter ? { squad: random() < 0.6 ? 'loner' : 'pair', name: hunter } : null,
		pay: rounded(pay),
		jumps: to.jumps
	});
}

function hotCargo(
	random: Random,
	id: string,
	giver: MissionGiver,
	from: Reach,
	places: Reach[],
	sizeClass: SizeClassId
) {
	const work = CLASS_WORK[sizeClass];
	const to = pick(random, places);
	const good = pick(random, TRADE_GOODS);
	const name = GOODS[good].name.toLowerCase();
	const tons = tonsFor(random, work);
	const hunter = pick(random, OUTLAW_NAMES);
	const limit = Math.max(2, to.jumps + 1 + Math.floor(random() * 2));
	const words = {
		tons: `${tons} t`,
		good: name,
		to: to.port.name,
		days: limit === 1 ? '1 day' : `${limit} days`,
		hunter
	};
	const value = tons * GOODS[good].base * MISSIONS.perValue;
	return offerOf({
		id,
		sizeClass,
		kind: 'delivery',
		source: 'bar',
		title: `Hot ${name} to ${to.port.name}`,
		description: fill(pick(random, HOT_CARGO), words),
		done: 'Somebody you never see takes the crates away, and the money turns up in your account.',
		failed: 'The buyer has stopped waiting. The crates go out of the airlock.',
		giver,
		from: placeAt(from),
		to: placeAt(to),
		cargo: { kind: 'goods', name, good, tons, pickup: 'start' },
		hunter: { squad: pick(random, work.squads.slice(0, 2)).squad, name: hunter },
		pay: rounded((work.fee + to.jumps * work.perJump + value) * 2.4),
		jumps: to.jumps,
		days: limit
	});
}

function score(
	random: Random,
	id: string,
	giver: MissionGiver,
	from: Reach,
	sizeClass: SizeClassId
) {
	const { squads, perJump } = CLASS_WORK[sizeClass];
	const near = huntingGrounds(from.system);
	const away = near.filter(({ jumps }) => jumps > 0);
	const where = pick(random, away.length ? away : near);
	const tier = squads[Math.floor(random() ** 2 * squads.length)];
	const name = pick(random, OUTLAW_NAMES);
	return offerOf({
		id,
		sizeClass,
		kind: 'strike',
		source: 'bar',
		title: `Settle a score with ${name}`,
		description: fill(pick(random, SCORE), { name, system: where.system.name }),
		afterShips: `${name} is finished. Whoever hired you on ${from.port.name} will want to hear it.`,
		done: 'They don’t say thank you. They count the money out twice and push it across the table.',
		giver,
		from: placeAt(from),
		back: placeAt(from),
		ships: { squad: tier.squad, name, system: where.system.id, goal: 'destroy' },
		pay: rounded(tier.pay * 1.25 + where.jumps * perJump * 0.55),
		jumps: where.jumps
	});
}

export const sceneAt = (random: Random, system: StarSystem, port: SystemObject | null, reach: number) => ({
	random,
	system,
	port,
	places: portsWithin(system, port, reach),
	systems: huntingGrounds(system)
});

export function storyOffer(step: StoryStep, scene: StoryScene): MissionOffer | null {
	const offer = step.offer(scene);
	return (
		offer && {
			...offer,
			id: `story:${step.id}`,
			kind: step.kind ?? 'story',
			source: step.source === 'bar' ? 'bar' : 'ship',
			story: step.id
		}
	);
}

/** The mission that comes with something a pilot has found, as theirs, or null if they've had it. */
export function foundMission(
	id: string,
	system: StarSystem,
	{ bits, missions, day }: Pilot & Pick<PilotSave, 'day'>
): Mission | null {
	const step = openSteps('find', bits, missions).find((one) => one.id === id);
	const offer = step && storyOffer(step, sceneAt(Math.random, system, null, MISSIONS.reach));
	return offer ? taken(offer, day) : null;
}

/**
 * The people in a port's bar who have work, and what it is. Story steps come first, for the pilots
 * who are that far along; the rest are the same people until the bar changes, with work that suits
 * the class of ship the pilot flies.
 */
export function barOffersAt(
	system: StarSystem,
	port: SystemObject,
	now: number,
	pilot: Pilot & Pick<PilotSave, 'ship'>
): MissionOffer[] {
	if (port.quiet) return [];
	const time = boardTime(now);
	const sizeClass = sizeClassOf(SHIPS[pilot.ship.shipClass]).id;
	const from: Reach = { system, port, jumps: 0 };
	const offers: MissionOffer[] = [];
	for (const step of openSteps('bar', pilot.bits, pilot.missions)) {
		const random = seededRandom(hashText(`story:${step.id}:${port.id}:${time}`));
		if (random() >= step.chance) continue;
		const offer = storyOffer(step, sceneAt(random, system, port, MISSIONS.reach));
		if (offer) offers.push(offer);
	}
	const places = portsWithin(system, port, MISSIONS.reach);
	const random = seededRandom(hashText(`bar:${port.id}:${time}`));
	const givers = [...PATRONS];
	ENCOUNTERS.bar.forEach((chance, i) => {
		const rolled = random();
		const giver = givers.splice(Math.floor(random() * givers.length), 1)[0];
		const kind = random();
		const own = seededRandom(hashText(`bar:${port.id}:${time}:${i}`));
		if (rolled >= chance) return;
		const id = `bar:${port.id}:${time}:${i}`;
		if (kind < 0.3 || !places.length) offers.push(score(own, id, giver, from, sizeClass));
		else if (kind < 0.65) offers.push(charter(own, id, giver, from, places));
		else offers.push(hotCargo(own, id, giver, from, places, sizeClass));
	});
	return offers.filter(({ sizeClass }) => hasClass(system, 'missions', sizeClass));
}

/** Whether a ship nobody is playing has a job for whoever hails it. The same answer for everyone. */
export const shipHasJob = (shipId: string) =>
	seededRandom(hashText(`job:${shipId}`))() < ENCOUNTERS.ships;

const CREW_HOME = [
	'“Since you’re asking: our engineer’s mother is ill and we’re headed the wrong way. Could you take him to {to}? He can pay his own way, and he packs light.”',
	'“Actually, you could do us a favor. We’ve a deckhand who’s had enough of space and wants putting down on {to}. We’ll shuttle them over.”'
];
const SPARE_PART = [
	'“You wouldn’t be going near {to}? We’re carrying {tons} of {good} for them and we’ve just been told to turn around. Take it on and the fee’s yours.”',
	'“Good timing. Our hold’s overweight for the jump. If you take {tons} of {good} on to {to}, they’ll pay you instead of us.”'
];

/** The job a hailed ship has, if it has one. A story step that starts from a ship takes its place. */
export function shipOfferFor(
	shipId: string,
	shipName: string,
	system: StarSystem,
	pilot: Pilot
): MissionOffer | null {
	if (!shipHasJob(shipId)) return null;
	const random = seededRandom(hashText(`job:${shipId}:offer`));
	const scene = sceneAt(random, system, null, ENCOUNTERS.reach);
	const from = { system: system.id, port: '' };
	for (const step of openSteps('ship', pilot.bits, pilot.missions)) {
		if (random() >= step.chance) continue;
		const offer = storyOffer(step, scene);
		if (offer) return { ...offer, giver: { look: '', ...offer.giver, name: shipName } };
	}
	if (!scene.places.length) return null;
	const to = pick(random, scene.places);
	const giver = { name: shipName, look: '' };
	const id = `ship:${shipId}`;
	if (random() < 0.5) {
		return offerOf({
			id,
			kind: 'passengers',
			source: 'ship',
			title: `A lift to ${to.port.name}`,
			description: fill(pick(random, CREW_HOME), { to: to.port.name }),
			done: 'Your passenger shakes your hand, pays the fare and is gone into the crowd.',
			giver,
			from,
			to: placeAt(to),
			cargo: { kind: 'passengers', name: 'a crew member going home', count: 1, pickup: 'start' },
			pay: rounded(MISSIONS.fee + Math.max(1, to.jumps) * MISSIONS.perJump * 0.8),
			jumps: to.jumps
		});
	}
	const good = pick(random, TRADE_GOODS);
	const name = GOODS[good].name.toLowerCase();
	const tons = 2 + Math.floor(random() * 10);
	return offerOf({
		id,
		kind: 'delivery',
		source: 'ship',
		title: `Take ${name} on to ${to.port.name}`,
		description: fill(pick(random, SPARE_PART), { to: to.port.name, tons: `${tons} t`, good: name }),
		done: `The ${name} is signed for, and the fee that was meant for the other ship comes to you.`,
		giver,
		from,
		to: placeAt(to),
		cargo: { kind: 'goods', name, good, tons, pickup: 'start' },
		pay: rounded(MISSIONS.fee + to.jumps * MISSIONS.perJump + tons * GOODS[good].base * MISSIONS.perValue),
		jumps: to.jumps
	});
}

/**
 * What boarding a ship without power turns up. A ship that had been fighting the pilot, or a
 * pirate, counts as captured: its crew can be handed over or what it stole taken back. Anything
 * else is a wreck to salvage: survivors to take home, or freight to take where it was going.
 */
export function boardingOfferFor(
	shipId: string,
	shipClass: ShipClassId,
	hostile: boolean,
	system: StarSystem,
	day: number
): MissionOffer | null {
	const random = seededRandom(hashText(`boarded:${shipId}:${day}`));
	if (random() >= ENCOUNTERS.boarding) return null;
	const places = portsWithin(system, null, ENCOUNTERS.reach);
	if (!places.length) return null;
	const closest = places.filter(({ jumps }) => jumps === places[0].jumps);
	const ship = SHIPS[shipClass].name.toLowerCase();
	const from = { system: system.id, port: '' };
	const id = `boarded:${shipId}:${day}`;
	const crew = Math.max(1, Math.min(8, Math.round(SHIPS[shipClass].stats.length / 40)));
	const freight = Math.max(1, Math.min(25, Math.round(SHIPS[shipClass].specs.cargo / 6) || 2));
	const good = pick(random, TRADE_GOODS);
	const name = GOODS[good].name.toLowerCase();
	if (hostile) {
		// Prisoners go to whoever keeps order nearby, who thinks well of the pilot for it.
		const lawful = places.filter(({ system: at }) => {
			const faction = factionOf(at);
			return faction && faction !== 'pirates';
		});
		const to = lawful[0] ?? closest[0];
		const faction = factionOf(to.system);
		const friends = random() < ENCOUNTERS.hunted ? pick(random, OUTLAW_NAMES) : null;
		if (random() < 0.6)
			return offerOf({
				id,
				kind: 'capture',
				source: 'capture',
				title: `Hand the ${ship}’s crew over on ${to.port.name}`,
				description:
					crew === 1
						? `The only one aboard the ${ship} has given up, and is sitting on the deck with their hands on their head. The harbor office on ${to.port.name} pays for people like this.` +
							(friends ? ` They say ${friends} will come for them, and they seem sure.` : '')
						: `The crew of the ${ship} have given up, and there are ${crew} of them sitting on the deck with their hands on their heads. The harbor office on ${to.port.name} pays for people like these.` +
							(friends ? ` One of them says ${friends} will come for them. He seems sure.` : ''),
				done:
					crew === 1
						? 'The harbor office takes your prisoner off your hands and pays the going rate.'
						: 'The harbor office takes them off your hands, counts them twice and pays the going rate.',
				failed:
					crew === 1
						? 'Your prisoner is somebody else’s problem now.'
						: 'Your prisoners are somebody else’s problem now.',
				from,
				to: placeAt(to),
				cargo: {
					kind: 'passengers',
					name: 'the crew, under guard',
					count: crew,
					pickup: 'start'
				},
				hunter: friends ? { squad: 'pair', name: friends } : null,
				pay: rounded(1500 + crew * 900 + to.jumps * 500),
				favor:
					faction && faction !== 'pirates' ? { faction, amount: 3 + Math.min(5, crew) } : null,
				jumps: to.jumps
			});
		const back = pick(random, places);
		return offerOf({
			id,
			kind: 'capture',
			source: 'capture',
			title: `Return stolen ${name} to ${back.port.name}`,
			description: `The ${ship}’s hold has ${freight} t of ${name} in it, still in crates stamped for ${back.port.name}. Somebody there will be glad to see it again.`,
			done: `The crates go back where they belong, and the owner pays a finder’s fee for the ${name}.`,
			from,
			to: placeAt(back),
			cargo: { kind: 'goods', name: `stolen ${name}`, good, tons: freight, pickup: 'start' },
			pay: rounded(1200 + freight * GOODS[good].base * 0.6 + back.jumps * 600),
			jumps: back.jumps
		});
	}
	const to = pick(random, closest);
	if (random() < 0.5)
		return offerOf({
			id,
			kind: 'salvage',
			source: 'boarding',
			title: `Take the ${ship}’s crew to ${to.port.name}`,
			description: `The ${ship} isn’t going anywhere, and its crew would like to. There ${crew === 1 ? 'is one of them' : `are ${crew} of them`}, and ${to.port.name} is the nearest port. They say their owners will pay for the rescue.`,
			done: 'The crew go ashore, a little embarrassed. Their owners pay the rescue fee without arguing.',
			failed: 'The crew have found their own way home.',
			from,
			to: placeAt(to),
			cargo: {
				kind: 'passengers',
				name: 'a stranded crew',
				count: crew,
				pickup: 'start'
			},
			pay: rounded(1000 + crew * 600 + to.jumps * 700),
			jumps: to.jumps
		});
	const bound = pick(random, places);
	return offerOf({
		id,
		kind: 'salvage',
		source: 'boarding',
		title: `Finish the ${ship}’s run to ${bound.port.name}`,
		description: `The manifest says ${freight} t of ${name} for ${bound.port.name}. It isn’t getting there in this ship. Whoever ordered it will still pay on delivery.`,
		done: `The ${name} arrives a little late and in the wrong ship. The buyer pays anyway.`,
		from,
		to: placeAt(bound),
		cargo: { kind: 'goods', name, good, tons: freight, pickup: 'start' },
		pay: rounded(800 + freight * GOODS[good].base * 0.45 + bound.jumps * MISSIONS.perJump * 0.8),
		jumps: bound.jumps
	});
}

/** What a ship with a job says over the radio to a pilot who comes close, like the Bible's `HailQuote`. */
export const JOB_CALLS = [
	'Got a minute? Hail us, we might have work for you.',
	'You there, in the {ship}. Give us a call when you can.',
	'If you’re not busy, hail us. It’s worth your while.',
	'Could use a hand over here. Hail us?'
];
