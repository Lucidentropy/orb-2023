import type { NavItem } from '$lib/types/nav';

export const navItems: NavItem[] = [
	{ text: 'Home', url: '/' },
	{
		text: 'The Community',
		subItems: [
			{ text: 'About Orb', url: '/about' },
			{ text: 'Image Gallery', url: '/gallery' },
			{ text: 'Members', url: '/members' },
			{ text: 'Joining Orb', url: '/join' },
			{ text: 'Links', url: '/links' },
			{ text: 'Steam', url: '/steam' }
		]
	},
	{
		text: 'Games',
		subItems: [
			{ text: 'GTA Online', url: '/gta' },
			{ text: 'Elite', url: '/elite' },
			{ text: 'Palia', url: '/palia' },
			{ text: 'Tribes', url: '/tribes' },
			{ text: 'Valheim', url: '/valheim' },
			{ text: 'WoW', url: '/wow' },
			{ text: 'Warframe', url: '/warframe' },
			{ text: 'Free Games', url: '/freegames', divider: true },
			{ text: 'Orbital Velocity', url: '/orbital-velocity', permission: 'ov.play' }
		]
	},
	// { text: 'Login', url: '/login' },
	{
		text: 'Admin',
		devOnly: true,
		subItems: [
			{ text: 'Dashboard', url: '/admin/dashboard' },
			{ text: 'Style Guide', url: '/styleguide' },
			{ text: 'Legacy Forums', url: '/forums', publicPage: true },
			{ text: 'Misc', url: '/misc' }
		]
	}
];
