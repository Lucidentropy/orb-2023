import { json } from '@sveltejs/kit';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { SandboxError } from '$lib/server/games/sandbox';
import { shownSandbox } from '$lib/data/orbitalVelocity/sandbox';
import {
	answerSandbox,
	changeSandbox,
	readSandbox,
	sandboxAnswer,
	watchSandbox
} from '$lib/server/games/sandboxFile';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';

/** The Sandbox's scene, or a stream of it as it changes for a game that's there. Only on the dev machine. */
export const GET = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	if (!event.request.headers.get('accept')?.includes('text/event-stream'))
		return json(shownSandbox(await readSandbox()));
	const encoder = new TextEncoder();
	let stop = () => {};
	let gone = false;
	const stream = new ReadableStream<Uint8Array>({
		async start(controller) {
			stop = await watchSandbox((scene) => {
				if (!gone)
					controller.enqueue(encoder.encode(`data: ${JSON.stringify(shownSandbox(scene))}\n\n`));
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

/**
 * Changes the Sandbox, which every open game that's there follows, or takes a game's `answer` to a
 * `play` command. Answers with the scene, or with how it went when the last command is `play`. Only
 * on the dev machine.
 */
export const POST = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const { commands, note, inGame, answer, result } = await jsonObject(event.request);
	if (typeof answer === 'number') {
		await answerSandbox(answer, result);
		return json({});
	}
	try {
		const scene = await changeSandbox(commands, { note, inGame: inGame === true });
		const last = scene.actions.at(-1);
		if (!Array.isArray(commands) || commands.at(-1)?.do !== 'play' || !last)
			return json(shownSandbox(scene));
		const played = await sandboxAnswer(last.id);
		if (played) return json(played);
		return json({ message: 'No game that’s open in the Sandbox answered' }, { status: 504 });
	} catch (err) {
		if (err instanceof SandboxError) return json({ message: err.message }, { status: 400 });
		throw err;
	}
};
