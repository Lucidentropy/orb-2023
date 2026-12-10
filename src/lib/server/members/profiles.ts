import { profileGameIds } from '$lib/data/members/games';
import { sql } from '$lib/server/db';
import { getLatestRoster } from '$lib/server/wow/roster';
import { characterSlug } from '$lib/wow/characters';
import { roleAtLeast, type User } from '$lib/types/auth';
import type {
	MemberCharacter,
	MemberProfile,
	MemberSummary,
	ProfileSettings,
	ProfileVisibility
} from '$lib/types/members';

const TEXT_MAX = 40;

/** The URL handle for a display name: "Big Dave" becomes "big-dave". */
export function handleFor(displayName: string): string {
	return displayName
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, '-')
		.replace(/^-|-$/g, '');
}

// Matches handleFor in SQL, so a handle can be looked up without storing it.
const HANDLE_SQL = sql`trim(both '-' from regexp_replace(lower(u.display_name), '[^[:alnum:]]+', '-', 'g'))`;

/** Whether `viewer` may see the profile of `ownerId`, given its visibility. */
function canSee(visibility: ProfileVisibility, ownerId: string, viewer: User | null): boolean {
	if (visibility === 'public') return true;
	if (!viewer || viewer.anonymous) return false;
	if (visibility === 'members') return true;
	return viewer.id === ownerId || roleAtLeast(viewer.role, 'admin');
}

interface SummaryRow {
	id: string;
	displayName: string;
	avatarUrl: string | null;
	role: MemberSummary['role'];
	games: string[] | null;
	visibility: ProfileVisibility | null;
	createdAt: Date;
}

function toSummary(row: SummaryRow): MemberSummary {
	return {
		handle: handleFor(row.displayName),
		displayName: row.displayName,
		avatarUrl: row.avatarUrl,
		role: row.role,
		games: row.games ?? [],
		memberSince: row.createdAt.toISOString()
	};
}

const SUMMARY_COLUMNS = sql`
	u.id, u.display_name AS "displayName", u.avatar_url AS "avatarUrl", u.role, u.created_at AS "createdAt",
	p.games, p.visibility
`;

/** Every account the viewer may see, oldest first. */
export async function listMembers(viewer: User | null): Promise<MemberSummary[]> {
	const rows = await sql<SummaryRow[]>`
		SELECT ${SUMMARY_COLUMNS} FROM users u LEFT JOIN profiles p ON p.user_id = u.id
		WHERE NOT u.anonymous AND u.disabled_at IS NULL ORDER BY u.created_at
	`;
	return rows.filter((r) => canSee(r.visibility ?? 'public', r.id, viewer)).map(toSummary);
}

/** Keys (`realm/slug`) of the guild roster's characters, which have pages on /wow. */
async function guildCharacterKeys(): Promise<Set<string>> {
	try {
		const { roster } = await getLatestRoster('retail');
		return new Set(
			roster.members.flatMap(({ character: c }) =>
				c?.realm?.slug && c.name ? [`${c.realm.slug}/${characterSlug(c.name)}`] : []
			)
		);
	} catch {
		return new Set();
	}
}

/** A profile by handle, or null when there's none or the viewer can't see it. */
export async function getMemberProfile(handle: string, viewer: User | null): Promise<MemberProfile | null> {
	const [row] = await sql<(SummaryRow & { tribesName: string | null; gtaCrew: string | null; battleTag: string | null })[]>`
		SELECT ${SUMMARY_COLUMNS}, p.tribes_name AS "tribesName", p.gta_crew AS "gtaCrew",
			(SELECT o.username FROM oauth_accounts o WHERE o.user_id = u.id AND o.provider = 'battlenet') AS "battleTag"
		FROM users u LEFT JOIN profiles p ON p.user_id = u.id
		WHERE NOT u.anonymous AND u.disabled_at IS NULL AND ${HANDLE_SQL} = ${handle}
		ORDER BY u.created_at LIMIT 1
	`;
	if (!row || !canSee(row.visibility ?? 'public', row.id, viewer)) return null;

	const [characters, guildKeys] = await Promise.all([
		sql<Omit<MemberCharacter, 'inGuild'>[]>`
			SELECT realm_slug AS "realmSlug", realm_name AS "realmName", slug, name, level,
				class_id AS "classId", race_id AS "raceId", faction
			FROM member_characters WHERE user_id = ${row.id}
			ORDER BY level DESC, name
		`,
		guildCharacterKeys()
	]);

	return {
		...toSummary(row),
		tribesName: row.tribesName,
		gtaCrew: row.gtaCrew,
		visibility: row.visibility ?? 'public',
		battleTag: row.battleTag,
		characters: characters.map((c) => ({ ...c, inGuild: guildKeys.has(`${c.realmSlug}/${c.slug}`) }))
	};
}

export async function getProfileSettings(userId: string): Promise<ProfileSettings> {
	const [row] = await sql<ProfileSettings[]>`
		SELECT games, tribes_name AS "tribesName", gta_crew AS "gtaCrew", visibility
		FROM profiles WHERE user_id = ${userId}
	`;
	return row ?? { games: [], tribesName: null, gtaCrew: null, visibility: 'public' };
}

function cleanText(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const text = value.trim().replace(/\s+/g, ' ').slice(0, TEXT_MAX);
	return text || null;
}

/** Saves the editable parts of a profile, dropping unknown games and trimming text fields. */
export async function saveProfileSettings(userId: string, input: Record<string, unknown>): Promise<void> {
	const games = Array.isArray(input.games)
		? [...new Set(input.games.filter((g): g is string => typeof g === 'string' && profileGameIds.has(g)))]
		: [];
	const visibility: ProfileVisibility = input.visibility === 'members' || input.visibility === 'private' ? input.visibility : 'public';
	const tribesName = cleanText(input.tribesName);
	const gtaCrew = cleanText(input.gtaCrew);
	await sql`
		INSERT INTO profiles (user_id, games, tribes_name, gta_crew, visibility)
		VALUES (${userId}, ${games}, ${tribesName}, ${gtaCrew}, ${visibility})
		ON CONFLICT (user_id) DO UPDATE SET games = EXCLUDED.games, tribes_name = EXCLUDED.tribes_name,
			gta_crew = EXCLUDED.gta_crew, visibility = EXCLUDED.visibility, updated_at = now()
	`;
}

export interface SyncedCharacter {
	realmSlug: string;
	realmName: string;
	name: string;
	level: number;
	classId: number | null;
	raceId: number | null;
	faction: string | null;
}

/** Replaces a member's characters with the ones on their Battle.net account. A character moves to whoever synced it last. */
export async function replaceMemberCharacters(userId: string, characters: SyncedCharacter[]): Promise<void> {
	await sql.begin(async (tx) => {
		await tx`DELETE FROM member_characters WHERE user_id = ${userId}`;
		for (const c of characters) {
			await tx`
				INSERT INTO member_characters (realm_slug, slug, user_id, name, realm_name, level, class_id, race_id, faction)
				VALUES (${c.realmSlug}, ${characterSlug(c.name)}, ${userId}, ${c.name}, ${c.realmName}, ${c.level},
					${c.classId}, ${c.raceId}, ${c.faction})
				ON CONFLICT (realm_slug, slug) DO UPDATE SET user_id = EXCLUDED.user_id, name = EXCLUDED.name,
					realm_name = EXCLUDED.realm_name, level = EXCLUDED.level, class_id = EXCLUDED.class_id,
					race_id = EXCLUDED.race_id, faction = EXCLUDED.faction, synced_at = now()
			`;
		}
	});
}

export async function countMemberCharacters(userId: string): Promise<number> {
	const [row] = await sql<{ n: number }[]>`SELECT count(*)::int AS n FROM member_characters WHERE user_id = ${userId}`;
	return row.n;
}
