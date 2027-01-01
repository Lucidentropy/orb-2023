<script lang="ts">
	import { onMount } from 'svelte';
	import type { ManualChapter } from '$lib/data/orbitalVelocity/howToPlay';
	import { shipPicture } from '$lib/data/orbitalVelocity/pictures';
	import { speedText } from '$lib/orbitalVelocity/units';
	import { inputNames, keyProse } from './controls.svelte';
	import { isCalm } from './graphics';
	import { CLIPS } from './manualClips';
	import type { ManualStage } from './manualScenes';

	interface Props {
		lesson: NonNullable<ManualChapter['lesson']>;
		openStage: () => Promise<ManualStage | null>;
	}

	let { lesson, openStage }: Props = $props();

	const STILL = 0.62;
	let marks: HTMLCanvasElement;
	let holder: HTMLElement;
	let stage: ManualStage | null = null;
	let step = $state(0);
	let playing = $state(false);
	let finished = $state(false);
	let speed = $state<number>();
	let status = $state<'loading' | 'ready' | 'unavailable'>('loading');
	let fraction = STILL;
	let pickedStill = true;
	let frame = 0;
	let previous = 0;
	let version = 0;
	let settle: ReturnType<typeof setTimeout>;
	let visible = false;
	let gone = false;
	const current = $derived(lesson.steps[step]);
	const clips = $derived(CLIPS[lesson.scene]);
	const seconds = $derived(clips[step].seconds ?? (lesson.scene === 'overview' ? 5.5 : 4.5));

	function paint(restart = false) {
		if (status !== 'ready') return;
		const clip = clips[step];
		speed = clip.speed ? Math.round(clip.speed(fraction)) : undefined;
		stage?.draw(clip, fraction, seconds, marks, restart);
	}

	function advance(now: number) {
		frame = 0;
		if (previous) fraction += Math.min(now - previous, 100) / (seconds * 1000);
		previous = now;
		if (fraction >= 1) {
			if (step < lesson.steps.length - 1) {
				fraction = 0;
				void show(step + 1);
				return;
			}
			fraction = 1;
			finished = true;
			playing = false;
		}
		paint();
		schedule();
	}

	function schedule() {
		if (status === 'ready' && playing && visible && !document.hidden) {
			if (!frame) frame = requestAnimationFrame(advance);
		} else {
			cancelAnimationFrame(frame);
			frame = previous = 0;
		}
	}

	function unavailable() {
		status = 'unavailable';
		playing = false;
		schedule();
	}

	async function show(index: number) {
		step = index;
		speed = undefined;
		status = 'loading';
		clearTimeout(settle);
		schedule();
		const request = ++version;
		try {
			const opened = stage ?? (await openStage());
			if (gone || request !== version) return;
			if (!opened || opened.lost) return unavailable();
			if (stage !== opened) {
				stage = opened;
				holder.prepend(stage.canvas);
				stage.canvas.addEventListener('webglcontextlost', unavailable);
			}
			await stage.prepare(clips[index]);
			if (gone || request !== version) return;
			if (stage.lost) return unavailable();
			status = 'ready';
			paint(true);
			schedule();
			settle = setTimeout(() => {
				if (!playing) paint();
			}, 1300);
			const next = clips[index + 1];
			if (next) void stage.prepare(next).catch(() => {});
		} catch (error) {
			if (gone || request !== version) return;
			console.warn('[orbital-velocity] manual preview failed:', error);
			unavailable();
		}
	}

	function toggle() {
		if (finished) {
			finished = false;
			playing = true;
			fraction = 0;
			void show(0);
			return;
		}
		if (pickedStill) {
			fraction = 0;
			pickedStill = false;
			paint(true);
		}
		playing = !playing;
		schedule();
	}

	function pick(index: number) {
		playing = lesson.scene === 'overview' && !isCalm();
		finished = false;
		fraction = playing ? 0 : (clips[index].still ?? STILL);
		pickedStill = !playing;
		void show(index);
	}

	onMount(() => {
		if (!isCalm()) {
			fraction = 0;
			pickedStill = false;
			playing = true;
		}
		void show(0);
		const resize = new ResizeObserver(() => paint());
		resize.observe(holder);
		const observer = new IntersectionObserver(
			([entry]) => {
				visible = entry.intersectionRatio >= 0.15;
				schedule();
			},
			{ threshold: 0.15 }
		);
		observer.observe(holder);
		document.addEventListener('visibilitychange', schedule);
		return () => {
			gone = true;
			clearTimeout(settle);
			cancelAnimationFrame(frame);
			resize.disconnect();
			observer.disconnect();
			document.removeEventListener('visibilitychange', schedule);
			stage?.canvas.removeEventListener('webglcontextlost', unavailable);
			if (stage?.canvas.parentElement === holder) stage.canvas.remove();
		};
	});
</script>

<figure class="demo">
	<figcaption class="demo-head">
		<span class="game-heading m-0">{lesson.title}</span>
		{#if status !== 'unavailable'}
			<button
				type="button"
				class="game-btn-secondary game-btn-small"
				disabled={status === 'loading'}
				onclick={toggle}
			>
				{playing ? 'Pause demo' : finished ? 'Replay demo' : 'Play demo'}
			</button>
		{/if}
	</figcaption>

	<div class="view" class:ready={status === 'ready'} bind:this={holder} aria-hidden="true">
		<canvas class="marks" bind:this={marks}></canvas>
		{#if status !== 'ready'}
			<img class="poster" src={shipPicture(clips[step].hosts[0], 'large')} alt="" />
			{#if status === 'loading'}<span class="loading game-label">Loading scene</span>{/if}
		{/if}
		<div class="shot-labels">
			{#if current.caption || (lesson.scene === 'jump' && step === 0)}
				<span class="shot-caption game-label">{current.caption ?? 'Home → Ashfall'}</span>
			{/if}
			{#if speed !== undefined && status === 'ready'}
				<span class="shot-speed game-label">{speedText(speed)}</span>
			{/if}
		</div>
	</div>

	<div
		class="phases"
		class:showcase={lesson.scene === 'overview'}
		role="group"
		aria-label={lesson.scene === 'overview' ? 'Gameplay clips' : 'Demonstration steps'}
	>
		{#each lesson.steps as phase, index (phase.title)}
			<button
				type="button"
				aria-current={step === index ? 'step' : undefined}
				onclick={() => pick(index)}
			>
				{#if lesson.scene !== 'overview'}
					<span class="phase-number" aria-hidden="true">{index + 1}</span>
				{/if}
				{phase.title}
			</button>
		{/each}
	</div>

	<div class="instruction" class:overview={lesson.scene === 'overview'}>
		{#if current.input}
			<div class="flex flex-wrap gap-1">
				{#each inputNames(current.input) as key, index (index)}
					<kbd class="game-key">{key}</kbd>
				{/each}
			</div>
		{/if}
		<p class="m-0">{keyProse(current.text)}</p>
	</div>
</figure>

<style>
	.demo {
		margin: 0;
		border: 1px solid var(--orb-border-faint);
		background: var(--game-well);
	}

	.demo-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--game-gap-sm);
		padding: var(--game-gap-sm) var(--game-gap);
		background: var(--game-bar);
	}

	.demo-head button {
		flex: none;
	}

	.view {
		position: relative;
		width: 100%;
		aspect-ratio: 800 / 344;
		max-height: min(19rem, 40vh);
		isolation: isolate;
		overflow: hidden;
		background: var(--orb-bg-deep);
	}

	.view:not(.ready) :global(canvas) {
		visibility: hidden;
	}

	.view :global(canvas) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	.poster {
		position: absolute;
		inset: 0;
		width: 38%;
		height: 86%;
		margin: auto;
		object-fit: contain;
	}

	.shot-caption,
	.shot-speed,
	.loading {
		background: var(--game-panel);
		padding: var(--game-gap-xs) var(--game-gap-sm);
		color: var(--orb-link);
	}

	.shot-labels {
		position: absolute;
		inset-inline: var(--game-gap);
		inset-block-end: var(--game-gap);
		display: flex;
		align-items: flex-end;
		gap: var(--game-gap-xs);
	}

	.shot-speed {
		flex: none;
		margin-inline-start: auto;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}

	.loading {
		position: absolute;
		inset-inline-end: var(--game-gap);
		inset-block-start: var(--game-gap);
	}

	.showcase.phases {
		grid-template-columns: repeat(6, minmax(0, 1fr));
	}

	.phases {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		border-block: 1px solid var(--orb-border-faint);
		background: var(--game-bar);
	}

	.phases button {
		display: flex;
		align-items: baseline;
		gap: var(--game-gap-sm);
		min-height: 2.75rem;
		padding: var(--game-gap-sm) var(--game-gap);
		border-inline-start: 2px solid transparent;
		color: var(--orb-highlight);
		text-align: start;
	}

	.phases button + button {
		box-shadow: -1px 0 var(--orb-border-faint);
	}

	.phases button:hover,
	.phases button[aria-current] {
		background: var(--game-lit);
		color: var(--game-ink);
	}

	.phases button[aria-current] {
		border-color: var(--orb-highlight);
	}

	.phase-number {
		color: var(--orb-highlight);
		font-variant-numeric: tabular-nums;
	}

	.instruction {
		display: flex;
		align-items: baseline;
		gap: var(--game-gap);
		min-height: 5.25rem;
		padding: var(--game-gap) var(--game-gap-lg);
		color: var(--orb-link);
	}

	.instruction > div {
		flex: none;
	}

	@media (max-width: 940px) {
		.showcase.phases {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@media (max-width: 600px) {
		.instruction.overview {
			min-height: 6.5rem;
		}

		.phases button {
			gap: var(--game-gap-xs);
			padding-inline: var(--game-gap-sm);
			font-size: 0.875rem;
		}

		.instruction {
			flex-direction: column;
			gap: var(--game-gap-xs);
			min-height: 8.25rem;
			padding-inline: var(--game-gap);
		}
	}

	@media (max-width: 380px) {
		.demo-head .game-heading {
			font-size: 0.875rem;
			letter-spacing: 0.07em;
			overflow-wrap: anywhere;
		}
	}
</style>
