import type { OnNavigate } from '@sveltejs/kit';

const OUT_MS = 140;
const IN_MS = 300;
const IN_DELAY_MS = 70;
const SLIDE_PX = 14;

/**
 * Picks the element to animate: the deepest `[data-page-slot]` whose section holds both pages.
 * A section layout puts `data-page-slot="/gta"` around its children so its shared header stays still.
 */
function findSlot(from: string, to: string): HTMLElement | null {
	let best: HTMLElement | null = null;
	for (const el of document.querySelectorAll<HTMLElement>('[data-page-slot]')) {
		const base = el.dataset.pageSlot ?? '';
		const holds = (path: string) => base === '' || path === base || path.startsWith(`${base}/`);
		if (holds(from) && holds(to) && base.length >= (best?.dataset.pageSlot?.length ?? -1)) best = el;
	}
	return best;
}

function animateSwap(before: DOMRect, after: DOMRect) {
	const root = document.documentElement;
	// The old snapshot is drawn where the new element sits, so shift it back to where it was on screen.
	const dx = before.left - after.left;
	const dy = before.top - after.top;
	root.animate(
		{ opacity: [1, 0], transform: [`translate(${dx}px, ${dy}px)`, `translate(${dx}px, ${dy - SLIDE_PX / 2}px)`] },
		{ duration: OUT_MS, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'both', pseudoElement: '::view-transition-old(page)' }
	);
	root.animate(
		{ opacity: [0, 1], transform: [`translateY(${SLIDE_PX}px)`, 'none'] },
		{ duration: IN_MS, delay: IN_DELAY_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'both', pseudoElement: '::view-transition-new(page)' }
	);
}

let settled: Promise<void> = Promise.resolve();

/** Resolves once the current page transition, if any, has finished. */
export function pageSettled(): Promise<void> {
	return settled;
}

/** Fades the old page out and slides the new one up into place; for onNavigate in the root layout. */
export function pageTransition(navigation: OnNavigate): Promise<void> | undefined {
	if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	const from = navigation.from?.url.pathname;
	const to = navigation.to?.url.pathname;
	if (!from || !to || from === to) return;
	const slot = findSlot(from, to);
	if (!slot) return;

	const before = slot.getBoundingClientRect();
	slot.style.viewTransitionName = 'page';
	return new Promise((resolve) => {
		const transition = document.startViewTransition(async () => {
			// The new page is captured as a still image, so CSS transitions (like a tab's active color) must land at once.
			document.documentElement.classList.add('page-swapping');
			resolve();
			await navigation.complete;
		});
		settled = transition.finished.catch(() => {});
		transition.ready.then(() => animateSwap(before, slot.getBoundingClientRect())).catch(() => {});
		transition.finished.finally(() => {
			slot.style.removeProperty('view-transition-name');
			document.documentElement.classList.remove('page-swapping');
		});
	});
}
