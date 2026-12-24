import { brake, fly } from '$lib/orbitalVelocity/flight';
import type { ShipState } from '$lib/types/orbitalVelocity';

/** The pod's flight: seconds its engine burns, the speed it's thrown clear with, and how it flies after that. */
export const POD = { seconds: 6, kick: 70, acceleration: 45, maxSpeed: 260, slowing: 90 };
/** Pixels per second under which a ship counts as standing still, so its pod leaves by the nose. */
const STILL = 40;

/** Throws the pod clear of a ship, the way it was going, so that it flies in a straight line. */
export function launchPod(ship: ShipState): ShipState {
	const speed = Math.hypot(ship.vx, ship.vy);
	const angle = speed > STILL ? Math.atan2(ship.vx, -ship.vy) : ship.angle;
	const away = (speed > STILL ? speed : 0) + POD.kick;
	return {
		shipClass: 'dinghy',
		x: ship.x,
		y: ship.y,
		vx: Math.sin(angle) * away,
		vy: -Math.cos(angle) * away,
		angle,
		thrust: true,
		boost: false,
		retro: false,
		landed: null,
		jumping: false
	};
}

/** Moves the pod on, `age` seconds after it launched. It coasts to a stop once its engine is out. */
export function stepPod(pod: ShipState, age: number, dt: number): void {
	pod.thrust = age < POD.seconds;
	if (!pod.thrust) brake(pod, POD.slowing, dt);
	fly(pod, POD.acceleration, POD.maxSpeed, dt);
}
