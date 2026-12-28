/** Marks the extra history entry the game keeps on top, so that Back lands under it without leaving the page. */
export const BACK_ENTRY: App.PageState = { gameBack: true };

/** Whether the browser is on that entry. SvelteKit's own `page.state` is empty after a reload. */
export const onBackEntry = (): boolean => history.state?.['sveltekit:states']?.gameBack === true;
