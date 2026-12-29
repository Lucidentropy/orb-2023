import type { Tone } from './ui/tone';

/** One thing in the radial menu: an action, or a ring of more things. */
export interface RadialItem {
	label: string;
	/** An SVG path on a 24 by 24 grid, such as one from `RADIAL_ICONS`. */
	icon?: string;
	/** A few words in the middle of the ring while it's pointed at. */
	note?: string;
	/** Can't be used just now. The note says why. */
	disabled?: boolean;
	tone?: Tone;
	action?: () => void;
	items?: RadialItem[];
}

export const RADIAL_ICONS = {
	crate: 'M3 5h18v14H3zM5 7v10h14V7zM7 8.5h2v7H7zM11 8.5h2v7h-2zM15 8.5h2v7h-2z',
	cloak:
		'M12 4c5 0 8.5 4 10 8-1.5 4-5 8-10 8S3.5 16 2 12c1.5-4 5-8 10-8zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM3.5 2L22 20.5 20.5 22 2 3.5z',
	vent: 'M11 1h2v5l3-3 1.5 1.5L13 9v2h2l4.5-4.5L21 8l-3 3h5v2h-5l3 3-1.5 1.5L15 13h-2v2l4.5 4.5L16 21l-3-3v5h-2v-5l-3 3-1.5-1.5L11 15v-2H9l-4.5 4.5L3 16l3-3H1v-2h5L3 8l1.5-1.5L9 11h2V9L6.5 4.5 8 3l3 3z',
	probe:
		'M12 2a3 3 0 0 1 3 3v3h-6V5a3 3 0 0 1 3-3zM9 9.5h6V13H9zM2 9h5v4H2zM17 9h5v4h-5zM11 14.5h2V18h-2zM6 19.5h12V22H6z',
	fish: 'M2 6l5 4c2-2.5 4.5-4 8-4 3.5 0 6 3 7 6-1 3-3.5 6-7 6-3.5 0-6-1.5-8-4l-5 4 2-6zM16.5 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
	escorts: 'M12 2l4 9-4-2-4 2zM5 12l4 9-4-2-4 2zM19 12l4 9-4-2-4 2z',
	aim: 'M11 1h2v4.1A7 7 0 0 1 18.9 11H23v2h-4.1A7 7 0 0 1 13 18.9V23h-2v-4.1A7 7 0 0 1 5.1 13H1v-2h4.1A7 7 0 0 1 11 5.1zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z',
	flag: 'M4 2h2v1h14l-3 5 3 5H6v9H4z',
	confetti:
		'M2 22l6-14 8 8zM13 2h2v5h-2zM17 9h5v2h-5zM8 2h2.5v2.5H8zM19.5 3H22v2.5h-2.5zM19.5 14H22v2.5h-2.5zM15.5 7L19 3.5 20.5 5 17 8.5z',
	message: 'M3 4h18v12H11l-5 5v-5H3zM7 7.5v1.5h10V7.5zM7 11v1.5h7V11z',
	social: 'M2 3h13v9H8l-4 4v-4H2zM17 7h5v9h-2v4l-4-4H9v-2h8z',
	radio:
		'M17 1l1 2-8 4h12v14H2V7h3zM4 9v10h16V9zM8.5 10.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM14 11h4v2h-4zM14 15h4v2h-4z',
	hail: 'M12 8a2.5 2.5 0 0 1 1 4.8V22h-2v-9.2A2.5 2.5 0 0 1 12 8zM6.3 4.8l1.4 1.4a6 6 0 0 0 0 8.6l-1.4 1.4a8 8 0 0 1 0-11.4zM17.7 4.8l-1.4 1.4a6 6 0 0 1 0 8.6l1.4 1.4a8 8 0 0 0 0-11.4z',
	land: 'M11 2h2v9h4l-5 6-5-6h4zM4 19h16v2H4z',
	fly: 'M3 11h9V7l7 5-7 5v-4H3z',
	list: 'M3 5h3v3H3zM8 5h13v3H8zM3 10.5h3v3H3zM8 10.5h13v3H8zM3 16h3v3H3zM8 16h13v3H8z',
	sliders:
		'M3 5h8v2H3zM12 3h3v6h-3zM16 5h5v2h-5zM3 11h3v2H3zM7 9h3v6H7zM11 11h10v2H11zM3 17h11v2H3zM15 15h3v6h-3zM19 17h2v2h-2z',
	flask: 'M8 2h8v2h-1v5l6 11v2H3v-2l6-11V4H8zM11 4v5.5L7.7 15.5h8.6L13 9.5V4z',
	ship: 'M12 2l7 19-7-4-7 4z',
	credits:
		'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zM12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM8 8h8v2h-6v4h6v2H8z',
	cards: 'M3 5l9-3 1 3H8v13l-1 .4zM9 6h12v16H9zM15 10l-3 4 3 4 3-4z',
	system:
		'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zM12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z',
	home: 'M12 2L1 11.5 2.5 13 4 11.7V21h6v-6h4v6h6v-9.3l1.5 1.3L23 11.5z',
	reset: 'M12 5V1L6.5 6 12 11V7a5.5 5.5 0 1 1-5.5 5.5h-2A7.5 7.5 0 1 0 12 5z',
	more: 'M3 10h4v4H3zM10 10h4v4h-4zM17 10h4v4h-4z'
};

/** The ring in pixels: where it starts and ends, and where its labels sit. */
export const RING = { inner: 58, outer: 160, label: 110 };
/** The most a ring holds, one for each of the keys 1 to 8, and the fewest places it's cut into. */
export const MOST = 8;
const FEWEST = 4;

export const placesFor = (count: number) => Math.max(FEWEST, count);

/** Which place a pointer this far from the middle is in, or null inside the ring. The first is at the top. */
export function placeAt(dx: number, dy: number, places: number): number | null {
	if (Math.hypot(dx, dy) < RING.inner) return null;
	const turn = Math.atan2(dx, -dy) / (Math.PI * 2);
	return ((Math.round(turn * places) % places) + places) % places;
}

/** Where the middle of a place is from the middle of the ring. */
export function spotOf(place: number, places: number, far = RING.label): [x: number, y: number] {
	const angle = (place / places) * Math.PI * 2;
	return [Math.sin(angle) * far, -Math.cos(angle) * far];
}

/** The outline of a place, with a gap to the ones beside it. */
export function wedge(place: number, places: number, gap = 4): string {
	const at = (far: number, side: number) => {
		const angle = (place / places) * Math.PI * 2 + side * (Math.PI / places - gap / 2 / far);
		return `${(Math.sin(angle) * far).toFixed(2)} ${(-Math.cos(angle) * far).toFixed(2)}`;
	};
	const { inner, outer } = RING;
	return `M${at(outer, -1)}A${outer} ${outer} 0 0 1 ${at(outer, 1)}L${at(inner, 1)}A${inner} ${inner} 0 0 0 ${at(inner, -1)}Z`;
}

/** Puts whatever doesn't fit in one ring under More. */
export function fitted(items: RadialItem[]): RadialItem[] {
	if (items.length <= MOST) return items;
	return [
		...items.slice(0, MOST - 1),
		{ label: 'More', icon: RADIAL_ICONS.more, items: items.slice(MOST - 1) }
	];
}
