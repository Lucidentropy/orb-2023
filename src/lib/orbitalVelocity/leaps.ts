import { isDissonant } from '$lib/data/orbitalVelocity/dissonant';
import { LEAPS } from '$lib/data/orbitalVelocity/shipCareers';
import { findSystem } from '$lib/data/orbitalVelocity/systems';
import type { ShipClass, StarSystem } from '$lib/types/orbitalVelocity';

/** How many systems along its course a ship can go in one jump. */
export const leapOf = ({ id, career }: Pick<ShipClass, 'id' | 'career'>): number =>
	LEAPS.ships[id] ?? (career === 'freelancer' ? LEAPS.freelancer : 1);

/**
 * Where each jump along a course ends, for a ship that goes up to `leap` systems at a time. No jump
 * goes past a system the ship has to stop in, or through dissonant space.
 */
export function legsOf(
	from: StarSystem,
	route: StarSystem[],
	leap: number,
	stopsIn: (system: StarSystem) => boolean = () => false
): StarSystem[] {
	const legs: StarSystem[] = [];
	let at = from;
	for (let i = 0; i < route.length; ) {
		let end = i;
		for (let next = i + 1; next < Math.min(route.length, i + leap); next++) {
			const passed = route[next - 1];
			if (stopsIn(passed) || isDissonant(passed.id) || isDissonant(route[next].id)) break;
			if (route[next] !== at && !route.slice(i, next).includes(route[next])) end = next;
		}
		at = route[end];
		legs.push(at);
		i = end + 1;
	}
	return legs;
}

/** Whether a system is within a number of jumps along the lanes on the map. */
export function inLeap(from: StarSystem, to: StarSystem, leap: number): boolean {
	let reached = [from];
	for (let i = 0; i < leap; i++) {
		reached = reached.flatMap(({ links }) => links.flatMap((id) => findSystem(id) ?? []));
		if (reached.includes(to)) return true;
	}
	return false;
}
