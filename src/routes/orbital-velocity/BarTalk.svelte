<script lang="ts">
	import { LANGUAGES } from '$lib/data/orbitalVelocity/languages';
	import type { PilotHoldings } from '$lib/types/orbitalVelocity';
	import type { Heard, LanguageId } from '$lib/types/ovLanguages';
	import { untrack } from 'svelte';
	import { isCalm } from './graphics';

	interface Props {
		/**
		 * What there is to hear, as the pilot makes it out, the language if it isn't Common,
		 * whether it's more than small talk for all they can tell, and whether it's in their notes.
		 */
		lines: { language: LanguageId | null; worthKeeping: boolean; kept: boolean; parts: Heard[] }[];
		languages: PilotHoldings['languages'];
		/** Someone started talking in this language. */
		onlanguage: (language: LanguageId) => void;
		/** Writes down one of the lines, by its index. */
		onkeep: (line: number) => void;
		/** They've heard everything. */
		onheard: () => void;
		/** Until everyone has something new to say, which they have at 0 or less. */
		minutes: number;
		/** The pilot wants to hear what's new. */
		onlisten: () => void;
		/** How many letters have been overheard so far, over all the lines. Infinity once that's all. */
		heard: number;
	}

	let {
		lines,
		languages,
		onlanguage,
		onkeep,
		onheard,
		minutes,
		onlisten,
		heard = $bindable()
	}: Props = $props();

	/** From the start of one line to the start of the next, in ms. The murmur fills what the line leaves. */
	const EACH = 6000;
	/** How long a letter takes, and the longest a whole line may, so there's always some murmur after it. */
	const LETTER = 20;
	const LONGEST = 4000;
	/** How long the first line takes to come. */
	const SITTING_DOWN = 3000;

	let texts = $derived(lines.map(({ parts }) => parts.map(({ text }) => text).join('')));
	let starts = $derived(texts.map((_, index) => texts.slice(0, index).join('').length));
	let total = $derived(texts.join('').length);
	/** The line being told, or about to be. */
	let current = $derived(texts.findIndex((text, index) => heard < starts[index] + text.length));
	let waiting = $derived(heard < total && heard === starts[current]);
	let done = $derived(heard >= total ? lines.length : current);

	const paceOf = (line: number) => Math.min(LETTER, LONGEST / texts[line].length);

	/** When the last line started, or null until one has while this tab is open. */
	let began: number | null = null;

	$effect(() => {
		if (heard === Infinity) return;
		if (heard >= total) {
			heard = Infinity;
			untrack(onheard);
			return;
		}
		const { length } = texts[current];
		const start = starts[current];
		const pace = paceOf(current);
		const now = performance.now();
		const first = waiting;
		let wait = pace;
		if (!heard) wait = SITTING_DOWN;
		else if (first) {
			began ??= now - texts[current - 1].length * paceOf(current - 1);
			wait = began + EACH - now;
		} else began ??= now - (heard - start) * pace;
		const timer = setTimeout(() => {
			const at = performance.now();
			if (first || began === null) began = at;
			const said = Math.max(heard - start + 1, Math.floor((at - began) / pace));
			heard = start + (isCalm() ? length : Math.min(length, said));
		}, wait);
		return () => clearTimeout(timer);
	});

	const intoView = (line: HTMLElement) =>
		line.scrollIntoView({ block: 'nearest', behavior: isCalm() ? 'auto' : 'smooth' });

	/** The language being spoken right now. */
	let speaking = $derived(waiting ? null : (lines[current]?.language ?? null));

	$effect(() => {
		const language = speaking;
		if (language) untrack(() => onlanguage(language));
	});

	/** The part of a line that's been said, and what's still to come. */
	function split(parts: Heard[], said: number) {
		let left = said;
		return parts.map(({ text, foreign }) => {
			const now = text.slice(0, Math.max(0, left));
			left -= text.length;
			return { foreign, now, later: text.slice(now.length) };
		});
	}

	function caption(language: LanguageId): string {
		const { name } = LANGUAGES[language];
		const skill = languages[language] ?? 0;
		if (!skill) return `${name}. You don’t know a word of it.`;
		return skill < 100 ? `${name}. You know ${skill}% of it.` : `${name}, and you know all of it.`;
	}
</script>

{#snippet line(index: number, said: number)}
	{@const { language, worthKeeping, kept, parts } = lines[index]}
	<span class="sr-only">{texts[index]}</span>
	<span aria-hidden="true"
		>{#each split(parts, said) as { foreign, now, later }, at (at)}<span
				class={foreign ? 'italic' : ''}>{now}<span class="invisible">{later}</span></span
			>{/each}</span
	>
	{#if language}
		<span
			class={['mt-1 block text-base text-orb-muted', said < texts[index].length && 'invisible']}
		>
			{caption(language)}
		</span>
	{/if}
	{#if worthKeeping}
		<span
			class={[
				'mt-1 block text-base',
				kept ? 'text-orb-muted' : 'text-orb-highlight',
				said < texts[index].length && 'invisible'
			]}
		>
			{kept ? '✓ In your notes' : '+ Write it down'}
		</span>
	{/if}
{/snippet}

<div class="mb-4 flex min-h-7 flex-wrap items-center gap-x-4 gap-y-2">
	<div class="flex gap-2" aria-hidden="true">
		{#each texts.keys() as index (index)}
			<span class={['h-1.5 w-8', index < done ? 'bg-orb-highlight' : 'bg-border-faint']}></span>
		{/each}
	</div>
	<p class="m-0 text-orb-subtle">
		<span class="sr-only">Heard {done} of {lines.length}.</span>
		{#if heard >= total}
			That’s all anyone has to say for now.
		{:else if waiting}
			<span class="motion-safe:animate-pulse">Murmuring, and the clink of glasses.</span>
		{:else}
			You can just make this out.
		{/if}
	</p>
	<div class="ml-auto text-orb-muted">
		{#if minutes > 0}
			New talk in {minutes === 1 ? 'a minute' : `${minutes} minutes`}
		{:else}
			<button class="game-btn-secondary game-btn-small" onclick={onlisten}>
				Hear the new talk
			</button>
		{/if}
	</div>
</div>
<ul class="m-0 flex list-none flex-col gap-4 p-0" aria-label="Overheard">
	{#each lines as { worthKeeping, kept }, index (index)}
		{@const said = heard - starts[index]}
		{#if said > 0}
			<li
				{@attach index === current && intoView}
				class={[
					'game-text m-0 w-full max-w-3xl text-xl leading-snug transition-colors duration-1000',
					index % 2 ? 'self-end border-r-2 pr-4 text-right' : 'border-l-2 pl-4',
					index === current || worthKeeping
						? 'border-orb-highlight text-white'
						: 'border-border-faint text-orb-muted'
				]}
			>
				{#if worthKeeping && said >= texts[index].length}
					<button class="keep" aria-disabled={kept} onclick={() => kept || onkeep(index)}>
						{@render line(index, said)}
					</button>
				{:else}
					{@render line(index, said)}
				{/if}
			</li>
		{/if}
	{/each}
</ul>

<style>
	.keep {
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		letter-spacing: inherit;
		text-align: inherit;
		text-shadow: inherit;
	}

	.keep:not([aria-disabled='true']):hover {
		color: var(--orb-highlight);
	}

	.keep[aria-disabled='true'] {
		cursor: default;
		transform: none;
	}
</style>
