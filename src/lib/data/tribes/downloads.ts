// lib/data/tribes/downloads.ts
// Hand-picked downloads for /tribes. The bulk file index lives in static/data/tribes-downloads.json.
import type {
	TribesDownloadCategory,
	TribesDownloadGroup,
	TribesDownloadSource
} from '$lib/types/tribes';

/** Every site the downloads point at, keyed by the ids used here and in the JSON index. */
export const TRIBES_SOURCES: Record<string, TribesDownloadSource> = {
	longshots: {
		name: 'LongShots',
		href: 'https://longshots.eu.org/htmly/downloads/starsiege-tribes/'
	},
	exiled: {
		name: 'TheExiled',
		href: 'https://library.theexiled.pwnageservers.com/category.php?id=1'
	},
	shayk: { name: 'GitHub: shaykbake', href: 'https://github.com/shaykbake/Tribes' },
	yuki: { name: 'GitHub: yukichigai', href: 'https://github.com/yukichigai/Tribes-1-Archive' },
	stmods: { name: 'GitHub: StarsiegeTribes', href: 'https://github.com/StarsiegeTribes/Mods' },
	kingtomato: { name: 'GitHub: kingtomato', href: 'https://github.com/kingtomato/tribes.tools' },
	bhare: { name: 'GitHub: BHare1985', href: 'https://github.com/BHare1985/Tribes-Shifter' },
	github: { name: 'GitHub', href: 'https://github.com/' },
	pcrpg: { name: 'PCRPG', href: 'https://www.pcrpg.org/' },
	tribesrpg: { name: 'TribesRPG.org', href: 'https://www.tribesrpg.org/' },
	playt1: { name: 'PlayT1', href: 'https://www.playt1.com/' },
	gdrive: {
		name: 'Google Drive',
		href: 'https://longshots.eu.org/htmly/downloads/starsiege-tribes/'
	},
	archive: { name: 'Internet Archive', href: 'https://archive.org/' },
	moddb: { name: 'ModDB', href: 'https://www.moddb.com/games/tribes' },
	myaband: {
		name: 'MyAbandonware',
		href: 'https://www.myabandonware.com/game/starsiege-tribes-bhx'
	},
	gamepressure: { name: 'Gamepressure', href: 'https://www.gamepressure.com/download.asp?ID=5212' },
	amish: { name: 'AmishRabbit', href: 'http://amishrabbit.com/tribes/' },
	dsservers: { name: 'DS-Servers', href: 'https://en.ds-servers.com/gf/tribes/modifications/' },
	junkyard: {
		name: 'The Junkyard',
		href: 'https://legacy.the-junkyard.net/maps.php?action=listmaps&game=Tribes'
	}
};

/** Links to these domains, or their subdomains, are not shown. */
export const TRIBES_BLOCKED_DOMAINS = ['drive.google.com', 'drive.usercontent.google.com'];

/** Individual links that are not shown, such as redirects that end on a blocked domain. */
export const TRIBES_BLOCKED_URLS = [
	'https://longshots.eu.org/url/qx6a2',
	'https://longshots.eu.org/url/34g7b',
	'https://longshots.eu.org/url/glerp',
	'https://longshots.eu.org/url/mtzih'
];

const LS = 'https://longshots.eu.org/url/';
const EXILED = 'https://library.theexiled.pwnageservers.com/file.php?id=';
const ARCHIVE = 'https://archive.org/details/';
const SHAYK = 'https://github.com/shaykbake/Tribes/blob/main/Installations/';

/** Base game downloads, newest and most playable first. Links in one row are mirrors or listings of that build. */
export const TRIBES_GAME_DOWNLOADS: TribesDownloadGroup[] = [
	{
		title: 'Ready to play (community 1.4x)',
		items: [
			{
				name: 'Tribes 1.41 "Original Tribes"',
				type: '7Z',
				size: '91 MB',
				note: 'By Plasmatic. Includes the DOX, LT and Open Call map packs. Best place to start.',
				links: [
					['longshots', `${LS}qx6a2`, 'zip'],
					['longshots', `${LS}bon0l`, '7z recompile'],
					['shayk', `${SHAYK}1.41/Tribes%201.41%20Original%20by%20Plasmatic.7z`, '7z']
				]
			},
			{
				name: 'Tribes 1.41 "1998 Retro"',
				type: 'EXE',
				size: '154 MB',
				note: "Groove's installer: stock game with updated scripts, master servers and fixes.",
				links: [
					[
						'playt1',
						'https://tribes.nyc3.digitaloceanspaces.com/configs/retro_141_installerv2.exe'
					],
					[
						'gdrive',
						'https://drive.google.com/uc?id=119SPnvjNnuMosXwE6pdSHVy4MFsluMYt&export=download'
					],
					['moddb', 'https://www.moddb.com/games/tribes/downloads/starsiege-tribes-retro-version'],
					['myaband', 'https://www.myabandonware.com/download/miwk-starsiege-tribes', 'installer']
				]
			},
			{
				name: 'Tribes 1.41 1998 Retro Recompile',
				type: '7Z',
				size: '140 MB',
				note: 'Repackaged Retro build by groov and {LS}Shayk.',
				links: [['longshots', `${LS}34g7b`, '7z']]
			},
			{
				name: 'Tribes 2015',
				type: 'ZIP',
				size: '349 MB',
				note: 'High quality textures and interface, released by FSB-SPY.',
				links: [['longshots', `${LS}uw0zi`]]
			}
		]
	},
	{
		title: '1.40 (GarageGames build)',
		items: [
			{
				name: '1.40.655 SP1 + Open Call 3',
				type: 'ZIP',
				size: '99 MB',
				note: 'By Plasmatic.',
				links: [['longshots', `${LS}fpq98`]]
			},
			{
				name: '1.40.655 Krogoth Edit',
				type: 'RAR',
				size: '95 MB',
				note: "TE-Krogoth's packaging of 1.40.",
				links: [['longshots', `${LS}4wx6w`]]
			},
			{
				name: '1.40.655 original leak',
				type: 'RAR',
				size: '82 MB',
				note: 'Unmodified leak; has known bugs and older scripts need rewriting.',
				links: [
					['longshots', `${LS}qmldf`],
					['exiled', `${EXILED}2701`],
					['moddb', 'https://www.moddb.com/games/tribes/downloads/tribes-140655']
				]
			},
			{
				name: '1.30 full game',
				size: '141 MB',
				note: 'Community 1.30 release.',
				links: [['archive', `${ARCHIVE}tribes_1.30_fullgame`]]
			}
		]
	},
	{
		title: '1.11 (last official patch)',
		items: [
			{
				name: '1.11 by Noxwizard',
				type: 'ZIP',
				size: '86 MB',
				note: 'Installer updated with new master servers.',
				links: [
					['longshots', `${LS}40fll`],
					['shayk', `${SHAYK}1.11/Tribes%201.11%20by%20Noxwizard.zip`],
					['archive', `${ARCHIVE}tribes-1-11-noxwizard`],
					['exiled', `${EXILED}2696`]
				]
			},
			{
				name: "1.11 by Shayk-N'-Bake",
				type: '7Z',
				size: '71 MB',
				note: 'Smallest 1.11 package.',
				links: [
					['longshots', `${LS}m94p0`],
					['shayk', `${SHAYK}1.11/Tribes%201.11%20by%20Shayk-N%27-Bake.7z`],
					['archive', `${ARCHIVE}tribes-1-11-shayk`]
				]
			},
			{
				name: '1.11 installer / full game',
				size: '103–113 MB',
				note: 'Other 1.11 packages.',
				links: [
					['pcrpg', 'https://www.pcrpg.org/main.php?action=viewpage&page=downloads&viewfile=1'],
					['gamepressure', 'https://www.gamepressure.com/download.asp?ID=5212']
				]
			}
		]
	},
	{
		title: 'Pre-configured clients',
		items: [
			{
				name: 'T1 Basic 2017 config',
				type: 'ZIP',
				size: '316 MB',
				note: 'By groov.',
				links: [['longshots', `${LS}eixr8`]]
			},
			{
				name: '1.41 Basic T1 config',
				type: 'ZIP',
				size: '381 MB',
				note: 'By groov.',
				links: [['longshots', `${LS}k1bza`]]
			},
			{
				name: 'Binswee Aspie config',
				type: 'EXE',
				size: '394 MB',
				note: 'By groov and Binswees.',
				links: [['longshots', `${LS}fg6lu`]]
			},
			{
				name: 'The Grey config',
				type: 'ZIP',
				size: '142 MB',
				note: '',
				links: [['longshots', `${LS}ffkk7`]]
			},
			{
				name: 'Moove config',
				type: 'RAR',
				size: '245 MB',
				note: 'By Milk-Man.',
				links: [['longshots', `${LS}v1rhd`]]
			},
			{
				name: '1.41 ProConfig V4',
				type: 'ZIP',
				size: '213 MB',
				note: 'By Stork.',
				links: [['longshots', `${LS}glerp`]]
			},
			{
				name: '1.41 Tribes: Ascend config',
				type: 'ZIP',
				size: '659 MB',
				note: 'By Fire.',
				links: [['longshots', `${LS}mtzih`]]
			}
		]
	},
	{
		title: 'Original discs, demo and beta',
		items: [
			{
				name: 'Retail disc images',
				type: 'ISO',
				size: '440–920 MB',
				note: 'CD images; the 920 MB item also has CD audio and patch.',
				links: [
					['archive', `${ARCHIVE}starsiege-tribes-retail-bit-4-bit.-7z`, 'ISO + audio'],
					['archive', `${ARCHIVE}starsiege-tribes`, 'ISO'],
					['myaband', 'https://www.myabandonware.com/download/lzuf-starsiege-tribes', 'MDS/MDF'],
					['myaband', 'https://www.myabandonware.com/download/miwl-starsiege-tribes', 'NRG']
				]
			},
			{
				name: '2004 freeware release (Tribes 1 + 2)',
				size: '707 MB',
				note: "Sierra's original free release.",
				links: [['archive', `${ARCHIVE}tribesfreeware`]]
			},
			{
				name: 'Tribes demo',
				type: 'EXE',
				size: '26 MB',
				note: '',
				links: [
					['archive', `${ARCHIVE}tribesdemo`],
					['shayk', `${SHAYK}TribesDemo.exe`],
					['exiled', `${EXILED}2979`]
				]
			},
			{
				name: 'Tribes beta',
				type: 'ZIP',
				size: '',
				note: 'Pre-release Dynamix build.',
				links: [['exiled', `${EXILED}2978`]]
			}
		]
	},
	{
		title: 'Dedicated servers and engine projects',
		items: [
			{
				name: '1.41 server setup',
				type: 'ZIP',
				size: '114 MB',
				note: 'Zip or tar.gz, by {LS}Shayk.',
				links: [
					['longshots', `${LS}x5wfg`],
					['shayk', 'https://github.com/shaykbake/Tribes-1.41-Server/releases/latest', 'releases']
				]
			},
			{
				name: 'LANCommander Tribes server',
				type: 'Source',
				size: '',
				note: 'Docker/Wine wrapper; bring your own game install.',
				links: [['github', 'https://github.com/LANCommander/LANCommander.Servers.Tribes']]
			},
			{
				name: 'OpenTribes',
				type: 'Source',
				size: '',
				note: 'C# reimplementation of 1.11; needs original game data.',
				links: [['github', 'https://github.com/victorprocure/OpenTribes']]
			},
			{
				name: 'OpenT1',
				type: 'Source',
				size: '',
				note: 'C++ modernization of Tribes 1 and the DarkStar engine.',
				links: [['github', 'https://github.com/poisson-fish/OpenT1']]
			},
			{
				name: 'Tribes Raw',
				type: 'ZIP',
				size: '62 MB',
				note: 'Barebones scripting base for modders, by iambob314.',
				links: [
					['longshots', `${LS}nczid`],
					['github', 'https://github.com/iambob314/TribesRaw', 'source']
				]
			}
		]
	}
];

const EXILED_CAT = 'https://library.theexiled.pwnageservers.com/category.php?id=';
const SHAYK_TREE = 'https://github.com/shaykbake/Tribes/tree/main/';
const OMNI = 'https://github.com/iambob314/tribes-omni-repo/tree/master/';

/** The catalog tabs, each with links to whole collections worth browsing. Ids match the JSON index. */
export const TRIBES_DOWNLOAD_CATEGORIES: TribesDownloadCategory[] = [
	{
		id: 'server',
		label: 'Server Mods',
		collections: [
			['TheExiled server mods', `${EXILED_CAT}2`],
			['shaykbake server mods', `${SHAYK_TREE}Mods/1.11/Server`],
			['yukichigai mods', 'https://github.com/yukichigai/Tribes-1-Archive/tree/main/Mods'],
			['Shifter releases', 'https://github.com/BHare1985/Tribes-Shifter/releases'],
			['tribes-omni-repo mods', `${OMNI}mods`],
			['ModDB mods', 'https://www.moddb.com/games/tribes/mods'],
			['Annihilation', 'https://www.annihilation.info/']
		]
	},
	{
		id: 'maps',
		label: 'Maps',
		collections: [
			['TheExiled server-side maps', `${EXILED_CAT}63`],
			['TheExiled client-side maps', `${EXILED_CAT}62`],
			['shaykbake missions', `${SHAYK_TREE}Missions/1.11`],
			['Matrix8967 mission archive', `${SHAYK_TREE}Matrix8967_Archives/Missions`],
			['tribes-omni-repo maps', `${OMNI}maps`],
			['The Junkyard', 'https://legacy.the-junkyard.net/maps.php?action=listmaps&game=Tribes'],
			['ModDB addons', 'https://www.moddb.com/games/tribes/addons']
		]
	},
	{
		id: 'tools',
		label: 'Modding Tools',
		collections: [
			['TheExiled utilities', `${EXILED_CAT}58`],
			['kingtomato tools', 'https://github.com/kingtomato/tribes.tools'],
			['tribes-omni-repo tools', `${OMNI}tools`],
			['mem.dll plugins', `${OMNI}plugins`],
			['UE5 mapping heightmaps', 'https://github.com/levizoesch/tribes.mapping']
		]
	},
	{
		id: 'patches',
		label: 'Patches',
		collections: [
			['TheExiled updates', `${EXILED_CAT}57`],
			['Windows Vista+ fixes', `${EXILED_CAT}65`]
		]
	},
	{
		id: 'client',
		label: 'Client Mods',
		collections: [
			['TheExiled total conversions', `${EXILED_CAT}59`],
			['TheExiled client mods', `${EXILED_CAT}3`],
			['shaykbake client mods', `${SHAYK_TREE}Mods/1.11/Client`]
		]
	},
	{
		id: 'rpg',
		label: 'Tribes RPG',
		collections: [
			['PCRPG downloads', 'https://www.pcrpg.org/main.php?action=viewpage&page=downloads'],
			['TribesRPG.org', 'https://www.tribesrpg.org/'],
			['ModDB downloads', 'https://www.moddb.com/games/tribes/downloads']
		]
	},
	{
		id: 'scripts',
		label: 'Scripts',
		collections: [
			['TheExiled scripts', `${EXILED_CAT}67`],
			['TheExiled 1.40 scripts', `${EXILED_CAT}168`],
			['tribes-omni-repo scripts', `${OMNI}clientscripts`]
		]
	},
	{
		id: 'skins',
		label: 'Skins & Sounds',
		collections: [
			['TheExiled skins', `${EXILED_CAT}64`],
			['TheExiled sounds', `${EXILED_CAT}136`],
			['Matrix8967 skins', `${SHAYK_TREE}Matrix8967_Archives/Skins`]
		]
	},
	{
		id: 'docs',
		label: 'Docs & Lore',
		collections: [
			['shaykbake documents', `${SHAYK_TREE}Documents`],
			['TheExiled references', `${EXILED_CAT}154`],
			['TheExiled lore', `${EXILED_CAT}186`]
		]
	}
];
