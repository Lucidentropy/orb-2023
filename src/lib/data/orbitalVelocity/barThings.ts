import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { BarThing, BarThingPlace } from '$lib/types/ovBars';

/** What can stand or hang around in a bar, where it goes, and what the pilot notices about it. */
export const BAR_THINGS: Record<
	BarThing,
	{ place: BarThingPlace; label: string; lines: string[] }
> = {
	still: {
		place: 'back',
		label: 'The still',
		lines: [
			'It bubbles, it hisses, and nobody will say what goes in at the top.',
			'A note on the tank reads “Do not tap the gauge.” The gauge has been tapped a lot.'
		]
	},
	cooler: {
		place: 'back',
		label: 'Cold drinks',
		lines: [
			'Forty kinds of soda, all of them blue.',
			'The bottom shelf is labeled “Staff only” and holds one very old sandwich.'
		]
	},
	printer: {
		place: 'back',
		label: 'Food printer',
		lines: [
			'It’s warming up. It has been warming up since you came in.',
			'Today’s special is noodles. The nozzle only does noodles.'
		]
	},
	lockers: {
		place: 'back',
		label: 'Lost and found',
		lines: [
			'Three helmets, one glove, and a tooth in a labeled bag.',
			'Somebody has been coming by to visit the green helmet. They never take it home.'
		]
	},
	tank: {
		place: 'wall',
		label: 'Fish tank',
		lines: [
			'The orange one is called Admiral. The others seem to know it.',
			'The fish turn to look at you, all at once, then go back to their business.'
		]
	},
	darts: {
		place: 'wall',
		label: 'Dartboard',
		lines: [
			'Most of the holes are in the wall around it. Gravity here must take some getting used to.',
			'The high score belongs to someone called Nan. It isn’t close.'
		]
	},
	trophy: {
		place: 'wall',
		label: 'The one that got away',
		lines: [
			'“It didn’t get away, then,” you say. Nobody laughs. They’ve heard it.',
			'The plaque says it put up a fight for six hours. The angler’s name is scratched out.'
		]
	},
	posters: {
		place: 'wall',
		label: 'Notices',
		lines: [
			'Lost: one cargo pod, gray, answers to nothing.',
			'Band needs a drummer. Must have own oxygen.',
			'A drawing of a ship, with “have you seen her?” under it. Somebody wrote “yes, nice paint.”'
		]
	},
	screen: {
		place: 'wall',
		label: 'The big screen',
		lines: [
			'A race from last year. Everyone here knows who wins, and they’re still shouting.',
			'The sound is off. A regular at the bar does all the voices.'
		]
	},
	clocks: {
		place: 'wall',
		label: 'Clocks',
		lines: [
			'Earth, Orb Station, and one that nobody can account for.',
			'All three are wrong, but they’re wrong together.'
		]
	},
	arcade: {
		place: 'floor',
		label: 'Arcade machine',
		lines: [
			'“Escape Pod II.” The top ten scores are all by the same three letters: BOB.',
			'It’s asking for a kind of coin that hasn’t been made in 80 years.'
		]
	},
	vending: {
		place: 'floor',
		label: 'Vending machine',
		lines: [
			'A bag of chips hangs by one corner. There are dents where people have reasoned with it.',
			'B4 is oxygen, mint flavor. B5 is just the mint.'
		]
	},
	plant: {
		place: 'floor',
		label: 'The plant',
		lines: [
			'It leans toward you a little. Probably the air vent.',
			'The label says to water it weekly and not to hum near it.'
		]
	},
	claw: {
		place: 'floor',
		label: 'Claw machine',
		lines: [
			'It’s full of tiny stuffed captains. One of them looks worried.',
			'A sign says “Out of order.” The claw is moving anyway.'
		]
	},
	pod: {
		place: 'floor',
		label: 'Sleeper pod',
		lines: [
			'Somebody’s napping in there. The timer has been at two minutes for a while.',
			'“Occupied,” says the screen. Then, after a moment, “Please.”'
		]
	},
	crates: {
		place: 'floor',
		label: 'Unclaimed cargo',
		lines: [
			'“Fragile,” say the labels. “This way up,” say the others, pointing down.',
			'One of the crates is ticking. The other people here have stopped noticing.'
		]
	},
	cat: {
		place: 'counter',
		label: 'The cat',
		lines: [
			'It opens one eye, decides you’re not food, and closes it.',
			'Nobody owns the cat. According to the bartender, the cat owns the bar.'
		]
	},
	tips: {
		place: 'counter',
		label: 'Tip jar',
		lines: [
			'“College fund,” says the label. The bartender is a robot.',
			'Credits from nine systems, a button, and somebody’s boarding pass.'
		]
	},
	head: {
		place: 'counter',
		label: 'Spare head',
		lines: [
			'The old bartender’s head. It still winks at people it liked.',
			'“Is it busy tonight?” it asks. It asks everyone.'
		]
	}
};

/** How many things there's room for in each place. */
export const THING_ROOM: Record<BarThingPlace, number> = { back: 2, wall: 3, floor: 3, counter: 1 };

/** What this bar has in each place, always the same for the same seed. */
export function thingsIn(seed: string): Record<BarThingPlace, BarThing[]> {
	const random = seededRandom(hashText(`bar-things:${seed}`));
	const pickFor = (place: BarThingPlace) => {
		const left = (Object.keys(BAR_THINGS) as BarThing[]).filter(
			(id) => BAR_THINGS[id].place === place
		);
		return Array.from(
			{ length: THING_ROOM[place] },
			() => left.splice(Math.floor(random() * left.length), 1)[0]
		);
	};
	return {
		back: pickFor('back'),
		wall: pickFor('wall'),
		floor: pickFor('floor'),
		counter: pickFor('counter')
	};
}
