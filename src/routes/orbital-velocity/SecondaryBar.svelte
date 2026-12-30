<script module lang="ts">
	import type { AmmoShape } from '$lib/data/orbitalVelocity/ammo';

	/** How one of the own ship's secondaries is doing. Without a `shape` there's nothing in it. */
	export interface SlotNow {
		label: string;
		shape: AmmoShape | null;
		tone?: string;
		left: number;
		/** How far along it is to being ready again, 0 to 1. */
		ready: number;
		/** For those that fire by themselves: whether they may. */
		auto?: boolean;
	}
</script>

<script lang="ts">
	import type { CraftNow } from './npcCombat';
	import SlotTile from './ui/SlotTile.svelte';
	import { pad, padName } from './gamepad.svelte';

	interface Props {
		slots: SlotNow[];
		/** The ship's own fighters or drones, or null where it has none. */
		craft: CraftNow | null;
		/** Whether the ship's salvage gear is on, or null where Space fires guns instead. */
		gear?: boolean | null;
		ongear?: () => void;
		/** A tile is pressed or let go. The craft come after the last of the four slots. */
		onpress: (slot: number, down: boolean) => void;
	}

	let { slots, craft, gear = null, ongear, onpress }: Props = $props();

	const CRAFT = 4;
	/** Where each slot is on a controller's D-pad. */
	const ON_PAD = ['↑', '→', '↓', '←'];
	let withRb = $derived(pad.sticks ? '' : `${padName('rb')} `);
	const ORDERS: Record<CraftNow['doing'], [label: string, note: string]> = {
		docked: ['Launch', ''],
		out: ['Recall', 'Hold to dock'],
		close: ['Send out', 'Hold to dock'],
		docking: ['Docking', '']
	};

	/** Clicking a tile leaves the keyboard with the game. */
	const keepsFocus = (event: MouseEvent) => event.preventDefault();

	function pressed(slot: number) {
		return (node: HTMLElement) => {
			const on = (event: PointerEvent) => {
				if (event.button) return;
				event.preventDefault();
				onpress(slot, true);
			};
			const off = () => onpress(slot, false);
			const ends = ['pointerup', 'pointerleave', 'pointercancel'] as const;
			node.addEventListener('pointerdown', on);
			node.addEventListener('mousedown', keepsFocus);
			for (const end of ends) node.addEventListener(end, off);
			return () => {
				node.removeEventListener('pointerdown', on);
				node.removeEventListener('mousedown', keepsFocus);
				for (const end of ends) node.removeEventListener(end, off);
			};
		};
	}

	/** Enter and Space on a focused tile, which come without a pointer. */
	function tapped(event: MouseEvent, slot: number) {
		if (event.detail) return;
		onpress(slot, true);
		onpress(slot, false);
	}
</script>

<div
	class="flex justify-center gap-1.5 select-none *:pointer-events-auto"
	role="group"
	aria-label="Secondaries"
>
	{#if gear !== null}
		<SlotTile
			key="Space"
			shape="claw"
			tone={gear ? 'var(--orb-warning)' : undefined}
			label="Salvage gear"
			note={gear ? 'On' : 'Off'}
			spent={!gear}
			title="Salvage gear: {gear ? 'on' : 'off'} (Space)"
			aria-pressed={gear}
			onmousedown={keepsFocus}
			onclick={ongear}
		/>
	{/if}
	{#each slots as { label, shape, tone, left, ready, auto }, slot (slot)}
		<SlotTile
			key={pad.active ? withRb + ON_PAD[slot] : slot + 1}
			{shape}
			{label}
			{tone}
			{ready}
			note={auto === undefined ? '' : auto ? 'Auto' : 'Off'}
			count={shape ? String(left) : ''}
			spent={!!shape && (!left || auto === false)}
			title={shape ? `${label}: ${left} left (${slot + 1})` : `Slot ${slot + 1} is empty`}
			onclick={(event) => tapped(event, slot)}
			{@attach pressed(slot)}
		/>
	{/each}
	{#if craft}
		{@const [label, note] = ORDERS[craft.doing]}
		{@const kind = craft.fighters ? 'fighters' : 'drones'}
		<SlotTile
			key={pad.active ? '' : CRAFT + 1}
			shape="craft"
			label={craft.doing === 'docked' ? `${label} ${kind}` : label}
			{note}
			count={craft.doing === 'docked' ? String(craft.most) : `${craft.out}/${craft.most}`}
			title="Your {kind}: launch them, call them close, or hold to dock them (5)"
			onclick={(event) => tapped(event, CRAFT)}
			{@attach pressed(CRAFT)}
		/>
	{/if}
</div>
