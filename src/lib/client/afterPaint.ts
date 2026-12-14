import { pageSettled } from '$lib/pageTransition';

/** Resolves once any page transition has finished, the page has painted and the browser is idle, so heavy WebGL work doesn't hold up navigation. */
export async function afterPaint(): Promise<void> {
	await pageSettled();
	await new Promise<void>((resolve) =>
		requestAnimationFrame(() =>
			setTimeout(() => {
				if ('requestIdleCallback' in window) requestIdleCallback(() => resolve(), { timeout: 500 });
				else resolve();
			})
		)
	);
}
