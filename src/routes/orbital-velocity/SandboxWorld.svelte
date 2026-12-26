<script lang="ts" module>
	import type { SandboxTest } from '$lib/data/orbitalVelocity/sandbox';
	import type { GameRules } from '$lib/types/orbitalVelocity';

	/** On a 24 by 24 grid: a ringed planet, a station and a comet. */
	const ICONS: Record<SandboxTest, string> = {
		planets: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM1 16L22 6l1 2L2 18z',
		stations:
			'M11 2h2v5h-2zM11 17h2v5h-2zM9 8h6v8H9zM1 9h6v6H1zM17 9h6v6h-6zM7 11h2v2H7zM15 11h2v2h-2z',
		phenomena: 'M17 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 7L2 13l10-2zM13 12L4 21l11-8z'
	};

	const RULES: Record<keyof GameRules, string> = {
		freeShops: 'Buy without the credits',
		freeLosses: 'Lose ships for free',
		allFade: 'Fade on every ship',
		allFlyByClick: 'Click to fly on every ship'
	};

	const setup = $state({ name: '' });
</script>

<script lang="ts">
	import { ANOMALIES } from '$lib/data/orbitalVelocity/anomalies';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { SANDBOX_TESTS } from '$lib/data/orbitalVelocity/sandbox';
	import { SIGNAL_KINDS } from '$lib/data/orbitalVelocity/signals';
	import { STORY_EVENTS } from '$lib/data/orbitalVelocity/storyEvents';
	import { EVENT_KINDS } from '$lib/data/orbitalVelocity/systemEvents';
	import type { ShownSandbox, SystemEventId } from '$lib/types/orbitalVelocity';
	import { GRAVITY } from '$lib/orbitalVelocity/gravity';
	import Toggle from './ui/Toggle.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	interface Props {
		scene: ShownSandbox | null;
		/** Changes the Sandbox, here and in every other game that's there. */
		onsend: (command: { do: string } & Record<string, unknown>) => void;
	}

	let { scene, onsend }: Props = $props();

	let saved = $derived(scene?.saved ?? []);
	let gravity = $derived(scene?.gravity ?? 0);
	let name = $derived(setup.name.trim());

	function hold(id: SystemEventId, on: boolean) {
		const others = (scene?.events ?? []).filter((other) => other !== id);
		onsend({ do: 'setting', events: on ? [...others, id] : others });
	}
</script>

<div class="grid grid-cols-3 gap-2" role="group" aria-label="Show one of each">
	{#each SANDBOX_TESTS as { id, label, title } (id)}
		<button
			class="game-btn-secondary inline-flex gap-2 px-1"
			title="{title}, in place of whatever is here"
			onclick={() => onsend({ do: 'test', what: id })}
		>
			<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="size-5 shrink-0">
				<path d={ICONS[id]} />
			</svg>
			{label}
		</button>
	{/each}
</div>

<h3 class="game-heading mt-1 mb-0">Going on</h3>
<div class="flex flex-wrap gap-x-5 gap-y-2">
	<Toggle
		label="Traffic"
		kind="switch"
		checked={!!scene?.traffic}
		onchange={(traffic) => onsend({ do: 'setting', traffic })}
	/>
	<Toggle
		label="Law"
		kind="switch"
		checked={!!scene?.law}
		onchange={(law) => onsend({ do: 'setting', law })}
	/>
	<label class="flex grow items-center gap-2">
		<span class="game-label shrink-0">Run by</span>
		<select
			class="game-field min-w-0"
			value={scene?.faction ?? ''}
			onchange={(e) => onsend({ do: 'setting', faction: e.currentTarget.value || null })}
		>
			<option value="">Nobody</option>
			{#each Object.values(FACTIONS) as { id, name } (id)}
				<option value={id}>{name}</option>
			{/each}
		</select>
	</label>
</div>
<p class="m-0 text-sm text-(--orb-subtle)">
	With law on, patrols scan your hold, navies and pirates act on your standing, and kills count.
</p>
<div class="grid grid-cols-2 gap-x-5 gap-y-2">
	{#each Object.entries(EVENT_KINDS) as [id, { name }] (id)}
		<Toggle
			label={name}
			checked={!!scene?.events.includes(id as SystemEventId)}
			onchange={(on) => hold(id as SystemEventId, on)}
		/>
	{/each}
</div>

<TuneSlider
	id="sandbox-gravity"
	control={GRAVITY}
	value={gravity}
	note="Black holes always pull"
	onchange={(next) => (gravity = next)}
	onrelease={() => onsend({ do: 'setting', gravity })}
/>

<h3 class="game-heading mt-1 mb-0">Rules</h3>
<div class="grid grid-cols-2 gap-x-5 gap-y-2">
	{#each Object.entries(RULES) as [id, label] (id)}
		<Toggle
			{label}
			checked={!!scene?.rules[id as keyof GameRules]}
			onchange={(on) => onsend({ do: 'setting', rules: { [id]: on } })}
		/>
	{/each}
</div>
<p class="m-0 text-sm text-(--orb-subtle)">The real game has all of these off.</p>

<h3 class="game-heading mt-1 mb-0">Anomalies</h3>
<div class="grid grid-cols-4 gap-2">
	{#each Object.entries(ANOMALIES) as [what, { name, description }] (what)}
		<button
			class="game-btn-secondary game-btn-small px-1"
			title={description}
			onclick={() => onsend({ do: 'anomaly', what })}>{name}</button
		>
	{/each}
</div>

<h3 class="game-heading mt-1 mb-0">Event dialog</h3>
<div class="grid grid-cols-2 gap-2">
	{#each Object.entries(STORY_EVENTS) as [what, { title }] (what)}
		<button
			class="game-btn-secondary game-btn-small px-1"
			title={what}
			onclick={() => onsend({ do: 'event', what })}>{title}</button
		>
	{/each}
</div>

<h3 class="game-heading mt-1 mb-0">Hidden signals</h3>
<div class="grid grid-cols-3 gap-2">
	{#each Object.entries(SIGNAL_KINDS) as [what, { name }] (what)}
		<button
			class="game-btn-secondary game-btn-small px-1"
			title="Hides one around your ship, to track down with pings"
			onclick={() => onsend({ do: 'signal', what })}>{name}</button
		>
	{/each}
</div>

<h3 class="game-heading mt-1 mb-0">Saved setups</h3>
<form
	class="flex gap-2"
	onsubmit={(event) => {
		event.preventDefault();
		if (name) onsend({ do: 'save', name });
	}}
>
	<input
		class="game-field min-w-0 grow"
		aria-label="Name for this setup"
		placeholder="Name for what’s here now"
		maxlength="40"
		bind:value={setup.name}
	/>
	<button class="game-btn-primary" type="submit" disabled={!name}>
		{saved.includes(name) ? 'Replace' : 'Save'}
	</button>
</form>
{#each saved as one (one)}
	<div class="flex items-center gap-2">
		<span class="min-w-0 grow truncate text-white">{one}</span>
		<button
			class="game-btn-secondary game-btn-small"
			title="Puts it back in place of whatever is here"
			onclick={() => onsend({ do: 'load', name: one })}>Load</button
		>
		<button
			class="game-btn-danger game-btn-small"
			onclick={() => onsend({ do: 'forget', name: one })}>Forget</button
		>
	</div>
{/each}
