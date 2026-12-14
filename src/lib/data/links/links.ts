import { DISCORD_INVITE } from '$lib/stores/discord.svelte';
import type { LinkSection } from '$lib/types/links';

export const linkSections: LinkSection[] = [
	{
		title: 'Orb on Other Platforms',
		links: [
			{ label: 'Discord', href: DISCORD_INVITE, note: 'Where most of us hang out' },
			{ label: 'Steam Group', href: 'https://steamcommunity.com/groups/Orb' },
			{
				label: 'GTA Online Crew',
				href: 'https://socialclub.rockstargames.com/crew/clan_orb',
				note: 'Rockstar Social Club'
			}
		]
	},
	{
		title: 'Orb Member Websites',
		links: [
			{ label: 'Annihilation Mod', href: 'https://www.annihilation.info/' },
			{ label: "Particle's Custom RPG", href: 'https://www.pcrpg.org/' }
		]
	},
	{
		title: 'Tribes Discords',
		description: 'Official Discords for each game in the series and its bigger mods.',
		links: [
			{ label: 'Starsiege', href: 'https://discord.gg/ZR7ZH7RBdU' },
			{ label: 'Starsiege: Tribes', href: 'https://discord.gg/bf4RHMq' },
			{ label: 'Tribes: Aerial Assault', href: 'https://discord.gg/Y3du878cWy' },
			{ label: 'Tribes: Vengeance', href: 'https://discord.gg/uXHjZ95' },
			{ label: 'Tribes: Ascend', href: 'https://discord.gg/dd8JgzJ' },
			{ label: 'Tribes: RPG', href: 'https://discord.gg/SXuj8fx9at' },
			{ label: 'Tribes: Annihilation', href: 'https://discord.gg/dmE526j' },
			{ label: 'Legions', href: 'https://discord.gg/legions' },
			{ label: 'Jetball', href: 'https://discord.gg/6PhQjng' },
			{ label: 'Midair 2', href: 'https://discord.gg/GRErnjrGh3' }
		]
	},
	{
		title: 'Tribes Sites',
		links: [
			{ label: 'PlayT1', href: 'https://www.playt1.com/', note: 'Getting back into Tribes 1' },
			{ label: 'TribesRPG.org', href: 'https://www.tribesrpg.org/' },
			{ label: 'Tribes on ModDB', href: 'https://www.moddb.com/games/tribes' },
			{
				label: 'The Junkyard',
				href: 'https://legacy.the-junkyard.net/maps.php?action=listmaps&game=Tribes',
				note: 'Map archive'
			}
		]
	},
	{
		title: 'Other Game Discords',
		links: [{ label: 'Palia', href: 'https://discord.gg/playpalia' }]
	}
];
