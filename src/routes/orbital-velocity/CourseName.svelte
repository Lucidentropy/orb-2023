<script lang="ts">
	import { BLUE, garbleText, garblingOf, RED } from './garble';
	import { isCalm } from './graphics';

	interface Props {
		system: { id: string; name: string };
		/** The ID of the system the pilot is in. */
		from: string;
		now: number;
	}

	let { system, from, now }: Props = $props();

	let garbling = $derived(garblingOf(system.id, from, now, isCalm()));
</script>

{#if garbling}
	<span class="sr-only">{system.name}</span>
	<span aria-hidden="true" style:text-shadow="-1.5px 0 {RED}, 1.5px 0 {BLUE}"
		>{garbleText(system.name, garbling)}</span
	>
{:else}
	{system.name}
{/if}
