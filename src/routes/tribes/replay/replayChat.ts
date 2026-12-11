export type ReplayMessage = [time: number, text: string, sender?: string];

/** Index just past the last message already visible at this point in the replay. */
export function chatEndAt(messages: ReplayMessage[], time: number) {
	let lo = 0;
	let hi = messages.length;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (messages[mid][0] <= time) lo = mid + 1;
		else hi = mid;
	}
	return lo;
}
