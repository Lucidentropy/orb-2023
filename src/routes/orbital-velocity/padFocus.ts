import type { Direction } from './padDriver';

export type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;

const FOCUSABLE = [
	'button:not(:disabled)',
	'a[href]',
	// The number beside a slider sets the same thing.
	'input:not(:disabled, .slider .amount input)',
	'select:not(:disabled)',
	'textarea:not(:disabled)',
	'[role="button"][tabindex]'
].join();
/** A system on the map. */
const MAP_NODE = '.map-node';
/** What gets the focus first in a new window, the best one first. */
const STARTS = [
	`${MAP_NODE}[aria-pressed="true"]`,
	'[aria-current]:not([aria-current="false"])',
	'[role="menuitem"]',
	'.game-tile',
	'.game-btn-primary'
];
/** How much worse it is to be off to the side than to be further away. */
const ASIDE = 3;
/** How high the row of an input can be, in pixels. */
const TALLEST_ROW = 90;
/** In pixels a second, with the stick all the way over. */
const SCROLL_SPEED = 1100;
/** Milliseconds between looks at whether anything has the focus. */
const SETTLE_MS = 200;

/** What a controller does to the map in one frame: pixels to move it by, and which way it zooms. */
export interface PadPan {
	x: number;
	y: number;
	zoom: number;
	seconds: number;
}

/** Which of the boxes is next in a direction, or null if there's none. */
export function nextBox(from: Box, boxes: Box[], direction: Direction): number | null {
	const across = direction === 'left' || direction === 'right';
	const sign = direction === 'right' || direction === 'down' ? 1 : -1;
	const spans = ({ left, right, top, bottom }: Box) =>
		across ? [left, right, top, bottom] : [top, bottom, left, right];
	const [start, end, low, high] = spans(from);
	const middle = (start + end) / 2;
	let best: number | null = null;
	let least = Infinity;
	for (const [at, box] of boxes.entries()) {
		const [near, far, top, bottom] = spans(box);
		if (((near + far) / 2 - middle) * sign <= 1) continue;
		// A wider one that's level with it isn't in that direction, though its middle is.
		if (sign > 0 ? near < middle : far > middle) continue;
		const ahead = Math.max(0, sign > 0 ? near - end : start - far);
		const off = Math.max(0, top - high, low - bottom);
		const crooked = Math.abs((top + bottom) / 2 - (low + high) / 2);
		const score = ahead + off * ASIDE + crooked * 0.1;
		if (score < least) [best, least] = [at, score];
	}
	return best;
}

const isScroller = (node: Element): boolean =>
	(node.scrollHeight > node.clientHeight + 1 &&
		/auto|scroll/.test(getComputedStyle(node).overflowY)) ||
	(node.scrollWidth > node.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(node).overflowX));

/** What a node scrolls in, from the inside out. */
function scrollersOf(node: Element | null): Element[] {
	const all: Element[] = [];
	for (let one = node; one; one = one.parentElement) if (isScroller(one)) all.push(one);
	return all;
}

/** Whether nothing lies over it, or it's only `scrolled` out of sight. Null when it can't be used. */
function inFront(node: Element): 'seen' | 'scrolled' | null {
	if (node.closest('[inert]') || !node.checkVisibility({ visibilityProperty: true })) return null;
	const { left, right, top, bottom, width, height } = node.getBoundingClientRect();
	if (!width || !height) return null;
	let [x, y] = [(left + right) / 2, (top + bottom) / 2];
	let hidden: Element | null = null;
	for (const scroller of scrollersOf(node.parentElement)) {
		const room = scroller.getBoundingClientRect();
		if (x >= room.left && x <= room.right && y >= room.top && y <= room.bottom) continue;
		// It counts where it would scroll in.
		x = Math.min(room.right - 2, Math.max(room.left + 2, x));
		y = Math.min(room.bottom - 2, Math.max(room.top + 2, y));
		hidden = scroller;
	}
	const hit = document.elementFromPoint(x, y);
	if (!hit) return null;
	if (hidden) return hidden.contains(hit) ? 'scrolled' : null;
	const label = node.closest('label');
	return node.contains(hit) || hit.contains(node) || label?.contains(hit) ? 'seen' : null;
}

/** The whole row of an input, as a switch is far off to the side of a slider in the next row. */
function boxOf(node: HTMLElement): Box {
	let row: HTMLElement = node;
	if (node.matches('input, select'))
		for (let one = node.parentElement; one; one = one.parentElement) {
			if (one.offsetHeight > TALLEST_ROW || one.querySelectorAll(FOCUSABLE).length > 1) break;
			row = one;
		}
	return row.getBoundingClientRect();
}

/** The one with the most to scroll up and down. */
const tallest = (scrollers: Element[]): Element | undefined =>
	scrollers
		.filter((one) => one.scrollHeight > one.clientHeight + 1)
		.toSorted((one, other) => other.clientHeight - one.clientHeight)[0];

function changed(node: HTMLElement) {
	node.dispatchEvent(new Event('input', { bubbles: true }));
	node.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Moves the focus through whatever is in front, for a controller. */
export class PadFocus {
	private settled = 0;

	/** `root` is what the focus stays inside. */
	constructor(private root: () => HTMLElement) {}

	private all(): HTMLElement[] {
		return [...this.root().querySelectorAll<HTMLElement>(FOCUSABLE)].filter(inFront);
	}

	/** What has the focus, if a controller can use it. */
	private get focused(): HTMLElement | null {
		const node = document.activeElement;
		if (!(node instanceof HTMLElement) || !node.matches(FOCUSABLE)) return null;
		return this.root().contains(node) && inFront(node) ? node : null;
	}

	settle(now: number): void {
		if (now - this.settled < SETTLE_MS) return;
		this.settled = now;
		if (!this.focused) this.start();
	}

	private start(): void {
		const all = this.all();
		const first = STARTS.map((wanted) => all.find((node) => node.matches(wanted))).find(Boolean);
		this.focus(first ?? all.find((node) => !node.ariaLabel?.startsWith('Close')) ?? all[0]);
	}

	private focus(node: HTMLElement | undefined): void {
		if (!node) return;
		node.focus({ preventScroll: true });
		node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	}

	/** Left and right change a slider or a list of choices instead. */
	move(direction: Direction): void {
		const { focused } = this;
		if (!focused) return this.start();
		const step = { left: -1, right: 1, up: 0, down: 0 }[direction];
		if (step && focused instanceof HTMLInputElement && focused.type === 'range') {
			focused.stepUp(step);
			return changed(focused);
		}
		if (step && focused instanceof HTMLSelectElement) {
			const next = focused.selectedIndex + step;
			if (next < 0 || next >= focused.options.length) return;
			focused.selectedIndex = next;
			return changed(focused);
		}
		if (focused.matches(MAP_NODE)) {
			// The map centers on what gets the focus, so it doesn't matter what's in view or under a window.
			const nodes = [...this.root().querySelectorAll<HTMLElement>(MAP_NODE)];
			const next = nextBox(boxOf(focused), nodes.map(boxOf), direction);
			if (next !== null) nodes[next].focus({ preventScroll: true });
			return;
		}
		// What's scrolled out of sight is only next from somewhere else in the same list.
		const [list] = scrollersOf(focused.parentElement);
		const others = this.all().filter(
			(node) => node !== focused && (list?.contains(node) || inFront(node) === 'seen')
		);
		const next = nextBox(boxOf(focused), others.map(boxOf), direction);
		if (next !== null) this.focus(others[next]);
	}

	choose(): void {
		const { focused } = this;
		if (focused) focused.click();
		else this.start();
	}

	more(): void {
		const { focused } = this;
		if (!focused) return;
		const { left, right, top, bottom } = focused.getBoundingClientRect();
		const at = { clientX: (left + right) / 2, clientY: (top + bottom) / 2 };
		focused.dispatchEvent(
			new MouseEvent('contextmenu', { ...at, button: 2, bubbles: true, cancelable: true })
		);
	}

	/** Goes from the systems on the map to the buttons around it, or back. */
	private leaveMap(): void {
		if (!this.focused?.matches(MAP_NODE)) return this.start();
		const all = this.all().filter((node) => !node.matches(MAP_NODE));
		this.focus(all.find((node) => node.matches('.game-btn-primary')) ?? all[0]);
	}

	/** Goes to the tab before or after. Without tabs it's an arrow key, as for the next ship in a shipyard. */
	tab(step: 1 | -1): void {
		if (this.root().querySelector(MAP_NODE)) return this.leaveMap();
		const tabs = this.all().filter((node) => node.role === 'tab');
		const list = tabs[0]?.closest('[role="tablist"]');
		const together = tabs.filter((tab) => tab.closest('[role="tablist"]') === list);
		const at = together.findIndex((tab) => tab.ariaSelected === 'true');
		if (at < 0) {
			const key = step > 0 ? 'ArrowRight' : 'ArrowLeft';
			document.body.dispatchEvent(
				new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
			);
			return;
		}
		const next = together[(at + step + together.length) % together.length];
		this.focus(next);
		next.click();
	}

	scroll(x: number, y: number, zoom: number, seconds: number): void {
		const far = SCROLL_SPEED * seconds;
		const map = this.root().querySelector('[data-map]');
		if (map && inFront(map)) {
			const detail: PadPan = { x: x * far, y: y * far, zoom, seconds };
			map.dispatchEvent(new CustomEvent('padpan', { detail }));
			return;
		}
		const scroller =
			tallest(scrollersOf(document.activeElement)) ??
			tallest(this.all().flatMap((node) => scrollersOf(node)));
		scroller?.scrollBy({ top: y * far, behavior: 'instant' });
	}
}
