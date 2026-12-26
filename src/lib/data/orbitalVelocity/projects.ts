import type {
	ProjectId,
	ProjectStage,
	SharedProject,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { SYSTEMS } from './systems';

/** The game's own projects, which admins can change and add to. */
export const OWN_PROJECTS: Record<ProjectId, SharedProject> = {
	'tidewrack-depot': {
		title: 'Help rebuild Tidewrack Depot',
		about:
			'Tidewrack Depot in the Tidewrack system is a wreck, and a crew out there is putting it back together.',
		port: 'tidewrack-station-2',
		needs: 10,
		nearest: 2,
		reach: 2,
		tons: 5,
		supplies: ['hull plating', 'air scrubbers', 'pipes and valves', 'power cable', 'airlock seals'],
		bonus: 800,
		closes: true,
		derelict: {
			description:
				'A fuel depot that somebody shot full of holes. A repair crew is camped in the one dock that still holds air, waiting for supplies.',
			outfitter: false,
			powered: false,
			litWindows: 0,
			damage: 0.8,
			wear: 0.9
		},
		rebuilt: {
			description:
				'Round fuel tanks on a spine, with new plating wherever there used to be a hole. Pilots flew in everything it was rebuilt with.',
			outfitter: true,
			powered: true,
			litWindows: 1,
			damage: 0,
			wear: 0.25
		}
	}
};

/** What a station without a wreck of its own is like while it's closed. */
const WRECK: ProjectStage = {
	description:
		'Closed until it’s fixed. A repair crew is camped in the one dock that still holds air, waiting for supplies.',
	outfitter: false,
	powered: false,
	litWindows: 0,
	damage: 0.8,
	wear: 0.9
};

/** Every project there is now, finished ones included. */
export const PROJECTS: Record<ProjectId, SharedProject> = { ...OWN_PROJECTS };

export const projectIds = (): ProjectId[] => Object.keys(PROJECTS);

/** The share of the damage that's mended by the time the last delivery comes in. */
const MENDED = 0.6;

const delivered = new Map<ProjectId, number>();
/** What stations were like before a project changed them, by ID. */
const before = new Map<string, ProjectStage>();

/** Whether it could be the ID of a project, as a saved mission may be for one that's over. */
export const isProject = (value: unknown): value is ProjectId =>
	typeof value === 'string' && /^[a-z0-9-]{1,60}$/.test(value);

/** How many deliveries a project has had, up to what it needs. */
export const deliveriesTo = (id: ProjectId): number => delivered.get(id) ?? 0;

/** Whether a project has all it needs, or is over. */
export const isFinished = (id: ProjectId): boolean =>
	!PROJECTS[id] || deliveriesTo(id) >= PROJECTS[id].needs;

export const projectAt = (port: Pick<SystemObject, 'id'>): ProjectId | null =>
	projectIds().find((id) => PROJECTS[id].port === port.id) ?? null;

/** Whether a port is waiting to be rebuilt. Pilots can dock there, but it has no services. */
export function isDerelict(port: Pick<SystemObject, 'id'>): boolean {
	const project = projectAt(port);
	return !!project && PROJECTS[project].closes && !isFinished(project);
}

/** The station a project is for, or null if it's no longer in the game. */
export const projectPort = (id: ProjectId) => stationAt(PROJECTS[id]?.port);

export function stationAt(portId: string | undefined) {
	for (const system of SYSTEMS) {
		const port = system.objects.find((object) => object.id === portId);
		if (port?.kind === 'station') return { system, port };
	}
	return null;
}

function stageOf({ description, outfitter, powered, litWindows, damage, wear }: ProjectStage) {
	return { description, outfitter, powered, litWindows, damage, wear };
}

/** Sets how many deliveries a project has had, and changes its station to match. */
export function setDeliveries(id: ProjectId, count: number): void {
	const project = PROJECTS[id];
	if (!project) return;
	const { needs, closes, derelict = WRECK, rebuilt } = project;
	delivered.set(id, Math.max(0, Math.min(needs, count)));
	const station = projectPort(id)?.port;
	if (!station) return;
	const own = before.get(station.id) ?? stageOf(station);
	before.set(station.id, own);
	const share = deliveriesTo(id) / needs;
	const damage = (derelict.damage ?? 0) * (1 - share * MENDED);
	Object.assign(
		station,
		isFinished(id) ? (rebuilt ?? own) : closes ? { ...derelict, damage } : own
	);
}

/** Has these projects and no others. Stations without one go back to how they were. */
export function setProjects(projects: Record<ProjectId, SharedProject>): void {
	for (const [port, own] of before) {
		const station = stationAt(port)?.port;
		if (station) Object.assign(station, own);
	}
	for (const id of projectIds()) delete PROJECTS[id];
	Object.assign(PROJECTS, projects);
	for (const id of projectIds()) setDeliveries(id, deliveriesTo(id));
}

for (const id of projectIds()) setDeliveries(id, 0);
