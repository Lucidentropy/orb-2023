import { BEACON_MS } from '$lib/data/orbitalVelocity/beacons';
import { eliteOf, travellersAt, type ElitesAway } from '$lib/data/orbitalVelocity/elites';
import { priceShift } from '$lib/data/orbitalVelocity/conditions';
import { easedPressure, isGood, marketOf, priceOf } from '$lib/data/orbitalVelocity/goods';
import { readCountry } from '$lib/data/orbitalVelocity/flags';
import { readHelmet } from '$lib/data/orbitalVelocity/helmets';
import { OWN_PROJECTS } from '$lib/data/orbitalVelocity/projects';
import { ROAMERS } from '$lib/data/orbitalVelocity/roamers';
import { eventsBetween } from '$lib/data/orbitalVelocity/systemEvents';
import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
import { VERSION } from '$lib/data/orbitalVelocity/version';
import { sql } from '$lib/server/db';
import { liveRooms, pilotsOnline } from '$lib/server/games/orbitalVelocity';
import { countToward } from '$lib/server/games/ovProjects';
import { keptProjects, loadWorld, worldChanges } from '$lib/server/games/ovWorld';
import type {
	BeaconStatus,
	EventStatus,
	GoalStatus,
	MovedPrice,
	SavedPlayer,
	ServerStatus,
	TravellerStatus
} from '$lib/types/ovServerStatus';

const MOST_PLAYERS = 500;
const LEAST_MOVED = 0.01;
/** How far ahead the events that the clock brings are shown, in ms. */
const AHEAD_MS = 6 * 3600_000;
/** What the IDs of admins' own events start with. */
export const ADDED_EVENT = 'added-';

async function readPlayers(): Promise<{ players: SavedPlayer[]; playerCount: number }> {
	const rows = await sql<(Omit<SavedPlayer, 'savedAt'> & { savedAt: Date; total: number })[]>`
		SELECT s.user_id AS id, u.display_name AS name, s.updated_at AS "savedAt",
			s.save->>'title' AS title, s.save->'helmet' AS helmet, s.save->>'country' AS country,
			s.save->'ship'->>'shipClass' AS ship,
			s.save->>'system' AS system, s.save->>'landed' AS landed,
			(s.save->>'credits')::float8 AS credits,
			(s.save->'record'->>'minutesPlayed')::float8 AS minutes,
			(s.save->'record'->>'arenaScore')::float8 AS "arenaScore",
			count(*) OVER ()::int AS total
		FROM game_saves s
		JOIN users u ON u.id = s.user_id
		WHERE s.game = 'orbital-velocity'
		ORDER BY s.updated_at DESC
		LIMIT ${MOST_PLAYERS}
	`;
	return {
		players: rows.map((row) => ({
			...row,
			helmet: readHelmet(row.helmet),
			country: readCountry(row.country),
			savedAt: row.savedAt.getTime()
		})),
		playerCount: rows[0]?.total ?? 0
	};
}

async function readGoals(): Promise<GoalStatus[]> {
	const rows = await sql<{ project: string; name: string | null; delivered_at: Date }[]>`
		SELECT d.project, u.display_name AS name, d.delivered_at
		FROM ov_project_deliveries d
		LEFT JOIN users u ON u.id = d.pilot
		ORDER BY d.delivered_at
	`;
	return Object.entries(keptProjects()).map(([id, { ended = false, ...project }]) => {
		const made = rows.filter((row) => row.project === id);
		const pilots = new Map<string | null, GoalStatus['pilots'][number]>();
		for (const { name, delivered_at } of made)
			if (delivered_at.getTime() >= (project.since ?? 0))
				pilots.set(name, {
					name,
					deliveries: (pilots.get(name)?.deliveries ?? 0) + 1,
					lastAt: delivered_at.getTime()
				});
		return {
			id,
			ended,
			added: !Object.hasOwn(OWN_PROJECTS, id),
			project,
			delivered: Math.min(project.needs, countToward(id, project, made)),
			pilots: [...pilots.values()].toSorted((a, b) => b.deliveries - a.deliveries)
		};
	});
}

async function readBeacons(now: number): Promise<BeaconStatus[]> {
	const rows = await sql<(Omit<BeaconStatus, 'at'> & { at: Date })[]>`
		SELECT id, system, author AS name, message AS text, created_at AS at
		FROM ov_beacons
		WHERE removed_at IS NULL AND created_at > ${new Date(now - BEACON_MS)}
		ORDER BY created_at DESC
	`;
	return rows.map((row) => ({ ...row, at: row.at.getTime() }));
}

async function readPrices(now: number): Promise<MovedPrice[]> {
	const rows = await sql<{ port: string; good: string; pressure: number; at: Date }[]>`
		SELECT port, good, pressure, updated_at AS at FROM ov_markets
	`;
	const ports = new Map(
		SYSTEMS.flatMap(({ id, objects }) =>
			objects.map((port) => [port.id, { port, system: id }] as const)
		)
	);
	return rows
		.flatMap(({ port: id, good, pressure, at }) => {
			const place = ports.get(id);
			const level = place && isGood(good) ? marketOf(place.port)[good] : undefined;
			const moved = easedPressure(pressure, at.getTime(), now);
			if (!place || !isGood(good) || !level || Math.abs(moved) < LEAST_MOVED) return [];
			const price = priceOf(good, level, moved + priceShift(place.port, good, now));
			return [{ port: place.port.name, system: place.system, good, price, moved }];
		})
		.sort((a, b) => Math.abs(b.moved) - Math.abs(a.moved));
}

/** Events going on, ones about to start, and any that admins planned further ahead. */
export function eventsKnown(now: number): EventStatus[] {
	const soon = eventsBetween(now, now + AHEAD_MS);
	const later = worldChanges(now).events.filter(
		({ start, end }) => start > now + AHEAD_MS && start < end
	);
	return [...soon, ...later]
		.map((event) => ({ ...event, added: event.id.startsWith(ADDED_EVENT) }))
		.toSorted((a, b) => a.start - b.start);
}

function travellers(now: number, away: ElitesAway): TravellerStatus[] {
	const places = new Map(
		travellersAt(now, away, true).map((place) => [place.roamer.pilot.id, place])
	);
	const { roamers } = worldChanges(now);
	return ROAMERS.map(({ pilot: { id, name } }) => {
		const place = places.get(id);
		const known = away[id];
		return {
			id,
			name,
			elite: !!eliteOf(id),
			system: place?.system.id ?? null,
			next: place?.next?.id ?? null,
			jumping: place?.phase === 'jumping',
			fighting: !!place?.fighting,
			backAt: !place && known && 'until' in known ? known.until : null,
			away: !!roamers[id] && !roamers[id].system
		};
	});
}

export async function serverStatus(now = Date.now()): Promise<ServerStatus> {
	await loadWorld();
	const [saved, goals, beacons, prices] = await Promise.all([
		readPlayers(),
		readGoals(),
		readBeacons(now),
		readPrices(now)
	]);
	const rooms = liveRooms();
	const live = Object.assign({}, ...rooms.map(({ pilots }) => pilots));
	const away: ElitesAway = Object.assign({}, ...rooms.map((room) => room.away));
	return {
		now,
		startedAt: Math.round(now - process.uptime() * 1000),
		version: VERSION,
		online: pilotsOnline().map((pilot) => ({ ...pilot, live: live[pilot.id] })),
		systems: rooms.flatMap(({ systems }) => systems),
		...saved,
		goals,
		events: eventsKnown(now),
		travellers: travellers(now, away),
		beacons,
		prices
	};
}
