<script module lang="ts">
	export type PortView = 'port' | 'shipyard' | 'outfitter' | 'ammo' | 'trade' | 'missions' | 'bar';
</script>

<script lang="ts">
	import { magazinesOf, rearmOf, type AmmoId } from '$lib/data/orbitalVelocity/ammo';
	import { barAt } from '$lib/data/orbitalVelocity/bars';
	import { formatCredits, GOODS, marketOf } from '$lib/data/orbitalVelocity/goods';
	import { cargoSpaceOf, heldTons } from '$lib/data/orbitalVelocity/missions';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type {
		GoodId,
		MarketPrice,
		Mission,
		MissionOffer,
		PilotHoldings,
		SavedShip,
		ShipClass,
		ShipClassId,
		ShipFit,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import Ammunition from './Ammunition.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import Missions from './Missions.svelte';
	import Outfitter from './Outfitter.svelte';
	import Shipyard from './Shipyard.svelte';
	import Trade from './Trade.svelte';

	/** How long things take to fade in the first time they're drawn, in ms. */
	const SETTLED = 1000;
	const TITLES: Record<Exclude<PortView, 'port' | 'bar'>, string> = {
		shipyard: 'Shipyard',
		outfitter: 'Outfitter',
		ammo: 'Ammunition',
		trade: 'Trade',
		missions: 'Missions'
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
		holdings: PilotHoldings;
		/** This port's prices and mission board, or null until the server has sent them. */
		market: { prices: MarketPrice[]; offers: MissionOffer[] } | null;
		/** Missions finished, or failed, on landing here. */
		delivered: { done: Mission[]; late: Mission[] } | null;
		/** Why the last trade or mission didn't go through. */
		refused: string;
		serverNow: () => number;
		onview: (view: PortView) => void;
		onswap: (id: ShipClassId) => void;
		onfit: (fit: ShipFit) => void;
		ontrade: (good: GoodId, tons: number) => void;
		onaccept: (id: string) => void;
		onabandon: (id: string) => void;
		onrearm: (ammo: AmmoId | null) => void;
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
		holdings,
		market,
		delivered,
		refused,
		serverNow,
		onview,
		onswap,
		onfit,
		ontrade,
		onaccept,
		onabandon,
		onrearm,
		onleave
	}: Props = $props();

	let bar = $derived(barAt(port));
	let pilot = $derived({ ship, ...holdings });
	let space = $derived(cargoSpaceOf(pilot));
	let held = $derived(heldTons(pilot));

	interface Service {
		label: string;
		note: string;
		view: PortView;
	}

	let services = $derived.by(() => {
		const open: Service[] = [];
		if (port.shipyard)
			open.push({ label: 'Shipyard', note: 'Look at ships, and swap yours', view: 'shipyard' });
		if (port.outfitter)
			open.push({ label: 'Outfitter', note: 'Weapons and equipment', view: 'outfitter' });
		if (magazinesOf(ship).length) {
			const cost = rearmOf(ship).cost;
			open.push({
				label: 'Ammunition',
				note: cost ? `Fill up for ${formatCredits(cost)}` : 'Every magazine is full',
				view: 'ammo'
			});
		}
		if (Object.keys(marketOf(port)).length)
			open.push({ label: 'Trade', note: 'Buy and sell goods', view: 'trade' });
		const offers = market?.offers.length;
		open.push({
			label: 'Missions',
			note: offers
				? `${offers} ${offers === 1 ? 'delivery' : 'deliveries'} on offer`
				: 'Deliveries',
			view: 'missions'
		});
		open.push({ label: 'Bar', note: bar.name, view: 'bar' });
		return open;
	});

	const cargoOf = ({ tons, good }: Mission) => `${tons} t of ${GOODS[good].name.toLowerCase()}`;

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
	title={view === 'port' ? port.name : view === 'bar' ? bar.name : TITLES[view]}
	kicker={view === 'port' ? `${system} system` : port.name}
	size="wide"
	{aside}
>
	{#if view === 'shipyard'}
		<Shipyard current={ship.shipClass} {preview} {onswap} />
	{:else if view === 'outfitter'}
		<Outfitter {ship} {diagram} {onfit} />
	{:else if view === 'ammo'}
		<div class="max-w-2xl">
			<Ammunition {ship} credits={holdings.credits} landed {onrearm} />
		</div>
	{:else if view === 'trade'}
		<Trade prices={market?.prices ?? null} {holdings} free={space - held} {ontrade} />
	{:else if view === 'missions'}
		<Missions offers={market?.offers ?? null} {pilot} {serverNow} {onaccept} {onabandon} />
	{:else if view === 'bar'}
		<p class="m-0 max-w-prose text-orb-highlight">{bar.description}</p>
	{:else}
		{#if delivered && (delivered.done.length || delivered.late.length)}
			<ul class="m-0 mb-4 flex list-none flex-col gap-1.5 p-0" aria-label="Missions">
				{#each delivered.done as mission (mission.id)}
					<li class="game-item game-item-on m-0">
						<span class="game-text block text-lg text-white">
							Delivered {cargoOf(mission)} · {formatCredits(mission.pay)}
						</span>
						<span class="text-orb-highlight">{mission.done}</span>
					</li>
				{/each}
				{#each delivered.late as mission (mission.id)}
					<li class="game-error m-0">
						Too late for "{mission.title}". The {cargoOf(mission)} was written off and nobody pays.
					</li>
				{/each}
			</ul>
		{/if}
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
					<button class="game-tile" onclick={() => onview(opens)}>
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
		{#if refused}
			<span class="text-(--orb-warning)">{refused}</span>
		{:else}
			<span class="tabular-nums"
				>{formatCredits(holdings.credits)} · {held} of {space} t in the hold</span
			>
			{#if view === 'port'}
				· Your {SHIPS[ship.shipClass].name.toLowerCase()} gets patched up while you're here.
			{/if}
		{/if}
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
