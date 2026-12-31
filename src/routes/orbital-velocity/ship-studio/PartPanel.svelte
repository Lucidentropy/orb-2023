<script lang="ts">
	import {
		movesOf,
		NOT_SCALED,
		PART_COLORS,
		PART_SURFACES,
		savedMoves,
		SCALES,
		surfaceOf,
		type PartChange,
		type PartMove,
		type PartSurface
	} from '$lib/data/orbitalVelocity/partMoves';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { ShipClassId } from '$lib/types/orbitalVelocity';
	import { saveGameEdit } from '../saveTuning';
	import AxisField from './AxisField.svelte';
	import ChoiceField from './ChoiceField.svelte';
	import ControlField from './ControlField.svelte';
	import Section from './Section.svelte';
	import {
		canUndo,
		changePart,
		dropChanges,
		isChanged,
		putPartsBack,
		startStep,
		undoStep
	} from './partEdits';
	import { changesOf, namesOf, STEPS, type PartEdit, type Step } from './partGroup';
	import type { PickedPart } from './pickPart';

	interface Props {
		ship: ShipClassId;
		group: PickedPart[];
		/** The middle of the group, in the model's units. */
		middle: PartMove;
		step: Step;
		/** Bumped when any part has changed. */
		version: number;
		/** Called when any part of the ship has moved. */
		onmove: () => void;
		onedit: (edit: PartEdit) => void;
		onstart: () => void;
		onpull: (edit: PartEdit) => void;
		onend: () => void;
		onsave: () => void;
		onclose: () => void;
	}

	let {
		ship,
		group,
		middle,
		step = $bindable(),
		version,
		onmove,
		onedit,
		onstart,
		onpull,
		onend,
		onsave,
		onclose
	}: Props = $props();

	const AXES = [
		{ axis: 'X', name: 'Sideways', wide: 'Width', color: '#ff5d5d' },
		{ axis: 'Y', name: 'Lengthwise', wide: 'Length', color: '#6fe06f' },
		{ axis: 'Z', name: 'Height', wide: 'Height', color: '#5aa9ff' }
	];
	const GRAIN = 0.0005;
	const SCALE_STEPS: Record<Step, number> = { Fine: 1.01, Medium: 1.05, Large: 1.25 };

	const picked = $derived(group.length === 1 ? group[0] : null);

	let busy = $state(false);
	let copied = $state(false);
	let trouble = $state('');

	const mixed = $derived(group.some(({ both }) => both) && !group.every(({ both }) => both));
	const amounts = $derived.by(() => {
		void version;
		const changes = changesOf(ship, group);
		const shared = (values: number[]) =>
			values.every((one) => Math.abs(one - values[0]) < 0.00005) ? values[0] : null;
		return [0, 1, 2].map((axis) => ({
			by: shared(
				group.map(({ id, left }) => changes.get(id)!.by[axis] * (axis === 0 && left ? -1 : 1))
			),
			scale: shared(group.map(({ id }) => (changes.get(id)!.scale ?? NOT_SCALED)[axis]))
		}));
	});
	const changed = $derived.by(() => {
		void version;
		return group.some(({ id }) => isChanged(ship, id));
	});
	const entries = <T extends string>(names: Record<T, string>) =>
		Object.entries(names) as [T, string][];
	const surfaces = $derived(
		entries<PartSurface>(PART_SURFACES).filter(
			([surface]) => surface !== 'container' || (!!picked && 'size' in picked.part)
		)
	);
	const undoable = $derived.by(() => {
		void version;
		return canUndo(ship);
	});
	const unsaved = $derived.by(() => {
		void version;
		return movesOf(ship) !== savedMoves(ship);
	});
	const meter = $derived(SHIPS[ship].meters / 2);
	const whole = $derived(
		amounts.every(({ scale }) => scale !== null && Math.abs(scale - amounts[0].scale!) < 0.00005)
			? amounts[0].scale
			: null
	);

	function asStep(change: () => void) {
		startStep(ship);
		change();
		trouble = '';
		onmove();
	}

	function put(change: Partial<PartChange>) {
		const id = picked?.id;
		if (id) asStep(() => changePart(ship, id, change));
	}

	function shine(gloss: number) {
		if (!picked) return;
		changePart(ship, picked.id, { gloss });
		onmove();
	}

	function putBack() {
		const ids = group.map(({ id }) => id);
		asStep(() => putPartsBack(ship, ids));
	}

	const moveBy = (axis: number, far: number): PartEdit => ({
		by: [0, 1, 2].map((i) => (i === axis ? far / meter : 0)) as PartMove
	});

	const scaleBy = (axis: number | null, share: number): PartEdit => ({
		scale: [0, 1, 2].map((i) =>
			axis === null || i === axis ? Math.max(SCALES.min, share) : 1
		) as PartMove,
		about: middle
	});

	function undo() {
		undoStep(ship);
		onmove();
	}

	async function save() {
		busy = true;
		trouble = '';
		try {
			await saveGameEdit({ kind: 'parts', id: ship, field: 'moves', value: movesOf(ship) || null });
			dropChanges(ship);
			onmove();
			onsave();
		} catch (error) {
			trouble = error instanceof Error ? error.message : 'Could not save.';
		} finally {
			busy = false;
		}
	}

	async function copy() {
		try {
			await navigator.clipboard.writeText(namesOf(ship, group));
			copied = true;
			setTimeout(() => (copied = false), 1500);
		} catch {
			trouble = 'Could not copy.';
		}
	}
</script>

{#snippet scaleField(
	axis: number | null,
	letter: string,
	name: string,
	color: string,
	scale: number | null
)}
	<AxisField
		axis={letter}
		{name}
		{color}
		value={scale === null ? null : scale * 100}
		unit="%"
		decimals={1}
		perPixel={0.5}
		grain={1}
		{onstart}
		onpull={(percent, from) => onpull(scaleBy(axis, 1 + percent / (from ?? 100)))}
		{onend}
		onset={(percent) => onedit(scaleBy(axis, percent / 100 / (scale ?? 1)))}
		onnudge={(way) => onedit(scaleBy(axis, SCALE_STEPS[step] ** way))}
	/>
{/snippet}

<div class="flex flex-col gap-1.5 text-[0.8125rem]">
	{#if group.length}
		<div class="flex items-center justify-between gap-2">
			<p class="m-0 text-orb-muted">
				{#if picked}
					Part <span class="font-mono text-base text-white select-text">{picked.id}</span>
				{:else}
					<span class="text-base text-white">{group.length} parts</span>
				{/if}
			</p>
			<div class="flex gap-1.5">
				<button class="game-btn-secondary game-btn-small" onclick={copy}
					>{copied ? 'Copied' : 'Copy'}</button
				>
				<button class="game-btn-secondary game-btn-small" aria-label="Close" onclick={onclose}
					>×</button
				>
			</div>
		</div>
		{#if picked && (picked.part.mirror === true || picked.copies)}
			<p class="m-0 text-xs text-orb-muted">
				{picked.copies
					? 'Exact copies in the same place change along with it.'
					: 'It’s on both sides, so the other one changes to match.'}
			</p>
		{:else if mixed}
			<p class="m-0 text-xs text-orb-muted">
				Parts picked on both sides are mirrored, so they don’t move sideways with the rest.
			</p>
		{/if}
		<Section title="Position">
			{#each AXES as { axis, name, color }, i (axis)}
				<AxisField
					{axis}
					{name}
					{color}
					value={amounts[i].by === null ? null : amounts[i].by * meter}
					unit="m"
					decimals={3}
					perPixel={(STEPS[step] * meter) / 4}
					grain={GRAIN * meter}
					{onstart}
					onpull={(far) => onpull(moveBy(i, far))}
					{onend}
					onset={(far) => onedit(moveBy(i, far - (amounts[i].by ?? 0) * meter))}
					onnudge={(way) => onedit(moveBy(i, way * STEPS[step] * meter))}
				/>
			{/each}
		</Section>
		<Section title="Scale">
			{#each AXES as { axis, wide, color }, i (axis)}
				{@render scaleField(i, axis, wide, color, amounts[i].scale)}
			{/each}
			{@render scaleField(null, '', 'All three', 'white', whole)}
		</Section>
		<div class="flex items-center gap-1.5">
			<span class="mr-auto text-orb-muted">Arrow steps</span>
			{#each Object.keys(STEPS) as name (name)}
				<button
					class="game-btn-secondary game-btn-small"
					aria-pressed={step === name}
					onclick={() => (step = name as Step)}>{name}</button
				>
			{/each}
		</div>
		{#if picked && !('cloth' in picked.part)}
			<Section title="Material">
				<ChoiceField
					name="Color"
					options={entries(PART_COLORS)}
					value={picked.part.color}
					onchange={(color) => put({ color })}
				/>
				<ChoiceField
					name="Surface"
					options={surfaces}
					value={surfaceOf(picked.part)}
					onchange={(surface) => put({ surface })}
				/>
				<ControlField
					control={{ label: 'Gloss', min: 0, max: 1, step: 0.05 }}
					value={picked.part.gloss ?? 0}
					onstart={() => startStep(ship)}
					onchange={shine}
				/>
			</Section>
		{/if}
	{:else}
		<p class="m-0 text-orb-muted">Click a part to select it, or drag a box around several. Right-click for a menu, and drag with the right mouse button to turn the view.</p>
	{/if}
	<div class="flex gap-1">
		<button
			class="game-btn-secondary game-btn-small flex-1"
			title="Undo (Ctrl+Z)"
			disabled={busy || !undoable}
			onclick={undo}>Undo</button
		>
		<button
			class="game-btn-secondary game-btn-small flex-1"
			title="Put what's selected back as it was"
			disabled={!changed}
			onclick={putBack}>Clear changes</button
		>
	</div>
	{#if unsaved}
		<div class="sticky z-10 flex flex-col gap-2 bg-bg-deep py-3" style:bottom="0">
			<p class="m-0 text-xs text-orb-muted">Not saved yet. Saving is live for everyone.</p>
			<div class="flex gap-1.5">
				<button class="studio-save game-btn-primary game-btn-small flex-1" disabled={busy} onclick={save}
					>{busy ? 'Saving…' : 'Save'}</button
				>
				<button
					class="game-btn-secondary game-btn-small flex-1"
					disabled={busy}
					onclick={() => asStep(() => dropChanges(ship))}>Cancel</button
				>
			</div>
		</div>
	{/if}
	{#if trouble}<p class="m-0 text-xs text-orb-muted" role="alert">{trouble}</p>{/if}
</div>
