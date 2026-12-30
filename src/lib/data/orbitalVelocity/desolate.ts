import type { SystemObject } from '$lib/types/orbitalVelocity';
import { sellsFuel } from './fuel';
import { marketOf } from './goods';
import { isDerelict } from './projects';

/** Somewhere to land with no port. Somebody may still sell fuel there. */
export function hasNoPort(place: SystemObject): boolean {
	return (
		!isDerelict(place) &&
		!place.waystation &&
		!!place.quiet &&
		!place.shipyard &&
		!place.outfitter &&
		!place.postOffice &&
		!Object.keys(marketOf(place)).length
	);
}

/** Somewhere to land with nothing there at all. */
export function isDesolate(place: SystemObject): boolean {
	return place.landable && !place.gateway && hasNoPort(place) && !sellsFuel(place);
}

/** Whether a place sells ammunition, which every working port does. */
export function sellsAmmo(place: SystemObject): boolean {
	return place.landable && !place.gateway && !isDerelict(place) && !hasNoPort(place);
}
