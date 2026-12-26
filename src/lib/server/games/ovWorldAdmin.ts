import { randomUUID } from 'node:crypto';
import { eliteOf } from '$lib/data/orbitalVelocity/elites';
import { portsOf } from '$lib/data/orbitalVelocity/missions';
import { stationAt } from '$lib/data/orbitalVelocity/projects';
import { ROAMERS } from '$lib/data/orbitalVelocity/roamers';
import { EVENT_KINDS } from '$lib/data/orbitalVelocity/systemEvents';
import {
	findSystem,
	pathBetween,
	STARTING_SYSTEM,
	SYSTEMS
} from '$lib/data/orbitalVelocity/systems';
import { openRooms } from '$lib/server/games/orbitalVelocity';
import { writeRemoved } from '$lib/server/games/ovBeacons';
import { ADDED_EVENT, eventsKnown } from '$lib/server/games/ovStatus';
import {
	dropChange,
	keepChange,
	keptProjects,
	loadWorld,
	type KeptProject
} from '$lib/server/games/ovWorld';
import { UUID } from '$lib/server/inputs';
import type { StarSystem, SystemEventId } from '$lib/types/orbitalVelocity';
import type { WorldChange } from '$lib/types/ovServerStatus';

type Input = Record<string, unknown>;
type Change = (input: Input, by: string | null, now: number) => Promise<string | void>;

const TITLE_LENGTH = 60;
const ABOUT_LENGTH = 400;
const SUPPLY_LENGTH = 40;
const MOST_SUPPLIES = 12;
const MOST_JUMPS = 8;
const LONGEST_EVENT = 72 * 3600_000;
const FURTHEST_AHEAD = 30 * 24 * 3600_000;

const text = (value: unknown, most: number): string =>
	typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, most) : '';

const whole = (value: unknown, least: number, most: number): number | null =>
	Number.isSafeInteger(value) && (value as number) >= least && (value as number) <= most
		? (value as number)
		: null;

/** Whether any port the right number of jumps away could have the supplies. */
function hasSupplier(system: StarSystem, nearest: number, reach: number): boolean {
	return SYSTEMS.some((from) => {
		const jumps = pathBetween(from, system)?.length ?? Infinity;
		return from !== system && jumps >= nearest && jumps <= reach && portsOf(from).length > 0;
	});
}

function goalOf(id: unknown): KeptProject | undefined {
	const goals = keptProjects();
	return typeof id === 'string' && Object.hasOwn(goals, id) ? goals[id] : undefined;
}

/** Why a goal can't go on at a station, or null if it can. */
function taken(id: string | null, port: string): string | null {
	const other = Object.entries(keptProjects()).find(
		([key, project]) => key !== id && project.port === port && !project.ended
	);
	return other
		? `“${other[1].title}” is at that station already. End it first, even if it’s finished`
		: null;
}

const goal: Change = async (input, by, now) => {
	const old = goalOf(input.id);
	if (input.id && !old) return 'That goal is gone';
	const port = old?.port ?? text(input.port, 100);
	const place = stationAt(port);
	if (!place?.port.landable) return 'Pick a station';
	const [title, about] = [text(input.title, TITLE_LENGTH), text(input.about, ABOUT_LENGTH)];
	if (!title || !about) return 'It needs a title and a description';
	const supplies = Array.isArray(input.supplies)
		? input.supplies.map((one) => text(one, SUPPLY_LENGTH)).filter(Boolean)
		: [];
	if (!supplies.length || supplies.length > MOST_SUPPLIES)
		return `List 1 to ${MOST_SUPPLIES} kinds of supplies`;
	const needs = whole(input.needs, 1, 1000);
	if (!needs) return 'It can take 1 to 1,000 deliveries';
	const tons = whole(input.tons, 1, 500);
	if (!tons) return 'A delivery can weigh 1 to 500 t';
	const bonus = whole(input.bonus, 0, 1_000_000);
	if (bonus === null) return 'The bonus can be up to 1,000,000 credits';
	const [nearest, reach] = [whole(input.nearest, 1, MOST_JUMPS), whole(input.reach, 1, MOST_JUMPS)];
	if (!nearest || !reach || nearest > reach)
		return `Supplies can come from 1 to ${MOST_JUMPS} jumps away`;
	if (!hasSupplier(place.system, nearest, reach))
		return `No port is ${nearest === reach ? nearest : `${nearest} to ${reach}`} jumps from ${place.port.name}`;
	const closes = input.closes === true;
	if (closes && place.system === STARTING_SYSTEM)
		return 'New pilots start in that system, so its stations have to stay open';
	const problem = !old?.ended && taken(typeof input.id === 'string' ? input.id : null, port);
	if (problem) return problem;
	const next: KeptProject = {
		...(old ?? { since: now }),
		port,
		title,
		about,
		closes,
		needs,
		tons,
		bonus,
		nearest,
		reach,
		supplies
	};
	const id = old ? (input.id as string) : `goal-${randomUUID().slice(0, 13)}`;
	const news = `Community goal at ${place.port.name}, ${place.system.name} system: ${title}`;
	await keepChange('project', id, next, by, input.announce === true ? news : undefined);
};

/** Changes one of the goals there are. */
const changeGoal =
	(
		change: (old: KeptProject, input: Input, now: number, id: string) => KeptProject | string
	): Change =>
	async (input, by, now) => {
		const id = String(input.id);
		const old = goalOf(id);
		if (!old) return 'That goal is gone';
		const next = change(old, input, now, id);
		if (typeof next === 'string') return next;
		await keepChange('project', id, next, by);
	};

const event: Change = async (input, by, now) => {
	const old = input.id ? eventsKnown(now).find(({ id }) => id === input.id) : undefined;
	if (input.id && !old) return 'That event is over';
	if (typeof input.kind !== 'string' || !Object.hasOwn(EVENT_KINDS, input.kind))
		return 'Pick a kind of event';
	const kind = input.kind as SystemEventId;
	const system = typeof input.system === 'string' ? findSystem(input.system) : null;
	if (!system) return 'Pick a system';
	const start = whole(input.start, 0, now + FURTHEST_AHEAD) ?? now;
	const end = whole(input.end, now, start + LONGEST_EVENT);
	if (!end || end <= start) return 'It can last up to 72 hours, and has to end after it starts';
	const { name, description } = EVENT_KINDS[kind];
	const announce = input.announce === true;
	const begun = start <= now;
	const id = old?.id ?? `${ADDED_EVENT}${randomUUID()}`;
	await keepChange(
		'event',
		id,
		{ id, kind, system: system.id, start, end, announce: announce && !begun },
		by,
		announce && begun ? `${name} in the ${system.name} system. ${description}` : undefined
	);
};

const endEvent: Change = async ({ id }, by, now) => {
	const known = eventsKnown(now).find((one) => one.id === id);
	if (!known) return 'That event is over already';
	const { added, ...old } = known;
	if (added && old.start > now) return dropChange('event', old.id);
	await keepChange('event', old.id, { ...old, end: Math.max(old.start, now) }, by);
};

function pilotOf(id: unknown): string | null {
	return ROAMERS.find(({ pilot }) => pilot.id === id)?.pilot.id ?? null;
}

const roamer: Change = async ({ id, system }, by, now) => {
	const pilot = pilotOf(id);
	if (!pilot) return 'Nobody by that name is travelling';
	const to = typeof system === 'string' ? findSystem(system) : null;
	if (system !== null && !to?.traffic) return 'Pick a system that ships fly to';
	if (openRooms().some((room) => room.fighting(pilot)))
		return 'They’re in a fight with a player. Try again once it’s over';
	await keepChange('roamer', pilot, { system: to?.id ?? null, at: now }, by);
	if (to && eliteOf(pilot)) for (const room of openRooms()) room.revive(pilot);
};

const roamerBack: Change = async ({ id }) => {
	const pilot = pilotOf(id);
	if (!pilot) return 'Nobody by that name is travelling';
	await dropChange('roamer', pilot);
	for (const room of openRooms()) room.revive(pilot);
};

const beacon: Change = async ({ id }, by) => {
	if (typeof id !== 'string' || !UUID.test(id)) return 'That message is gone';
	for (const room of openRooms()) if (await room.removeBeacon(id, by)) return;
	if (!(await writeRemoved(id, by))) return 'That message is gone already';
};

const CHANGES: Record<WorldChange['do'], Change> = {
	goal,
	'goal-count': changeGoal((old, { count }, now) => {
		const base = whole(count, 0, old.needs);
		return base === null
			? `It can have 0 to ${old.needs} deliveries`
			: { ...old, since: now, base };
	}),
	'goal-end': changeGoal((old, { ended }, now, id) =>
		ended === true ? { ...old, ended: true } : (taken(id, old.port) ?? { ...old, ended: false })
	),
	async 'goal-delete'({ id }) {
		if (typeof id !== 'string' || !goalOf(id)?.ended)
			return 'Only a goal that has ended can be deleted';
		await dropChange('project', id);
	},
	event,
	'event-end': endEvent,
	roamer,
	'roamer-back': roamerBack,
	beacon
};

/** Makes a change an admin asked for. Returns why it can't, or null once it's made. */
export async function changeWorld(
	input: Input,
	by: string | null,
	now = Date.now()
): Promise<string | null> {
	const { do: what } = input;
	if (typeof what !== 'string' || !Object.hasOwn(CHANGES, what)) return 'Unknown change';
	await loadWorld();
	return (await CHANGES[what as WorldChange['do']](input, by, now)) ?? null;
}
