<script lang="ts">
	import { dateOf } from '$lib/data/orbitalVelocity/calendar';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { LETTERS } from '$lib/data/orbitalVelocity/mail';
	import { letterNoteId } from '$lib/data/orbitalVelocity/notes';
	import type { BarNote, LetterId, ReceivedLetter } from '$lib/types/orbitalVelocity';
	import WriteDown from './ui/WriteDown.svelte';

	interface Props {
		mail: ReceivedLetter[];
		notes: BarNote[];
		/** The pilot opened a letter for the first time. */
		onread: (id: LetterId) => void;
		/** Copies a letter into the pilot's notes. */
		onkeep: (id: LetterId) => void;
	}

	let { mail, notes, onread, onkeep }: Props = $props();

	let newest = $derived([...mail].reverse());
	let openId = $state<LetterId | null>(null);
	let open = $derived(newest.find(({ id }) => id === openId) ?? null);

	function pick({ id, read }: ReceivedLetter) {
		openId = id;
		if (!read) onread(id);
	}
</script>

{#if !mail.length}
	<p class="m-0 max-w-prose text-orb-muted">
		The clerk checks the shelf, then the other shelf. Nothing for you today.
	</p>
{:else}
	<div class="grid gap-4 md:grid-cols-[20rem_1fr]">
		<ul
			class="m-0 flex list-none flex-col gap-1.5 p-0 max-md:max-h-56 max-md:overflow-y-auto"
			aria-label="Your mail"
		>
			{#each newest as letter (letter.id)}
				{@const { from, subject } = LETTERS[letter.id]}
				<li class="m-0">
					<button
						class="game-tile"
						aria-pressed={letter.id === openId}
						onclick={() => pick(letter)}
					>
						<span class="min-w-0 flex-1">
							<span class="flex items-baseline justify-between gap-3">
								<span
									class={[
										'game-text text-lg leading-tight',
										letter.read ? 'text-orb-highlight' : 'text-white'
									]}
								>
									{subject}
								</span>
								{#if !letter.read}
									<span class="shrink-0 text-sm text-(--orb-warning)">New</span>
								{/if}
							</span>
							<span class="block truncate text-sm text-orb-muted">{from}</span>
						</span>
					</button>
				</li>
			{/each}
		</ul>
		{#if open}
			{@const { from, role, subject, text, credits } = LETTERS[open.id]}
			<article class="flex flex-col gap-4">
				<h3 class="game-title game-title-small">{subject}</h3>
				<dl class="game-facts">
					<dt>From</dt>
					<dd>{from}, {role}</dd>
					<dt>Sent</dt>
					<dd>{dateOf(open.day)}</dd>
					{#if credits}
						<dt>Enclosed</dt>
						<dd>{formatCredits(credits)}, now in your account</dd>
					{/if}
				</dl>
				<div class="max-w-prose text-lg text-white">
					<WriteDown
						kept={notes.some((note) => note.id === letterNoteId(open.id))}
						onkeep={() => onkeep(open.id)}
					>
						<span class="flex flex-col gap-3">
							{#each text as paragraph (paragraph)}
								<span>{paragraph}</span>
							{/each}
						</span>
					</WriteDown>
				</div>
			</article>
		{:else}
			<p class="m-0 text-orb-muted">Pick a letter to read it.</p>
		{/if}
	</div>
{/if}
