const REDDIT_VARIANTS = ['DASH_720', 'CMAF_720', 'DASH_480'];

/** The addresses a clip's video may be at, the confirmed one first when it is one of them. */
export function clipSources(domain: string, token: string, confirmed?: string | null): string[] {
	const list =
		domain === 'imgur'
			? [`https://i.imgur.com/${token}.mp4`]
			: domain === 'reddit'
				? REDDIT_VARIANTS.map((v) => `https://v.redd.it/${token}/${v}.mp4`)
				: [];
	return confirmed && list.includes(confirmed) ? [confirmed, ...list.filter((u) => u !== confirmed)] : list;
}

/** The clip's page on its host. */
export function clipPage(domain: string, token: string): string {
	return domain === 'imgur' ? `https://imgur.com/${token}` : `https://v.redd.it/${token}`;
}
