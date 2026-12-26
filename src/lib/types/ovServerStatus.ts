import type { ElitesAway } from '$lib/data/orbitalVelocity/elites';
import type {
	CountryId,
	GoodId,
	OnlinePilot,
	PilotHelmet,
	ProjectId,
	SharedProject,
	SystemEvent
} from '$lib/types/orbitalVelocity';

export interface LivePilot {
	guest: boolean;
	connected: boolean;
	saves: boolean;
	arena: boolean;
	credits: number | null;
	missions: number | null;
	country: CountryId | null;
}

export interface LiveSystem {
	id: string;
	pilots: number;
	ships: number;
	crates: number;
}

export interface LiveRoom {
	pilots: Record<string, LivePilot>;
	systems: LiveSystem[];
	away: ElitesAway;
}

export interface SavedPlayer {
	id: string;
	name: string;
	title: string | null;
	helmet: PilotHelmet | null;
	country: CountryId | null;
	ship: string | null;
	system: string | null;
	landed: string | null;
	credits: number | null;
	minutes: number | null;
	arenaScore: number | null;
	savedAt: number;
}

export interface GoalStatus {
	id: ProjectId;
	/** An admin called it off. */
	ended: boolean;
	/** An admin added it, so it can be deleted. */
	added: boolean;
	project: SharedProject;
	delivered: number;
	pilots: { name: string | null; deliveries: number; lastAt: number }[];
}

export interface TravellerStatus {
	id: string;
	name: string;
	elite: boolean;
	system: string | null;
	next: string | null;
	jumping: boolean;
	fighting: boolean;
	backAt: number | null;
	/** An admin sent them away until further notice. */
	away: boolean;
}

export interface BeaconStatus {
	id: string;
	system: string;
	name: string;
	text: string;
	at: number;
}

export interface MovedPrice {
	port: string;
	system: string;
	good: GoodId;
	price: number;
	moved: number;
}

/** An event, or one that's coming up. */
export type EventStatus = SystemEvent & { added: boolean };

export interface ServerStatus {
	now: number;
	startedAt: number;
	version: string;
	online: (OnlinePilot & { live?: LivePilot })[];
	systems: LiveSystem[];
	players: SavedPlayer[];
	playerCount: number;
	goals: GoalStatus[];
	events: EventStatus[];
	travellers: TravellerStatus[];
	beacons: BeaconStatus[];
	prices: MovedPrice[];
}

/** What an admin can change from the Server page. */
export type WorldChange =
	| ({ do: 'goal'; id: ProjectId | null; announce: boolean } & Pick<
			SharedProject,
			| 'port'
			| 'title'
			| 'about'
			| 'closes'
			| 'needs'
			| 'tons'
			| 'bonus'
			| 'nearest'
			| 'reach'
			| 'supplies'
	  >)
	| { do: 'goal-count'; id: ProjectId; count: number }
	| { do: 'goal-end'; id: ProjectId; ended: boolean }
	| { do: 'goal-delete'; id: ProjectId }
	/** Without a start it begins now. Times are in ms. */
	| ({ do: 'event'; id: string | null; start: number | null; announce: boolean } & Pick<
			SystemEvent,
			'kind' | 'system' | 'end'
	  >)
	| { do: 'event-end'; id: string }
	/** Without a system they go away until they're brought back. */
	| { do: 'roamer'; id: string; system: string | null }
	| { do: 'roamer-back'; id: string }
	| { do: 'beacon'; id: string };
