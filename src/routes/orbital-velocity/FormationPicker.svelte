<script lang="ts">
	import { DISCIPLINES, FORMATIONS } from '$lib/data/orbitalVelocity/formations';
	import { ESCORTS } from '$lib/data/orbitalVelocity/hiredEscorts';
	import { layOut } from '$lib/orbitalVelocity/formation';
	import type { FormationId } from '$lib/types/orbitalVelocity';
	import { isCalm } from './graphics';
	import Segmented from './ui/Segmented.svelte';

	interface Props {
		formation: FormationId;
		/** How strictly they keep their places, 0 to 1. */
		discipline: number;
		onpick: (changes: { formation?: FormationId; discipline?: number }) => void;
	}

	let { formation, discipline, onpick }: Props = $props();

	/** Lengths of the ships in the drawings, and how much larger they're drawn than that. */
	const DRAWN = { lead: 40, escort: 30, scale: 1.8 };
	const SHIP = 'M0 -0.5L0.36 0.5L0 0.28L-0.36 0.5Z';

	/** The places in a formation, and a square view that has all of them in the middle. */
	function draw(id: FormationId) {
		const lengths = Array.from({ length: ESCORTS.most }, () => DRAWN.escort);
		const places = layOut(id, DRAWN.lead, lengths);
		const xs = [0, ...places.map(({ right }) => right)];
		const ys = [0, ...places.map(({ behind }) => behind)];
		const [left, right] = [Math.min(...xs), Math.max(...xs)];
		const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
		const size = Math.max(right - left, bottom - top) + DRAWN.lead * DRAWN.scale * 1.5;
		return {
			places,
			view: `${(left + right - size) / 2} ${(top + bottom - size) / 2} ${size} ${size}`
		};
	}

	const drawings = FORMATIONS.map((one) => ({ ...one, ...draw(one.id) }));
	let drift = $derived((1 - discipline) * 60);
	let strictness = $derived(DISCIPLINES.find(({ id }) => id === discipline));
</script>

<section class="m-0 flex flex-col gap-3">
	<h3 class="game-heading m-0">Formation</h3>
	<ul class="formations m-0 grid list-none gap-2 p-0">
		{#each drawings as { id, label, does, places, view } (id)}
			{@const on = id === formation}
			<li class="m-0">
				<button
					type="button"
					class="game-tile game-card"
					aria-pressed={on}
					title={does}
					onclick={() => onpick({ formation: id })}
				>
					<svg viewBox={view} class="aspect-square w-full max-w-28 self-center" aria-hidden="true">
						<path d={SHIP} fill="white" transform="scale({DRAWN.lead * DRAWN.scale})" />
						{#each places as { right, behind }, i (i)}
							<g transform="translate({right} {behind})">
								<g
									class={{ drifts: on && drift > 0 && !isCalm() }}
									style:--drift="{drift}px"
									style:--every="{3.1 + ((i * 1.7) % 2.3)}s"
								>
									<path
										d={SHIP}
										fill="var(--orb-highlight)"
										transform="scale({DRAWN.escort * DRAWN.scale})"
									/>
								</g>
							</g>
						{/each}
					</svg>
					<span class="game-text text-center text-sm leading-tight text-white">{label}</span>
				</button>
			</li>
		{/each}
	</ul>
	<p class="m-0 text-sm text-orb-muted">
		{FORMATIONS.find(({ id }) => id === formation)?.does}.
	</p>
	<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
		<span class="game-label">Discipline</span>
		<Segmented
			label="How strictly your escorts keep formation"
			options={DISCIPLINES}
			value={discipline}
			onpick={(id) => onpick({ discipline: id })}
		/>
		<span class="text-sm text-orb-muted">
			{formation === 'none' ? strictness?.near : strictness?.does}. {strictness?.fights}.
		</span>
	</div>
</section>

<style>
	.formations {
		grid-template-columns: repeat(auto-fit, minmax(6rem, 1fr));
	}

	.drifts {
		animation:
			drift-x var(--every) ease-in-out infinite alternate,
			drift-y calc(var(--every) * 1.37) ease-in-out infinite alternate;
		animation-composition: add;
	}

	@keyframes drift-x {
		from {
			transform: translateX(calc(var(--drift) * -0.5));
		}
		to {
			transform: translateX(calc(var(--drift) * 0.5));
		}
	}

	@keyframes drift-y {
		from {
			transform: translateY(calc(var(--drift) * 0.5));
		}
		to {
			transform: translateY(calc(var(--drift) * -0.5));
		}
	}
</style>
