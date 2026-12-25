<script lang="ts">
	import { LANGUAGES } from '$lib/data/orbitalVelocity/languages';
	import { hashText } from '$lib/orbitalVelocity/random';
	import type { PilotHoldings } from '$lib/types/orbitalVelocity';
	import type { Heard, LanguageId } from '$lib/types/ovLanguages';
	import { untrack } from 'svelte';
	import { isCalm } from './graphics';
	import StatusIcon from './ui/StatusIcon.svelte';

	interface Props {
		/** The port and the turn of the talk, which decide who sits where. */
		seed: string;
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
		seed,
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

	const SEATS = [
		'At the next table',
		'By the door',
		'At the bar',
		'In the booth behind you',
		'Under the broken lamp',
		'Over by the window',
		'On the way to the washroom',
		'At the card table',
		'Someone just off shift'
	];
	let firstSeat = $derived(hashText(seed) % SEATS.length);
	const seatOf = (line: number) => SEATS[(firstSeat + line) % SEATS.length];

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

	let written = $derived(
		lines.flatMap(({ kept, parts }, index) => (kept && index < done ? [{ index, parts }] : []))
	);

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
	{#if language || worthKeeping}
		<span
			class={[
				'mt-1 flex flex-wrap justify-between gap-x-6 text-base text-orb-muted',
				said < texts[index].length && 'invisible'
			]}
		>
			{#if language}
				<span>{caption(language)}</span>
			{/if}
			{#if worthKeeping}
				<span class={['ml-auto', !kept && 'text-orb-highlight']}>
					{kept ? '✓ In your notes' : '+ Write it down'}
				</span>
			{/if}
		</span>
	{/if}
{/snippet}

{#snippet seat(index: number)}
	<span class="game-label flex items-center gap-2">
		<StatusIcon icon="passengers" class="size-4" />
		{seatOf(index)}
	</span>
{/snippet}

<p class="game-text m-0 mb-4 text-xl leading-snug text-orb-highlight">
	You enter the bar and find a seat in the corner and begin listening for gossip, ready to take
	notes.
</p>
<div
	class="grid flex-1 gap-4 md:min-h-0 md:grid-cols-[minmax(0,1fr)_19rem] md:grid-rows-[minmax(0,1fr)]"
>
	<div class="min-w-0 md:overflow-y-auto md:pr-2">
		<ul class="m-0 flex list-none flex-col gap-3 p-0" aria-label="Overheard">
			{#each lines as { worthKeeping, kept }, index (index)}
				{@const said = heard - starts[index]}
				{@const about = waiting && index === current}
				{#if said > 0 || about}
					<li class={['m-0 flex w-full flex-col gap-1.5', index % 2 ? 'items-end' : 'items-start']}>
						{@render seat(index)}
						{#key about}
							<div
								{@attach index === current && intoView}
								class={[
									'bubble game-text max-w-[92%] px-4 py-2.5 text-xl leading-snug',
									index % 2 && 'right',
									index === current || worthKeeping ? 'lit text-white' : 'text-orb-muted'
								]}
							>
								{#if about}
									<span class="sr-only">Murmuring, and the clink of glasses.</span>
									<span class="flex h-7 items-center gap-1.5" aria-hidden="true">
										{#each [0, 1, 2] as dot (dot)}
											<span class="dot" style:animation-delay="{dot * 200}ms"></span>
										{/each}
									</span>
								{:else if worthKeeping && said >= texts[index].length}
									<button
										class="game-keep"
										aria-disabled={kept}
										onclick={() => kept || onkeep(index)}
									>
										{@render line(index, said)}
									</button>
								{:else}
									{@render line(index, said)}
								{/if}
							</div>
						{/key}
					</li>
				{/if}
			{/each}
		</ul>
	</div>
	<aside class="notebook flex min-h-0 flex-col" aria-label="Your notebook">
		<h4 class="game-text flex items-center gap-2 px-4 py-2.5 text-xl leading-7">
			<StatusIcon icon="notes" class="size-5 text-orb-highlight" />
			Your notebook
		</h4>
		<div class="page flex-1 overflow-y-auto">
			{#each written as { index, parts } (index)}
				<p class="note m-0">
					{#each parts as { text, foreign }, at (at)}<span class={foreign ? 'italic' : ''}
							>{text}</span
						>{/each}
				</p>
			{:else}
				<p class="m-0 text-orb-muted">
					Nothing from this bar yet. Click something useful to write it down.
				</p>
			{/each}
		</div>
		<div class="flex flex-col gap-2 border-t border-border-faint px-4 py-3 text-orb-muted">
			<div class="flex gap-1.5" aria-hidden="true">
				{#each texts.keys() as index (index)}
					<span class={['h-1.5 flex-1', index < done ? 'bg-orb-highlight' : 'bg-border-faint']}
					></span>
				{/each}
			</div>
			<p class="m-0">
				<span class="sr-only">Heard {done} of {lines.length}.</span>
				{heard >= total ? 'That’s all anyone has to say for now.' : 'People are still talking.'}
			</p>
			{#if minutes > 0}
				<p class="m-0">New talk in {minutes === 1 ? 'a minute' : `${minutes} minutes`}</p>
			{:else}
				<button class="game-btn-primary" onclick={onlisten}>Hear the new talk</button>
			{/if}
		</div>
	</aside>
</div>

<style>
	.bubble {
		position: relative;
		border: 1px solid var(--orb-border-faint);
		background: var(--game-well);
		transition:
			color 1s,
			border-color 1s;
	}

	.bubble.lit {
		border-color: var(--orb-border);
	}

	.bubble::before {
		content: '';
		position: absolute;
		top: -0.375rem;
		left: 1.25rem;
		width: 0.625rem;
		height: 0.625rem;
		border: inherit;
		border-right: 0;
		border-bottom: 0;
		background: var(--orb-bg-deep);
		transform: rotate(45deg);
	}

	.bubble.right::before {
		right: 1.25rem;
		left: auto;
	}

	.dot {
		width: 0.5rem;
		height: 0.5rem;
		background: var(--orb-highlight);
		opacity: 0.4;
		animation: murmur 1.2s ease-in-out infinite;
	}

	@keyframes murmur {
		40% {
			opacity: 1;
			transform: translateY(-0.1875rem);
		}
		80% {
			opacity: 0.4;
			transform: none;
		}
	}

	.notebook {
		border: 1px solid var(--orb-border-faint);
		border-top: 2px solid var(--orb-highlight);
		background: var(--game-well);
	}

	.page {
		--rule: 1.75rem;
		min-height: calc(var(--rule) * 4);
		padding: 0 1rem 0 2.25rem;
		border-top: 1px solid var(--orb-border-faint);
		background:
			linear-gradient(var(--orb-border), var(--orb-border)) 1.5rem 0 / 1px 100% no-repeat,
			repeating-linear-gradient(
				transparent 0 calc(var(--rule) - 1px),
				var(--orb-border-faint) calc(var(--rule) - 1px) var(--rule)
			);
		background-attachment: local;
	}

	.page p {
		line-height: var(--rule);
	}

	.note {
		margin-bottom: var(--rule);
		color: white;
		animation: written 0.6s ease-out;
	}

	@keyframes written {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.bubble {
			transition: none;
		}

		.dot,
		.note {
			animation: none;
		}
	}
</style>
