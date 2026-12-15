// Clip game names to the Steam app whose store art represents them. Games not on Steam are left out.
export const pogotronSteamApps: Record<string, number> = {
	Battlefield: 1238840,
	Cuphead: 268910,
	'Dark Souls': 374320,
	'Elite Dangerous': 359320,
	Fallout: 377160,
	'Forza Horizon': 1551360,
	'Forza Horizon 4': 1293830,
	'Forza Horizon 5': 1551360,
	'Ghost Recon: Wildlands': 460930,
	'GTA IV': 12210,
	'GTA V': 271590,
	'Just Cause': 225540,
	'Kerbal Space Program': 220200,
	'No Mans Sky': 275850,
	Overwatch: 2357570,
	'Player Unknowns Battleground': 578080,
	'Rocket League': 252950,
	Satisfactory: 526870,
	'Star Wars Battlefront': 1237950,
	Starfield: 1716740,
	Warframe: 230410,
	'Witcher 3': 292030
};

export function steamHeaderUrl(game: string): string | null {
	const id = pogotronSteamApps[game];
	return id ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/header.jpg` : null;
}
