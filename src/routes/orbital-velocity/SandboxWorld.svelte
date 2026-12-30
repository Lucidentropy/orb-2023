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

	export function selectSceneTool(
		kind: 'anomaly' | 'event' | 'signal' | 'savedName',
		value: string
	) {
		setup[kind] = value;
	}

	const setup = $state({ name: '', savedName: '', anomaly: '', event: '', signal: '' });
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
	let savedName = $derived(saved.includes(setup.savedName) ? setup.savedName : (saved[0] ?? ''));
	let gravity = $derived(scene?.gravity ?? 0);
	let name = $derived(setup.name.trim());

	function hold(id: SystemEventId, on: boolean) {
		const others = (scene?.events ?? []).filter((other) => other !== id);
		onsend({ do: 'setting', events: on ? [...others, id] : others });
	}
</script>

<section class="sandbox-section">
	<h3 class="game-heading" id="sandbox-tool-presets" tabindex="-1">Scene presets</h3>
	<div class="sandbox-presets" role="group" aria-label="Show one of each">
		{#each SANDBOX_TESTS as { id, label, title } (id)}
			<button
				class="game-btn-secondary inline-flex gap-1.5 px-1"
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
</section>
<section class="sandbox-section">
	<h3 class="game-heading" id="sandbox-tool-activity" tabindex="-1">System activity</h3>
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
	<div class="sandbox-divider"></div>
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
</section>
<section class="sandbox-section">
	<h3 class="game-heading" id="sandbox-tool-rules" tabindex="-1">Sandbox rules</h3>
	<div class="grid grid-cols-2 gap-x-5 gap-y-2">
		{#each Object.entries(RULES) as [id, label] (id)}
			<Toggle
				{label}
				checked={!!scene?.rules[id as keyof GameRules]}
				onchange={(on) => onsend({ do: 'setting', rules: { [id]: on } })}
			/>
		{/each}
	</div>
</section>
<section class="sandbox-section">
	<h3 class="game-heading" id="sandbox-tool-triggers" tabindex="-1">Event triggers</h3>
	{@render trigger(
		'Anomaly',
		'anomaly',
		Object.entries(ANOMALIES).map(([id, { name, description }]) => ({
			id,
			label: name,
			title: description
		})),
		'Trigger'
	)}
	{@render trigger(
		'Event dialog',
		'event',
		Object.entries(STORY_EVENTS).map(([id, { title }]) => ({ id, label: title })),
		'Open'
	)}
	{@render trigger(
		'Hidden signal',
		'signal',
		Object.entries(SIGNAL_KINDS).map(([id, { name }]) => ({ id, label: name })),
		'Place'
	)}
</section>
<section class="sandbox-section">
	<h3 class="game-heading" id="sandbox-tool-setups" tabindex="-1">Saved setups</h3>
	<form
		class="sandbox-save-form"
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
	{#if savedName}
		<div class="sandbox-control">
			<select
				class="game-field"
				aria-label="Saved setup"
				value={savedName}
				onchange={(event) => (setup.savedName = event.currentTarget.value)}
			>
				{#each saved as one (one)}
					<option value={one}>{one}</option>
				{/each}
			</select>
			<button
				class="game-btn-secondary game-btn-small"
				title="Replaces the current scene with this setup"
				onclick={() => onsend({ do: 'load', name: savedName })}>Load</button
			>
			<button
				class="game-btn-danger game-btn-small"
				onclick={() => onsend({ do: 'forget', name: savedName })}>Forget</button
			>
		</div>
	{/if}
</section>

{#snippet trigger(
	label: string,
	command: 'anomaly' | 'event' | 'signal',
	options: { id: string; label: string; title?: string }[],
	action: string
)}
	<div class="sandbox-control sandbox-trigger">
		<label>
			<span class="game-label">{label}</span>
			<select id="sandbox-tool-{command}" class="game-field" bind:value={setup[command]}>
				<option value="" disabled>Select {label.toLowerCase()}</option>
				{#each options as option (option.id)}
					<option value={option.id}>{option.label}</option>
				{/each}
			</select>
		</label>
		<button
			class="game-btn-secondary game-btn-small"
			disabled={!setup[command]}
			title={options.find(({ id }) => id === setup[command])?.title}
			onclick={() => onsend({ do: command, what: setup[command] })}>{action}</button
		>
	</div>
{/snippet}
