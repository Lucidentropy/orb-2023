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
		/** Writes those words in big, faint capitals across a large card, behind its picture. */
		backdropTag?: boolean;
		/** An item's tier, for a large card's top right corner. */
		tier?: (item: Item) => number | undefined;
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
		picture,
		image,
		note,
		tag,
		backdropTag = false,
		tier,
		corner,
		badge,
		large = false,
		headings = false,
		compact = false,
		art,
		ondown,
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
		{@const mark = badge?.(item)}
		{@const level = tier?.(item)}
		{@const shape = compact
			? 'size-9 shrink-0'
			: ['mx-auto', large ? [badge ? '-mt-5' : '-mt-2', '-mb-10 aspect-square w-full'] : 'size-16']}
		<li class={['m-0 shrink-0', large ? 'large w-40' : compact ? 'w-56' : 'w-36']}>
			<button
				class={['game-tile', compact ? 'low' : 'game-card']}
				title={letter ? `Size ${letter}` : undefined}
				aria-pressed={item.id === picked}
				onclick={() => onpick(item)}
				onpointerdown={ondown && ((event) => ondown(event, item))}
				oncontextmenu={onmenu && ((event) => onmenu(event, item))}
				{@attach centered(item.id === picked)}
			>
				{#if words && large && backdropTag}
					<span class="backdrop">{words}</span>
				{:else if words && !compact}
					<span
						class={['block text-xs text-orb-muted', large && 'absolute top-1.5 left-2 z-10']}
						>{words}</span
					>
				{/if}
				{#if large && level}
					<span class="tier" style:--tier="var(--game-tier-{level})">
						<span aria-hidden="true">T{level}</span>
						<span class="sr-only">Tier {level}</span>
					</span>
				{/if}
				{#if mark?.count}
					<span class="badge" title={mark.label}>
						<span aria-hidden="true">{mark.count}</span>
						<span class="sr-only">{mark.label}</span>
					</span>
				{/if}
				{#if art}
					<span class={['block', shape]}>{@render art(item)}</span>
				{:else if src}
					<img class={['block', shape]} {src} alt="" loading="lazy" draggable="false" />
				{:else}
					<canvas class={['block', shape]} aria-hidden="true" {@attach drawn(item)}></canvas>
				{/if}
				<span class={['min-w-0', large && 'over relative', compact && 'flex-1']}>
					<span
						class={[
							headings && 'heading',
							'game-text block truncate leading-tight text-white',
							compact && mark?.count && 'pr-6'
						]}>{item.name}</span
					>
					<span
						class={[
							'block truncate text-sm text-orb-muted',
							headings && 'figures',
							letter && 'pr-6'
						]}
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

	.tier {
		position: absolute;
		top: 0;
		right: 0;
		z-index: 1;
		padding: 0.3125rem 0.375rem;
		font-family: 'Saira Extra Condensed', var(--font-display);
		font-size: 1.0625rem;
		font-weight: 700;
		line-height: 1;
		text-shadow:
			0 0 1px var(--orb-bg-deep),
			0 0 2px var(--orb-bg-deep),
			0 1px 3px var(--orb-bg-deep),
			0 0 5px var(--orb-bg-deep);
	}

	.tier > span:first-child {
		color: var(--tier) !important;
	}

	[aria-pressed='true'] .tier > span:first-child {
		color: color-mix(in srgb, var(--tier) 22%, var(--game-solid-ink)) !important;
	}

	[aria-pressed='true'] :is(.tier, .heading, .figures) {
		text-shadow: none;
		-webkit-text-stroke: 0;
	}

	.heading {
		font-family: 'Saira Extra Condensed', var(--font-display);
		font-size: 1.3125rem;
		font-weight: 700;
		letter-spacing: 0.02em;
		line-height: 1.375rem;
	}

	.figures {
		font-family: 'Rajdhani', var(--font-display);
		font-size: 1rem;
		font-weight: 600;
		line-height: 1.125rem;
	}

	.backdrop {
		position: absolute;
		inset: 0.375rem 0 auto;
		font-family: 'Saira Extra Condensed', var(--font-display);
		font-size: 1.875rem;
		font-weight: 700;
		line-height: 1;
		opacity: 0.22;
		text-align: center;
		text-transform: uppercase;
		-webkit-text-stroke: 0;
	}

	[aria-pressed='true'] .backdrop {
		opacity: 0.34;
	}

	.large :is(img, canvas) {
		position: relative;
	}

	.low {
		gap: 0.5rem;
		padding: 0.125rem 0.5rem;
	}

	.badge {
		position: absolute;
		top: 0;
		right: 0;
		z-index: 1;
		display: flex;
		min-width: 1.5rem;
		height: 1.5rem;
		align-items: center;
		justify-content: center;
		padding: 0 0.25rem;
		background: var(--game-solid);
		color: var(--game-solid-ink);
		font-family: var(--font-display);
		font-size: 1rem;
		font-weight: 400;
		line-height: 1;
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

		.backdrop {
			font-size: 1.375rem;
		}

		.heading {
			font-size: 1.125rem;
		}

		.large :is(img, canvas) {
			margin-top: -0.25rem;
		}
	}
</style>
