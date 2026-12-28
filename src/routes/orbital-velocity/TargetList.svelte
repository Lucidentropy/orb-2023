<script module lang="ts">
	export interface TargetEntry {
		key: string | object;
		group: 'Ships' | 'Places' | 'Cargo';
		name: string;
		detail: string;
		/** A mission wants the pilot there. */
		job?: boolean;
		x: number;
		y: number;
		distance: number;
		tone?: 'player' | 'hostile' | 'disabled';
		/** It's the target now. */
		on: boolean;
		/** Its outline, or null until that's made. */
		wire: () => Float32Array | null;
		pick: () => void;
	}
</script>

<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { distanceText } from '$lib/orbitalVelocity/units';
	import { drawWire } from './wireframe';

	interface Props {
		/** Everything there is to pick, as it is now. */
		list: () => TargetEntry[];
		/** Pixels from the right of the view to the list, and from its top. */
		right: number;
		top: number;
		/** Called when one is right-clicked. */
		onmenu: (entry: TargetEntry, event: MouseEvent & { currentTarget: HTMLElement }) => void;
		/** Also called before a target is picked. */
		onclose: () => void;
	}

	let { list, right, top, onmenu, onclose }: Props = $props();

	const GROUPS = ['Ships', 'Places', 'Cargo'] as const;
	const TONES = {
		player: 'var(--game-radar-player)',
		hostile: 'var(--orb-danger)',
		disabled: 'var(--game-disabled)'
	};
	const REFRESH_MS = 500;
	const PICTURE_MS = 60;
	/** Outlines made at the same time, so that opening the list doesn't hold up the game. */
	const AT_ONCE = 2;
	/** Looks at an outline that isn't ready before giving up on it. */
	const MOST_LOOKS = 500;

	const id = $props.id();
	const urgency = ({ job, tone, distance }: TargetEntry) =>
		distance - (job ? 2e9 : tone === 'hostile' ? 1e9 : 0);
	let entries = $state.raw<TargetEntry[]>(
		untrack(() => list()).toSorted((a, b) => urgency(a) - urgency(b))
	);
	let roomWidth = $state(0);
	let roomHeight = $state(0);
	let width = $state(0);
	let height = $state(0);
	let panel: HTMLElement;

	/** Brings the distances up to date. Rows keep their places, so none moves away from under the pointer. */
	async function refresh() {
		const focused = rows().findIndex((row) => row === document.activeElement);
		const now = new Map(list().map((entry) => [entry.key, entry]));
		const known = entries.flatMap(({ key }) => now.get(key) ?? []);
		for (const { key } of known) now.delete(key);
		entries = [...known, ...now.values()];
		await tick();
		if (focused < 0 || !panel || panel.contains(document.activeElement)) return;
		// The one with the focus is gone, so the one that took its place gets it.
		const left = rows();
		(left[Math.min(focused, left.length - 1)] ?? panel).focus({ preventScroll: true });
	}

	const pictures = new Map<TargetEntry['key'], HTMLCanvasElement>();
	const drawn = new WeakSet<HTMLCanvasElement>();
	const looks = new Map<TargetEntry['key'], number>();

	function drawNext() {
		let waiting = 0;
		const quickest = entries.toSorted((a, b) => +(a.group === 'Ships') - +(b.group === 'Ships'));
		for (const { key, wire } of quickest) {
			if (waiting === AT_ONCE) return;
			const canvas = pictures.get(key);
			const looked = looks.get(key) ?? 0;
			if (!canvas || drawn.has(canvas) || looked > MOST_LOOKS) continue;
			const lines = wire();
			looks.set(key, looked + 1);
			if (!lines) {
				waiting++;
				continue;
			}
			const sharp = window.devicePixelRatio || 1;
			const [width, height] = [canvas.clientWidth, canvas.clientHeight];
			[canvas.width, canvas.height] = [width * sharp, height * sharp];
			const ctx = canvas.getContext('2d')!;
			ctx.scale(sharp, sharp);
			ctx.strokeStyle = getComputedStyle(canvas).color;
			drawWire(ctx, lines, width / 2, height / 2, Math.min(width, height) / 2, 0);
			drawn.add(canvas);
		}
	}

	const rows = () => [...panel.querySelectorAll('button')];

	onMount(() => {
		const timers = [setInterval(refresh, REFRESH_MS), setInterval(drawNext, PICTURE_MS)];
		void tick().then(() => {
			const all = rows();
			const picked = all.find((row) => row.ariaCurrent === 'true');
			(picked ?? all[0] ?? panel).focus({ preventScroll: !picked });
		});
		return () => timers.forEach(clearInterval);
	});

	function onkeydown(event: KeyboardEvent) {
		if (['Escape', 'Tab', 'k', 'K'].includes(event.key)) {
			event.preventDefault();
			onclose();
			return;
		}
		const all = rows();
		const at = all.findIndex((row) => row === document.activeElement);
		const next = {
			ArrowDown: at + 1,
			ArrowUp: at - 1 + all.length,
			Home: 0,
			End: all.length - 1
		}[event.key];
		if (next === undefined || !all.length) return;
		event.preventDefault();
		all[next % all.length].focus();
	}
</script>

<div
	class="absolute inset-0 z-20"
	role="presentation"
	bind:clientWidth={roomWidth}
	bind:clientHeight={roomHeight}
	onclick={onclose}
	oncontextmenu={(event) => {
		event.preventDefault();
		onclose();
	}}
>
	<div
		bind:this={panel}
		bind:offsetWidth={width}
		bind:offsetHeight={height}
		class="game-frame game-menu absolute! flex max-h-[min(36rem,calc(100%-1rem))] w-80 max-w-[calc(100%-1rem)] flex-col outline-none"
		role="dialog"
		tabindex="-1"
		aria-labelledby={id}
		style:right="{Math.max(8, Math.min(right, roomWidth - width - 8))}px"
		style:top="{Math.max(8, Math.min(top, roomHeight - height - 8))}px"
		{onkeydown}
		onclick={(event) => event.stopPropagation()}
	>
		<p {id} class="game-label m-0 px-3 pt-2 pb-1">Pick a target</p>
		<div class="flex min-h-0 flex-col overflow-x-hidden overflow-y-auto">
			{#each GROUPS as group (group)}
				{@const inGroup = entries.filter((entry) => entry.group === group)}
				{#if inGroup.length}
					<h3 class="game-heading mx-3 mt-2 mb-1">{group}</h3>
					{#each inGroup as entry (entry.key)}
						{@const { key, name, detail, job, distance, tone, on, pick } = entry}
						{@const color = tone ? TONES[tone] : job ? 'var(--game-mission)' : null}
						<button
							class="game-menu-item shrink-0 gap-3"
							aria-current={on}
							onclick={() => {
								onclose();
								pick();
							}}
							oncontextmenu={(event) => {
								event.preventDefault();
								event.stopPropagation();
								onmenu(entry, event);
							}}
						>
							<canvas
								{@attach (canvas) => {
									pictures.set(key, canvas);
									return () => pictures.delete(key);
								}}
								class="h-10 w-12 shrink-0"
								style:color={color ?? 'var(--orb-highlight)'}
								aria-hidden="true"
							></canvas>
							<span class="min-w-0 flex-1 leading-tight">
								<span class="block truncate {job ? 'text-(--game-mission)' : 'text-white'}">{name}</span
								>
								<span class="block truncate text-sm" style:color={color ?? 'var(--orb-muted)'}
									>{detail}</span
								>
							</span>
							<span class="text-sm text-orb-muted tabular-nums">{distanceText(distance)}</span>
						</button>
					{/each}
				{/if}
			{/each}
			{#if !entries.length}
				<p class="m-0 px-3 pb-2 text-orb-muted">Nothing to target here</p>
			{/if}
		</div>
	</div>
</div>
