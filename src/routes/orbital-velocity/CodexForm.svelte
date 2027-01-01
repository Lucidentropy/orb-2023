<script lang="ts">
	import { page } from '$app/state';
	import {
		currentValue,
		editFields,
		isEdited,
		mayEdit,
		ownValue,
		type EditField
	} from '$lib/data/orbitalVelocity/gameEdits';
	import { toShown, toStored } from '$lib/data/orbitalVelocity/tuning';
	import type { EditKind, EditValue, PastEdit } from '$lib/types/orbitalVelocity';
	import { loadEditHistory, saveGameEdit } from './saveTuning';

	interface Props {
		records: { kind: EditKind; id: string }[];
		/** Called once a change is saved and made. */
		onchange: () => void;
	}

	let { records, onchange }: Props = $props();

	/** Bumped after each change, as the game's data changes in place. */
	let version = $state(0);
	let status = $state('');
	let problem = $state('');
	let past = $state.raw<{ kind: EditKind; id: string; edit: PastEdit }[] | null>(null);

	const fields = $derived.by(() => {
		void version;
		return records.flatMap(({ kind, id }) =>
			editFields(kind, id)
				.filter(
					({ path, hidden }) =>
						!hidden && mayEdit(kind, ownValue(kind, id, path), page.data.rights)
				)
				.map((field) => ({
					kind,
					id,
					field,
					value: shownAs(field, currentValue(kind, id, field.path)),
					own: shownAs(field, ownValue(kind, id, field.path)),
					edited: isEdited(kind, id, field.path)
				}))
		);
	});
	const texts = $derived(fields.filter(({ field }) => field.type !== 'number'));
	const numbers = $derived(fields.filter(({ field }) => field.type === 'number'));

	function shownAs({ control }: EditField, value: EditValue): EditValue {
		return control && typeof value === 'number' ? toShown(control, value) : value;
	}

	async function save(kind: EditKind, id: string, path: string, value: EditValue | null) {
		problem = '';
		status = 'Saving…';
		try {
			await saveGameEdit({ kind, id, field: path, value });
			status = 'Saved. Everyone has it now.';
			version++;
			if (past) await showPast();
			onchange();
		} catch (err) {
			status = '';
			problem = `Couldn’t save: ${err instanceof Error ? err.message : err}`;
		}
	}

	function change(
		{ kind, id, field }: (typeof fields)[number],
		input: HTMLInputElement | HTMLTextAreaElement
	) {
		if (field.type !== 'number') return save(kind, id, field.path, input.value.trim());
		const shown = Number(input.value);
		if (!input.value || !Number.isFinite(shown)) {
			problem = `${field.label} has to be a number.`;
			return;
		}
		const stored = toStored(field.control!, shown);
		input.value = String(toShown(field.control!, stored));
		return save(kind, id, field.path, stored);
	}

	async function showPast() {
		problem = '';
		try {
			const lists = await Promise.all(
				records.map(async ({ kind, id }) =>
					(await loadEditHistory(kind, id)).map((edit) => ({ kind, id, edit }))
				)
			);
			past = lists.flat().sort((a, b) => Date.parse(b.edit.at) - Date.parse(a.edit.at));
		} catch (err) {
			problem = `Couldn’t load the changes: ${err instanceof Error ? err.message : err}`;
		}
	}

	const fieldOf = (kind: EditKind, id: string, path: string) =>
		fields.find((one) => one.kind === kind && one.id === id && one.field.path === path);

	function wordsFor({ kind, id, edit }: { kind: EditKind; id: string; edit: PastEdit }): string {
		const field = fieldOf(kind, id, edit.field)?.field;
		const said = (value: EditValue | null) => {
			const text = String(field ? shownAs(field, value ?? edit.was) : (value ?? edit.was));
			return text.length > 60 ? `${text.slice(0, 60)}…` : text || 'nothing';
		};
		return `${field?.label ?? edit.field}: ${said(edit.before)} to ${said(edit.value)}`;
	}
</script>

{#snippet reset(row: (typeof fields)[number])}
	{#if row.edited}
		<button
			class="game-btn-secondary game-btn-small"
			type="button"
			title={row.field.type === 'number' ? `The game’s own value is ${row.own}` : undefined}
			onclick={() => save(row.kind, row.id, row.field.path, null)}
		>
			Put back
		</button>
	{/if}
{/snippet}

<section class="game-tone-creator game-well m-0 flex flex-col gap-4 p-4" aria-label="Edit">
	<div class="flex flex-wrap items-baseline justify-between gap-2">
		<p class="m-0 text-orb-muted">
			A change is saved when you leave the field, and it’s live for everyone right away.
		</p>
		<p class="m-0 text-orb-highlight" role="status">{status}</p>
	</div>
	{#if problem}
		<p class="game-error m-0">{problem}</p>
	{/if}
	{#each texts as row (`${row.kind} ${row.id} ${row.field.path} ${row.value}`)}
		<div class="game-labelled">
			<div class="flex items-center justify-between gap-2">
				<label class="game-label" for="{row.kind}-{row.field.path}">{row.field.label}</label>
				{@render reset(row)}
			</div>
			{#if row.field.type === 'text'}
				<input
					id="{row.kind}-{row.field.path}"
					class="game-field"
					value={row.value}
					onchange={({ currentTarget }) => change(row, currentTarget)}
				/>
			{:else}
				<textarea
					id="{row.kind}-{row.field.path}"
					class="game-field"
					rows={row.field.type === 'story' ? 10 : 4}
					placeholder={row.field.type === 'story'
						? 'Fiction for this page, as long as you like. An empty line starts a new paragraph.'
						: undefined}
					value={String(row.value)}
					onchange={({ currentTarget }) => change(row, currentTarget)}></textarea>
			{/if}
		</div>
	{/each}
	{#if numbers.length}
		<div class="numbers">
			{#each numbers as row (`${row.kind} ${row.id} ${row.field.path} ${row.value}`)}
				<div class="game-labelled">
					<label class="game-label" for="{row.kind}-{row.field.path}">{row.field.label}</label>
					<div class="flex gap-2">
						<input
							id="{row.kind}-{row.field.path}"
							class="game-field min-w-0 flex-1"
							type="number"
							min={row.field.control?.min}
							max={row.field.control?.max}
							step="any"
							value={row.value}
							onchange={({ currentTarget }) => change(row, currentTarget)}
						/>
						{@render reset(row)}
					</div>
				</div>
			{/each}
		</div>
	{/if}
	{#if past}
		<h4 class="game-heading m-0">Earlier changes</h4>
		<ul class="m-0 flex list-none flex-col gap-2 p-0">
			{#each past as item (`${item.kind} ${item.edit.id}`)}
				<li class="m-0 flex items-center justify-between gap-3">
					<span class="min-w-0">
						<span class="block text-white">{wordsFor(item)}</span>
						<span class="block text-sm text-orb-muted">
							{item.edit.by ?? 'On the dev machine'}, {new Date(item.edit.at).toLocaleString()}
						</span>
					</span>
					<button
						class="game-btn-secondary game-btn-small"
						type="button"
						onclick={() => save(item.kind, item.id, item.edit.field, item.edit.before)}
					>
						Undo
					</button>
				</li>
			{:else}
				<li class="m-0 text-orb-muted">Nothing has been changed here yet.</li>
			{/each}
		</ul>
	{:else}
		<button class="game-btn-secondary self-start" type="button" onclick={showPast}>
			Earlier changes
		</button>
	{/if}
</section>

<style>
	.numbers {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(15rem, 100%), 1fr));
		gap: 0.75rem 1rem;
	}
</style>
