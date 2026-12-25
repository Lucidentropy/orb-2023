import type { Pose } from './shipReach';

/** The heading of ships that point right. */
const RIGHT = Math.PI / 2;

/** Three-quarter views: of a ship on the Ships screen, and of anything on a tile. */
export const SHEET_POSE: Pose = {
	angle: RIGHT + (35 * Math.PI) / 180,
	tilt: (55 * Math.PI) / 180
};
export const TILE_POSE: Pose = { angle: 2.3, tilt: 1 };
/** From straight above, and level with a ship, looking at its side. */
export const TOP_POSE: Pose = { angle: 0, tilt: 0 };
export const SIDE_POSE: Pose = { angle: RIGHT, tilt: RIGHT };
