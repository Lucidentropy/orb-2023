<script lang="ts">
	import { RATINGS, ratingOf } from '$lib/data/orbitalVelocity/law';
	import type { PilotRecord } from '$lib/types/orbitalVelocity';
	import Blocks from './ui/Blocks.svelte';
	import RatingBadge from './ui/RatingBadge.svelte';

	interface Props {
		record: PilotRecord;
	}

	let { record }: Props = $props();

	const BLOCKS = 40;
	const whole = (value: number) => Math.round(value).toLocaleString('en-US');

	let rating = $derived(ratingOf(record));
	let next = $derived(RATINGS[rating.level + 1]);
	let along = $derived(
		next
			? (rating.points - RATINGS[rating.level].from) / (next.from - RATINGS[rating.level].from)
			: 1
	);
</script>

<section class="game-item game-item-on m-0 flex flex-col gap-4 p-4!">
	<div class="flex items-center gap-4">
		<RatingBadge level={rating.level} class="size-20 text-white" />
		<div class="min-w-0 flex-1">
			<div class="game-label">Combat rating</div>
			<div class="game-title">{rating.name}</div>
			<div class="mt-2"><Blocks lit={Math.round(along * BLOCKS)} of={BLOCKS} /></div>
			<div class="mt-1 text-sm text-orb-highlight tabular-nums">
				{next
					? `${whole(rating.points)} of ${whole(next.from)} points to ${next.name}`
					: 'There’s nothing above this'}
			</div>
		</div>
	</div>
	<ol class="ladder m-0 grid list-none gap-1 p-0" aria-label="Every rating">
		{#each RATINGS as { name }, level (name)}
			<li
				class={[
					'm-0 flex flex-col items-center gap-1 text-center text-sm',
					level === rating.level
						? 'text-white'
						: level < rating.level
							? 'text-orb-highlight'
							: 'text-orb-subtle opacity-50'
				]}
				aria-current={level === rating.level}
			>
				<RatingBadge {level} />
				{name}
			</li>
		{/each}
	</ol>
</section>

<style>
	.ladder {
		grid-template-columns: repeat(auto-fit, minmax(6.75rem, 1fr));
	}
</style>
