<script lang="ts">
	import {
		ESCAPE_VELOCITY,
		FOUR_X,
		HOW_TO_PLAY,
		type GuideSection
	} from '$lib/data/orbitalVelocity/howToPlay';
	import { isCalm } from './graphics';
	import ShipPaths from './ShipPaths.svelte';
	import GameWindow from './ui/GameWindow.svelte';

	interface Props {
		onclose: () => void;
	}

	let { onclose }: Props = $props();

	const id = $props.id();
	const EV = { id: 'ev', title: 'Is it like Escape Velocity?' };
	const EMPIRE = { id: '4x', title: 'Is it a 4X game?' };
	const PATHS = { id: 'paths', title: 'Suggested paths' };
	/** The section that the suggested paths come after. */
	const BEFORE_PATHS = 'start';
	const CONTENTS = [
		...HOW_TO_PLAY.flatMap((section) =>
			section.id === BEFORE_PATHS ? [section, PATHS] : [section]
		),
		EV,
		EMPIRE
	];

	function show(section: string) {
		const heading = document.getElementById(`${id}-${section}`);
		heading?.scrollIntoView({ block: 'start', behavior: isCalm() ? 'auto' : 'smooth' });
		heading?.focus({ preventScroll: true });
	}
</script>

{#snippet heading(section: { id: string; title: string })}
	<h3 id="{id}-{section.id}" class="game-heading m-0 scroll-mt-1 outline-none" tabindex="-1">
		{section.title}
	</h3>
{/snippet}

{#snippet pointList(points: [string, string][])}
	<dl class="m-0 grid gap-x-6 gap-y-3 sm:grid-cols-[10rem_1fr]">
		{#each points as [name, about] (name)}
			<div class="contents">
				<dt class="text-white max-sm:-mb-2">{name}</dt>
				<dd class="m-0 text-orb-highlight">{about}</dd>
			</div>
		{/each}
	</dl>
{/snippet}

{#snippet part(section: GuideSection)}
	{@render heading(section)}
	{#each section.text as paragraph (paragraph)}
		<p class="m-0">{paragraph}</p>
	{/each}
	{#if section.points && section.steps}
		<ol class="m-0 flex list-none flex-col gap-2 p-0">
			{#each section.points as [name, about], at (name)}
				<li class="game-item m-0 flex gap-3">
					<span class="game-text text-xl leading-tight text-orb-highlight" aria-hidden="true"
						>{at + 1}</span
					>
					<span class="min-w-0">
						<span class="block text-white">{name}</span>
						<span class="text-orb-highlight">{about}</span>
					</span>
				</li>
			{/each}
		</ol>
	{:else if section.points}
		{@render pointList(section.points)}
	{/if}
	{#if section.after}
		<p class="m-0">{section.after}</p>
	{/if}
{/snippet}

<GameWindow title="How to Play" flush {onclose}>
	<div class="flex min-h-0 flex-1 flex-col sm:flex-row">
		<nav
			class="flex shrink-0 gap-1.5 overflow-x-auto px-4 pb-3 sm:w-60 sm:flex-col sm:overflow-y-auto sm:pr-0 sm:pl-5"
			aria-label="Sections"
		>
			{#each CONTENTS as section (section.id)}
				<button
					class="game-btn-secondary game-btn-small shrink-0 justify-start! text-left"
					onclick={() => show(section.id)}>{section.title}</button
				>
			{/each}
		</nav>
		<div class="min-h-0 flex-1 overflow-y-auto px-4 pb-6 sm:px-6">
			<div class="flex max-w-3xl flex-col gap-8 text-orb-highlight">
				{#each HOW_TO_PLAY as section (section.id)}
					<div class="flex flex-col gap-3">{@render part(section)}</div>
					{#if section.id === BEFORE_PATHS}
						<div class="flex flex-col gap-3">
							{@render heading(PATHS)}
							<p class="m-0">
								Ships to work toward for a few kinds of work. These are only ideas: you can skip
								steps, mix them or switch whenever you like. Prices are before your old ship is
								traded in.
							</p>
							<ShipPaths />
						</div>
					{/if}
				{/each}
				<div class="flex flex-col gap-3">
					{@render heading(EV)}
					{#each ESCAPE_VELOCITY.intro as paragraph (paragraph)}
						<p class="m-0">{paragraph}</p>
					{/each}
					{#each ESCAPE_VELOCITY.groups as { title, points } (title)}
						<div class="game-item flex flex-col gap-3">
							<h4 class="game-text m-0 text-lg text-white">{title}</h4>
							{@render pointList(points)}
						</div>
					{/each}
				</div>
				<div class="flex flex-col gap-3">
					{@render heading(EMPIRE)}
					<p class="m-0">{FOUR_X.intro}</p>
					{@render pointList(FOUR_X.points)}
					<p class="m-0">{FOUR_X.after}</p>
				</div>
			</div>
		</div>
	</div>
</GameWindow>
