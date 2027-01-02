<script lang="ts">
	import { onDestroy, type ComponentProps } from 'svelte';
	import { page as site } from '$app/state';
	import { CAREERS } from '$lib/data/orbitalVelocity/careers';
	import { classBuffs } from '$lib/data/orbitalVelocity/classBuffs';
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexEntry, CodexSection } from '$lib/data/orbitalVelocity/codexTypes';
	import { humanHeight } from '$lib/data/orbitalVelocity/humanHeight';
	import { STAGES } from '$lib/data/orbitalVelocity/loads';
	import { recordsOn } from '$lib/data/orbitalVelocity/gameEdits';
	import { shipBars } from '$lib/data/orbitalVelocity/shipBars';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { classLabel, sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import { sizePerks } from '$lib/data/orbitalVelocity/sizeNotes';
	import type { FactionId, ShipClassId } from '$lib/types/orbitalVelocity';
	import { CAREER_ICONS } from './careerIcons';
	import CodexBuffs from './CodexBuffs.svelte';
	import CodexComments from './CodexComments.svelte';
	import CodexForm from './CodexForm.svelte';
	import CodexList from './CodexList.svelte';
	import CodexStage from './CodexStage.svelte';
	import CodexTalkButton from './CodexTalkButton.svelte';
	import CodexText from './CodexText.svelte';
	import HumanHeight from './HumanHeight.svelte';
	import type { NpcLook } from './npcLooks';
	import { TOOLS } from './screens';
	import ShipLookControls from './ShipLookControls.svelte';
	import { reachOfPicture, type Pose, type Reach } from './shipReach';
	import Human from './ui/Human.svelte';
	import Blocks from './ui/Blocks.svelte';
	import Gauges, { type Gauge } from './ui/Gauges.svelte';
	import Late from './ui/Late.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';

	/** The panels: which numbers are drawn as bars, and which facts go under them. */
	const PANELS: { title: string; bars: [string, Partial<Gauge>?][]; facts?: string[] }[] = [
		{
			title: 'Flight',
			bars: [['Top speed'], ['Acceleration'], ['Turning']],
			facts: ['Retro thrusters', 'Inertia dampeners']
		},
		{
			title: 'Protection',
			bars: [
				['Hull', { tone: 'var(--game-hull)', scale: 'wide' }],
				['Shield', { tone: 'var(--game-shield)', scale: 'wide' }]
			],
			facts: ['Mass']
		},
		{
			title: 'Weapons',
			bars: [
				['Guns', { scale: 'count' }],
				['Turrets', { scale: 'count' }],
				['Secondaries', { scale: 'count' }]
			]
		},
		{
			title: 'Room',
			bars: [
				['Cargo', { scale: 'wide' }],
				['Passengers', { scale: 'wide' }],
				['Upgrade space', { scale: 'wide' }],
				['Crew seats', { scale: 'count' }]
			],
			facts: ['Specialty cargo', 'Most specialty cargo', 'Hangar bay']
		},
		{
			title: 'Fuel',
			bars: [['Fuel', { label: 'Jumps', scale: 'count' }]],
			facts: ['Fuel for a jump']
		}
	];
	/** What's at the top of the page, or in a panel under another name. */
	const ELSEWHERE = ['Class', 'Size', 'Maker', 'Tier', 'Price', 'Jumps'];
	const PLACED = new Set([
		...ELSEWHERE,
		...PANELS.flatMap(({ bars, facts = [] }) => [...bars.map(([label]) => label), ...facts])
	]);

	interface Props
		extends Pick<
			ComponentProps<typeof CodexStage>,
			'preview' | 'previewWeapon' | 'previewCaptain'
		> {
		section: CodexSection;
		/** The page of a ship. */
		entry: CodexEntry;
		links: CodexLinks;
		/** Shows the tools for other pilots' comments. */
		admin: boolean;
		/** Shows the controls for changing its texts and numbers. */
		creator: boolean;
		/** Shows the tuner, which writes the game's source files. */
		local: boolean;
		comments: boolean;
		/** Whether the ship is being compared to a person. */
		measuring: boolean;
		onopen: (page: CodexPage) => void;
		/** Called once a change is saved. */
		onchange: () => void;
		/** Called when a slider is let go. */
		onrelease: () => void;
	}

	let {
		section,
		entry,
		links,
		admin,
		creator,
		local,
		comments,
		measuring = $bindable(),
		preview,
		previewWeapon,
		previewCaptain,
		onopen,
		onchange,
		onrelease
	}: Props = $props();

	/** How much of its square `preview` fills with a ship's length. */
	const FILLS = 0.8;

	let drawn = $state(false);
	let full = $state(STAGES);
	let variation = $state.raw<NpcLook | null>(null);
	onDestroy(() => (measuring = false));

	/** Draws the ship posed `as` onto a canvas cut to its `reach`, at `scale` pixels a unit. */
	function print(canvas: HTMLCanvasElement, reach: Reach, scale: number, as: Pose) {
		canvas.width = Math.ceil((reach.left + reach.right) * scale);
		canvas.height = Math.ceil((reach.top + reach.bottom) * scale);
		const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
		const size = (ship.stats.length * scale) / FILLS;
		ctx.setTransform(1, 0, 0, 1, reach.left * scale - size / 2, reach.top * scale - size / 2);
		preview(ctx, ship, size, as.angle, 'measured', as.tilt);
		return ctx;
	}

	/** How far the ship reaches when it's posed `as`, drawn with `detail` pixels to its length. */
	function measure(as: Pose, detail: number): Reach {
		const { length } = ship.stats;
		const half = length * 0.75;
		const all = { left: half, right: half, top: half, bottom: half };
		const canvas = document.createElement('canvas');
		return reachOfPicture(print(canvas, all, detail / length, as), half, detail / length);
	}

	function onkeydowncapture(event: KeyboardEvent) {
		if (!measuring || event.key !== 'Escape') return;
		event.preventDefault();
		event.stopImmediatePropagation();
		measuring = false;
	}

	let editing = $state(false);
	let tuning = $state(false);
	let faction = $state<FactionId | null>(null);
	/** Bumped as the tuner changes the ship in place, so the bars follow. */
	let version = $state(0);
	let talk = $state<HTMLElement>();
	let count = $state('');

	const page = $derived({ section: section.id, id: entry.id });
	const ship = $derived(SHIPS[entry.id as ShipClassId]);
	const career = $derived(CAREERS.find(({ id }) => id === ship.career));
	const buffs = $derived(classBuffs(ship.id));
	const size = $derived(sizePerks(ship));
	const facts = $derived(new Map(entry.facts));
	const panels = $derived.by(() => {
		void version;
		const numbers = new Map(shipBars(ship).map((bar) => [bar.label, bar]));
		return PANELS.map(({ title, bars, facts: labels = [] }) => ({
			title,
			gauges: bars.map(([label, more]): Gauge => ({ ...numbers.get(label)!, ...more })),
			facts: labels.flatMap((label) => {
				const value = facts.get(label);
				return value ? [{ label, value }] : [];
			})
		}));
	});
	const others = $derived(
		entry.facts
			.filter(([label]) => !PLACED.has(label))
			.map(([label, value]) => ({ label, value, list: links.listOf(value) }))
	);
	const brief = $derived(others.filter(({ list }) => !list));
	const captains = $derived(
		(entry.captains ?? []).map((id) => links.find('pilots', id)).filter((one) => !!one)
	);
	const mentions = $derived(
		links.mentionsOf(page, entry).filter((found) => !captains.includes(found))
	);
	/** With only a line to say who can comment, they don't need a column. */
	const beside = $derived(comments && !!site.data.user);
</script>

<svelte:window {onkeydowncapture} />

{#snippet pairs(rows: { label: string; value: string }[])}
	<dl class="m-0 flex flex-col gap-1.5">
		{#each rows as { label, value }, at (at)}
			<div class="flex items-baseline justify-between gap-4">
				<dt class="text-orb-highlight">{label}</dt>
				<dd class="m-0 text-right text-white">
					<CodexText parts={links.inList(value, page)} {onopen} />
				</dd>
			</div>
		{/each}
	</dl>
{/snippet}

<article class="m-0 flex flex-col gap-7">
	<div class="hero relative flex flex-col">
		<div class="behind">
			<div class={['ship', tuning && 'lg:sticky lg:top-0']}>
				<CodexStage
					{entry}
					section={section.id}
					bare
					as={{ variation, full }}
					ondrawn={() => (drawn = true)}
					{preview}
					{previewWeapon}
					{previewCaptain}
				/>
			</div>
		</div>
		{#if drawn}
			<div
				class="z-10 flex flex-wrap items-center justify-center gap-4 max-lg:mb-5 lg:absolute lg:right-0 lg:bottom-0 lg:max-w-[42%] lg:justify-end lg:bg-bg-deep/75 lg:py-2 lg:pl-3"
			>
				<ShipLookControls {ship} bind:full bind:variation />
				<button
					class="game-btn-secondary game-btn-small inline-flex shrink-0 items-center gap-2"
					title="See it next to a person"
					onclick={() => (measuring = true)}
				>
					<Human class="h-5" />
					Human Height
				</button>
			</div>
		{/if}
		{#if measuring}
			<div class="absolute inset-x-0 top-0 z-20 h-full border border-(--orb-border) max-lg:max-h-[80dvh]">
				<HumanHeight
					inset
					name={entry.name}
					human={humanHeight(ship)}
					{measure}
					{print}
					onclose={() => (measuring = false)}
				/>
			</div>
		{/if}
		<div class="relative flex min-w-0 flex-col gap-5 lg:w-[56%]">
			<header class="flex flex-wrap items-end gap-x-6 gap-y-3">
				<div>
					<p class="game-kicker">{entry.group ?? section.title}</p>
					<h3 class="game-title">{entry.name}</h3>
					{#if entry.secret}
						<p class="game-tone-admin m-0 mt-2 text-orb-highlight">Players can’t see this page.</p>
					{/if}
				</div>
				<div class="flex flex-wrap gap-2">
					{#if comments}
						<CodexTalkButton {count} {talk} />
					{/if}
					{#if creator}
						<button
							class="game-tone-creator game-btn-secondary game-btn-small"
							aria-pressed={editing}
							onclick={() => (editing = !editing)}
						>
							Edit
						</button>
					{/if}
					{#if local}
						<button
							class="game-tone-admin game-btn-secondary game-btn-small"
							aria-pressed={tuning}
							onclick={() => (tuning = !tuning)}
						>
							Tune
						</button>
					{/if}
				</div>
			</header>
			<dl class="m-0 flex flex-wrap gap-x-8 gap-y-3">
				{#each ['Price', 'Tier', 'Class', 'Maker'] as label (label)}
					{@const value = facts.get(label)}
					{#if value}
						<div class="flex flex-col gap-1">
							<dt class="game-label">{label}</dt>
							<dd class="game-text m-0 text-xl leading-tight text-white tabular-nums">
								<CodexText parts={links.inList(value, page)} {onopen} />
							</dd>
						</div>
					{/if}
				{/each}
			</dl>
			{#if creator && editing}
				<CodexForm records={recordsOn(section.id, entry)} {onchange} />
			{/if}
			{#if local && tuning}
				<div class="game-tone-admin game-rule min-w-0" oninputcapture={() => version++}>
					<Late load={TOOLS.tuner}>
						{#snippet children(ShipTuner)}
							<ShipTuner
								inline
								shipClass={ship.id}
								onswap={(id) => onopen({ section: 'ships', id })}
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
			{/if}
			{#if entry.description}
				<p class="m-0 text-xl leading-relaxed whitespace-pre-line text-white">
					<CodexText parts={links.inText(entry.description, page)} {onopen} />
				</p>
			{/if}
			{#each [...(entry.story ?? []), entry.note ?? ''].filter(Boolean) as line, at (at)}
				<p class="m-0 text-lg leading-relaxed whitespace-pre-line text-orb-muted">
					<CodexText parts={links.inText(line, page)} {onopen} />
				</p>
			{/each}
			{#if career}
				<section class="m-0 flex flex-col gap-3">
					<h4 class="game-heading m-0">
						<StatusIcon icon={CAREER_ICONS[career.id]} class="size-5" />
						{career.name} class
					</h4>
					{#if buffs.length}
						<CodexBuffs {buffs} />
					{:else}
						<p class="m-0 text-orb-muted">{career.about}.</p>
					{/if}
				</section>
			{/if}
		</div>
	</div>
	<div class={['relative grid gap-7', beside && 'beside']}>
		<div class="flex min-w-0 flex-col gap-3">
			<h4 class="game-heading m-0">Stats</h4>
			<div class="panels grid gap-3">
				{#each panels as { title, gauges, facts } (title)}
					<section class="panel game-well m-0 flex flex-col gap-3 p-4">
						<h5 class="game-text m-0 text-lg leading-none text-white">{title}</h5>
						<div class="-mr-3"><Gauges {gauges} changes /></div>
						{#if facts.length}{@render pairs(facts)}{/if}
					</section>
				{/each}
				<section class="panel game-well m-0 flex flex-col gap-3 p-4">
					<h5 class="game-text m-0 text-lg leading-none text-white">
						<CodexText parts={links.inList(classLabel(sizeClassOf(ship)), page)} {onopen} />
					</h5>
					<dl class="m-0 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2">
						{#each size.bars as { label, value, lit, about } (label)}
							<dt class="game-label" title={about}>{label}</dt>
							<dd class="m-0"><Blocks {lit} /></dd>
							<dd class="game-text m-0 text-right text-lg leading-none text-white tabular-nums">
								{value}
							</dd>
						{/each}
					</dl>
					{#each size.lines as line (line)}
						<p class="m-0 text-orb-muted">{line}</p>
					{/each}
				</section>
			</div>
			{#if brief.length}
				<div class="px-4 py-1">{@render pairs(brief)}</div>
			{/if}
		</div>
		{#if comments}
			<div class="min-w-0" bind:this={talk}>
				<CodexComments page="{section.id}:{entry.id}" {admin} bind:count />
			</div>
		{/if}
	</div>
	{#each others as { label, list }, at (at)}
		{#if list}
			<CodexList title={label} found={list.found} rest={list.rest} {onopen} />
		{/if}
	{/each}
	{#if captains.length}
		<CodexList title="Captains who fly it" found={captains} {onopen} />
	{/if}
	{#if mentions.length}
		<CodexList title="Mentioned in" found={mentions} {onopen} />
	{/if}
</article>

<style>
	.ship {
		width: min(100%, 22rem);
		margin-inline: auto;
	}

	.panels {
		grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr));
	}

	@media (min-width: 64rem) {
		.hero {
			min-height: 29rem;
		}

		.behind {
			position: absolute;
			inset: 0 0 0 auto;
			width: min(62%, 40rem);
			pointer-events: none;
		}

		.ship {
			width: 100%;
			mask-image: linear-gradient(90deg, rgb(0 0 0 / 0.25), black 45%);
		}

		.panel {
			background: color-mix(in srgb, var(--orb-bg-deep) 82%, transparent);
		}
	}

	@media (min-width: 80rem) {
		.beside {
			grid-template-columns: minmax(0, 1fr) 24rem;
			align-items: start;
		}
	}
</style>
