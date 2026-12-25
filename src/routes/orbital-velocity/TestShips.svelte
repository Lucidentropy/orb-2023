<script lang="ts">
	import { shipPicture } from '$lib/data/orbitalVelocity/pictures';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { TEST_SHIPS, testShipFit } from '$lib/data/orbitalVelocity/testShips';
	import type { ShipClassId, ShipFit, TestShip } from '$lib/types/orbitalVelocity';
	import Toggle from './ui/Toggle.svelte';

	interface Props {
		/** The ship being flown, to show which test ship it is. */
		ship: ShipFit & { shipClass: ShipClassId };
		onpick: (test: TestShip, fit: ShipFit) => void;
		/** A panel at the side of the game of its own, rather than a tab in the tuner. */
		alone?: boolean;
		/** Whether Space fires every weapon in the game in turn, one each time it's held. */
		cycling: boolean;
		oncycle: (on: boolean) => void;
		onclose?: () => void;
	}

	let { ship, onpick, alone = false, cycling, oncycle, onclose }: Props = $props();

	const tests = TEST_SHIPS.map((test) => ({ test, fit: testShipFit(test) }));

	const flying = (test: TestShip, fit: ShipFit | null) =>
		!!fit &&
		ship.shipClass === test.shipClass &&
		JSON.stringify([ship.mounts, ship.outfits]) === JSON.stringify([fit.mounts, fit.outfits]);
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
					<img
						class="mx-auto block size-20"
						src={shipPicture(test.shipClass)}
						alt=""
						loading="lazy"
						draggable="false"
					/>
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
		<div class="flex items-center justify-between gap-2">
			<h2 class="game-title game-title-small">Change ship</h2>
			{#if onclose}
				<button
					class="game-btn-secondary game-btn-icon"
					aria-label="Close"
					title="Close"
					onclick={onclose}>✕</button
				>
			{/if}
		</div>
		<div class="game-streak mb-3" aria-hidden="true"></div>
		<div class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-2">
			{@render grid()}
		</div>
	</div>
{:else}
	{@render grid()}
{/if}
