<script lang="ts" module>
	import type { MissionOffer, SystemObject } from '$lib/types/orbitalVelocity';

	/** Something to say to whoever answered, or to do aboard a ship. */
	export interface HailOption {
		label: string;
		/** What it does, for the tooltip. */
		title?: string;
		action: () => void;
	}

	/** A ship or a port that answered. */
	export interface Hail {
		id: string;
		name: string;
		/** Its class and who it flies for. */
		detail: string;
		text: string;
		/** What came of the last thing the pilot tried, or what's aboard. */
		note?: string;
		options?: HailOption[];
		/** The port, when it's one that answered. */
		port?: SystemObject;
		/** What the button that closes it says, if not Close channel. */
		leave?: string;
		/** The chance of taking the ship as an escort, 0 to 1, while that can be tried. */
		capture?: number;
		/** A mission the ship has for the pilot, once the server has said so. */
		offer?: MissionOffer;
	}
</script>

<script lang="ts">
	import MissionOfferCard from './MissionOfferCard.svelte';
	import GameWindow from './ui/GameWindow.svelte';

	interface Props {
		hail: Hail;
		day: number;
		/** Why the pilot can't take the mission on offer, if they can't. */
		why: string | null;
		/** Draws the ship on a square canvas this many CSS pixels wide. */
		picture: (ctx: CanvasRenderingContext2D, size: number) => void;
		onaccept: (id: string) => void;
		ondecline: (id: string) => void;
		/** Tries to take the boarded ship. */
		oncapture: () => void;
		onclose: () => void;
	}

	let { hail, day, why, picture, onaccept, ondecline, oncapture, onclose }: Props = $props();

	const SIZE = 120;

	function draw(canvas: HTMLCanvasElement) {
		const dpr = window.devicePixelRatio || 1;
		canvas.width = canvas.height = Math.round(SIZE * dpr);
		const ctx = canvas.getContext('2d')!;
		ctx.scale(dpr, dpr);
		picture(ctx, SIZE);
	}
</script>

<GameWindow title={hail.name} kicker={hail.detail} size={hail.offer ? 'wide' : 'normal'} {onclose}>
	<div class="flex flex-col gap-4">
		<div class="flex items-center gap-4">
			<canvas class="game-well size-30 shrink-0" aria-hidden="true" {@attach draw}></canvas>
			<div class="flex flex-col gap-2" role="status">
				<p class="m-0 text-xl text-white">“{hail.text}”</p>
				{#if hail.note}
					<p class="m-0 text-orb-muted">{hail.note}</p>
				{/if}
			</div>
		</div>
		{#if hail.offer}
			{@const offer = hail.offer}
			<div class="border-t border-border-faint pt-4">
				<MissionOfferCard
					{offer}
					{day}
					{why}
					onaccept={() => onaccept(offer.id)}
					ondecline={() => ondecline(offer.id)}
				/>
			</div>
		{/if}
	</div>
	{#snippet actions()}
		{#each hail.options ?? [] as option (option.label)}
			<button class="game-btn-primary" title={option.title} onclick={option.action}>
				{option.label}
			</button>
		{/each}
		{#if hail.capture !== undefined}
			<button
				class="game-btn-primary"
				title="If it works, the ship flies with you as an escort. If it doesn't, its crew won't let you try again."
				onclick={oncapture}
			>
				Try to capture it · {Math.round(hail.capture * 100)}%
			</button>
		{/if}
		<button
			class="game-btn-secondary"
			onclick={onclose}
			{@attach (node) => node.focus({ preventScroll: true })}
			>{hail.leave ?? 'Close channel'}</button
		>
	{/snippet}
</GameWindow>
