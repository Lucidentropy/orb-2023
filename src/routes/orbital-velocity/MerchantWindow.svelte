<script lang="ts">
	import {
		canWear,
		COSMETIC_IDS,
		COSMETIC_KINDS,
		COSMETICS,
		exhaustOf,
		onlyForYou,
		withWorn,
		type FancyExhaust
	} from '$lib/data/orbitalVelocity/cosmetics';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { PICTURES } from '$lib/data/orbitalVelocity/pictures';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type {
		CosmeticId,
		CosmeticKind,
		LinearColor,
		PilotCosmetics,
		PilotHelmet,
		ShipClassId
	} from '$lib/types/orbitalVelocity';
	import Credits from './ui/Credits.svelte';
	import Curiosity from './ui/Curiosity.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import PilotShot from './ui/PilotShot.svelte';
	import ShowStage from './ui/ShowStage.svelte';
	import { isCalm } from './graphics';
	import { NAME_TOKENS } from './names';
	import { wheelFactor } from './zoom';

	export interface ShownEngine {
		x: number;
		y: number;
		backX: number;
		backY: number;
		radius: number;
	}

	interface Props {
		name: string;
		ship: string;
		helmet: PilotHelmet;
		cosmetics: PilotCosmetics;
		credits: number;
		freeShops: boolean;
		refused: string;
		flown: ShipClassId;
		picture: (
			ctx: CanvasRenderingContext2D,
			size: number,
			angle: number,
			tilt: number,
			worn: CosmeticId[]
		) => ShownEngine[];
		onbuy: (id: CosmeticId) => void;
		onwear: (id: CosmeticId, on: boolean) => void;
		onclose: () => void;
	}

	let {
		name,
		ship,
		helmet,
		cosmetics,
		credits,
		freeShops,
		refused,
		flown,
		picture,
		onbuy,
		onwear,
		onclose
	}: Props = $props();

	const KINDS = Object.keys(COSMETIC_KINDS) as CosmeticKind[];
	const FLAME = 1.5;
	const STEPS = 48;
	const GLOW = [
		[1.7, 0.16],
		[1.35, 0.2],
		[1, 0.35],
		[0.5, 0.7]
	];
	const PAPER = ['#ff4f9a', '#33c9ff', '#ffd23f', '#8f6bff', '#54e36b'];

	let picked = $state<CosmeticId>('rainbow-exhaust');
	let bought = $state<CosmeticId | null>(null);
	let closer = $state(1);
	let origin = $state('50% 50%');

	let item = $derived(COSMETICS[picked]);
	let owned = $derived(cosmetics.owned.includes(picked));
	let on = $derived(cosmetics.worn.includes(picked));
	let poor = $derived(!freeShops && credits < item.price);
	let shown = $derived(canWear(picked) ? withWorn(cosmetics.worn, picked, true) : cosmetics.worn);

	let words = $derived.by(() => {
		if (bought === picked && owned) return 'Sold! No refunds, no exchanges, no regrets.';
		if (owned) return 'Ah, you have taste. I sold you that one myself.';
		if (poor) return 'Look all you like. Looking is the only thing here that’s free.';
		return 'Yes, that’s the price. No, I didn’t slip a zero.';
	});

	function pick(id: CosmeticId) {
		picked = id;
		closer = 1;
	}

	function buy() {
		bought = picked;
		onbuy(picked);
	}

	function drawShip(ctx: CanvasRenderingContext2D, size: number, angle: number, tilt: number) {
		const engines = picture(ctx, size, angle, tilt, shown);
		const exhaust = exhaustOf(shown);
		if (exhaust) {
			ctx.save();
			for (const engine of engines) {
				ctx.globalCompositeOperation = engine.backY < 0 ? 'destination-over' : 'source-over';
				if (exhaust.flakes) drawFlakes(ctx, engine, exhaust.flakes);
				drawFlame(ctx, engine, exhaust);
			}
			ctx.restore();
		}
		if (picked === 'confetti-cannon') drawConfetti(ctx, size);
	}

	function drawFlame(
		ctx: CanvasRenderingContext2D,
		{ x, y, backX, backY, radius }: ShownEngine,
		exhaust: FancyExhaust
	) {
		const now = performance.now();
		const css = (value: number) => Math.round(255 * Math.min(1, value) ** 0.4545);
		const strength = exhaust.flakes ? 0.35 : 1;
		for (const [share, light] of GLOW) {
			for (let i = 0; i < STEPS; i++) {
				const age = i / STEPS;
				const [r, g, b] = exhaust.color(now - age * 1500).map(css);
				const wide = radius * 1.3 * (1 + (exhaust.endWidth - 1) * age);
				const [from, to] = [age * FLAME, (age + 1.02 / STEPS) * FLAME];
				ctx.strokeStyle = `rgb(${r} ${g} ${b} / ${light * strength * (1 - age) ** 0.8})`;
				ctx.lineWidth = Math.max(1, wide * share * 2);
				ctx.beginPath();
				ctx.moveTo(x + backX * from, y + backY * from);
				ctx.lineTo(x + backX * to, y + backY * to);
				ctx.stroke();
			}
		}
	}

	function drawFlakes(
		ctx: CanvasRenderingContext2D,
		{ x, y, backX, backY, radius }: ShownEngine,
		colors: LinearColor[]
	) {
		const time = isCalm() ? 1 : performance.now() / 1000;
		const long = Math.hypot(backX, backY) || 1;
		const [sideX, sideY] = [-backY / long, backX / long];
		for (let i = 0; i < 300; i++) {
			const [a, b] = [(i * 0.618034) % 1, (i * 0.754878) % 1];
			const age = (time * (0.35 + b * 0.3) + a) % 1;
			const off = (((i * 0.569841) % 1) - 0.5) * 2 * radius * (0.9 + age * 3.2);
			const glint = (0.5 + 0.5 * Math.sin(time * (9 + b * 9) + i * 2.4)) ** 4;
			const [r, g, blue] = colors[i % colors.length].map((value) => 255 * value ** 0.4545);
			const across = Math.max(0.7, radius * 0.09) * (0.6 + glint);
			ctx.globalAlpha = (0.3 + 0.7 * glint) * (1 - age) ** 0.6;
			ctx.fillStyle = `rgb(${r} ${g} ${blue})`;
			ctx.save();
			ctx.translate(x + backX * age * FLAME + sideX * off, y + backY * age * FLAME + sideY * off);
			ctx.rotate(i + time * 2);
			ctx.fillRect(-across, -across * 0.6, across * 2, across * 1.2);
			ctx.restore();
		}
		ctx.globalAlpha = 1;
	}

	function drawConfetti(ctx: CanvasRenderingContext2D, size: number) {
		const time = isCalm() ? 0.9 : (performance.now() / 1000) % 3.2;
		const unit = size / 320;
		for (let i = 0; i < 110; i++) {
			const [a, b] = [(i * 2.39996) % (Math.PI * 2), ((i * 37) % 100) / 100];
			const out = (40 + b * 150) * (1 - Math.exp(-time * 2.6));
			ctx.save();
			ctx.translate(
				size / 2 + (Math.cos(a) * out + Math.sin(time * 2 + i) * 5) * unit,
				size / 2 + Math.sin(a) * out * unit
			);
			ctx.scale(unit, unit);
			ctx.rotate(time * (2 + b * 4) + i);
			ctx.globalAlpha = Math.max(0, Math.min(1, 3.1 - time));
			ctx.fillStyle = PAPER[i % PAPER.length];
			ctx.fillRect(-3, -1.5 * Math.abs(Math.cos(time * 5 + i)), 6, 3.5);
			ctx.restore();
		}
	}

	function lookCloser(event: WheelEvent & { currentTarget: HTMLElement }) {
		event.preventDefault();
		const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
		if (closer === 1)
			origin = `${((event.clientX - left) / width) * 100}% ${((event.clientY - top) / height) * 100}%`;
		closer = Math.max(1, Math.min(4, closer * wheelFactor(event)));
	}
</script>

<GameWindow
	title={name}
	titleColor={NAME_TOKENS.captain}
	kicker="Travelling merchant · {ship}"
	flying="calm"
	{onclose}
	{status}
	{actions}
>
	<div class="flex items-center gap-4">
		<PilotShot {helmet} class="w-24 shrink-0 sm:w-28" />
		<p
			class="m-0 border-l-2 border-orb-highlight pl-4 text-xl leading-snug text-white"
			role="status"
		>
			“{words}”
		</p>
	</div>
	<div class="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
		<div class="flex min-w-0 flex-col gap-4 max-md:order-last">
			{#each KINDS as kind (kind)}
				<section class="m-0 flex flex-col gap-1.5">
					<h3 class="game-heading">{COSMETIC_KINDS[kind]}</h3>
					{#each COSMETIC_IDS.filter((id) => COSMETICS[id].kind === kind) as id (id)}
						{@const { name, price } = COSMETICS[id]}
						<button class="game-tile" aria-pressed={id === picked} onclick={() => pick(id)}>
							<span class="min-w-0 flex-1 text-lg leading-tight text-white">{name}</span>
							{#if cosmetics.worn.includes(id)}
								<span class="game-tag">On</span>
							{:else if cosmetics.owned.includes(id)}
								<span class="game-tag">Yours</span>
							{:else}
								<span class="shrink-0 tabular-nums">{formatCredits(price)}</span>
							{/if}
						</button>
					{/each}
				</section>
			{/each}
		</div>
		<div class="flex min-w-0 flex-col gap-3 self-start md:sticky md:top-0">
			{#if item.kind === 'keepsake'}
				<div
					class="game-well flex h-80 items-center justify-center overflow-hidden"
					title="Scroll to zoom"
					role="img"
					aria-label={item.name}
					onwheel={lookCloser}
				>
					<div style:transform="scale({closer})" style:transform-origin={origin}>
						<Curiosity id={picked} />
					</div>
				</div>
			{:else}
				<ShowStage
					id="fitting"
					label="Your ship with the {item.name.toLowerCase()}, turning"
					length={SHIPS[flown].stats.length}
					reach={PICTURES.ships[flown]?.stand}
					draw={drawShip}
					space
					zooms
					class="h-80"
				/>
			{/if}
			<div class="flex items-baseline justify-between gap-3">
				<h3 class="game-title game-title-small m-0">{item.name}</h3>
				{#if owned}<span class="game-tag">{on ? 'On' : 'Yours'}</span>{/if}
			</div>
			<p class="m-0 text-orb-highlight">{item.about}</p>
			{#if onlyForYou(picked)}
				<p class="m-0 text-sm text-orb-muted">
					Works on every ship you fly, and only you see it. You can turn it on or off from the Ship
					page of your status (C).
				</p>
			{:else if canWear(picked)}
				<p class="m-0 text-sm text-orb-muted">
					Goes on every ship you fly, and other pilots see it. You can take it off or put it back on
					from the Ship page of your status (C).
				</p>
			{/if}
			{#if refused}<p class="game-error m-0" role="status">{refused}</p>{/if}
		</div>
	</div>
</GameWindow>

{#snippet status()}
	You have <span class="text-white"><Credits /></span>
{/snippet}

{#snippet actions()}
	{#if !owned}
		<button class="game-btn-primary" disabled={poor} onclick={buy}
			>{poor
				? `You’re ${formatCredits(item.price - credits)} short`
				: `Buy · ${formatCredits(item.price)}`}</button
		>
	{:else if canWear(picked)}
		<button class="game-btn-primary" onclick={() => onwear(picked, !on)}>
			{onlyForYou(picked) ? (on ? 'Turn it off' : 'Turn it on') : on ? 'Take it off' : 'Put it on'}
		</button>
	{/if}
{/snippet}
