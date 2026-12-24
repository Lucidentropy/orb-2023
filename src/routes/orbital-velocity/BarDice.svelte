<script lang="ts">
	import { count, GAMBLING, houseAt, SYMBOLS } from '$lib/data/orbitalVelocity/barDice';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { FRAME_MS, rollDice, type DieFrame } from '$lib/orbitalVelocity/diceRoll';
	import type { OvOutcome } from '$lib/types/orbitalVelocity';
	import { onDestroy } from 'svelte';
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

	// svelte-ignore state_referenced_locally
	let settled = $state.raw(dice?.table === table ? dice : null);
	let rolling = $state(false);
	/** The last throw never got an answer. */
	let unanswered = $state(false);
	let house = $derived(houseAt(table));
	/** Where the dice are, once there has been a throw. */
	let frame = $state.raw<DieFrame[]>([]);
	let width = $state(0);
	/** Where the die furthest left stops. */
	let leftmost = $state(0);
	let view = $derived(viewOf(width, leftmost));
	let models = $state.raw<DiceModels | null>(null);
	let canvas = $state<HTMLCanvasElement>();
	let symbols = $state<HTMLElement>();
	let net = $derived(settled ? settled.won - settled.stake : 0);

	let animation = 0;
	let giveUp: ReturnType<typeof setTimeout> | undefined;

	function finish() {
		clearTimeout(giveUp);
		rolling = false;
		onsettled();
	}

	function bet(stake: number) {
		rolling = true;
		unanswered = false;
		giveUp = setTimeout(() => {
			unanswered = true;
			finish();
		}, NO_ANSWER);
		ongamble(stake, table);
	}

	function play(thrown: NonNullable<typeof dice>) {
		clearTimeout(giveUp);
		cancelAnimationFrame(animation);
		rolling = true;
		const frames = rollDice(thrown.faces, thrown.seed);
		leftmost = Math.min(...frames[frames.length - 1].map(({ at }) => at[0]));
		const start = performance.now();
		const show = () => {
			const at = isCalm() ? Infinity : Math.floor((performance.now() - start) / FRAME_MS);
			frame = frames[Math.min(at, frames.length - 1)];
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

	onDestroy(() => {
		clearTimeout(giveUp);
		if (animation) cancelAnimationFrame(animation);
		if (rolling) onsettled();
	});
</script>

<div class="fine flex shrink-0 grow flex-col gap-2">
	<div
		class="stakes grid shrink-0 grid-cols-2 gap-3 sm:grid-cols-4"
		role="group"
		aria-label="Throw the dice"
	>
		{#each GAMBLING.stakes as stake (stake)}
			<button
				class="game-btn-primary stake"
				disabled={rolling || stake > credits}
				onclick={() => bet(stake)}
			>
				Stake {formatCredits(stake)}
			</button>
		{/each}
	</div>
	<div class="flex min-h-24 shrink-0 flex-col sm:min-h-16" role="status">
		{#if rolling}
			<p class="m-0 text-xl text-orb-muted">The dice are out.</p>
		{:else if unanswered}
			<p class="m-0 text-xl text-(--orb-warning)">
				Nobody was looking, so that one didn’t count. Throw again.
			</p>
		{:else if settled}
			<div class="game-text flex flex-wrap items-baseline gap-x-5">
				<span class="text-3xl leading-none text-white tabular-nums">{count(settled.tally)}</span>
				<span
					class={[
						'text-2xl leading-none tabular-nums',
						net > 0 ? 'text-(--orb-success)' : net < 0 ? 'text-(--orb-danger-muted)' : 'text-white'
					]}
				>
					{net > 0 ? `+${formatCredits(net)}` : net < 0 ? `-${formatCredits(-net)}` : 'Even'}
				</span>
				<span class="text-lg leading-tight text-orb-highlight">{settled.text}</span>
			</div>
			<p class="m-0 leading-tight text-orb-muted">{settled.steps.join(' ')}</p>
		{:else}
			<p class="m-0 text-xl text-orb-muted">
				Pick a stake to throw. The rules are below. They’ll explain afterwards, they say.
			</p>
		{/if}
	</div>
	<section class="relative m-0 flex grow flex-col gap-2">
		<div
			class="pointer-events-none absolute -inset-x-4 bottom-0 z-1 overflow-clip sm:-inset-x-10"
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
		<div class="flex flex-wrap items-baseline gap-x-4">
			<h4 class="game-title game-title-small">{house.name}</h4>
			<p class="m-0 text-orb-muted">
				Official rules, {house.edition}. Read them before you throw.
			</p>
		</div>
		<div class="gap-6 sm:columns-2 lg:columns-3 2xl:columns-4">
			{#each house.articles as { title, clauses }, index (title)}
				<div class="mb-2">
					<h5 class="game-heading m-0 mb-1 break-after-avoid">Article {index + 1}. {title}</h5>
					<ul class="m-0 list-none p-0 leading-tight text-orb-highlight">
						{#each clauses as { number, text } (number)}
							<li class="m-0 mb-0.5 flex break-inside-avoid gap-2">
								<span class="w-7 shrink-0 text-right text-orb-subtle tabular-nums">§ {number}</span>
								<span>{text}</span>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</div>
		<p class="m-0 leading-tight text-orb-muted">
			<span class="text-white">Schedule A.</span> Exactly, near enough, pays {GAMBLING.prizes[0]
				.pays}× your stake, and close pays {GAMBLING.prizes[1].pays}×. As near as it is far gets
			your stake back. The house called {count(house.called)}.
			<span class="ml-2 text-white">Schedule B.</span> What the symbols are worth before the rules, and
			what kind they are.
		</p>
		<ul
			bind:this={symbols}
			class="m-0 grid list-none grid-cols-3 gap-x-3 gap-y-1 p-0 leading-tight sm:grid-cols-6 lg:grid-cols-9"
		>
			{#each SYMBOLS as name, symbol (name)}
				<li class="m-0 flex items-center gap-2 text-orb-highlight">
					<DieFace {symbol} class="size-6 shrink-0" />
					<span>
						<span class="block text-white">{name}</span>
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
	.stakes .stake {
		min-height: 3.25rem;
		font-size: 1.375rem;
	}

	/* Small enough on most screens for the stakes, the rules and the symbols to be in view together. */
	.fine {
		font-size: 0.75rem;
	}

	@media (min-width: 80rem) and (min-height: 56rem) {
		.fine {
			font-size: 0.875rem;
		}
	}
</style>
