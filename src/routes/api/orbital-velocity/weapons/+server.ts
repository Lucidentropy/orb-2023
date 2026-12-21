import { json } from '@sveltejs/kit';
import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
import {
	readWeaponSettings,
	tuneWeapon,
	WEAPON_TUNING
} from '$lib/data/orbitalVelocity/weaponTuning';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { writeTuning } from '$lib/server/tuningFile';
import type { WeaponId } from '$lib/types/orbitalVelocity';

/** Saves a tuned weapon into its source file. Only works on the dev machine. */
export const PUT = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const { id, settings: given } = await jsonObject(event.request);
	const known = typeof id === 'string' && Object.hasOwn(WEAPONS, id);
	const weapon = known ? WEAPONS[id as WeaponId] : null;
	const settings = weapon && readWeaponSettings(weapon, given);
	if (!weapon || !settings)
		return json({ message: 'Those settings are not allowed.' }, { status: 400 });

	tuneWeapon(weapon, settings);
	WEAPON_TUNING[weapon.id] = settings;
	await writeTuning('src/lib/data/orbitalVelocity/weaponTuning.json', WEAPON_TUNING);
	return json(settings);
};
