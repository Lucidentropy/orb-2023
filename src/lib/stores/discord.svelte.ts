import type { DiscordData } from '$lib/types/discord';
import { POLL } from '$lib/apiConfig';

export const DISCORD_INVITE = 'https://discord.gg/3ZHQfaR3ky';

export const discord = $state({
	data: null as DiscordData | null,
	loading: false,
	failed: false,
	modalOpen: false
});

let lastAttempt = 0;
let pending: Promise<void> | null = null;

/** How long fetched data stays fresh: a few seconds for Orbot's live view, longer for the widget. */
export function discordRefreshMs(): number {
	return discord.data?.live ? POLL.discordLive : POLL.discordWidget;
}

/** Fetches the Discord data, skipping the request if the last try is still fresh or one is under way. */
export function loadDiscord(force = false): Promise<void> {
	if (pending) return pending;
	if (!force && Date.now() - lastAttempt < discordRefreshMs()) return Promise.resolve();
	lastAttempt = Date.now();
	discord.loading = !discord.data;
	discord.failed = false;
	pending = (async () => {
		try {
			const res = await fetch('/api/discord');
			if (!res.ok) throw new Error('bad status');
			discord.data = (await res.json()) as DiscordData;
		} catch {
			discord.failed = true;
		} finally {
			discord.loading = false;
			pending = null;
		}
	})();
	return pending;
}

/** Click handler for Discord links: opens the modal instead of following the invite. */
export function openDiscordModal(event?: MouseEvent) {
	if (event && (event.ctrlKey || event.metaKey || event.shiftKey || event.button === 1)) return;
	event?.preventDefault();
	discord.modalOpen = true;
}
