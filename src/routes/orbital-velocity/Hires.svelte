<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { escortHold, ESCORTS, escortWeapons } from '$lib/data/orbitalVelocity/hiredEscorts';
	import { OUTFITS } from '$lib/data/orbitalVelocity/outfits';
	import { shipPicture } from '$lib/data/orbitalVelocity/pictures';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import type { EscortOffer, ShipClass, ShipClassId } from '$lib/types/orbitalVelocity';
	import type { BarPalette } from '$lib/types/ovBars';
	import { hologram } from './barPatron';
	import { isCalm } from './graphics';
	import Gauges from './ui/Gauges.svelte';

	interface Props {
		/** The pilot looking for work. */
		offer: EscortOffer;
		/** How many ships fly with the pilot already. */
		wing: number;
		credits: number;
		palette: BarPalette;
		/** How many of the screen's pixels one of the hologram's is across. */
		pixel: number;
		onhire: (id: string, keep: boolean) => void;
	}

	let { offer, wing, credits, palette, pixel, onhire }: Props = $props();

	let ship = $derived(SHIPS[offer.shipClass]);
	let weapons = $derived(escortWeapons(offer));
	let picture = $derived(shipPicture(offer.shipClass, 'large'));
	let full = $derived(wing >= ESCORTS.most);
	let width = $state(0);
	let height = $state(0);

	const ordinary = Object.values(SHIPS).filter(({ special }) => !special);
	const most = (read: (ship: ShipClass) => number) => Math.max(...ordinary.map(read));
	const MOST = {
		shield: most(({ specs }) => specs.shield),
		hull: most(({ specs }) => specs.health),
		speed: most(({ stats }) => stats.maxSpeed),
		cargo: most(({ id }) => escortHold(id))
	};

	const gaugesOf = (id: ShipClassId) => {
		const { specs, stats } = SHIPS[id];
		return [
			{
				label: 'Shield',
				value: specs.shield,
				most: MOST.shield,
				tone: 'var(--game-shield)',
				scale: 'wide' as const
			},
			{
				label: 'Hull',
				value: specs.health,
				most: MOST.hull,
				tone: 'var(--game-hull)',
				scale: 'wide' as const
			},
			{ label: 'Top speed', value: stats.maxSpeed, most: MOST.speed, unit: ' m/s' },
			{
				label: 'Cargo',
				value: escortHold(id),
				most: MOST.cargo,
				unit: ' t',
				scale: 'wide' as const
			}
		];
	};

	const jumps = (count: number) => (count === 1 ? '1 jump' : `${count} jumps`);
</script>

<article class="hire flex min-h-0 flex-1 flex-col" style:--neon={palette.neon}>
	<div class="grid flex-1 gap-x-5 gap-y-4 md:min-h-0 md:grid-cols-[13rem_1fr_minmax(0,22rem)]">
		<div class="flex flex-col gap-2 max-md:order-1">
			<h4 class="game-title game-title-small">{offer.name}</h4>
			<p class="m-0 text-orb-highlight">{offer.about}</p>
			<p class="m-0 text-orb-muted">
				{ship.specs.cargo
					? 'Fights beside you, and their hold is added to yours.'
					: 'Fights beside you. Has no room for cargo.'}
			</p>
			{#if wing}
				<p class="m-0 text-orb-muted">
					{wing}
					{wing === 1 ? 'ship flies' : 'ships fly'} with you already, of {ESCORTS.most} at most.
				</p>
			{/if}
		</div>
		<div
			class="beam relative min-h-40 md:min-h-0"
			bind:clientWidth={width}
			bind:clientHeight={height}
		>
			{#if picture && width && height}
				{#key picture}
					<canvas
						class={['absolute inset-0 size-full', !isCalm() && 'adrift']}
						aria-hidden="true"
						{@attach (canvas) => {
							const [across, down] = [width, height].map((size) => Math.floor(size / pixel));
							const image = new Image();
							image.onload = () => {
								canvas.width = across;
								canvas.height = down;
								canvas.getContext('2d')!.drawImage(hologram(image, palette, across, down), 0, 0);
							};
							image.src = picture;
							return () => (image.onload = null);
						}}
					></canvas>
				{/key}
			{/if}
		</div>
		<section class="flex min-w-0 flex-col gap-3 md:overflow-y-auto">
			<div>
				<h4 class="game-text m-0 text-2xl leading-tight text-white">{ship.name}</h4>
				<p class="m-0 text-orb-muted">{sizeClassOf(ship).name}</p>
			</div>
			<Gauges gauges={gaugesOf(offer.shipClass)} />
			{#if weapons.length}
				<ul
					class="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-1 p-0 leading-tight text-white"
					aria-label="Weapons"
				>
					{#each weapons as { id, count } (id)}
						<li class="m-0">{count > 1 ? `${count} × ${OUTFITS[id].name}` : OUTFITS[id].name}</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>
	<footer class="flex flex-wrap items-end gap-x-6 gap-y-2 pt-3">
		<div>
			<p class="game-label m-0">For {jumps(offer.jumps)}</p>
			<p class="m-0 text-2xl leading-tight text-white tabular-nums">{formatCredits(offer.fee)}</p>
		</div>
		<div>
			<p class="game-label m-0">For good</p>
			<p class="m-0 text-2xl leading-tight text-white tabular-nums">{formatCredits(offer.keep)}</p>
		</div>
		<div class="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
			{#if full}
				<p class="m-0 text-(--orb-warning)">That’s as many ships as can fly with you.</p>
			{:else if offer.fee > credits}
				<p class="m-0 text-(--orb-warning)">You can’t cover the contract.</p>
			{/if}
			<button
				class="game-btn-secondary"
				disabled={full || offer.keep > credits}
				onclick={() => onhire(offer.id, true)}
			>
				Take on for good
			</button>
			<button
				class="game-btn-primary"
				disabled={full || offer.fee > credits}
				onclick={() => onhire(offer.id, false)}
			>
				Hire for {jumps(offer.jumps)}
			</button>
		</div>
	</footer>
</article>

<style>
	.beam::before {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			transparent,
			color-mix(in srgb, var(--neon) 6%, transparent) 40%,
			color-mix(in srgb, var(--neon) 26%, transparent)
		);
		clip-path: polygon(0 0, 100% 0, 78% 100%, 22% 100%);
	}

	.beam canvas {
		image-rendering: pixelated;
	}

	.adrift {
		animation: float 5s ease-in-out infinite alternate;
	}

	@keyframes float {
		from {
			transform: translateY(-2%);
		}

		to {
			transform: translateY(2%);
		}
	}
</style>
