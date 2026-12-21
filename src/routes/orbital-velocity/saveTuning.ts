/** Writes tuned values into the game's own data files. Throws if the server refuses. */
export async function saveTuning(
	what: 'ships' | 'objects' | 'lighting' | 'traffic' | 'weapons',
	body: object
): Promise<void> {
	const res = await fetch(`/api/orbital-velocity/${what}`, {
		method: 'PUT',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body)
	});
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
