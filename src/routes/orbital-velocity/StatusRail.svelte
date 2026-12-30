<script module lang="ts">
	export type StatusTab =
		| 'pilot'
		| 'stats'
		| 'careers'
		| 'skills'
		| 'achievements'
		| 'artifacts'
		| 'stamps'
		| 'cards'
		| 'ship'
		| 'weapons'
		| 'cargo'
		| 'crew'
		| 'escorts'
		| 'standing'
		| 'missions'
		| 'notes'
		| 'log';
</script>

<script lang="ts">
	import { shipNameOf } from '$lib/data/orbitalVelocity/hangar';
	import { shipPicture } from '$lib/data/orbitalVelocity/pictures';
	import type { PilotHelmet, SavedShip } from '$lib/types/orbitalVelocity';
	import Blocks from './ui/Blocks.svelte';
	import HelmetView from './ui/HelmetView.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';

	interface Props {
		pilot: string;
		helmet: PilotHelmet;
		/** What their combat rating is called, or null to leave it out. */
		rating: string | null;
		admin: boolean;
		ship: SavedShip;
		/** The shares of its shield and hull that are left, 0 to 1. */
		shield: number;
		hull: number;
		/** What to show beside a page's name, such as how many there are. */
		counts: Partial<Record<StatusTab, string>>;
		tab: StatusTab;
	}

	let {
		pilot,
		helmet,
		rating,
		admin,
		ship,
		shield,
		hull,
		counts,
		tab = $bindable()
	}: Props = $props();

	const BLOCKS = 10;
	const lit = (share: number) => (share > 0 ? Math.max(1, Math.round(share * BLOCKS)) : 0);
	const NAMES = {
		stats: 'Stats',
		careers: 'Careers',
		skills: 'Skills',
		achievements: 'Achievements',
		artifacts: 'Artifacts',
		stamps: 'Stamps',
		cards: 'Cards',
		weapons: 'Weapons',
		cargo: 'Cargo',
		crew: 'Crew',
		escorts: 'Escorts',
		standing: 'Standing',
		missions: 'Missions',
		notes: 'Notes',
		log: 'Captain’s log'
	};
	type Page = keyof typeof NAMES;

	let list: HTMLElement;

	$effect(() => {
		void tab;
		list
			.querySelector('[aria-selected="true"]')
			?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	});

	/** Up and down move between pages, and so do left and right, as the list lies flat on a phone. */
	function onkeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
		const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
		if (!step) return;
		const buttons = [...event.currentTarget.querySelectorAll('button')];
		const at = buttons.findIndex((button) => button === document.activeElement);
		if (at < 0) return;
		event.preventDefault();
		event.stopPropagation();
		const next = buttons[(at + step + buttons.length) % buttons.length];
		next.focus();
		next.click();
	}
</script>

{#snippet pages(ids: Page[])}
	{#each ids as id (id)}
		<button
			class={['game-menu-item page', id === 'careers' && 'game-tone-admin']}
			role="tab"
			aria-selected={tab === id}
			tabindex={tab === id ? 0 : -1}
			onclick={() => (tab = id)}
		>
			<StatusIcon icon={id === 'careers' ? 'career' : id} class="size-4.5" />
			<span class="flex-1">{NAMES[id]}</span>
			{#if counts[id]}
				<span class="text-sm text-orb-subtle tabular-nums">{counts[id]}</span>
			{/if}
		</button>
	{/each}
{/snippet}

<div
	class="flex shrink-0 overflow-auto max-lg:gap-0.5 max-lg:border-b max-lg:border-border-faint max-lg:pb-2 lg:w-52 lg:flex-col lg:gap-px lg:pr-1"
	bind:this={list}
	role="tablist"
	tabindex="-1"
	aria-label="Status"
	{onkeydown}
>
	<button
		class="game-tile card"
		role="tab"
		aria-selected={tab === 'pilot'}
		aria-current={tab === 'pilot'}
		tabindex={tab === 'pilot' ? 0 : -1}
		onclick={() => (tab = 'pilot')}
	>
		<HelmetView {helmet} bare class="size-15 shrink-0 max-lg:hidden" />
		<span class="min-w-0 flex-1">
			<span class="game-text block truncate text-lg leading-tight text-white">{pilot}</span>
			{#if rating}
				<span class="block truncate text-sm text-orb-highlight max-lg:hidden">{rating}</span>
			{/if}
		</span>
	</button>
	{@render pages(admin ? ['stats', 'careers', 'skills'] : ['stats', 'skills'])}

	<button
		class="game-tile card lg:mt-2"
		role="tab"
		aria-selected={tab === 'ship'}
		aria-current={tab === 'ship'}
		tabindex={tab === 'ship' ? 0 : -1}
		onclick={() => (tab = 'ship')}
	>
		<img
			src={shipPicture(ship.shipClass)}
			alt=""
			class="size-15 shrink-0 object-contain p-1 max-lg:hidden"
			draggable="false"
		/>
		<span class="flex min-w-0 flex-1 flex-col gap-1">
			<span class="game-text truncate text-lg leading-tight text-white">{shipNameOf(ship)}</span>
			<span class="flex flex-col gap-1 max-lg:hidden">
				<Blocks lit={lit(shield)} of={BLOCKS} tone="var(--game-shield)" />
				<Blocks lit={lit(hull)} of={BLOCKS} tone="var(--game-hull)" />
			</span>
		</span>
	</button>
	{@render pages(['weapons', 'cargo'])}

	<div class="game-heading mt-2 max-lg:hidden" role="presentation">People</div>
	{@render pages(['crew', 'escorts', 'standing'])}

	<div class="game-heading mt-2 max-lg:hidden" role="presentation">Log</div>
	{@render pages(['missions', 'notes', 'log'])}

	<div class="game-heading mt-2 max-lg:hidden" role="presentation">Collections</div>
	{@render pages(['achievements', 'artifacts', 'stamps', 'cards'])}
</div>

<style>
	.card.card {
		flex-shrink: 0;
		padding: 0.25rem 0.625rem 0.25rem 0.25rem;
	}

	.page {
		flex-shrink: 0;
		gap: 0.625rem;
	}

	.page[aria-selected='true'] {
		border-left-color: var(--orb-highlight);
		background: var(--game-lit-strong);
		color: white;
	}

	@media (width < 64rem) {
		.card.card,
		.page {
			width: auto;
			padding-inline: 0.75rem;
		}
	}
</style>
