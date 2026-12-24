<script lang="ts">
	import {
		HELMET_COLORS,
		HELMET_IDS,
		HELMETS,
		helmetOf,
		randomHelmet
	} from '$lib/data/orbitalVelocity/helmets';
	import { fromHex, toHex } from '$lib/orbitalVelocity/colors';
	import type { HelmetColor, PilotHelmet } from '$lib/types/orbitalVelocity';
	import HelmetView from './ui/HelmetView.svelte';
	import TuneColor from './ui/TuneColor.svelte';

	interface Props {
		/** The pilot's name. */
		pilot: string;
		/** What the server has, or null if they've never picked one. */
		saved: PilotHelmet | null;
		/** Why the last change didn't go through. */
		refused: string;
		onhelmet: (helmet: PilotHelmet) => void;
	}

	let { pilot, saved, refused, onhelmet }: Props = $props();

	const id = $props.id();
	const parts = Object.entries(HELMET_COLORS) as [HelmetColor, string][];

	/** What the pilot has changed since the tab opened, ahead of the server's answer. */
	let picked = $state.raw<PilotHelmet | null>(null);
	let helmet = $derived(picked ?? helmetOf(saved, pilot));

	function wear(next: PilotHelmet) {
		picked = next;
		onhelmet(next);
	}

	/** Always a different helmet from the one they have on. */
	function surprise() {
		let next = randomHelmet();
		while (next.id === helmet.id) next = randomHelmet();
		wear(next);
	}

	function paint(part: HelmetColor, color: string) {
		picked = { ...helmet, colors: { ...helmet.colors, [part]: color } };
	}
</script>

<div class="grid gap-6 md:grid-cols-[minmax(0,22rem)_1fr]">
	<div class="flex flex-col gap-3">
		<HelmetView
			{helmet}
			live
			label="{pilot} in the {HELMETS[helmet.id].name} helmet"
			class="mx-auto w-full max-w-56 md:max-w-88"
		/>
		<div>
			<h3 class="game-title game-title-small m-0">{HELMETS[helmet.id].name}</h3>
			<p class="m-0 text-orb-highlight">{HELMETS[helmet.id].about}</p>
		</div>
		<button class="game-btn-primary" onclick={surprise}>Random helmet</button>
		{#if picked && refused}
			<p class="game-error m-0" role="status">{refused}</p>
		{/if}
	</div>

	<div class="flex min-w-0 flex-col gap-6">
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Helmets</h3>
			<div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
				{#each HELMET_IDS as one (one)}
					<button
						class="game-tile game-card"
						aria-pressed={one === helmet.id}
						onclick={() => wear({ ...helmet, id: one })}
					>
						<HelmetView helmet={{ id: one, colors: helmet.colors }} class="w-full" />
						<span class="leading-tight">{HELMETS[one].name}</span>
					</button>
				{/each}
			</div>
		</section>
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Colors</h3>
			<div class="grid gap-x-6 gap-y-2 lg:grid-cols-2">
				{#each parts as [part, label] (part)}
					<TuneColor
						id="{id}-{part}"
						{label}
						value={fromHex(helmet.colors[part])}
						onchange={(color) => paint(part, toHex(color))}
						onrelease={() => onhelmet(helmet)}
					/>
				{/each}
			</div>
			<p class="m-0 text-sm text-orb-muted">
				Other pilots see your helmet in the list of who’s online.
			</p>
		</section>
	</div>
</div>
