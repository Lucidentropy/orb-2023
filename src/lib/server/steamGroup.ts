// Orb's Steam group and its members.
import { STEAM } from '$env/static/private';
import { cacheFetch, cacheSet } from '$lib/server/cacheHandler';
import type { JsonValue } from '$lib/types/generic';
import type { SteamGroup, SteamMember } from '$lib/types/steam';
import { TTL, TIMEOUT } from '$lib/apiConfig';

const GROUP_SLUG = 'orb';
const ROSTER_KEY = ['guild', GROUP_SLUG];
const ROSTER_TTL_MS = TTL.steam.groupRoster;
const LIVE_TTL_MS = TTL.steam.groupLive;
const SUMMARY_BATCH_SIZE = 100;
const TIMEOUT_MS = TIMEOUT.steam;

/** The member list with names and avatars, refreshed daily; falls back to the last copy if Steam fails. */
export function getSteamGroup(): Promise<SteamGroup> {
	return cachedGroup(ROSTER_KEY, ROSTER_TTL_MS);
}

export async function refreshSteamGroup(): Promise<SteamGroup> {
	const group = await fetchSteamGroup();
	await cacheSet('steam', ROSTER_KEY, group as unknown as JsonValue, ROSTER_TTL_MS);
	return group;
}

/** The same group with online and in-game status no more than a few minutes old. */
export function getSteamGroupLive(): Promise<SteamGroup> {
	return cachedGroup(['guild', GROUP_SLUG, 'live'], LIVE_TTL_MS);
}

/** Who in the group is in a game, by Steam ID, no more than a minute old. Only public profiles show a game. */
export async function getSteamPlaying(): Promise<Record<string, { name: string; game: string }>> {
	const key = ['guild', GROUP_SLUG, 'playing'];
	const data = await cacheFetch('steam', key, TTL.steam.groupPlaying, async () => {
		const { members } = await getSteamGroup();
		const ids = members.filter((m) => m.communityvisibilitystate === 3).map((m) => m.steamid);
		const playing: Record<string, { name: string; game: string }> = {};
		for (const m of await fetchSummaries(ids))
			if (m.gameextrainfo) playing[m.steamid] = { name: m.personaname, game: m.gameextrainfo };
		return playing;
	});
	return data as Record<string, { name: string; game: string }>;
}

async function cachedGroup(keyParts: string[], ttlMs: number): Promise<SteamGroup> {
	// Steam leaves some member fields out, and those optional fields don't fit JsonValue.
	const data = await cacheFetch('steam', keyParts, ttlMs, () =>
		fetchSteamGroup().then((group) => group as unknown as JsonValue)
	);
	return data as unknown as SteamGroup;
}

async function fetchSummaries(ids: string[]): Promise<SteamMember[]> {
	const members: SteamMember[] = [];
	for (let i = 0; i < ids.length; i += SUMMARY_BATCH_SIZE) {
		const batch = ids.slice(i, i + SUMMARY_BATCH_SIZE);
		const res = await fetch(
			`https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/` +
				`?key=${STEAM}&steamids=${batch.join(',')}&format=json`,
			{ signal: AbortSignal.timeout(TIMEOUT_MS) }
		);
		if (!res.ok) throw new Error(`Failed to fetch Steam summaries: ${res.status}`);
		const body = await res.json();
		for (const p of body?.response?.players ?? []) {
			members.push({
				steamid: p.steamid,
				personaname: p.personaname ?? '',
				profileurl: p.profileurl,
				avatarfull: p.avatarfull,
				communityvisibilitystate: p.communityvisibilitystate,
				profilestate: p.profilestate,
				personastate: p.personastate,
				realname: p.realname,
				loccountrycode: p.loccountrycode,
				gameid: p.gameid,
				gameextrainfo: p.gameextrainfo,
				timecreated: p.timecreated
			});
		}
	}
	return members;
}

// Members wearing the {-o-} tag sort first.
function sortKey(member: SteamMember): string {
	return member.personaname.toUpperCase().replace('} ', '}');
}

async function fetchSteamGroup(): Promise<SteamGroup> {
	if (!STEAM) {
		throw new Error('Missing STEAM environment variable');
	}

	const xmlResponse = await fetch(
		`https://steamcommunity.com/groups/${GROUP_SLUG}/memberslistxml/?xml=1`,
		{ signal: AbortSignal.timeout(TIMEOUT_MS) }
	);
	if (!xmlResponse.ok) {
		throw new Error(`Failed to fetch Steam XML: ${xmlResponse.status}`);
	}
	const xml = await xmlResponse.text();

	const get = (tag: string) => {
		const match = xml.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'i'));
		return match?.[1]?.trim() ?? '';
	};

	const unwrap = (value: string) =>
		value.replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '').trim();

	// The group summary is BBCode with HTML line breaks and repeats the group name in its banner.
	const cleanText = (value: string) =>
		unwrap(value)
			.replace(/<br\s*\/?>/gi, '\n')
			.replace(/<[^>]+>/g, '')
			.replace(/\[.*?\]/g, '')
			.replace(/Clan Orb/g, '')
			.trim();

	const ids = [...xml.matchAll(/<steamID64>(.*?)<\/steamID64>/g)].map((m) => m[1].trim());
	if (!ids.length) {
		throw new Error('No Steam IDs found');
	}

	const members = (await fetchSummaries(ids)).sort((a, b) => {
		const nameA = sortKey(a);
		const nameB = sortKey(b);
		if (nameA.startsWith('{') !== nameB.startsWith('{')) {
			return nameA.startsWith('{') ? -1 : 1;
		}
		return nameA.localeCompare(nameB);
	});

	return {
		groupID: Number(get('groupID64') || 0),
		groupName: unwrap(get('groupName')),
		groupURL: unwrap(get('groupURL')),
		headline: cleanText(get('headline')),
		summary: cleanText(get('summary')),
		avatarIcon: unwrap(get('avatarIcon')),
		avatarMedium: unwrap(get('avatarMedium')),
		avatarFull: unwrap(get('avatarFull')),
		memberCount: Number(get('memberCount') || 0),
		status: {
			membersInChat: Number(get('membersInChat') || 0),
			membersInGame: Number(get('membersInGame') || 0),
			membersOnline: Number(get('membersOnline') || 0)
		},
		members
	};
}
