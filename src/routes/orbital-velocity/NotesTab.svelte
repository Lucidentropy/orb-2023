<script lang="ts">
	import { dateOf } from '$lib/data/orbitalVelocity/calendar';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { LANGUAGES, SPEECH } from '$lib/data/orbitalVelocity/languages';
	import {
		ageOf,
		isUnclear,
		labelOf,
		madeOut,
		placesIn,
		textOf
	} from '$lib/data/orbitalVelocity/notes';
	import type { BarNote, NoteKind, PilotHoldings, StarSystem } from '$lib/types/orbitalVelocity';
	import type { LanguageId } from '$lib/types/ovLanguages';
	import StatusIcon from './ui/StatusIcon.svelte';

	interface Props {
		notes: BarNote[];
		languages: PilotHoldings['languages'];
		day: number;
		current: StarSystem;
		/** Sets a course to a system. */
		oncourse: (system: string) => void;
		onforget: (id: string) => void;
	}

	let { notes, languages, day, current, oncourse, onforget }: Props = $props();

	let newest = $derived([...notes].reverse());
	let pickedId = $state<string | null>(null);
	let picked = $derived(newest.find(({ id }) => id === pickedId) ?? newest[0] ?? null);
	let places = $derived(picked ? placesIn(picked, languages) : []);

	let words = $derived(picked ? madeOut(picked, languages) : []);
	let partly = $derived(words.some(({ foreign }) => foreign));

	const PLACES: Partial<Record<NoteKind, string>> = { letter: 'Read at', hail: 'Heard in' };
	/** Kinds that don't go out of date. */
	const TIMELESS: NoteKind[] = ['talk', 'letter', 'hail'];

	const speakersOf = (language: LanguageId) =>
		Object.values(FACTIONS)
			.filter(({ id }) => SPEECH[id].language === language)
			.map(({ name }) => name)
			.join(', ');
</script>

{#if !picked}
	<div class="flex flex-col items-center gap-4 py-16 text-center">
		<StatusIcon icon="notes" class="size-20 text-orb-subtle opacity-50" />
		<p class="m-0 max-w-prose text-orb-muted">
			No notes. When someone in a bar says something you could use, or something you can’t
			understand, click it to write it down. The same goes for letters, and for answers to a hail in
			another language.
		</p>
	</div>
{:else}
	<div class="grid gap-4 md:grid-cols-[20rem_1fr]">
		<ul
			class="m-0 flex list-none flex-col gap-1.5 p-0 max-md:max-h-56 max-md:overflow-y-auto"
			aria-label="Your notes"
		>
			{#each newest as note (note.id)}
				<li class="m-0">
					<button
						class="game-tile"
						aria-pressed={note.id === picked.id}
						onclick={() => (pickedId = note.id)}
					>
						<span class="min-w-0 flex-1">
							<span class="flex items-baseline justify-between gap-3">
								<span class="game-text text-lg leading-tight text-white">
									{labelOf(note, languages)}
								</span>
								<span class="shrink-0 text-sm text-orb-subtle">{ageOf(note, day)}</span>
							</span>
							<span class="block truncate text-sm text-orb-muted">{textOf(note, languages)}</span>
						</span>
					</button>
				</li>
			{/each}
		</ul>
		<div class="flex flex-col items-start gap-4">
			<h3 class="game-title game-title-small">{labelOf(picked, languages)}</h3>
			<p
				class="game-text m-0 max-w-prose border-l-4 border-orb-highlight pl-4 text-2xl whitespace-pre-line text-white"
			>
				{#each words as { text, foreign }, index (index)}<span class={foreign ? 'italic' : ''}
						>{text}</span
					>{/each}
			</p>
			{#if partly && picked.translated}
				<p class="m-0 max-w-prose text-lg text-orb-highlight">In Common: “{picked.text}”</p>
			{/if}
			<dl class="game-facts">
				{#if picked.from}
					<dt>From</dt>
					<dd>{picked.from}</dd>
				{/if}
				<dt>{PLACES[picked.kind] ?? 'Heard at'}</dt>
				<dd>{picked.where}</dd>
				<dt>Got this note</dt>
				<dd>{ageOf(picked, day)}, {dateOf(picked.day)}</dd>
				{#if picked.language}
					<dt>Said in</dt>
					<dd>{LANGUAGES[picked.language].name}, {languages[picked.language] ?? 0}% known</dd>
					<dt>Spoken by</dt>
					<dd>{speakersOf(picked.language)}</dd>
				{/if}
			</dl>
			{#if partly && !picked.translated}
				<p class="m-0 max-w-prose text-orb-muted">
					Hail a ship whose crew speaks it and has some Common, and they can translate it for you.
					It also reads better as you learn more of the language.
				</p>
			{/if}
			<div class="flex flex-wrap gap-2">
				{#each places as place (place.id)}
					{#if place.id !== current.id}
						<button class="game-btn-secondary" onclick={() => oncourse(place.id)}>
							Set course for {place.name}
						</button>
					{/if}
				{/each}
				<button class="game-btn-danger" onclick={() => onforget(picked.id)}>Throw away</button>
			</div>
			{#if !isUnclear(picked, languages) && !TIMELESS.includes(picked.kind)}
				<p class="m-0 text-orb-muted">
					{picked.kind === 'run' || picked.kind === 'price'
						? 'Prices move as people trade, so check before you fill up.'
						: 'Things move on, so this may be old news by now.'}
				</p>
			{/if}
		</div>
	</div>
{/if}
