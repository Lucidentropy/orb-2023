<script module lang="ts">
	/** Whether the Sandbox shows what the controller sends. */
	export const padTest = $state({ shown: false });
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { BUTTONS, padName } from './gamepad.svelte';

	interface Shown {
		index: number;
		id: string;
		standard: boolean;
		held: string[];
	}

	/** How far an axis has to be from where it rests to be listed. */
	const MOVED = 0.3;
	const KEPT = 6;

	let pads = $state.raw<Shown[]>([]);
	let last = $state.raw<string[]>([]);
	const rests = new Map<string, readonly number[]>();

	function heldOn({ index, id, axes, buttons, mapping }: Gamepad): [name: string, now: string][] {
		const at = `${index} ${id}`;
		if (!rests.has(at)) rests.set(at, [...axes]);
		const rest = rests.get(at)!;
		const standard = mapping === 'standard';
		const pressed = buttons.flatMap(({ pressed, value }, code): [string, string][] => {
			if (!pressed && value < 0.1) return [];
			const known = standard && BUTTONS[code] ? `${padName(BUTTONS[code])} = ` : '';
			const name = `${known}button ${code}`;
			return [[name, value > 0 && value < 1 ? `${name} (${value.toFixed(2)})` : name]];
		});
		const moved = axes.flatMap((value, code): [string, string][] => {
			if (Math.abs(value - (rest[code] ?? 0)) < MOVED) return [];
			const name = `axis ${code} ${value < (rest[code] ?? 0) ? '−' : '+'}`;
			return [[name, `axis ${code} (${value.toFixed(2)})`]];
		});
		return [...pressed, ...moved];
	}

	onMount(() => {
		let before = new Set<string>();
		let frame = requestAnimationFrame(function look() {
			frame = requestAnimationFrame(look);
			const now = new Set<string>();
			pads = [...navigator.getGamepads()].flatMap((one) => {
				if (!one) return [];
				const held = heldOn(one);
				for (const [name] of held) now.add(name);
				const { index, id, mapping } = one;
				return [{ index, id, standard: mapping === 'standard', held: held.map(([, how]) => how) }];
			});
			const fresh = [...now].filter((name) => !before.has(name));
			if (fresh.length) last = [...fresh, ...last].slice(0, KEPT);
			before = now;
		});
		return () => cancelAnimationFrame(frame);
	});
</script>

<div class="pointer-events-none absolute bottom-2 left-2 z-50 w-[calc(100%-32rem)] min-w-80">
	<div
		class="game-frame flex flex-col gap-1 bg-bg-deep p-3 text-orb-highlight"
		role="region"
		aria-label="Controller test"
	>
		{#each pads as { index, id, standard, held } (index)}
			<div class="text-orb-muted">
				{id} ·
				{standard ? 'standard layout' : 'not the standard layout, so the game ignores it'}
			</div>
			<div class="text-white tabular-nums">Now: {held.join(', ') || 'nothing'}</div>
		{:else}
			<div>No controller yet. Connect one and press any button on it.</div>
		{/each}
		{#if last.length}<div class="tabular-nums">Latest first: {last.join(', ')}</div>{/if}
	</div>
</div>
