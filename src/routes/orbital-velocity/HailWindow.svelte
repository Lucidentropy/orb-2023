<script lang="ts" module>
	import type { MissionOffer, PilotHelmet, SystemObject } from '$lib/types/orbitalVelocity';
	import type { Voice } from '$lib/types/ovLanguages';
	import type { StatusIconId } from './ui/StatusIcon.svelte';

	/** Something to say to whoever answered, or to do aboard a ship. */
	export interface HailOption {
		label: string;
		icon?: StatusIconId;
		/** How whoever answered takes it. Left out for business and anything else neutral. */
		mood?: 'friendly' | 'hostile';
		/** What comes of it, in a few words. */
		note?: string;
		/** The same in full, for the tooltip. */
		title?: string;
		/** It's left out while the pilot is in combat. */
		calm?: boolean;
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
		/** Whether they're fighting the pilot, when it's a ship that answered. */
		hostile?: boolean;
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
	import { heard, LANGUAGES, LEARNING, skillName } from '$lib/data/orbitalVelocity/languages';
	import { hailNoteId } from '$lib/data/orbitalVelocity/notes';
	import type { PilotHoldings } from '$lib/types/orbitalVelocity';
	import { NAME_TOKENS, type Known } from './names';
	import MissionOfferCard from './MissionOfferCard.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import Meter from './ui/Meter.svelte';
	import PilotShot from './ui/PilotShot.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';
	import WriteDown from './ui/WriteDown.svelte';

	interface Props {
		hail: Hail;
		/** Whose ship answered, when that gives their name a color. */
		known: Known | undefined;
		/** The pilot is in combat, so the window makes way for the ship. */
		fighting: boolean;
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
		known,
		fighting,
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

	/** Over the radio the pilot goes on flying, and the keys stay with the ship. */
	let boarded = $derived(!!hail.boarded);
	/** In combat it's the small window at the side. */
	let compact = $derived(!boarded && fighting);
	/** Someone answered, rather than a gate or whoever is aboard a wreck. */
	let answered = $derived((!!hail.helmet || !!hail.port) && !hail.boarded);
	/** Small talk in plain Common isn't worth a note. */
	let foreign = $derived(words.some((word) => word.foreign));
	let noteId = $derived(hailNoteId({ from: hail.name, said: hail.text }));
	let kept = $derived(notes.some(({ id }) => id === noteId));

	let options = $derived((hail.options ?? []).filter(({ calm }) => !calm || !compact));
	/** A job can wait until the fight is over. */
	let job = $derived(compact ? undefined : hail.offer);

	/** What there is to take, from the label of the option that takes it. */
	function withoutTake(label: string) {
		const what = label.replace(/^Take /, '');
		return what[0].toUpperCase() + what.slice(1);
	}

	interface Choice extends HailOption {
		id: string;
		/** On the right: a price, a chance or what it weighs. */
		worth?: string;
		/** Why it can't be picked, if it can't. */
		why?: string | null;
	}

	let choices = $derived<Choice[]>([
		...options.map((option) => {
			const [what, worth] = option.label.split(' · ');
			const label = hail.boarded ? withoutTake(what) : what;
			return { ...option, id: option.label, label, worth };
		}),
		...loot.map(
			({ id, name, tons, why, take }): Choice => ({
				id,
				label: name,
				icon: 'equipmentSpare',
				worth: `${tons} t`,
				why,
				action: take
			})
		)
	]);

	/** The number of a choice picks it. The other numbers do nothing meanwhile, so none fires by mistake. */
	function onKey(event: KeyboardEvent) {
		if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
		if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
			return;
		const wanted = Number(/^(?:Digit|Numpad)([1-9])$/.exec(event.code)?.[1]);
		if (!wanted || !choices.length) return;
		event.preventDefault();
		event.stopPropagation();
		const choice = choices[wanted - 1];
		if (choice && !choice.why) choice.action();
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

<svelte:window onkeydowncapture={onKey} />

<GameWindow
	title={hail.name}
	titleColor={known && NAME_TOKENS[known]}
	kicker={hail.detail}
	size="small"
	flying={boarded ? undefined : fighting ? 'combat' : 'calm'}
	{onclose}
>
	<div class={['flex flex-wrap items-start gap-3', !compact && 'sm:flex-nowrap sm:gap-4']}>
		{#if hail.helmet}
			<PilotShot helmet={hail.helmet} class="w-32 shrink-0 sm:w-36" />
		{/if}
		<canvas
			class={['game-well size-24 shrink-0', !compact && hail.helmet && 'sm:order-last']}
			aria-hidden="true"
			{@attach draw}
		></canvas>
		<div
			class={['flex min-w-0 basis-full flex-col gap-2', !compact && 'sm:flex-1 sm:basis-0']}
			role="status"
		>
			<div class="text-xl leading-snug text-white">
				{#if answered && (foreign || kept)}
					<WriteDown {kept} {onkeep}>{@render said()}</WriteDown>
				{:else}
					<p class="m-0 border-l-2 border-orb-highlight pl-4">{@render said()}</p>
				{/if}
			</div>
			{#if hail.translated && foreign}
				<p class="m-0 pl-4.5 text-orb-highlight">It means “{hail.text}”</p>
			{/if}
			{#if hail.voice}
				{@const { name } = LANGUAGES[hail.voice.language]}
				<div class="mt-auto text-sm text-orb-muted">
					<p class="m-0">Speaks {name}, {COMMON[hail.voice.common]}</p>
					<div class="flex items-center gap-2">
						<span>Your {name}: {skillName(skill).toLowerCase()}</span>
						<div class="max-w-32 flex-1"><Meter value={skill} most={LEARNING.most} /></div>
						<span class="tabular-nums">{skill}%</span>
					</div>
				</div>
			{/if}
		</div>
	</div>
	{#if job}
		{@const offer = job}
		<MissionOfferCard
			{offer}
			{day}
			{why}
			onaccept={() => onaccept(offer.id)}
			ondecline={() => ondecline(offer.id)}
		/>
	{/if}
	{#if hail.note}
		<p class="game-item game-item-on m-0 text-white" role="status">{hail.note}</p>
	{/if}
	{#if choices.length}
		<section class="flex flex-col gap-1.5">
			{#if hail.boarded}
				<h3 class="game-heading mb-1">What you can take</h3>
			{:else if job}
				<h3 class="game-heading mb-1">Something else</h3>
			{/if}
			<ul class={['m-0 grid list-none gap-1.5 p-0', !compact && 'sm:grid-cols-2']}>
				{#each choices as { id, label, icon, mood, note, title, worth, why, action }, at (id)}
					<li class="m-0">
						<button
							class={['game-tile h-full disabled:opacity-100!', mood && `game-tile-${mood}`]}
							{title}
							disabled={!!why}
							onclick={action}
						>
							{#if icon}<StatusIcon {icon} class={['size-6', why && 'opacity-50']} />{/if}
							<span class="min-w-0 flex-1">
								<span
									class={[
										'game-text block text-lg leading-tight',
										why ? 'text-orb-subtle' : 'text-white'
									]}>{label}</span
								>
								{#if why || note}
									<span
										class={[
											'block text-sm',
											why ? 'text-(--orb-warning)' : !mood && 'text-orb-muted'
										]}>{why ?? note}</span
									>
								{/if}
							</span>
							{#if worth && !why}<span class="shrink-0 tabular-nums">{worth}</span>{/if}
							{#if at < 9 && !why}<kbd class="game-key max-md:hidden">{at + 1}</kbd>{/if}
						</button>
					</li>
				{/each}
			</ul>
			{#if loot.length}
				<p class="m-0 text-sm text-orb-muted">
					Equipment goes in your hold. An outfitter can fit it, store it or buy it.
				</p>
			{/if}
		</section>
	{/if}
	{#snippet actions()}
		<button
			class="game-btn-secondary"
			onclick={onclose}
			{@attach boarded && ((node: HTMLElement) => node.focus({ preventScroll: true }))}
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
