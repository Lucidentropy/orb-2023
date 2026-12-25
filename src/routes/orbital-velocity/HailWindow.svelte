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

	let options = $derived(hail.options ?? []);

	/** What there is to take, from the label of the option that takes it. */
	function withoutTake(label: string) {
		const what = label.replace(/^Take /, '');
		return what[0].toUpperCase() + what.slice(1);
	}

	const SIZE = 96;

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

{#snippet row(name: string, tons: string, why: string | null, label: string, take: () => void)}
	<li class="game-item m-0 flex items-center gap-3 py-1.5">
		<span class="min-w-0 flex-1 leading-tight">
			<span class="text-white">{name}</span>
			{#if tons}<span class="ml-1 text-sm text-orb-muted">{tons}</span>{/if}
			{#if why}<span class="block text-sm text-(--orb-warning)">{why}</span>{/if}
		</span>
		<button
			class="game-btn-secondary game-btn-small"
			aria-label={label}
			disabled={!!why}
			onclick={take}>Take</button
		>
	</li>
{/snippet}

<GameWindow title={hail.name} kicker={hail.detail} size="small" {onclose}>
	<div class="flex flex-wrap items-start gap-3 sm:flex-nowrap sm:gap-4">
		{#if hail.helmet}
			<PilotShot helmet={hail.helmet} class="w-32 shrink-0 sm:w-36" />
		{/if}
		<canvas
			class={['game-well size-24 shrink-0', hail.helmet && 'sm:order-last']}
			aria-hidden="true"
			{@attach draw}
		></canvas>
		<div class="flex min-w-0 basis-full flex-col gap-2 sm:flex-1 sm:basis-0" role="status">
			<div class="text-lg leading-snug text-white">
				{#if answered}
					<WriteDown {kept} {onkeep}>{@render said()}</WriteDown>
				{:else}
					{@render said()}
				{/if}
			</div>
			{#if hail.translated && words.some(({ foreign }) => foreign)}
				<p class="m-0 text-orb-highlight">It means “{hail.text}”</p>
			{/if}
			{#if hail.note}
				<p class="m-0 text-orb-highlight">{hail.note}</p>
			{/if}
			{#if hail.voice}
				<p class="m-0 text-sm text-pretty text-orb-muted">
					Speaks {LANGUAGES[hail.voice.language].name}, {COMMON[hail.voice.common]}. Your
					{LANGUAGES[hail.voice.language].name}: {skillName(skill).toLowerCase()}, {skill}%.
				</p>
			{/if}
		</div>
	</div>
	{#if hail.boarded && (options.length || loot.length)}
		<h3 class="game-heading mt-1">Aboard</h3>
		<ul class="m-0 grid list-none gap-1.5 p-0 sm:grid-cols-2">
			{#each options as { label, action } (label)}
				{@render row(withoutTake(label), '', null, label, action)}
			{/each}
			{#each loot as { id, name, tons, why, take } (id)}
				{@render row(name, why ? '' : `${tons} t`, why, `Take the ${name}`, take)}
			{/each}
		</ul>
		{#if loot.length}
			<p class="m-0 text-sm text-orb-muted">
				Equipment goes in your hold. An outfitter can fit it, store it or buy it.
			</p>
		{/if}
	{:else if options.length}
		<ul class="game-rule m-0 grid list-none gap-1.5 p-0 pt-3 sm:grid-cols-2">
			{#each options as { label, title, action } (label)}
				{@const [what, price] = label.split(' · ')}
				<li class="m-0">
					<button class="game-tile h-full justify-between" {title} onclick={action}>
						<span class="text-white">{what}</span>
						{#if price}<span class="shrink-0 tabular-nums">{price}</span>{/if}
					</button>
				</li>
			{/each}
		</ul>
	{/if}
	{#if hail.offer}
		{@const offer = hail.offer}
		<div class="game-rule">
			<MissionOfferCard
				{offer}
				{day}
				{why}
				onaccept={() => onaccept(offer.id)}
				ondecline={() => ondecline(offer.id)}
			/>
		</div>
	{/if}
	{#snippet actions()}
		<button
			class="game-btn-secondary"
			onclick={onclose}
			{@attach (node) => node.focus({ preventScroll: true })}
			>{hail.leave ?? 'Close channel'}</button
		>
		{#if hail.capture !== undefined}
			<button
				class="game-btn-primary"
				title="If it works, the ship flies with you as an escort. If it doesn't, its crew won't let you try again."
				onclick={oncapture}
			>
				Try to capture it · {Math.round(hail.capture * 100)}%
			</button>
		{/if}
	{/snippet}
</GameWindow>
