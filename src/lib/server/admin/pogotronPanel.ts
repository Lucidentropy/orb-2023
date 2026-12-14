import { pogotronSteamApps } from '$lib/data/pogotron/steamApps';
import { listClips } from '$lib/server/pogotron';
import type { PogotronClip, PogotronGame } from '$lib/types/admin';

/** The Pogotron's clips and a summary per game, for the dashboard's Pogotron page. */
export async function pogotronClips(): Promise<{ clips: PogotronClip[]; games: PogotronGame[] }> {
	const clips = await listClips();
	const byGame = new Map<string, PogotronGame>();
	for (const clip of clips) {
		const game = byGame.get(clip.game) ?? { name: clip.game, clips: 0, disabled: 0, steamAppId: pogotronSteamApps[clip.game] ?? null };
		if (clip.disabledDate) game.disabled++;
		else game.clips++;
		byGame.set(clip.game, game);
	}
	return { clips, games: [...byGame.values()] };
}
