<script lang="ts">
	import EntryDetails from './ui/EntryDetails.svelte';
	import { untrack } from 'svelte';
	import type { CodexEntry } from '$lib/data/orbitalVelocity/codex';
	import { MAKERS, type CodexEdit } from '$lib/data/orbitalVelocity/codexEdits';
	import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
	import { hangarBay, shipBars } from '$lib/data/orbitalVelocity/shipBars';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { FactionId, ShipClass, ShipClassId } from '$lib/types/orbitalVelocity';
	import CodexCards from './CodexCards.svelte';
	import { TOOLS } from './screens';
	import Late from './ui/Late.svelte';
	import StatBars from './ui/StatBars.svelte';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';

	/** Size of the pictures in the list, in CSS pixels. */
	const TILE = 80;
	/** The heading and camera lean of the pictures on the cards. */
	const THREE_QUARTER = { angle: 2.3, tilt: 1.0 };
	/** How fast the large picture turns, in radians a second. */
	const SPIN = 0.45;

	interface Props {
		entries: CodexEntry[];
		admin: boolean;
		/** The ship to show first. */
		start?: string;
		/** Draws a ship in the middle of a square canvas `size` CSS pixels wide. Returns false until it can. */
		preview: (
			ctx: CanvasRenderingContext2D,
			ship: ShipClass,
			size: number,
			angle?: number,
			id?: string,
			tilt?: number
		) => boolean;
		/** Called when a slider is let go. */
		onrelease: () => void;
		/** Saves the Codex's own fields of a ship. */
		onsave: (entry: CodexEntry, values: CodexEdit) => Promise<void>;
	}

	let { entries, admin, start, preview, onrelease, onsave }: Props = $props();

	let picked = $state(untrack(() => start) ?? 'shuttle');
	const index = $derived(
		Math.max(
			0,
			entries.findIndex(({ id }) => id === picked)
		)
	);
	const entry = $derived(entries[index]);
	const ship = $derived(SHIPS[entry.id as ShipClassId]);
	/** Bumped as the tuner changes a ship in place, so the bars follow. */
	let version = $state(0);
	let tuning = $state(false);
	let faction = $state<FactionId | null>(null);

	let naming = $state<CodexEdit | null>(null);
	let saving = $state(false);
	let problem = $state('');

	const stats = $derived.by(() => {
		void version;
		return shipBars(ship);
	});

	function pick(id: string) {
		picked = id;
		naming = null;
		problem = '';
	}

	function picture(shown: ShipClass) {
		return (canvas: HTMLCanvasElement) => {
			const dpr = window.devicePixelRatio || 1;
			canvas.width = canvas.height = Math.round(TILE * dpr);
			const ctx = canvas.getContext('2d')!;
			ctx.scale(dpr, dpr);
			// The ships may still be loading, on the title screen.
			let frame = 0;
			const draw = () => {
				if (!preview(ctx, shown, TILE, THREE_QUARTER.angle, 'preview', THREE_QUARTER.tilt))
					frame = requestAnimationFrame(draw);
			};
			draw();
			return () => cancelAnimationFrame(frame);
		};
	}

	/** Keeps the large picture turning at the canvas's own size, redrawn every frame so changes show at once. */
	function spinning(canvas: HTMLCanvasElement) {
		const ctx = canvas.getContext('2d')!;
		let frame = 0;
		const draw = (now: number) => {
			const dpr = window.devicePixelRatio || 1;
			const size = canvas.clientWidth;
			const pixels = Math.round(size * dpr);
			if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, size, size);
			preview(ctx, ship, size, (now / 1000) * SPIN, 'codex');
			frame = requestAnimationFrame(draw);
		};
		frame = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(frame);
	}

	async function saveNames() {
		if (!naming) return;
		saving = true;
		problem = '';
		try {
			await onsave(entry, naming);
			naming = null;
		} catch (err) {
			problem = `Couldn't save: ${err instanceof Error ? err.message : err}`;
		} finally {
			saving = false;
		}
	}
</script>

{#snippet shipThumb(option: CodexEntry)}
	<canvas
		class="mx-auto block size-20"
		aria-hidden="true"
		{@attach picture(SHIPS[option.id as ShipClassId])}
	></canvas>
{/snippet}

<div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_30rem]">
	<div class="flex min-w-0 flex-col gap-3 lg:sticky lg:top-0 lg:order-2">
		{#if admin}
			<div class="flex justify-end gap-2">
				{#if !naming}
					<button
						class="game-btn-secondary game-btn-small"
						onclick={() => (naming = { ...entry.values })}>Edit names</button
					>
				{/if}
				<button
					class="game-btn-secondary game-btn-small"
					aria-pressed={tuning}
					onclick={() => (tuning = !tuning)}>{tuning ? 'Back to the list' : 'Tune'}</button
				>
			</div>
		{/if}
		<div class="game-well">
			<canvas
				class="block aspect-square w-full"
				aria-label="The {entry.name}, turning"
				{@attach spinning}
			></canvas>
		</div>
		{#if naming}
			<form
				class="flex flex-col gap-2"
				onsubmit={(event) => {
					event.preventDefault();
					void saveNames();
				}}
			>
				<label class="game-labelled">
					<span class="game-label">Name</span>
					<input class="game-field" bind:value={naming.name} />
				</label>
				<div class="grid grid-cols-2 gap-3">
					<label class="game-labelled">
						<span class="game-label">Tier</span>
						<input class="game-field" type="number" min="0" bind:value={naming.tier} />
					</label>
					<label class="game-labelled">
						<span class="game-label">Maker</span>
						<select class="game-field" bind:value={naming.maker}>
							{#each MAKERS as id (id)}
								<option value={id}>{SHIP_MAKERS[id].name}</option>
							{/each}
						</select>
					</label>
				</div>
				{#if !ship.special}
					<label class="game-labelled">
						<span class="game-label">Intended purpose</span>
						<input class="game-field" bind:value={naming.purpose} />
					</label>
				{/if}
				<label class="game-labelled">
					<span class="game-label">Description</span>
					<textarea class="game-field" rows="3" bind:value={naming.description}></textarea>
				</label>
				{#if problem}
					<p class="game-error m-0">{problem}</p>
				{/if}
				<div class="flex gap-2">
					<button class="game-btn-primary" type="submit" disabled={saving}>Save</button>
					<button class="game-btn-secondary" type="button" onclick={() => (naming = null)}
						>Cancel</button
					>
				</div>
			</form>
		{:else}
			<EntryDetails
				name={entry.name}
				tags={[
					{ label: sizeClassOf(ship).name },
					...(ship.special ? [{ label: 'Special', warning: true }] : [])
				]}
				description={entry.description}
				note="Built by {SHIP_MAKERS[ship.maker].name}. {SHIP_MAKERS[ship.maker].description}"
			>
				{#if entry.values?.purpose}
					<p class="m-0 text-sm text-orb-muted">Intended purpose: {entry.values.purpose}</p>
				{/if}
			</EntryDetails>
		{/if}
		<dl class="game-facts">
			{#each entry.facts.filter( ([label]) => ['Tier', 'Price', 'Retro thrusters'].includes(label) ) as [label, value] (label)}
				<dt>{label}</dt>
				<dd>{value}</dd>
			{/each}
			<dt>Hangar bay</dt>
			<dd>{hangarBay(ship)}</dd>
		</dl>
		<StatBars {stats} />
	</div>
	{#if admin && tuning}
		<div class="min-w-0" oninputcapture={() => version++}>
			<Late load={TOOLS.tuner}>
				{#snippet children(ShipTuner)}
					<ShipTuner
						inline
						shipClass={ship.id}
						onswap={(id) => pick(id)}
						onrelease={() => {
							version++;
							onrelease();
						}}
						onburn={() => {}}
						{faction}
						onfaction={(id) => (faction = id)}
					/>
				{/snippet}
			</Late>
		</div>
	{:else}
		<CodexCards
			{entries}
			picked={entry.id}
			noun="ship"
			onpick={pick}
			thumb={shipThumb}
			subtitle={({ id, values }) => {
				const shown = SHIPS[id as ShipClassId];
				const facts = [sizeClassOf(shown).name, `Tier ${shown.tier}`, values?.purpose];
				return facts.filter(Boolean).join(' · ');
			}}
		/>
	{/if}
</div>
