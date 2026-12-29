import { hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type {
	MissionOffer,
	PhenomenonId,
	SearchStop,
	StarSystem,
	StationClassId,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { BAR_LOOKS } from './barRooms';
import { barAt } from './bars';
import { FACTIONS } from './factions';
import { STATIONS as RADIO } from './flightMusic';
import { boardTime, isSafeTrip, isSurprise, offerOf, pick, placeAt, portsOf } from './missions';
import { factionOf, regionOf } from './regions';
import { planetClassOf, type PlanetClassId } from './survey';
import { pathBetween, SYSTEMS } from './systems';

/** Looking for someone or something from port to port, by clues that never name the next place. */
export const SEARCH = {
	/** The share of boards that have one. */
	offered: 0.25,
	/** How many ports the trail goes through, and how many jumps apart they are. */
	stops: [3, 4] as [number, number],
	apart: [3, 6] as [number, number],
	/** Pay: a fee, and so much per jump of the trail. */
	fee: 3000,
	perJump: 1500,
	/** The most systems that a clue can fit. */
	fits: 3
};

interface Story {
	title: string;
	/** What to look for, as it's called in a sentence. */
	who: string;
	text: string;
	/** What's said at each port on the way, before the next clue. A trail needs one fewer than its ports. */
	leads: string[];
	/** The start of the clue, which goes on with the kind of place. */
	next: string;
	done: string;
}

const STORIES: Story[] = [
	{
		title: 'Find the ship’s cat',
		who: 'Bosun the cat',
		text: 'A freighter crew left port without Bosun, an orange cat who walks onto other people’s ships. They’d like Bosun back and will pay whoever catches up.',
		leads: [
			'The dockhands fed Bosun for two days. Then the cat walked onto another ship.',
			'Bosun slept in the harbor office until a ship with a better galley came in.',
			'There’s cat hair on everything here, but no cat. Bosun left with a mining crew.'
		],
		next: 'That ship was bound for',
		done: 'Bosun is asleep on a warm air vent and doesn’t mind being carried. The crew sends the pay as soon as they see the picture.'
	},
	{
		title: 'Find a missing captain',
		who: 'Captain Ferro',
		text: 'Captain Ferro flies an old freighter alone and hasn’t called home in a month. The family wants someone to go and look.',
		leads: [
			'Captain Ferro had an engine fixed here, paid in cash and left the same night.',
			'The harbor office has Captain Ferro in its book, and a berth that was never paid for.',
			'Someone in the bar played cards with Captain Ferro and lost. They’re still annoyed.'
		],
		next: 'The captain talked about going to',
		done: 'Captain Ferro is fine. The radio broke, and then it was nice and quiet. The family pays you and asks for a word with the captain.'
	},
	{
		title: 'Find a stolen fiddle',
		who: 'the fiddle',
		text: 'A band had its fiddle stolen on tour. It’s two hundred years old, and has been sold on more than once since. They’ll pay to have it found.',
		leads: [
			'A dealer here had the fiddle for a week and sold it at a loss, because it was too loud.',
			'Somebody won the fiddle in a raffle here, couldn’t play it and sold it to a trader.',
			'The pawnshop remembers the fiddle. The person who bought it paid too much and was in a hurry.'
		],
		next: 'It was going to',
		done: 'The fiddle is hanging on a wall as decoration. The owner had no idea, hands it over, and the band pays you.'
	},
	{
		title: 'Find a prize winner',
		who: 'the winner',
		text: 'A lottery office has a big prize that nobody has picked up. The winner fixes boilers, moves around for work and never reads mail. The office pays whoever finds them.',
		leads: [
			'The winner fixed the heating here and left the same day.',
			'There’s a note on a boiler here in the winner’s handwriting. It says not to touch the red valve.',
			'The winner’s last landlord has a box of unopened letters, all from the lottery office.'
		],
		next: 'The next job was at',
		done: 'The winner is under a boiler and thinks it’s a joke, until the office calls. You get your share.'
	}
];

const WORLDS: Record<PlanetClassId, string> = {
	earthlike: 'a world with seas and air',
	water: 'a world that’s nearly all sea',
	gas: 'a gas giant',
	lava: 'a lava world',
	rocky: 'a rocky world with some air',
	desert: 'a desert world',
	ice: 'an icy world',
	barren: 'a bare rock without air'
};
const STATIONS: Partial<Record<StationClassId, string>> = {
	ring: 'a station with a turning ring',
	outpost: 'an outpost, a few modules on a girder',
	depot: 'a fuel depot',
	market: 'a trading station',
	mine: 'a mine inside an asteroid',
	habitat: 'a station with farmland inside',
	observatory: 'an observatory',
	spaceport: 'a city on a plate',
	wheel: 'a wheel with gardens under glass',
	relay: 'a relay station full of dishes',
	refinery: 'a refinery'
};
const SIGHTS: Record<PhenomenonId, string> = {
	'neutron-star': 'a neutron star nearby',
	'black-hole': 'a black hole nearby',
	microquasar: 'a black hole with jets nearby',
	wormhole: 'a wormhole nearby',
	remnant: 'what’s left of a supernova nearby',
	'planetary-nebula': 'the glowing shell of a dead star nearby',
	'lobed-nebula': 'a cloud with two lobes nearby',
	pinwheel: 'a spiral of dust around two stars nearby',
	comet: 'a comet nearby'
};

export interface SearchPort {
	system: StarSystem;
	port: SystemObject;
}

interface Hint {
	/** Which part of the clue it goes in: where the place is, or what's there. */
	part: 'where' | 'with';
	text: string;
	fits: (place: SearchPort) => boolean;
}

/** Everywhere a trail can go: ports that let anyone land. */
const PORTS: SearchPort[] = SYSTEMS.filter(({ id }) => !regionOf(id)?.hostile).flatMap((system) =>
	portsOf(system).flatMap((port) =>
		port.standing === undefined && !isSurprise(port) ? [{ system, port }] : []
	)
);

const kindOf = ({ port }: SearchPort): string =>
	port.kind === 'planet'
		? WORLDS[planetClassOf(port)]
		: (port.kind === 'station' && STATIONS[port.stationClass]) || 'a station';

const hasSight = ({ system }: SearchPort, sight: PhenomenonId) =>
	system.objects.some((one) => one.kind === 'phenomenon' && one.phenomenon === sight);

const hasGiant = ({ system }: SearchPort) =>
	system.objects.some(
		(one) => one.kind === 'planet' && one.surface.type !== 'star' && planetClassOf(one) === 'gas'
	);

/** The radio station that the bar at a port has on. */
const playsAt = (port: SystemObject) => BAR_LOOKS[barAt(port).id].station;

const midSentence = (name: string) => name.replace(/^The /, 'the ');

/** Everything a clue could say about a place besides what kind it is. None of it names the place or its system. */
function hintsFor(place: SearchPort): Hint[] {
	const { system, port } = place;
	const region = regionOf(system.id);
	const faction = factionOf(system);
	const station = playsAt(port);
	const hints: Hint[] = [];
	if (region)
		hints.push({
			part: 'where',
			text: `somewhere in ${midSentence(region.name)}`,
			fits: (other) => regionOf(other.system.id) === region
		});
	if (faction && !FACTIONS[faction].name.includes(system.name))
		hints.push({
			part: 'where',
			text: `where ${FACTIONS[faction].name} runs things`,
			fits: (other) => factionOf(other.system) === faction
		});
	for (const [sight, text] of Object.entries(SIGHTS) as [PhenomenonId, string][])
		if (hasSight(place, sight))
			hints.push({ part: 'with', text, fits: (other) => hasSight(other, sight) });
	if (hasGiant(place)) hints.push({ part: 'with', text: 'a gas giant nearby', fits: hasGiant });
	hints.push({
		part: 'with',
		text: `a bar that plays ${RADIO.find(({ id }) => id === station)!.name}`,
		fits: (other) => playsAt(other.port) === station
	});
	const { length } = system.links;
	if (length <= 2)
		hints.push({
			part: 'with',
			text: length === 1 ? 'one way in and out' : 'only two ways out',
			fits: (other) => other.system.links.length === length
		});
	return hints;
}

const systemsIn = (places: SearchPort[]) => new Set(places.map(({ system }) => system)).size;

const shuffled = <T>(random: Random, list: T[]): T[] => {
	const rest = [...list];
	return list.map(() => rest.splice(Math.floor(random() * rest.length), 1)[0]);
};

const listed = new Intl.ListFormat('en-GB');

/** A clue to a place, and everywhere it could mean. It always says roughly where, and gets more hints until only a few systems fit. */
export function clueTo(place: SearchPort, random: Random): { text: string; fits: SearchPort[] } {
	const kind = kindOf(place);
	let fits = PORTS.filter((other) => kindOf(other) === kind);
	const used: Hint[] = [];
	const add = (hint: Hint) => {
		used.push(hint);
		fits = fits.filter(hint.fits);
	};
	const hints = shuffled(random, hintsFor(place));
	const roughly = hints.find(({ part }) => part === 'where');
	if (roughly) add(roughly);
	for (const hint of hints) {
		if (systemsIn(fits) <= SEARCH.fits) break;
		if (hint !== roughly && !fits.every(hint.fits)) add(hint);
	}
	const partOf = (part: Hint['part']) =>
		used.filter((hint) => hint.part === part).map(({ text }) => text);
	const what = partOf('with');
	return {
		text: [kind, ...partOf('where'), ...(what.length ? [`with ${listed.format(what)}`] : [])].join(
			', '
		),
		fits
	};
}

const rounded = (pay: number) => Math.round(pay / 50) * 50;

/** The search on a port's board, the same for everyone until the board changes, or none. */
export function searchOffersAt(
	system: StarSystem,
	port: SystemObject,
	now: number
): MissionOffer[] {
	const id = `search:${port.id}:${boardTime(now)}`;
	const random = seededRandom(hashText(id));
	if (random() >= SEARCH.offered) return [];
	const story = pick(random, STORIES);
	const [fewest, most] = SEARCH.stops;
	const count = fewest + Math.floor(random() * (most - fewest + 1));
	const leads = shuffled(random, story.leads);
	const trail: SearchStop[] = [];
	const been = [system];
	let jumps = 0;
	while (trail.length < count) {
		const last = been.at(-1)!;
		const near = PORTS.flatMap((place) => {
			const away = pathBetween(last, place.system)?.length ?? 0;
			return !been.includes(place.system) &&
				away >= SEARCH.apart[0] &&
				away <= SEARCH.apart[1] &&
				isSafeTrip(last, place.system, system)
				? [{ ...place, away }]
				: [];
		});
		if (!near.length) return [];
		const systems = [...new Set(near.map((place) => place.system))];
		const there = pick(random, systems);
		const to = pick(
			random,
			near.filter((place) => place.system === there)
		);
		const clue = `${story.next} ${clueTo(to, random).text}.`;
		const lead = trail.length ? leads[trail.length - 1] : '';
		trail.push({ ...placeAt(to), clue: lead ? `${lead} ${clue}` : clue });
		been.push(to.system);
		jumps += to.away;
	}
	return [
		offerOf({
			id,
			kind: 'search',
			title: story.title,
			description: `${story.text} ${trail[0].clue} Land there and ask around.`,
			done: story.done,
			from: placeAt({ system, port }),
			search: { who: story.who, trail },
			pay: rounded(SEARCH.fee + jumps * SEARCH.perJump),
			jumps
		})
	];
}
