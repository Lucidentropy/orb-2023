<script lang="ts" module>
	/** How much of the talk the pilot had heard when they last left a bar, so it carries on from there. */
	let left: { port: string; turn: number; heard: number } | null = null;
</script>

<script lang="ts">
	import { newTable } from '$lib/data/orbitalVelocity/barDice';
	import {
		newsAt,
		newTalkIn,
		noteId,
		remembered,
		tonguesAt,
		turnAt
	} from '$lib/data/orbitalVelocity/barLife';
	import { cantTake } from '$lib/data/orbitalVelocity/missions';
	import { madeOut } from '$lib/data/orbitalVelocity/notes';
	import type {
		EscortOffer,
		MissionOffer,
		OvOutcome,
		PilotHoldings,
		SavedEscort,
		ShipClass,
		StarSystem,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import type { LanguageId } from '$lib/types/ovLanguages';
	import { onDestroy, type ComponentProps } from 'svelte';
	import BarDice from './BarDice.svelte';
	import BarTalk from './BarTalk.svelte';
	import Hires from './Hires.svelte';
	import MissionOfferCard from './MissionOfferCard.svelte';
	import type Missions from './Missions.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';

	interface Props {
		description: string;
		/** The work people here have, or null until the server has sent it. */
		offers: MissionOffer[] | null;
		star: StarSystem;
		port: SystemObject;
		pilot: ComponentProps<typeof Missions>['pilot'];
		languages: PilotHoldings['languages'];
		/** The pilot overheard a language. */
		onlanguage: (language: LanguageId) => void;
		notes: PilotHoldings['notes'];
		/** Writes down one of the things said in this turn of the talk. */
		onnote: (turn: number, line: number) => void;
		talk: PilotHoldings['talk'];
		/** The pilot has heard all of this turn of the talk. */
		onheard: (turn: number) => void;
		hires: EscortOffer[] | null;
		escorts: SavedEscort[];
		dice: Extract<OvOutcome, { type: 'gambled' }> | null;
		preview: (ctx: CanvasRenderingContext2D, ship: ShipClass, size: number) => void;
		onaccept: (id: string) => void;
		onrefuse: (id: string) => void;
		onhire: (id: string, keep: boolean) => void;
		ondismiss: (id: string) => void;
		ongamble: (stake: number, table: number) => void;
		/** The dice have stopped. */
		onsettled: () => void;
	}

	let {
		description,
		offers,
		star,
		port,
		pilot,
		languages,
		onlanguage,
		notes,
		onnote,
		talk,
		onheard,
		hires,
		escorts,
		dice,
		preview,
		onaccept,
		onrefuse,
		onhire,
		ondismiss,
		ongamble,
		onsettled
	}: Props = $props();

	type Page = 'room' | 'talk' | 'pilots' | 'dice';
	const TITLES: Record<Page, string> = {
		room: 'The room',
		talk: 'Talk at the bar',
		pilots: 'Pilots for hire',
		dice: 'Space dice'
	};

	let page = $state<Page>('room');
	/** How much of a turn of the talk the pilot has heard already. */
	function heardOf(turn: number): number {
		if (remembered(talk, Date.now()).some((past) => past.port === port.id && past.turn === turn))
			return Infinity;
		return left?.port === port.id && left.turn === turn ? left.heard : 0;
	}

	let now = $state(Date.now());
	/** What's been said stays up until the pilot asks for what's new. */
	let turn = $state(turnAt(Date.now()));
	// svelte-ignore state_referenced_locally
	let heard = $state(heardOf(turn));

	$effect(() => {
		const timer = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(timer);
	});

	onDestroy(() => (left = { port: port.id, turn, heard }));

	function listenAgain() {
		turn = turnAt(Date.now());
		heard = heardOf(turn);
	}
	let tongues = $derived(tonguesAt(port, turn));
	let news = $derived(
		newsAt(star, port, turn).map(({ text, kind }, index) => {
			const language = tongues[index];
			const parts = madeOut({ text, language }, languages);
			return {
				language,
				worthKeeping: !!kind || parts.some(({ foreign }) => foreign),
				kept: notes.some(({ id }) => id === noteId(port, turn, index)),
				parts
			};
		})
	);
	/** The dice table they sit down at. Its rules last until they leave the bar. */
	const table = newTable();

	/** The person the pilot is talking to. */
	let talkingTo = $state<string | null>(null);
	let patron = $derived(offers?.find(({ id }) => id === talkingTo) ?? null);
</script>

<div class="px-4 sm:px-5">
	<TuneTabs
		tabs={[
			['room', 'The room', offers?.length || undefined],
			['talk', 'Talk'],
			['pilots', 'Pilots for hire', hires?.length || undefined],
			['dice', 'Space dice']
		]}
		bind:tab={page}
		label="Around the bar"
		sticky={false}
	/>
</div>
<div
	class={[
		'flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 sm:px-5',
		page === 'dice' ? 'py-3' : 'py-4'
	]}
	role="tabpanel"
	aria-label={TITLES[page]}
	{@attach (panel) => {
		if (page) panel.scrollTop = 0;
	}}
>
	<h3 class="sr-only">{TITLES[page]}</h3>
	{#if page === 'room'}
		<p class="m-0 max-w-prose text-orb-highlight">{description}</p>
		{#if !offers}
			<p class="m-0 text-orb-muted">Looking around the room.</p>
		{:else if !offers.length}
			<p class="m-0 text-orb-muted">Nobody here is looking for a pilot right now.</p>
		{:else if patron}
			<div class="flex max-w-3xl flex-col items-start gap-4">
				{#if patron.giver}
					<div class="flex flex-col gap-1">
						<p class="game-text m-0 text-2xl leading-tight text-white">{patron.giver.name}</p>
						<p class="m-0 text-orb-muted">{patron.giver.look}</p>
					</div>
				{/if}
				<MissionOfferCard
					offer={patron}
					day={pilot.day}
					own={pilot.ship.shipClass}
					why={cantTake(pilot, patron)}
					onaccept={() => onaccept(patron.id)}
					ondecline={() => onrefuse(patron.id)}
				/>
				<button class="game-btn-secondary game-btn-small" onclick={() => (talkingTo = null)}>
					Back to the room
				</button>
			</div>
		{:else}
			<ul
				class="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3"
				aria-label="People with work"
			>
				{#each offers as offer (offer.id)}
					<li class="m-0">
						<button class="game-tile h-full" onclick={() => (talkingTo = offer.id)}>
							<span class="flex flex-col gap-1 py-1.5">
								<span class="game-text text-xl leading-tight text-white">
									{offer.giver?.name ?? 'Someone at the bar'}
								</span>
								<span class="text-orb-muted">
									{offer.giver?.look ?? 'They wave you over.'}
								</span>
							</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	{:else if page === 'talk'}
		<div>
			{#key turn}
				<BarTalk
					lines={news}
					{languages}
					{onlanguage}
					onkeep={(line) => onnote(turn, line)}
					onheard={() => onheard(turn)}
					minutes={Math.ceil(newTalkIn(turn, now) / 60_000)}
					onlisten={listenAgain}
					bind:heard
				/>
			{/key}
		</div>
	{:else if page === 'pilots'}
		<Hires pilots={hires} {escorts} credits={pilot.credits} {preview} {onhire} {ondismiss} />
	{:else}
		<BarDice {table} credits={pilot.credits} {dice} {ongamble} {onsettled} />
	{/if}
</div>
