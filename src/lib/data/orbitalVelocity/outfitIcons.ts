import type { Outfit, OutfitEffects } from '$lib/types/orbitalVelocity';

/** Drawings on a 24 by 24 grid, filled with the even-odd rule. */
const SHAPES = {
	shield: 'M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4zM12 4.2L6 6.2V11c0 4.3 2.6 7 6 8.7z',
	armor: 'M2 3h9v5H2zM13 3h9v5h-9zM2 10h5v5H2zM9 10h6v5H9zM17 10h5v5h-5zM2 17h9v5H2zM13 17h9v5h-9z',
	repair:
		'M15 1a7 7 0 0 0-6 9.5L1.5 18a3 3 0 0 0 4.5 4.5l7.5-7.5A7 7 0 0 0 22.6 6L18.5 10l-4-.5-.5-4L18 1.4A7 7 0 0 0 15 1z',
	flame:
		'M12 1c1 4 7 7 7 13a7 7 0 0 1-14 0c0-3 1.5-5 3-7 .5 2 1.5 3 2.5 3.5C10 7 10.5 4 12 1zM12 13c-1.5 1.5-2.5 2.5-2.5 4.5a2.5 2.5 0 0 0 5 0c0-2-1-3-2.5-4.5z',
	engine: 'M7 1h10v5H7zM8 7.5h8l4 9H4zM6 18h2.5v5H6zM10.75 18h2.5v5h-2.5zM15.5 18H18v5h-2.5z',
	brake: 'M12 1l7 8h-4.5v5h-5V9H5zM3 17h18v2.5H3zM6 21h12v2H6z',
	jump: 'M2 4l8 8-8 8h4.5l8-8-8-8zM11.5 4l8 8-8 8H16l8-8-8-8z',
	fuel: 'M7 1h7v3h2.5l3.5 3.5V23H4V4h3zM12 8c-1.5 2.5-4 4.5-4 7.5a4 4 0 0 0 8 0c0-3-2.5-5-4-7.5z',
	scanner:
		'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zM12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
	jammer:
		'M10.7 9h2.6L17 23h-2.8l-.8-3.5h-2.8L9.8 23H7zM12 4a2.2 2.2 0 1 1 0 4.4A2.2 2.2 0 0 1 12 4zM5.5 1l1.8 1.5a6 6 0 0 0 0 7.5l-1.8 1.5a8.5 8.5 0 0 1 0-10.5zM18.5 1a8.5 8.5 0 0 1 0 10.5L16.7 10a6 6 0 0 0 0-7.5z',
	cloak:
		'M1 12C4 7 8 4.5 12 4.5S20 7 23 12c-3 5-7 7.5-11 7.5S4 17 1 12zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
	probe: 'M12 1l4 6v8H8V7zM1 8h5.5v6H1zM17.5 8H23v6h-5.5zM9 16.5h6L17 23H7z',
	heat: 'M10 2h4v11.3a5.5 5.5 0 1 1-4 0zM11.3 6v8.6a3.2 3.2 0 1 0 1.4 0V6zM16 3h4v2h-4zM16 7h3v2h-3zM16 11h4v2h-4z',
	map: 'M1 4l7-2.5v18L1 22zM9.5 1.5l5 2.5v18l-5-2.5zM16 4l7-2.5v18L16 22z',
	crew: 'M12 1a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM4 23v-5c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5v5z',
	pod: 'M12 1c4 2 6 6 6 11v4H6v-4C6 7 8 3 12 1zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM3 13h2v7H1zM19 13h2l2 7h-4zM8 18h8l-1.5 5h-5z',
	fish: 'M1 12c3-5 7-7 11-7 3 0 5.5 1.6 7 4l4-4v14l-4-4c-1.5 2.4-4 4-7 4-4 0-8-2-11-7zM7.5 9a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z',
	bolt: 'M13.5 1L4 13.5h6L8 23l11.5-13.5h-7z',
	crate:
		'M2 2h20v20H2zM5 5v3.5L8.5 12 5 15.5V19h3.5l3.5-3.5 3.5 3.5H19v-3.5L15.5 12 19 8.5V5h-3.5L12 8.5 8.5 5z'
};

type Shape = keyof typeof SHAPES;

/** The drawing for each effect. An outfit with several gets the first one it has in this order. */
const DRAWN: [keyof OutfitEffects, Shape][] = [
	['passengers', 'crew'],
	['boarding', 'crew'],
	['cloak', 'cloak'],
	['fade', 'cloak'],
	['seesCloaked', 'cloak'],
	['jam', 'jammer'],
	['clearsInterference', 'jammer'],
	['health', 'armor'],
	['resist', 'armor'],
	['heatResist', 'armor'],
	['heatRoom', 'heat'],
	['cooling', 'heat'],
	['coolantFlush', 'heat'],
	['escapePod', 'pod'],
	['shield', 'shield'],
	['shieldRecharge', 'shield'],
	['healthRepair', 'repair'],
	['fuel', 'fuel'],
	['fuelRegen', 'fuel'],
	['jumpMass', 'jump'],
	['jumpTime', 'jump'],
	['runningJump', 'jump'],
	['afterburner', 'flame'],
	['retroThrusters', 'brake'],
	['inertiaDampeners', 'brake'],
	['probes', 'probe'],
	['charts', 'map'],
	['autoJump', 'jump'],
	['scoop', 'crate'],
	['gasScoop', 'crate'],
	['catchesLightning', 'bolt'],
	['space', 'crate'],
	['speed', 'engine'],
	['acceleration', 'engine'],
	['turning', 'engine'],
	['inertialess', 'engine']
];

/** The drawing for equipment that has no model, on a 24 by 24 grid. */
export const outfitIcon = ({ effects }: Outfit): string =>
	SHAPES[DRAWN.find(([effect]) => effects[effect])?.[1] ?? 'scanner'];
