import { dev } from '$app/environment';
import {
	ConnectionMeter,
	METER_TICK_MS,
	TrafficMeter,
	type ConnectionReport
} from '$lib/client/connectionMeter';
import { fakeLag } from '$lib/client/fakeLag';
import {
	GameCloseCode,
	type GameRoomInfo,
	type GameRoomSummary,
	type HubClientMessage,
	type HubServerMessage
} from '$lib/types/games';

export type GameSocketStatus = 'connecting' | 'open' | 'closed';

export interface GameSocketHandlers<S> {
	welcome?(you: { id: string; name: string; guest: boolean }): void;
	/** The room the player is in, or null with the reason once they're out of it. */
	room?(room: GameRoomInfo | null, reason?: string): void;
	rooms?(rooms: GameRoomSummary[]): void;
	game?(data: S): void;
	error?(message: string): void;
	/** 'closed' comes with the reason and means it won't reconnect. */
	status?(status: GameSocketStatus, reason?: string): void;
	/** An attempt to connect failed or the connection dropped, and it will try again. */
	failed?(): void;
	/** How the connection is doing, about twice a second. It's only measured when this is set. */
	latency?(report: ConnectionReport): void;
}

export interface GameSocket<C> {
	send(data: C): void;
	create(isPublic?: boolean): void;
	join(code: string): void;
	leave(): void;
	listRooms(): void;
	/** Connects afresh right away, even after 'closed'. */
	retry(): void;
	close(): void;
}

const TOKEN_TIMEOUT_MS = 10_000;

/** How often a connection has dropped since the page loaded. */
let drops = 0;

const FINAL_CODES = new Set<number>([
	GameCloseCode.AuthFailed,
	GameCloseCode.Replaced,
	GameCloseCode.TooManyMessages
]);

/**
 * Connects to a game on the hub, signing in (as a guest when `guest` is set) and reconnecting after
 * drops. Messages sent before `welcome` are ignored by the server.
 */
export function connectGame<C = unknown, S = unknown>(
	game: string,
	handlers: GameSocketHandlers<S>,
	{ guest = false } = {}
): GameSocket<C> {
	let ws: WebSocket | null = null;
	let stopped = false;
	let attempt = 0;
	let retry: ReturnType<typeof setTimeout> | null = null;
	/** Goes up with each attempt, so one that was overtaken stops. */
	let latest = 0;
	let sent: TrafficMeter | null = null;
	const sendLate = dev ? fakeLag(location.search) : null;

	const stop = (reason: string) => {
		stopped = true;
		handlers.status?.('closed', reason);
	};

	const reconnect = () => {
		if (stopped) return;
		handlers.failed?.();
		retry = setTimeout(open, Math.min(15_000, 1000 * 2 ** attempt++));
	};

	async function open() {
		retry = null;
		if (stopped) return;
		const turn = ++latest;
		handlers.status?.('connecting');
		let token: string;
		try {
			const res = await fetch('/api/games/token', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ game, guest }),
				signal: AbortSignal.timeout(TOKEN_TIMEOUT_MS)
			});
			const body = await res.json().catch(() => ({}));
			if (turn !== latest) return;
			if (res.status === 400 || res.status === 401) return stop(body.message ?? 'Sign in to play.');
			if (!res.ok || typeof body.token !== 'string') return reconnect();
			token = body.token;
		} catch {
			if (turn === latest) reconnect();
			return;
		}
		if (stopped) return;

		const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
		const socket = new WebSocket(`${protocol}://${location.host}/ws/games/${game}`);
		ws = socket;
		let ticker: ReturnType<typeof setInterval> | undefined;
		let meter: ConnectionMeter | null = null;
		let heardTraffic: TrafficMeter | null = null;
		const measure = (tell: (report: ConnectionReport) => void) => {
			const openedAt = performance.now();
			const incoming = (heardTraffic = new TrafficMeter(openedAt));
			const outgoing = (sent = new TrafficMeter(openedAt));
			meter = new ConnectionMeter(
				openedAt,
				() => sendHub({ type: 'ping' }),
				(report) => {
					const now = performance.now();
					tell({ ...report, heard: incoming.rate(now), sent: outgoing.rate(now), openedAt, drops });
				}
			);
			ticker = setInterval(() => {
				if (ws === socket) meter?.tick(performance.now());
			}, METER_TICK_MS);
		};
		socket.onopen = () =>
			socket.send(JSON.stringify({ type: 'auth', token } satisfies HubClientMessage));
		const heard = (event: MessageEvent) => {
			if (ws !== socket) return;
			heardTraffic?.count(event.data);
			let msg: HubServerMessage;
			try {
				msg = JSON.parse(event.data);
			} catch {
				return;
			}
			if (msg.type === 'welcome') {
				attempt = 0;
				handlers.status?.('open');
				handlers.welcome?.(msg.you);
				if (handlers.latency) measure(handlers.latency);
			} else if (msg.type === 'room') handlers.room?.(msg.room);
			else if (msg.type === 'left') handlers.room?.(null, msg.reason);
			else if (msg.type === 'rooms') handlers.rooms?.(msg.rooms);
			else if (msg.type === 'game') handlers.game?.(msg.data as S);
			else if (msg.type === 'error') handlers.error?.(msg.message);
			else if (msg.type === 'pong') meter?.answered(performance.now());
		};
		const hearLate = dev ? fakeLag(location.search) : null;
		socket.onmessage = hearLate ? (event) => hearLate(() => heard(event)) : heard;
		socket.onclose = (event) => {
			clearInterval(ticker);
			if (ws !== socket) return;
			ws = null;
			if (FINAL_CODES.has(event.code)) stop(event.reason || 'Disconnected.');
			else if (!stopped) {
				if (meter) drops++;
				handlers.status?.('connecting');
				reconnect();
			}
		};
	}

	const sendHub = (msg: HubClientMessage) => {
		const socket = ws;
		const text = JSON.stringify(msg);
		const send = () => {
			if (socket?.readyState !== WebSocket.OPEN) return;
			socket.send(text);
			if (ws === socket) sent?.count(text);
		};
		if (sendLate) sendLate(send);
		else send();
	};

	void open();
	return {
		send: (data) => sendHub({ type: 'game', data }),
		create: (isPublic = false) => sendHub({ type: 'create', public: isPublic }),
		join: (code) => sendHub({ type: 'join', code }),
		leave: () => sendHub({ type: 'leave' }),
		listRooms: () => sendHub({ type: 'rooms' }),
		retry: () => {
			if (retry) clearTimeout(retry);
			const old = ws;
			ws = null;
			old?.close(1000);
			stopped = false;
			attempt = 0;
			void open();
		},
		close: () => {
			stopped = true;
			if (retry) clearTimeout(retry);
			ws?.close(1000);
			ws = null;
		}
	};
}
