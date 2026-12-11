<script lang="ts">
	import type { ReplayScoreboard } from './scene';

	let {
		board,
		time,
		info = []
	}: {
		board: ReplayScoreboard;
		time: number;
		/** Label and value pairs listed beside the scoreboard. */
		info?: [string, string][];
	} = $props();

	/** The latest entry at or before the time for each key (the second field). */
	function latest<T extends [number, string | number, ...unknown[]]>(list: T[]) {
		const found = new Map<T[1], T>();
		for (const entry of list) if (entry[0] <= time) found.set(entry[1], entry);
		return found;
	}

	const teams = $derived(latest(board.teams));
	const teamScores = $derived(latest(board.teamScores));
	const scores = $derived(latest(board.scores));
	const pings = $derived(latest(board.pings));
	const teamRows = $derived(
		board.teamNames.map((name, team) => ({ name, score: teamScores.get(team)?.[2] ?? 0 }))
	);
	const playerRows = $derived(
		[...teams.values()]
			.map(([, name, team]) => ({
				name,
				team: board.teamNames[team] ?? '',
				score: scores.get(name)?.[2] ?? 0,
				ping: pings.get(name)?.[2] ?? 0,
				loss: pings.get(name)?.[3] ?? 0
			}))
			.sort((a, b) => b.score - a.score)
	);
</script>

<div class="screen">
	<div class="list" role="table" aria-label="Scoreboard">
		<div class="row team" role="row">
			<span role="columnheader">Team Name</span><span role="columnheader" class="num">Score</span>
		</div>
		{#each teamRows as row (row.name)}
			<div class="row team" role="row">
				<span role="cell">{row.name}</span><span role="cell" class="num">{row.score}</span>
			</div>
		{/each}
		<div class="row player" role="row">
			<span role="columnheader">Player Name</span><span role="columnheader">Team</span><span
				role="columnheader"
				class="num">Score</span
			><span role="columnheader" class="num">Ping</span><span role="columnheader" class="num"
				>PL</span
			>
		</div>
		{#each playerRows as row (row.name)}
			<div class="row player" role="row">
				<span role="cell">{row.name}</span><span role="cell">{row.team}</span><span
					role="cell"
					class="num">{row.score}</span
				><span role="cell" class="num">{row.ping}</span><span role="cell" class="num"
					>{row.loss}</span
				>
			</div>
		{/each}
	</div>
	{#if info.length}
		<dl class="info">
			{#each info as [label, value] (label)}
				<dt>{label}:</dt>
				<dd>{value}</dd>
			{/each}
		</dl>
	{/if}
</div>

<style>
	@font-face {
		font-family: 'Tribes Replay HUD';
		src: url('/images/tribes/replay/tribes-hud.woff') format('woff');
		font-display: swap;
	}

	/* The game's Tab screen: a dim grey overlay with green edges, the list boxed on the left. */
	.screen {
		position: absolute;
		/* Centred in the view above the replay bar. */
		top: calc(50% - 2.5rem);
		left: 50%;
		z-index: 4;
		display: flex;
		gap: 1.25rem;
		width: min(40rem, calc(100% - 2rem));
		max-height: calc(100% - 6rem);
		padding: 0.75rem;
		box-sizing: border-box;
		transform: translate(-50%, -50%);
		background:
			linear-gradient(#35ff24, #35ff24) left top / 6px 1px no-repeat,
			linear-gradient(#35ff24, #35ff24) left bottom / 6px 1px no-repeat,
			linear-gradient(#35ff24, #35ff24) right top / 6px 1px no-repeat,
			linear-gradient(#35ff24, #35ff24) right bottom / 6px 1px no-repeat,
			rgb(62 66 64 / 72%);
		border-inline: 1px solid #35ff24;
		color: #f4ecd2;
		font:
			16px / 15px 'Tribes Replay HUD',
			monospace;
		pointer-events: none;
		animation: board-in 0.2s ease-out;
	}

	/* The list box: doubled green frame, with the game's scroll bars down the side and along the bottom. */
	.list {
		position: relative;
		flex: 0 1 25rem;
		min-width: 0;
		padding: 6px 24px 24px 8px;
		background:
			linear-gradient(#0b0d0c, #0b0d0c) right 7px top 7px / 9px 40% no-repeat,
			linear-gradient(rgb(53 255 36 / 45%), rgb(53 255 36 / 45%)) right 7px top 7px / 9px
				calc(100% - 31px) no-repeat,
			linear-gradient(#0b0d0c, #0b0d0c) left 9px bottom 7px / 30% 9px no-repeat,
			linear-gradient(rgb(53 255 36 / 45%), rgb(53 255 36 / 45%)) left 9px bottom 7px /
				calc(100% - 33px) 9px no-repeat,
			rgb(20 24 22 / 55%);
		border: 1px solid rgb(53 255 36 / 75%);
		outline: 1px solid rgb(53 255 36 / 35%);
		outline-offset: 2px;
	}

	.row {
		display: grid;
		gap: 0.4rem;
	}

	.team {
		grid-template-columns: 1fr 3rem;
	}

	.player {
		grid-template-columns: 1fr 6.5rem 3rem 2.5rem 1.75rem;
	}

	.row span {
		overflow: hidden;
		white-space: nowrap;
	}

	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}

	.info {
		margin: 0;
		min-width: 0;
		color: #e8d9a8;
	}

	.info dt {
		margin-top: 0.35rem;
	}

	.info dt:first-child {
		margin-top: 0;
	}

	.info dd {
		margin: 0 0 0 0.75rem;
		overflow-wrap: anywhere;
	}

	@media (width < 40rem) {
		.info {
			display: none;
		}
	}

	@keyframes board-in {
		from {
			opacity: 0;
		}
	}
</style>
