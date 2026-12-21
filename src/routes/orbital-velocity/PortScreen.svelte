<script module lang="ts">
	export type PortView = 'port' | 'shipyard' | 'outfitter';
</script>

<script lang="ts">
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type {
		SavedShip,
		ShipClass,
		ShipClassId,
		ShipFit,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import GameWindow from './ui/GameWindow.svelte';
	import Outfitter from './Outfitter.svelte';
	import Shipyard from './Shipyard.svelte';

	/** How long things take to fade in the first time they're drawn, in ms. */
	const SETTLED = 1000;
	const TITLES: Record<Exclude<PortView, 'port'>, string> = {
		shipyard: 'Shipyard',
		outfitter: 'Outfitter'
	};

	interface Props {
		port: SystemObject;
		system: string;
		ship: SavedShip;
		view: PortView;
		/** Whether the system has loaded, so there's something to make a picture of. */
		ready: boolean;
		/** A tool's sidebar is open. */
		aside: boolean;
		portrait: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
		preview: (ctx: CanvasRenderingContext2D, ship: ShipClass, size: number) => void;
		diagram: (ctx: CanvasRenderingContext2D, size: number) => [number, number][];
		onview: (view: PortView) => void;
		onswap: (id: ShipClassId) => void;
		onfit: (fit: ShipFit) => void;
		onleave: () => void;
	}

	let {
		port,
		system,
		ship,
		view,
		ready,
		aside,
		portrait,
		preview,
		diagram,
		onview,
		onswap,
		onfit,
		onleave
	}: Props = $props();

	interface Service {
		label: string;
		note: string;
		/** Null for places that aren't in the game yet. */
		view: PortView | null;
	}

	let services = $derived.by(() => {
		const open: Service[] = [];
		if (port.shipyard)
			open.push({ label: 'Shipyard', note: 'Look at ships, and swap yours', view: 'shipyard' });
		if (port.outfitter)
			open.push({ label: 'Outfitter', note: 'Weapons and equipment', view: 'outfitter' });
		return [
			...open,
			{ label: 'Trade', note: 'Not open yet', view: null },
			{ label: 'Missions', note: 'Not open yet', view: null }
		];
	});

	function picture(canvas: HTMLCanvasElement) {
		const draw = () => {
			const dpr = window.devicePixelRatio || 1;
			const { clientWidth: w, clientHeight: h } = canvas;
			if (!w || !h) return;
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			const ctx = canvas.getContext('2d')!;
			ctx.scale(dpr, dpr);
			portrait(ctx, w, h);
		};
		draw();
		const timer = setTimeout(draw, SETTLED);
		return () => clearTimeout(timer);
	}
</script>

<GameWindow
	title={view === 'port' ? port.name : TITLES[view]}
	kicker={view === 'port' ? `${system} system` : port.name}
	size="wide"
	{aside}
>
	{#if view === 'shipyard'}
		<Shipyard current={ship.shipClass} {preview} {onswap} />
	{:else if view === 'outfitter'}
		<Outfitter {ship} {diagram} {onfit} />
	{:else}
		<div class="grid gap-4 md:grid-cols-[1fr_17rem]">
			<div class="flex flex-col gap-3">
				<div class="game-well aspect-[5/2]">
					{#if ready}
						<canvas class="size-full" aria-hidden="true" {@attach picture}></canvas>
					{/if}
				</div>
				<p class="m-0 text-orb-highlight">{port.description}</p>
			</div>
			<div class="flex flex-col gap-1.5">
				<h3 class="game-heading mb-1">Services</h3>
				{#each services as { label, note, view: opens } (label)}
					<button class="game-tile" disabled={!opens} onclick={() => opens && onview(opens)}>
						<span>
							<span class="game-text block text-xl leading-tight text-white">{label}</span>
							<span class="text-orb-muted">{note}</span>
						</span>
					</button>
				{/each}
			</div>
		</div>
	{/if}
	{#snippet status()}
		Your {SHIPS[ship.shipClass].name.toLowerCase()} gets patched up while you're here.
	{/snippet}
	{#snippet actions()}
		{#if view !== 'port'}
			<button class="game-btn-secondary" onclick={() => onview('port')}>Back to port</button>
		{/if}
		<button class="game-btn-primary" onclick={onleave}>
			{port.kind === 'station' ? 'Undock' : 'Take off'}
			<kbd class="game-key">L</kbd>
		</button>
	{/snippet}
</GameWindow>
