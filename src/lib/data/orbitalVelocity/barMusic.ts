/** What bars play. The album's page says CC0 in its text and CC BY 4.0 in its license, so it's credited. */
export const BAR_MUSIC = {
	album: 'Night Sky Lofi',
	artist: 'HoliznaCC0',
	license: 'CC BY 4.0',
	href: 'https://holiznacc0.bandcamp.com/album/night-sky-lofi',
	tracks: [
		'Ursa Minor',
		'Ursa Major',
		'Perseus',
		'Orion',
		'Lyra',
		'Centaurus',
		'Aquila',
		'Andromeda'
	].map((title) => ({
		title,
		src: `/audio/night-sky-lofi/${title.toLowerCase().replace(' ', '-')}.mp3`
	}))
};
