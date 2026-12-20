<script lang="ts">
	import { CODEX_RECORDS, codexSections, type CodexEntry } from '$lib/data/orbitalVelocity/codex';
	import { EDITABLE, MAKERS, type CodexEdit } from '$lib/data/orbitalVelocity/codexEdits';
	import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
	import type { ShipClass } from '$lib/types/orbitalVelocity';
	import CodexShips from './CodexShips.svelte';
	import GameWindow from './GameWindow.svelte';

	interface Props {
		/** Shows the controls for changing entries. */
		admin: boolean;
		/** Draws a ship in the middle of a square canvas `size` CSS pixels wide. */
		preview: (
			ctx: CanvasRenderingContext2D,
			ship: ShipClass,
			size: number,
			angle?: number,
			id?: string
		) => boolean;
		/** Called when a slider is let go. */
		onrelease: () => void;
		onclose: () => void;
	}

	let { admin, preview, onrelease, onclose }: Props = $props();

	let changed = $state(0);
	const sections = $derived.by(() => {
		void changed;
		return codexSections();
	});
	let shown = $state('ships');
	let search = $state('');
	let editing = $state<{ id: string; values: CodexEdit } | null>(null);
	let saving = $state(false);
	let problem = $state('');

	const section = $derived(sections.find(({ id }) => id === shown) ?? sections[0]);
	const entries = $derived.by(() => {
		const words = search.trim().toLowerCase();
		const all = words ? sections.flatMap(({ entries }) => entries) : section.entries;
		if (!words) return all;
		return all.filter(({ name, description, facts }) =>
			[name, description ?? '', ...facts.flat()].join(' ').toLowerCase().includes(words)
		);
	});

	function startEditing({ id, values }: CodexEntry) {
		if (!values) return;
		editing = { id, values: { ...values } };
		problem = '';
	}

	/** Saves an entry's own fields, and changes the page's copy of the game's data to match. */
	async function send(entry: CodexEntry, values: CodexEdit) {
		if (!entry.edit) return;
		const res = await fetch('/api/orbital-velocity/codex', {
			method: 'PUT',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ kind: entry.edit, id: entry.id, edit: values }),
			signal: AbortSignal.timeout(10000)
		});
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		Object.assign(CODEX_RECORDS[entry.edit][entry.id], await res.json());
		changed++;
	}

	async function save(entry: CodexEntry) {
		if (!editing) return;
		saving = true;
		problem = '';
		try {
			await send(entry, editing.values);
			editing = null;
		} catch (err) {
			problem = `Couldn't save: ${err instanceof Error ? err.message : err}`;
		} finally {
			saving = false;
		}
	}
</script>

<GameWindow title="Codex" size="widest">
	<div class="flex flex-wrap items-center gap-2">
		{#each sections as { id, title, entries: all } (id)}
			<button
				class="btn-filter inline-flex items-center gap-2"
				aria-pressed={!search && shown === id}
				onclick={() => {
					shown = id;
					search = '';
					editing = null;
				}}
			>
				{title} <span class="text-orb-subtle">{all.length}</span>
			</button>
		{/each}
		<input
			class="field-input ml-auto w-48 px-2 py-1"
			type="search"
			placeholder="Search everything"
			aria-label="Search the Codex"
			bind:value={search}
		/>
	</div>
	{#if shown === 'ships' && !search}
		<CodexShips entries={section.entries} {admin} {preview} {onrelease} onsave={send} />
	{:else if !entries.length}
		<p class="m-0 text-orb-muted">Nothing matches that.</p>
	{:else}
		<ul class="m-0 grid list-none gap-3 p-0 lg:grid-cols-2 xl:grid-cols-3">
			{#each entries as entry (`${entry.edit ?? shown}:${entry.id}`)}
				<li class="m-0 border-l-2 border-orb-highlight py-1 pl-4">
					{#if editing?.id === entry.id && entry.edit}
						<form
							class="flex flex-col gap-2"
							onsubmit={(event) => {
								event.preventDefault();
								void save(entry);
							}}
						>
							{#each Object.entries(EDITABLE[entry.edit]) as [field, type] (field)}
								<label class="flex flex-col gap-1">
									<span class="text-orb-muted capitalize">{field}</span>
									{#if type === 'long'}
										<textarea
											class="field-input px-2 py-1"
											rows="3"
											bind:value={editing.values[field]}
										></textarea>
									{:else if type === 'number'}
										<input
											class="field-input w-40 px-2 py-1"
											type="number"
											min="0"
											bind:value={editing.values[field]}
										/>
									{:else if type === 'maker'}
										<select class="field-input px-2 py-1" bind:value={editing.values[field]}>
											{#each MAKERS as id (id)}
												<option value={id}>{SHIP_MAKERS[id].name}</option>
											{/each}
										</select>
									{:else}
										<input class="field-input px-2 py-1" bind:value={editing.values[field]} />
									{/if}
								</label>
							{/each}
							{#if problem}
								<p class="alert-error m-0">{problem}</p>
							{/if}
							<div class="flex gap-2">
								<button class="btn-primary" type="submit" disabled={saving}>Save</button>
								<button class="btn-secondary" type="button" onclick={() => (editing = null)}
									>Cancel</button
								>
							</div>
						</form>
					{:else}
						<div class="flex items-baseline justify-between gap-3">
							<h3 class="game-text m-0 text-xl font-normal text-white">{entry.name}</h3>
							{#if admin && entry.edit}
								<button class="btn-secondary px-2 py-0.5" onclick={() => startEditing(entry)}
									>Edit</button
								>
							{/if}
						</div>
						{#if entry.description}
							<p class="m-0 text-orb-muted">{entry.description}</p>
						{/if}
						{#if entry.facts.length}
							<dl class="m-0 mt-1 grid grid-cols-[auto_1fr] gap-x-4 text-sm">
								{#each entry.facts as [label, value] (label)}
									<dt class="text-orb-subtle">{label}</dt>
									<dd class="m-0 text-orb-highlight">{value}</dd>
								{/each}
							</dl>
						{/if}
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
	{#snippet actions()}
		<button class="btn-secondary" onclick={onclose}>Close</button>
	{/snippet}
</GameWindow>
