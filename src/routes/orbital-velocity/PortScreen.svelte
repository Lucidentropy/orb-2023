<script module lang="ts">
	export type PortView = 'port' | 'shipyard' | 'outfitter' | 'ammo' | 'trade' | 'missions' | 'bar';
</script>

<script lang="ts">
	import { magazinesOf, rearmOf, type AmmoId } from '$lib/data/orbitalVelocity/ammo';
	import { barAt } from '$lib/data/orbitalVelocity/bars';
	import { formatCredits, marketOf } from '$lib/data/orbitalVelocity/goods';
	import { cantTake, cargoSpaceOf, heldTons } from '$lib/data/orbitalVelocity/missions';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type {
		EscortOffer,
		SavedEscort,
		GoodId,
		MarketPrice,
		MissionNews,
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
	import Hires from './Hires.svelte';
	import MissionOfferCard from './MissionOfferCard.svelte';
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
		/** This port's prices, its mission board and the work people in its bar have, or null until the server has sent them. */
		market: { prices: MarketPrice[]; offers: MissionOffer[]; bar: MissionOffer[] } | null;
		/** What happened to the pilot's missions on landing here, and since. */
		news: MissionNews | null;
		/** Why the last trade or mission didn't go through. */
		refused: string;
		onview: (view: PortView) => void;
		onswap: (id: ShipClassId) => void;
		onfit: (fit: ShipFit) => void;
		ontrade: (good: GoodId, tons: number) => void;
		onaccept: (id: string) => void;
		onrefuse: (id: string) => void;
		onabandon: (id: string) => void;
		onrearm: (ammo: AmmoId | null) => void;
		/** The pilots for hire in this port's bar, or null until the server has sent them. */
		hires: EscortOffer[] | null;
		/** The ships that fly with the pilot. */
		escorts: SavedEscort[];
		onhire: (id: string, keep: boolean) => void;
		ondismiss: (id: string) => void;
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
		news,
		refused,
		onview,
		onswap,
		onfit,
		ontrade,
		onaccept,
		onrefuse,
		onabandon,
		onrearm,
		hires,
		escorts,
		onhire,
		ondismiss,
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
			note: offers ? `${offers} on the board` : 'The mission board',
			view: 'missions'
		});
		const people = market?.bar.length;
		open.push({
			label: 'Bar',
			note: people ? `${bar.name} · Someone wants a word` : bar.name,
			view: 'bar'
		});
		return open;
	});

	/** The person in the bar the pilot is talking to. */
	let talkingTo = $state<string | null>(null);
	let patron = $derived(market?.bar.find(({ id }) => id === talkingTo) ?? null);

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
		<Missions offers={market?.offers ?? null} {pilot} {onaccept} {onabandon} />
	{:else if view === 'bar'}
		<div class="flex flex-col gap-4">
			<p class="m-0 max-w-prose text-orb-highlight">{bar.description}</p>
			{#if !market}
				<p class="m-0 text-orb-muted">Looking around the room.</p>
			{:else if !market.bar.length}
				<p class="m-0 text-orb-muted">Nobody here is looking for a pilot right now.</p>
			{:else if patron}
				<div class="flex flex-col gap-3 border-t border-border-faint pt-4">
					{#if patron.giver}
						<p class="m-0 text-orb-muted">
							<span class="text-white">{patron.giver.name}.</span>
							{patron.giver.look}
						</p>
					{/if}
					<MissionOfferCard
						offer={patron}
						day={holdings.day}
						why={cantTake(pilot, patron)}
						onaccept={() => onaccept(patron.id)}
						ondecline={() => onrefuse(patron.id)}
					/>
					{#if market.bar.length > 1}
						<button class="game-btn-secondary game-btn-small" onclick={() => (talkingTo = null)}>
							Back to the room
						</button>
					{/if}
				</div>
			{:else}
				<ul class="m-0 flex max-w-prose list-none flex-col gap-1.5 p-0" aria-label="People with work">
					{#each market.bar as offer (offer.id)}
						<li class="m-0">
							<button class="game-tile" onclick={() => (talkingTo = offer.id)}>
								<span>
									<span class="game-text block text-lg leading-tight text-white">
										{offer.giver?.name ?? 'Someone at the bar'}
									</span>
									<span class="text-orb-muted">{offer.giver?.look ?? 'They wave you over.'}</span>
								</span>
							</button>
						</li>
					{/each}
				</ul>
			{/if}
			<Hires pilots={hires} {escorts} credits={holdings.credits} {preview} {onhire} {ondismiss} />
		</div>
	{:else}
		{#if news && (news.done.length || news.failed.length || news.notes.length)}
			<ul class="m-0 mb-4 flex list-none flex-col gap-1.5 p-0" aria-label="Missions">
				{#each news.done as mission (mission.id)}
					<li class="game-item game-item-on m-0">
						<span class="game-text block text-lg text-white">
							{mission.title} · {formatCredits(mission.pay)}
						</span>
						<span class="text-orb-highlight">{mission.done}</span>
					</li>
				{/each}
				{#each news.notes as note (note)}
					<li class="game-item m-0 text-orb-highlight">{note}</li>
				{/each}
				{#each news.failed as mission (mission.id)}
					<li class="game-error m-0">
						Too late for “{mission.title}”. {mission.failed ?? 'Nobody pays for this one.'}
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
