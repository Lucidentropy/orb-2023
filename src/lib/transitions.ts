import { backOut, cubicOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';

const GLOW_ROOM = 48;

function reducedMotion() {
	return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function clamp01(n: number) {
	return Math.min(1, Math.max(0, n));
}

/** A bright line that grows sideways, then unfolds into the full panel. Outros play it in reverse. */
function panel(duration: number, delay: number, unfold: (t: number) => number): TransitionConfig {
	if (reducedMotion()) return { duration: 120, delay, css: (t) => `opacity: ${t}` };
	return {
		duration,
		delay,
		css: (t) => {
			const wide = cubicOut(clamp01(t / 0.3));
			const tall = clamp01((t - 0.22) / 0.78);
			const grow = unfold(tall);
			const open = Math.min(grow, 1);
			const side = `calc(${(1 - wide) * 50}% - ${wide * GLOW_ROOM}px)`;
			const edge = `calc(${(1 - open) * 50}% - ${1 + open * GLOW_ROOM}px)`;
			const flash = 1 + (1 - cubicOut(tall)) * 1.2;
			return `
				clip-path: inset(${edge} ${side});
				transform: scale(${0.94 + 0.06 * grow}) translateY(${(1 - grow) * 8}px);
				filter: brightness(${flash});
				opacity: ${Math.min(1, t * 6)};
			`;
		}
	};
}

/** Opens a panel like a game menu: a bright line snaps out sideways, then unfolds downwards with a small overshoot. */
export function panelIn(_node: Element, { duration = 340, delay = 0 } = {}): TransitionConfig {
	return panel(duration, delay, backOut);
}

/** Closes a panel the same way in reverse, without the overshoot: it folds into a bright line, then the line snaps shut. */
export function panelOut(_node: Element, { duration = 230, delay = 0 } = {}): TransitionConfig {
	return panel(duration, delay, cubicOut);
}
