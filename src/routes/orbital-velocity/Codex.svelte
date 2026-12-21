<script lang="ts">
	import { untrack } from 'svelte';
	import { CODEX_RECORDS, codexSections, type CodexEntry } from '$lib/data/orbitalVelocity/codex';
	import type { CodexEdit } from '$lib/data/orbitalVelocity/codexEdits';
	import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
	import type { ShipClass, StarSystem, Weapon } from '$lib/types/orbitalVelocity';
	import CodexBrowser from './CodexBrowser.svelte';
	import CodexMap from './CodexMap.svelte';
	import CodexShips from './CodexShips.svelte';
	import GameWindow from './GameWindow.svelte';
	import { planetView } from './planetView';
	import WeaponTuner from './WeaponTuner.svelte';

	/** Size of the weapon pictures on the cards, in CSS pixels. */
	const THUMB = 80;

	/** How fast weapons turn in their pictures, in radians a second. */
	const SPIN = 0.6;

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
		return codexSections(admin);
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

	function still(weapon: Weapon) {
		return (canvas: HTMLCanvasElement) => {
			const dpr = window.devicePixelRatio || 1;
			canvas.width = canvas.height = Math.round(THUMB * dpr);
			const ctx = canvas.getContext('2d')!;
			ctx.scale(dpr, dpr);
			// The models may still be loading, on the title screen.
			let frame = 0;
			const draw = () => {
				if (!previewWeapon(ctx, weapon, THUMB, 2.3, 1.0)) frame = requestAnimationFrame(draw);
			};
			draw();
			return () => cancelAnimationFrame(frame);
		};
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
		<canvas class="mx-auto block size-20" aria-hidden="true" {@attach still(WEAPONS[entry.weapon])}
		></canvas>
	{/if}
{/snippet}

{#snippet weaponTuner({ weapon, name }: CodexEntry)}
	{#if weapon}
		{#key weapon}
			<div class="border-t border-border-faint pt-3">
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

{#snippet planetPicture(entry: CodexEntry)}
	{#if entry.planet}
		{#key entry.id}
			<div class="border border-border-faint bg-black/40">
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
			<div class="border border-border-faint bg-black/40">
				<canvas
					class="block aspect-square w-full"
					aria-label="The {entry.name}, turning"
					{@attach turning(WEAPONS[entry.weapon])}
				></canvas>
			</div>
		{/key}
	{/if}
{/snippet}

<GameWindow title="Codex" size="full" tall>
	<div class="flex flex-wrap items-center gap-2">
		{#each sections as { id, title, entries: all } (id)}
			<button
				class="game-btn-filter inline-flex items-center gap-2"
				aria-pressed={!search && shown === id}
				onclick={() => {
					shown = id;
					search = '';
				}}
			>
				{title} <span class="text-orb-subtle">{all.length}</span>
			</button>
		{/each}
		<input
			class="game-field ml-auto w-48 px-2 py-1"
			type="search"
			placeholder="Search everything"
			aria-label="Search the Codex"
			bind:value={search}
		/>
	</div>
	{#if search.trim()}
		{#key search}
			<CodexBrowser entries={found} noun="entry" {admin} onsave={send} visual={weaponPicture} />
		{/key}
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
				tuner={admin && shown === 'weapons' ? weaponTuner : undefined}
			/>
		{/key}
	{/if}
	{#snippet actions()}
		<button class="game-btn-secondary" onclick={onclose}>Close</button>
	{/snippet}
</GameWindow>
