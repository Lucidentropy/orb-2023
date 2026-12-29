import http, { type IncomingMessage, type Server } from 'node:http';
import { randomInt } from 'node:crypto';
import type { Duplex } from 'node:stream';
import { WebSocket, WebSocketServer, type RawData } from 'ws';
import { verifyGameToken } from '$lib/server/auth/gameTokens';
import { noteOwnAddress } from '$lib/server/games/ownAddress';
import { findGame } from '$lib/server/games/registry';
import {
	GameCloseCode,
	type GameDefinition,
	type GamePlayer,
	type GameRoomContext,
	type GameRoomHandlers,
	type GameRoomInfo,
	type GameRoomSummary,
	type HubClientMessage,
	type HubServerMessage
} from '$lib/types/games';

const PATH = /^\/ws\/games\/([a-z0-9-]{1,32})\/?$/;
const MAX_CONNECTIONS = 500;
const MAX_PAYLOAD_BYTES = 16 * 1024;
const MAX_BUFFERED_BYTES = 256 * 1024;
const AUTH_TIMEOUT_MS = 10_000;
const HEARTBEAT_MS = 30_000;
/** Pings this far apart don't count toward the limit on messages. */
const FREE_PING_MS = 250;
const LOBBY_GRACE_MS = 60_000;
const DEFAULT_MESSAGES_PER_SECOND = 20;
const DEFAULT_MAX_ROOMS = 100;
const SHARED_ROOM = 'MAIN';
const REPLACED = 'Opened somewhere else.';
// No vowels, so room codes never spell words.
const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';

interface Connection {
	ws: WebSocket;
	game: GameDefinition;
	player: GamePlayer | null;
	alive: boolean;
	windowStart: number;
	windowCount: number;
	pingedAt: number;
	authTimer: NodeJS.Timeout | null;
}

interface Seat {
	player: GamePlayer;
	room: Room;
	conn: Connection | null;
	graceTimer: NodeJS.Timeout | null;
}

interface Room {
	code: string;
	game: GameDefinition;
	seats: Map<string, Seat>;
	players: Map<string, GamePlayer>;
	host: string | null;
	public: boolean;
	status: string;
	handlers: GameRoomHandlers;
	ticker: NodeJS.Timeout | null;
	closed: boolean;
}

interface GameState {
	rooms: Map<string, Room>;
	seats: Map<string, Seat>;
	connections: Map<string, Connection>;
}

const wss = new WebSocketServer({
	noServer: true,
	maxPayload: MAX_PAYLOAD_BYTES,
	perMessageDeflate: false
});
const connections = new Set<Connection>();
const states = new Map<string, GameState>();
let heartbeat: NodeJS.Timeout | null = null;

/**
 * Attaches the hub to the next HTTP server that starts listening. adapter-node runs the init hook
 * before it creates its server and offers no other way to reach it, so this catches it in listen().
 * Skipped under the Vite dev server, whose plugin in vite.config.ts hands sockets over instead.
 */
export function attachGameHubOnListen(): void {
	if ((globalThis as Record<symbol, unknown>)[Symbol.for('clanorb.gameHubViaVite')]) return;
	const listen = http.Server.prototype.listen;
	http.Server.prototype.listen = function (this: Server, ...args: unknown[]) {
		http.Server.prototype.listen = listen;
		this.on('upgrade', (req, socket, head) => {
			try {
				if (handleGameUpgrade(req, socket, head)) return;
			} catch (err) {
				console.error('[games] an upgrade request failed:', err);
			}
			socket.destroy();
		});
		return listen.apply(this, args as Parameters<typeof listen>);
	} as typeof listen;
}

/** Takes over a WebSocket upgrade for /ws/games/<slug>. Returns false for other paths, which it leaves alone. */
export function handleGameUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer): boolean {
	const match = PATH.exec((req.url ?? '/').split('?')[0]);
	if (!match) return false;
	noteOwnAddress(req.socket);
	socket.on('error', () => {});
	const game = findGame(match[1]);
	if (!game || connections.size >= MAX_CONNECTIONS) {
		const status = game ? '503 Service Unavailable' : '404 Not Found';
		socket.once('finish', () => socket.destroy());
		socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`);
		return true;
	}
	wss.handleUpgrade(req, socket, head, (ws) => accept(ws, game));
	return true;
}

export function closeGameConnections(): void {
	for (const conn of connections)
		conn.ws.close(GameCloseCode.Shutdown, 'The server is restarting.');
}

function run<T>(game: GameDefinition, what: string, fn: () => T, fallback: T): T {
	try {
		return fn();
	} catch (err) {
		console.error(`[games] ${game.slug} ${what} failed:`, err);
		return fallback;
	}
}

function stateOf(game: GameDefinition): GameState {
	let state = states.get(game.slug);
	if (!state) {
		state = { rooms: new Map(), seats: new Map(), connections: new Map() };
		states.set(game.slug, state);
	}
	return state;
}

/** Game messages are dropped for a client that has fallen far behind; hub messages never are. */
function sendText(conn: Connection | null, text: string, droppable = false): void {
	if (!conn || conn.ws.readyState !== WebSocket.OPEN) return;
	if (droppable && conn.ws.bufferedAmount > MAX_BUFFERED_BYTES) return;
	conn.ws.send(text);
}

function send(conn: Connection | null, message: HubServerMessage): void {
	sendText(conn, JSON.stringify(message));
}

function roomInfo(room: Room): GameRoomInfo {
	return {
		code: room.code,
		host: room.host,
		players: [...room.players.values()].map((p) => ({ ...p })),
		maxPlayers: room.game.maxPlayers,
		public: room.public,
		status: room.status
	};
}

function roomSummary(room: Room): GameRoomSummary {
	return {
		code: room.code,
		hostName: (room.host && room.players.get(room.host)?.name) || null,
		players: room.players.size,
		maxPlayers: room.game.maxPlayers,
		status: room.status
	};
}

function broadcastRoom(room: Room): void {
	const text = JSON.stringify({ type: 'room', room: roomInfo(room) } satisfies HubServerMessage);
	for (const seat of room.seats.values()) sendText(seat.conn, text);
}

function newCode(state: GameState): string | null {
	for (let attempt = 0; attempt < 50; attempt++) {
		let code = '';
		for (let i = 0; i < 4; i++) code += CODE_LETTERS[randomInt(CODE_LETTERS.length)];
		if (!state.rooms.has(code)) return code;
	}
	return null;
}

function openRoom(game: GameDefinition, code: string, isPublic: boolean): Room | null {
	const room: Room = {
		code,
		game,
		seats: new Map(),
		players: new Map(),
		host: null,
		public: isPublic,
		status: '',
		handlers: {},
		ticker: null,
		closed: false
	};
	const gameMessage = (data: unknown) =>
		JSON.stringify({ type: 'game', data } satisfies HubServerMessage);
	const context: GameRoomContext = {
		code,
		players: room.players,
		get host() {
			return room.host;
		},
		send: (playerId, data) =>
			sendText(room.seats.get(playerId)?.conn ?? null, gameMessage(data), true),
		sendAll: (playerIds, data) => {
			const text = gameMessage(data);
			for (const id of playerIds) sendText(room.seats.get(id)?.conn ?? null, text, true);
		},
		broadcast: (data, exceptId) => {
			const text = gameMessage(data);
			for (const [id, seat] of room.seats) if (id !== exceptId) sendText(seat.conn, text, true);
		},
		setStatus: (status) => {
			if (status === room.status) return;
			room.status = status;
			broadcastRoom(room);
		},
		kick: (playerId, reason) => {
			const seat = room.seats.get(playerId);
			if (seat) removeSeat(seat, reason);
		},
		replaced: (playerId) => {
			const seat = room.seats.get(playerId);
			if (!seat) return;
			const { conn } = seat;
			removeSeat(seat, REPLACED);
			conn?.ws.close(GameCloseCode.Replaced, REPLACED);
		},
		close: (reason) => closeRoom(room, reason)
	};

	const handlers = run(game, 'createRoom', () => game.createRoom(context), null);
	if (!handlers) return null;
	room.handlers = handlers;
	stateOf(game).rooms.set(code, room);

	const tick = handlers.tick;
	if (game.tickMs && tick) {
		let last = Date.now();
		room.ticker = setInterval(() => {
			const now = Date.now();
			const ok = run(game, 'tick', () => (tick(now - last), true), false);
			last = now;
			if (!ok) closeRoom(room, 'The game hit an error.');
		}, game.tickMs);
	}
	return room;
}

function closeRoom(room: Room, reason: string): void {
	if (room.closed) return;
	room.closed = true;
	if (room.ticker) clearInterval(room.ticker);
	const state = stateOf(room.game);
	for (const seat of room.seats.values()) {
		if (seat.graceTimer) clearTimeout(seat.graceTimer);
		if (state.seats.get(seat.player.id) === seat) state.seats.delete(seat.player.id);
		send(seat.conn, { type: 'left', reason });
	}
	room.seats.clear();
	room.players.clear();
	if (state.rooms.get(room.code) === room) state.rooms.delete(room.code);
	run(room.game, 'dispose', () => room.handlers.dispose?.(), undefined);
}

function removeSeat(seat: Seat, reason: string): void {
	const { room, player } = seat;
	if (room.seats.get(player.id) !== seat) return;
	if (seat.graceTimer) clearTimeout(seat.graceTimer);
	room.seats.delete(player.id);
	room.players.delete(player.id);
	const state = stateOf(room.game);
	if (state.seats.get(player.id) === seat) state.seats.delete(player.id);
	send(seat.conn, { type: 'left', reason });

	run(room.game, 'leave', () => room.handlers.leave?.(player), undefined);
	if (room.closed) return;
	if (room.seats.size === 0) return closeRoom(room, 'The room is empty.');
	if (room.host === player.id) room.host = room.seats.keys().next().value ?? null;
	broadcastRoom(room);
}

function seatPlayer(conn: Connection, player: GamePlayer, room: Room): void {
	const state = stateOf(room.game);
	const current = state.seats.get(player.id);
	if (current?.room === room) return send(conn, { type: 'room', room: roomInfo(room) });

	const refusal =
		room.seats.size >= room.game.maxPlayers
			? 'That room is full.'
			: run(
					room.game,
					'canJoin',
					() => room.handlers.canJoin?.(player) ?? null,
					'That room can’t be joined right now.'
				);
	if (refusal) return send(conn, { type: 'error', message: refusal });

	if (current) removeSeat(current, 'Joined another room.');
	const seat: Seat = { player, room, conn, graceTimer: null };
	room.seats.set(player.id, seat);
	room.players.set(player.id, player);
	state.seats.set(player.id, seat);
	room.host ??= player.id;
	broadcastRoom(room);
	run(room.game, 'join', () => room.handlers.join?.(player), undefined);
}

function onAuth(conn: Connection, token: string): void {
	const { game } = conn;
	const claims = verifyGameToken(token, game.slug);
	if (!claims || (claims.guest && !game.allowGuests)) {
		conn.ws.close(GameCloseCode.AuthFailed, 'Sign in again.');
		return;
	}
	if (conn.authTimer) clearTimeout(conn.authTimer);
	conn.authTimer = null;

	const state = stateOf(game);
	const previous = state.connections.get(claims.sub);
	const seat = state.seats.get(claims.sub);
	if (previous) {
		if (seat?.conn === previous) seat.conn = null;
		previous.ws.close(GameCloseCode.Replaced, REPLACED);
	}
	state.connections.set(claims.sub, conn);

	const player = seat?.player ?? {
		id: claims.sub,
		name: claims.name,
		guest: claims.guest,
		rights: claims.rights,
		labels: claims.labels,
		connected: true
	};
	player.name = claims.name;
	player.rights = claims.rights;
	player.labels = claims.labels;
	player.connected = true;
	conn.player = player;
	send(conn, { type: 'welcome', you: { id: player.id, name: player.name, guest: player.guest } });

	if (seat) {
		if (seat.graceTimer) clearTimeout(seat.graceTimer);
		seat.graceTimer = null;
		seat.conn = conn;
		broadcastRoom(seat.room);
		run(game, 'connection', () => seat.room.handlers.connection?.(player), undefined);
	} else if (game.shared) {
		const room = state.rooms.get(SHARED_ROOM) ?? openRoom(game, SHARED_ROOM, false);
		if (room) seatPlayer(conn, player, room);
	}
}

function onClose(conn: Connection): void {
	connections.delete(conn);
	if (conn.authTimer) clearTimeout(conn.authTimer);
	const { player, game } = conn;
	if (!player) return;
	const state = stateOf(game);
	if (state.connections.get(player.id) !== conn) return;
	state.connections.delete(player.id);

	const seat = state.seats.get(player.id);
	if (!seat || seat.conn !== conn) return;
	seat.conn = null;
	player.connected = false;
	const grace = game.reconnectGraceMs ?? (game.shared ? 0 : LOBBY_GRACE_MS);
	if (grace <= 0) return removeSeat(seat, 'Disconnected.');
	seat.graceTimer = setTimeout(() => removeSeat(seat, 'Disconnected.'), grace);
	broadcastRoom(seat.room);
	run(game, 'connection', () => seat.room.handlers.connection?.(player), undefined);
}

function parse(raw: RawData): HubClientMessage | null {
	let msg: unknown;
	try {
		msg = JSON.parse(raw.toString());
	} catch {
		return null;
	}
	if (!msg || typeof msg !== 'object') return null;
	const m = msg as Record<string, unknown>;
	switch (m.type) {
		case 'auth':
			return typeof m.token === 'string' ? { type: 'auth', token: m.token } : null;
		case 'rooms':
		case 'leave':
		case 'ping':
			return { type: m.type };
		case 'create':
			return { type: 'create', public: m.public === true };
		case 'join':
			return typeof m.code === 'string'
				? { type: 'join', code: m.code.trim().toUpperCase() }
				: null;
		case 'game':
			return { type: 'game', data: m.data };
	}
	return null;
}

function onMessage(conn: Connection, raw: RawData): void {
	const now = Date.now();
	if (now - conn.windowStart >= 1000) {
		conn.windowStart = now;
		conn.windowCount = 0;
	}
	const limit = conn.game.maxMessagesPerSecond ?? DEFAULT_MESSAGES_PER_SECOND;
	if (++conn.windowCount > limit * 3) {
		conn.ws.close(GameCloseCode.TooManyMessages, 'Too many messages.');
		return;
	}

	const msg = parse(raw);
	if (msg?.type === 'ping') {
		if (now - conn.pingedAt >= FREE_PING_MS) {
			conn.pingedAt = now;
			conn.windowCount--;
		}
		return send(conn, { type: 'pong' });
	}
	if (!msg || conn.windowCount > limit) return;
	const { player, game } = conn;
	if (!player) {
		if (msg.type === 'auth') onAuth(conn, msg.token);
		return;
	}

	const state = stateOf(game);
	const seat = state.seats.get(player.id);
	switch (msg.type) {
		case 'rooms': {
			const rooms = game.shared
				? []
				: [...state.rooms.values()].filter((r) => r.public).map(roomSummary);
			return send(conn, { type: 'rooms', rooms });
		}
		case 'create': {
			if (game.shared) return send(conn, { type: 'error', message: 'This game has no lobbies.' });
			const code = state.rooms.size < (game.maxRooms ?? DEFAULT_MAX_ROOMS) ? newCode(state) : null;
			if (!code)
				return send(conn, { type: 'error', message: 'Too many rooms are open. Try again later.' });
			const room = openRoom(game, code, msg.public ?? false);
			if (!room) return send(conn, { type: 'error', message: 'The room couldn’t be created.' });
			seatPlayer(conn, player, room);
			if (room.seats.size === 0) closeRoom(room, 'The room is empty.');
			return;
		}
		case 'join': {
			const room =
				state.rooms.get(game.shared ? SHARED_ROOM : msg.code) ??
				(game.shared ? openRoom(game, SHARED_ROOM, false) : null);
			if (!room) return send(conn, { type: 'error', message: 'There’s no room with that code.' });
			return seatPlayer(conn, player, room);
		}
		case 'leave':
			if (seat) removeSeat(seat, 'Left the room.');
			return;
		case 'game':
			if (seat?.conn === conn)
				run(game, 'message', () => seat.room.handlers.message?.(player, msg.data), undefined);
			return;
	}
}

function accept(ws: WebSocket, game: GameDefinition): void {
	const conn: Connection = {
		ws,
		game,
		player: null,
		alive: true,
		windowStart: 0,
		windowCount: 0,
		pingedAt: 0,
		authTimer: null
	};
	connections.add(conn);
	startHeartbeat();
	conn.authTimer = setTimeout(
		() => ws.close(GameCloseCode.AuthFailed, 'Sign-in timed out.'),
		AUTH_TIMEOUT_MS
	);
	ws.on('pong', () => (conn.alive = true));
	ws.on('message', (raw, isBinary) => {
		if (!isBinary) run(game, 'message', () => onMessage(conn, raw), undefined);
	});
	ws.on('close', () => run(game, 'close', () => onClose(conn), undefined));
	ws.on('error', (err) => console.warn(`[games] ${game.slug} socket error:`, err.message));
}

function startHeartbeat(): void {
	if (heartbeat) return;
	heartbeat = setInterval(() => {
		for (const conn of connections) {
			if (!conn.alive) {
				conn.ws.terminate();
				continue;
			}
			conn.alive = false;
			conn.ws.ping();
		}
	}, HEARTBEAT_MS);
	heartbeat.unref();
}
