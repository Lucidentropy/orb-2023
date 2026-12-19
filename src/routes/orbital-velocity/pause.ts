/** Lets the browser draw between steps of slow work. */
export type Pause = () => Promise<void>;

/** The shortest pause, for when loading fast matters more than a smooth picture. */
export const nextFrame: Pause = () =>
	new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
