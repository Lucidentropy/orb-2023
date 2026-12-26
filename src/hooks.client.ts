import { navigating } from '$app/state';
import type { ClientInit, HandleClientError } from '@sveltejs/kit';

const RETRY_MS = [300, 800, 1500];

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Loads the page being opened in full, and never resolves, so the old one stays until it's there. */
function loadInFull(url: URL): Promise<never> {
	location.href = url.href;
	return new Promise(() => {});
}

/**
 * Asks again when the server fails to answer for a page's data, such as while it restarts. SvelteKit
 * would put the error page in place of the open one after a single failed request.
 */
export const init: ClientInit = () => {
	const { fetch } = window;
	window.fetch = async (input, options) => {
		const address = input instanceof Request ? input.url : input;
		const url = new URL(address, location.href);
		let res = await fetch(input, options);
		if (url.origin !== location.origin || !url.pathname.endsWith('/__data.json')) return res;
		for (const ms of RETRY_MS) {
			if (res.status < 500) return res;
			await wait(ms);
			res = await fetch(input, options);
		}
		const to = navigating.to?.url;
		const page = url.pathname.slice(0, -'/__data.json'.length) || '/';
		return res.status >= 500 && to?.pathname === page ? loadInFull(to) : res;
	};
};

export const handleError: HandleClientError = ({ error, event, status, message }) => {
	if (status !== 404) {
		console.error(error);
		if (navigating.to?.url.href === event.url.href) return loadInFull(event.url);
	}
	return { message };
};
