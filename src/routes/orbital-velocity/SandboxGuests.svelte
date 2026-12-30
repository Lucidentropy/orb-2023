<script lang="ts" module>
	import type { SandboxDoing, SandboxPlayer, ShipClassId } from '$lib/types/orbitalVelocity';

	/** Kinds of connection for simulated players. */
	const LINKS = {
		good: { label: 'Good connection', lag: 0, drops: 0 },
		slow: { label: 'Slow connection', lag: 250, drops: 0 },
		awful: { label: 'Awful connection', lag: 900, drops: 0 },
		drops: { label: 'Keeps dropping out', lag: 100, drops: 15 }
	};

	/** What was picked last, kept while the window is closed. */
	const guest = $state<{ ship: ShipClassId | ''; doing: SandboxDoing; link: keyof typeof LINKS }>({
		ship: '',
		doing: 'circle',
		link: 'good'
	});
</script>

<script lang="ts">
	import { SANDBOX_DOINGS } from '$lib/data/orbitalVelocity/sandbox';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { ShownSandbox } from '$lib/types/orbitalVelocity';

	interface Props {
		scene: ShownSandbox | null;
		/** Changes the Sandbox, here and in every other game that's there. */
		onsend: (command: { do: string } & Record<string, unknown>) => void;
		/** Brings in simulated players around the ship. */
		onjoin: (command: Partial<SandboxPlayer> & { count: number }) => void;
	}

	let { scene, onsend, onjoin }: Props = $props();

	const ships = Object.values(SHIPS)
		.filter(({ flags }) => !flags.stationary)
		.toSorted((a, b) => a.name.localeCompare(b.name));

	function join(count: number) {
		const { lag, drops } = LINKS[guest.link];
		onjoin({ count, doing: guest.doing, lag, drops, ...(guest.ship && { ship: guest.ship }) });
	}
</script>

<h3 class="game-heading m-0" id="sandbox-tool-guests" tabindex="-1">Simulated players</h3>
<div class="grid grid-cols-2 gap-2">
	<select class="game-field" aria-label="What they do" bind:value={guest.doing}>
		{#each Object.entries(SANDBOX_DOINGS) as [id, label] (id)}
			<option value={id}>{label}</option>
		{/each}
	</select>
	<select class="game-field" aria-label="Their connection" bind:value={guest.link}>
		{#each Object.entries(LINKS) as [id, { label }] (id)}
			<option value={id}>{label}</option>
		{/each}
	</select>
</div>
<div class="flex gap-2">
	<select class="game-field min-w-0 grow" aria-label="Their ship" bind:value={guest.ship}>
		<option value="">Different ships</option>
		{#each ships as { id, name } (id)}
			<option value={id}>{name}</option>
		{/each}
	</select>
</div>
<div class="sandbox-actions" role="group" aria-label="Simulated player controls">
	{#each [1, 5, 10] as count (count)}
		<button class="game-btn-secondary px-3" aria-label="Add {count}" onclick={() => join(count)}
			>+{count}</button
		>
	{/each}
	<button
		class="game-btn-danger game-btn-small"
		title="Every simulated player leaves"
		disabled={!scene?.players.length}
		onclick={() => onsend({ do: 'leave' })}>All leave</button
	>
</div>
