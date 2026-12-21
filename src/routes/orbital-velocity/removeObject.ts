import { putBack, takeOut } from '$lib/data/orbitalVelocity/addedObjects';
import { setOrbit } from '$lib/data/orbitalVelocity/orbits';
import type { ObjectOrbit, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';

interface Moved {
	id: string;
	x: number;
	y: number;
	orbit: ObjectOrbit | null;
}

/**
 * Takes an object out of a system and its file, or puts it back. Returns what used to go around it
 * and has another orbit now. Throws, with the reason, if the server refuses.
 */
export async function setRemoved(
	{ id: system, objects }: StarSystem,
	object: SystemObject,
	removed: boolean
): Promise<SystemObject[]> {
	const res = await fetch('/api/orbital-velocity/objects', {
		method: 'PATCH',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ system, id: object.id, removed })
	});
	const answer = (await res.json().catch(() => ({}))) as { message?: string; moved?: Moved[] };
	if (!res.ok) throw new Error(answer.message ?? `HTTP ${res.status}`);
	if (removed) takeOut(object, objects);
	else putBack(object, objects);
	return (answer.moved ?? []).flatMap(({ id, x, y, orbit }) => {
		const other = objects.find((each) => each.id === id);
		if (!other) return [];
		setOrbit(other, null);
		Object.assign(other, { x, y });
		setOrbit(other, orbit);
		return [other];
	});
}
