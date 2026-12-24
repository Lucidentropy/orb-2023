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
		/** How many letters have been overheard so far, over all the lines. Infinity once that's all. */
		heard: number;
	}

	let { lines, languages, onlanguage, onkeep, onheard, heard = $bindable() }: Props = $props();

	/** How long it takes to hear everything, and how long the murmur takes over between two lines, in ms. */
	const ALL_OF_IT = 60_000;
	const MURMUR = 6000;
	/** The first line doesn't take as long to come. */
	const SITTING_DOWN = 3000;

	let texts = $derived(lines.map(({ parts }) => parts.map(({ text }) => text).join('')));
	let starts = $derived(texts.map((_, index) => texts.slice(0, index).join('').length));
	let total = $derived(texts.join('').length);
	/** How long each letter takes, so that however much there is to say fills the time. */
	let letter = $derived((ALL_OF_IT - SITTING_DOWN - MURMUR * (lines.length - 1)) / total);
	/** The line being told, or about to be. */
	let current = $derived(texts.findIndex((text, index) => heard < starts[index] + text.length));
	let waiting = $derived(heard < total && heard === starts[current]);
	let done = $derived(heard >= total ? lines.length : current);

	$effect(() => {
		if (heard === Infinity) return;
		if (heard >= total) {
			heard = Infinity;
			untrack(onheard);
			return;
		}
		const { length } = texts[current];
		const whole = isCalm();
		const pause = heard ? MURMUR : SITTING_DOWN;
		const timer = setTimeout(
			() => (heard = whole ? starts[current] + length : heard + 1),
			waiting ? pause + (whole ? length * letter : 0) : letter
		);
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
		<span class={['mt-2 block text-lg text-orb-muted', said < texts[index].length && 'invisible']}>
			{caption(language)}
		</span>
	{/if}
	{#if worthKeeping}
		<span
			class={[
				'mt-2 block text-lg',
				kept ? 'text-orb-muted' : 'text-orb-highlight',
				said < texts[index].length && 'invisible'
			]}
		>
			{kept ? '✓ In your notes' : '+ Write it down'}
		</span>
	{/if}
{/snippet}

<div class="mb-8 flex items-center gap-4">
	<div class="flex gap-2" aria-hidden="true">
		{#each texts.keys() as index (index)}
			<span class={['h-1.5 w-8', index < done ? 'bg-orb-highlight' : 'bg-border-faint']}></span>
		{/each}
	</div>
	<p class="m-0 text-xl text-orb-subtle">
		<span class="sr-only">Heard {done} of {lines.length}.</span>
		{#if heard >= total}
			That’s all anyone has to say for now.
		{:else if waiting}
			<span class="motion-safe:animate-pulse">Murmuring, and the clink of glasses.</span>
		{:else}
			You can just make this out.
		{/if}
	</p>
</div>
<ul class="m-0 flex list-none flex-col gap-6 p-0" aria-label="Overheard">
	{#each lines as { worthKeeping, kept }, index (index)}
		{@const said = heard - starts[index]}
		{#if said > 0}
			<li
				{@attach index === current && intoView}
				class={[
					'game-text m-0 w-full max-w-4xl text-2xl leading-snug transition-colors duration-1000 sm:text-3xl sm:leading-snug',
					index % 2 ? 'self-end border-r-4 pr-5 text-right' : 'border-l-4 pl-5',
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
