import { discordData } from '$lib/server/discordWidget';
import { getSteamPlaying } from '$lib/server/steamGroup';
import { POLL } from '$lib/apiConfig';
import type { DiscordData } from '$lib/types/discord';
import type { NowPlayingEvent, NowPlayingFeed } from '$lib/types/nowPlaying';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const REFRESH_MS = POLL.nowPlaying;
// Events show this long after they're seen, so every browser polling has them by then.
const LEAD_MS = REFRESH_MS + 2 * SECOND;
const GAP_MS = 3 * SECOND;
const KEEP_MS = MINUTE;
// The same person starting the same game again within this is left out, which also keeps a game seen on both
// Discord and Steam to one event. Voice joins always show.
const REPEAT_MS = 20 * MINUTE;
// A snapshot older than this can't tell what changed just now, and a game started longer ago than this isn't news.
const STALE_MS = 3 * MINUTE;
// Most events queued ahead at once, so a burst doesn't keep the header busy for minutes.
const MAX_QUEUED = 6;

type Seen = Pick<NowPlayingEvent, 'kind' | 'name' | 'game'>;

interface Player {
	name: string;
	game: string;
	startedAt?: number;
}

/** The last snapshot from one source: a game or voice channel ID per person. */
interface Source {
	seen: Map<string, string> | null;
	at: number;
}

interface State {
	discord: Source;
	voice: Source;
	steam: Source;
	events: NowPlayingEvent[];
	recent: Map<string, number>;
	lastShowAt: number;
	refreshedAt: number;
	pending: Promise<void> | null;
	count: number;
}

const store = globalThis as typeof globalThis & { nowPlaying?: State };
const state: State = (store.nowPlaying ??= {
	discord: { seen: null, at: 0 },
	voice: { seen: null, at: 0 },
	steam: { seen: null, at: 0 },
	events: [],
	recent: new Map(),
	lastShowAt: 0,
	refreshedAt: 0,
	pending: null,
	count: 0
});

function displayName(name: string): string {
	return name.replace(/\{-o-\}/gi, '').trim();
}

/** Who someone is across Discord and Steam, where their names usually differ only in tags and spacing. */
function personKey(name: string): string {
	return displayName(name)
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]/gu, '');
}

/**
 * Saves a new snapshot and returns what each changed key held before. The first snapshot, or one after a stale one,
 * only sets the baseline.
 */
function changed(source: Source, values: Map<string, string>, now: number): [string, string?][] {
	const before = source.seen;
	const usable = before && now - source.at < STALE_MS;
	source.seen = values;
	source.at = now;
	if (!usable) return [];
	return [...values]
		.filter(([key, value]) => before.get(key) !== value)
		.map(([key]) => [key, before.get(key)]);
}

/** Players who started a different game since the last snapshot. */
function started(source: Source, players: Map<string, Player>, now: number): Seen[] {
	const games = new Map([...players].map(([key, p]) => [key, p.game]));
	return changed(source, games, now)
		.map(([key]) => players.get(key)!)
		.filter((p) => !p.startedAt || now - p.startedAt < STALE_MS)
		.map((p) => ({ kind: 'game', name: p.name, game: p.game }));
}

/** Members who came into voice since the last snapshot. Moving between channels doesn't count. */
function joinedVoice(data: DiscordData, now: number): Seen[] {
	const inVoice = new Map<string, string>();
	for (const m of data.members) if (m.channel_id) inVoice.set(m.username, m.channel_id);
	return changed(state.voice, inVoice, now)
		.filter(([, before]) => !before)
		.map(([name]) => ({ kind: 'voice', name, game: null }));
}

function discordPlayers(data: DiscordData): Map<string, Player> {
	const players = new Map<string, Player>();
	for (const m of data.members)
		if (m.game?.name)
			players.set(m.username, {
				name: m.username,
				game: m.game.name,
				startedAt: m.game.started_at ? Date.parse(m.game.started_at) : undefined
			});
	return players;
}

async function steamPlayers(): Promise<Map<string, Player>> {
	const playing = await getSteamPlaying();
	return new Map(Object.entries(playing).map(([id, p]) => [id, { name: p.name, game: p.game }]));
}

function announce(found: Seen[], now: number) {
	for (const seen of found) {
		const name = displayName(seen.name);
		if (!name) continue;
		if (seen.kind === 'game') {
			const key = `${personKey(seen.name)}|${(seen.game ?? '').toLowerCase()}`;
			if ((state.recent.get(key) ?? 0) > now - REPEAT_MS) continue;
			state.recent.set(key, now);
		}
		if (state.events.filter((e) => e.showAt > now).length >= MAX_QUEUED) continue;
		const showAt = Math.max(now + LEAD_MS, state.lastShowAt + GAP_MS);
		state.lastShowAt = showAt;
		const id = `${now.toString(36)}-${state.count++}`;
		state.events.push({ id, kind: seen.kind, name, game: seen.game, showAt });
	}
}

async function refresh() {
	const now = Date.now();
	const found: Seen[] = [];
	const [discord, steam] = await Promise.allSettled([discordData(), steamPlayers()]);
	if (discord.status === 'fulfilled') {
		found.push(...started(state.discord, discordPlayers(discord.value), now));
		found.push(...joinedVoice(discord.value, now));
	}
	if (steam.status === 'fulfilled') found.push(...started(state.steam, steam.value, now));
	announce(found, now);
	state.events = state.events.filter((e) => e.showAt > now - KEEP_MS);
	for (const [key, at] of state.recent) if (at < now - REPEAT_MS) state.recent.delete(key);
}

/**
 * Who started a game or joined voice lately, each with the time to show it. Discord and Steam are checked only while
 * someone is asking, at most every few seconds, through their shared caches.
 */
export async function nowPlaying(): Promise<NowPlayingFeed> {
	if (Date.now() - state.refreshedAt >= REFRESH_MS) {
		state.refreshedAt = Date.now();
		state.pending ??= refresh()
			.catch((err) => console.error('[now-playing] refresh failed:', err))
			.finally(() => (state.pending = null));
	}
	if (state.pending) await state.pending;
	return { now: Date.now(), events: state.events };
}
