const CLIP_TOKEN = /^[A-Za-z0-9]{3,40}$/;
const REDDIT_VIDEO = /^(?:DASH|CMAF)_([1-9]\d{1,3})(?:\.mp4)?$/;
const FALLBACK_HEIGHTS = [1080, 720, 480, 360, 270, 240, 220];
const REDDIT_FALLBACKS = FALLBACK_HEIGHTS.flatMap((height) =>
	['.mp4', ''].flatMap((extension) => ['DASH', 'CMAF'].map((format) => `${format}_${height}${extension}`))
);

function redditDirectory(token: string): string {
	return `https://v.redd.it/${token}/`;
}

/** Accepts a direct video address belonging to this clip, including extensionless Reddit tracks. */
export function isClipSource(domain: string, token: string, url: string | null | undefined): url is string {
	if (!url || !CLIP_TOKEN.test(token)) return false;
	if (domain === 'imgur') return url === `https://i.imgur.com/${token}.mp4`;
	const directory = redditDirectory(token);
	return domain === 'reddit' && url.startsWith(directory) && REDDIT_VIDEO.test(url.slice(directory.length));
}

export function isVideoResponse(domain: string, response: Response): boolean {
	return response.ok && (domain !== 'reddit' || /^video\/mp4(?:;|$)/i.test(response.headers.get('content-type') ?? ''));
}

/** Reddit lists its direct video and audio files in BaseURL elements. The numeric video names exclude audio. */
async function redditManifestSources(directory: string, signal?: AbortSignal): Promise<string[] | null> {
	try {
		const timeout = AbortSignal.timeout(3000);
		const response = await fetch(`${directory}DASHPlaylist.mpd`, {
			redirect: 'error',
			signal: signal ? AbortSignal.any([signal, timeout]) : timeout
		});
		if (response.status === 403 || response.status === 404) return [];
		if (!response.ok) return null;
		const manifest = await response.text();
		if (!/<MPD[\s>]/.test(manifest)) return null;
		const tracks: { url: string; height: number }[] = [];
		for (const [, value] of manifest.matchAll(/<BaseURL(?:\s[^>]*)?>([^<]+)<\/BaseURL>/g)) {
			const url = value.trim();
			const name = url.startsWith(directory) ? url.slice(directory.length) : url.replace(/^\.\//, '');
			const match = REDDIT_VIDEO.exec(name);
			if (match) tracks.push({ url: directory + name, height: Number(match[1]) });
		}
		return tracks.length ? tracks.sort((a, b) => b.height - a.height).map(({ url }) => url) : null;
	} catch {
		return null;
	}
}

/** Tries advertised Reddit video files before common filename variants. */
export async function discoverClipSources(
	domain: string,
	token: string,
	signal?: AbortSignal
): Promise<{ sources: string[]; advertisedCount: number; manifestChecked: boolean }> {
	if (!CLIP_TOKEN.test(token)) return { sources: [], advertisedCount: 0, manifestChecked: false };
	if (domain === 'imgur') return { sources: [`https://i.imgur.com/${token}.mp4`], advertisedCount: 0, manifestChecked: true };
	if (domain !== 'reddit') return { sources: [], advertisedCount: 0, manifestChecked: false };
	const directory = redditDirectory(token);
	const advertised = await redditManifestSources(directory, signal);
	const fallbacks = REDDIT_FALLBACKS.map((name) => directory + name);
	return {
		sources: [...new Set([...(advertised ?? []), ...fallbacks])],
		advertisedCount: new Set(advertised).size,
		manifestChecked: advertised !== null
	};
}

/** The clip's page on its host. */
export function clipPage(domain: string, token: string): string {
	return domain === 'imgur' ? `https://imgur.com/${token}` : `https://v.redd.it/${token}`;
}
