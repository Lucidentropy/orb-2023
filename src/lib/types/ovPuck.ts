import type { PilotHelmet } from './orbitalVelocity';
import type { PuckSide, PuckState, PuckWin, TablePoint } from '$lib/orbitalVelocity/puckTable';

export type PuckPlayer = { id: string; name: string; helmet: PilotHelmet };
export type PuckInvite = { player: PuckPlayer; incoming: boolean };
export type PuckMatch = { id: number; side: PuckSide; rival: PuckPlayer; state: PuckState };
export type PuckAction =
	| { soloWin: PuckWin }
	| { invite: string }
	| { answer: string; yes: boolean }
	| { cancel: true }
	| { leave: number }
	| { match: number; aim: TablePoint };

export type PuckMessage =
	| { type: 'puck-invite'; invite: PuckInvite | null; note?: string }
	| { type: 'puck-start'; match: PuckMatch }
	| { type: 'puck-state'; match: number; state: PuckState }
	| { type: 'puck-end'; match: number; note?: string };
