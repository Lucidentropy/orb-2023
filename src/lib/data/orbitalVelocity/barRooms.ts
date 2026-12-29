import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { HelmetId, PilotHelmet } from '$lib/types/orbitalVelocity';
import type { BarFigure, BarLook, BarPalette, BarRoomId } from '$lib/types/ovBars';
import type { TableThing } from './barSprites';
import { randomHelmet } from './helmets';

/** The colors that go with each radio station. A bar with that station on has them all over. */
const STATION_COLORS = {
	broadside: { neon: '#ff4b2e', second: '#ffc23c', lamp: '#ffb27a', wall: '#280f14' },
	'orb-rebel': { neon: '#a77bff', second: '#ff5fb0', lamp: '#ffd0a8', wall: '#150f33' },
	'slow-fi': { neon: '#ff4fa3', second: '#35d6ff', lamp: '#ffc98a', wall: '#1a1030' },
	'earth-sounds': { neon: '#2ff0a8', second: '#ffa24d', lamp: '#ffe2a6', wall: '#0b2826' },
	'night-shift': { neon: '#c2f53a', second: '#b05cff', lamp: '#f2f0b8', wall: '#171a26' },
	nostalginator: { neon: '#ff4a5c', second: '#46e6e0', lamp: '#ffe0b0', wall: '#123036' },
	'npr-ancients': { neon: '#ff9d3c', second: '#ff4f6d', lamp: '#ffbf73', wall: '#26140f' },
	galaxywide: { neon: '#7fd8ff', second: '#b9a4ff', lamp: '#e4f1ff', wall: '#14283a' }
} satisfies Record<string, BarPalette>;

const lookOf = (
	station: keyof typeof STATION_COLORS,
	wall: BarLook['wall'],
	view: BarLook['view']
): BarLook => ({ station, palette: STATION_COLORS[station], wall, view });

/** What each room that `bars.ts` describes has on the radio, which decides its colors, and what's in it. */
export const BAR_LOOKS: Record<BarRoomId, BarLook> = {
	'station-0': lookOf('nostalginator', 'panels', 'taped'),
	'station-1': lookOf('broadside', 'cargo', null),
	'station-2': lookOf('earth-sounds', 'panels', 'stars'),
	'station-3': lookOf('galaxywide', 'panels', 'stars'),
	'station-4': lookOf('slow-fi', 'panels', null),
	'planet-0': lookOf('npr-ancients', 'planks', 'field'),
	'planet-1': lookOf('slow-fi', 'panels', 'field'),
	'planet-2': lookOf('earth-sounds', 'panels', 'board'),
	'planet-3': lookOf('orb-rebel', 'planks', 'jukebox'),
	'planet-4': lookOf('night-shift', 'cargo', 'field'),
	diner: lookOf('nostalginator', 'tiles', 'jukebox')
};

const DRINKS: TableThing[] = ['glass', 'mug', 'bottle'];

/** What someone's name and the line about them say that can be seen in the drawing. */
const HELMETS_WORN: [RegExp, HelmetId[]][] = [
	[/\bcap\b/i, ['rally']],
	[/\b(kitchen|cook)\b/i, ['burger']],
	[/\bmechanic\b/i, ['welder']],
	[/\bflight jacket\b/i, ['fighter']],
	[/\bwell-dressed\b/i, ['parade']],
	[/\bcaptain\b/i, ['standard']],
	[/\b(rubber|cool box|tape measure)\b/i, ['diver', 'frog', 'fishbowl']],
	[/\brelay\b/i, ['wasp']],
	[/\b(dock foreman|dockhand)\b/i, ['trucker', 'prospector']],
	[/\bold\b/i, ['bucket', 'diver']]
];
const THINGS: [RegExp, TableThing][] = [
	[/\btoolkit\b/i, 'toolkit'],
	[/\b(forms|napkin|ledger)\b/i, 'papers'],
	[/\bbox\b/i, 'box'],
	[/\bcoffee\b/i, 'coffees']
];

/** How someone in a bar is drawn: always the same for the same name. */
export function figureOf(name: string, look: string, helmet?: PilotHelmet): BarFigure {
	const random = seededRandom(hashText(`figure:${name}`));
	const about = `${name} ${look}`;
	const seen = <T>(list: [RegExp, T][]) => list.find(([words]) => words.test(about))?.[1];
	const helmets = [helmet ?? randomHelmet(random, seen(HELMETS_WORN))];
	if (/\bpair\b/i.test(about)) helmets.push(randomHelmet(random));
	return {
		helmets,
		thing: seen(THINGS) ?? DRINKS[Math.floor(random() * DRINKS.length)],
		flipped: random() < 0.5
	};
}
