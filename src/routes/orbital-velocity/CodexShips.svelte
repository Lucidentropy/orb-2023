<script lang="ts">
	import type { CodexEntry } from '$lib/data/orbitalVelocity/codex';
	import { MAKERS, type CodexEdit } from '$lib/data/orbitalVelocity/codexEdits';
	import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
	import { FLAGS, SPEC_NUMBERS, STAT_NUMBERS } from '$lib/data/orbitalVelocity/shipTuning';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { NumberControl } from '$lib/data/orbitalVelocity/tuning';
	import type { ShipClass, ShipClassId, ShipTuning } from '$lib/types/orbitalVelocity';
	import { saveTuning } from './saveTuning';
	import StatBars from './StatBars.svelte';
	import TuneSlider from './TuneSlider.svelte';

	/** Sizes of the pictures, in CSS pixels. */
	const TILE = 56;
	const LARGE = 360;
	/** How fast the large picture turns, in radians a second. */
	const SPIN = 0.45;

	interface Props {
		entries: CodexEntry[];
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
		/** Saves the Codex's own fields of a ship. */
		onsave: (entry: CodexEntry, values: CodexEdit) => Promise<void>;
	}

	let { entries, admin, preview, onrelease, onsave }: Props = $props();

	let picked = $state<ShipClassId>('shuttle');
	const entry = $derived(entries.find(({ id }) => id === picked) ?? entries[0]);
	const ship = $derived(SHIPS[entry.id as ShipClassId]);
	/** Bumped when a ship changes in place, so what's shown follows. */
	let version = $state(0);

	let editing = $state<{ values: CodexEdit; tuning: ShipTuning } | null>(null);
	let saving = $state(false);
	let problem = $state('');

	const all = Object.values(SHIPS);
	const degrees = (radians: number) => Math.round((radians * 180) / Math.PI);
	const row = (label: string, read: (ship: ShipClass) => number, unit?: string) => ({
		label,
		value: read(ship),
		most: Math.max(...all.map(read)),
		unit
	});
	const stats = $derived.by(() => {
		void version;
		return [
			row('Top speed', ({ stats }) => stats.maxSpeed),
			row('Acceleration', ({ stats }) => stats.acceleration),
			row('Turning', ({ stats }) => degrees(stats.turnRate), '°/s'),
			row('Shield', ({ specs }) => specs.shield),
			row('Hull', ({ specs }) => specs.health),
			row('Cargo', ({ specs }) => specs.cargo, ' t'),
			row('Fuel', ({ specs }) => specs.fuel),
			row('Mass', ({ specs }) => specs.mass, ' t'),
			row('Upgrade space', ({ specs }) => specs.upgradeSpace, ' t'),
			row('Guns', ({ specs }) => specs.guns),
			row('Turrets', ({ specs }) => specs.turrets)
		];
	});

	const tuningOf = ({ stats, exhaust, look, specs, flags }: ShipClass): ShipTuning =>
		structuredClone({ stats, exhaust, look, specs, flags });

	function pick(id: string) {
		cancel();
		picked = id as ShipClassId;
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
				if (!preview(ctx, shown, TILE)) frame = requestAnimationFrame(draw);
			};
			draw();
			return () => cancelAnimationFrame(frame);
		};
	}

	/** Keeps the large picture turning, redrawn every frame so changes show at once. */
	function spinning(canvas: HTMLCanvasElement) {
		const dpr = window.devicePixelRatio || 1;
		canvas.width = canvas.height = Math.round(LARGE * dpr);
		const ctx = canvas.getContext('2d')!;
		let frame = 0;
		const draw = (now: number) => {
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, LARGE, LARGE);
			preview(ctx, ship, LARGE, (now / 1000) * SPIN, 'codex');
			frame = requestAnimationFrame(draw);
		};
		frame = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(frame);
	}

	function startEditing() {
		if (!entry.values) return;
		editing = { values: { ...entry.values }, tuning: tuningOf(ship) };
		problem = '';
	}

	/** Changes the ship itself while editing, so the picture and bars show it. */
	function set<Part extends 'stats' | 'specs' | 'flags'>(
		part: Part,
		changes: Partial<ShipTuning[Part]>
	) {
		ship[part] = { ...ship[part], ...changes };
		version++;
	}

	function cancel() {
		if (editing) Object.assign(ship, editing.tuning);
		editing = null;
		version++;
	}

	async function save() {
		if (!editing) return;
		saving = true;
		problem = '';
		try {
			await Promise.all([
				onsave(entry, editing.values),
				saveTuning('ships', { shipClass: ship.id, ...tuningOf(ship) })
			]);
			editing = null;
			version++;
		} catch (err) {
			problem = `Couldn't save: ${err instanceof Error ? err.message : err}`;
		} finally {
			saving = false;
		}
	}
</script>

{#snippet sliders<Part extends 'stats' | 'specs'>(
	part: Part,
	controls: Record<keyof ShipTuning[Part], NumberControl>
)}
	{#each Object.entries(controls) as [key, control] (key)}
		<TuneSlider
			id="codex-{part}-{key}"
			control={control as NumberControl}
			value={ship[part][key as keyof ShipTuning[Part]] as number}
			onchange={(value) => set(part, { [key]: value } as Partial<ShipTuning[Part]>)}
			{onrelease}
		/>
	{/each}
{/snippet}

<div class="grid gap-4 md:grid-cols-[17rem_1fr]">
	<ul
		class="m-0 flex list-none flex-col gap-1.5 p-0 max-md:max-h-56 max-md:overflow-y-auto"
		aria-label="Ships"
	>
		{#each entries as option (option.id)}
			{@const shown = SHIPS[option.id as ShipClassId]}
			<li class="m-0">
				<button
					class="game-tile"
					aria-pressed={option.id === entry.id}
					onclick={() => pick(option.id)}
				>
					<canvas class="size-14 shrink-0" aria-hidden="true" {@attach picture(shown)}></canvas>
					<span class="min-w-0">
						<span class="game-text block text-lg leading-tight text-white">{option.name}</span>
						<span class="text-orb-muted">
							Tier {shown.tier} · {SHIP_MAKERS[shown.maker].name}
						</span>
					</span>
				</button>
			</li>
		{/each}
	</ul>
	<div class="flex min-w-0 flex-col gap-4 md:sticky md:top-0 md:self-start">
		<div class="grid gap-4 lg:grid-cols-[auto_1fr]">
			<div class="border border-border-faint bg-black/40">
				<canvas
					class="block size-90 max-w-full"
					aria-label="The {entry.name}, turning"
					{@attach spinning}
				></canvas>
			</div>
			<div class="flex min-w-0 flex-col items-start gap-2">
				<div class="flex w-full items-baseline justify-between gap-3">
					<h3 class="game-title game-title-small">{entry.name}</h3>
					{#if admin && !editing}
						<button class="btn-secondary px-2 py-0.5" onclick={startEditing}>Edit</button>
					{/if}
				</div>
				<p class="m-0 text-orb-highlight">{entry.description}</p>
				<p class="m-0 text-orb-muted">
					Built by {SHIP_MAKERS[ship.maker].name}. {SHIP_MAKERS[ship.maker].description}
				</p>
				<dl class="m-0 grid grid-cols-[auto_1fr] gap-x-4 text-sm">
					{#each entry.facts.filter( ([label]) => ['Tier', 'Price', 'Retro thrusters'].includes(label) ) as [label, value] (label)}
						<dt class="text-orb-subtle">{label}</dt>
						<dd class="m-0 text-orb-highlight">{value}</dd>
					{/each}
					<dt class="text-orb-subtle">Hangar bay</dt>
					<dd class="m-0 text-orb-highlight">
						{ship.flags.canHaveHangarBay
							? 'Can carry fighters'
							: ship.flags.fitsInHangarBay
								? 'Fits in one'
								: 'No'}
					</dd>
				</dl>
			</div>
		</div>
		<StatBars {stats} />
		{#if editing}
			<form
				class="flex flex-col gap-4 border-t border-border-faint pt-4"
				onsubmit={(event) => {
					event.preventDefault();
					void save();
				}}
			>
				<div class="grid gap-3 sm:grid-cols-2">
					<label class="flex flex-col gap-1">
						<span class="text-orb-muted">Name</span>
						<input class="field-input px-2 py-1" bind:value={editing.values.name} />
					</label>
					<div class="grid grid-cols-2 gap-3">
						<label class="flex flex-col gap-1">
							<span class="text-orb-muted">Tier</span>
							<input
								class="field-input px-2 py-1"
								type="number"
								min="0"
								bind:value={editing.values.tier}
							/>
						</label>
						<label class="flex flex-col gap-1">
							<span class="text-orb-muted">Maker</span>
							<select class="field-input px-2 py-1" bind:value={editing.values.maker}>
								{#each MAKERS as id (id)}
									<option value={id}>{SHIP_MAKERS[id].name}</option>
								{/each}
							</select>
						</label>
					</div>
					<label class="flex flex-col gap-1 sm:col-span-2">
						<span class="text-orb-muted">Description</span>
						<textarea class="field-input px-2 py-1" rows="2" bind:value={editing.values.description}
						></textarea>
					</label>
				</div>
				<div class="grid gap-x-6 gap-y-2 lg:grid-cols-2">
					<div class="flex flex-col gap-2">
						<p class="section-label m-0">Flight</p>
						{@render sliders('stats', STAT_NUMBERS)}
					</div>
					<div class="flex flex-col gap-2">
						<p class="section-label m-0">Specs</p>
						{@render sliders('specs', SPEC_NUMBERS)}
					</div>
				</div>
				<div class="flex flex-wrap gap-x-6 gap-y-2">
					{#each Object.entries(FLAGS) as [key, label] (key)}
						<label class="check">
							<input
								class="check-input"
								type="checkbox"
								checked={ship.flags[key as keyof typeof FLAGS]}
								onchange={(event) => set('flags', { [key]: event.currentTarget.checked })}
							/>
							{label}
						</label>
					{/each}
				</div>
				<p class="m-0 text-orb-muted">
					Its look and exhaust are changed in Tune ship, while flying it.
				</p>
				{#if problem}
					<p class="alert-error m-0">{problem}</p>
				{/if}
				<div class="flex gap-2">
					<button class="btn-primary" type="submit" disabled={saving}>Save</button>
					<button class="btn-secondary" type="button" onclick={cancel}>Cancel</button>
				</div>
			</form>
		{/if}
	</div>
</div>
