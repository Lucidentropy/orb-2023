<script lang="ts">
	import { helmetOf } from '$lib/data/orbitalVelocity/helmets';
	import {
		acrossTable,
		advancePuck,
		barOpponent,
		cardPosition,
		EASY_PADDLE_WIDTH,
		moveBlocker,
		opponentSpeed,
		PUCK_OPPONENTS,
		PUCK_DIFFICULTIES,
		PUCK_MULTIPLAYER,
		type PuckDifficulty,
		type PuckWin,
		newPuckMatch,
		PUCK_TABLE,
		stepPuck,
		type TablePoint
	} from '$lib/orbitalVelocity/puckTable';
	import type { BarGuest, BarPalette } from '$lib/types/ovBars';
	import type { PuckAction, PuckInvite, PuckMatch } from '$lib/types/ovPuck';
	import { isCalm } from './graphics';
	import BarPlayer from './BarPlayer.svelte';
	import {
		BOARD,
		paintBlocker,
		paintPuck,
		paintPuckTrail,
		paintTable,
		slideBlocker
	} from './puckBoard';

	interface Props {
		puck: {
			wins: PuckWin[];
			match: PuckMatch | null;
			invite: PuckInvite | null;
			note: string;
			connected: boolean;
			onaction: (action: PuckAction) => boolean;
		};
		guests: BarGuest[];
		me: string;
		palette: BarPalette;
	}

	let { puck, guests, me, palette }: Props = $props();
	let choice = $state(0);
	let difficulty = $state<PuckDifficulty>('Medium');
	let puckPace = $derived(puck.match ? PUCK_MULTIPLAYER.pace : PUCK_DIFFICULTIES[difficulty]);
	let playerWidth = $derived(!puck.match && difficulty === 'Easy' ? EASY_PADDLE_WIDTH : 1);
	let recorded = $state<PuckWin[]>([]);
	let report: PuckWin | null = null;
	let profile = $derived(PUCK_OPPONENTS[choice] ?? PUCK_OPPONENTS[0]);
	/** The server takes 20 messages a second from a player, everything counted. */
	const AIM_MS = 66;
	const arrows = {
		ArrowLeft: [-1, 0],
		ArrowRight: [1, 0],
		ArrowUp: [0, -1],
		ArrowDown: [0, 1]
	} as const;
	let keys = new Set<keyof typeof arrows>();
	let solo = newPuckMatch();
	let opponent = barOpponent();
	let target: TablePoint = { ...solo.cards[0] };
	let ownCard = { ...solo.cards[0] };
	let farCard: TablePoint = { ...solo.cards[1] };
	let touch = $state<number | null>(null);
	let touchPoint: TablePoint | null = null;
	let mousePoint: TablePoint | null = null;
	let keyboard = $state(false);
	let canvas: HTMLCanvasElement;
	let mouseMode = $state<'locked' | 'fallback' | null>(null);
	let controlling = $derived(mouseMode !== null || touch !== null);
	let selected = $state('');
	let local = $state({ own: 0, rival: 0, winner: null as number | null, serve: 0, waiting: true });
	let rival = $derived(
		puck.match?.rival ?? {
			name: profile.name,
			helmet: { ...helmetOf(undefined, profile.name), id: profile.helmet }
		}
	);
	let invite = $derived(puck.invite?.incoming ? null : puck.invite);
	let available = $derived(guests.filter(({ spot }) => spot !== 'cards'));
	let message = $derived(
		local.winner === 0
			? 'You win'
			: local.winner === 1
				? `${rival.name} wins`
				: local.waiting
					? local.serve === 0
						? 'Your serve'
						: !puck.match && !controlling && !keyboard
							? `${rival.name} is waiting to serve`
							: `${rival.name} serves`
					: ''
	);

	function restart() {
		solo = newPuckMatch();
		opponent = barOpponent(profile);
		releaseControls();
		target = { ...solo.cards[0] };
	}

	function slideBy(dx: number, dy: number) {
		if (!dx && !dy) return;
		const bounds = canvas.getBoundingClientRect();
		if (!bounds.width || !bounds.height) return;
		target = slideBlocker(
			target,
			{
				x: (dx * BOARD.width) / bounds.width,
				y: (dy * BOARD.height) / bounds.height
			},
			playerWidth
		);
	}

	function stopBlocker() {
		target = { x: ownCard.x, y: ownCard.y };
	}

	function releaseMouse() {
		if (!mouseMode) return;
		mouseMode = null;
		mousePoint = null;
		stopBlocker();
		if (document.pointerLockElement === canvas) document.exitPointerLock();
	}

	function pointerLockChanged() {
		if (document.pointerLockElement === canvas) {
			if (mouseMode) mouseMode = 'locked';
			else document.exitPointerLock();
		} else if (mouseMode === 'locked') releaseMouse();
	}

	function moveMouse(event: MouseEvent) {
		if (mouseMode === 'locked') {
			if (document.pointerLockElement === canvas) slideBy(event.movementX, event.movementY);
		} else if (mouseMode === 'fallback') {
			const point = { x: event.clientX, y: event.clientY };
			if (mousePoint) slideBy(point.x - mousePoint.x, point.y - mousePoint.y);
			mousePoint = point;
		}
	}

	function mouseOut(event: MouseEvent) {
		if (mouseMode === 'fallback' && !event.relatedTarget) releaseMouse();
	}

	function takeControl(event: PointerEvent) {
		if (!event.isPrimary || event.button !== 0 || local.winner !== null) return;
		canvas.focus({ preventScroll: true });
		event.preventDefault();
		keyboard = false;
		if (event.pointerType === 'mouse') {
			if (mouseMode) {
				releaseMouse();
				return;
			}
			mouseMode = 'fallback';
			mousePoint = { x: event.clientX, y: event.clientY };
			void canvas.requestPointerLock?.()?.catch(() => {});
		} else {
			releaseMouse();
			touch = event.pointerId;
			touchPoint = { x: event.clientX, y: event.clientY };
			canvas.setPointerCapture(event.pointerId);
		}
	}

	function moveTouch(event: PointerEvent) {
		if (touch !== event.pointerId || !touchPoint) return;
		slideBy(event.clientX - touchPoint.x, event.clientY - touchPoint.y);
		touchPoint = { x: event.clientX, y: event.clientY };
	}

	function releaseTouch(event: PointerEvent) {
		if (touch !== event.pointerId) return;
		touch = null;
		touchPoint = null;
		stopBlocker();
	}

	function releaseControls() {
		keys.clear();
		keyboard = false;
		releaseMouse();
		touch = null;
		touchPoint = null;
		stopBlocker();
	}

	function key(event: KeyboardEvent, down: boolean) {
		if (down && event.key === 'Escape' && mouseMode) {
			event.stopPropagation();
			releaseMouse();
			return;
		}
		if (!Object.hasOwn(arrows, event.key)) return;
		event.preventDefault();
		event.stopPropagation();
		const direction = event.key as keyof typeof arrows;
		if (down) {
			keyboard = !controlling;
			keys.add(direction);
		} else keys.delete(direction);
	}

	$effect(() => {
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const background = document.createElement('canvas');
		background.width = BOARD.width;
		background.height = BOARD.height;
		paintTable(background.getContext('2d')!, palette);
		let frame = 0;
		let last = performance.now();
		let published = { x: 0.5, y: PUCK_TABLE.length - 0.09 };
		let sent = 0;
		let snapshot: PuckMatch['state'] | null = null;
		let received = last;
		let wasPaused = false;
		const trail: (TablePoint & { at: number })[] = [];

		function draw(now: number) {
			frame = requestAnimationFrame(draw);
			const dt = Math.max(0.001, Math.min((now - last) / 1000, 0.05));
			last = now;
			for (const direction of keys) {
				const [x, y] = arrows[direction];
				target = cardPosition(
					{ x: target.x + x * dt * 2.9, y: target.y + y * dt * 2.9 },
					0,
					playerWidth
				);
			}
			const match = puck.match;
			const side = match?.side ?? 0;
			if (match && now - sent >= AIM_MS && (published.x !== target.x || published.y !== target.y)) {
				puck.onaction({ match: match.id, aim: { x: target.x, y: target.y } });
				published = { x: target.x, y: target.y };
				sent = now;
			}
			if (!match)
				stepPuck(
					solo,
					[target, opponent(solo, now, controlling || keyboard)],
					dt,
					opponentSpeed(profile, solo),
					'returnSpeed' in profile ? profile.returnSpeed : undefined,
					puckPace,
					playerWidth
				);
			const state = match?.state ?? solo;
			const paused = state.pause > 0;
			const camera = (point: TablePoint) => (side ? acrossTable(point) : point);
			const serverCard = state.cards[side];
			if (!match || paused || wasPaused) ownCard = { ...serverCard, ...camera(serverCard) };
			if (paused && !wasPaused && controlling) target = camera(serverCard);
			if (match && !paused && state.winner === null) moveBlocker(ownCard, target, dt);
			wasPaused = paused;

			if (match && snapshot !== state) {
				received = now;
				snapshot = state;
			}
			const slide = { ...state.puck };
			const lead = Math.min((now - received + 20) / 1000, 0.052);
			if (match && !paused && state.winner === null) {
				advancePuck(slide, lead * puckPace);
				slide.y = Math.max(
					-PUCK_TABLE.radius,
					Math.min(PUCK_TABLE.length + PUCK_TABLE.radius, slide.y)
				);
			}

			ctx!.clearRect(0, 0, BOARD.width, BOARD.height);
			ctx!.drawImage(background, 0, 0);
			const farNow = camera(state.cards[1 - side]);
			const follow = match && !paused ? 1 - Math.exp(-dt / PUCK_MULTIPLAYER.smoothing) : 1;
			farCard = {
				x: farCard.x + (farNow.x - farCard.x) * follow,
				y: farCard.y + (farNow.y - farCard.y) * follow
			};
			const far = farCard;
			const disc = camera(slide);
			const speed = Math.hypot(state.puck.vx, state.puck.vy) * puckPace;
			if (paused || state.winner !== null || speed < 0.35 || isCalm()) trail.length = 0;
			else {
				trail.push({ ...disc, at: now });
				const windowMs = Math.min(790, 140 + speed * 115);
				while (trail.length && now - trail[0].at > windowMs) trail.shift();
				paintPuckTrail(ctx!, trail, now, windowMs, speed, palette);
			}
			const power = Math.min(speed / 5, 1);
			if (disc.y < far.y) paintPuck(ctx!, disc, palette.second, power);
			paintBlocker(ctx!, far, false, false, palette.second);
			if (disc.y >= far.y && disc.y < ownCard.y) paintPuck(ctx!, disc, palette.second, power);
			paintBlocker(
				ctx!,
				ownCard,
				true,
				controlling && state.winner === null,
				palette.neon,
				playerWidth
			);
			if (disc.y >= ownCard.y) paintPuck(ctx!, disc, palette.second, power);

			const next = {
				own: state.score[side],
				rival: state.score[1 - side],
				winner: state.winner === null ? null : state.winner === side ? 0 : 1,
				serve: state.serve === side ? 0 : 1,
				waiting: paused || (state.puck.vx === 0 && state.puck.vy === 0)
			};
			if (next.winner !== null && local.winner === null) {
				releaseControls();
				if (!match && next.winner === 0) {
					const win: PuckWin = `${difficulty}:${profile.name}`;
					if (!puck.wins.includes(win)) {
						recorded = [...recorded, win];
						report = win;
					}
				}
			}
			if (report && puck.connected && puck.onaction({ soloWin: report })) report = null;
			if (
				next.own !== local.own ||
				next.rival !== local.rival ||
				next.winner !== local.winner ||
				next.serve !== local.serve ||
				next.waiting !== local.waiting
			)
				local = next;
		}
		frame = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(frame);
	});
	$effect(() => {
		const playfield = canvas;
		document.addEventListener('pointerlockchange', pointerLockChanged);
		return () => {
			document.removeEventListener('pointerlockchange', pointerLockChanged);
			if (document.pointerLockElement === playfield) document.exitPointerLock();
		};
	});
</script>

<svelte:document onmousemove={moveMouse} onmouseout={mouseOut} />
<svelte:window onblur={releaseControls} />

<article
	class="puck-room relative z-1 flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-3"
	aria-label="Cyberpuck 2070"
	style:--table-wall={palette.wall}
	style:--table-neon={palette.neon}
	style:--table-second={palette.second}
>
	<div class="puck-layout m-auto grid w-full items-center gap-4">
		<div class="playfield min-w-0">
			<div class="table-head">
				<div class="scoreboard" aria-label="Scoreboard">
					{#each [{ name: me, score: local.own }, { name: rival.name, score: local.rival }] as row, i (i)}
						<div class="score" class:away={i === 1} aria-label={`${row.name}, ${row.score}`}>
							<span class="truncate">{row.name}</span>
							<span class="tallies" aria-hidden="true">
								{#each Array.from( { length: Math.ceil(row.score / 5) }, (_, group) => Math.min(5, row.score - group * 5) ) as count, group (group)}
									<span class="tally" class:crossed={count === 5}>
										{#each { length: Math.min(count, 4) }, stroke (stroke)}<i></i>{/each}
									</span>
								{/each}
							</span>
						</div>
					{/each}
				</div>
				<div class="portrait" aria-hidden="true">
					<BarPlayer helmet={rival.helmet} {palette} sitting={true} idle />
				</div>
			</div>
			<div class="board">
				<div class="board-status" role="status">{message}</div>
				<canvas
					bind:this={canvas}
					width={BOARD.width}
					height={BOARD.height}
					tabindex="0"
					aria-label="Cyberpuck 2070 playfield"
					aria-describedby="puck-controls"
					class:controlling={controlling && local.winner === null}
					onpointerdown={takeControl}
					data-puck-control={mouseMode ?? undefined}
					onpointermove={moveTouch}
					onpointerup={releaseTouch}
					onpointercancel={releaseTouch}
					onlostpointercapture={releaseTouch}
					onkeydown={(event) => key(event, true)}
					onkeyup={(event) => key(event, false)}
					onblur={releaseControls}
				></canvas>
			</div>
		</div>
		<div class="game-well puck-rail flex min-w-0 flex-col gap-3 p-3">
			<h4 class="game-title game-title-small">Cyberpuck 2070</h4>
			<p class="m-0 text-orb-muted">First to {PUCK_TABLE.win}</p>
			<p id="puck-controls" class="m-0 text-orb-muted">
				<span class="pointer-controls"
					>Click to lock the mouse to the table. Click again or press Esc to let go.</span
				>
				<span class="touch-controls">Touch and slide to flick the puck.</span>
				Use the rails for bank shots. Arrow keys also move the blocker.
			</p>
			{#if !puck.match}
				<label class="flex flex-col gap-1 text-orb-highlight">
					Difficulty
					<select
						class="game-well puck-select w-full text-white"
						value={difficulty}
						onchange={(event) => {
							difficulty = event.currentTarget.value as PuckDifficulty;
							restart();
						}}
					>
						{#each Object.keys(PUCK_DIFFICULTIES) as level (level)}
							<option value={level}>{level}</option>
						{/each}
					</select>
				</label>
			{/if}
			{#if !puck.match}
				<label class="flex flex-col gap-1 text-orb-highlight">
					Opponent
					<select
						class="game-well puck-select w-full text-white"
						value={choice}
						onchange={(event) => {
							choice = Number(event.currentTarget.value);
							restart();
						}}
					>
						{#each PUCK_OPPONENTS as option, index (option.name)}
							<option value={index}
								>{puck.wins.includes(`${difficulty}:${option.name}`) ||
								recorded.includes(`${difficulty}:${option.name}`)
									? '[x] '
									: ''}{option.name}</option
							>
						{/each}
					</select>
				</label>
				<p class="m-0 text-orb-muted">{profile.style}. Changing opponent restarts the match.</p>
			{/if}
			{#if puck.match}
				<p class="m-0 text-orb-muted">
					Difficulty: Multiplayer. The puck is as slow as on Easy, for both of you.
				</p>
				<button
					class="game-btn-secondary"
					onclick={() => puck.match && puck.onaction({ leave: puck.match.id })}>Leave match</button
				>
			{:else}
				{#if local.winner !== null}
					<button class="game-btn-primary" onclick={restart}>Play {profile.name} again</button>
				{/if}
				{#if puck.connected}
					{#if invite}
						<p class="m-0 text-white" role="status">Waiting for {invite.player.name}…</p>
						<button class="game-btn-secondary" onclick={() => puck.onaction({ cancel: true })}
							>Cancel invitation</button
						>
					{:else if available.length}
						<label class="flex flex-col gap-1 text-orb-highlight">
							Pilot in this bar
							<select class="game-well puck-select w-full text-white" bind:value={selected}>
								<option value="">Choose a pilot</option>
								{#each available as guest (guest.id)}
									<option value={guest.id}>{guest.name}</option>
								{/each}
							</select>
						</label>
						<button
							class="game-btn-secondary"
							disabled={!available.some(({ id }) => id === selected)}
							onclick={() => puck.onaction({ invite: selected })}
						>
							Invite to play
						</button>
					{:else}
						<p class="m-0 text-orb-muted">Other pilots in this bar can join when they arrive.</p>
					{/if}
				{/if}
			{/if}
			{#if puck.note}<p class="m-0 text-white" role="status">{puck.note}</p>{/if}
		</div>
	</div>
</article>

<style>
	.puck-room {
		--rival-pixel: 4.25px;
		container-type: size;
	}

	.puck-layout {
		position: relative;
		max-width: 65rem;
	}

	@media (min-width: 760px) {
		.puck-layout {
			grid-template-columns: minmax(0, 1fr) minmax(12rem, 15rem);
		}
	}

	@container (max-height: 19rem) {
		.puck-layout {
			align-items: start;
		}
	}

	.playfield {
		width: min(
			100%,
			max(9rem, calc((100cqh - max(5.6rem, 26 * var(--rival-pixel) - 0.95rem)) * 1.6))
		);
		margin-inline: auto;
	}

	.table-head {
		display: flex;
		justify-content: center;
		align-items: end;
		min-height: 5.6rem;
	}

	.scoreboard {
		position: absolute;
		top: 0.35rem;
		left: 0;
		z-index: 1;
		width: min(14rem, 27%);
		border: 1px solid var(--table-neon);
		background: var(--table-wall);
		color: #f4f0e8;
		font:
			0.8rem 'Fira Mono',
			monospace;
	}

	.score {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 4.3rem;
		min-height: 2rem;
		align-items: center;
		gap: 0.25rem;
		padding-inline: 0.5rem;
	}

	.score.away {
		border-top: 1px solid var(--table-second);
	}

	.tallies,
	.tally {
		display: flex;
		align-items: center;
		gap: 4px;
	}
	.tallies {
		min-height: 2rem;
		padding-left: 5px;
		border-left: 1px solid var(--table-neon);
		gap: 7px;
	}
	.tally {
		position: relative;
	}
	.tally i {
		width: 2px;
		height: 0.95rem;
		background: currentColor;
	}
	.tally.crossed::after {
		content: '';
		position: absolute;
		left: -1px;
		right: -1px;
		top: 50%;
		height: 2px;
		background: currentColor;
		transform: rotate(-25deg);
	}

	.portrait {
		--pixel: var(--rival-pixel);
		height: calc(26 * var(--pixel));
		overflow: hidden;
		margin-bottom: -0.95rem;
	}

	.portrait :global(canvas) {
		margin-top: calc(-10 * var(--pixel));
	}

	@container (max-width: 38rem) {
		.scoreboard {
			width: min(10rem, calc(50% - 2.5rem));
			font-size: 0.8rem;
		}
		.score {
			grid-template-columns: minmax(0, 1fr) 2.8rem;
			min-height: 1.65rem;
			padding-inline: 0.3rem;
		}
		.tallies {
			min-height: 1.65rem;
			gap: 5px;
		}
		.tally {
			gap: 2px;
		}
		.tally i {
			height: 0.75rem;
		}
		.playfield {
			--rival-pixel: 3.5px;
		}
	}

	.board {
		position: relative;
	}

	.board-status {
		position: absolute;
		z-index: 1;
		top: 20%;
		left: 50%;
		width: max-content;
		max-width: min(80cqw, 18rem);
		transform: translateX(-50%);
		padding: 0.2rem 0.55rem;
		border: 1px solid var(--table-neon);
		background: color-mix(in srgb, var(--table-wall) 92%, black);
		color: white;
		font-weight: 700;
		line-height: 1.15;
		text-align: center;
		pointer-events: none;
	}

	.board-status:empty {
		display: none;
	}

	.board > canvas {
		display: block;
		width: 100%;
		height: auto;
		image-rendering: pixelated;
		touch-action: none;
		cursor: grab;
	}

	.board > canvas.controlling {
		cursor: none;
	}

	.touch-controls {
		display: none;
	}

	@media (pointer: coarse) {
		.pointer-controls {
			display: none;
		}
		.touch-controls {
			display: inline;
		}
	}

	.puck-select {
		appearance: none;
		padding-inline-end: 2rem;
		background-image:
			linear-gradient(45deg, transparent 50%, currentColor 50%),
			linear-gradient(135deg, currentColor 50%, transparent 50%);
		background-position:
			right 1rem center,
			right 0.69rem center;
		background-size: 5px 5px;
		background-repeat: no-repeat;
	}

	.puck-rail {
		background: color-mix(in srgb, var(--table-wall) 78%, var(--orb-bg-deep));
	}
</style>
