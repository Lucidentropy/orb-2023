import { WOW_EDITIONS } from '$lib/data/wow/editions';
import { sql, type Query } from '$lib/server/db';
import { characterSlug } from '$lib/wow/characters';
import type { WowActivityItem, WowApiResponse, WowCharacter, WowEdition } from '$lib/types/wow';
import { persistActivity } from './activity';

interface RosterObservation {
    day: string;
    fetchedAt: string;
    characters: WowCharacter[];
}

function joinedCharacters(
    edition: WowEdition,
    previous: RosterObservation,
    current: RosterObservation
): WowActivityItem[] {
    const fallbackRealm = WOW_EDITIONS[edition].realmSlug;
    const realm = (character: WowCharacter) => character.realm?.slug || fallbackRealm;
    const nameKey = (character: WowCharacter) => `${realm(character)}:${characterSlug(character.name)}`;
    const identity = (character: WowCharacter) =>
        character.id == null ? nameKey(character) : `${realm(character)}:id:${character.id}`;
    const previousCharacters = previous.characters.filter((character) => character?.name);
    const previousIds = new Set(previousCharacters.map(identity));
    const previousNames = new Set(previousCharacters.map(nameKey));
    const previousNamesWithoutIds = new Set(previousCharacters.filter((c) => c.id == null).map(nameKey));

    return current.characters
        .filter((character) =>
            character?.name &&
            !previousIds.has(identity(character)) &&
            !(character.id == null ? previousNames : previousNamesWithoutIds).has(nameKey(character))
        )
        .map((character) => ({
            timestamp: Date.parse(current.fetchedAt),
            character_joined_guild: {
                edition,
                snapshot_date: current.day,
                character: { id: character.id, name: character.name, realm: { slug: realm(character) } }
            }
        }));
}

// Some early snapshots stored only the eligible members while reporting the full roster total.
function rosterObservations(query: Query, edition: WowEdition, limit: number | null) {
    return query<RosterObservation[]>`
        SELECT snapshot_date::text AS day,
               COALESCE(data #>> '{meta,fetchedAt}', created_at::text) AS "fetchedAt",
               jsonb_path_query_array(data, '$.roster.members[*].character') AS characters
        FROM wow_roster_daily
        WHERE edition = ${edition}
          AND jsonb_path_exists(data, '$.roster.members[*].character.name')
          AND jsonb_array_length(jsonb_path_query_array(data, '$.roster.members[*].character.name'))::text
              = data #>> '{roster,total}'
        ORDER BY snapshot_date DESC
        LIMIT ${limit}
    `;
}

async function lockRosterHistory(query: Query, edition: WowEdition) {
    await query`SELECT pg_advisory_xact_lock(hashtext(${'clanorb:wow-roster-history:' + edition}))`;
}

async function backfillEdition(edition: WowEdition) {
    return sql.begin(async (query) => {
        await lockRosterHistory(query, edition);
        const observations = (await rosterObservations(query, edition, null)).reverse();
        const joins: WowActivityItem[] = [];
        for (let i = 1; i < observations.length; i++) {
            joins.push(...joinedCharacters(edition, observations[i - 1], observations[i]));
        }
        return persistActivity(joins, query);
    });
}

let backfill: Promise<{ retail: number; forever: number }> | undefined;

export function backfillRosterJoins() {
    backfill ??= Promise.all([backfillEdition('retail'), backfillEdition('forever')])
        .then(([retail, forever]) => ({ retail, forever }))
        .catch((error) => {
            backfill = undefined;
            throw error;
        });
    return backfill;
}

export async function recordRosterHistory(edition: WowEdition, day: string, snapshot: WowApiResponse) {
    const fetchedAt = snapshot.meta.fetchedAt;
    const characters = snapshot.roster.members.map((member) => member.character);
    await sql.begin(async (query) => {
        await lockRosterHistory(query, edition);
        const [previous] = await rosterObservations(query, edition, 1);
        if (previous && Date.parse(previous.fetchedAt) >= Date.parse(fetchedAt)) return;
        if (previous) {
            await persistActivity(joinedCharacters(edition, previous, { day, fetchedAt, characters }), query);
        }

        await query`
            INSERT INTO wow_roster_daily (snapshot_date, edition, data)
            VALUES (${day}, ${edition}, ${JSON.stringify(snapshot)}::text::jsonb)
            ON CONFLICT (snapshot_date, edition)
            DO UPDATE SET data = EXCLUDED.data, created_at = now()
        `;
    });
}
