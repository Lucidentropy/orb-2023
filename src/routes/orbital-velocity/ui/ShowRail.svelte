<script lang="ts" generics="Item extends { id: string; name: string }">
	import type { Snippet } from 'svelte';
	import { isCalm } from '../graphics';
	import ShowCard from './ShowCard.svelte';

	interface Props {
		items: Item[];
		picked: string;
		/** What the items are, such as "Ships for sale". */
		label: string;
		onpick?: (item: Item) => void;
		/** Draws an item's whole card, such as a `ShipCard`, told whether it's the picked one. */
		card?: Snippet<[Item, boolean]>;
		/** Draws an item in a square canvas `size` CSS pixels wide. */
		picture?: (ctx: CanvasRenderingContext2D, item: Item, size: number) => void;
		/** The address of an item's ready-made picture, for those that have one. */
		image?: (item: Item) => string | undefined;
		/** The line under an item's name, such as its price. */
		note?: Snippet<[Item]>;
		/** A few words over an item's picture, such as its class. */
		tag?: (item: Item) => string;
		/** One or two letters in the card's bottom right corner, such as a size class. Nothing for an empty one. */
		corner?: (item: Item) => string;
		/** A number in a filled square in the card's top right corner, such as how many the pilot owns, and what it says in words. Nothing for 0. */
		badge?: (item: Item) => { count: number; label: string };
		/** Gives the pictures most of the card, and lets the name overlap them a little. */
		large?: boolean;
		/** Sets the names in bigger, bolder letters, and the lines under them in a font to match. */
		headings?: boolean;
		/** Low tiles instead, with a small picture beside the name. */
		compact?: boolean;
		/** Draws an item instead of `picture` or `image`. */
		art?: Snippet<[Item]>;
		/** The pointer went down on an item, which may be the start of dragging it. */
		ondown?: (event: PointerEvent, item: Item) => void;
		/** A right-click on an item. */
		onmenu?: (event: MouseEvent, item: Item) => void;
	}

	let {
		items,
		picked,
		label,
		onpick,
		card,
		picture,
		image,
		note,
		tag,
		corner,
		badge,
		large = false,
		headings = false,
		compact = false,
		art,
		ondown,
		onmenu
	}: Props = $props();

	/** Scrolls the picked item to the middle of the row. */
	const centered = (on: boolean) => (cell: HTMLElement) => {
		const rail = cell.closest('ul');
		if (!on || !rail) return;
		const left = cell.offsetLeft - (rail.clientWidth - cell.offsetWidth) / 2;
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
		{@const on = item.id === picked}
		<li
			class={['m-0 shrink-0', large ? 'large w-40' : compact ? 'w-56' : 'w-36']}
			{@attach centered(on)}
		>
			{#if card}
				{@render card(item, on)}
			{:else}
				{#snippet drawing()}{@render art?.(item)}{/snippet}
				{#snippet line()}{@render note?.(item)}{/snippet}
				<ShowCard
					name={item.name}
					picked={on}
					onpick={() => onpick?.(item)}
					picture={picture && ((ctx, size) => picture(ctx, item, size))}
					image={image?.(item)}
					art={art && drawing}
					note={line}
					tag={tag?.(item)}
					corner={corner?.(item)}
					badge={badge?.(item)}
					{large}
					{headings}
					{compact}
					ondown={ondown && ((event) => ondown(event, item))}
					onmenu={onmenu && ((event) => onmenu(event, item))}
				/>
			{/if}
		</li>
	{/each}
</ul>

<style>
	@media (height < 50rem) {
		.large {
			width: 8rem;
		}
	}
</style>
