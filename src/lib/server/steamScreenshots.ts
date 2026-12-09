// Keeps the gallery in step with the public Steam screenshots of Orb's Steam group members.
import { STEAM } from '$env/static/private';
import { sql } from '$lib/server/db';
import { runJob } from '$lib/server/jobs';
import { cacheFetch, cacheSet } from '$lib/server/cacheHandler';
import { getSteamGroup, refreshSteamGroup } from '$lib/server/steamGroup';
import type { SteamScreenshot } from '$lib/types/steam';
import { TTL, TIMEOUT, INTERVAL, BATCH } from '$lib/apiConfig';

const MEMBER_TTL_MS = TTL.steam.memberScreenshots;
const CHECK_INTERVAL = INTERVAL.steamScreenshotSync;
const PAGE_SIZE = BATCH.steamScreenshotsPage;
// EWorkshopFileType: 4 is a screenshot.
const FILETYPE_SCREENSHOT = 4;
// ERemoteStoragePublishedFileVisibility: 0 is public; friends-only and private are skipped.
const VISIBILITY_PUBLIC = 0;

type SteamFile = {
	publishedfileid: string;
	creator: string;
	consumer_appid?: number;
	app_name?: string;
	title?: string;
	preview_url?: string;
	image_url?: string;
	file_url?: string;
	time_created?: number;
	visibility?: number;
};

const store = globalThis as typeof globalThis & {
	steamScreenshotTimer?: NodeJS.Timeout;
	steamScreenshotSyncing?: boolean;
};

/** All public screenshots of one member, newest first. */
async function fetchPublicScreenshots(steamId: string): Promise<SteamScreenshot[]> {
	const shots: SteamScreenshot[] = [];
	for (let page = 1; ; page++) {
		const url = new URL('https://api.steampowered.com/IPublishedFileService/GetUserFiles/v1/');
		url.searchParams.set('key', STEAM);
		url.searchParams.set('steamid', steamId);
		url.searchParams.set('filetype', String(FILETYPE_SCREENSHOT));
		url.searchParams.set('numperpage', String(PAGE_SIZE));
		url.searchParams.set('page', String(page));

		const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT.steamScreenshots) });
		if (!res.ok) throw new Error(`Steam GetUserFiles ${res.status} for ${steamId}`);
		const data = await res.json();
		const files: SteamFile[] = data?.response?.publishedfiledetails ?? [];
		const total = Number(data?.response?.total ?? 0);

		for (const f of files) {
			if (f.visibility !== VISIBILITY_PUBLIC) continue;
			shots.push({
				steam_file_id: f.publishedfileid,
				steam_id: f.creator,
				app_id: f.consumer_appid ?? null,
				app_name: f.app_name ?? null,
				title: f.title || null,
				preview_url: f.preview_url ?? null,
				image_url: f.image_url ?? f.file_url ?? null,
				file_created_at: f.time_created ? new Date(f.time_created * 1000).toISOString() : null
			});
		}

		if (files.length < PAGE_SIZE || page * PAGE_SIZE >= total) return shots;
	}
}

async function saveScreenshots(shots: SteamScreenshot[], steamName: string) {
	if (!shots.length) return;
	const fetchedAt = new Date();
	const rows = shots.map((s) => ({
		...s,
		full_url: s.image_url,
		steam_name: steamName,
		fetched_at: fetchedAt
	}));
	await sql`
		INSERT INTO steam_screenshots ${sql(
			rows,
			'steam_file_id',
			'steam_id',
			'app_id',
			'app_name',
			'title',
			'preview_url',
			'image_url',
			'full_url',
			'steam_name',
			'file_created_at',
			'fetched_at'
		)}
		ON CONFLICT (steam_file_id) DO UPDATE SET
			steam_id        = EXCLUDED.steam_id,
			app_id          = EXCLUDED.app_id,
			app_name        = EXCLUDED.app_name,
			title           = EXCLUDED.title,
			preview_url     = EXCLUDED.preview_url,
			image_url       = EXCLUDED.image_url,
			full_url        = EXCLUDED.full_url,
			steam_name      = EXCLUDED.steam_name,
			file_created_at = EXCLUDED.file_created_at,
			fetched_at      = EXCLUDED.fetched_at
	`;
}

/** Fetches the current Steam roster and updates its public screenshots. */
export async function syncMemberScreenshots(force = false): Promise<Record<string, unknown>> {
	if (store.steamScreenshotSyncing) return { skipped: 'already running' };
	let members = 0;
	let failures = 0;
	store.steamScreenshotSyncing = true;
	try {
		const group = await (force ? refreshSteamGroup() : getSteamGroup());
		for (const member of group.members ?? []) {
			members++;
			try {
				const key = ['screenshots', member.steamid];
				const fetchAndSave = async () => {
					const shots = await fetchPublicScreenshots(member.steamid);
					await saveScreenshots(shots, member.personaname);
					return shots;
				};
				if (force) await cacheSet('steam', key, await fetchAndSave(), MEMBER_TTL_MS);
				else await cacheFetch('steam', key, MEMBER_TTL_MS, fetchAndSave);
			} catch (err) {
				failures++;
				console.error(`[steamScreenshots] ${member.personaname} failed:`, err);
			}
		}
	} finally {
		store.steamScreenshotSyncing = false;
	}
	return { members, failures };
}

export function startScreenshotSyncSchedule() {
	clearInterval(store.steamScreenshotTimer);
	void runJob('screenshot-sync', syncMemberScreenshots);
	store.steamScreenshotTimer = setInterval(() => void runJob('screenshot-sync', syncMemberScreenshots), CHECK_INTERVAL);
	store.steamScreenshotTimer.unref();
}
