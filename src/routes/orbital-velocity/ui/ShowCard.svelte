<script lang="ts">
	import type { Snippet } from 'svelte';

	/** Size of a drawn picture, in CSS pixels. */
	const PICTURE = { usual: 64, large: 144 };

	interface Props {
		name: string;
		/** Whether it's the one being looked at. Left out for a card that opens something instead. */
		picked?: boolean;
		onpick: () => void;
		/** Draws the item in a square canvas `size` CSS pixels wide. */
		picture?: (ctx: CanvasRenderingContext2D, size: number) => void;
		/** The address of a ready-made picture. */
		image?: string;
		/** Draws the item instead of `picture` or `image`. */
		art?: Snippet;
		/** The line under the name, such as a price. */
		note: Snippet;
		/** A few words over the picture, such as a class. */
		tag?: string;
		/** Writes those words in big, faint capitals across a large card, behind its picture. */
		backdropTag?: boolean;
		/** Whether only admins see the item, which turns those words orange. */
		adminTag?: boolean;
		/** What the pilot has to do with it, in a small tag over a large card's name, such as Docked. `lit` fills the tag in. */
		status?: { label: string; lit?: boolean };
		/** Its tier, for a large card's top right corner. */
		tier?: number;
		/** One or two letters in the bottom right corner, such as a size class. */
		corner?: string;
		/** A number in a filled square in the top right corner, and what it says in words. Nothing for 0. */
		badge?: { count: number; label: string };
		/** Gives the picture most of the card, and lets the name overlap it a little. */
		large?: boolean;
		/** Sets the name in bigger, bolder letters, and the line under it in a font to match. */
		headings?: boolean;
		/** Leaves out its frame. */
		frameless?: boolean;
		/** A low tile instead, with a small picture beside the name. */
		compact?: boolean;
		ondown?: (event: PointerEvent) => void;
		onmenu?: (event: MouseEvent) => void;
	}

	let {
		name,
		picked,
		onpick,
		picture,
		image,
		art,
		note,
		tag,
		backdropTag = false,
		adminTag = false,
		status,
		tier,
		corner,
		badge,
		large = false,
		headings = false,
		frameless = false,
		compact = false,
		ondown,
		onmenu
	}: Props = $props();

	const shape = $derived(
		compact
			? 'size-9 shrink-0'
			: ['mx-auto', large ? [badge ? '-mt-5' : '-mt-2', '-mb-10 aspect-square w-full'] : 'size-16']
	);

	/** Draws the item the first time it scrolls into view. */
	function drawn(canvas: HTMLCanvasElement) {
		const watcher = new IntersectionObserver((entries) => {
			if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
			watcher.disconnect();
			const size = large ? PICTURE.large : PICTURE.usual;
			const dpr = window.devicePixelRatio || 1;
			canvas.width = canvas.height = Math.round(size * dpr);
			const ctx = canvas.getContext('2d')!;
			ctx.scale(dpr, dpr);
			picture?.(ctx, size);
		});
		watcher.observe(canvas);
		return () => watcher.disconnect();
	}
</script>

<button
	class={[
		'game-tile',
		compact ? 'low' : 'game-card',
		large && 'large',
		headings && 'scales',
		frameless && !picked && 'frameless'
	]}
	title={corner ? `Size ${corner}` : undefined}
	aria-pressed={picked}
	onclick={onpick}
	onpointerdown={ondown}
	oncontextmenu={onmenu}
>
	{#if tag && large && backdropTag}
		<span class={['backdrop', adminTag && 'admin']}>{tag}</span>
	{:else if tag && !compact}
		<span class={['block text-xs text-orb-muted', large && 'absolute top-1.5 left-2 z-10']}
			>{tag}</span
		>
	{/if}
	{#if large && tier}
		<span class="tier" style:--tier="var(--game-tier-{tier})">
			<span aria-hidden="true">T{tier}</span>
			<span class="sr-only">Tier {tier}</span>
		</span>
	{/if}
	{#if badge?.count}
		<span class="badge" title={badge.label}>
			<span aria-hidden="true">{badge.count}</span>
			<span class="sr-only">{badge.label}</span>
		</span>
	{/if}
	{#if art}
		<span class={['art block', shape]}>{@render art()}</span>
	{:else if image}
		<img class={['art block', shape]} src={image} alt="" loading="lazy" draggable="false" />
	{:else}
		<canvas class={['art block', shape]} aria-hidden="true" {@attach drawn}></canvas>
	{/if}
	<span class={['min-w-0', large && 'over relative', compact && 'flex-1']}>
		{#if large && status}
			<span class={['status', status.lit && 'lit']}>{status.label}</span>
		{/if}
		<span
			class={[
				headings && 'heading',
				'game-text block truncate leading-tight text-white',
				compact && badge?.count && 'pr-6'
			]}>{name}</span
		>
		<span class={['block truncate text-sm text-orb-muted', headings && 'figures', corner && 'pr-6']}
			>{@render note()}</span
		>
	</span>
	{#if corner}
		<span class="corner" aria-hidden="true">{corner}</span>
	{/if}
</button>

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
		font-size: max(1.0625rem, 11.9cqi);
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

	/* The words grow with a card that's wider than those in a `ShowRail`. */
	.scales {
		container-type: inline-size;
	}

	.heading {
		font-family: 'Saira Extra Condensed', var(--font-display);
		font-size: max(1.3125rem, 14.7cqi);
		font-weight: 700;
		letter-spacing: 0.02em;
		line-height: max(1.375rem, 1.0476em);
	}

	.figures {
		font-family: 'Rajdhani', var(--font-display);
		font-size: max(1rem, 11.2cqi);
		font-weight: 600;
		line-height: max(1.125rem, 1.125em);
	}

	.backdrop {
		position: absolute;
		inset: 0.375rem 0 auto;
		font-family: 'Saira Extra Condensed', var(--font-display);
		font-size: max(1.875rem, 21cqi);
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

	.backdrop.admin {
		color: var(--game-admin);
		opacity: 0.34;
	}

	[aria-pressed='true'] .backdrop.admin {
		color: color-mix(in srgb, var(--game-admin) 45%, #7a2e00) !important;
		opacity: 0.6;
	}

	.status {
		position: absolute;
		bottom: calc(100% + 0.125rem);
		left: 0;
		border: 1px solid var(--orb-highlight);
		background: var(--orb-bg-deep);
		padding: 0.125rem 0.375rem;
		color: var(--orb-highlight);
		font-family: 'Rajdhani', var(--font-display);
		font-size: max(0.875rem, 9.8cqi);
		font-weight: 700;
		letter-spacing: 0.04em;
		line-height: 1;
		text-shadow: none;
		text-transform: uppercase;
		-webkit-text-stroke: 0;
	}

	.status.lit {
		background: var(--game-solid);
		color: var(--game-solid-ink);
	}

	[aria-pressed='true'] .status {
		border-color: var(--game-solid-ink);
		background: none;
	}

	[aria-pressed='true'] .status.lit {
		background: var(--game-solid-ink);
		color: white !important;
	}

	.large > :is(img, canvas) {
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

	.frameless.frameless.frameless {
		border-color: transparent !important;
		background: none !important;
	}

	/* A glow in place of the fill that slides into other tiles. */
	.frameless.frameless.frameless.frameless::before {
		inset: 0;
		width: auto;
		background: radial-gradient(closest-side, var(--game-lit-strong), transparent);
		opacity: 0;
		transform: none;
		transition: opacity var(--game-ease);
	}

	.frameless.frameless.frameless.frameless:is(:hover, :focus-visible)::before {
		opacity: 1;
	}

	.frameless.frameless.frameless:focus-visible {
		outline: 1px solid var(--orb-highlight);
	}

	.frameless .heading {
		text-wrap: balance;
		white-space: normal;
	}

	.frameless > .corner {
		padding-bottom: 0.5625rem;
		background: none;
	}

	.frameless > .art {
		transition: scale var(--game-ease);
	}

	.frameless:is(:hover, :focus-visible) > .art {
		scale: 1.05;
	}

	.frameless > .backdrop {
		transition: opacity var(--game-ease);
	}

	.frameless:is(:hover, :focus-visible) > .backdrop {
		opacity: 0.42;
	}

	@media (prefers-reduced-motion: reduce) {
		.frameless.frameless.frameless.frameless::before,
		.frameless > :is(.art, .backdrop) {
			transition: none;
		}

		.frameless:is(:hover, :focus-visible) > .art {
			scale: none;
		}
	}

	@media (height < 50rem) {
		.backdrop {
			font-size: max(1.375rem, 19.9cqi);
		}

		.heading {
			font-size: max(1.125rem, 14.7cqi);
		}

		.large > :is(img, canvas) {
			margin-top: -0.25rem;
		}
	}
</style>
