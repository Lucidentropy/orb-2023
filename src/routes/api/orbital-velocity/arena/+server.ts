import { json } from '@sveltejs/kit';
import { readArenaCommands } from '$lib/data/orbitalVelocity/arena';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { listenToArena, sendToArena } from '$lib/server/games/arenaFeed';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';

/** The commands sent to the Arena as they come in, for a game that's there. Only on the dev machine. */
export const GET = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const encoder = new TextEncoder();
	let stop = () => {};
	const stream = new ReadableStream<Uint8Array>({
		start(controller) {
			stop = listenToArena((commands) =>
				controller.enqueue(encoder.encode(`data: ${JSON.stringify(commands)}\n\n`))
			);
			controller.enqueue(encoder.encode(': listening\n\n'));
		},
		cancel: () => stop()
	});
	return new Response(stream, {
		headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }
	});
};

/** Sends commands to every open game that's in the Arena. Only on the dev machine. */
export const POST = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const commands = readArenaCommands((await jsonObject(event.request)).commands);
	if (typeof commands === 'string') return json({ message: commands }, { status: 400 });
	return json({ games: sendToArena(commands) });
};
