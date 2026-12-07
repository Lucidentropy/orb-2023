import type { DiscordData } from '$lib/types/discord';
import { POLL } from '$lib/apiConfig';

export const DISCORD_INVITE = 'https://discord.gg/3ZHQfaR3ky';

const REFRESH_MS = POLL.discordWidget;

export const discord = $state({
	data: null as DiscordData | null,
	loading: false,
	failed: false,
	modalOpen: false
});

let lastFetch = 0;

/** Fetches the Discord widget, skipping the request if the data is still fresh. */
export async function loadDiscord(force = false) {
	if (!force && discord.data && Date.now() - lastFetch < REFRESH_MS) return;
	discord.loading = !discord.data;
	discord.failed = false;
	try {
		const res = await fetch('/api/discord');
		if (!res.ok) throw new Error('bad status');
		discord.data = (await res.json()) as DiscordData;
		lastFetch = Date.now();
	} catch {
		discord.failed = true;
	} finally {
		discord.loading = false;
	}
}

/** Click handler for Discord links: opens the modal instead of following the invite. */
export function openDiscordModal(event?: MouseEvent) {
	if (event && (event.ctrlKey || event.metaKey || event.shiftKey || event.button === 1)) return;
	event?.preventDefault();
	discord.modalOpen = true;
}
