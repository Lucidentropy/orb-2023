import type { ElitesAway } from '$lib/data/orbitalVelocity/elites';
import type { GoodId, OnlinePilot, ProjectId, SystemEvent } from '$lib/types/orbitalVelocity';

export interface LivePilot {
	guest: boolean;
	connected: boolean;
	saves: boolean;
	arena: boolean;
	credits: number | null;
	missions: number | null;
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
	delivered: number;
	needs: number;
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

export interface ServerStatus {
	now: number;
	startedAt: number;
	version: string;
	online: (OnlinePilot & { live?: LivePilot })[];
	systems: LiveSystem[];
	players: SavedPlayer[];
	playerCount: number;
	goals: GoalStatus[];
	events: SystemEvent[];
	travellers: TravellerStatus[];
	beacons: BeaconStatus[];
	prices: MovedPrice[];
}
