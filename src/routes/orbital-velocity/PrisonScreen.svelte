<script lang="ts">
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import {
		colonyOf,
		fineLeft,
		groundsOf,
		PRISON,
		PRISON_ESCAPES,
		PRISON_JOBS
	} from '$lib/data/orbitalVelocity/prison';
	import type { PrisonExit, PrisonJobId, Sentence, StarSystem } from '$lib/types/orbitalVelocity';
	import { onDestroy, type ComponentProps } from 'svelte';
	import PortScene from './PortScene.svelte';
	import Blocks from './ui/Blocks.svelte';
	import Credits from './ui/Credits.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import Meter from './ui/Meter.svelte';

	interface Props {
		sentence: Sentence;
		credits: number;
		/** Where the light comes from at a colony that isn't on the map. */
		star: StarSystem;
		/** Something is over this window, so keys aren't for it. */
		covered: boolean;
		preview: ComponentProps<typeof PortScene>['preview'];
		/** Why the last thing asked of the server didn't go through. */
		refused: string;
		onwork: (job: PrisonJobId) => void;
		onleave: (exit: PrisonExit) => void;
	}

	let { sentence, credits, star, covered, preview, refused, onwork, onleave }: Props = $props();

	const TICK_MS = 100;

	let colony = $derived(colonyOf(sentence));
	let grounds = $derived(groundsOf(colony));
	let jobs = $derived(sentence.jobs);

	let shift = $state<PrisonJobId | null>(null);
	/** Seconds of the shift that have gone by. */
	let worked = $state(0);
	let timer: ReturnType<typeof setInterval> | undefined;

	let days = $derived(`${sentence.days} ${sentence.days === 1 ? 'day' : 'days'}`);
	let short = $derived(PRISON.favors - sentence.favors);
	let fine = $derived(fineLeft(sentence));

	const count = (amount: number, one: string) => `${amount} ${one}${amount === 1 ? '' : 's'}`;
	const earns = ({ days, favors }: (typeof PRISON_JOBS)[PrisonJobId]) =>
		`${count(days, 'day')} off${favors ? ` and ${count(favors, 'favor')}` : ''}`;

	function work(job: PrisonJobId) {
		if (shift) return;
		const started = performance.now();
		shift = job;
		worked = 0;
		timer = setInterval(() => {
			worked = (performance.now() - started) / 1000;
			if (worked < PRISON_JOBS[job].seconds) return;
			clearInterval(timer);
			shift = null;
			onwork(job);
		}, TICK_MS);
	}

	onDestroy(() => clearInterval(timer));

	/** The ways out other than working. */
	let exits = $derived([
		{
			exit: 'fine' as const,
			name: 'Pay the fine',
			about: formatCredits(fine),
			why: fine > credits ? `You have ${formatCredits(credits)}` : ''
		},
		{
			exit: 'escape' as const,
			name: PRISON_ESCAPES[sentence.escape].name,
			about: 'Whoever locked you up won’t like it',
			why: short > 0 ? `Needs ${count(short, 'more favor')}` : ''
		}
	]);

	function onKey(event: KeyboardEvent) {
		if (covered || shift || event.repeat) return;
		if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
		const at = Number(/^(?:Digit|Numpad)([1-5])$/.exec(event.code)?.[1]) - 1;
		const exit = exits[at - jobs.length];
		if (!jobs[at] && !exit) return;
		event.preventDefault();
		event.stopPropagation();
		if (jobs[at]) work(jobs[at]);
		else if (!exit.why) onleave(exit.exit);
	}
</script>

<svelte:window onkeydowncapture={onKey} />

<GameWindow
	title={colony.name}
	kicker={sentence.faction ? `Penal colony · ${FACTIONS[sentence.faction].name}` : 'Penal colony'}
	prominent
	flush
>
	<PortScene
		port={grounds.planet}
		star={grounds.system ?? star}
		ship="shuttle"
		portrait={() => false}
		{preview}
	/>
	<div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4 sm:px-5">
		<p class="about m-0 max-w-md text-lg text-white">{colony.description}</p>
		<div class="mt-auto grid gap-x-5 gap-y-4 pt-24 md:grid-cols-2">
			<section class="flex flex-col gap-1.5" aria-label="Work">
				<h3 class="game-heading mb-1">Work it off</h3>
				{#if shift}
					<div class="game-item over flex flex-1 flex-col gap-2" role="status">
						<span class="game-text text-xl leading-tight text-white">{PRISON_JOBS[shift].name}</span
						>
						<Meter value={worked} most={PRISON_JOBS[shift].seconds} />
						<span class="text-orb-highlight">{PRISON_JOBS[shift].busy}</span>
					</div>
				{:else}
					{#each jobs as job, at (job)}
						<button class="game-tile over" onclick={() => work(job)}>
							<span class="min-w-0 flex-1">
								<span class="game-text block text-xl leading-tight text-white"
									>{PRISON_JOBS[job].name}</span
								>
								<span class="block text-orb-muted">{PRISON_JOBS[job].about}</span>
							</span>
							<span class="text-right text-orb-highlight">{earns(PRISON_JOBS[job])}</span>
							<kbd class="game-key max-md:hidden">{at + 1}</kbd>
						</button>
					{/each}
				{/if}
			</section>
			<section class="flex flex-col gap-1.5" aria-label="Other ways out">
				<h3 class="game-heading mb-1">Or don’t</h3>
				{#each exits as { exit, name, about, why }, at (exit)}
					<button class="game-tile over" disabled={!!shift || !!why} onclick={() => onleave(exit)}>
						<span class="min-w-0 flex-1">
							<span class="game-text block text-xl leading-tight text-white">{name}</span>
							<span class="block text-orb-muted">{about}</span>
						</span>
						{#if why}<span class="text-right text-orb-highlight">{why}</span>{/if}
						<kbd class="game-key max-md:hidden">{jobs.length + at + 1}</kbd>
					</button>
				{/each}
			</section>
		</div>
	</div>
	{#snippet status()}
		{#if refused}
			<p class="m-0 mb-2 text-(--orb-warning)">{refused}</p>
		{/if}
		<dl class="m-0 flex flex-wrap items-end gap-x-6 gap-y-2">
			<div>
				<dt class="game-label">Credits</dt>
				<dd class="m-0 text-lg leading-tight text-white"><Credits /></dd>
			</div>
			<div>
				<dt class="game-label">Favors owed to you</dt>
				<dd class="m-0 text-lg leading-tight text-white tabular-nums">{sentence.favors}</dd>
			</div>
			<div class="flex w-fit flex-col gap-1.5">
				<div class="flex items-baseline justify-between gap-2">
					<dt class="game-label">Left to serve</dt>
					<dd class="m-0 text-sm leading-tight text-white tabular-nums">{days}</dd>
				</div>
				<Blocks lit={sentence.days} of={sentence.of} />
			</div>
		</dl>
	{/snippet}
</GameWindow>

<style>
	.about {
		text-shadow: 0 0 0.75rem var(--orb-bg-deep);
	}

	/* Over a picture, a tile needs more of its own background. */
	.over:not(:hover, :focus-visible) {
		background: color-mix(in srgb, var(--orb-bg-deep) 78%, transparent);
	}
</style>
