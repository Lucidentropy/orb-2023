<script module lang="ts">
	import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import type { SystemClasses } from '$lib/types/orbitalVelocity';

	/** What's in the files, as the systems themselves change while editing. */
	let saved = $state.raw<Record<string, SystemClasses>>(
		Object.fromEntries(SYSTEMS.map(({ id, classes }) => [id, classes]))
	);
</script>

<script lang="ts">
	import { classLabel, SIZE_CLASSES } from '$lib/data/orbitalVelocity/sizeClasses';
	import { CLASS_LISTS, CLASSES_OF } from '$lib/data/orbitalVelocity/systemClasses';
	import type { SizeClassId, StarSystem } from '$lib/types/orbitalVelocity';
	import { saveTuning } from './saveTuning';
	import TunePanel from './ui/TunePanel.svelte';

	interface Props {
		system: StarSystem;
		/** Called when a control is let go, so the keys fly the ship again. */
		onrelease: () => void;
	}

	let { system, onrelease }: Props = $props();

	const LISTS = Object.entries(CLASS_LISTS) as [keyof SystemClasses, string][];
	const NOTES: Record<keyof SystemClasses, string> = {
		ships: 'A port still needs a shipyard, and the tech level for the ship.',
		outfits: 'Equipment for any ship, such as scanners and maps, is always sold.',
		missions: 'Jobs for any ship are always offered.'
	};

	let classes = $derived(system.classes);
	let start = $derived(saved[system.id]);
	let changed = $derived(JSON.stringify(classes) !== JSON.stringify(start));

	function change(next: SystemClasses) {
		classes = next;
		system.classes = next;
	}

	function set(list: keyof SystemClasses, id: SizeClassId, on: boolean) {
		const ids = CLASSES_OF[list].filter((other) =>
			other === id ? on : classes[list].includes(other)
		);
		change({ ...classes, [list]: ids });
		onrelease();
	}

	async function save() {
		const { id } = system;
		const sent = classes;
		await saveTuning('classes', { id, classes: sent });
		saved = { ...saved, [id]: sent };
	}
</script>

<TunePanel
	title="Sizes"
	noun="system"
	inline
	options={[system]}
	selected={system.id}
	onselect={onrelease}
	{changed}
	onsave={save}
	onreset={() => change(start)}
>
	<p class="m-0 text-orb-muted">
		Which ship sizes every port in this system deals in. Open a shop again to see a change there. Mission
		boards follow once it’s saved and you land again.
	</p>
	{#each LISTS as [list, name] (list)}
		<h3 class="game-heading mt-3">{name}</h3>
		<p class="m-0 text-orb-muted">{NOTES[list]}</p>
		<div class="flex flex-col gap-1.5" role="group" aria-label={name}>
			{#each SIZE_CLASSES as sizeClass (sizeClass.id)}
				{#if CLASSES_OF[list].includes(sizeClass.id)}
					<label class="game-check">
						<input
							type="checkbox"
							class="game-check-box"
							checked={classes[list].includes(sizeClass.id)}
							onchange={(e) => set(list, sizeClass.id, e.currentTarget.checked)}
						/>
						{classLabel(sizeClass)}
					</label>
				{/if}
			{/each}
		</div>
	{/each}
</TunePanel>
