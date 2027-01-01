import { json } from '@sveltejs/kit';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { AMMO, PICTURED_AMMO } from '$lib/data/orbitalVelocity/ammo';
import { HELMETS } from '$lib/data/orbitalVelocity/helmets';
import { isObject } from '$lib/data/orbitalVelocity/lookTuning';
import {
	PICTURE_FOLDER,
	PICTURE_KINDS,
	PICTURE_SIZES,
	pictureFile,
	PICTURES,
	type PictureKind,
	type SavedPicture
} from '$lib/data/orbitalVelocity/pictures';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { PAINTED_PILOTS } from '$lib/data/orbitalVelocity/specialPilots';
import { objectLine, tileOf } from '$lib/data/orbitalVelocity/spaceObjects';
import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { writeTuning } from '$lib/server/tuningFile';

const SUBJECTS: Record<PictureKind, object> = {
	ships: SHIPS,
	captains: Object.fromEntries(PAINTED_PILOTS.map((pilot) => [pilot.id, pilot])),
	weapons: WEAPONS,
	ammo: Object.fromEntries(PICTURED_AMMO.map((id) => [id, AMMO[id]])),
	helmets: HELMETS,
	objects: Object.fromEntries(
		objectLine(true, true).slots.map((slot) => [tileOf(slot.group, slot.id), slot])
	)
};

/** Saves a picture into the site's own images. Only works on the dev machine. */
export const PUT = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const { searchParams } = event.url;
	const kind = PICTURE_KINDS.find((one) => one === searchParams.get('kind'));
	const size = PICTURE_SIZES.find((one) => one === searchParams.get('size'));
	const id = searchParams.get('id') ?? '';
	const bytes = Buffer.from(await event.request.arrayBuffer());
	if (!kind || !size || !Object.hasOwn(SUBJECTS[kind], id) || !isWebp(bytes))
		return json({ message: 'That picture is not allowed.' }, { status: 400 });
	const file = `static${PICTURE_FOLDER}/${pictureFile(kind, id, size)}`;
	await mkdir(dirname(file), { recursive: true });
	await writeFile(file, bytes);
	return json({});
};

/** Saves what the pictures were made of, and leaves out what isn't in the game anymore. */
export const POST = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const made = await jsonObject(event.request);
	for (const kind of PICTURE_KINDS) {
		const [kept, added] = [PICTURES[kind] as Record<string, SavedPicture>, made[kind]];
		if (isObject(added)) Object.assign(kept, added);
		for (const id of Object.keys(kept)) if (!Object.hasOwn(SUBJECTS[kind], id)) delete kept[id];
	}
	await writeTuning('src/lib/data/orbitalVelocity/pictures.json', PICTURES);
	return json(PICTURES);
};

const isWebp = (bytes: Buffer) =>
	bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP';
