<script lang="ts">
	import { newTable } from '$lib/data/orbitalVelocity/barDice';
	import { newsAt, noteId, remembered, tonguesAt, turnAt } from '$lib/data/orbitalVelocity/barLife';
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
	import { untrack, type ComponentProps } from 'svelte';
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
	const now = Date.now();
	const before = untrack(() =>
		remembered(talk, pilot.day, now).find((heard) => heard.port === port.id)
	);
	const turn = before?.turn ?? turnAt(now);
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
	let heard = $state(before ? Infinity : 0);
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
		'flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 sm:px-10',
		page === 'dice' ? 'py-3' : 'py-5 sm:py-6'
	]}
	role="tabpanel"
	aria-label={TITLES[page]}
	{@attach (panel) => {
		if (page) panel.scrollTop = 0;
	}}
>
	<h3 class={page === 'dice' ? 'sr-only' : 'game-title title'}>{TITLES[page]}</h3>
	{#if page === 'room'}
		<p class="m-0 max-w-4xl text-xl text-orb-highlight sm:text-2xl">{description}</p>
		{#if !offers}
			<p class="m-0 text-xl text-orb-muted">Looking around the room.</p>
		{:else if !offers.length}
			<p class="m-0 text-xl text-orb-muted">Nobody here is looking for a pilot right now.</p>
		{:else if patron}
			<div class="flex max-w-4xl flex-col items-start gap-5 text-lg">
				{#if patron.giver}
					<div class="flex flex-col gap-1">
						<p class="game-text m-0 text-4xl text-white">{patron.giver.name}</p>
						<p class="m-0 text-xl text-orb-muted">{patron.giver.look}</p>
					</div>
				{/if}
				<MissionOfferCard
					offer={patron}
					day={pilot.day}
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
				class="m-0 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-3"
				aria-label="People with work"
			>
				{#each offers as offer (offer.id)}
					<li class="m-0">
						<button class="game-tile h-full" onclick={() => (talkingTo = offer.id)}>
							<span class="flex min-h-36 flex-col justify-center gap-2 p-3">
								<span class="game-text text-3xl leading-tight text-white">
									{offer.giver?.name ?? 'Someone at the bar'}
								</span>
								<span class="text-lg text-orb-muted">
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
			<BarTalk
				lines={news}
				{languages}
				{onlanguage}
				onkeep={(line) => onnote(turn, line)}
				onheard={() => onheard(turn)}
				bind:heard
			/>
		</div>
	{:else if page === 'pilots'}
		<Hires pilots={hires} {escorts} credits={pilot.credits} {preview} {onhire} {ondismiss} />
	{:else}
		<BarDice {table} credits={pilot.credits} {dice} {ongamble} {onsettled} />
	{/if}
</div>

<style>
	.title {
		font-size: clamp(2.5rem, min(7vw, 7vh), 5.5rem);
	}
</style>
