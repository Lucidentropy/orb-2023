<script module lang="ts">
	import { ARENA, ARENA_SHIPS } from '$lib/data/orbitalVelocity/arena';

	let lastPicked = ARENA_SHIPS[0].shipClass;
</script>

<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type {
		ArenaResult,
		ArenaScore,
		PilotRecord,
		ShipClass,
		ShipClassId
	} from '$lib/types/orbitalVelocity';
	import { onMount } from 'svelte';
	import type { ComponentProps } from 'svelte';
	import type PortScene from './PortScene.svelte';

	interface Props {
		record: PilotRecord;
		/** Who's playing, to mark their own line. */
		me: string;
		/** Null until the server has sent them. */
		scores: ArenaScore[] | null;
		/** How the last bout went, if there's been one since landing. */
		result: ArenaResult | null;
		preview: ComponentProps<typeof PortScene>['preview'];
		onscores: () => void;
		onenter: (ship: ShipClassId) => void;
	}

	let { record, me, scores, result, preview, onscores, onenter }: Props = $props();

	let picked = $state(lastPicked);

	const waves = (count: number) => `${count} ${count === 1 ? 'wave' : 'waves'}`;
	const points = (score: number) => score.toLocaleString('en-GB');

	onMount(() => onscores());

	const picture = (ship: ShipClass) => (canvas: HTMLCanvasElement) => {
		canvas.width = canvas.height = canvas.clientWidth * (window.devicePixelRatio || 1);
		const ctx = canvas.getContext('2d');
		let frame = requestAnimationFrame(function draw() {
			if (!preview(ctx, ship, canvas.width)) frame = requestAnimationFrame(draw);
		});
		return () => cancelAnimationFrame(frame);
	};
</script>

<div class="flex min-h-full flex-col gap-5">
	{#if result}
		<div class="game-item game-item-on" role="status">
			<h3 class="game-title game-title-small">
				{result.best ? 'New best score' : 'Bout over'}
			</h3>
			<p class="m-0 mt-1 text-lg text-white tabular-nums">
				{waves(result.wave)} cleared · {points(result.score)} points · {formatCredits(result.prize)}
				won
			</p>
		</div>
	{:else}
		<p class="m-0 max-w-prose text-lg text-white">
			Fight one wave of ships after another in a ship the arena lends you. Clear them quickly for
			more points. Every wave pays {formatCredits(ARENA.prize)} times its number, win or lose. Your own
			ship and everything in it stays here.
		</p>
	{/if}
	<div class="grid flex-1 gap-6 md:grid-cols-[1fr_20rem]">
		<section class="flex flex-col gap-3">
			<h3 class="game-heading">Pick a ship</h3>
			<div class="grid gap-3 sm:grid-cols-3">
				{#each ARENA_SHIPS as { shipClass, about } (shipClass)}
					<button
						class="game-tile game-card"
						aria-pressed={picked === shipClass}
						onclick={() => (picked = lastPicked = shipClass)}
					>
						<canvas
							class="aspect-square w-full"
							aria-hidden="true"
							{@attach picture(SHIPS[shipClass])}
						></canvas>
						<span class="game-text text-xl leading-tight text-white">{SHIPS[shipClass].name}</span>
						<span class="text-orb-muted">{about}</span>
					</button>
				{/each}
			</div>
			<button class="game-btn-primary self-start" onclick={() => onenter(picked)}>
				Enter the arena
			</button>
		</section>
		<section class="flex flex-col gap-3">
			<h3 class="game-heading">High scores</h3>
			{#if scores?.length}
				<ol class="m-0 flex list-none flex-col gap-1.5 p-0">
					{#each scores as { id, name, score, wave }, i (id)}
						<li
							class={[
								'game-item m-0 flex items-baseline gap-3 tabular-nums',
								id === me && 'game-item-on'
							]}
						>
							<span class="w-5 text-orb-subtle">{i + 1}</span>
							<span class="game-text min-w-0 flex-1 truncate text-lg text-white">{name}</span>
							<span class="text-orb-muted">{waves(wave)}</span>
							<span class="text-white">{points(score)}</span>
						</li>
					{/each}
				</ol>
			{:else}
				<p class="m-0 text-orb-muted">
					{scores ? 'Nobody is on the list yet.' : 'Getting the scores…'}
				</p>
			{/if}
			{#if record.arenaScore}
				<p class="m-0 text-orb-highlight tabular-nums">
					Your best: {points(record.arenaScore)} points, {waves(record.arenaWave ?? 0)}
				</p>
			{/if}
		</section>
	</div>
</div>
