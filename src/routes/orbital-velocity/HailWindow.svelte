<script lang="ts" module>
	/** A ship that answered. */
	export interface Hail {
		id: string;
		name: string;
		/** Its class and who it flies for. */
		detail: string;
		text: string;
		/** What the button that closes it says, if not Close channel. */
		leave?: string;
	}
</script>

<script lang="ts">
	import GameWindow from './ui/GameWindow.svelte';

	interface Props {
		hail: Hail;
		/** Draws the ship on a square canvas this many CSS pixels wide. */
		picture: (ctx: CanvasRenderingContext2D, size: number) => void;
		onclose: () => void;
	}

	let { hail, picture, onclose }: Props = $props();

	const SIZE = 120;

	function draw(canvas: HTMLCanvasElement) {
		const dpr = window.devicePixelRatio || 1;
		canvas.width = canvas.height = Math.round(SIZE * dpr);
		const ctx = canvas.getContext('2d')!;
		ctx.scale(dpr, dpr);
		picture(ctx, SIZE);
	}
</script>

<GameWindow title={hail.name} kicker={hail.detail} {onclose}>
	<div class="flex items-center gap-4">
		<canvas class="game-well size-30 shrink-0" aria-hidden="true" {@attach draw}></canvas>
		<p class="m-0 text-xl text-white" role="status">“{hail.text}”</p>
	</div>
	{#snippet actions()}
		<button
			class="game-btn-secondary"
			onclick={onclose}
			{@attach (node) => node.focus({ preventScroll: true })}
			>{hail.leave ?? 'Close channel'}</button
		>
	{/snippet}
</GameWindow>
