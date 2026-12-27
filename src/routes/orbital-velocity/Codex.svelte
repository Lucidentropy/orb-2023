<script lang="ts">
	import TuneTabs from './ui/TuneTabs.svelte';
	import { onMount, untrack } from 'svelte';
	import { codexSections, type CodexEntry } from '$lib/data/orbitalVelocity/codex';
	import type { CodexEdit } from '$lib/data/orbitalVelocity/codexEdits';
	import type { DateBook } from '$lib/data/orbitalVelocity/dates';
	import { weaponPicture as savedPicture } from '$lib/data/orbitalVelocity/pictures';
	import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
	import type {
		FactionId,
		ShipClass,
		ShipMakerId,
		StarSystem,
		Weapon
	} from '$lib/types/orbitalVelocity';
	import CodexBrowser from './CodexBrowser.svelte';
	import CodexDates from './CodexDates.svelte';
	import CodexMap from './CodexMap.svelte';
	import CodexShips from './CodexShips.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import MakerMark from './ui/MakerMark.svelte';
	import { planetView } from './planetView';
	import { saveCodexEdit } from './saveTuning';
	import WeaponTuner from './WeaponTuner.svelte';
	import LiveryEditor from './LiveryEditor.svelte';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';

	/** How fast weapons turn in their pictures, in radians a second. */
	const SPIN = 0.6;
	const DATES = 'dates';

	interface Props {
		/** Shows the controls for changing entries. */
		admin: boolean;
		/** The tab to open on, and the entry in it. */
		start?: { tab: string; id?: string };
		/** Where the player is, and where they've been. */
		current: StarSystem;
		explored: string[];
		/** Draws a ship in the middle of a square canvas `size` CSS pixels wide. Returns false until it can. */
		preview: (
			ctx: CanvasRenderingContext2D,
			ship: ShipClass,
			size: number,
			angle?: number,
			id?: string,
			tilt?: number
		) => boolean;
		/** Draws a weapon on its own the same way. */
		previewWeapon: (
			ctx: CanvasRenderingContext2D,
			weapon: Weapon,
			size: number,
			angle: number,
			tilt?: number
		) => boolean;
		/** Called when a slider is let go. */
		onrelease: () => void;
		onclose: () => void;
	}

	let { admin, start, current, explored, preview, previewWeapon, onrelease, onclose }: Props =
		$props();

	let changed = $state(0);
	const sections = $derived.by(() => {
		void changed;
		return codexSections(admin, dates);
	});
	let dates = $state.raw<DateBook | null>(null);
	onMount(async () => {
		if (admin) dates = (await import('$lib/data/orbitalVelocity/dates.json')).default as DateBook;
	});
	let shown = $state(untrack(() => start?.tab) ?? 'ships');
	let search = $state('');

	const section = $derived(sections.find(({ id }) => id === shown) ?? sections[0]);
	const found = $derived.by(() => {
		const words = search.trim().toLowerCase();
		return sections
			.flatMap(({ entries }) => entries)
			.filter(({ name, description, facts }) =>
				[name, description ?? '', ...facts.flat()].join(' ').toLowerCase().includes(words)
			);
	});

	async function send(entry: CodexEntry, values: CodexEdit) {
		await saveCodexEdit(entry, values);
		changed++;
	}

	function turning(weapon: Weapon) {
		return (canvas: HTMLCanvasElement) => {
			const ctx = canvas.getContext('2d')!;
			let frame = 0;
			const draw = (now: number) => {
				const dpr = window.devicePixelRatio || 1;
				const size = canvas.clientWidth;
				const pixels = Math.round(size * dpr);
				if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				ctx.clearRect(0, 0, size, size);
				previewWeapon(ctx, weapon, size, (now / 1000) * SPIN);
				frame = requestAnimationFrame(draw);
			};
			frame = requestAnimationFrame(draw);
			return () => cancelAnimationFrame(frame);
		};
	}
</script>

{#snippet weaponThumb(entry: CodexEntry)}
	{#if entry.weapon}
		<img
			class="mx-auto block size-20"
			src={savedPicture(entry.weapon)}
			alt=""
			loading="lazy"
			draggable="false"
		/>
	{/if}
{/snippet}

{#snippet weaponTuner({ weapon, name }: CodexEntry)}
	{#if weapon}
		{#key weapon}
			<div class="game-rule">
				<WeaponTuner
					weapon={WEAPONS[weapon]}
					{name}
					onrelease={() => {
						changed++;
						onrelease();
					}}
				/>
			</div>
		{/key}
	{/if}
{/snippet}

{#snippet liveryEditor({ id }: CodexEntry)}
	{#if Object.hasOwn(FACTIONS, id)}
		{#key id}
			<div class="game-rule">
				<LiveryEditor faction={id as FactionId} />
			</div>
		{/key}
	{/if}
{/snippet}

{#snippet makerMark({ id, edit }: CodexEntry)}
	{#if edit === 'maker'}
		<MakerMark maker={id as ShipMakerId} class="size-12" />
	{/if}
{/snippet}

{#snippet planetPicture(entry: CodexEntry)}
	{#if entry.planet}
		{#key entry.id}
			<div class="game-well">
				<canvas
					class="block aspect-square w-full opacity-0 transition-opacity duration-700 motion-reduce:transition-none"
					aria-label="{entry.name}, turning"
					{@attach planetView(entry.planet)}
				></canvas>
			</div>
		{/key}
	{/if}
{/snippet}

{#snippet weaponPicture(entry: CodexEntry)}
	{#if entry.weapon}
		{#key entry.weapon}
			<div class="game-well">
				<canvas
					class="block aspect-square w-full"
					aria-label="The {entry.name}, turning"
					{@attach turning(WEAPONS[entry.weapon])}
				></canvas>
			</div>
		{/key}
	{/if}
{/snippet}

<GameWindow title="Codex" size="full" {onclose}>
	{#snippet tools()}
		{#if dates}
			<button
				class="game-btn-secondary max-sm:hidden"
				aria-pressed={shown === DATES && !search.trim()}
				onclick={() => {
					shown = shown === DATES ? 'ships' : DATES;
					search = '';
				}}>Added and changed</button
			>
		{/if}
		<input
			class="game-field w-36 sm:w-56"
			type="search"
			placeholder="Search everything"
			aria-label="Search the Codex"
			bind:value={search}
		/>
	{/snippet}
	<TuneTabs
		label="What to look up"
		sticky={false}
		tabs={sections.map(({ id, title, entries }) => [id, title, entries.length] as const)}
		tab={search.trim() ? null : shown}
		onpick={(id) => {
			shown = id;
			search = '';
		}}
	/>
	{#if search.trim()}
		{#key search}
			<CodexBrowser
				entries={found}
				noun="entry"
				{admin}
				onsave={send}
				visual={weaponPicture}
				mark={makerMark}
			/>
		{/key}
	{:else if shown === DATES && dates}
		<CodexDates {dates} />
	{:else if shown === 'ships'}
		<CodexShips
			entries={section.entries}
			{admin}
			start={start?.tab === 'ships' ? start.id : undefined}
			{preview}
			{onrelease}
			onsave={send}
		/>
	{:else if shown === 'systems'}
		<CodexMap
			{admin}
			{current}
			{explored}
			start={start?.tab === 'systems' ? start.id : undefined}
			entries={section.entries}
			{onrelease}
		/>
	{:else}
		{#key shown}
			<CodexBrowser
				entries={section.entries}
				noun={section.title.toLowerCase().replace(/s$/, '')}
				{admin}
				onsave={send}
				visual={shown === 'weapons'
					? weaponPicture
					: shown === 'places'
						? planetPicture
						: undefined}
				thumb={shown === 'weapons' ? weaponThumb : undefined}
				mark={makerMark}
				tuner={!admin
					? undefined
					: shown === 'weapons'
						? weaponTuner
						: shown === 'factions'
							? liveryEditor
							: undefined}
			/>
		{/key}
	{/if}
</GameWindow>
