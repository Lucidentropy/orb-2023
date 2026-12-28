/** Where to end the first part: before a new line or bullet if possible, then at any line, then between words. */
function breakPoint(text: string, limit: number): number {
	const window = text.slice(0, limit + 1);
	const line = [...window.matchAll(/\n(?=\S)/g)].at(-1)?.index ?? 0;
	const at = line || Math.max(window.lastIndexOf('\n'), 0) || window.lastIndexOf(' ');
	if (at > 0) return at;
	const splitsPair = /[\uD800-\uDBFF]/.test(text[limit - 1]) && /[\uDC00-\uDFFF]/.test(text[limit]);
	return splitsPair ? limit - 1 : limit;
}

/** Splits text into messages of at most `limit` characters, in order. */
export function splitMessage(text: string, limit: number): string[] {
	const parts: string[] = [];
	let rest = text.trim();
	while (rest.length > limit) {
		const at = breakPoint(rest, limit);
		parts.push(rest.slice(0, at).trimEnd());
		rest = rest.slice(at).trimStart();
	}
	return rest ? [...parts, rest] : parts;
}
