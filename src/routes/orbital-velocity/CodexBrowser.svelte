<script lang="ts">
	import EntryDetails from './ui/EntryDetails.svelte';
	import { untrack } from 'svelte';
	import type { Snippet } from 'svelte';
	import type { CodexEntry } from '$lib/data/orbitalVelocity/codex';
	import { EDITABLE, MAKERS, type CodexEdit } from '$lib/data/orbitalVelocity/codexEdits';
	import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
	import { RARITIES, RARITY_IDS } from '$lib/data/orbitalVelocity/rarities';
	import CodexCards from './CodexCards.svelte';

	interface Props {
		entries: CodexEntry[];
		/** What each entry is, such as "outfit". */
		noun: string;
		admin: boolean;
		/** The entry to show first. */
		start?: string;
		/** Saves an entry's own fields. */
		onsave: (entry: CodexEntry, values: CodexEdit) => Promise<void>;
		/** A picture of the entry, shown above it, if it has one. */
		visual?: Snippet<[CodexEntry]>;
		/** A small picture of the entry on its card. */
		thumb?: Snippet<[CodexEntry]>;
		/** A small mark over an entry's name, such as a maker's. */
		mark?: Snippet<[CodexEntry]>;
		/** Controls for the picked entry, under everything else about it. */
		tuner?: Snippet<[CodexEntry]>;
	}

	let { entries, noun, admin, start, onsave, visual, thumb, mark, tuner }: Props = $props();

	let picked = $state(untrack(() => start) ?? '');
	const index = $derived(
		Math.max(
			0,
			entries.findIndex(({ id }) => id === picked)
		)
	);
	const entry = $derived(entries[index]);
	/** Short lists are shown whole, each entry in full. */
	const few = $derived(entries.length <= 12 && !visual && !thumb);
	let editing = $state<CodexEdit | null>(null);
	let saving = $state(false);
	let problem = $state('');

	function pick(id: string) {
		picked = id;
		editing = null;
		problem = '';
	}

	async function save() {
		if (!editing) return;
		saving = true;
		problem = '';
		try {
			await onsave(entry, editing);
			editing = null;
		} catch (err) {
			problem = `Couldn't save: ${err instanceof Error ? err.message : err}`;
		} finally {
			saving = false;
		}
	}
</script>

{#snippet details(item: CodexEntry, open: boolean)}
	{#if open && editing && item.edit}
		<form
			class="flex flex-col gap-2"
			onsubmit={(event) => {
				event.preventDefault();
				void save();
			}}
		>
			{#each Object.entries(EDITABLE[item.edit]) as [field, type] (field)}
				<label class="game-labelled">
					<span class="game-label">{field}</span>
					{#if type === 'long'}
						<textarea class="game-field" rows="3" bind:value={editing[field]}></textarea>
					{:else if type === 'number'}
						<input class="game-field w-40" type="number" min="0" bind:value={editing[field]} />
					{:else if type === 'maker'}
						<select class="game-field" bind:value={editing[field]}>
							{#each MAKERS as id (id)}
								<option value={id}>{SHIP_MAKERS[id].name}</option>
							{/each}
						</select>
					{:else if type === 'rarity'}
						<select class="game-field" bind:value={editing[field]}>
							{#each RARITY_IDS as id (id)}
								<option value={id}>{RARITIES[id].name}</option>
							{/each}
						</select>
					{:else}
						<input class="game-field" bind:value={editing[field]} />
					{/if}
				</label>
			{/each}
			{#if problem}
				<p class="game-error m-0">{problem}</p>
			{/if}
			<div class="flex gap-2">
				<button class="game-btn-primary" type="submit" disabled={saving}>Save</button>
				<button class="game-btn-secondary" type="button" onclick={() => (editing = null)}
					>Cancel</button
				>
			</div>
		</form>
	{:else}
		{@render mark?.(item)}
		<EntryDetails
			name={item.name}
			description={item.description}
			note={item.note}
			facts={item.facts}
		/>
	{/if}
{/snippet}

{#if !entry}
	<p class="game-empty">Nothing matches that.</p>
{:else if few}
	<ul
		class="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(22rem,1fr))] gap-3 p-0"
		aria-label="{noun}s"
	>
		{#each entries as item (item.id)}
			<li class="game-well m-0 flex flex-col gap-2 p-4">
				{#if admin && item.values && !(editing && item.id === entry.id)}
					<button
						class="game-btn-secondary game-btn-small game-tone-admin self-end"
						onclick={() => {
							pick(item.id);
							editing = { ...item.values };
						}}>Edit</button
					>
				{/if}
				{@render details(item, item.id === entry.id)}
				{@render tuner?.(item)}
			</li>
		{/each}
	</ul>
{:else}
	<div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_26rem]">
		<div class="flex min-w-0 flex-col gap-3 lg:sticky lg:top-0 lg:order-2">
			{#if admin && entry.values && !editing}
				<button
					class="game-btn-secondary game-btn-small game-tone-admin self-end"
					onclick={() => (editing = { ...entry.values })}>Edit</button
				>
			{/if}
			{#if visual}
				{@render visual(entry)}
			{/if}
			{@render details(entry, true)}
			{@render tuner?.(entry)}
		</div>
		<CodexCards {entries} picked={entry.id} {noun} onpick={pick} {thumb} />
	</div>
{/if}
