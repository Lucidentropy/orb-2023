<script lang="ts">
	import { fill } from '$lib/data/orbitalVelocity/missions';
	import { STORY_EVENTS } from '$lib/data/orbitalVelocity/storyEvents';
	import type { PendingEvent } from '$lib/types/orbitalVelocity';
	import { isArtifact } from '$lib/data/orbitalVelocity/artifacts';
	import ArtifactView from './ui/ArtifactView.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import PilotShot from './ui/PilotShot.svelte';

	interface Props {
		event: PendingEvent;
		/** Why the last choice didn't go through, if it didn't. */
		refused: string;
		onpick: (choice: number) => void;
	}

	let { event, refused, onpick }: Props = $props();

	/** How long keys don't count after it opens, in ms, as the pilot may have been about to press one. */
	const KEYS_WAIT = 500;

	let asked = $derived(STORY_EVENTS[event.id]);
	let words = $derived(event.words ?? {});
	let paragraphs = $derived(asked.text.map((one) => fill(one, words)).filter(Boolean));
	let only = $derived(asked.choices.length === 1);
	/** Events that a mission brings up are sent with its title. */
	let mission = $derived(!!words.mission || !!asked.mission);
	let kicker = $derived(
		fill([mission && 'Mission', asked.kicker].filter(Boolean).join(' · '), words)
	);

	let dialog: HTMLElement;
	const openedAt = performance.now();

	/** Enter and Esc for a single button, and the number of a choice picks it. The game's own keys wait. */
	function onKey(pressed: KeyboardEvent) {
		const { target } = pressed;
		if (target !== document.body && !(target instanceof Node && dialog.contains(target))) return;
		pressed.stopPropagation();
		if (pressed.key === 'Escape') pressed.preventDefault();
		if (pressed.repeat || performance.now() - openedAt < KEYS_WAIT) return;
		if (pressed.ctrlKey || pressed.altKey || pressed.metaKey || pressed.shiftKey) return;
		if (only) {
			if (pressed.key !== 'Enter' && pressed.key !== 'Escape') return;
			pressed.preventDefault();
			return onpick(0);
		}
		const wanted = Number(/^(?:Digit|Numpad)([1-3])$/.exec(pressed.code)?.[1]) - 1;
		if (!asked.choices[wanted]) return;
		pressed.preventDefault();
		onpick(wanted);
	}
</script>

<svelte:window onkeydowncapture={onKey} />

<!-- The dialog takes the focus rather than its button, or a pilot still holding Space to fire would press it. -->
<div
	bind:this={dialog}
	role="alertdialog"
	aria-modal="true"
	aria-label={fill(asked.title, words)}
	tabindex="-1"
	class={[
		'outline-none [--game-panel:var(--orb-bg-deep)] [--game-scrim:rgb(0_0_0/0.65)]',
		mission && 'mission'
	]}
	{@attach (node) => node.focus({ preventScroll: true })}
>
	<GameWindow
		title={fill(asked.title, words)}
		{kicker}
		size="small"
		actions={only ? confirm : undefined}
	>
		<div class="flex flex-wrap items-start gap-3 sm:flex-nowrap sm:gap-4">
			{#if asked.helmet}
				<PilotShot helmet={asked.helmet} class="w-32 shrink-0 sm:w-36" />
			{/if}
			{#if asked.artifact && isArtifact(words.artifact)}
				<ArtifactView id={words.artifact} class="size-32 sm:size-40" />
			{/if}
			<div class="flex min-w-0 basis-full flex-col gap-3 sm:flex-1 sm:basis-0">
				{#each paragraphs as paragraph, at (at)}
					<p class="m-0 text-xl leading-snug text-white">{paragraph}</p>
				{/each}
			</div>
		</div>
		{#if refused}
			<p class="m-0 text-(--orb-warning)" role="alert">{refused}</p>
		{/if}
		{#if !only}
			<ul class="m-0 flex list-none flex-col gap-1.5 p-0">
				{#each asked.choices as choice, at (at)}
					{#if choice}
						<li class="m-0">
							<button class="game-tile" onclick={() => onpick(at)}>
								<span class="min-w-0 flex-1">
									<span class="game-text block text-lg leading-tight text-white"
										>{fill(choice.label, words)}</span
									>
									{#if choice.note}
										<span class="block text-sm text-orb-muted">{fill(choice.note, words)}</span>
									{/if}
								</span>
								<kbd class="game-key max-md:hidden">{at + 1}</kbd>
							</button>
						</li>
					{/if}
				{/each}
			</ul>
		{/if}
	</GameWindow>
</div>

{#snippet confirm()}
	<button class="game-btn-primary" onclick={() => onpick(0)}
		>{fill(asked.choices[0].label, words)}</button
	>
{/snippet}

<style>
	.mission {
		--orb-highlight: var(--game-mission);
		--orb-border: color-mix(in srgb, var(--game-mission) 80%, transparent);
		--orb-border-strong: var(--game-mission);
		--orb-border-faint: color-mix(in srgb, var(--game-mission) 45%, transparent);
		--orb-muted: color-mix(in srgb, var(--game-mission) 60%, #8f9bab);
		--game-panel: color-mix(in srgb, var(--game-mission) 7%, var(--orb-bg-deep));
		--game-bar: color-mix(in srgb, var(--game-mission) 5%, transparent);
		--game-lit: color-mix(in srgb, var(--game-mission) 20%, transparent);
		--game-lit-strong: color-mix(in srgb, var(--game-mission) 34%, transparent);
		--game-glow: 0 0 0.75rem var(--game-mission);
	}
</style>
