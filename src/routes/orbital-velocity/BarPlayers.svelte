<script lang="ts">
	import { PORT_SPOTS } from '$lib/data/orbitalVelocity/portSpots';
	import type { PortSpot } from '$lib/types/orbitalVelocity';
	import type { BarGuest } from '$lib/types/ovBars';
	import StatusIcon, { type StatusIconId } from './ui/StatusIcon.svelte';

	interface Props {
		/** What the pilot goes by. */
		me: string;
		guests: BarGuest[];
		/** How wide each line can be before it reaches the room, in pixels, from the top one down. */
		lines: number[];
		/** How high each line is, in pixels. */
		high: number;
	}

	let { me, guests, lines, high }: Props = $props();

	const ICONS: Partial<Record<PortSpot, StatusIconId>> = {
		talk: 'listen',
		bartender: 'drink',
		dice: 'dice',
		cards: 'cards',
		deck: 'cards',
		watch: 'cards'
	};

	let fits = $derived(guests.length < lines.length);
	let shown = $derived(fits ? guests : guests.slice(0, lines.length - 2));
</script>

<ul class="list m-0 shrink-0 list-none p-0 text-(--game-pilot)" aria-label="Players in this bar">
	<li class="line" style:height="{high}px" style:max-width="{lines[0]}px">
		<span class="truncate">★ {me}</span>
	</li>
	{#each shown as { id, name, spot }, index (id)}
		{@const icon = ICONS[spot]}
		<li class="line" style:height="{high}px" style:max-width="{lines[index + 1]}px">
			<span class="truncate">★ {name}</span>
			{#if icon}
				<StatusIcon {icon} class="size-4" />
				<span class="sr-only">{PORT_SPOTS[spot]}</span>
			{/if}
		</li>
	{/each}
	{#if !fits}
		<li class="line text-orb-muted" style:height="{high}px">
			and {guests.length - shown.length} more
		</li>
	{/if}
</ul>

<style>
	.list {
		margin-top: -0.75rem;
		font-size: 0.9375rem;
		line-height: 1.25rem;
	}

	.line {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0;
		white-space: nowrap;
	}
</style>
