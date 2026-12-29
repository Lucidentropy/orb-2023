<script lang="ts">
	import { dev } from '$app/environment';
	import {
		count,
		GAMBLING,
		houseAt,
		sideOf,
		SYMBOLS,
		symbolsOf,
		verdictsOf
	} from '$lib/data/orbitalVelocity/barDice';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { FRAME_MS, rollDice, rollLate } from '$lib/orbitalVelocity/diceRoll';
	import type { OvOutcome } from '$lib/types/orbitalVelocity';
	import { onDestroy, onMount } from 'svelte';
	import { beamUp, burst, dropIn, type ShownDie } from './diceBurst';
	import { diceModels, viewOf, type DiceModels } from './diceModels';
	import { isCalm } from './graphics';
	import DieFace from './ui/DieFace.svelte';

	interface Props {
		/** Which table it is, as each has its own rules. */
		table: number;
		credits: number;
		/** The last throw, as the server settled it. */
		dice: Extract<OvOutcome, { type: 'gambled' }> | null;
		ongamble: (stake: number, table: number) => void;
		/** The dice have stopped, or there won't be a throw after all. */
		onsettled: () => void;
	}

	let { table, credits, dice, ongamble, onsettled }: Props = $props();

	/** How long to wait for the server's throw before the table opens again, in ms. */
	const NO_ANSWER = 4000;
	/** How long the first dice lie there before any more come in, in ms. */
	const THEN_MORE = 700;
	const DEALER_DIES_MS = 5000;

	// svelte-ignore state_referenced_locally
	let settled = $state.raw(dice?.table === table ? dice : null);
	let rolling = $state(false);
	/** What's going on while they roll. */
	let happening = $state('');
	/** The last throw never got an answer. */
	let unanswered = $state(false);
	let dealer = $state<'fine' | 'dying' | 'dead'>('fine');
	let house = $derived(houseAt(table));
	/** Where the dice are, once there has been a throw. */
	let frame = $state.raw<ShownDie[]>([]);
	let width = $state(0);
	/** Where the die furthest left stops. */
	let leftmost = $state(0);
	let view = $derived(viewOf(width, leftmost));
	let models = $state.raw<DiceModels | null>(null);
	let canvas = $state<HTMLCanvasElement>();
	let symbols = $state<HTMLElement>();
	let net = $derived(settled ? settled.won - settled.stake : 0);
	let verdicts = $derived(settled ? verdictsOf(settled.seed, net) : []);

	let animation = 0;
	let giveUp: ReturnType<typeof setTimeout> | undefined;

	function finish() {
		clearTimeout(giveUp);
		rolling = false;
		onsettled();
	}

	function loseDealer() {
		dealer = 'dying';
		happening = 'The dice are out.';
		unanswered = false;
		settled = null;
		frame = [];
		giveUp = setTimeout(() => (dealer = 'dead'), DEALER_DIES_MS);
	}

	function bet(stake: number, dies: boolean) {
		if (dies) return loseDealer();
		rolling = true;
		happening = 'The dice are out.';
		unanswered = false;
		giveUp = setTimeout(() => {
			unanswered = true;
			finish();
		}, NO_ANSWER);
		ongamble(stake, table);
	}

	const GOINGS = {
		exploded: (dice: ShownDie[], die: number) => [burst(dice, die), 'That’s not normal.'],
		beamed: (dice: ShownDie[], die: number) => [beamUp(dice, die), 'Somebody wanted that one.'],
		portal: (dice: ShownDie[], die: number) => [dropIn(dice, die), 'That wasn’t there before.']
	} satisfies Record<string, (dice: ShownDie[], die: number) => [ShownDie[][], string]>;

	function play(thrown: NonNullable<typeof dice>, atRest = false) {
		clearTimeout(giveUp);
		cancelAnimationFrame(animation);
		rolling = true;
		const lie = (many: number, still: ShownDie[]) => Array<ShownDie[]>(many).fill(still);
		const pause = Math.round(THEN_MORE / FRAME_MS);
		const frames = rollDice(thrown.faces, thrown.seed).map((dice) =>
			dice.map((die, kind): ShownDie => ({ ...die, kind }))
		);
		const landed = frames[frames.length - 1];
		let lying = landed;
		const news: [number, string][] = [[0, 'The dice are out.']];
		if (thrown.lost) {
			const { die, how } = thrown.lost;
			const [going, said] = GOINGS[how](lying, die);
			frames.push(...lie(pause, lying), ...going);
			news.push([frames.length - going.length, said]);
			lying = going[going.length - 1];
		}
		for (const [round, symbols] of thrown.late.entries()) {
			const late = symbols.map(sideOf);
			const faces = late.map(({ face }) => face);
			const rolled = rollLate(lying, faces, thrown.seed + 1 + round);
			if (!rolled) break;
			frames.push(...lie(pause, lying));
			news.push([frames.length, round ? 'Even more dice are out.' : 'More dice are out.']);
			const there = lying;
			frames.push(
				...rolled.map((dice) => [
					...there,
					...dice.slice(there.length).map((die, at): ShownDie => ({ ...die, kind: late[at].die }))
				])
			);
			lying = frames[frames.length - 1];
		}
		leftmost = Math.min(...landed.concat(lying).map(({ at }) => at[0]));
		const start = performance.now();
		const show = () => {
			const at = atRest || isCalm() ? Infinity : Math.floor((performance.now() - start) / FRAME_MS);
			frame = frames[Math.min(at, frames.length - 1)];
			happening = news.findLast(([from]) => at >= from)?.[1] ?? '';
			if (at < frames.length - 1) {
				animation = requestAnimationFrame(show);
				return;
			}
			settled = thrown;
			finish();
		};
		show();
	}

	// svelte-ignore state_referenced_locally
	let played = dice;
	$effect(() => {
		if (!dice || dice === played) return;
		played = dice;
		play(dice);
	});

	$effect(() => {
		if (!canvas || !symbols) return;
		let gone = false;
		diceModels(canvas, [...symbols.querySelectorAll('svg')]).then((made) => {
			if (gone) made?.dispose();
			else models = made;
		});
		return () => {
			gone = true;
			models?.dispose();
		};
	});

	$effect(() => {
		if (width) models?.draw(frame, view);
	});

	onMount(() => {
		if (settled) play(settled, true);
	});

	onDestroy(() => {
		clearTimeout(giveUp);
		if (animation) cancelAnimationFrame(animation);
		if (rolling) onsettled();
	});
</script>

<div class="flex shrink-0 grow flex-col gap-2 text-xs">
	<div
		class={[
			'play flex min-h-32 shrink-0 grow flex-col justify-center px-4 py-1 sm:min-h-18',
			(rolling || settled || dealer !== 'fine') && 'play-on'
		]}
		role="status"
	>
		{#if dealer === 'dead'}
			<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
				<p class="game-text m-0 text-2xl leading-tight text-white">
					Your dealer died. You’ll have to wait a moment for a new one.
				</p>
				<button class="game-btn-primary" onclick={() => (dealer = 'fine')}>Okay</button>
			</div>
		{:else if rolling || dealer === 'dying'}
			<p class="game-text m-0 text-2xl leading-none text-white">
				{happening}
			</p>
		{:else if unanswered}
			<p class="m-0 text-base text-(--orb-warning)">
				Nobody was looking, so that one didn’t count. Throw again.
			</p>
		{:else if settled}
			<div class="game-text flex flex-wrap items-center gap-x-4 gap-y-1">
				<span
					class={[
						'text-4xl leading-none tabular-nums',
						net > 0 ? 'text-(--orb-success)' : net < 0 ? 'text-(--orb-danger-muted)' : 'text-white'
					]}
				>
					{net > 0 ? `+${formatCredits(net)}` : net < 0 ? `-${formatCredits(-net)}` : 'Even'}
				</span>
				<span class="text-2xl leading-none text-white">{settled.text}</span>
				<ul
					class="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-base leading-none text-white sm:ml-auto"
					aria-label="The dice that counted"
				>
					{#each symbolsOf(settled.faces) as symbol, die (die)}
						<li class="m-0 flex items-center gap-2">
							<DieFace
								{symbol}
								class={['size-8 shrink-0', settled.lost?.die === die && 'opacity-40']}
							/>
							<span>
								<span class="block">{SYMBOLS[symbol]}</span>
								<span class="block text-sm leading-tight text-orb-muted">{verdicts[die]}</span>
							</span>
						</li>
					{/each}
				</ul>
			</div>
			<p class="m-0 mt-1.5 text-base leading-tight text-orb-highlight">{settled.reckoning}</p>
		{:else}
			<p class="m-0 text-center text-base leading-tight text-white">
				Space dice is a deep game of skill and strategy. Every rule was crafted by hand for a
				perfectly skill-based experience, and the rules never change.
			</p>
			<p class="m-0 mt-0.5 text-center text-base leading-tight text-orb-highlight">
				To play, pick a stake below. The dice are thrown for you, and then you’re told if you won.
			</p>
		{/if}
	</div>
	<div class="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-2">
		<div>
			<h4 class="game-title game-title-small">{house.name}</h4>
			<p class="m-0 text-orb-muted">
				Official rules, never changed ({house.edition}).
			</p>
		</div>
		<div
			class="grid grid-cols-2 items-center gap-2 max-sm:w-full sm:flex"
			role="group"
			aria-label="Throw the dice"
		>
			<span class="game-label max-sm:col-span-2 sm:mr-1">Your stake</span>
			{#each GAMBLING.stakes as stake (stake)}
				<button
					class="game-btn-primary"
					disabled={rolling || dealer !== 'fine' || stake > credits}
					onclick={({ shiftKey }) =>
						bet(stake, (dev && shiftKey) || Math.random() < GAMBLING.dealerDies)}
				>
					{formatCredits(stake)}
				</button>
			{/each}
		</div>
	</div>
	<section class="relative m-0 flex shrink-0 flex-col gap-1">
		<div
			class="pointer-events-none absolute -inset-x-4 -bottom-2 z-1 overflow-clip sm:-inset-x-5"
			style:top="{-view.above}px"
			bind:clientWidth={width}
			aria-hidden="true"
		>
			<canvas
				bind:this={canvas}
				style:height="{view.height}px"
				class={[
					'block w-full transition-opacity duration-300 motion-reduce:transition-none',
					!(models && frame.length) && 'opacity-0'
				]}
			></canvas>
		</div>
		<div class="gap-4 sm:columns-2 lg:columns-3">
			{#each house.phases as { title, rules }, index (title)}
				<div class="mb-1 leading-tight text-orb-highlight" role="list" aria-label={title}>
					{#each rules as { number, text }, at (number)}
						<div class="break-inside-avoid" role="listitem">
							{#if !at}
								<h5 class="game-heading m-0 mb-0.5 leading-tight">Phase {index + 1}: {title}</h5>
							{/if}
							<p class="m-0 mb-0.5 flex gap-1.5">
								<span class="w-6 shrink-0 text-right text-orb-subtle tabular-nums">{number}</span>
								<span>{text}</span>
							</p>
						</div>
					{/each}
				</div>
			{/each}
		</div>
		<p class="m-0 leading-tight text-orb-muted">
			<span class="text-white">Payouts.</span> Exactly, near enough, pays {GAMBLING.prizes[0].pays}×
			your stake, and close pays {GAMBLING.prizes[1].pays}×. As near as it is far gets your stake
			back. The house called {count(house.called)}.
			<span class="ml-2 text-white">Symbols.</span> What each is worth before the rules, and its kind.
		</p>
		<ul
			bind:this={symbols}
			class="m-0 grid list-none grid-cols-3 gap-x-2 gap-y-1 p-0 leading-tight sm:grid-cols-6 lg:grid-cols-9"
		>
			{#each SYMBOLS as name, symbol (name)}
				<li class="m-0 flex items-center gap-1.5 text-orb-highlight">
					<DieFace {symbol} class="size-5 shrink-0" />
					<span>
						<span class="block whitespace-nowrap text-white">{name}</span>
						<span class="block text-orb-muted tabular-nums">
							{count(house.worth[symbol])}, {house.kinds[symbol]}
						</span>
					</span>
				</li>
			{/each}
		</ul>
	</section>
</div>

<style>
	.play {
		border: 1px solid var(--orb-border);
		background: var(--game-scrim);
		box-shadow: inset 0 0 1.5rem color-mix(in srgb, var(--orb-highlight) 8%, transparent);
		transition:
			border-color 0.3s,
			box-shadow 0.3s;
	}

	.play-on {
		border-color: var(--orb-highlight);
		box-shadow: inset 0 0 2.5rem color-mix(in srgb, var(--orb-highlight) 22%, transparent);
	}
</style>
