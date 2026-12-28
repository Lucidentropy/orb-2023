<script lang="ts">
	import { isCalm } from '../graphics';

	interface Props {
		label: string;
		/** From 0 to 1. */
		progress: number;
	}

	interface Step {
		time: number;
		share: number;
		/** In shares a second. */
		speed: number;
	}

	type Part = 'cover' | 'light' | 'head';

	let { label, progress }: Props = $props();

	const percent = $derived(Math.round(progress * 100));
	const calm = isCalm();

	/** Sizes are in ems of the word Velocity. Angles go from 0, behind the title, past 90 at the left end and 180 in front, to 270 at the right end. */
	const RADIUS = 3.2;
	const SQUASH = 0.2;
	const END = 270;
	/** Seconds it takes to fill at the end, and how long it can go without hearing any progress before it stops. */
	const FINISH = 0.5;
	const PATIENCE = 30;
	/** How much of what's left it drifts through by itself while it waits for news, and how slowly, in seconds. */
	const DRIFT = 0.35;
	const DRIFT_TIME = 5;
	const HALF = RADIUS * 100;
	const VIEW_BOX = `${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`;
	const FILTER = { x: -HALF * 1.2, y: -HALF * 1.2, width: HALF * 2.4, height: HALF * 2.4 };

	function pointAt(angle: number) {
		const sin = Math.sin((angle * Math.PI) / 180);
		const cos = Math.cos((angle * Math.PI) / 180);
		return {
			x: -RADIUS * sin,
			y: -RADIUS * SQUASH * cos,
			heading: Math.atan2(SQUASH * sin, -cos),
			nearness: (1 - cos) / 2
		};
	}

	/** The outline of a stretch of the orbit, thicker where it's nearer. */
	function outline(from: number, to: number, extra = 0): string {
		const outer: string[] = [];
		const inner: string[] = [];
		for (let angle = from; angle <= to; angle += 1.5) {
			const { x, y, heading, nearness } = pointAt(angle);
			const half = 0.01 + 0.011 * nearness + extra;
			const across = -Math.sin(heading) * half;
			const down = Math.cos(heading) * half;
			outer.push(`${((x + across) * 100).toFixed(2)} ${((y + down) * 100).toFixed(2)}`);
			inner.unshift(`${((x - across) * 100).toFixed(2)} ${((y - down) * 100).toFixed(2)}`);
		}
		return `M${[...outer, ...inner].join('L')}Z`;
	}

	const SIDES = [
		{
			name: 'back',
			track: outline(270, 450),
			lit: litPaths(0, 110, false),
			tail: litPaths(0, 110, true)
		},
		{
			name: 'front',
			track: outline(90, 270),
			lit: litPaths(70, 270, false),
			tail: litPaths(70, 270, false)
		}
	];

	/** Both sides reach a little past the ends, where one fades into the other. */
	function litPaths(from: number, to: number, rightEnd: boolean) {
		const draw = (extra: number) =>
			outline(from, to, extra) + (rightEnd ? outline(250, 270, extra) : '');
		return { wide: draw(0.075), near: draw(0.024), core: draw(0) };
	}

	let title: HTMLElement;
	let moving: Animation[] = [];
	let latest = 0;
	const START: Step = { time: 0, share: 0, speed: 0 };
	/** Where the glow goes, by the seconds since it set off. */
	let course = [START];
	let setOff = 0;

	const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

	function frame(part: Part, front: boolean, tail: boolean, angle: number): Keyframe {
		if (part === 'head') {
			const { x, y, nearness } = pointAt(angle);
			const shown = front ? (angle - 89) / 2 : Math.min(angle / 20, (91 - angle) / 2);
			return {
				transform: `translate(${x}em, ${y}em) scale(${0.6 + 0.5 * nearness})`,
				opacity: clamp(shown, 0, 1)
			};
		}
		if (part === 'light') return { opacity: clamp((angle - 90) / 20, 0, 1) };
		const turn = tail ? angle : front ? clamp(angle, 110, END) : clamp(angle, 0, 110);
		return { transform: `rotate(${-turn}deg)` };
	}

	/** Catches up with the progress, then drifts on slowly, never stopping short or turning back. */
	function plot(from: Step, goal: number): Step[] {
		const last = goal === 1;
		const seconds = last ? FINISH : PATIENCE;
		const furthest = goal + (1 - goal) * DRIFT;
		const steps: Step[] = [{ ...from, time: 0 }];
		let { share, speed } = from;
		let kept = 0;
		const tick = 0.01;
		for (let time = tick; time < seconds; time += tick) {
			const wanted =
				Math.max(0, goal - share) / (last ? 0.08 : 0.4) +
				Math.max(0, furthest - share) / DRIFT_TIME;
			speed += (wanted - speed) * (tick / (last ? 0.05 : 0.25));
			share = Math.min(1, share + speed * tick);
			if (time - kept < (time < 3 ? 0.03 : 0.5)) continue;
			kept = time;
			steps.push({ time, share, speed });
		}
		return [...steps, { time: seconds, share: last ? 1 : share, speed: 0 }];
	}

	/** Where it is by now, by the real time, as the page's own clock stands still while it's busy. */
	function current(now: number): Step {
		const time = (now - setOff) / 1000;
		const next = course.findIndex((step) => step.time > time);
		if (next < 1) return course[next < 0 ? course.length - 1 : 0];
		const [a, b] = [course[next - 1], course[next]];
		const part = (time - a.time) / (b.time - a.time);
		return {
			time,
			share: a.share + (b.share - a.share) * part,
			speed: a.speed + (b.speed - a.speed) * part
		};
	}

	function moveTo(goal: number) {
		const now = performance.now();
		const from = goal < latest ? START : current(now);
		course = calm ? [{ ...START, share: goal }] : plot(from, goal);
		setOff = now;
		latest = goal;
		const seconds = course[course.length - 1].time;
		const before = moving;
		moving = [...title.querySelectorAll<HTMLElement>('[data-part]')].map((element) => {
			const part = element.dataset.part as Part;
			const front = !!element.closest('.front');
			const tail = !!element.closest('.tail');
			const frames = course.map(({ time, share }) => ({
				...frame(part, front, tail, share * END),
				offset: seconds ? time / seconds : 1
			}));
			const animation = element.animate(frames, { duration: seconds * 1000, fill: 'both' });
			animation.startTime = now;
			return animation;
		});
		for (const animation of before) animation.cancel();
	}

	/** Waits for a frame, so work right after a report can't hold back a course that has already started. */
	$effect(() => {
		const goal = progress;
		const waiting = requestAnimationFrame(() => moveTo(goal));
		return () => cancelAnimationFrame(waiting);
	});
</script>

{#snippet lit(kind: 'fill' | 'tail', side: (typeof SIDES)[number])}
	{@const paths = kind === 'tail' ? side.tail : side.lit}
	{@const id = `orbit-${side.name}-${kind}`}
	<div class={['plane', kind]}>
		<svg
			data-part={kind === 'fill' && side.name === 'front' ? 'light' : undefined}
			style:opacity={kind === 'fill' && side.name === 'front' ? 0 : undefined}
			viewBox={VIEW_BOX}
		>
			<defs>
				<filter id="{id}-wide" filterUnits="userSpaceOnUse" {...FILTER}>
					<feGaussianBlur stdDeviation="10.5" />
				</filter>
				<filter id="{id}-near" filterUnits="userSpaceOnUse" {...FILTER}>
					<feGaussianBlur stdDeviation="3.3" />
				</filter>
				<linearGradient
					id="{id}-start"
					gradientUnits="userSpaceOnUse"
					x1={-HALF * 0.7}
					x2={HALF * 0.7}
				>
					<stop stop-color="white" />
					<stop offset="0.25" stop-color="white" stop-opacity="0.6" />
					<stop offset="0.5" stop-color="white" stop-opacity="0" />
					<stop offset="0.75" stop-color="white" stop-opacity="0" />
					<stop offset="1" stop-color="white" />
				</linearGradient>
				<mask id="{id}-mask" maskUnits="userSpaceOnUse" {...FILTER}>
					<rect {...FILTER} fill="url(#{id}-start)" />
				</mask>
				<linearGradient
					id="{id}-side"
					gradientUnits="userSpaceOnUse"
					x1="0"
					x2="0"
					y1={side.name === 'back' ? 12 : -12}
					y2={side.name === 'back' ? -4 : 4}
				>
					<stop stop-color="white" stop-opacity="0" />
					<stop offset="1" stop-color="white" />
				</linearGradient>
				<mask id="{id}-side-mask" maskUnits="userSpaceOnUse" {...FILTER}>
					<rect {...FILTER} fill="url(#{id}-side)" />
				</mask>
			</defs>
			<g mask="url(#{id}-side-mask)">
				<g mask={side.name === 'back' ? `url(#${id}-mask)` : undefined}>
					<path class="wide" d={paths.wide} filter="url(#{id}-wide)" />
					<path class="near" d={paths.near} filter="url(#{id}-near)" />
					<path fill="white" d={paths.core} />
				</g>
			</g>
		</svg>
		<div class="squash"><div class="cover" data-part="cover"></div></div>
	</div>
{/snippet}

{#snippet path(side: (typeof SIDES)[number])}
	<div class={['path', side.name]} aria-hidden="true">
		<svg viewBox={VIEW_BOX}><path class="track" d={side.track} /></svg>
		{@render lit('fill', side)}
		{@render lit('tail', side)}
		<div class="at" data-part="head" style:opacity="0"><div class={['head', calm && 'calm']}></div></div>
	</div>
{/snippet}

<div
	class="orbit flex max-w-full flex-col items-center"
	role="progressbar"
	aria-label={label}
	aria-valuenow={percent}
>
	<div bind:this={title} class="title font-display text-white uppercase">
		<span class="orbital">Orbital</span>
		{@render path(SIDES[0])}
		<span class="velocity">Velocity</span>
		{@render path(SIDES[1])}
	</div>
	<div class="words game-text flex max-w-full justify-between gap-4 text-orb-muted">
		<span>{label}</span>
		<span class="text-white tabular-nums" aria-hidden="true">{percent}%</span>
	</div>
</div>

<style>
	/* Only transform and opacity move, so the orbit stays smooth while the page is busy loading. */
	.orbit {
		--size: clamp(3rem, 7vw, 5.5rem);
	}

	.title {
		position: relative;
		isolation: isolate;
		line-height: 0.9;
	}

	.title > span {
		display: block;
		position: relative;
		text-shadow: 0 0 2.5rem color-mix(in srgb, var(--orb-highlight) 55%, transparent);
	}

	.orbital {
		font-size: clamp(1rem, 2.2vw, 1.75rem);
		letter-spacing: 0.62em;
		color: var(--orb-highlight);
	}

	.velocity {
		font-size: var(--size);
		letter-spacing: 0.02em;
		transform: skewX(-12deg);
		transform-origin: 0 100%;
	}

	.words {
		position: relative;
		width: calc(var(--size) * 6.6);
		margin-top: calc(var(--size) * 0.83);
	}

	.path {
		position: absolute;
		bottom: -2.83em;
		left: calc(50% - 3.15em);
		width: 6.4em;
		height: 6.4em;
		font-size: var(--size);
		transform: rotate(-9deg);
		mix-blend-mode: screen;
		pointer-events: none;
	}

	.back {
		z-index: -1;
	}

	.front {
		z-index: 1;
	}

	.path :is(div, svg) {
		position: absolute;
	}

	.path svg {
		inset: 0;
		width: 100%;
		height: 100%;
		max-width: none;
		overflow: visible;
	}

	.plane {
		inset: 0;
		mix-blend-mode: screen;
	}

	.track {
		fill: var(--orb-highlight);
		opacity: 0.16;
	}

	.front .track {
		opacity: 0.24;
	}

	/* The line itself stays still. A black cover turns over it with the progress, in a circle seen from above, and blending with screen leaves the black out. */
	.squash {
		inset: 0;
		transform: scaleY(0.2);
	}

	.cover {
		inset: -35%;
		background: conic-gradient(#000, transparent 14deg 200deg, #000 200deg);
		will-change: transform;
	}

	.back .fill .cover {
		background: conic-gradient(#000, transparent 14deg 180deg, #000 180deg);
	}

	.tail .cover {
		background: conic-gradient(
			#000,
			transparent 14deg,
			rgb(0 0 0 / 0.25) 28deg,
			rgb(0 0 0 / 0.7) 55deg,
			#000 88deg
		);
	}

	.fill {
		opacity: 0.5;
	}

	.wide {
		fill: var(--orb-highlight);
		opacity: 0.75;
	}

	.near {
		fill: color-mix(in srgb, var(--orb-highlight) 40%, white);
		opacity: 0.9;
	}

	.at {
		top: 50%;
		left: 50%;
		width: 0;
		height: 0;
		will-change: transform;
	}

	.head {
		inset: -0.03em;
		border-radius: 50%;
		background: white;
	}

	.head::before,
	.head::after {
		content: '';
		position: absolute;
		inset: -0.36em;
		border-radius: 50%;
		background: radial-gradient(
			closest-side,
			white,
			color-mix(in srgb, color-mix(in srgb, var(--orb-highlight) 40%, white) 55%, transparent) 22%,
			color-mix(in srgb, var(--orb-highlight) 20%, transparent) 50%,
			transparent
		);
	}

	.head::after {
		inset: -0.93em;
		background: radial-gradient(
			closest-side,
			color-mix(in srgb, color-mix(in srgb, var(--orb-highlight) 70%, white) 50%, transparent),
			color-mix(in srgb, var(--orb-highlight) 16%, transparent) 45%,
			transparent
		);
		animation: pulse 1.8s ease-in-out infinite;
	}

	.head.calm::after {
		animation: none;
	}

	@keyframes pulse {
		50% {
			opacity: 0.45;
		}
	}
</style>
