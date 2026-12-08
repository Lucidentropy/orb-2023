import { pogotronSteamApps } from '$lib/data/pogotron/steamApps';
import videoDB from '$lib/data/videoPlayerDB.js';
import type { PogotronClip } from '$lib/types/admin';

/** The Pogotron's clips and which games have Steam art, for the dashboard's Pogotron page. */
export function pogotronClips(): { clips: PogotronClip[]; games: { name: string; clips: number; steamAppId: number | null }[] } {
	const clips = (videoDB as PogotronClip[]).map((c) => ({ game: c.game, domain: c.domain, token: c.token }));
	const counts = new Map<string, number>();
	for (const clip of clips) counts.set(clip.game, (counts.get(clip.game) ?? 0) + 1);
	const games = [...counts]
		.map(([name, n]) => ({ name, clips: n, steamAppId: pogotronSteamApps[name] ?? null }))
		.sort((a, b) => b.clips - a.clips || a.name.localeCompare(b.name));
	return { clips, games };
}
