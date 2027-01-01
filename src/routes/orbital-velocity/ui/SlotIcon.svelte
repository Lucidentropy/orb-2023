<script module lang="ts">
	import { SLOT_ART, type Shade, type SlotArt } from '$lib/data/orbitalVelocity/slotArt';
	import { SHAPES } from './AmmoIcon.svelte';

	export type SlotShape = keyof typeof SHAPES | SlotArt;
</script>

<script lang="ts">
	interface Props {
		shape: SlotShape;
		class?: string;
	}

	let { shape, class: extra = 'size-9' }: Props = $props();

	let art = $derived(SLOT_ART[shape]);
	let plain = $derived(shape in SHAPES ? SHAPES[shape as keyof typeof SHAPES] : '');

	const inked = (shade: Shade = 1) =>
		shade === 'light'
			? 'white'
			: `color-mix(in srgb, currentColor ${shade * 100}%, var(--orb-bg-deep))`;
</script>

{#if art}
	<svg viewBox="0 0 48 48" aria-hidden="true" class={['shrink-0', extra]}>
		{#each art as [path, shade], i (i)}
			<path d={path} style:fill={inked(shade)} fill-rule="evenodd" />
		{/each}
	</svg>
{:else}
	<svg viewBox="0 0 24 24" aria-hidden="true" class={['shrink-0', extra]}>
		<path d={plain} fill="currentColor" fill-rule="evenodd" />
		<svg x="12" width="12" height="24" viewBox="12 0 12 24">
			<path d={plain} style:fill={inked(0.7)} fill-rule="evenodd" />
		</svg>
	</svg>
{/if}
