/** The game's screens, downloaded when they're needed so the title screen doesn't wait for them. */
export const SCREENS = {
	changes: () => import('./ChangeLog.svelte'),
	codex: () => import('./Codex.svelte'),
	hail: () => import('./HailWindow.svelte'),
	helmets: () => import('./HelmetGuide.svelte'),
	intro: () => import('./Intro.svelte'),
	map: () => import('./SystemMap.svelte'),
	objects: () => import('./ObjectLineup.svelte'),
	outfitter: () => import('./Outfitter.svelte'),
	outfitting: () => import('./OutfitGuide.svelte'),
	port: () => import('./PortScreen.svelte'),
	prison: () => import('./PrisonScreen.svelte'),
	ships: () => import('./ShipLineup.svelte'),
	shipyard: () => import('./Shipyard.svelte'),
	status: () => import('./ShipStatus.svelte')
};

/** Only for those with the rights to use them. */
export const TOOLS = {
	interface: () => import('./InterfaceGuide.svelte'),
	'server-status': () => import('./ServerStatus.svelte'),
	sandbox: () => import('./SandboxPanel.svelte'),
	system: () => import('./EditSystem.svelte'),
	tuner: () => import('./ShipTuner.svelte')
};

/**
 * Downloads every screen a pilot can open while flying, so opening one is quick and still works after
 * the site is updated, which takes the old files away.
 */
export function fetchScreens(): void {
	for (const screen of Object.values(SCREENS)) screen().catch(() => {});
}
