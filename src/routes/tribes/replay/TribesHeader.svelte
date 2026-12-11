<script lang="ts">
	import { onMount } from 'svelte';
	import ReplayChat from './ReplayChat.svelte';
	import { chatEndAt } from './replayChat';
	import { createReplayAudio } from './replayAudio';
	import { createReplayScene, type FreeCamera, type ReplayScene } from './scene';
	import type { TribesMap, TribesReplay } from '$lib/types/tribes';

	let {
		title,
		logo,
		map,
		recording
	}: { title: string; logo: string; map: TribesMap; recording?: TribesReplay } = $props();

	const SPEEDS = [0.25, 0.5, 1, 2, 4];
	/** How long before a kill the skip buttons land. */
	const LEAD_MS = 10_000;
	/** How far one nudge steps a paused replay. */
	const NUDGE_MS = 100;

	let canvas: HTMLCanvasElement | undefined = $state();
	let header: HTMLElement | undefined = $state();
	let brand: HTMLHeadingElement | undefined = $state();
	let expanded = $state(false);
	let expandHeight: number | null = $state(null);
	let restHeight = 0;
	let scene: ReplayScene | null = null;
	let spot = $state(0);
	let views = $state.raw<string[]>([]);
	let replay = $state.raw<ReplayScene['replay']>(null);
	let replayTime = 0;
	let shownTime = $state(0);
	let paused = $state(false);
	let speed = $state(1);
	let seekRevision = $state(0);
	let chatEnd = $state(0);
	let chatTop = $state(8);
	let chatWidth = $state<number | undefined>();
	let muted = $state(true);
	let replayAudio: ReturnType<typeof createReplayAudio> | undefined;
	let spotAt = -Infinity;
	let autoViewElapsed = 0;
	let flying = $state(false);
	let mouseLocked = $state(false);
	let free: FreeCamera | null = null;
	const held = new Set<string>();
	let refresh = () => {};

	const length = $derived(replay?.length ?? 0);

	function stepSpot(by: number) {
		if (views.length) selectSpot((spot + by + views.length) % views.length);
	}

	function selectSpot(next: number) {
		spot = next;
		autoViewElapsed = 0;
		spotAt = matchMedia('(prefers-reduced-motion: reduce)').matches ? -Infinity : performance.now();
		refresh();
	}

	/** The header's height at its width with the screen's proportions, kept within the window. */
	function fullHeight() {
		if (!header) return 0;
		return Math.min((header.clientWidth * screen.height) / screen.width, innerHeight - 24);
	}

	function placeReplayChat() {
		if (!header || !brand) return;
		const frame = header.getBoundingClientRect();
		const image = brand.querySelector('img');
		const logoBox = (image ?? brand).getBoundingClientRect();
		const aspect =
			image?.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : 0;
		const logoWidth = aspect ? Math.min(logoBox.width, logoBox.height * aspect) : logoBox.width;
		const logoHeight = aspect ? logoWidth / aspect : logoBox.height;
		const logoBottom = logoBox.top + (logoBox.height + logoHeight) / 2;
		const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
		const width = Math.min(33 * rem, frame.width - 16);
		const centeredWidth = Math.min(
			width,
			frame.width - 2 * (logoBox.left + logoWidth - frame.left + 8)
		);
		const canFitAtTop = centeredWidth >= Math.min(width, 16 * rem);
		chatWidth = canFitAtTop ? centeredWidth : width;
		chatTop = canFitAtTop ? 8 : Math.max(8, logoBottom - frame.top + 8);
	}

	function toggleExpanded() {
		if (!header) return;
		if (expanded) {
			replayAudio?.reset();
			autoViewElapsed = 0;
			expanded = false;
			if (flying) toggleFlying();
			else refresh();
			expandHeight = restHeight;
			return;
		}
		restHeight = header.offsetHeight;
		expandHeight = restHeight;
		expanded = true;
		placeReplayChat();
		refresh();
		// The logo shrinks into the corner as the header grows; place the chat again once it has.
		setTimeout(placeReplayChat, 700);
		requestAnimationFrame(() => requestAnimationFrame(() => (expandHeight = fullHeight())));
	}

	function toggleFlying() {
		if (!scene) return;
		flying = !flying;
		free = flying ? scene.camera() : null;
		held.clear();
		if (!flying && document.pointerLockElement) document.exitPointerLock();
		refresh();
	}

	function seek(ms: number) {
		if (!length) return;
		replayAudio?.reset();
		replayTime = Math.min(Math.max(0, ms), length - 1);
		shownTime = replayTime;
		seekRevision++;
		refresh();
	}

	/** Seeks to the lead-in of the next or previous kill on the timeline. */
	function skip(by: 1 | -1) {
		const starts = (replay?.kills ?? []).map(({ time }) => Math.max(0, time - LEAD_MS));
		const target =
			by > 0
				? starts.find((start) => start > replayTime + 500)
				: starts.findLast((start) => start < replayTime - 1500);
		seek(target ?? (by > 0 ? length - 1 : 0));
	}

	function togglePlayback() {
		paused = !paused;
		if (paused) replayAudio?.reset();
		refresh();
	}

	function cycleSpeed() {
		speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
		replayAudio?.reset();
	}

	function clockLabel(ms: number) {
		const seconds = Math.floor(ms / 1000);
		return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
	}

	function toggleReplayAudio() {
		if (!replay) return;
		if (!muted) {
			muted = true;
			replayAudio?.reset();
			return;
		}
		if (typeof AudioContext === 'undefined') return;
		replayAudio ??= createReplayAudio(replay);
		muted = false;
		void replayAudio.enable().catch(() => (muted = true));
	}

	const isControl = (target: EventTarget | null) =>
		target instanceof Element &&
		!!target.closest('button, input, textarea, select, [contenteditable], [data-replay-chat]');

	onMount(() => {
		if (!canvas) return;
		const el = canvas;
		const ctx = el.getContext('2d');
		if (!ctx) return;
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (still) paused = true;
		let sceneClock = 0;
		let frame = 0;
		let visible = true;
		let last = 0;
		let disposed = false;

		createReplayScene(map, recording).then((v) => {
			if (disposed) return v?.dispose();
			scene = v;
			views = v?.views ?? [];
			replay = v?.replay ?? null;
			refresh();
		});

		const draw = () => {
			const w = el.clientWidth;
			const h = el.clientHeight;
			ctx.clearRect(0, 0, w, h);
			if (!scene) return;
			if (length) {
				shownTime = Math.floor(replayTime / 250) * 250;
				if (expanded && replay?.chat) chatEnd = chatEndAt(replay.chat, replayTime);
			}
			ctx.drawImage(
				scene.draw(sceneClock, w, h, spot, 1, free ?? undefined, replayTime),
				0,
				0,
				w,
				h
			);
			const black = 1 - (performance.now() - spotAt) / 700;
			if (black > 0) {
				ctx.fillStyle = `rgba(0,0,0,${black})`;
				ctx.fillRect(0, 0, w, h);
			}
			// The fade on the left, behind the logo, goes away as the header expands.
			const grown = restHeight ? (h - restHeight) / Math.max(1, fullHeight() - restHeight) : 0;
			const reach = w * 0.5 * (1 - Math.min(1, Math.max(0, grown)));
			if (reach <= 0) return;
			ctx.save();
			ctx.globalCompositeOperation = 'destination-out';
			const fade = ctx.createLinearGradient(0, 0, reach, 0);
			fade.addColorStop(0, 'rgba(0,0,0,1)');
			fade.addColorStop(1, 'rgba(0,0,0,0)');
			ctx.fillStyle = fade;
			ctx.fillRect(0, 0, reach, h);
			ctx.restore();
		};

		// WASD flies the free camera along the view, Space and C go up and down, Shift goes faster.
		const fly = (dt: number) => {
			if (!free) return;
			const pace = ((held.has('ShiftLeft') || held.has('ShiftRight') ? 80 : 25) * dt) / 1000;
			const ahead = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0);
			const side = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
			const rise = (held.has('Space') ? 1 : 0) - (held.has('KeyC') ? 1 : 0);
			const { yaw, pitch } = free;
			const flat = Math.cos(pitch);
			free.eye[0] += (Math.sin(yaw) * flat * ahead - Math.cos(yaw) * side) * pace;
			free.eye[1] += (Math.sin(pitch) * ahead + rise) * pace;
			free.eye[2] += (Math.cos(yaw) * flat * ahead + Math.sin(yaw) * side) * pace;
		};

		const loop = (now: number) => {
			const dt = last ? Math.min(now - last, 100) : 0;
			last = now;
			fly(dt);
			sceneClock += dt;
			if (!paused && length) replayTime = (replayTime + dt * speed) % length;
			if (!still && !expanded && !document.hidden && views.length > 1) {
				autoViewElapsed += dt;
				if (autoViewElapsed >= 15_000) {
					spot = (spot + 1 + Math.floor(Math.random() * (views.length - 1))) % views.length;
					spotAt = now;
					autoViewElapsed = 0;
				}
			}
			draw();
			if (expanded && !paused && !muted && !document.hidden && scene)
				replayAudio?.update(replayTime, speed, scene.camera().eye, scene.jetSounds());
			frame = requestAnimationFrame(loop);
		};
		const start = () => {
			cancelAnimationFrame(frame);
			last = 0;
			if (still && !flying && paused) draw();
			else if (visible) frame = requestAnimationFrame(loop);
		};
		refresh = start;

		const resize = () => {
			const dpr = Math.min(devicePixelRatio, 2);
			el.width = el.clientWidth * dpr;
			el.height = el.clientHeight * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			start();
		};

		const host = el.parentElement!;
		const next = (e: MouseEvent) => {
			if (!isControl(e.target) && !expanded) stepSpot(1);
		};
		const noSelect = (e: MouseEvent) => {
			if (e.detail > 1 && !isControl(e.target)) e.preventDefault();
		};
		const grab = (e: MouseEvent) => {
			// Clicking the view steps into the free camera, and clicking again steps back out.
			if (!expanded || isControl(e.target)) return;
			toggleFlying();
			if (flying) host.requestPointerLock();
		};
		const locked = () => {
			mouseLocked = document.pointerLockElement === host;
			if (!mouseLocked && flying) toggleFlying();
		};
		const look = (e: MouseEvent) => {
			if (!free || !mouseLocked) return;
			free.yaw -= e.movementX * 0.0025;
			free.pitch = Math.max(-1.5, Math.min(1.5, free.pitch - e.movementY * 0.0025));
		};
		const FLY_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'Space', 'ShiftLeft', 'ShiftRight'];
		const press = (e: KeyboardEvent) => {
			if (!expanded || isControl(e.target)) return;
			if (flying && FLY_KEYS.includes(e.code)) {
				e.preventDefault();
				held.add(e.code);
			} else if (!flying && e.code === 'Space') {
				e.preventDefault();
				togglePlayback();
			} else if (paused && (e.code === 'Comma' || e.code === 'Period')) {
				e.preventDefault();
				seek(replayTime + (e.code === 'Comma' ? -NUDGE_MS : NUDGE_MS));
			} else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
				e.preventDefault();
				skip(e.code === 'ArrowLeft' ? -1 : 1);
			}
		};
		const release = (e: KeyboardEvent) => held.delete(e.code);
		const letGo = () => held.clear();
		const refit = () => {
			if (!expanded) return;
			expandHeight = fullHeight();
			placeReplayChat();
		};
		const visibility = () => {
			if (document.hidden) replayAudio?.reset();
		};
		host.addEventListener('dblclick', next);
		host.addEventListener('mousedown', noSelect);
		host.addEventListener('click', grab);
		document.addEventListener('pointerlockchange', locked);
		document.addEventListener('mousemove', look);
		document.addEventListener('visibilitychange', visibility);
		window.addEventListener('keydown', press);
		window.addEventListener('keyup', release);
		window.addEventListener('blur', letGo);
		window.addEventListener('resize', refit);

		const ro = new ResizeObserver(resize);
		ro.observe(el);
		const brandObserver = new ResizeObserver(() => {
			if (expanded) placeReplayChat();
		});
		if (brand) brandObserver.observe(brand);
		const io = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			if (visible) start();
			else {
				cancelAnimationFrame(frame);
				replayAudio?.reset();
			}
		});
		io.observe(el);

		return () => {
			disposed = true;
			cancelAnimationFrame(frame);
			ro.disconnect();
			brandObserver.disconnect();
			io.disconnect();
			host.removeEventListener('dblclick', next);
			host.removeEventListener('mousedown', noSelect);
			host.removeEventListener('click', grab);
			document.removeEventListener('pointerlockchange', locked);
			document.removeEventListener('mousemove', look);
			document.removeEventListener('visibilitychange', visibility);
			window.removeEventListener('keydown', press);
			window.removeEventListener('keyup', release);
			window.removeEventListener('blur', letGo);
			window.removeEventListener('resize', refit);
			if (document.pointerLockElement === host) document.exitPointerLock();
			refresh = () => {};
			replayAudio?.dispose();
			scene?.dispose();
			scene = null;
		};
	});
</script>

<header
	bind:this={header}
	class="page-header tribes-header relative mb-5 overflow-hidden rounded-md"
	class:expanded
	style:height={expandHeight === null ? undefined : `${expandHeight}px`}
	ontransitionend={(e) => {
		if (e.target === header && e.propertyName === 'height' && !expanded) expandHeight = null;
	}}
>
	<svg class="frame" aria-hidden="true">
		<rect class="trace" rx="6" pathLength="1" />
		<rect class="head" rx="6" pathLength="1" />
	</svg>
	<canvas
		bind:this={canvas}
		class="pointer-events-none absolute inset-0 size-full"
		aria-hidden="true"
	></canvas>
	<div class="relative px-5 py-6 sm:px-6">
		<h1 bind:this={brand}>
			<img class="logo" src={logo} alt={title} />
		</h1>
	</div>
	{#if expanded && replay?.chat}
		<ReplayChat
			messages={replay.chat}
			end={chatEnd}
			seek={seekRevision}
			top={chatTop}
			width={chatWidth}
		/>
	{/if}
	{#if views.length}
		{#if expanded}
			<div class="replay-bar">
				{#if replay}
					<div class="track">
						<input
							type="range"
							aria-label="Replay position"
							aria-valuetext={`${clockLabel(shownTime)} of ${clockLabel(length)}`}
							min="0"
							max={length}
							step="250"
							value={shownTime}
							style:--progress={`${(shownTime / length) * 100}%`}
							oninput={(e) => seek(e.currentTarget.valueAsNumber)}
						/>
						{#each replay.kills as kill (kill.time + kill.victim)}
							<button
								class="btn-ghost kill"
								class:suicide={!kill.killer}
								style:left={`${(kill.time / length) * 100}%`}
								title={kill.killer
									? `${clockLabel(kill.time)} ${kill.killer} killed ${kill.victim}`
									: `${clockLabel(kill.time)} ${kill.victim} died`}
								aria-label={`Jump to ${clockLabel(kill.time)}, ${kill.victim} down`}
								onclick={() => seek(kill.time - LEAD_MS)}
							></button>
						{/each}
					</div>
				{/if}
				<div class="controls">
					{#if replay}
						<div class="group">
							<button class="btn-ghost hud-btn" aria-label="Previous kill" onclick={() => skip(-1)}
								>«</button
							>
							<button
								class="btn-ghost hud-btn play"
								aria-label={paused ? 'Play' : 'Pause'}
								onclick={togglePlayback}>{paused ? '▶' : '❚❚'}</button
							>
							{#if paused}
								<button
									class="btn-ghost hud-btn"
									aria-label="Step back"
									onclick={() => seek(replayTime - NUDGE_MS)}>‹</button
								>
								<button
									class="btn-ghost hud-btn"
									aria-label="Step forward"
									onclick={() => seek(replayTime + NUDGE_MS)}>›</button
								>
							{/if}
							<button class="btn-ghost hud-btn" aria-label="Next kill" onclick={() => skip(1)}
								>»</button
							>
							<button
								class="btn-ghost hud-btn speed"
								aria-label={`Playback speed ${speed}x`}
								onclick={cycleSpeed}>{speed}x</button
							>
							<span class="time" aria-hidden="true"
								>{clockLabel(shownTime)} / {clockLabel(length)}</span
							>
						</div>
					{/if}
					<div class="group camera">
						{#if flying}
							<span class="hint">
								{mouseLocked
									? 'WASD move, Space/C up and down, Shift faster, click or Esc to leave'
									: 'Click the view to leave free cam'}
							</span>
						{:else}
							<button
								class="btn-ghost hud-btn"
								aria-label="Previous camera"
								onclick={() => stepSpot(-1)}>‹</button
							>
							<select
								class="hud-select"
								aria-label="Camera"
								value={spot}
								onchange={(e) => selectSpot(Number(e.currentTarget.value))}
							>
								{#each views as view, index (view)}
									<option value={index}>{view}</option>
								{/each}
							</select>
							<button class="btn-ghost hud-btn" aria-label="Next camera" onclick={() => stepSpot(1)}
								>›</button
							>
						{/if}
						<button
							class="btn-ghost hud-btn pointer-coarse:hidden"
							aria-pressed={flying}
							onclick={() => {
								toggleFlying();
								if (flying) canvas?.parentElement?.requestPointerLock();
							}}>{flying ? 'Exit free cam' : 'Free cam'}</button
						>
					</div>
					<div class="group">
						{#if replay}
							<button class="btn-ghost hud-btn" aria-pressed={!muted} onclick={toggleReplayAudio}
								>{muted ? 'Sound off' : 'Sound on'}</button
							>
						{/if}
						<button class="btn-ghost hud-btn" aria-expanded="true" onclick={toggleExpanded}
							>Collapse</button
						>
					</div>
				</div>
			</div>
		{:else}
			<button class="btn-ghost expand-text" aria-expanded="false" onclick={toggleExpanded}
				>{replay ? 'Watch replay' : 'Expand'}</button
			>
		{/if}
	{/if}
</header>

<style>
	@font-face {
		font-family: 'Tribes Replay HUD';
		src: url('/images/tribes/replay/tribes-hud.woff') format('woff');
		font-display: swap;
	}

	.tribes-header {
		--hud-green: #35ff24;
		--hud-gold: #ffd47a;
		--hud-panel: #151922;
		--orb-highlight: #53d1f3;
		--orb-bg-deep: #001626;
		--orb-bg-mid: #00304c;
		transition: height 0.6s cubic-bezier(0.2, 0.7, 0.2, 1);
		background: linear-gradient(90deg, var(--orb-bg-deep), var(--orb-bg-mid));
		box-shadow:
			inset 0 0 24px rgba(0, 0, 0, 0.6),
			0 4px 18px rgba(0, 0, 0, 0.45);
	}

	h1 {
		all: unset;
		display: block;
		filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.85));
	}

	.logo {
		display: block;
		height: clamp(3.2rem, 0.8rem + 7.2vw, 8rem);
		width: auto;
		max-width: 100%;
		object-fit: contain;
		object-position: left;
	}

	.expand-text {
		position: absolute;
		right: 0.5rem;
		bottom: 0.5rem;
		padding: 0.25rem 0.5rem;
		color: rgb(255 255 255 / 48%);
		background: transparent;
		border: 0;
		font-size: 0.875rem;
		transition: color 150ms ease;
	}

	.tribes-header:hover .expand-text,
	.expand-text:focus-visible {
		color: white;
	}

	/* The replay bar copies the game's HUD panels: dark fill, green rails with corner ticks. */
	.replay-bar {
		position: absolute;
		inset: auto 0 0 0;
		z-index: 2;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		padding: 0.5rem 0.75rem 0.6rem;
		background:
			linear-gradient(var(--hud-green), var(--hud-green)) left top / 100% 1px no-repeat,
			linear-gradient(to top, rgb(0 0 0 / 70%), rgb(21 25 34 / 82%));
		font-family: 'Tribes Replay HUD', monospace;
		font-size: 1rem;
		line-height: 1;
		color: #fff;
	}

	.track {
		position: relative;
		height: 1rem;
	}

	.track input {
		position: absolute;
		inset: 0;
		width: 100%;
		margin: 0;
		appearance: none;
		background: transparent;
		cursor: pointer;
	}

	.track input::-webkit-slider-runnable-track {
		height: 6px;
		background:
			linear-gradient(var(--hud-gold), var(--hud-gold)) left / var(--progress) 100% no-repeat,
			#2a3140;
		border: 1px solid #4b5a4b;
	}

	.track input::-moz-range-track {
		height: 6px;
		background:
			linear-gradient(var(--hud-gold), var(--hud-gold)) left / var(--progress) 100% no-repeat,
			#2a3140;
		border: 1px solid #4b5a4b;
	}

	.track input::-webkit-slider-thumb {
		appearance: none;
		width: 6px;
		height: 16px;
		margin-top: -6px;
		background: var(--hud-green);
		border: 0;
	}

	.track input::-moz-range-thumb {
		width: 6px;
		height: 16px;
		background: var(--hud-green);
		border: 0;
		border-radius: 0;
	}

	.track input:focus-visible {
		outline: 1px solid var(--hud-green);
		outline-offset: 2px;
	}

	.kill {
		position: absolute;
		top: 0;
		width: 3px;
		height: 0.45rem;
		min-height: 0;
		padding: 0;
		transform: translateX(-1px);
		background: #ff4b3a;
		border: 0;
		border-radius: 0;
	}

	.kill.suicide {
		background: #8a93a6;
	}

	.kill:hover,
	.kill:focus-visible {
		height: 0.7rem;
		background: #fff;
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.4rem 1rem;
		/* Room for the voice menu key, which sits over the bottom left corner. */
		padding-left: 2.25rem;
	}

	.group {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.hud-btn,
	.hud-select {
		min-height: 1.75rem;
		padding: 0.3rem 0.7rem;
		background: rgb(21 25 34 / 85%);
		border: 1px solid rgb(53 255 36 / 35%);
		border-radius: 2px;
		color: #fff;
		font: inherit;
		line-height: 1;
	}

	.hud-btn:hover,
	.hud-btn:focus-visible,
	.hud-btn[aria-pressed='true'] {
		color: var(--hud-gold);
		border-color: var(--hud-green);
		background: #222a38;
	}

	.play {
		min-width: 2.4rem;
		color: var(--hud-gold);
	}

	.speed {
		min-width: 3.2rem;
	}

	.hud-select {
		max-width: 13rem;
	}

	.time,
	.hint {
		padding-inline: 0.4rem;
		color: var(--hud-gold);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.hint {
		color: #fff;
		white-space: normal;
	}

	.frame {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		overflow: visible;
	}

	.frame rect {
		width: 100%;
		height: 100%;
		fill: none;
		stroke: var(--orb-highlight);
		stroke-width: 2;
	}

	.frame .trace {
		stroke-opacity: 0.16;
	}

	.frame .head {
		stroke-opacity: 0;
		stroke-width: 3;
		stroke-linecap: round;
	}

	@media (prefers-reduced-motion: no-preference) {
		.frame .trace {
			stroke-dasharray: 1 1;
			animation: frame-draw 0.9s cubic-bezier(0.5, 0, 0.3, 1) 0.1s backwards;
		}

		.frame .head {
			stroke-dasharray: 0.03 0.97;
			animation: frame-head 0.9s cubic-bezier(0.5, 0, 0.3, 1) 0.1s;
		}
	}

	@keyframes frame-draw {
		from {
			stroke-dashoffset: 1;
		}
	}

	@keyframes frame-head {
		from {
			stroke-dashoffset: 0.03;
			stroke-opacity: 0.6;
		}
		to {
			stroke-dashoffset: -0.97;
			stroke-opacity: 0;
		}
	}
</style>
