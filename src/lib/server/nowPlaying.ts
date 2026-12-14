import { discordData } from '$lib/server/discordWidget';
import { getSteamPlaying } from '$lib/server/steamGroup';
import { TTL } from '$lib/apiConfig';
import type { DiscordData } from '$lib/types/discord';
import type { NowPlayingEvent } from '$lib/types/nowPlaying';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const REFRESH_MS = TTL.discordLive;
const GAP_MS = 3 * SECOND;
// The same person starting the same game again within this is left out, which also keeps a game seen on both
// Discord and Steam to one event. Voice joins always show.
const REPEAT_MS = 20 * MINUTE;
// A snapshot older than this can't tell what changed just now, and a game started longer ago than this isn't news.
const STALE_MS = 3 * MINUTE;
// Most events queued ahead at once, so a burst doesn't keep the header busy for minutes.
const MAX_QUEUED = 6;

type Seen = Omit<NowPlayingEvent, 'id'>;
type Listener = (event: NowPlayingEvent) => void;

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
	listeners: Set<Listener>;
	timer: ReturnType<typeof setInterval> | null;
	queued: number;
	recent: Map<string, number>;
	lastShowAt: number;
	running: boolean;
	count: number;
}

const store = globalThis as typeof globalThis & { nowPlayingStream?: State };
const state: State = (store.nowPlayingStream ??= {
	discord: { seen: null, at: 0 },
	voice: { seen: null, at: 0 },
	steam: { seen: null, at: 0 },
	listeners: new Set(),
	timer: null,
	queued: 0,
	recent: new Map(),
	lastShowAt: 0,
	running: false,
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
		if (state.queued >= MAX_QUEUED) continue;
		const showAt = Math.max(now, state.lastShowAt + GAP_MS);
		state.lastShowAt = showAt;
		const event = { id: `${now.toString(36)}-${state.count++}`, kind: seen.kind, name, game: seen.game };
		state.queued++;
		setTimeout(() => {
			state.queued--;
			for (const listener of state.listeners) listener(event);
		}, showAt - now);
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
	for (const [key, at] of state.recent) if (at < now - REPEAT_MS) state.recent.delete(key);
}

async function tick() {
	if (state.running) return;
	state.running = true;
	try {
		await refresh();
	} catch (err) {
		console.error('[now-playing] refresh failed:', err);
	} finally {
		state.running = false;
	}
}

/**
 * Calls `listener` with each new game start or voice join, spaced a few seconds apart. Discord and Steam are checked
 * through their shared caches only while someone is listening. Returns the unsubscribe function.
 */
export function subscribe(listener: Listener): () => void {
	state.listeners.add(listener);
	if (!state.timer) {
		void tick();
		state.timer = setInterval(tick, REFRESH_MS);
	}
	return () => {
		state.listeners.delete(listener);
		if (state.listeners.size || !state.timer) return;
		clearInterval(state.timer);
		state.timer = null;
	};
}
