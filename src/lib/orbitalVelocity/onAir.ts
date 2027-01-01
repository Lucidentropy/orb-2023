import { SCAN, STATIONS, type Station } from '$lib/data/orbitalVelocity/flightMusic';
import { hashText, seededRandom } from './random';

export interface OnAir {
	/** Which of the station's tracks is on. */
	index: number;
	/** How far into it, in seconds. */
	elapsed: number;
	/** How long it goes on, in ms. */
	left: number;
	/** The order the tracks are in until they've all been on. */
	order: number[];
}

const lasts = (length: string) =>
	length.split(':').reduce((sum, part) => sum * 60 + Number(part), 0) * 1000;

/** Scan goes through its tracks in a different order each time, and the others in the one they're listed in. */
function orderOf(station: Station, round: number) {
	const order = station.tracks.map((_, index) => index);
	if (station !== STATIONS[SCAN]) return order;
	const random = seededRandom(hashText(`${station.id}:${round}`));
	for (let i = order.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[order[i], order[j]] = [order[j], order[i]];
	}
	return order;
}

/** What a station has on at a time in ms. It only depends on the time, so everyone hears the same. */
export function onAirAt(station: Station, at: number): OnAir {
	const lengths = station.tracks.map(({ length }) => lasts(length));
	const all = lengths.reduce((sum, length) => sum + length, 0);
	const now = Math.floor(at);
	const order = orderOf(station, Math.floor(now / all));
	let into = now % all;
	let place = 0;
	while (into >= lengths[order[place]]) into -= lengths[order[place++]];
	const index = order[place];
	return { index, elapsed: into / 1000, left: lengths[index] - into, order };
}
