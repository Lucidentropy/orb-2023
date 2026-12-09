import type { WowEdition } from '$lib/types/wow';

export type WowFactionBranch = number | { id: number; name: string; children: WowFactionBranch[] };

// Faction IDs and parent relationships from Blizzard’s static reputation-faction tree (2026-12-08).
// Retail uses expansion headers, and Forever uses its faction headers.
export const WOW_REPUTATION_CATEGORIES: Record<
	WowEdition,
	{ name: string; factions: WowFactionBranch[] }[]
> = {
	retail: [
		{
			name: 'Midnight',
			factions: [
				2696,
				2699,
				2704,
				{
					id: 2710,
					name: 'Silvermoon Court',
					children: [2711, 2712, 2713, 2714, 2838]
				},
				2744,
				2770,
				2772,
				2773,
				2792
			]
		},
		{
			name: 'The War Within',
			factions: [
				2570,
				2590,
				2594,
				{
					id: 2600,
					name: 'The Severed Threads',
					children: [2601, 2605, 2607]
				},
				2640,
				{
					id: 2653,
					name: 'The Cartels of Undermine',
					children: [2669, 2671, 2673, 2675, 2677, 2685]
				},
				2658,
				{
					id: 2662,
					name: '[PH] The Power of Friendship',
					children: [2663, 2664, 2665, 2666]
				},
				2688,
				2736
			]
		},
		{
			name: 'Dragonflight',
			factions: [
				{
					id: 2503,
					name: 'Maruuk Centaur',
					children: [1072]
				},
				{
					id: 2507,
					name: 'Dragonscale Expedition',
					children: [2615]
				},
				{
					id: 2510,
					name: 'Valdrakken Accord',
					children: [2517, 2518, 2544, 2550, 2553]
				},
				2511,
				2526,
				2564,
				2568,
				2574
			]
		},
		{
			name: 'Shadowlands',
			factions: [
				2407,
				2410,
				2413,
				2432,
				2439,
				{
					id: 2445,
					name: 'The Ember Court',
					children: [
						2446, 2447, 2448, 2449, 2450, 2451, 2452, 2453, 2454, 2455, 2456, 2457, 2458, 2459,
						2460, 2461
					]
				},
				2462,
				2464,
				2465,
				2469,
				2470,
				2472,
				2478
			]
		},
		{
			name: 'Battle for Azeroth',
			factions: [
				2103, 2156, 2157, 2158, 2159, 2160, 2161, 2162, 2163, 2164, 2373, 2391, 2395, 2400, 2415,
				2417
			]
		},
		{
			name: 'Legion',
			factions: [
				1828, 1859, 1883, 1894, 1900, 1948, 1975, 1984, 2018, 2045, 2097, 2098, 2099, 2100, 2101,
				2102, 2135, 2165, 2170
			]
		},
		{
			name: 'Warlords of Draenor',
			factions: [
				1445,
				1515,
				1708,
				1710,
				1711,
				1731,
				{
					id: 1735,
					name: 'Barracks Bodyguards',
					children: [1733, 1736, 1737, 1738, 1739, 1740, 1741]
				},
				1847,
				1848,
				1849,
				1850
			]
		},
		{
			name: 'Mists of Pandaria',
			factions: [
				1216,
				1228,
				1242,
				1269,
				1270,
				1271,
				{
					id: 1272,
					name: 'The Tillers',
					children: [1273, 1275, 1276, 1277, 1278, 1279, 1280, 1281, 1282, 1283]
				},
				{
					id: 1302,
					name: 'The Anglers',
					children: [1358]
				},
				1337,
				1341,
				1345,
				1359,
				1375,
				1376,
				1387,
				1388,
				1416,
				1435,
				1440,
				1492
			]
		},
		{
			name: 'Cataclysm',
			factions: [1135, 1158, 1171, 1172, 1173, 1174, 1177, 1178, 1204]
		},
		{
			name: 'Wrath of the Lich King',
			factions: [
				{
					id: 1037,
					name: 'Alliance Vanguard',
					children: [1050, 1068, 1094, 1126]
				},
				{
					id: 1052,
					name: 'Horde Expedition',
					children: [1064, 1067, 1085, 1124]
				},
				1073,
				1090,
				1091,
				1098,
				1106,
				1119,
				1156
			]
		},
		{
			name: 'The Burning Crusade',
			factions: [922, 933, 941, 942, 946, 947, 967, 970, 978, 989, 990, 1012, 1015, 1038]
		},
		{
			name: 'Classic',
			factions: [
				59,
				{
					id: 67,
					name: 'Horde',
					children: [68, 76, 81, 530, 911, 1133, 1352, 2523]
				},
				70,
				87,
				92,
				93,
				270,
				349,
				{
					id: 469,
					name: 'Alliance',
					children: [47, 54, 69, 72, 930, 1134, 1353, 2524]
				},
				529,
				576,
				589,
				609,
				749,
				809,
				{
					id: 891,
					name: 'Alliance Forces',
					children: [509, 730, 890, 1419, 1682, 1691, 2011, 2371, 2767]
				},
				{
					id: 892,
					name: 'Horde Forces',
					children: [510, 729, 889, 1374, 1681, 1690, 2010, 2372, 2766]
				},
				909,
				910
			]
		},
		{
			name: 'Guild',
			factions: [1168]
		}
	],
	forever: [
		{
			name: 'Horde Forces',
			factions: [510, 729, 889, 2798]
		},
		{
			name: 'Alliance Forces',
			factions: [509, 730, 890, 2799]
		},
		{
			name: 'Horde',
			factions: [68, 76, 81, 530]
		},
		{
			name: 'Steamwheedle Cartel',
			factions: [21, 369, 470, 577, 2827]
		},
		{
			name: 'Alliance',
			factions: [47, 54, 69, 72]
		}
	]
};
