<script lang="ts">
	import { dateOf } from '$lib/data/orbitalVelocity/calendar';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { LANGUAGES, SPEECH } from '$lib/data/orbitalVelocity/languages';
	import {
		ageOf,
		isUnclear,
		labelOf,
		madeOut,
		NOTES,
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
		onpin: (id: string, on: boolean) => void;
	}

	let { notes, languages, day, current, oncourse, onforget, onpin }: Props = $props();

	let newest = $derived([...notes].reverse());
	let pickedId = $state<string | null>(null);
	let picked = $derived(newest.find(({ id }) => id === pickedId) ?? newest[0] ?? null);
	let places = $derived(picked ? placesIn(picked, languages) : []);

	let words = $derived(picked ? madeOut(picked, languages) : []);
	let partly = $derived(words.some(({ foreign }) => foreign));

	/** Throws a note away and goes on to the next one down, or up from the last. */
	function forget({ id }: BarNote) {
		const at = newest.findIndex((note) => note.id === id);
		pickedId = (newest[at + 1] ?? newest[at - 1])?.id ?? null;
		onforget(id);
	}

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
	<div class="game-empty min-h-full gap-4">
		<StatusIcon icon="notes" class="size-20 text-orb-subtle opacity-50" />
		<p class="m-0">
			<span class="block">No notes.</span>
			<span class="block">
				When someone in a bar says something you could use, or something you can’t understand, click
				it to write it down.
			</span>
			<span class="block">
				The same goes for letters, and for answers to a hail in another language.
			</span>
		</p>
	</div>
{:else}
	<div class="grid gap-4 md:h-full md:grid-cols-[20rem_1fr] md:grid-rows-[minmax(0,1fr)]">
		<div class="flex min-h-0 min-w-0 flex-col gap-2">
			<p class="m-0 text-sm text-orb-muted">
				{notes.length} of {NOTES.most} notes. When they’re full, a new one replaces the oldest that isn’t
				pinned.
			</p>
			<ul
				class="m-0 flex min-h-0 list-none flex-col gap-1.5 overflow-y-auto p-0 max-md:max-h-56"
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
									{#if note.pinned}
										<span class="shrink-0 text-sm text-orb-highlight">Pinned</span>
									{/if}
								</span>
								<span class="block truncate text-sm text-orb-muted">{textOf(note, languages)}</span>
								<span class="block text-sm text-orb-subtle"
									>{dateOf(note.day)} · {ageOf(note, day)}</span
								>
							</span>
						</button>
					</li>
				{/each}
			</ul>
		</div>
		<div class="flex min-h-0 min-w-0 flex-col items-start gap-4 md:overflow-y-auto">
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
				<button class="game-btn-secondary" onclick={() => onpin(picked.id, !picked.pinned)}>
					{picked.pinned ? 'Unpin' : 'Pin'}
				</button>
				<button class="game-btn-danger" onclick={() => forget(picked)}>Throw away</button>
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
