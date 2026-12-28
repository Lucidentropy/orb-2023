import postcss, { type AtRule, type Node, type Rule } from 'postcss';
import type { Plugin } from 'vite';

const GAME = '.game-ui, .game-ui *';
const INSIDE = `:where(${GAME})`;
const OUTSIDE = `:where(:not(${GAME}))`;

/** Pseudo-elements that may have one colon, which is how a production build writes them. */
const ONE_COLON = /^:(before|after|first-line|first-letter)(?![\w-])/;

/** Where a selector's pseudo-element starts, or its end. Nothing can be added after a pseudo-element. */
function subjectEnd(selector: string): number {
	let depth = 0;
	for (let i = 0; i < selector.length; i++) {
		const char = selector[i];
		if (char === '\\') i++;
		else if (char === '(' || char === '[') depth++;
		else if (char === ')' || char === ']') depth--;
		else if (char === ':' && !depth) {
			if (selector[i + 1] === ':' || ONE_COLON.test(selector.slice(i))) return i;
		}
	}
	return selector.length;
}

function limit(selector: string, gate: string): string {
	const end = subjectEnd(selector);
	return selector.slice(0, end) + gate + selector.slice(end);
}

/** A nested rule about the same element already has its parent's limit. */
const sameElement = (selector: string) => /^&[^\s>+~]*$/.test(selector);

function limitRule(rule: Rule, inGame: boolean) {
	let nested = false;
	for (let up = rule.parent as Node | undefined; up; up = up.parent as Node | undefined) {
		if (up.type === 'atrule' && (up as AtRule).name.endsWith('keyframes')) return;
		if (up.type === 'rule') nested = true;
	}
	rule.selectors = rule.selectors.map((selector) => {
		if (selector.startsWith('::view-transition')) return selector;
		if (nested && sameElement(selector)) return selector;
		if (inGame) {
			return /^(:root|:host|html|body)$/.test(selector) ? '.game-ui' : limit(selector, INSIDE);
		}
		return /\.svelte-[a-z0-9]+/.test(selector) ? selector : limit(selector, OUTSIDE);
	});
}

/**
 * Keeps the site's stylesheets and Orbital Velocity's apart while both are on the page, under the site's
 * header: the game's only reach what's inside .game-ui, and the site's only what's outside it.
 * :where() adds no specificity, so the rules on each side still rank as they're written.
 */
export function gameStyles(): Plugin {
	return {
		name: 'clanorb-game-styles',
		transform(code, id) {
			const [file, query = ''] = id.replaceAll('\\', '/').split('?');
			const component = query.includes('type=style');
			if (!file.includes('/src/') || file.includes('/node_modules/')) return;
			if (!(component || file.endsWith('.css')) || /(^|&)(raw|url)\b/.test(query)) return;
			const inGame = file.includes('/routes/orbital-velocity/');
			// Svelte already limits the styles in the game's own components.
			if (inGame && component) return;
			const root = postcss.parse(code, { from: file });
			root.walkRules((rule) => limitRule(rule, inGame));
			return { code: root.toString(), map: null };
		}
	};
}
