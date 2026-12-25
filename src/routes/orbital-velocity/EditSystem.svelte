<script lang="ts">
	import type { StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
	import AddObject from './AddObject.svelte';
	import ClassEditor from './ClassEditor.svelte';
	import LightEditor from './LightEditor.svelte';
	import SystemEditor from './SystemEditor.svelte';
	import TrafficEditor from './TrafficEditor.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';

	interface Props {
		onclose?: () => void;
		system: StarSystem;
		/** The object picked in the game, which the Objects tab edits. */
		object: SystemObject | null;
		revision: number;
		/** Where new objects go: the ship's place. */
		here: { x: number; y: number };
		onselect: (object: SystemObject) => void;
		onedit: () => void;
		onrelease: () => void;
		onasteroids: () => void;
		/** Called once an object has been added, so the scene can draw it. */
		onadded: (object: SystemObject) => void;
		/** Called once an object has been taken out. */
		onremoved: (object: SystemObject) => void;
		/** ID of where the ship is landed. */
		landed: string | null;
		tab?: 'system' | 'traffic' | 'classes' | 'objects' | 'add';
	}

	let {
		onclose,
		system,
		object,
		revision,
		here,
		onselect,
		onedit,
		onrelease,
		onasteroids,
		onadded,
		onremoved,
		landed,
		tab = $bindable('system')
	}: Props = $props();
</script>

<div
	class="game-frame game-sidebar"
	role="region"
	aria-label="Edit system"
>
	<div class="flex items-center justify-between gap-2">
		<h2 class="game-title game-title-small">Edit {system.name}</h2>
		{#if onclose}
			<button
				class="game-btn-secondary game-btn-icon"
				aria-label="Close"
				title="Close"
				onclick={onclose}>✕</button
			>
		{/if}
	</div>
	<div class="game-streak mb-3" aria-hidden="true"></div>
	<TuneTabs
		tabs={[
			['system', 'System'],
			['traffic', 'Traffic'],
			['classes', 'Classes'],
			['objects', 'Objects'],
			['add', 'Add']
		]}
		bind:tab
	/>
	<div class="mt-3 flex min-h-0 flex-1 flex-col">
		{#if tab === 'system'}
			<LightEditor {system} {onrelease} {onasteroids} inline />
		{:else if tab === 'traffic' && system.traffic}
			<TrafficEditor {system} {onrelease} />
		{:else if tab === 'classes'}
			<ClassEditor {system} {onrelease} />
		{:else if tab === 'objects' && system.objects.length}
			<SystemEditor
				{system}
				object={object ?? system.objects[0]}
				{revision}
				{onselect}
				{onedit}
				{onremoved}
				{landed}
				{onrelease}
				inline
			/>
		{:else if tab === 'add'}
			<AddObject
				{system}
				{here}
				{onrelease}
				onadded={(added) => {
					onadded(added);
					tab = 'objects';
				}}
			/>
		{/if}
	</div>
</div>
