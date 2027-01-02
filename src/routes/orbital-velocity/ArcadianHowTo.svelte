<script lang="ts">
	import { BATTLE } from '$lib/orbitalVelocity/arcadian';

	interface Props {
		/** The game is against another player, where the colors mean something else. */
		versus: boolean;
		onclose: () => void;
	}

	let { versus, onclose }: Props = $props();

	const share = (by: number) => `${Math.round(by * 100)}%`;
	const { power, care, thrift } = BATTLE.posts;

	const CREW = [
		['Captain', `${share(power)} more damage. Captains, crew and tricks cost ${thrift} less.`],
		['Gunner', `${share(power)} more damage.`],
		['Engineer', `${share(care)} more from repairs, shields and braces.`],
		['Comms', `Electronics cost ${thrift} less.`]
	];

	const LOCK = 'Target lock: your shots that land here always hit, for half as much again.';
	const SQUARES = [
		['quiet', 'Hardly any fire is coming at you.'],
		['medium', 'Some fire is coming at you.'],
		['heavy', 'Heavy fire. A good time to brace.'],
		['quiet lock', LOCK],
		['quiet gun', 'Big guns can fire here.']
	];
	const POSITIONS = [
		['quiet', `You’re in cover: hits do ${share(BATTLE.cover)} less.`],
		['medium', 'You’re in the open: hits do their usual damage.'],
		['heavy', 'They have a target lock on you. A good time to brace.'],
		['line heavy', 'The line over a round is the same for their ship. Red is where to hit them.'],
		['medium lock', LOCK],
		['medium gun', 'Big guns can fire here.']
	];
</script>

<dialog
	class="how game-frame"
	aria-labelledby="arcadian-how"
	{@attach (node) => node.showModal()}
	{onclose}
	onkeydown={(event) => event.stopPropagation()}
	onclick={({ target, currentTarget }) => {
		if (target === currentTarget) currentTarget.close();
	}}
>
	<div class="inside">
		<h4 id="arcadian-how" class="game-title game-title-small">How to play</h4>
		<p class="m-0">A turn-based game of actions and reactions, for two ships.</p>
		<dl>
			<dt class="game-label">To win</dt>
			<dd>
				Take their hull down to nothing. After {BATTLE.turns} turns, whoever has the larger share left
				wins.
			</dd>
			<dt class="game-label">Your turn</dt>
			<dd>
				Drag cards and actions onto the board. Each row is one of your crew, and each column is a
				round. There’s room for one order in each row and column. Press End turn, and both ships go
				at once.
			</dd>
			<dt class="game-label">Charge</dt>
			<dd>
				Orders cost charge. A round without one gives you {BATTLE.charge.order}, which you can spend
				in the rounds after it.
			</dd>
			<dt class="game-label">Your crew</dt>
			<dd class="pairs">
				{#each CREW as [name, does] (name)}
					<span class="text-white">{name}</span><span>{does}</span>
				{/each}
			</dd>
			<dt class="game-label">Squares</dt>
			<dd class="pairs">
				{#each versus ? POSITIONS : SQUARES as [look, means] (look)}
					<i class={['square', look]}></i><span>{means}</span>
				{/each}
			</dd>
			<dt class="game-label">Maneuvers</dt>
			<dd>
				They change the battle for both ships, for {BATTLE.maneuver.turns} turns from the next one. There’s
				one at a time, shown at the top in the color of whoever played it, and a new one takes its place.
				Close in and Pull away are always there.
			</dd>
			<dt class="game-label">Cards</dt>
			<dd>
				The actions next to End turn never run out. The cards in your hand do more, but you only get
				to use each one once. Right-click one to discard it, or to take it off the board.
			</dd>
		</dl>
		<div class="flex flex-wrap items-center justify-between gap-3">
			<p class="m-0 text-white">Point at anything to see what it does.</p>
			<button
				class="game-btn-primary"
				onclick={({ currentTarget }) => currentTarget.closest('dialog')?.close()}>Got it</button
			>
		</div>
	</div>
</dialog>

<style>
	.how {
		width: min(100% - 2rem, 42rem);
		max-height: none;
		margin: auto;
		padding: 0;
		border: 1px solid var(--orb-highlight);
		background: var(--orb-bg-deep);
		color: var(--orb-highlight);
		overflow: visible;
	}

	.how::backdrop {
		background: rgb(0 0 0 / 0.7);
	}

	.inside {
		display: grid;
		max-height: calc(100dvh - 2rem);
		overflow-y: auto;
		gap: 1rem;
		padding: 1.25rem;
	}

	dl {
		display: grid;
		gap: 0.875rem 1.25rem;
		grid-template-columns: max-content minmax(0, 1fr);
		margin: 0;
	}

	dt {
		padding-top: 0.125rem;
	}

	dd {
		margin: 0;
		line-height: 1.3;
	}

	.pairs {
		display: grid;
		align-items: center;
		gap: 0.375rem 0.75rem;
		grid-template-columns: max-content minmax(0, 1fr);
	}

	.square {
		width: 1.75rem;
		height: 1.5rem;
		border: 1px solid color-mix(in srgb, var(--danger) 60%, transparent);
		border-radius: 0.25rem;
		background:
			linear-gradient(225deg, var(--corner, transparent) 0 0.5rem, transparent 0.5625rem),
			color-mix(in srgb, var(--danger) var(--much), var(--orb-bg-deep));
	}

	.square.line {
		height: 0.25rem;
		background: var(--danger);
	}

	.quiet {
		--danger: var(--orb-success);
		--much: 16%;
	}

	.medium {
		--danger: var(--orb-warning);
		--much: 34%;
	}

	.heavy {
		--danger: var(--orb-danger);
		--much: 58%;
	}

	.lock {
		border: 2px dashed white;
	}

	.gun {
		--corner: var(--game-afterburner);
	}
</style>
