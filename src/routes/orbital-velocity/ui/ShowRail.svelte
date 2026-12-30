<script lang="ts" generics="Item extends { id: string; name: string }">
	import type { Snippet } from 'svelte';
	import { isCalm } from '../graphics';

	/** Size of the pictures, in CSS pixels. */
	const PICTURE = { usual: 64, large: 144 };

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
		/** Puts those words in the middle of a large card instead of its corner, in capitals. */
		centerTag?: boolean;
		/** An item's tier, for a large card's top right corner. */
		tier?: (item: Item) => number | undefined;
		/** One or two letters in the card's bottom right corner, such as a size class. Nothing for an empty one. */
		corner?: (item: Item) => string;
		/** Gives the pictures most of the card, and lets the name overlap them a little. */
		large?: boolean;
		/** A right-click on an item. */
		onmenu?: (event: MouseEvent, item: Item) => void;
	}

	let {
		items,
		picked,
		label,
		onpick,
		picture,
		image,
		note,
		tag,
		centerTag = false,
		tier,
		corner,
		large = false,
		onmenu
	}: Props = $props();

	/** Draws an item the first time it scrolls into view. */
	const drawn = (item: Item) => (canvas: HTMLCanvasElement) => {
		const watcher = new IntersectionObserver((entries) => {
			if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
			watcher.disconnect();
			const size = large ? PICTURE.large : PICTURE.usual;
			const dpr = window.devicePixelRatio || 1;
			canvas.width = canvas.height = Math.round(size * dpr);
			const ctx = canvas.getContext('2d')!;
			ctx.scale(dpr, dpr);
			picture?.(ctx, item, size);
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
		{@const words = tag?.(item)}
		{@const letter = corner?.(item)}
		{@const level = tier?.(item)}
		{@const shape = large ? '-mt-2 -mb-10 aspect-square w-full' : 'size-16'}
		<li class={['m-0 shrink-0', large ? 'large w-40' : 'w-36']}>
			<button
				class="game-tile game-card"
				title={letter ? `Size ${letter}` : undefined}
				aria-pressed={item.id === picked}
				onclick={() => onpick(item)}
				oncontextmenu={onmenu && ((event) => onmenu(event, item))}
				{@attach centered(item.id === picked)}
			>
				{#if words}
					<span
						class={[
							'block text-orb-muted',
							centerTag ? 'text-sm uppercase' : 'text-xs',
							large && 'absolute top-1.5 z-10',
							large && (centerTag ? 'over inset-x-0 text-center' : 'left-2')
						]}>{words}</span
					>
				{/if}
				{#if large && level}
					<span class="over absolute top-1.5 right-2 z-10 text-sm">
						<span class="tier" style:color="var(--game-tier-{level})" aria-hidden="true"
							>T{level}</span
						>
						<span class="sr-only">Tier {level}</span>
					</span>
				{/if}
				{#if src}
					<img class={['mx-auto block', shape]} {src} alt="" loading="lazy" draggable="false" />
				{:else}
					<canvas class={['mx-auto block', shape]} aria-hidden="true" {@attach drawn(item)}
					></canvas>
				{/if}
				<span class={['min-w-0', large && 'over relative']}>
					<span class="game-text block truncate leading-tight text-white">{item.name}</span>
					<span class={['block truncate text-sm text-orb-muted', letter && 'pr-6']}
						>{@render note(item)}</span
					>
				</span>
				{#if letter}
					<span class="corner" aria-hidden="true">{letter}</span>
				{/if}
			</button>
		</li>
	{/each}
</ul>

<style>
	.over {
		text-shadow:
			0 0 0.25rem var(--orb-bg-deep),
			0 0 0.5rem var(--orb-bg-deep);
	}

	[aria-pressed='true'] .over {
		text-shadow:
			0 0 0.25rem var(--game-solid),
			0 0 0.5rem var(--game-solid);
	}

	[aria-pressed='true'] .tier {
		background: var(--game-solid-ink);
		box-shadow: 0 0 0 0.125rem var(--game-solid-ink);
		text-shadow: none;
	}

	.corner {
		position: absolute;
		right: 0;
		bottom: 0;
		display: flex;
		width: 2.5rem;
		height: 2.5rem;
		align-items: flex-end;
		justify-content: flex-end;
		padding: 0 0.375rem 0.25rem 0;
		background: linear-gradient(
			135deg,
			transparent calc(50% - 0.5px),
			color-mix(in srgb, var(--game-solid) 35%, var(--orb-bg-deep)) calc(50% + 0.5px)
		);
		color: white;
		font-size: 1rem;
		line-height: 1;
	}

	[aria-pressed='true'] .corner {
		background: linear-gradient(
			135deg,
			transparent calc(50% - 0.5px),
			var(--game-solid-ink) calc(50% + 0.5px)
		);
		color: white !important;
	}

	@media (height < 50rem) {
		.large {
			width: 8rem;
		}

		.large :is(img, canvas) {
			margin-top: -0.25rem;
		}
	}
</style>
