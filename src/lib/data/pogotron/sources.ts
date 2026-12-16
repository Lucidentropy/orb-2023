// Older Reddit uploads serve DASH tracks without a file extension.
const REDDIT_VARIANTS = [
	'DASH_720.mp4',
	'CMAF_720.mp4',
	'DASH_480.mp4',
	'DASH_720',
	'DASH_480',
	'DASH_360.mp4',
	'DASH_360',
	'DASH_270.mp4',
	'DASH_240',
	'DASH_220.mp4'
];

/** The addresses a clip's video may be at, the confirmed one first when it is one of them. */
export function clipSources(domain: string, token: string, confirmed?: string | null): string[] {
	const list =
		domain === 'imgur'
			? [`https://i.imgur.com/${token}.mp4`]
			: domain === 'reddit'
				? REDDIT_VARIANTS.map((v) => `https://v.redd.it/${token}/${v}`)
				: [];
	return confirmed && list.includes(confirmed)
		? [confirmed, ...list.filter((u) => u !== confirmed)]
		: list;
}

/** The clip's page on its host. */
export function clipPage(domain: string, token: string): string {
	return domain === 'imgur' ? `https://imgur.com/${token}` : `https://v.redd.it/${token}`;
}
