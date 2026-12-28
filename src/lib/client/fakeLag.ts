export type Delay = (deliver: () => void) => void;

/**
 * Reads `?lag=300` or `?lag=50-400` from an address: how long a round trip should take at least, in
 * milliseconds. Each call gives a delay for one direction, which keeps messages in order.
 */
export function fakeLag(search: string): Delay | null {
	const match = /^(\d{1,4})(?:-(\d{1,4}))?$/.exec(new URLSearchParams(search).get('lag') ?? '');
	if (!match) return null;
	const low = Number(match[1]) / 2;
	const high = Math.max(low, Number(match[2] ?? match[1]) / 2);
	const waiting: (() => void)[] = [];
	let last = 0;
	return (deliver) => {
		const now = performance.now();
		last = Math.max(last, now + low + Math.random() * (high - low));
		waiting.push(deliver);
		setTimeout(() => waiting.shift()?.(), last - now);
	};
}
