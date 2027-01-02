<script lang="ts">
	import { OPPONENTS } from '$lib/data/orbitalVelocity/arcadian';
	import { CARDS } from '$lib/data/orbitalVelocity/arcadianCards';
	import { CREW } from '$lib/data/orbitalVelocity/crew';
	import { weaponPicture } from '$lib/data/orbitalVelocity/pictures';
	import { SPECIAL_PILOTS } from '$lib/data/orbitalVelocity/specialPilots';
	import type { CardId } from '$lib/types/ovArcadian';
	import type { ClassValue } from 'svelte/elements';
	import HelmetView from './HelmetView.svelte';
	import StatusIcon, { type StatusIconId } from './StatusIcon.svelte';

	interface Props {
		id: CardId;
		class?: ClassValue;
	}

	let { id, class: extra }: Props = $props();

	/** For the cards that aren't a weapon or somebody. */
	const ICONS: Record<CardId, StatusIconId> = {
		'evasive-burn': 'engines',
		'spare-shield': 'generator',
		'patch-kit': 'equipmentSpare',
		'spare-cells': 'internals',
		'welding-crew': 'crew',
		'targeting-computer': 'weapons',
		'gun-deck': 'weapons',
		'range-finder': 'survey',
		'reactor-overload': 'generator',
		'free-drink': 'drink',
		'dry-dock': 'equipmentSpare',
		'cloaking-field': 'steering',
		'sensor-jammer': 'signal',
		'sensor-disruptor': 'signal',
		'signal-scrambler': 'signal',
		'power-siphon': 'internals',
		'hacking-probe': 'signal',
		'decoy-flares': 'flares',
		'decoy-drones': 'escorts',
		dazzler: 'blind',
		blackout: 'blind',
		reboot: 'reboot',
		firewall: 'lock',
		'tractor-beam': 'pin',
		'mirror-plating': 'mirror',
		'bolted-plates': 'plates',
		'coolant-leak': 'liquids',
		'acid-spray': 'crack',
		'boarding-party': 'crew',
		'gunnery-drill': 'weapons',
		'target-practice': 'survey',
		'damage-control': 'equipmentSpare',
		shortcuts: 'engines',
		'system-crash': 'internals',
		'close-in': 'closeIn',
		'pull-away': 'pullAway',
		'get-behind': 'behind',
		'into-clouds': 'clouds',
		'hold-steady': 'steady'
	};

	let card = $derived(CARDS[id]);
	let picture = $derived(card.weapon && weaponPicture(card.weapon));
	let helmet = $derived(
		card.crew
			? CREW[card.crew].helmet
			: card.player
				? OPPONENTS[card.player].helmet
				: SPECIAL_PILOTS.find((pilot) => pilot.id === card.pilot)?.helmet
	);
</script>

{#if helmet}
	<HelmetView {helmet} bare class={extra} />
{:else if picture}
	<img src={picture} alt="" class={['aspect-square object-contain', extra]} />
{:else}
	<span class={['grid aspect-square place-items-center', extra]} style:color="var(--tone)">
		<StatusIcon icon={ICONS[id] ?? 'equipment'} class="size-3/5" />
	</span>
{/if}
