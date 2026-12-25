import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { SHIP_ACCENTS, SHIPS } from '$lib/data/orbitalVelocity/ships';
import type { ShipClassId, ShipState } from '$lib/types/orbitalVelocity';
import { nextFrame } from './pause';
import { ShipRenderer } from './shipRenderer';
import { Stage } from './stage';

const THREE_QUARTER = { angle: 2.3, tilt: 1.0 };
/** The share of its picture that a ship's length takes. */
const FILLS = 0.8;

/**
 * Draws ships on square canvases `pixels` wide, without the game having to be loaded. Gives each to
 * `ondrawn` when it's ready, until `signal` stops it.
 */
export async function drawShipPictures(
	ids: ShipClassId[],
	pixels: number,
	ondrawn: (id: ShipClassId, picture: HTMLCanvasElement) => void,
	signal: AbortSignal
): Promise<void> {
	const stage = Stage.create(document.createElement('canvas'), true);
	if (!stage) return;
	const ships = new ShipRenderer(stage, SHIPS);
	ships.viewTilt = THREE_QUARTER.tilt;
	ships.leaning = false;
	try {
		await ships.start(ids);
		for (const id of ids) {
			if (signal.aborted || stage.lost) return;
			const { stats, faction } = SHIPS[id];
			const picture = document.createElement('canvas');
			picture.width = picture.height = pixels;
			const state: ShipState = {
				shipClass: id,
				x: 0,
				y: 0,
				vx: 0,
				vy: 0,
				angle: THREE_QUARTER.angle,
				thrust: false,
				boost: false,
				retro: false,
				landed: null,
				jumping: false
			};
			stage.print(picture.getContext('2d')!, () => {
				stage.translate(pixels / 2, pixels / 2);
				stage.zoom((pixels * FILLS) / stats.length);
				ships.draw(id, state, 0, 0, {
					accent: SHIP_ACCENTS.own,
					faction: faction ? FACTIONS[faction].color : SHIP_ACCENTS.own
				});
			});
			ondrawn(id, picture);
			await nextFrame();
		}
	} finally {
		ships.dispose();
		stage.dispose();
	}
}
