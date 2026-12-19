import { json } from '@sveltejs/kit';
import { isShipClass, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { readShipTuning, savedShipLook } from '$lib/data/orbitalVelocity/shipTuning';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { writeTuning } from '$lib/server/tuningFile';
import type { ShipClass } from '$lib/types/orbitalVelocity';

/** What each file keeps about a ship. */
const FILES: Record<string, (ship: ShipClass) => object> = {
	shipStats: ({ stats }) => stats,
	shipExhaust: ({ exhaust }) => exhaust,
	shipLooks: savedShipLook,
	shipSpecs: ({ specs }) => specs,
	shipFlags: ({ flags }) => flags
};

/** Saves a tuned ship into the source files. Only works on the dev machine. */
export const PUT = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const { shipClass, ...body } = await jsonObject(event.request);
	const tuning = isShipClass(shipClass) ? readShipTuning(shipClass, body) : null;
	if (!isShipClass(shipClass) || !tuning)
		return json({ message: 'Those settings are not allowed.' }, { status: 400 });

	// The running game reads its speed limit from here too, so it follows without a restart.
	Object.assign(SHIPS[shipClass], tuning);
	for (const [file, kept] of Object.entries(FILES))
		await writeTuning(
			`src/lib/data/orbitalVelocity/${file}.json`,
			Object.fromEntries(Object.values(SHIPS).map((ship) => [ship.id, kept(ship)]))
		);
	return json(tuning);
};
