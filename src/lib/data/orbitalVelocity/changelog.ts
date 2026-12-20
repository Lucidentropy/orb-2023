export interface Release {
	version: string;
	/** Year, month and day. */
	date: string;
	changes: string[];
}

/** What changed in the game, newest first. */
export const CHANGELOG: Release[] = [
	{
		version: 'v0.004.8',
		date: '2026-12-19',
		changes: [
			'Click empty space to fly there, or double-click a planet or station to fly to it.',
			'Right-click for a menu of what you can do with a planet, station, ship or rock.',
			'Asteroids bounce off your ship, and break if you hit them hard enough. Heavier ships break them more easily.',
			'Planets cast shadows, and station lights glow brighter in the dark.',
			'An option to draw at half resolution, for more speed and bigger pixels.',
			'This change log.',
			'Double-click the planet on the title screen for a new one.',
			'The view size is now picked on the title screen: Small, Screen or Full.'
		]
	},
	{
		version: 'v0.004.7',
		date: '2026-12-19',
		changes: [
			'Your pilot is saved: the system you are in, where you are landed, and your ship.',
			'The next system loads while you fly, so jumps no longer stutter.',
			'A much bigger star, with solar flares and light that falls on ships.',
			'Planets can have a shell around their atmosphere.',
			'Asteroids break into smaller pieces.',
			'One look for every menu in the game.',
			'A random planet on the title screen.'
		]
	},
	{
		version: 'v0.004.6',
		date: '2026-12-19',
		changes: [
			'A title screen, and a menu on Esc.',
			'Graphics options, saved to your account.',
			'Planets and stations can orbit each other.',
			'Twinkling stars and drifting fog.',
			'Playing now takes a Clan Orb account.'
		]
	},
	{
		version: 'v0.004.5',
		date: '2026-12-19',
		changes: [
			'Runs smoother in a wide window.',
			'A small view, for playing inside the page.',
			'A frame rate graph and other performance numbers.'
		]
	},
	{
		version: 'v0.004.4',
		date: '2026-12-19',
		changes: [
			'Ashfall, a second system, and hyperspace jumps to get there.',
			'Landing on planets and docking at stations.',
			'Five ships to fly.',
			'Planets and stations in 3D, and engine trails and sparks.',
			'A loading bar, and a view that fills the page.'
		]
	},
	{
		version: 'First draft',
		date: '2026-12-11',
		changes: ['The home system, one ship, and other pilots flying around in it.']
	}
];
