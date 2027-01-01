import { weaponFiring, type AmmoId } from '$lib/data/orbitalVelocity/ammo';
import { SHOT_MODELS } from '$lib/data/orbitalVelocity/shotModels';
import { PLAIN_SUNLIGHT } from './lighting';
import { drawShot, shownAs } from './shotDrawing';
import { shotModelOf } from './shotModels';
import type { Pose } from './shipReach';
import type { Stage } from './stage';

export const ammoModel = (id: AmmoId) => shotModelOf(weaponFiring(id));

/** The turns that show a model from a camera tilted back by `tilt`, as ships are seen. */
function turnsOf({ angle, tilt }: Pose) {
	const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
	return {
		heading: Math.atan2(sin, cos * Math.cos(tilt)),
		tip: Math.asin(-cos * Math.sin(tilt)),
		bank: Math.atan2(-sin * Math.sin(tilt), Math.cos(tilt))
	};
}

/**
 * Draws what a weapon fires around the middle of the stage, in the units of its length: its model,
 * or the light of a shell or slug as it is in flight.
 */
export function drawAmmo(stage: Stage, id: AmmoId, pose: Pose): void {
	const weapon = weaponFiring(id);
	const { length, color, life } = weapon;
	const model = ammoModel(id);
	if (!model) {
		const [x, y] = [Math.sin(pose.angle) * length, -Math.cos(pose.angle) * length];
		const shot = {
			x,
			y,
			x0: -x,
			y0: -y,
			angle: pose.angle,
			sway: 0,
			age: 1,
			left: life,
			seed: 0.5
		};
		drawShot(stage, 0, 0, { weapon, ...shot }, false);
		return stage.lights.draw();
	}
	const turns = turnsOf(pose);
	const ahead = SHOT_MODELS[model].centered ? 0 : length / 2;
	const x = Math.sin(pose.angle) * ahead;
	const y = -Math.cos(pose.angle) * Math.cos(pose.tilt) * ahead;
	stage.shotModels.add(model, x, y, weapon, shownAs(color), {
		...turns,
		age: 0,
		seed: 0,
		lamp: 1,
		motor: 0.4
	});
	stage.shotModels.draw(PLAIN_SUNLIGHT.from);
}
