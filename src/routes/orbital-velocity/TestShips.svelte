<script lang="ts">
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { TEST_SHIPS, testShipFit } from '$lib/data/orbitalVelocity/testShips';
	import type { ShipClass, ShipClassId, ShipFit, TestShip } from '$lib/types/orbitalVelocity';
	import Toggle from './ui/Toggle.svelte';

	/** Size of the pictures, in CSS pixels. */
	const TILE = 80;
	/** The heading and camera lean of the pictures, as on the Codex cards. */
	const THREE_QUARTER = { angle: 2.3, tilt: 1.0 };

	interface Props {
		/** The ship being flown, to show which test ship it is. */
		ship: ShipFit & { shipClass: ShipClassId };
		/** Draws a ship in the middle of a square canvas `size` CSS pixels wide. Returns false until it can. */
		preview: (
			ctx: CanvasRenderingContext2D,
			ship: ShipClass,
			size: number,
			angle?: number,
			id?: string,
			tilt?: number
		) => boolean;
		onpick: (test: TestShip, fit: ShipFit) => void;
		/** A panel at the side of the game of its own, rather than a tab in the tuner. */
		alone?: boolean;
		/** Whether Space fires every weapon in the game in turn, one each time it's held. */
		cycling: boolean;
		oncycle: (on: boolean) => void;
	}

	let { ship, preview, onpick, alone = false, cycling, oncycle }: Props = $props();

	const tests = TEST_SHIPS.map((test) => ({ test, fit: testShipFit(test) }));

	const flying = (test: TestShip, fit: ShipFit | null) =>
		!!fit &&
		ship.shipClass === test.shipClass &&
		JSON.stringify([ship.mounts, ship.outfits]) === JSON.stringify([fit.mounts, fit.outfits]);

	function picture(shown: ShipClass) {
		return (canvas: HTMLCanvasElement) => {
			const dpr = window.devicePixelRatio || 1;
			canvas.width = canvas.height = Math.round(TILE * dpr);
			const ctx = canvas.getContext('2d')!;
			ctx.scale(dpr, dpr);
			let frame = 0;
			const draw = () => {
				if (!preview(ctx, shown, TILE, THREE_QUARTER.angle, 'preview', THREE_QUARTER.tilt))
					frame = requestAnimationFrame(draw);
			};
			draw();
			return () => cancelAnimationFrame(frame);
		};
	}
</script>

{#snippet grid()}
	<p class="m-0 text-orb-muted">
		The same ships for every tester. Picking one replaces your ship and everything fitted to it.
	</p>
	<div>
		<Toggle kind="switch" label="Weapon cycler" checked={cycling} onchange={oncycle} />
		<p class="m-0 text-sm text-orb-subtle">
			Space fires one weapon from your first gun, and letting go puts on the next, through every
			weapon and launcher in the game.
		</p>
	</div>
	<ul class="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-2 p-0">
		{#each tests as { test, fit } (test.id)}
			<li class="m-0">
				<button
					class="game-tile game-card"
					aria-pressed={flying(test, fit)}
					disabled={!fit}
					title={fit ? undefined : "Doesn't fit on its ship"}
					onclick={() => fit && onpick(test, fit)}
				>
					<canvas
						class="mx-auto block size-20"
						aria-hidden="true"
						{@attach picture(SHIPS[test.shipClass])}
					></canvas>
					<span class="min-w-0">
						<span class="block leading-tight tracking-wide text-white">{test.name}</span>
						<span class="block truncate text-sm text-orb-subtle">{SHIPS[test.shipClass].name}</span>
						<span class="mt-1 block text-sm text-orb-muted">{test.purpose}</span>
					</span>
				</button>
			</li>
		{/each}
	</ul>
{/snippet}

{#if alone}
	<div class="game-frame game-sidebar flex flex-col" role="region" aria-label="Change ship">
		<h2 class="game-title game-title-small">Change ship</h2>
		<div class="game-streak mb-3" aria-hidden="true"></div>
		<div class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-2">
			{@render grid()}
		</div>
	</div>
{:else}
	{@render grid()}
{/if}
