<script lang="ts">
	import {
		AMMO,
		rearmOf,
		roundPrice,
		suppliesOf,
		supplyLevel,
		type AmmoId
	} from '$lib/data/orbitalVelocity/ammo';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { hardpointsOf, mountName, OUTFITS, weaponsOn } from '$lib/data/orbitalVelocity/outfits';
	import { weaponPicture } from '$lib/data/orbitalVelocity/pictures';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import type { SavedShip } from '$lib/types/orbitalVelocity';
	import AmmoIcon from './ui/AmmoIcon.svelte';
	import Credits from './ui/Credits.svelte';

	interface Props {
		ship: SavedShip;
		credits: number;
		onrearm: (ammo: AmmoId | null) => void;
		/** Draws the ship from above in a square canvas, and returns where its hardpoints are, in the same order. */
		diagram: (ctx: CanvasRenderingContext2D, size: number) => [number, number][];
	}

	let { ship, credits, onrearm, diagram }: Props = $props();

	/** Size of the picture of the ship, in CSS pixels. */
	const SIZE = 272;
	/** The most rounds a rack draws. Past that, each one stands for several. */
	const RACK = 40;
	const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500];
	/** With this many kinds or fewer, each gets a bigger card. */
	const FEW = 2;

	const count = (amount: number) => amount.toLocaleString('en-US');

	let slots = $derived(
		hardpointsOf(ship.shipClass).flatMap(({ mount }, index) =>
			mount === 'secondary' ? [index] : []
		)
	);
	let kinds = $derived.by(() => {
		const fitted = weaponsOn(ship);
		return suppliesOf(ship).map((kind) => {
			const { index } = kind.magazines[0];
			const weapon = fitted.find((mounted) => mounted.index === index)!.weapon;
			const each = STEPS.find((step) => kind.most / step <= RACK) ?? Math.ceil(kind.most / RACK);
			return {
				...kind,
				cost: rearmOf(ship, kind.ammo).cost,
				picture: weaponPicture(weapon.id),
				tone: toHex(weapon.color),
				about: OUTFITS[ship.mounts[index]!].description,
				level: supplyLevel(kind.left, kind.most),
				each,
				racked: Math.ceil(kind.most / each),
				loaded: Math.ceil(kind.left / each)
			};
		});
	});
	let few = $derived(kinds.length <= FEW);
	/** The only kind there is gets the whole page, and is what Fill everything fills. */
	let solo = $derived(kinds.length === 1);
	let total = $derived(rearmOf(ship).cost);

	/** The weapons on the outside of the ship that take ammunition. */
	let pins = $derived(
		kinds.flatMap(({ ammo, magazines }) =>
			magazines
				.filter(({ index }) => !slots.includes(index))
				.map(({ index, left, most }) => ({ ammo, index, level: supplyLevel(left, most) }))
		)
	);
	let spots = $state.raw<[number, number][]>([]);
	/** The kind the mouse is on, which lights up its weapons on the ship. */
	let pointed = $state<AmmoId | null>(null);

	function picture(canvas: HTMLCanvasElement) {
		void ship;
		const dpr = window.devicePixelRatio || 1;
		canvas.width = canvas.height = Math.round(SIZE * dpr);
		const ctx = canvas.getContext('2d')!;
		ctx.scale(dpr, dpr);
		spots = diagram(ctx, SIZE);
	}

	const levelTone = (level: number) =>
		level === 0 ? 'text-(--orb-danger)' : level === 1 ? 'text-(--orb-warning)' : 'text-white';
</script>

{#if !kinds.length}
	<p class="game-empty">
		<span>Nothing on this ship needs ammunition.</span>
		<span>Its weapons fire on power, or carry more than a fight uses.</span>
	</p>
{:else}
	<div class="grid flex-1 gap-5 md:grid-cols-[17rem_minmax(0,1fr)]">
		<section class="flex flex-col gap-4 md:sticky md:top-0 md:self-start">
			<div class="bay game-well relative mx-auto max-md:hidden size-68 shrink-0">
				<canvas class="relative size-full" aria-hidden="true" {@attach picture}></canvas>
				{#each pins as { ammo, index, level } (index)}
					{#if spots[index]}
						<span
							class={[
								'pin absolute -translate-1/2 tabular-nums',
								levelTone(level),
								ammo === pointed && 'pin-on'
							]}
							style:left="{spots[index][0]}px"
							style:top="{spots[index][1]}px"
							aria-hidden="true">{index + 1}</span
						>
					{/if}
				{/each}
			</div>
			<div class="game-readout">
				<span class="game-label">Fill up the {SHIPS[ship.shipClass].name}</span>
				<span class="game-text text-3xl leading-none text-white tabular-nums">
					{total ? formatCredits(total) : 'All full'}
				</span>
				{#if total > credits}
					<span class="text-sm text-(--orb-warning)">
						You have <Credits />.
					</span>
				{/if}
			</div>
			<button
				class="game-btn-primary w-full"
				disabled={!total || total > credits}
				onclick={() => onrearm(null)}
			>
				Fill everything
			</button>
		</section>

		<ul class="m-0 flex min-w-0 list-none flex-col gap-3 p-0" aria-label="Ammunition">
			{#each kinds as { ammo, magazines, left, most, cost, picture: src, tone, about, level, each, racked, loaded } (ammo)}
				<li
					class={[
						'game-item kind m-0 flex flex-col gap-3',
						ammo === pointed && 'game-item-on',
						solo && 'flex-1'
					]}
					style:--tone={tone}
					onpointerenter={() => (pointed = ammo)}
					onpointerleave={() => (pointed = null)}
				>
					<div class="flex items-center gap-4">
						<div
							class={[
								'stand game-well shrink-0',
								solo ? 'size-24 sm:size-52' : few ? 'size-24 sm:size-32' : 'size-16 sm:size-20'
							]}
						>
							{#if src}
								<img {src} alt="" class="size-full object-contain" draggable="false" />
							{:else}
								<AmmoIcon shape={AMMO[ammo].shape} class="size-full p-4" />
							{/if}
						</div>
						<div class="flex min-w-0 flex-1 flex-col gap-1.5">
							<div class="flex flex-wrap items-end justify-between gap-x-4">
								<h3 class={few ? 'text-2xl! sm:text-3xl!' : 'text-xl!'}>{AMMO[ammo].name}</h3>
								<span
									class={[
										'game-text leading-none tabular-nums',
										few ? 'text-3xl sm:text-4xl' : 'text-2xl',
										levelTone(level)
									]}
								>
									{count(left)}<span class="ml-1.5 text-base text-orb-subtle">/ {count(most)}</span>
								</span>
							</div>
							{#if few}
								<p class="m-0 text-orb-highlight max-sm:hidden">{about}</p>
							{/if}
							<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
								<ul class="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
									{#each magazines as { index, left: has, most: holds } (index)}
										{@const slot = slots.indexOf(index)}
										<li class="m-0 flex items-center gap-2">
											<span
												class="game-key"
												title={slot < 0 ? 'Hardpoint' : 'The key that fires it'}
											>
												{slot < 0 ? index + 1 : `Key ${slot + 1}`}
											</span>
											{mountName(ship, index)}
											{#if magazines.length > 1}
												<span class={['tabular-nums', levelTone(supplyLevel(has, holds))]}>
													{has}/{holds}
												</span>
											{/if}
										</li>
									{/each}
								</ul>
								<p class="m-0 text-orb-muted">
									{formatCredits(roundPrice(ship.shipClass, ammo))} a round{each > 1
										? ` · the rack shows one for every ${each}`
										: ''}
								</p>
							</div>
						</div>
					</div>

					<div
						class={[
							'flex items-center gap-3 max-sm:flex-col max-sm:items-stretch',
							solo && 'flex-1'
						]}
					>
						<div class={['rack', few && 'rack-big', solo && 'rack-solo']} aria-hidden="true">
							{#each { length: racked }, at (at)}
								<span class={['round', at < loaded && 'round-in']} style:--at={at}>
									<AmmoIcon shape={AMMO[ammo].shape} class="round-icon" />
								</span>
							{/each}
						</div>
						{#if cost && !solo}
							<button
								class="game-btn-secondary shrink-0 sm:w-40"
								disabled={cost > credits}
								onclick={() => onrearm(ammo)}
							>
								Fill · {formatCredits(cost)}
							</button>
						{:else if !solo}
							<span class="game-label shrink-0 text-center sm:w-40">Full</span>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	</div>
{/if}

<style>
	.bay {
		background:
			radial-gradient(circle, var(--game-lit-strong), transparent 68%),
			repeating-linear-gradient(0deg, var(--orb-border-faint) 0 1px, transparent 1px 1.9rem),
			repeating-linear-gradient(90deg, var(--orb-border-faint) 0 1px, transparent 1px 1.9rem),
			var(--game-well);
	}

	.pin {
		display: flex;
		width: 1.5rem;
		height: 1.5rem;
		align-items: center;
		justify-content: center;
		border: 1px solid currentColor;
		background: var(--orb-bg-deep);
		font-size: 0.75rem;
	}

	.pin-on {
		border-color: white;
		background: var(--orb-highlight);
		color: black;
	}

	.stand {
		background: radial-gradient(
			circle,
			color-mix(in srgb, var(--tone) 30%, transparent),
			var(--game-well) 72%
		);
	}

	.rack {
		--round: 1.625rem;
		display: grid;
		min-width: 0;
		flex: 1;
		grid-template-columns: repeat(auto-fill, calc(var(--round) * 0.75));
		gap: 0.375rem 0.25rem;
		padding: 0.5rem;
		border-block: 1px solid var(--orb-border-faint);
		background: var(--game-scrim);
	}

	.rack-big {
		--round: 1.75rem;
	}

	.rack-solo {
		align-content: center;
		align-self: stretch;
	}

	@media (width >= 40rem) {
		.rack-solo {
			--round: 2.75rem;
		}
	}

	.round {
		display: flex;
		height: var(--round);
		justify-content: center;
		color: var(--orb-border-faint);
		transition: color 0.2s ease calc(var(--at) * 15ms);
	}

	.round > :global(.round-icon) {
		width: var(--round);
		height: 100%;
	}

	.round-in {
		color: color-mix(in srgb, var(--tone) 75%, white);
	}

	@media (prefers-reduced-motion: reduce) {
		.round {
			transition: none;
		}
	}
</style>
