<script lang="ts">
	import { onMount } from 'svelte';
	import { toneClass } from './ui/tone';
	import { fitted, placeAt, placesFor, RING, spotOf, wedge, type RadialItem } from './radialMenu';

	interface Props {
		items: RadialItem[];
		/** The key that opened it. Letting go of it uses what's pointed at. */
		key: string;
		/** Whether that key is still down. */
		held: boolean;
		/** Also called before an item's action. */
		onclose: () => void;
	}

	let { items, key, held, onclose }: Props = $props();

	/** Milliseconds after which letting go of the key uses what's pointed at or closes the menu. */
	const HOLD_MS = 300;
	/** Pixels the pointer moves before it points at anything, as it may start out over the ring. */
	const NUDGE = 10;

	let width = $state(0);
	let height = $state(0);
	let x = $derived(width / 2);
	let y = $derived(height / 2);
	let opened = $state.raw<RadialItem[]>([]);
	let ring = $derived(fitted(opened.at(-1)?.items ?? items));
	let places = $derived(placesFor(ring.length));
	let lit = $state<number | null>(null);
	let pointed = $derived(lit === null ? null : (ring[lit] ?? null));
	let start: { x: number; y: number } | null = null;
	let holding = false;
	let since = 0;

	onMount(() => {
		holding = held;
		since = performance.now();
	});

	function under({ offsetX, offsetY }: MouseEvent) {
		const place = placeAt(offsetX - x, offsetY - y, places);
		return place !== null && place < ring.length ? place : null;
	}

	function onpointermove(event: PointerEvent) {
		start ??= { x: event.offsetX, y: event.offsetY };
		if (Math.hypot(event.offsetX - start.x, event.offsetY - start.y) >= NUDGE) lit = under(event);
	}

	function pick(place: number | null) {
		const item = place === null ? null : ring[place];
		if (!item || item.disabled) return;
		if (item.items) {
			opened = [...opened, item];
			lit = null;
			start = null;
			return;
		}
		onclose();
		item.action?.();
	}

	export function goBack() {
		if (!opened.length) return onclose();
		opened = opened.slice(0, -1);
		lit = null;
	}

	function onclick(event: MouseEvent) {
		event.stopPropagation();
		if (placeAt(event.offsetX - x, event.offsetY - y, places) === null) goBack();
		else pick(under(event));
	}

	const typing = ({ target }: Event) =>
		target instanceof HTMLElement && !!target.closest('input, textarea, select');

	function onkeydown(event: KeyboardEvent) {
		if (typing(event) || event.ctrlKey || event.altKey || event.metaKey) return;
		const number = Number(/^(?:Digit|Numpad)([1-8])$/.exec(event.code)?.[1] ?? 0);
		const again = event.key.toLowerCase() === key;
		if (!number && !again && event.key !== 'Escape') return;
		event.preventDefault();
		event.stopPropagation();
		if (event.repeat) return;
		if (number) pick(number - 1);
		else if (again) onclose();
		else goBack();
	}

	/** Points at whatever is that way from the middle, as a controller's stick does. */
	export function aim(dx: number, dy: number) {
		const far = RING.label / Math.hypot(dx, dy);
		const place = placeAt(dx * far, dy * far, places);
		lit = place !== null && place < ring.length ? place : null;
	}

	export function choose() {
		pick(lit);
	}

	function onkeyup(event: KeyboardEvent) {
		if (event.key.toLowerCase() === key) letGo();
	}

	/** What opened it is let go. */
	export function letGo() {
		if (!holding) return;
		holding = false;
		if (performance.now() - since <= HOLD_MS) return;
		if (pointed) pick(lit);
		else onclose();
	}
</script>

<svelte:window onkeydowncapture={onkeydown} onkeyupcapture={onkeyup} />

<div
	class="absolute inset-0 z-20 touch-none select-none"
	role="presentation"
	bind:clientWidth={width}
	bind:clientHeight={height}
	onmousedown={(event) => event.preventDefault()}
	{onpointermove}
	{onclick}
	oncontextmenu={(event) => {
		event.preventDefault();
		onclose();
	}}
>
	<div
		class="pointer-events-none absolute"
		role="menu"
		tabindex="-1"
		aria-label={opened.at(-1)?.label ?? 'Actions'}
		style:left="{x}px"
		style:top="{y}px"
	>
		<svg
			class="absolute -translate-x-1/2 -translate-y-1/2"
			width={RING.outer * 2 + 4}
			height={RING.outer * 2 + 4}
			viewBox="{-RING.outer - 2} {-RING.outer - 2} {RING.outer * 2 + 4} {RING.outer * 2 + 4}"
			aria-hidden="true"
		>
			<circle r={RING.inner - 4} class="fill-(--game-panel) stroke-(--orb-border-faint)" />
			{#each { length: places }, place (place)}
				{@const on = lit === place && !ring[place]?.disabled}
				<path
					d={wedge(place, places)}
					class={ring[place]
						? 'fill-(--game-panel) stroke-(--orb-border)'
						: 'fill-(--game-scrim) stroke-(--orb-border-faint)'}
				/>
				{#if ring[place]?.tone}
					<path
						d={wedge(place, places)}
						class={[toneClass(ring[place].tone), 'fill-(--game-lit-strong) stroke-(--orb-border)']}
					/>
				{/if}
				{#if on}
					<path
						d={wedge(place, places)}
						class={[toneClass(ring[place]?.tone), 'fill-(--game-lit-strong) stroke-white']}
					/>
				{/if}
			{/each}
		</svg>
		{#each ring as item, place (`${opened.length}:${place}`)}
			{@const [left, top] = spotOf(place, places)}
			<button
				class={[
					'absolute! w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 border-0! bg-transparent! p-0! text-center leading-tight!',
					toneClass(item.tone),
					lit === place && !item.disabled && 'text-white!'
				]}
				role="menuitem"
				tabindex="-1"
				disabled={item.disabled}
				style:left="{left}px"
				style:top="{top}px"
				onclick={(event) => {
					event.stopPropagation();
					pick(place);
				}}
			>
				<span class="flex items-center gap-1.5">
					<kbd class="game-key">{place + 1}</kbd>
					{#if item.icon}
						<svg viewBox="0 0 24 24" fill="currentColor" class="size-5 shrink-0" aria-hidden="true">
							<path d={item.icon} fill-rule="evenodd" />
						</svg>
					{/if}
				</span>
				<span>{item.label}{item.items ? '\u00a0›' : ''}</span>
			</button>
		{/each}
		<div
			class="absolute flex w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 text-center text-sm leading-tight"
		>
			{#if pointed?.note}
				<span class="text-white">{pointed.note}</span>
			{:else}
				{#if opened.length}<span class="text-white">{opened.at(-1)?.label}</span>{/if}
				<span class="text-orb-muted">{opened.length ? 'Back' : 'Close'}</span>
			{/if}
		</div>
	</div>
</div>
