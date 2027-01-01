<script lang="ts" module>
	import { SvelteMap } from 'svelte/reactivity';
	import type { EditValue, ShipClassId } from '$lib/types/orbitalVelocity';

	export type TunedPart = 'look' | 'movement' | 'stats' | 'text';
	type Draft = Record<string, EditValue>;

	/** Changes that aren't saved yet, kept while another tab or ship is open. */
	const drafts = new SvelteMap<string, Draft>();
	const keyOf = (ship: ShipClassId, part: TunedPart) => `${ship} ${part}`;

	export const hasDraft = (ship: ShipClassId, part: TunedPart): boolean =>
		Object.keys(drafts.get(keyOf(ship, part)) ?? {}).length > 0;
</script>

<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import {
		currentValue,
		editFields,
		isEdited,
		ownValue,
		type EditField
	} from '$lib/data/orbitalVelocity/gameEdits';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { NumberControl } from '$lib/data/orbitalVelocity/tuning';
	import { saveGameEdit } from '../saveTuning';
	import ControlField from './ControlField.svelte';

	interface Props {
		ship: ShipClassId;
		admin: boolean;
		part: TunedPart;
		onchange?: () => void;
		onsave: () => void;
	}

	let { ship, admin, part, onchange, onsave }: Props = $props();

	interface Row {
		path: string;
		field: EditField;
		/** Its slider, for a number. */
		control: NumberControl | null;
		saved: EditValue;
		edited: boolean;
	}

	const key = untrack(() => keyOf(ship, part));
	let draft = $state<Draft>({ ...drafts.get(key) });
	let rows = $state.raw<Row[]>([]);
	let busy = $state(false);
	let trouble = $state('');

	const changes = $derived(Object.keys(draft).length);

	/** Rounds up to one digit and zeros. */
	function roundUp(value: number): number {
		const unit = 10 ** Math.floor(Math.log10(value));
		return Math.ceil(value / unit) * unit;
	}

	/** Few ships come near a spec's limits, so its slider goes up to about three times what the ship has. */
	function reachable({ path, control }: EditField, saved: number, own: number): NumberControl {
		const { max, step } = control!;
		if (/^(stats|look)\./.test(path)) return control!;
		return { ...control!, max: Math.min(max, roundUp(Math.max(saved * 3, own * 3, step * 10))) };
	}

	function partOf({ path, type }: EditField): TunedPart {
		if (type !== 'number') return 'text';
		if (path.startsWith('look.')) return 'look';
		return path.startsWith('stats.') ? 'movement' : 'stats';
	}

	function put(path: string, value: EditValue) {
		const keys = path.split('.');
		const last = keys.pop()!;
		const inner = keys.reduce<Record<string, unknown>>(
			(record, key) => record[key] as Record<string, unknown>,
			SHIPS[ship] as unknown as Record<string, unknown>
		);
		inner[last] = value;
	}

	/** Puts the saved numbers back in the page's copy of the game. */
	function takeOut() {
		for (const { path, saved } of rows) if (path in draft) put(path, saved);
	}

	function read() {
		rows = editFields('ship', ship)
			.filter((field) => partOf(field) === part && (admin || !field.hidden))
			.map((field) => {
				const { path } = field;
				const saved = currentValue('ship', ship, path);
				const own = ownValue('ship', ship, path);
				return {
					path,
					field,
					control: field.control ? reachable(field, Number(saved), Number(own)) : null,
					saved,
					edited: isEdited('ship', ship, path)
				};
			});
	}

	function putIn() {
		for (const [path, value] of Object.entries(draft)) put(path, value);
	}

	function change({ path, saved }: Row, value: EditValue) {
		put(path, value);
		if (value === saved) delete draft[path];
		else draft[path] = value;
		drafts.set(key, { ...draft });
		onchange?.();
	}

	const undoLabel = ({ path }: Row) =>
		path in draft ? 'Back to the saved value' : 'Back to the game’s own value';

	function undoRow(row: Row) {
		change(row, row.path in draft ? row.saved : ownValue('ship', ship, row.path));
	}

	function cancel() {
		takeOut();
		draft = {};
		drafts.delete(key);
		trouble = '';
		onchange?.();
	}

	async function save() {
		busy = true;
		trouble = '';
		takeOut();
		try {
			for (const [path, value] of Object.entries(draft)) {
				await saveGameEdit({ kind: 'ship', id: ship, field: path, value: typeof value === 'string' ? value.trim() || null : value });
				delete draft[path];
			}
		} catch (error) {
			trouble = `Couldn’t save: ${error instanceof Error ? error.message : error}`;
		}
		drafts.set(key, { ...draft });
		read();
		putIn();
		busy = false;
		onsave();
	}

	untrack(read);
	putIn();
	onMount(() => takeOut);
</script>

{#snippet undo(row: Row)}
	<button
		class="undo"
		type="button"
		style:visibility={row.path in draft || row.edited ? 'visible' : 'hidden'}
		title={undoLabel(row)}
		aria-label="{row.field.label}: {undoLabel(row)}"
		disabled={busy}
		onclick={() => undoRow(row)}
	>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5L4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3" /></svg>
	</button>
{/snippet}

<section class="flex flex-col gap-0.5 text-sm" aria-label="Edit the ship">
	{#each rows as row (row.path)}
		{#if row.control}
			<div class="flex items-center gap-2">
				<div class="min-w-0 flex-1">
					<ControlField
						control={row.control}
						value={Number(draft[row.path] ?? row.saved)}
						disabled={busy}
						onchange={(value) => change(row, value)}
					/>
				</div>
				{@render undo(row)}
			</div>
		{:else}
			<div class="game-labelled mb-3">
				<div class="flex items-center justify-between gap-2">
					<label class="game-label" for="tune-{row.path}">{row.field.label}</label>
					{@render undo(row)}
				</div>
				{#if row.field.type === 'text'}
					<input
						id="tune-{row.path}"
						class="game-field"
						value={draft[row.path] ?? row.saved}
						disabled={busy}
						oninput={(e) => change(row, e.currentTarget.value)}
					/>
				{:else}
					<textarea
						id="tune-{row.path}"
						class="game-field"
						rows="7"
						value={String(draft[row.path] ?? row.saved)}
						disabled={busy}
						oninput={(e) => change(row, e.currentTarget.value)}></textarea>
				{/if}
			</div>
		{/if}
	{/each}
	{#if changes || trouble}
		<div class="sticky z-10 flex flex-col gap-2 bg-bg-deep py-3" style:bottom="-1rem">
			<p class="m-0 text-xs text-orb-muted" role="status">
				{trouble || 'Not saved yet. Saving is live for everyone.'}
			</p>
			<div class="flex gap-1.5">
				<button
					class="studio-save game-btn-primary game-btn-small flex-1"
					disabled={busy || !changes}
					onclick={save}
					>{busy ? 'Saving…' : changes === 1 ? 'Save 1 change' : `Save ${changes} changes`}</button
				>
				<button
					class="game-btn-secondary game-btn-small flex-1"
					disabled={busy || !changes}
					onclick={cancel}>Cancel</button
				>
			</div>
		</div>
	{/if}
</section>

<style>
	.undo {
		display: grid;
		width: 1.75rem;
		height: 1.75rem;
		flex: none;
		place-items: center;
		border: 0;
		background: none;
		padding: 0;
		color: var(--orb-highlight);
		cursor: pointer;
	}

	.undo:hover {
		color: white;
	}

	.undo svg {
		width: 1.125rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.25;
	}
</style>
