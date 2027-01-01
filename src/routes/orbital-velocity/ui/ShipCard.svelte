<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import { CAREERS } from '$lib/data/orbitalVelocity/careers';
	import { shipPicture } from '$lib/data/orbitalVelocity/pictures';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import type { ShipClass } from '$lib/types/orbitalVelocity';
	import ShowCard from './ShowCard.svelte';

	interface Props {
		ship: ShipClass;
		/** What it's called, if that isn't the name of its class of ship. */
		name?: string;
		/** Whether it's one of the pilot's own: the one they're in, which is docked at a port, or one kept at a yard. */
		owned?: 'docked' | 'flying' | 'here' | 'away';
		/** Whether it's the one being looked at. Left out for a card that opens something instead. */
		picked?: boolean;
		/** Leaves out its frame. */
		frameless?: boolean;
		onpick: () => void;
		onmenu?: (event: MouseEvent) => void;
		/** The line under the name, such as its price. */
		note: Snippet;
	}

	const OWNED: Record<NonNullable<Props['owned']>, ComponentProps<typeof ShowCard>['status']> = {
		docked: { label: 'Docked', lit: true },
		flying: { label: 'Flying', lit: true },
		here: { label: 'Stored here' },
		away: { label: 'Stored' }
	};

	let {
		ship,
		name = ship.name,
		owned,
		picked,
		frameless = false,
		onpick,
		onmenu,
		note
	}: Props = $props();

	/** The first word of its class, which is all that fits, or what it is instead of having one. */
	const word = $derived.by(() => {
		if (ship.special) return 'Special';
		if (ship.npcOnly) return 'NPC';
		return CAREERS.find(({ id }) => id === ship.career)?.name.split(' ')[0];
	});
</script>

<ShowCard
	large
	headings
	backdropTag
	{name}
	status={owned && OWNED[owned]}
	tag={word}
	adminTag={!!ship.special}
	tier={ship.careerTier}
	corner={sizeClassOf(ship).letter}
	image={shipPicture(ship.id)}
	{picked}
	{frameless}
	{onpick}
	{onmenu}
	{note}
/>
