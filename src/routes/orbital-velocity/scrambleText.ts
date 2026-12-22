import type { Attachment } from 'svelte/attachments';
import { isCalm } from './graphics';

/** Internals above this keep the window steady. */
const STEADY = 0.95;
const NOISE = '#%&*+/<=>?@[]^_{|}~0123456789ABCDEFGHJKLMNPRSTUVWXYZ▒░▓';
/** How often the window might break up, and how fast scrambled letters change, in ms. */
const CHECK_MS = [300, 900];
const FLICKER_MS = 45;

const noiseChar = () => NOISE[Math.floor(Math.random() * NOISE.length)];

/**
 * Breaks a window's text up now and then while the internals are damaged: some letters cycle
 * through noise and then settle back, more often and more of them the worse the damage. Text the
 * page changed meanwhile is left as the page put it.
 */
export function scrambleText(internals: () => number): Attachment<HTMLElement> {
	return (node) => {
		let timer: ReturnType<typeof setTimeout>;
		let flicker: ReturnType<typeof setInterval> | undefined;
		const touched = new Map<Text, { was: string; shown: string }>();

		const settle = () => {
			clearInterval(flicker);
			flicker = undefined;
			for (const [text, { was, shown }] of touched) if (text.data === shown) text.data = was;
			touched.clear();
			node.classList.remove('game-glitch');
		};

		const burst = (damage: number) => {
			const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
			const texts: Text[] = [];
			while (walker.nextNode()) {
				const text = walker.currentNode as Text;
				if (text.data.trim()) texts.push(text);
			}
			const share = 0.1 + damage * 0.5;
			for (const text of texts)
				if (Math.random() < share) touched.set(text, { was: text.data, shown: text.data });
			if (!touched.size) return;
			node.classList.add('game-glitch');
			let steps = 3 + Math.floor(Math.random() * (4 + damage * 10));
			const letters = 0.15 + damage * 0.45;
			flicker = setInterval(() => {
				if (--steps <= 0) return settle();
				for (const [text, seen] of touched) {
					if (text.data !== seen.shown) {
						touched.delete(text);
						continue;
					}
					const scrambled = [...seen.was]
						.map((char) => (char !== ' ' && Math.random() < letters ? noiseChar() : char))
						.join('');
					text.data = seen.shown = scrambled;
				}
			}, FLICKER_MS);
		};

		const check = () => {
			const damage = Math.max(0, Math.min(1, (STEADY - internals()) / STEADY));
			if (!flicker && damage > 0 && !isCalm() && Math.random() < 0.2 + damage * 0.6) burst(damage);
			const [least, most] = CHECK_MS;
			timer = setTimeout(check, most - (most - least) * damage);
		};
		check();
		return () => {
			clearTimeout(timer);
			settle();
		};
	};
}
