const ADDRESS = '/api/orbital-velocity/discord';

/** Whether the player has Discord linked, and whether they asked for the game's news there. */
export interface DiscordChoice {
	linked: boolean;
	news: boolean;
}

async function ask(init?: RequestInit): Promise<DiscordChoice> {
	const res = await fetch(ADDRESS, { ...init, signal: AbortSignal.timeout(10_000) });
	if (!res.ok) throw new Error(`The server said ${res.status}.`);
	return res.json();
}

export const loadDiscordChoice = () => ask();

export const chooseDiscordNews = (news: boolean) =>
	ask({
		method: 'PUT',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ news })
	});
