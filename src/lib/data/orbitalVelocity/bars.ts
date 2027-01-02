import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { SystemObject } from '$lib/types/orbitalVelocity';
import type { BarRoomId } from '$lib/types/ovBars';
import { BAR_NAMES } from './barNames';
import { isDerelict } from './projects';
import { SYSTEMS } from './systems';

interface Bar {
	/** Which of the rooms below it is, for `BAR_LOOKS`. */
	id: BarRoomId;
	name: string;
	description: string;
}

const STATION_ROOMS = [
	'A low room by the docking ring, with the windows taped over where the seals leak. Pilots sit along the bar and complain about fuel prices.',
	'Somebody built this one out of an old cargo module, and you can still read the shipping labels on the walls. The music is loud and nobody minds.',
	'Bright, clean and a bit too quiet. The station crew drink here after their shift, and they look up every time the door opens.',
	'Every stool faces the big window, where ships come and go all day. The regulars bet on which ones will scrape the docking clamps.',
	'Down a corridor that smells of coolant, past a door with no sign. Inside it is warm, the drinks are strong and the booths are all taken.'
];

const PLANET_ROOMS = [
	'A wooden building at the edge of the landing field, shaking a little each time something takes off. The cook does one dish and does it well.',
	'Up a flight of stairs above a parts shop, with a view of the whole spaceport. Locals and pilots keep to their own sides of the room.',
	'Half bar, half waiting room for the spaceport. People sit with their bags at their feet, watching the departures board more than their drinks.',
	'A long room with a low ceiling and a jukebox nobody can turn off. The bartender knows every ship that lands here, and most of their pilots.',
	'Out past the cargo sheds, where the landing lights do not reach. It is busy at every hour, as somebody is always just in from a long run.'
];

const DINER_COUNTER: Bar = {
	id: 'diner',
	name: 'The Counter',
	description:
		'A long counter with red stools, booths along the windows and a jukebox that takes any currency. They have something stronger under the counter if you ask, but most people are here for the coffee.'
};

const isDiner = (port: SystemObject) => port.kind === 'station' && port.stationClass === 'diner';
const randomAt = (port: SystemObject) => seededRandom(hashText(`bar:${port.id}`));

/** The name of every bar in the galaxy, by its port. Each starts at a random one and takes the next that's free. */
const NAMED = new Map<string, string>();
const taken = new Set<string>();
for (const port of SYSTEMS.flatMap(({ objects }) => objects)) {
	if (!port.landable || port.quiet || isDiner(port)) continue;
	const start = Math.floor(randomAt(port)() * BAR_NAMES.length);
	const free = [...BAR_NAMES.slice(start), ...BAR_NAMES.slice(0, start)];
	const name = free.find((one) => !taken.has(one)) ?? free[0];
	taken.add(name);
	NAMED.set(port.id, name);
}

export const hasBar = (port: SystemObject): boolean =>
	port.landable && !port.gateway && !port.quiet && !isDerelict(port);

/** The bar at a port: always the same one for the same place. */
export function barAt(port: SystemObject): Bar {
	if (isDiner(port)) return DINER_COUNTER;
	const random = randomAt(port);
	const station = port.kind === 'station';
	const usual = BAR_NAMES[Math.floor(random() * BAR_NAMES.length)];
	const rooms = station ? STATION_ROOMS : PLANET_ROOMS;
	const room = Math.floor(random() * rooms.length);
	return {
		id: `${station ? 'station' : 'planet'}-${room}` as BarRoomId,
		name: NAMED.get(port.id) ?? usual,
		description: rooms[room]
	};
}
