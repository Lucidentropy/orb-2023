<script lang="ts" module>
	import { VIEWS, type Orbit } from '../ship-creator/orbit';

	export const ANGLES = {
		Angled: VIEWS.Orbit,
		Top: VIEWS.Top,
		Below: { azimuth: 0, elevation: -Math.PI / 2 },
		Side: VIEWS.Side,
		Front: { azimuth: Math.PI, elevation: 0 },
		Stern: { azimuth: 0, elevation: 0 }
	} satisfies Record<string, Orbit>;
	export type Angle = keyof typeof ANGLES;
</script>

<script lang="ts">
	import type { ShipClassId, ShipLook } from '$lib/types/orbitalVelocity';
	import { drawTopView, shipShape } from '../wireframe';

	interface Props {
		ship: ShipClassId;
		look: ShipLook;
		/** Bumped when a part has changed. */
		version: number;
		/** The height of the view, in CSS pixels. */
		room: number;
		angle: Angle | null;
		onpick: (angle: Angle) => void;
	}

	let { ship, look, version, room, angle, onpick }: Props = $props();

	/** The room a target's outline has in the game, twice as large as its instruments usually are. */
	const HUD = 3;
	const FIT = { width: 38 * HUD, height: 53 * HUD };
	/** What each button adds to its picture's height. */
	const AROUND = 34;
	const names = Object.keys(ANGLES) as Angle[];

	let shape = $state.raw<Float32Array | null>(null);
	let shapeOf: ShipClassId | null = null;

	$effect(() => {
		void version;
		const [id, shown] = [ship, look];
		if (shapeOf !== id) shape = null;
		let active = true;
		const timer = setTimeout(
			() => {
				shipShape(id, shown)
					.then((made) => {
						if (!active) return;
						shapeOf = id;
						shape = made;
					})
					.catch((error) => console.error('[orbital-velocity] outline failed:', error));
			},
			shapeOf === id ? 250 : 0
		);
		return () => {
			active = false;
			clearTimeout(timer);
		};
	});

	/** Turns a shape so that what faces the camera is up, which is how outlines are drawn. */
	function turned(from: Float32Array, { azimuth, elevation }: Orbit): Float32Array {
		const tilt = Math.PI / 2 - elevation;
		const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
		const [c, s] = [Math.cos(azimuth), Math.sin(azimuth)];
		const to = new Float32Array(from.length);
		for (let i = 0; i < from.length; i += 3) {
			const [x, y, z] = [from[i], from[i + 1], from[i + 2]];
			to[i] = c * x + s * y;
			to[i + 1] = -s * ct * x + c * ct * y + st * z;
			to[i + 2] = s * st * x - c * st * y + ct * z;
		}
		return to;
	}

	function sizeOf(from: Float32Array): [number, number] {
		const [low, high] = [
			[Infinity, Infinity],
			[-Infinity, -Infinity]
		];
		for (let i = 0; i < from.length; i += 3)
			for (const axis of [0, 1]) {
				low[axis] = Math.min(low[axis], from[i + axis]);
				high[axis] = Math.max(high[axis], from[i + axis]);
			}
		return [high[0] - low[0], high[1] - low[1]];
	}

	const pictures = $derived.by(() => {
		if (!shape) return null;
		const [wide, long] = sizeOf(shape);
		const scale = Math.min(FIT.width / wide, FIT.height / long);
		const views = names.map((name) => {
			const view = turned(shape!, ANGLES[name]);
			const [across, along] = sizeOf(view);
			return { name, view, width: across * scale, height: along * scale };
		});
		const tall = views.reduce((sum, { height }) => sum + height, 0);
		const fit = Math.min(1, (room - 32 - views.length * AROUND) / tall);
		return views.map((one) => ({ ...one, width: one.width * fit, height: one.height * fit }));
	});

	const draw = (view: Float32Array, width: number, height: number) => (canvas: HTMLCanvasElement) => {
		const pixels = window.devicePixelRatio;
		canvas.width = Math.ceil((width + 6) * pixels);
		canvas.height = Math.ceil((height + 6) * pixels);
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		ctx.scale(pixels, pixels);
		const color = '#66ccff';
		drawTopView(
			ctx,
			view,
			(width + 6) / 2,
			(height + 6) / 2,
			width,
			height,
			[color, color, color],
			false
		);
	};
</script>

{#if pictures}
	<div class="flex flex-col items-stretch gap-2" role="group" aria-label="Camera angle">
		{#each pictures as { name, view, width, height } (name)}
			<button
				class="angle"
				aria-label={name}
				aria-pressed={angle === name}
				onclick={() => onpick(name)}
			>
				<span>{name}</span>
				<canvas
					style:width="{width + 6}px"
					style:height="{height + 6}px"
					{@attach draw(view, width, height)}
				></canvas>
			</button>
		{/each}
	</div>
{/if}

<style>
	.angle {
		display: grid;
		place-items: center;
		border: 0;
		border-right: 2px solid transparent;
		border-radius: 0;
		background: none;
		padding: 0.25rem 0.5rem;
		opacity: 0.65;
		cursor: pointer;
	}

	.angle span {
		visibility: hidden;
		color: #e8f5ff;
		font: 0.75rem/1 system-ui, sans-serif;
	}

	.angle:is(:hover, :focus-visible, [aria-pressed='true']) {
		opacity: 1;
	}

	.angle:is(:hover, :focus-visible, [aria-pressed='true']) span {
		visibility: visible;
	}

	.angle[aria-pressed='true'] {
		border-right-color: var(--orb-highlight);
	}
</style>
