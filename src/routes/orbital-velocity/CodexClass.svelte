<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { CAREERS, careerShips } from '$lib/data/orbitalVelocity/careers';
	import { classBuffs } from '$lib/data/orbitalVelocity/classBuffs';
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexEntry, CodexSection } from '$lib/data/orbitalVelocity/codexTypes';
	import { recordsOn } from '$lib/data/orbitalVelocity/gameEdits';
	import type { ShipClassId } from '$lib/types/orbitalVelocity';
	import { CAREER_ICONS } from './careerIcons';
	import CodexBuffs from './CodexBuffs.svelte';
	import CodexComments from './CodexComments.svelte';
	import CodexForm from './CodexForm.svelte';
	import CodexList from './CodexList.svelte';
	import CodexShipCard from './CodexShipCard.svelte';
	import CodexStage from './CodexStage.svelte';
	import CodexText from './CodexText.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';

	interface Props
		extends Pick<
			ComponentProps<typeof CodexStage>,
			'preview' | 'previewWeapon' | 'previewCaptain'
		> {
		section: CodexSection;
		/** The page of a class of ships. */
		entry: CodexEntry;
		links: CodexLinks;
		/** Shows the tools for other pilots' comments. */
		admin: boolean;
		/** Shows the controls for changing its story. */
		creator: boolean;
		comments: boolean;
		onopen: (page: CodexPage) => void;
		/** Called once a change is saved. */
		onchange: () => void;
	}

	let {
		section,
		entry,
		links,
		admin,
		creator,
		comments,
		preview,
		previewWeapon,
		previewCaptain,
		onopen,
		onchange
	}: Props = $props();

	let editing = $state(false);
	let chosen = $state<ShipClassId>();

	const page = $derived({ section: section.id, id: entry.id });
	const career = $derived(CAREERS.find(({ id }) => id === entry.id)!);
	/** Its ships that this pilot may read about, the best last. */
	const ships = $derived(careerShips(career).filter(({ id }) => links.find('ships', id)));
	const ship = $derived(
		ships.find(({ id }) => id === chosen) ?? ships.findLast(({ special }) => !special) ?? ships[0]
	);
	const shown = $derived(ship && links.find('ships', ship.id));
	const buffs = $derived(ship ? classBuffs(ship.id) : []);
	const mentions = $derived(links.mentionsOf(page, entry));
</script>

<article class="m-0 flex flex-col gap-7">
	<div class="grays flex flex-col gap-6 lg:flex-row lg:gap-8">
		{#if ship && shown}
			<div class="flex w-full max-w-sm shrink-0 flex-col gap-2 max-lg:order-1 lg:w-88">
				<div class="relative">
					<CodexStage
						entry={shown.entry}
						section="ships"
						{preview}
						{previewWeapon}
						{previewCaptain}
					/>
					<div class="absolute inset-x-3 bottom-3 flex items-end justify-between gap-3">
						<span class="game-title game-title-small min-w-0 wrap-break-word">{ship.name}</span>
						<button
							class="game-btn-secondary game-btn-small shrink-0"
							onclick={() => onopen({ section: 'ships', id: ship.id })}
						>
							Read about it
						</button>
					</div>
				</div>
				<dl class="numbers m-0 grid gap-2">
					{#each career.stats as { label, unit, value } (label)}
						<div class="game-readout">
							<dt class="game-label">{label}</dt>
							<dd class="game-text m-0 text-lg leading-none text-white tabular-nums">
								{value(ship).toLocaleString('en-US')}
								{#if unit}<span class="text-sm text-orb-subtle">{unit}</span>{/if}
							</dd>
						</div>
					{/each}
				</dl>
			</div>
		{/if}
		<div class="flex min-w-0 flex-1 flex-col gap-5">
			<header class="flex flex-wrap items-center gap-x-6 gap-y-3">
				<div class="flex items-center gap-3">
					<StatusIcon icon={CAREER_ICONS[career.id]} class="size-10 shrink-0 text-white" />
					<div>
						<p class="game-kicker">Class</p>
						<h3 class="game-title">{entry.name}</h3>
					</div>
				</div>
				{#if creator}
					<button
						class="game-tone-creator game-btn-secondary game-btn-small"
						aria-pressed={editing}
						onclick={() => (editing = !editing)}
					>
						Edit
					</button>
				{/if}
			</header>
			{#if creator && editing}
				<CodexForm records={recordsOn(section.id, entry)} {onchange} />
			{/if}
			{#if entry.description}
				<p class="m-0 max-w-3xl text-xl leading-relaxed text-white">
					<CodexText parts={links.inText(entry.description, page)} {onopen} />
				</p>
			{/if}
			{#each entry.story ?? [] as line, at (at)}
				<p class="m-0 max-w-3xl text-lg leading-relaxed whitespace-pre-line text-orb-muted">
					<CodexText parts={links.inText(line, page)} {onopen} />
				</p>
			{/each}
			<section class="m-0 flex flex-col gap-3">
				<h4 class="game-heading m-0">Class bonuses</h4>
				{#if buffs.length}
					<CodexBuffs {buffs} />
				{:else}
					<p class="m-0 text-orb-muted">This class has none.</p>
				{/if}
			</section>
		</div>
	</div>
	{#if ships.length}
		<section class="m-0 flex flex-col gap-3">
			<h4 class="game-heading m-0">
				Ships
				<span class="text-sm tracking-normal text-orb-subtle tabular-nums">{ships.length}</span>
			</h4>
			<ul
				class="ships m-0 grid list-none gap-2 p-0"
				style:--across={Math.max(6, ships.length)}
				aria-label="Ships"
			>
				{#each ships as option (option.id)}
					<li class="m-0">
						<CodexShipCard
							ship={option}
							secret={links.find('ships', option.id)?.entry.secret}
							picked={option.id === ship?.id}
							onpick={() => (chosen = option.id)}
						/>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
	{#if mentions.length}
		<CodexList title="Mentioned in" found={mentions} {onopen} />
	{/if}
	{#if comments}
		<div class="grays">
			<CodexComments page="{section.id}:{entry.id}" {admin} wide />
		</div>
	{/if}
</article>

<style>
	/* Gray for what's only read, so that blue is left for what can be pressed. */
	.grays {
		--orb-muted: color-mix(in srgb, white 60%, #8f9bab);
		--orb-subtle: color-mix(in srgb, white 12%, #8f9bab);
	}

	.grays :global(.text-orb-muted) {
		color: var(--orb-muted);
	}

	.grays :global(.text-orb-subtle) {
		color: var(--orb-subtle);
	}

	.numbers {
		grid-template-columns: repeat(auto-fit, minmax(6rem, 1fr));
	}

	.ships {
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
	}

	@media (min-width: 80rem) {
		.ships {
			grid-template-columns: repeat(var(--across), minmax(0, 15rem));
		}
	}
</style>
