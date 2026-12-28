import { json, type RequestEvent } from '@sveltejs/kit';
import { relayKeyValid } from '$lib/server/orbot/relay';
import type { RelayRefusal } from '$lib/types/orbotRelay';

const NO_STORE = { 'cache-control': 'no-store' };

export const OFFLINE = "Orbot isn't online on this copy of the site.";

export const refuse = (message: string, status: number) =>
	json({ message }, { status, headers: NO_STORE });

const isRefusal = (result: object): result is RelayRefusal => 'refused' in result;

export function answer(result: object) {
	return isRefusal(result)
		? refuse(result.refused, result.status)
		: json(result, { headers: NO_STORE });
}

/** Whether a request carries Claude's key. */
export function allowed(event: Pick<RequestEvent, 'request'>): Promise<boolean> {
	return relayKeyValid(event.request.headers.get('authorization'));
}
