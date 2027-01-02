import type { PilotHelmet } from './orbitalVelocity';
import type { PuckSide, PuckState, PuckWin, TablePoint } from '$lib/orbitalVelocity/puckTable';

export type PuckPlayer = { id: string; name: string; helmet: PilotHelmet };
export type PuckInvite = { player: PuckPlayer; incoming: boolean };
export type PuckMatch = { id: number; side: PuckSide; rival: PuckPlayer };
/** A hit, point or new serve: the table right after it. */
export type PuckPlay = Pick<PuckState, 'puck' | 'score' | 'pause' | 'serve' | 'winner'> & {
	turn: number;
};
export type PuckNews = {
	card: TablePoint & { vx: number; vy: number };
	/** The sender's clock. `echo` gives back the last one it got and how long ago that was. */
	at: number;
	echo?: { at: number; held: number };
	play?: PuckPlay;
};
export type PuckAction =
	| { soloWin: PuckWin }
	| { invite: string }
	| { answer: string; yes: boolean }
	| { cancel: true }
	| { leave: number }
	| { match: number; news: PuckNews };

export type PuckMessage =
	| { type: 'puck-invite'; invite: PuckInvite | null; note?: string }
	| { type: 'puck-start'; match: PuckMatch }
	| { type: 'puck-news'; match: number; news: PuckNews }
	| { type: 'puck-end'; match: number; note?: string };
