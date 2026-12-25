import { json } from '@sveltejs/kit';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { SandboxError } from '$lib/server/games/sandbox';
import { SESSION_RULE, sessionIn, shownSandbox } from '$lib/data/orbitalVelocity/sandbox';
import {
	answerSandbox,
	changeSandbox,
	emptySession,
	readSandbox,
	sandboxAnswer
} from '$lib/server/games/sandboxFile';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';

/** The scene of the Sandbox, or of the session that the address names. Only on the dev machine. */
export const GET = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const session = sessionIn(event.url);
	if (session === undefined) return json({ message: SESSION_RULE }, { status: 400 });
	return json(shownSandbox(await readSandbox(session)));
};

/** Empties a session, which a game does when it opens one. Only on the dev machine. */
export const DELETE = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const session = sessionIn(event.url);
	if (!session) return json({ message: SESSION_RULE }, { status: 400 });
	await emptySession(session);
	return json({});
};

/**
 * Changes the Sandbox, which every open game that's there follows, or takes a game's `answer` to a
 * `play` command. Answers with the scene, or with how it went when the last command is `play`. Only
 * on the dev machine.
 */
export const POST = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const session = sessionIn(event.url);
	if (session === undefined) return json({ message: SESSION_RULE }, { status: 400 });
	const { commands, note, inGame, answer, result } = await jsonObject(event.request);
	if (typeof answer === 'number') {
		await answerSandbox(session, answer, result);
		return json({});
	}
	try {
		const scene = await changeSandbox(session, commands, { note, inGame: inGame === true });
		const last = scene.actions.at(-1);
		if (!Array.isArray(commands) || commands.at(-1)?.do !== 'play' || !last)
			return json(shownSandbox(scene));
		const played = await sandboxAnswer(session, last.id);
		if (played) return json(played);
		return json({ message: 'No game that’s open in the Sandbox answered' }, { status: 504 });
	} catch (err) {
		if (err instanceof SandboxError) return json({ message: err.message }, { status: 400 });
		throw err;
	}
};
