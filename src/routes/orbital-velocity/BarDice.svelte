<script lang="ts">
	import { DICE_FACES, GAMBLING, scoreOf } from '$lib/data/orbitalVelocity/barLife';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import type { OvOutcome } from '$lib/types/orbitalVelocity';
	import { onDestroy } from 'svelte';
	import { FRAME_MS, restingDice, rollDice, TABLE, type DieFrame } from './diceRoll';
	import { isCalm } from './graphics';
	import DieFace from './ui/DieFace.svelte';

	interface Props {
		credits: number;
		/** The last throw, as the server settled it. */
		dice: Extract<OvOutcome, { type: 'gambled' }> | null;
		ongamble: (stake: number) => void;
		/** The dice have stopped, or there won't be a throw after all. */
		onsettled: () => void;
	}

	let { credits, dice, ongamble, onsettled }: Props = $props();

	/** How long to wait for the server's throw before the table opens again, in ms. */
	const NO_ANSWER = 4000;
	/** Each face from 1 to 6, turned to its side of the die as in `diceRoll.ts`. */
	const SIDES = [
		{ turn: '', axis: 2, sign: 1 },
		{ turn: 'rotateY(90deg)', axis: 0, sign: 1 },
		{ turn: 'rotateX(-90deg)', axis: 1, sign: 1 },
		{ turn: 'rotateX(90deg)', axis: 1, sign: -1 },
		{ turn: 'rotateY(-90deg)', axis: 0, sign: -1 },
		{ turn: 'rotateY(180deg)', axis: 2, sign: -1 }
	];
	const LIGHT = [-0.35, 0.5, 0.79];

	// svelte-ignore state_referenced_locally
	let settled = $state.raw(dice);
	let rolling = $state(false);
	// svelte-ignore state_referenced_locally
	let frame = $state.raw<DieFrame[]>(restingDice(settled?.faces ?? [6, 6, 6]));
	let width = $state(0);
	let size = $derived(width / (TABLE.width + 0.8));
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
		giveUp = setTimeout(finish, NO_ANSWER);
		ongamble(stake);
	}

	function play(thrown: NonNullable<typeof dice>) {
		clearTimeout(giveUp);
		cancelAnimationFrame(animation);
		rolling = true;
		const frames = rollDice(thrown.faces);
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

	onDestroy(() => {
		clearTimeout(giveUp);
		if (animation) cancelAnimationFrame(animation);
		if (rolling) onsettled();
	});

	function placed({ at, turn }: DieFrame): string {
		const place = at.map((part) => `${(part * size).toFixed(2)}px`).join(',');
		const columns = turn.map((way) => `${way.map((part) => part.toFixed(5)).join(',')},0`);
		return `translate3d(${place}) matrix3d(${columns.join(',')},0,0,0,1)`;
	}

	/** How dark a side of a die is, from the way it faces. */
	function shade({ turn }: DieFrame, { axis, sign }: (typeof SIDES)[number]): number {
		const lit = turn[axis].reduce((sum, part, index) => sum + part * LIGHT[index], 0) * sign;
		return 0.6 - 0.6 * Math.max(0, lit);
	}
</script>

<div class="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
	<div class="table" bind:clientWidth={width} style:--die="{size}px">
		<div class="felt">
			{#each frame as { at }, index (index)}
				<div
					class="shadow"
					style:transform="translate3d({at[0] * size}px, {at[1] * size}px, 1px) scale({1 +
						at[2] * 0.2})"
					style:opacity={Math.max(0.15, 0.95 - at[2] * 0.25)}
				></div>
			{/each}
			{#each frame as die, index (index)}
				<div class="die" style:transform={placed(die)}>
					{#each SIDES as side, at (at)}
						<div class="core" style:transform="{side.turn} translateZ({size * 0.47}px)"></div>
						<div
							class="face"
							style:transform="{side.turn} translateZ({size * 0.5}px)"
							style:--shade={shade(die, side)}
						>
							<DieFace value={at + 1} class="size-[70%]" />
						</div>
					{/each}
				</div>
			{/each}
		</div>
	</div>
	<div class="flex flex-col gap-4">
		<div class="flex min-h-28 flex-col gap-1" role="status">
			{#if rolling}
				<p class="m-0 text-xl text-orb-muted">The dice are out.</p>
			{:else if settled}
				<div class="game-text flex flex-wrap items-baseline gap-x-6">
					<span class="text-5xl text-white tabular-nums">{scoreOf(settled.faces)}</span>
					<span
						class={[
							'text-3xl tabular-nums',
							net > 0
								? 'text-(--orb-success)'
								: net < 0
									? 'text-(--orb-danger-muted)'
									: 'text-white'
						]}
					>
						{net > 0 ? `+${formatCredits(net)}` : net < 0 ? `-${formatCredits(-net)}` : 'Even'}
					</span>
				</div>
				<p class="m-0 text-xl text-orb-highlight">
					<span class="sr-only">
						{settled.faces.map((face) => DICE_FACES[face - 1]).join(', ')}.
					</span>
					{settled.text}
				</p>
			{:else}
				<p class="m-0 text-xl text-orb-muted">Three dice, and someone waiting for your stake.</p>
			{/if}
		</div>
		<div class="grid grid-cols-2 gap-2">
			{#each GAMBLING.stakes as stake (stake)}
				<button
					class="game-btn-secondary"
					disabled={rolling || stake > credits}
					onclick={() => bet(stake)}
				>
					Stake {formatCredits(stake)}
				</button>
			{/each}
		</div>
		<h4 class="game-heading m-0">What it pays</h4>
		<dl class="game-facts">
			<dt>Three of a kind</dt>
			<dd>{GAMBLING.pays.triple}× your stake</dd>
			<dt>{GAMBLING.wins} or more</dt>
			<dd>{GAMBLING.pays.win}× your stake</dd>
			<dt>{GAMBLING.ties}</dt>
			<dd>Your stake back</dd>
			<dt>Anything less</dt>
			<dd>Nothing</dd>
		</dl>
		<p class="m-0 text-orb-muted">The house comes out slightly ahead over a long enough night.</p>
	</div>
</div>
<div class="flex flex-col gap-3">
	<h4 class="game-heading m-0">Faces</h4>
	<ul class="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-6">
		{#each DICE_FACES as name, index (name)}
			<li class="game-well m-0 flex flex-col items-center gap-1 p-2 text-orb-highlight">
				<DieFace value={index + 1} class="size-10" />
				<span class="game-text text-white">{name} {index + 1}</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	.table {
		position: relative;
		z-index: 1;
		width: 100%;
		/* Short enough to leave the stakes in view, on any screen. */
		max-width: clamp(20rem, (100dvh - 31rem) * 1.77, 60rem);
		aspect-ratio: 7.8 / 4.4;
		margin-inline: auto;
		perspective: 70rem;
	}

	.felt {
		position: absolute;
		top: 48%;
		left: 50%;
		width: calc(var(--die) * 7.16);
		height: calc(var(--die) * 4.36);
		border: calc(var(--die) * 0.08) solid var(--orb-accent);
		background: radial-gradient(
			circle at 45% 35%,
			color-mix(in srgb, var(--orb-accent) 45%, var(--orb-bg-deep)),
			var(--orb-bg-mid) 75%
		);
		transform: translate(-50%, -50%) rotateX(28deg);
		transform-style: preserve-3d;
	}

	.die,
	.shadow {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 0;
		height: 0;
		transform-style: preserve-3d;
	}

	.shadow::before {
		content: '';
		position: absolute;
		inset: calc(var(--die) * -0.78);
		background: radial-gradient(closest-side, black 50%, transparent);
	}

	.face,
	.core {
		position: absolute;
		width: var(--die);
		height: var(--die);
		margin: calc(var(--die) / -2);
		backface-visibility: hidden;
	}

	.face {
		display: grid;
		place-items: center;
		border-radius: 14%;
		background: color-mix(in srgb, var(--orb-link) 85%, white);
		color: var(--orb-bg-mid);
	}

	.face::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background: var(--orb-bg-deep);
		opacity: var(--shade);
	}

	.core {
		width: calc(var(--die) * 0.94);
		height: calc(var(--die) * 0.94);
		margin: calc(var(--die) * -0.47);
		background: color-mix(in srgb, var(--orb-accent) 70%, var(--orb-link));
	}
</style>
