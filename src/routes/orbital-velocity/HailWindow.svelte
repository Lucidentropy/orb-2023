<script lang="ts" module>
	import type { MissionOffer, PilotHelmet, SystemObject } from '$lib/types/orbitalVelocity';
	import type { Voice } from '$lib/types/ovLanguages';

	/** Something to say to whoever answered, or to do aboard a ship. */
	export interface HailOption {
		label: string;
		/** What it does, for the tooltip. */
		title?: string;
		action: () => void;
	}

	/** A piece of equipment aboard a boarded ship. */
	export interface Loot {
		id: string;
		name: string;
		tons: number;
		/** Why it can't come along, if it can't. */
		why: string | null;
		take: () => void;
	}

	/** A ship or a port that answered. */
	export interface Hail {
		id: string;
		name: string;
		/** Its class and who it flies for. */
		detail: string;
		text: string;
		/** What whoever answered wears. Left out where there's nobody aboard. */
		helmet?: PilotHelmet;
		/** What whoever answered speaks. Left out for those there's nothing to say about. */
		voice?: Voice | null;
		/** They've explained what they said. */
		translated?: boolean;
		/** The pilot is aboard, looking through the lockers. */
		boarded?: boolean;
		/** What came of the last thing the pilot tried, or what's aboard. */
		note?: string;
		options?: HailOption[];
		/** The port, when it's one that answered. */
		port?: SystemObject;
		/** What the button that closes it says, if not Close channel. */
		leave?: string;
		/** The chance of taking the ship as an escort, 0 to 1, while that can be tried. */
		capture?: number;
		/** A mission the ship has for the pilot, once the server has said so. */
		offer?: MissionOffer;
	}
</script>

<script lang="ts">
	import { heard, LANGUAGES, skillName } from '$lib/data/orbitalVelocity/languages';
	import { hailNoteId } from '$lib/data/orbitalVelocity/notes';
	import type { PilotHoldings } from '$lib/types/orbitalVelocity';
	import MissionOfferCard from './MissionOfferCard.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import PilotShot from './ui/PilotShot.svelte';
	import WriteDown from './ui/WriteDown.svelte';

	interface Props {
		hail: Hail;
		day: number;
		/** How much of each language the pilot knows. */
		languages: PilotHoldings['languages'];
		notes: PilotHoldings['notes'];
		/** What's left to take off a boarded ship, besides what's in `options`. */
		loot: Loot[];
		/** Why the pilot can't take the mission on offer, if they can't. */
		why: string | null;
		/** Draws the ship on a square canvas this many CSS pixels wide. */
		picture: (ctx: CanvasRenderingContext2D, size: number) => void;
		onaccept: (id: string) => void;
		ondecline: (id: string) => void;
		/** Tries to take the boarded ship. */
		oncapture: () => void;
		/** Writes down what they said. */
		onkeep: () => void;
		onclose: () => void;
	}

	let {
		hail,
		day,
		languages,
		notes,
		loot,
		why,
		picture,
		onaccept,
		ondecline,
		oncapture,
		onkeep,
		onclose
	}: Props = $props();

	const COMMON = {
		fluent: 'and good Common',
		some: 'and a little Common',
		none: 'but no Common'
	};

	let skill = $derived(hail.voice ? (languages[hail.voice.language] ?? 0) : 0);
	let words = $derived(heard(hail.text, hail.voice, skill));

	/** Someone answered, rather than a gate or whoever is aboard a wreck. */
	let answered = $derived((!!hail.helmet || !!hail.port) && !hail.boarded);
	let noteId = $derived(hailNoteId({ from: hail.name, said: hail.text }));
	let kept = $derived(notes.some(({ id }) => id === noteId));

	const SIZE = 120;

	function draw(canvas: HTMLCanvasElement) {
		const dpr = window.devicePixelRatio || 1;
		canvas.width = canvas.height = Math.round(SIZE * dpr);
		const ctx = canvas.getContext('2d')!;
		ctx.scale(dpr, dpr);
		picture(ctx, SIZE);
	}
</script>

{#snippet said()}
	“{#each words as { text, foreign }, at (at)}{#if foreign}<i class="text-orb-muted">{text}</i
			>{:else}{text}{/if}{/each}”
{/snippet}

<GameWindow title={hail.name} kicker={hail.detail} size={hail.offer ? 'wide' : 'normal'} {onclose}>
	<div class="flex flex-col gap-4">
		<div
			class={['flex gap-4', hail.helmet ? 'flex-col sm:flex-row sm:items-center' : 'items-center']}
		>
			<div class="flex shrink-0 items-end gap-2">
				<canvas class="game-well size-30" aria-hidden="true" {@attach draw}></canvas>
				{#if hail.helmet}
					<PilotShot helmet={hail.helmet} class="w-44 sm:w-52" />
				{/if}
			</div>
			<div class="flex flex-col gap-2" role="status">
				<div class="text-xl text-white">
					{#if answered}
						<WriteDown {kept} {onkeep}>{@render said()}</WriteDown>
					{:else}
						{@render said()}
					{/if}
				</div>
				{#if hail.voice}
					<p class="m-0 text-sm text-orb-muted">
						Speaks {LANGUAGES[hail.voice.language].name}, {COMMON[hail.voice.common]}. Your
						{LANGUAGES[hail.voice.language].name}: {skillName(skill).toLowerCase()}, {skill}%.
					</p>
				{/if}
				{#if hail.translated && words.some(({ foreign }) => foreign)}
					<p class="m-0 text-orb-highlight">It means “{hail.text}”</p>
				{/if}
				{#if hail.note}
					<p class="m-0 text-orb-muted">{hail.note}</p>
				{/if}
			</div>
		</div>
		{#if loot.length}
			<section class="m-0 flex flex-col gap-2 border-t border-border-faint pt-4">
				<h3 class="game-heading m-0">Equipment aboard</h3>
				<ul class="m-0 grid list-none gap-1.5 p-0 sm:grid-cols-2">
					{#each loot as { id, name, tons, why, take } (id)}
						<li class="game-item m-0 flex items-center gap-3">
							<span class="min-w-0 flex-1">
								<span class="block leading-tight text-white">{name}</span>
								<span class="text-sm text-orb-muted">{why ?? `${tons} t`}</span>
							</span>
							<button
								class="game-btn-secondary game-btn-small"
								aria-label="Take the {name}"
								disabled={!!why}
								onclick={take}>Take</button
							>
						</li>
					{/each}
				</ul>
				<p class="m-0 text-sm text-orb-muted">
					It goes in your hold. An outfitter can fit it, store it or buy it.
				</p>
			</section>
		{/if}
		{#if hail.offer}
			{@const offer = hail.offer}
			<div class="border-t border-border-faint pt-4">
				<MissionOfferCard
					{offer}
					{day}
					{why}
					onaccept={() => onaccept(offer.id)}
					ondecline={() => ondecline(offer.id)}
				/>
			</div>
		{/if}
	</div>
	{#snippet actions()}
		{#each hail.options ?? [] as option (option.label)}
			<button class="game-btn-primary" title={option.title} onclick={option.action}>
				{option.label}
			</button>
		{/each}
		{#if hail.capture !== undefined}
			<button
				class="game-btn-primary"
				title="If it works, the ship flies with you as an escort. If it doesn't, its crew won't let you try again."
				onclick={oncapture}
			>
				Try to capture it · {Math.round(hail.capture * 100)}%
			</button>
		{/if}
		<button
			class="game-btn-secondary"
			onclick={onclose}
			{@attach (node) => node.focus({ preventScroll: true })}
			>{hail.leave ?? 'Close channel'}</button
		>
	{/snippet}
</GameWindow>
