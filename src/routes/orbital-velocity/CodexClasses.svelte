<script lang="ts">
	import { CAREERS } from '$lib/data/orbitalVelocity/careers';
	import { classBuffs } from '$lib/data/orbitalVelocity/classBuffs';
	import {
		CLASS_GUIDES,
		classFacts,
		classShips,
		classTiers
	} from '$lib/data/orbitalVelocity/classGuide';
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexSection } from '$lib/data/orbitalVelocity/codexTypes';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { shipPrice } from '$lib/data/orbitalVelocity/prices';
	import { CAREER_ICONS } from './careerIcons';
	import CodexBuffs from './CodexBuffs.svelte';
	import CodexCards from './CodexCards.svelte';
	import CodexText from './CodexText.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';

	interface Props {
		section: CodexSection;
		links: CodexLinks;
		onopen: (page: CodexPage) => void;
	}

	let { section, links, onopen }: Props = $props();

	const parts: Record<string, HTMLElement> = $state({});

	const classes = $derived(
		CAREERS.flatMap((career) => {
			const best = classShips(career).at(-1);
			if (!best) return [];
			const { text, work, pages } = CLASS_GUIDES[career.id];
			return {
				career,
				text,
				buffs: classBuffs(best.id),
				facts: classFacts(career),
				tiers: classTiers(career),
				work: work.flatMap((id) => links.find('missions', id) ?? []),
				pages: pages.flatMap(({ section, id }) => (id && links.find(section, id)) || [])
			};
		})
	);

	function jumpTo({ id }: CodexPage) {
		const part = id && parts[id];
		if (!part) return;
		part.scrollIntoView();
		part.focus({ preventScroll: true });
	}
</script>

{#snippet link(page: CodexPage, text: string)}
	<CodexText parts={[{ text, to: page }]} {onopen} />
{/snippet}

<div class="flex flex-col gap-10">
	<div class="flex flex-col gap-5">
		{#each section.intro ?? [section.about] as line, at (at)}
			<p class="m-0 max-w-4xl text-lg text-orb-muted">{line}</p>
		{/each}
		<CodexCards
			label={section.title}
			entries={section.entries.map((entry) => ({ section: section.id, entry }))}
			onopen={jumpTo}
		/>
	</div>
	{#each classes as { career, text, buffs, facts, tiers, work, pages } (career.id)}
		<section
			class="part m-0 flex flex-col gap-4"
			tabindex="-1"
			aria-labelledby="class-{career.id}"
			bind:this={parts[career.id]}
		>
			<header class="flex flex-wrap items-center gap-x-4 gap-y-1">
				<StatusIcon icon={CAREER_ICONS[career.id]} class="size-8 shrink-0 text-white" />
				<h3 id="class-{career.id}" class="game-title game-title-small m-0">{career.name}</h3>
				<span class="text-lg">
					{@render link({ section: section.id, id: career.id }, 'See its ships up close')}
				</span>
			</header>
			<p class="m-0 max-w-4xl text-lg leading-relaxed text-white">{text}</p>
			<div class="columns">
				<CodexBuffs {buffs} plain />
				<dl class="m-0 flex flex-col gap-3">
					{#each facts as [label, value], at (at)}
						<div class="fact">
							<dt class="game-label">{label}</dt>
							<dd class="m-0 text-white">
								<CodexText parts={links.inList(value)} {onopen} />
							</dd>
						</div>
					{/each}
					{#if work.length}
						<div class="fact">
							<dt class="game-label">Good for</dt>
							<dd class="m-0 flex flex-wrap gap-x-4">
								{#each work as { section, entry } (entry.id)}
									{@render link({ section, id: entry.id }, entry.name)}
								{/each}
							</dd>
						</div>
					{/if}
					<div class="fact">
						<dt class="game-label">Ships</dt>
						<dd class="m-0 flex flex-col gap-1">
							{#each tiers as { tier, ships } (tier)}
								<div class="flex flex-wrap items-baseline gap-x-4">
									<span class="shrink-0" style:color="var(--game-tier-{tier})">Tier {tier}</span>
									{#each ships as ship (ship.id)}
										<span>
											{@render link({ section: 'ships', id: ship.id }, ship.name)}
											<span class="text-orb-muted">{formatCredits(shipPrice(ship.id))}</span>
										</span>
									{/each}
								</div>
							{/each}
						</dd>
					</div>
					{#if pages.length}
						<div class="fact">
							<dt class="game-label">Read more</dt>
							<dd class="m-0 flex flex-wrap gap-x-4">
								{#each pages as { section, entry } (entry.id)}
									{@render link({ section, id: entry.id }, entry.name)}
								{/each}
							</dd>
						</div>
					{/if}
				</dl>
			</div>
		</section>
	{/each}
</div>

<style>
	.part {
		scroll-margin-top: 0.5rem;
	}

	.part:focus {
		outline: none;
	}

	.columns {
		display: grid;
		gap: 1.5rem 3rem;
	}

	.fact {
		display: grid;
		grid-template-columns: 8.5rem minmax(0, 1fr);
		gap: 0 1rem;
		align-items: baseline;
	}

	@media (min-width: 80rem) {
		.columns {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 40rem) {
		.fact {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
