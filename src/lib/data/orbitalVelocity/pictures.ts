import type { HelmetId, WeaponId, PilotHelmet, ShipClassId } from '$lib/types/orbitalVelocity';
import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { AmmoId } from './ammo';
import { randomHelmet } from './helmets';
import saved from './pictures.json';

/** What there are ready-made pictures of, each kind in a folder of its own. */
export const PICTURE_KINDS = [
	'ships',
	'captains',
	'weapons',
	'ammo',
	'helmets',
	'objects'
] as const;
export type PictureKind = (typeof PICTURE_KINDS)[number];

/**
 * A `tile` is a small square that its subject fills. Ships also have a `sheet` and a `large` one
 * for the Ship catalog, where they're all at the same scale. Captains' ships have no `sheet`.
 */
export const PICTURE_SIZES = ['tile', 'sheet', 'large'] as const;
export type PictureSize = (typeof PICTURE_SIZES)[number];

/** Pixels for each unit of a ship's length. The large ones are for a sheet zoomed in. */
export const SHEET_SCALES = { sheet: 1.25, large: 3 };

/** Pixels to a unit in a large picture, which small ships get more of so they stay sharp up close. */
export const largeScale = (length: number) =>
	Math.max(SHEET_SCALES.large, Math.min(24, 800 / length));

export const PICTURE_FOLDER = '/images/orbital-velocity/pictures';

export interface SavedPicture {
	/** Changes with the shape and paint of what's in the picture. */
	key: string;
	/** Changes with the picture itself, so browsers fetch a new one. */
	version: string;
}

export interface ShipPicture extends SavedPicture {
	/** How far the ship reaches from its middle on the sheet, in the units of its length. */
	reach: { left: number; right: number; top: number; bottom: number };
	/** The same from straight above, and over and under it seen from the side. */
	stand: { around: number; above: number; below: number };
}

export interface SavedPictures {
	ships: Partial<Record<ShipClassId, ShipPicture>>;
	/** The ships of captains who painted theirs, by the captain's ID. */
	captains: Partial<Record<string, SavedPicture>>;
	weapons: Partial<Record<WeaponId, SavedPicture>>;
	ammo: Partial<Record<AmmoId, SavedPicture>>;
	helmets: Partial<Record<HelmetId, SavedPicture>>;
	/** Kinds of planets, stations, phenomena and asteroids, by `tileOf`. */
	objects: Partial<Record<string, SavedPicture>>;
}

export const PICTURES: SavedPictures = saved;

export const pictureFile = (kind: PictureKind, id: string, size: PictureSize = 'tile') =>
	`${kind}/${id}${size === 'tile' ? '' : `-${size}`}.webp`;

function urlOf(kind: PictureKind, id: string, made?: SavedPicture, size?: PictureSize) {
	return made && `${PICTURE_FOLDER}/${pictureFile(kind, id, size)}?${made.version}`;
}

/** Undefined for a ship that no picture has been made of yet, as are the others. */
export const shipPicture = (id: ShipClassId, size?: PictureSize) =>
	urlOf('ships', id, PICTURES.ships[id], size);
/** The ship a captain flies in their own paint, or as it usually looks. */
export const captainPicture = (
	id: string,
	ship: ShipClassId,
	size?: Exclude<PictureSize, 'sheet'>
) => urlOf('captains', id, PICTURES.captains[id], size) ?? shipPicture(ship, size);
export const weaponPicture = (id: WeaponId) => urlOf('weapons', id, PICTURES.weapons[id]);
export const ammoPicture = (id: AmmoId) => urlOf('ammo', id, PICTURES.ammo[id]);
export const helmetPicture = (id: HelmetId) => urlOf('helmets', id, PICTURES.helmets[id]);
export const objectPicture = (id: string) => urlOf('objects', id, PICTURES.objects[id]);

/** Width of an object's tile against the object in it. */
export const TILE_ROOM = 1.06;

/** The colors a helmet has where nobody is wearing it. */
export const helmetOnShow = (id: HelmetId): PilotHelmet =>
	randomHelmet(seededRandom(hashText(id)), [id]);
