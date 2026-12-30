<script lang="ts">
	import { SANDBOX_SCENARIOS } from '$lib/data/orbitalVelocity/sandboxScenarios';
	import { padTest } from './PadTest.svelte';

	interface Props {
		/** Changes the Sandbox, here and in every other game that's there. */
		onsend: (command: { do: string } & Record<string, unknown>) => void;
	}

	let { onsend }: Props = $props();

	const groups = [...new Set(SANDBOX_SCENARIOS.map(({ group }) => group))];
</script>

<button
	class="game-btn-secondary w-full"
	aria-pressed={padTest.shown}
	aria-describedby="test-pad"
	onclick={() => (padTest.shown = !padTest.shown)}
	>{padTest.shown ? 'Hide the controller test' : 'Controller test'}</button
>
<p id="test-pad" class="m-0 text-(--orb-muted)">
	Shows every button and stick you use on a controller, with its code, at the bottom of the screen.
	The game goes on as it is.
</p>
<p class="m-0 text-(--orb-muted)">
	Each one below starts over with a new pilot, in place of whatever is here.
</p>
{#each groups as group (group)}
	<h3 class="game-heading mt-1 mb-0">{group}</h3>
	{#each SANDBOX_SCENARIOS.filter((one) => one.group === group) as { id, label, about } (id)}
		<div class="flex flex-col gap-1">
			<button
				class="game-btn-secondary w-full"
				aria-describedby="test-{id}"
				onclick={() => onsend({ do: 'scenario', what: id })}>{label}</button
			>
			<p id="test-{id}" class="m-0 text-(--orb-muted)">{about}</p>
		</div>
	{/each}
{/each}
