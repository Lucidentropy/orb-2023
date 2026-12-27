/** The people in a bar, heard under the music. Very Busy Bar by richwise, CC0: https://freesound.org/s/497421/ */
export const BAR_MURMUR = '/audio/bar-murmur.mp3';

/** What bars play. The album's page says CC0 in its text and CC BY 4.0 in its license, so it's credited. */
export const BAR_MUSIC = {
	album: 'Night Sky Lofi',
	artist: 'HoliznaCC0',
	license: 'CC BY 4.0',
	href: 'https://holiznacc0.bandcamp.com/album/night-sky-lofi',
	tracks: [
		['Ursa Minor', '2:54'],
		['Ursa Major', '3:12'],
		['Perseus', '3:06'],
		['Orion', '3:18'],
		['Lyra', '5:02'],
		['Centaurus', '3:09'],
		['Aquila', '2:33'],
		['Andromeda', '4:19']
	].map(([title, length]) => ({
		title,
		length,
		src: `/audio/night-sky-lofi/${title.toLowerCase().replace(' ', '-')}.mp3`
	}))
};
