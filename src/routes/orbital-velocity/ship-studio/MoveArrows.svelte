<script lang="ts">
	import type { PartMove } from '$lib/data/orbitalVelocity/partMoves';
	import type { Framing } from './framing';
	import { projector } from './pickPart';

	interface Props {
		tool: 'move' | 'scale';
		at: PartMove;
		width: number;
		height: number;
		framing: Framing;
		onstart: () => void;
		onpull: (by: PartMove) => void;
		onscale: (scale: PartMove) => void;
		onend: () => void;
	}

	let { tool, at, width, height, framing, onstart, onpull, onscale, onend }: Props = $props();

	const AXES = [
		{ name: 'Sideways', color: '#ff5d5d' },
		{ name: 'Lengthwise', color: '#6fe06f' },
		{ name: 'Height', color: '#5aa9ff' }
	];
	const LONG = 84;
	const LEAST = 0.12;
	const GRAIN = 0.0005;
	const SLOW = 0.2;
	const ALL = 3;
	const LEAST_SCALE = 0.05;

	let pull = $state.raw<{
		pointer: number;
		axis: number;
		x: number;
		y: number;
		dx: number;
		dy: number;
		amount: number;
	} | null>(null);

	const arrows = $derived.by(() => {
		const project = projector(width, height, framing);
		const [x, y] = project(...at);
		const lines = AXES.map((axis, i) => {
			const ahead = at.map((one, k) => (k === i ? one + 0.05 : one)) as PartMove;
			const [ax, ay] = project(...ahead);
			const [dx, dy] = [(ax - x) / 0.05, (ay - y) / 0.05];
			return { ...axis, axis: i, dx, dy, length: Math.hypot(dx, dy) };
		});
		const most = Math.max(...lines.map(({ length }) => length));
		return {
			x,
			y,
			lines: lines
				.filter(({ length }) => length > most * LEAST)
				.map((line) => {
					const long = LONG * Math.max(0.45, line.length / most);
					return {
						...line,
						ex: x + (line.dx / line.length) * long,
						ey: y + (line.dy / line.length) * long,
						turn: (Math.atan2(line.dy, line.dx) * 180) / Math.PI
					};
				})
		};
	});

	function start(event: PointerEvent, { axis, dx, dy }: { axis: number; dx: number; dy: number }) {
		if (event.button !== 0 || pull) return;
		event.preventDefault();
		event.stopPropagation();
		(event.currentTarget as Element).setPointerCapture(event.pointerId);
		pull = { pointer: event.pointerId, axis, x: event.clientX, y: event.clientY, dx, dy, amount: 0 };
		onstart();
	}

	function move(event: PointerEvent) {
		if (pull?.pointer !== event.pointerId) return;
		event.stopPropagation();
		const { axis, x, y, dx, dy } = pull;
		const share = tool === 'move' ? dx * dx + dy * dy : Math.hypot(dx, dy) * LONG;
		const along = ((event.clientX - x) * dx + (event.clientY - y) * dy) / share;
		const amount = pull.amount + along * (event.shiftKey ? SLOW : 1);
		pull = { ...pull, x: event.clientX, y: event.clientY, amount };
		if (tool === 'scale') {
			const scale = Math.max(LEAST_SCALE, Math.round((1 + amount) * 100) / 100);
			onscale([0, 1, 2].map((one) => (axis === ALL || one === axis ? scale : 1)) as PartMove);
			return;
		}
		const rounded = Math.round(amount / GRAIN) * GRAIN;
		onpull([0, 1, 2].map((one) => (one === axis ? rounded : 0)) as PartMove);
	}

	function end(event: PointerEvent) {
		if (pull?.pointer !== event.pointerId) return;
		event.stopPropagation();
		pull = null;
		onend();
	}
</script>

{#each arrows.lines as line (line.axis)}
	<g
		class={['arrow', pull && pull.axis !== line.axis && 'resting']}
		style:--axis={line.color}
		role="presentation"
		onpointerdown={(event) => start(event, line)}
		onpointermove={move}
		onpointerup={end}
		onpointercancel={end}
		onlostpointercapture={end}
	>
		<title>{line.name}</title>
		<line class="reach" x1={arrows.x} y1={arrows.y} x2={line.ex} y2={line.ey} />
		<line x1={arrows.x} y1={arrows.y} x2={line.ex} y2={line.ey} />
		<path
			d={tool === 'move' ? 'M14 0L-4 -7L-4 7Z' : 'M-6 -6H6V6H-6Z'}
			transform="translate({line.ex} {line.ey}) rotate({line.turn})"
		/>
	</g>
{/each}
{#if tool === 'scale'}
	<g
		class={['arrow', pull && pull.axis !== ALL && 'resting']}
		style:--axis="white"
		role="presentation"
		onpointerdown={(event) => start(event, { axis: ALL, dx: 1, dy: -1 })}
		onpointermove={move}
		onpointerup={end}
		onpointercancel={end}
		onlostpointercapture={end}
	>
		<title>Whole size</title>
		<path d="M-8 -8H8V8H-8Z" transform="translate({arrows.x} {arrows.y})" />
	</g>
{:else}
	<circle cx={arrows.x} cy={arrows.y} r="4" fill="white" />
{/if}

<style>
	.arrow {
		cursor: grab;
		pointer-events: all;
		touch-action: none;
	}

	.arrow:active {
		cursor: grabbing;
	}

	.arrow line {
		stroke: var(--axis);
		stroke-width: 3;
	}

	.arrow path {
		fill: var(--axis);
	}

	.arrow .reach {
		stroke: transparent;
		stroke-width: 18;
	}

	.arrow:hover {
		filter: brightness(1.4);
	}

	.resting {
		opacity: 0.25;
	}
</style>
