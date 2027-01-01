<script lang="ts">
	import { dateOf } from '$lib/data/orbitalVelocity/calendar';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { letterOf } from '$lib/data/orbitalVelocity/mail';
	import { letterNoteId } from '$lib/data/orbitalVelocity/notes';
	import type { BarNote, MailId, ReceivedLetter } from '$lib/types/orbitalVelocity';
	import { keyProse } from './controls.svelte';
	import MailIcon from './ui/MailIcon.svelte';
	import WriteDown from './ui/WriteDown.svelte';

	interface Props {
		mail: ReceivedLetter[];
		notes: BarNote[];
		/** The pilot opened a letter for the first time. */
		onread: (id: MailId) => void;
		/** Copies a letter into the pilot's notes. */
		onkeep: (id: MailId) => void;
	}

	let { mail, notes, onread, onkeep }: Props = $props();

	let newest = $derived([...mail].reverse());
	let openId = $state<MailId | null>(null);
	let open = $derived(newest.find(({ id }) => id === openId) ?? null);

	function pick({ id, read }: ReceivedLetter) {
		openId = id;
		if (!read) onread(id);
	}
</script>

{#snippet nothing(opened: boolean, text: string)}
	<div
		class="game-well flex min-h-64 flex-1 flex-col items-center justify-center gap-4 p-6 text-center"
	>
		<MailIcon {opened} class="size-20 text-orb-subtle opacity-40" />
		<p class="m-0 max-w-sm text-lg text-orb-muted">{text}</p>
	</div>
{/snippet}

{#if !mail.length}
	{@render nothing(
		true,
		'The clerk checks the shelf, then the other shelf. Nothing for you today.'
	)}
{:else}
	<div class="grid flex-1 gap-4 md:grid-cols-[19rem_1fr]">
		<ul
			class="m-0 flex list-none flex-col gap-1.5 p-0 max-md:max-h-56 max-md:overflow-y-auto"
			aria-label="Your mail"
		>
			{#each newest as letter (letter.id)}
				{@const { from, subject } = letterOf(letter)}
				<li class="m-0">
					<button
						class="game-tile"
						aria-pressed={letter.id === openId}
						onclick={() => pick(letter)}
					>
						<MailIcon
							opened={letter.read}
							class={['size-7', letter.read ? 'text-orb-subtle' : 'text-white']}
						/>
						<span class="min-w-0 flex-1">
							<span
								class={[
									'game-text block text-lg leading-tight',
									letter.read ? 'text-orb-highlight' : 'text-white'
								]}
							>
								{subject}
							</span>
							<span class="block truncate text-sm text-orb-muted">{from}</span>
						</span>
						{#if !letter.read}<span class="game-tag game-tag-warning">New</span>{/if}
					</button>
				</li>
			{/each}
		</ul>
		{#if open}
			{@const { from, role, subject, text, credits } = letterOf(open)}
			<article class="letter game-item flex flex-col gap-5 p-5!">
				<header class="flex items-start gap-4">
					<div class="flex min-w-0 flex-1 flex-col gap-2">
						<h3 class="game-title game-title-small">{subject}</h3>
						<div>
							<div class="game-text text-lg leading-tight text-white">{from}</div>
							<div class="text-orb-muted first-letter:uppercase">{role}</div>
						</div>
					</div>
					<div class="postmark">
						<span class="sr-only">Sent</span>
						<span>{dateOf(open.day)}</span>
					</div>
				</header>
				{#if credits}
					<div class="game-item game-item-on m-0 flex flex-wrap items-baseline gap-x-3">
						<span class="game-text text-xl text-white tabular-nums">{formatCredits(credits)}</span>
						<span class="text-orb-highlight">enclosed, now in your account</span>
					</div>
				{/if}
				<div class="max-w-prose text-lg text-white">
					<WriteDown
						kept={notes.some((note) => note.id === letterNoteId(open.id))}
						onkeep={() => onkeep(open.id)}
					>
						<span class="flex flex-col gap-3">
							{#each text as paragraph (paragraph)}
								<span>{keyProse(paragraph)}</span>
							{/each}
						</span>
					</WriteDown>
				</div>
			</article>
		{:else}
			{@render nothing(false, 'Pick a letter to read it.')}
		{/if}
	</div>
{/if}

<style>
	.letter {
		background: linear-gradient(160deg, var(--game-lit), var(--game-scrim) 45%);
	}

	.postmark {
		display: grid;
		width: 5.5rem;
		height: 5.5rem;
		flex-shrink: 0;
		place-items: center;
		padding: 0.75rem;
		border: 2px solid var(--orb-muted);
		border-radius: 50%;
		outline: 1px solid var(--orb-muted);
		outline-offset: -0.375rem;
		color: var(--orb-muted);
		font-size: 0.875rem;
		letter-spacing: 0.04em;
		line-height: 1.15;
		opacity: 0.8;
		rotate: -12deg;
		text-align: center;
		text-transform: uppercase;
	}
</style>
