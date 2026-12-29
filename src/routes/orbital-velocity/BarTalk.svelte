<script lang="ts">
	import { LANGUAGES } from '$lib/data/orbitalVelocity/languages';
	import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
	import type { PilotHoldings } from '$lib/types/orbitalVelocity';
	import type { BarPalette, BarTalker } from '$lib/types/ovBars';
	import type { Heard, LanguageId } from '$lib/types/ovLanguages';
	import { untrack } from 'svelte';
	import { drawTable, TABLE_TOP } from './barPatron';
	import { isCalm } from './graphics';

	interface Props {
		/** The port and the turn of the talk, which decide who says what. */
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
		/** Everyone in the room who could be talking, and where in the window they are. */
		talkers: BarTalker[];
		/** The one whose line is shown, by their index. */
		talker: number | null;
		palette: BarPalette;
		/** How many of the screen's pixels one of the picture's is across. */
		pixel: number;
		/** How wide the window is, in the picture's pixels. */
		width: number;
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
		heard = $bindable(),
		talkers,
		talker = $bindable(),
		palette,
		pixel,
		width
	}: Props = $props();

	/** From the start of one line to the start of the next, in ms. The murmur fills what the line leaves. */
	const EACH = 8000;
	/** How long a letter takes, and the longest a whole line may, so there's always some murmur after it. */
	const LETTER = 20;
	const LONGEST = 4000;
	/** How long the first line takes to come. */
	const SITTING_DOWN = 3000;

	/** How high the front of the table is, for what's been heard to lie on, in the screen's pixels. */
	const FRONT = 104;
	/** How close a bubble may get to the edges of the window. */
	const EDGE = 16;
	/** How much room a bubble has at least, even if it covers whoever is talking. */
	const LEAST = 140;

	/** Who says each of the lines. */
	let voices = $derived.by(() => {
		const random = seededRandom(hashText(seed));
		const left = talkers.map((_, index) => index);
		return lines.map(() =>
			left.length ? left.splice(Math.floor(random() * left.length), 1)[0] : 0
		);
	});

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

	/** The line the pilot went back to, or null to go along with the talk. */
	let picked = $state<number | null>(null);
	/** The line the pilot put away. After they've heard everything, they start with nothing said. */
	let hidden = $state(untrack(() => (heard === Infinity ? lines.length - 1 : null)));
	/** The line that's shown. While someone's about to speak, it's still the one before. */
	let shown = $derived.by(() => {
		let line = picked;
		if (line === null) {
			if (heard >= total) line = lines.length - 1;
			else if (!waiting) line = current;
			else if (current) line = current - 1;
		}
		return line === hidden ? null : line;
	});

	/** Shows a line that's been heard, or puts it away if it's the one that's up. */
	function toggle(line: number) {
		const up = line === shown;
		hidden = up ? line : null;
		picked = line === current || (up && heard < total) ? null : line;
	}

	$effect(() => {
		talker = shown === null ? null : voices[shown];
	});
	$effect(() => () => (talker = null));

	let front = $derived(TABLE_TOP + 1 + Math.ceil(FRONT / pixel));
	let view = $derived(width * pixel);
	/** Where someone's head is, in the screen's pixels. */
	const headOf = (line: number) => {
		const { x, y } = talkers[voices[line]];
		return { x: x * pixel, y: y * pixel };
	};
	let bubble = $derived.by(() => {
		if (shown === null) return null;
		const wide = Math.min(460, view - EDGE * 2);
		const { x, y } = headOf(shown);
		const left = Math.max(EDGE, Math.min(view - EDGE - wide, x - wide / 2));
		return {
			wide,
			left,
			bottom: Math.max(LEAST, y - 14),
			tail: Math.max(14, Math.min(wide - 14, x - left))
		};
	});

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

<div class="relative z-1 min-h-0 flex-1">
	{#if !heard}
		<p
			class="intro game-text m-0 ml-auto max-w-72 text-right p-4 text-xl leading-snug text-white sm:p-5"
		>
			You find a seat in the corner and listen in, ready to take notes.
		</p>
	{/if}
	{#if waiting}
		{@const { x, y } = headOf(current)}
		<span class="about flex gap-1.5" style:left="{x}px" style:top="{y - 14}px">
			<span class="sr-only">Murmuring, and the clink of glasses.</span>
			{#each [0, 1, 2] as dot (dot)}
				<span class="dot" style:animation-delay="{dot * 200}ms" aria-hidden="true"></span>
			{/each}
		</span>
	{/if}
	{#if bubble && shown !== null}
		{@const index = shown}
		{@const { worthKeeping, kept } = lines[index]}
		{@const said = heard - starts[index]}
		<div
			class="reach"
			style:left="{bubble.left}px"
			style:width="{bubble.wide}px"
			style:height="{bubble.bottom}px"
		>
			{#key index}
				<div class="bubble game-text px-4 py-3 text-xl leading-snug text-white">
					{#if worthKeeping && said >= texts[index].length}
						<button class="game-keep" aria-disabled={kept} onclick={() => kept || onkeep(index)}>
							{@render line(index, said)}
						</button>
					{:else}
						{@render line(index, said)}
					{/if}
				</div>
			{/key}
			<span class="tail" style:left="{bubble.tail}px" aria-hidden="true"></span>
		</div>
	{/if}
</div>
<div class="relative shrink-0" style:height="{front * pixel}px">
	<canvas
		class="table absolute inset-0 max-w-none"
		style:width="{(width + 1) * pixel}px"
		style:height="{front * pixel}px"
		width={width + 1}
		height={front}
		aria-hidden="true"
		{@attach (canvas) => drawTable(canvas.getContext('2d')!, palette, width + 1, front, width + 1)}
	></canvas>
	<div
		class="slips absolute inset-x-0 bottom-0 flex items-stretch gap-2 overflow-x-auto px-4 py-2 sm:px-5"
		style:top="{(TABLE_TOP + 1) * pixel}px"
	>
		<ol class="m-0 flex min-w-0 flex-1 list-none gap-2 p-0" aria-label="Overheard">
			{#each lines as { worthKeeping, kept }, index (index)}
				<li class="m-0 min-w-36 flex-1 basis-0">
					{#if index < done || (index === current && !waiting)}
						<button
							class={['slip', worthKeeping ? 'text-white' : 'text-orb-highlight']}
							aria-pressed={index === shown}
							onclick={() => toggle(index)}
						>
							<span class="flex justify-between gap-2">
								<span class="game-label truncate">{talkers[voices[index]].seat}</span>
								{#if kept}<span class="text-white" title="In your notes">✓</span>{/if}
							</span>
							{#if index < done}
								<span class="words">{texts[index]}</span>
							{:else}
								<span class="words text-orb-highlight">Talking now</span>
							{/if}
						</button>
					{:else}
						<span class="slip blank" aria-hidden="true"></span>
					{/if}
				</li>
			{/each}
		</ol>
		<div class="flex w-40 shrink-0 flex-col justify-center text-orb-highlight">
			<p class="m-0">
				<span class="sr-only">Heard {done} of {lines.length}.</span>
				{heard >= total ? 'That’s all for now.' : 'People are talking.'}
			</p>
			{#if minutes > 0}
				<p class="m-0">New talk in {minutes === 1 ? 'a minute' : `${minutes} minutes`}</p>
			{:else}
				<button class="game-btn-primary game-btn-small mt-1" onclick={onlisten}>
					Hear the new talk
				</button>
			{/if}
		</div>
	</div>
</div>

<style>
	.intro {
		text-shadow:
			2px 2px 0 var(--orb-bg-deep),
			-2px 2px 0 var(--orb-bg-deep),
			2px -2px 0 var(--orb-bg-deep),
			-2px -2px 0 var(--orb-bg-deep),
			2px 0 0 var(--orb-bg-deep),
			-2px 0 0 var(--orb-bg-deep),
			0 2px 0 var(--orb-bg-deep),
			0 -2px 0 var(--orb-bg-deep),
			4px 4px 0 var(--orb-bg-deep);
	}

	.reach {
		position: absolute;
		top: 0;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		padding-top: 0.5rem;
		pointer-events: none;
	}

	.bubble {
		min-height: 0;
		overflow-y: auto;
		border: 2px solid var(--neon);
		background: color-mix(in srgb, var(--orb-bg-deep) 94%, transparent);
		pointer-events: auto;
	}

	.tail {
		position: absolute;
		bottom: -0.5rem;
		width: 0.875rem;
		height: 0.625rem;
		background: var(--neon);
		clip-path: polygon(0 0, 100% 0, 50% 100%);
		transform: translateX(-50%);
	}

	.about {
		position: absolute;
		padding: 0.375rem 0.5rem;
		background: color-mix(in srgb, var(--orb-bg-deep) 85%, transparent);
		transform: translate(-50%, -100%);
	}

	.dot {
		width: 0.375rem;
		height: 0.375rem;
		background: var(--neon);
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

	.table {
		image-rendering: pixelated;
	}

	.slip {
		display: block;
		width: 100%;
		height: 100%;
		padding: 0.25rem 0.625rem;
		border: 1px solid color-mix(in srgb, var(--neon) 35%, transparent);
		background: color-mix(in srgb, var(--orb-bg-deep) 82%, transparent);
		font-size: 0.9375rem;
		line-height: 1.3;
		text-align: left;
	}

	button.slip:is(:hover, :focus-visible, [aria-pressed='true']) {
		border-color: var(--neon);
		background: var(--orb-bg-deep);
	}

	.blank {
		border-style: dashed;
		background: none;
		opacity: 0.6;
	}

	.words {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	@media (prefers-reduced-motion: reduce) {
		.dot {
			animation: none;
		}
	}
</style>
