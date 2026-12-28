<script lang="ts">
	import { onMount } from 'svelte';
	import { findSubjects, isOutdated, makePictures, type Subject } from './pictureMaker';

	let subjects = $state.raw<Subject[] | null>(null);
	let outdated = $derived(subjects?.filter(isOutdated) ?? []);
	/** How many are drawn, or null when it isn't drawing any. */
	let done = $state<number | null>(null);
	let wanted = $state(0);
	let failed = $state('');
	const stop = new AbortController();

	async function check() {
		const found = await findSubjects(stop.signal);
		if (!stop.signal.aborted) subjects = found;
	}

	async function rebuild() {
		const list = outdated.length ? outdated : (subjects ?? []);
		wanted = list.length;
		done = 0;
		failed = '';
		try {
			await makePictures(list, (count) => (done = count), stop.signal);
			if (!stop.signal.aborted) location.reload();
		} catch (err) {
			console.error('[orbital-velocity] pictures failed:', err);
			failed = `Pictures failed: ${err instanceof Error ? err.message : err}`;
			done = null;
		}
	}

	const names = (list: Subject[]) => list.map(({ id }) => id).join(', ');

	onMount(() => {
		check().catch((err) => {
			console.error('[orbital-velocity] pictures not checked:', err);
			failed = 'Pictures not checked';
		});
		return () => stop.abort();
	});
</script>

<button
	class={['game-tone-admin', outdated.length ? 'game-btn-primary' : 'game-btn-secondary']}
	disabled={!subjects || done !== null}
	title={failed || (outdated.length ? `Out of date: ${names(outdated)}` : undefined)}
	onclick={rebuild}
>
	{#if done !== null}
		Drawing {done} of {wanted}…
	{:else if failed}
		{failed}
	{:else if !subjects}
		Checking pictures…
	{:else if outdated.length}
		Rebuild {outdated.length} picture{outdated.length === 1 ? '' : 's'}
	{:else}
		Rebuild all pictures
	{/if}
</button>
