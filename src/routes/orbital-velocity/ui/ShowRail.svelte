<script lang="ts" generics="Item extends { id: string; name: string }">
	import type { Snippet } from 'svelte';
	import { isCalm } from '../graphics';

	/** Size of the pictures, in CSS pixels. */
	const PICTURE = 64;

	interface Props {
		items: Item[];
		picked: string;
		/** What the items are, such as "Ships for sale". */
		label: string;
		onpick: (item: Item) => void;
		/** Draws an item in a square canvas `size` CSS pixels wide. */
		picture?: (ctx: CanvasRenderingContext2D, item: Item, size: number) => void;
		/** The address of an item's ready-made picture, for those that have one. */
		image?: (item: Item) => string | undefined;
		/** The line under an item's name, such as its price. */
		note: Snippet<[Item]>;
		/** A few words over an item's picture, such as its class. */
		tag?: (item: Item) => string;
	}

	let { items, picked, label, onpick, picture, image, note, tag }: Props = $props();

	/** Draws an item the first time it scrolls into view. */
	const drawn = (item: Item) => (canvas: HTMLCanvasElement) => {
		const watcher = new IntersectionObserver((entries) => {
			if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
			watcher.disconnect();
			const dpr = window.devicePixelRatio || 1;
			canvas.width = canvas.height = Math.round(PICTURE * dpr);
			const ctx = canvas.getContext('2d')!;
			ctx.scale(dpr, dpr);
			picture?.(ctx, item, PICTURE);
		});
		watcher.observe(canvas);
		return () => watcher.disconnect();
	};

	/** Scrolls the picked item to the middle of the row. */
	const centered = (on: boolean) => (button: HTMLElement) => {
		const rail = button.closest('ul');
		if (!on || !rail) return;
		const left = button.offsetLeft - (rail.clientWidth - button.offsetWidth) / 2;
		rail.scrollTo({ left, behavior: isCalm() ? 'auto' : 'smooth' });
	};

	/** Lets a mouse wheel scroll the row sideways. */
	function sideways(rail: HTMLElement) {
		const onwheel = (event: WheelEvent) => {
			if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
			if (rail.scrollWidth <= rail.clientWidth) return;
			event.preventDefault();
			rail.scrollLeft += event.deltaY;
		};
		rail.addEventListener('wheel', onwheel, { passive: false });
		return () => rail.removeEventListener('wheel', onwheel);
	}
</script>

<ul
	class="relative m-0 flex shrink-0 list-none gap-1.5 overflow-x-auto p-0 pb-1"
	aria-label={label}
	{@attach sideways}
>
	{#each items as item (item.id)}
		{@const src = image?.(item)}
		<li class="m-0 w-36 shrink-0">
			<button
				class="game-tile game-card"
				aria-pressed={item.id === picked}
				onclick={() => onpick(item)}
				{@attach centered(item.id === picked)}
			>
				{#if tag}<span class="block text-xs text-orb-muted">{tag(item)}</span>{/if}
				{#if src}
					<img class="mx-auto block size-16" {src} alt="" loading="lazy" draggable="false" />
				{:else}
					<canvas class="mx-auto block size-16" aria-hidden="true" {@attach drawn(item)}></canvas>
				{/if}
				<span class="min-w-0">
					<span class="game-text block truncate leading-tight text-white">{item.name}</span>
					<span class="block truncate text-sm text-orb-muted">{@render note(item)}</span>
				</span>
			</button>
		</li>
	{/each}
</ul>
