import { statSync } from 'fs';
import { resolve } from 'path';
import bundledCrew from '$lib/data/gta/crew.json';
import { cacheGetStale, cacheSet } from '$lib/server/cacheHandler';
import type { CrewData, CrewMember, CrewRank, StoredCrew } from '$lib/types/gta';
import type { JsonValue } from '$lib/types/generic';

export const ORB_CREW_ID = bundledCrew.crewId;

// Uploads never go stale on their own; the long TTL only keeps the cache purge away from them.
const KEEP_MS = 10 * 365 * 24 * 60 * 60 * 1000;

function bundledUpdatedAt(): string {
	try {
		return statSync(resolve('src/lib/data/gta/crew.json')).mtime.toISOString();
	} catch {
		return '';
	}
}

/** The latest uploaded crew roster, or the bundled crew.json if none has been uploaded. */
export async function getCrew(): Promise<StoredCrew> {
	const stored = await cacheGetStale<StoredCrew>('gta', ['crew']);
	return stored ?? { crew: bundledCrew as CrewData, updatedAt: bundledUpdatedAt() };
}

function str(v: unknown): string {
	return typeof v === 'string' ? v : '';
}

function num(v: unknown): number {
	return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

/** Checks a pasted Social Club rankMembership response and keeps only the fields the site uses. */
export function parseCrew(text: string): CrewData | string {
	let raw: unknown;
	try {
		raw = JSON.parse(text);
	} catch {
		return "That isn't valid JSON.";
	}
	const r = raw as { crewId?: unknown; crewRanks?: unknown };
	if (r.crewId !== ORB_CREW_ID) return `That's not the Orb crew (expected crewId ${ORB_CREW_ID}).`;
	if (!Array.isArray(r.crewRanks) || !r.crewRanks.length) return 'No crewRanks found.';

	const crewRanks: CrewRank[] = r.crewRanks.map((rank) => {
		const members: unknown[] = Array.isArray(rank?.rankMembers) ? rank.rankMembers : [];
		const rankMembers: CrewMember[] = members
			.map((m) => {
				const x = m as Record<string, unknown>;
				const clan = (x.primaryClan ?? {}) as Record<string, unknown>;
				return {
					avatarUrl: str(x.avatarUrl),
					nickname: str(x.nickname),
					rockstarId: num(x.rockstarId),
					dateJoined: str(x.dateJoined),
					rankOrder: num(x.rankOrder),
					primaryClan: { id: num(clan.id), name: str(clan.name), tag: str(clan.tag), color: str(clan.color), rankOrder: num(clan.rankOrder) }
				};
			})
			.filter((m) => m.nickname && m.rockstarId);
		return { name: str(rank?.name), rankOrder: num(rank?.rankOrder), memberCount: rankMembers.length, rankMembers };
	});

	if (!crewRanks.some((rank) => rank.memberCount)) return 'No members found.';
	return { crewId: ORB_CREW_ID, crewRanks };
}

export async function saveCrew(crew: CrewData): Promise<void> {
	const stored: StoredCrew = { crew, updatedAt: new Date().toISOString() };
	await cacheSet('gta', ['crew'], stored as unknown as JsonValue, KEEP_MS);
}
