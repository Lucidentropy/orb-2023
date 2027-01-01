import type { AmmoId } from '$lib/data/orbitalVelocity/ammo';
import { weaponFiring } from '$lib/data/orbitalVelocity/ammo';
import { drawAmmo } from './ammoDrawing';
import { Stage } from './stage';

/** The room that a projectile's fins and girth need, against its length. */
const ROOM = 1.5;

/** Draws a projectile in the middle of a square `size` CSS pixels wide, as a `DrawShip` does. Let go of it with `dispose`. */
export function ammoView(id: AmmoId) {
	const stage = Stage.create(document.createElement('canvas'), true);
	void stage?.shotModels.start();
	const { length } = weaponFiring(id);
	return {
		draw(ctx: CanvasRenderingContext2D, size: number, angle: number, tilt: number): boolean {
			if (!stage?.shotModels.ready) return false;
			stage.print(ctx, () => {
				stage.translate(size / 2, size / 2);
				stage.zoom(size / (length * ROOM));
				drawAmmo(stage, id, { angle, tilt });
			});
			return true;
		},
		dispose: () => stage?.dispose()
	};
}
