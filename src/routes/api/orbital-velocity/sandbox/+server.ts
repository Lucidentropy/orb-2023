import { json } from '@sveltejs/kit';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { SandboxError } from '$lib/server/games/sandbox';
import { changeSandbox, readSandbox, watchSandbox } from '$lib/server/games/sandboxFile';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';

/** The Sandbox's scene, or a stream of it as it changes for a game that's there. Only on the dev machine. */
export const GET = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	if (!event.request.headers.get('accept')?.includes('text/event-stream'))
		return json(await readSandbox());
	const encoder = new TextEncoder();
	let stop = () => {};
	let gone = false;
	const stream = new ReadableStream<Uint8Array>({
		async start(controller) {
			stop = await watchSandbox((scene) => {
				if (!gone) controller.enqueue(encoder.encode(`data: ${JSON.stringify(scene)}\n\n`));
			});
			if (gone) stop();
		},
		cancel() {
			gone = true;
			stop();
		}
	});
	return new Response(stream, {
		headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }
	});
};

/** Changes the Sandbox, which every open game that's there follows. Only on the dev machine. */
export const POST = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const { commands, note, inGame } = await jsonObject(event.request);
	try {
		return json(await changeSandbox(commands, { note, inGame: inGame === true }));
	} catch (err) {
		if (err instanceof SandboxError) return json({ message: err.message }, { status: 400 });
		throw err;
	}
};
