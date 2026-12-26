import { BEACON_MS } from '$lib/data/orbitalVelocity/beacons';
import { eliteOf, travellersAt, type ElitesAway } from '$lib/data/orbitalVelocity/elites';
import { priceShift } from '$lib/data/orbitalVelocity/conditions';
import { easedPressure, isGood, marketOf, priceOf } from '$lib/data/orbitalVelocity/goods';
import { deliveriesTo, PROJECT_IDS, PROJECTS } from '$lib/data/orbitalVelocity/projects';
import { ROAMERS } from '$lib/data/orbitalVelocity/roamers';
import { eventsAt } from '$lib/data/orbitalVelocity/systemEvents';
import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
import { VERSION } from '$lib/data/orbitalVelocity/version';
import { sql } from '$lib/server/db';
import { liveRooms, pilotsOnline } from '$lib/server/games/orbitalVelocity';
import type {
	BeaconStatus,
	GoalStatus,
	MovedPrice,
	SavedPlayer,
	ServerStatus,
	TravellerStatus
} from '$lib/types/ovServerStatus';

const MOST_PLAYERS = 500;
const LEAST_MOVED = 0.01;

async function readPlayers(): Promise<{ players: SavedPlayer[]; playerCount: number }> {
	const rows = await sql<(Omit<SavedPlayer, 'savedAt'> & { savedAt: Date; total: number })[]>`
		SELECT s.user_id AS id, u.display_name AS name, s.updated_at AS "savedAt",
			s.save->>'title' AS title, s.save->'ship'->>'shipClass' AS ship,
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
		players: rows.map((row) => ({ ...row, savedAt: row.savedAt.getTime() })),
		playerCount: rows[0]?.total ?? 0
	};
}

async function readGoals(): Promise<GoalStatus[]> {
	const rows = await sql<
		{ project: string; name: string | null; deliveries: number; last: Date }[]
	>`
		SELECT d.project, u.display_name AS name, count(*)::int AS deliveries,
			max(d.delivered_at) AS last
		FROM ov_project_deliveries d
		LEFT JOIN users u ON u.id = d.pilot
		GROUP BY d.project, d.pilot, u.display_name
		ORDER BY deliveries DESC, last DESC
	`;
	return PROJECT_IDS.map((id) => {
		const made = rows.filter(({ project }) => project === id);
		const saved = made.reduce((sum, { deliveries }) => sum + deliveries, 0);
		const { needs } = PROJECTS[id];
		return {
			id,
			needs,
			delivered: Math.min(needs, Math.max(saved, deliveriesTo(id))),
			pilots: made.map(({ name, deliveries, last }) => ({
				name,
				deliveries,
				lastAt: last.getTime()
			}))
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

function travellers(now: number, away: ElitesAway): TravellerStatus[] {
	const places = new Map(
		travellersAt(now, away, true).map((place) => [place.roamer.pilot.id, place])
	);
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
			backAt: !place && known && 'until' in known ? known.until : null
		};
	});
}

export async function serverStatus(now = Date.now()): Promise<ServerStatus> {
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
		events: eventsAt(now),
		travellers: travellers(now, away),
		beacons,
		prices
	};
}
