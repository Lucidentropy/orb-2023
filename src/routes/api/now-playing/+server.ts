import { subscribe } from '$lib/server/nowPlaying';

const PING_MS = 25_000;

/** A Server-Sent Events stream of who starts a game or joins voice. */
export function GET({ request }) {
	const encoder = new TextEncoder();
	let close = () => {};
	const stream = new ReadableStream<Uint8Array>({
		start(controller) {
			const send = (text: string) => {
				try {
					controller.enqueue(encoder.encode(text));
				} catch {
					close();
				}
			};
			const unsubscribe = subscribe((event) => send(`data: ${JSON.stringify(event)}\n\n`));
			const ping = setInterval(() => send(': ping\n\n'), PING_MS);
			close = () => {
				clearInterval(ping);
				unsubscribe();
			};
			request.signal.addEventListener('abort', () => {
				close();
				try {
					controller.close();
				} catch {
					// Already closed.
				}
			});
			send('retry: 10000\n\n');
		},
		cancel() {
			close();
		}
	});
	return new Response(stream, {
		headers: {
			'content-type': 'text/event-stream',
			'cache-control': 'no-store',
			'x-accel-buffering': 'no'
		}
	});
}
