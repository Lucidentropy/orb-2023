<script module lang="ts">
	import type { SlotShape } from './ui/SlotIcon.svelte';

	/** How one of the own ship's secondaries is doing. Without a `shape` there's nothing in it. */
	export interface SlotNow {
		label: string;
		shape: SlotShape | null;
		tone?: string;
		/** Null for what doesn't run out. */
		left: number | null;
		/** How far along it is to being ready again, 0 to 1. */
		ready: number;
		/** For those that fire by themselves: whether they may. */
		auto?: boolean;
		/** For what's switched on and off: whether it's on. */
		on?: boolean;
		note?: string;
		/** It can't be used just now. */
		spent?: boolean;
		/** What it does, for its tooltip. */
		about?: string;
	}
</script>

<script lang="ts">
	import type { CraftNow } from './npcCombat';
	import SlotTile from './ui/SlotTile.svelte';
	import { SLOT_ACTIONS } from '$lib/data/orbitalVelocity/keyBindings';
	import { keyName } from './controls.svelte';
	import { flightName, pad } from './gamepad.svelte';

	interface Props {
		/** The ship has no power, so nothing here works. */
		dead?: boolean;
		/** Whether the tiles flicker and break up while it's dead. */
		glitches?: boolean;
		/** By key, with null for keys that do nothing on this ship. */
		slots: (SlotNow | null)[];
		/** The ship's own fighters or drones, or null where it has none. */
		craft: CraftNow | null;
		/** Whether the ship's salvage gear is on, or null where Space fires guns instead. */
		gear?: boolean | null;
		gearName?: string;
		/** Whether Space works the gear too, rather than only its tile. */
		gearKeyed?: boolean;
		ongear?: () => void;
		/** A tile is pressed or let go. The craft come after the last of the four slots. */
		onpress: (slot: number, down: boolean) => void;
	}

	let {
		dead = false,
		glitches = true,
		slots,
		craft,
		gear = null,
		gearName = 'Salvage gear',
		gearKeyed = true,
		ongear,
		onpress
	}: Props = $props();

	const CRAFT = 4;
	/** Where each slot is on a controller's D-pad. */
	const ON_PAD = ['↑', '→', '↓', '←'];
	let withRb = $derived(pad.sticks ? '' : `${flightName('rb')} `);
	const keyOn = (slot: number) => keyName(SLOT_ACTIONS[slot]);
	const inBrackets = (key: string) => (key ? ` (${key})` : '');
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
	class={[
		'flex justify-center gap-2 pt-4 select-none *:pointer-events-auto',
		dead && 'game-slots-dead',
		dead && glitches && 'game-slots-glitch'
	]}
	role="group"
	aria-label="Secondaries"
>
	{#if gear !== null}
		<SlotTile
			key={gearKeyed ? keyName('fire') : ''}
			shape="claw"
			tone={gear ? 'var(--orb-warning)' : undefined}
			label={gearName}
			note={gear ? 'On' : 'Off'}
			spent={!gear}
			title="{gearName}: {gear ? 'on' : 'off'}{inBrackets(gearKeyed ? keyName('fire') : '')}"
			aria-pressed={gear}
			onmousedown={keepsFocus}
			onclick={ongear}
		/>
	{/if}
	{#each slots as one, slot (slot)}
		{#if one}
			{@const { label, shape, tone, left, ready, auto, on, about } = one}
			<SlotTile
				key={pad.active ? (ON_PAD[slot] ? withRb + ON_PAD[slot] : '') : keyOn(slot)}
				{shape}
				{label}
				{tone}
				{ready}
				note={one.note ??
					(on === undefined
						? auto === undefined
							? ''
							: auto
								? 'Auto'
								: 'Off'
						: on
							? 'On'
							: 'Off')}
				count={shape && left !== null ? `×${left}` : ''}
				spent={one.spent ?? (!!shape && (left === 0 || auto === false))}
				title={about
					? `${label}${inBrackets(keyOn(slot))}: ${about}`
					: shape
						? `${label}: ${left} left${inBrackets(keyOn(slot))}`
						: `Slot ${slot + 1} is empty`}
				aria-pressed={on}
				onclick={(event) => tapped(event, slot)}
				{@attach pressed(slot)}
			/>
		{/if}
	{/each}
	{#if craft}
		{@const [label, note] = ORDERS[craft.doing]}
		{@const kind = craft.fighters ? 'fighters' : 'drones'}
		<SlotTile
			key={pad.active ? '' : keyOn(CRAFT)}
			shape="craft"
			label={craft.doing === 'docked' ? `${label} ${kind}` : label}
			note={craft.next !== null
				? `Next in ${Math.ceil(craft.next)} s`
				: craft.most
					? note
					: 'All lost'}
			spent={!craft.most}
			count={craft.doing === 'docked' ? `×${craft.most}` : `${craft.out}/${craft.most}`}
			title="Your {kind}: launch them, call them close, or hold to dock them{inBrackets(
				keyOn(CRAFT)
			)}{craft.lost
				? `. ${craft.lost} lost${craft.next === null ? ' until you land' : ''}`
				: ''}"
			onclick={(event) => tapped(event, CRAFT)}
			{@attach pressed(CRAFT)}
		/>
	{/if}
</div>
