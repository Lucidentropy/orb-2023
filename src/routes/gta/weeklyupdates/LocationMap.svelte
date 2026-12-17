<script lang="ts">
	import { onMount } from 'svelte';
	type Group = {
		id: string;
		title: string;
		spots: { name: string; x: number; y: number; z: number | null }[];
	};
	const icons: Record<string, string> = {
		shipwreck: 'M2 13L6 19H18L22 13L12 10ZM12 10V2M11 3L5 10H11M4 22H20',
		'gun-van':
			'M2 16V6H14V9H19L22 14V17H20M14 9V17H9M4 17H2M8 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0M20 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0',
		'ls-tags': 'M7 9H17V22H7ZM8 9V6H16V9M10 6V2H14V6M18 3L22 2M18 5L22 6',
		skydives: 'M2 11A10 9 0 0 1 22 11H2L12 22L22 11M9 11L12 22L15 11',
		trial: 'M20 14a8 8 0 1 1-16 0a8 8 0 1 1 16 0M12 14L16 10M12 6V2M9 2H15'
	};
	// Published GTA blips from FiveM, with the HSW variant from GTA Wiki.
	const originalIcons: Record<string, string> = {
		'gun-van': 'gun-van.png',
		skydives: 'junk-skydive.png',
		trial: 'time-trial.png',
		'rc-trial': 'rc-time-trial.png',
		'hsw-trial': 'hsw-time-trial.webp',
		'buried-stash': 'buried-stash.png'
	};
	function originalIcon(id: string, name: string) {
		if (id === 'trial' && name.startsWith('HSW ·')) return originalIcons['hsw-trial'];
		if (id === 'trial' && name.startsWith('RC Bandito ·')) return originalIcons['rc-trial'];
		if (id === 'cayo-daily' && name.startsWith('Buried stash'))
			return originalIcons['buried-stash'];
		return originalIcons[id];
	}
	let { groups }: { groups: Group[] } = $props();
	const colors: Record<string, string> = {
		shipwreck: '#fcd47d',
		'gun-van': '#8dedba',
		'hidden-caches': '#8fddff',
		'ls-tags': '#fc94da',
		skydives: '#f3a375',
		'cayo-daily': '#eadd99',
		trial: '#bbabff'
	};
	let selected = $state('');
	let index = $state(0);
	let width = $state(0),
		height = $state(0);
	let panel: HTMLElement;
	let canvas: HTMLCanvasElement;
	let bitmap = $state.raw<HTMLImageElement>();
	let cayoBitmap = $state.raw<HTMLImageElement>();
	const ready = $derived(Boolean(bitmap && width && height));
	const group = $derived(groups.find((g) => g.id === selected));
	const spot = $derived(group?.spots[index] ?? group?.spots[0]);
	const pins = $derived(groups.flatMap((g) => g.spots.map((point, i) => ({ point, i, g }))));
	const overview = $derived(Math.min(width / 10400, height / 14600));
	const home = { x: 1100, y: 600, zoom: 1 };
	let view = $state.raw(home);
	const scale = $derived(view.zoom * overview);
	const ranges: Record<string, number> = {
		'hidden-caches': 2400,
		'cayo-daily': 1450,
		shipwreck: 1000,
		trial: 1650
	};
	const maxZoom = 48;
	let frame = 0;
	let animating = false;
	let pending = home;
	type Point = { x: number; y: number };
	const pointers = new Map<number, Point>();
	const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

	// GTADB radar tiles at zoom 4 have one pixel per two world units.
	// The local crop begins at world X -3900, Y 7600 (north up).
	const atlasPixelsPerUnit = 0.5;
	// Registration of the published Cayo artwork against FiveNet's coordinate grid.
	const cayoBounds = { west: 3790.2, north: -4246.51, width: 1871.87, height: 1784 };
	$effect(() => {
		if (!bitmap || !width || !height) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const ratio = Math.min(window.devicePixelRatio, 2);
		const w = Math.round(width * ratio),
			h = Math.round(height * ratio);
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
		const units = atlasPixelsPerUnit / scale;
		ctx.clearRect(0, 0, w, h);
		ctx.drawImage(
			bitmap,
			(view.x + 3900) * atlasPixelsPerUnit - (width * units) / 2,
			(7600 - view.y) * atlasPixelsPerUnit - (height * units) / 2,
			width * units,
			height * units,
			0,
			0,
			w,
			h
		);
		const island = cayoBitmap;
		if (island) {
			const x = width / 2 + (cayoBounds.west - view.x) * scale;
			const y = height / 2 + (view.y - cayoBounds.north) * scale;
			const islandWidth = cayoBounds.width * scale;
			const islandHeight = cayoBounds.height * scale;
			if (x < width && y < height && x + islandWidth > 0 && y + islandHeight > 0) {
				ctx.drawImage(island, x * ratio, y * ratio, islandWidth * ratio, islandHeight * ratio);
			}
		}
	});

	function stop() {
		animating = false;
		cancelAnimationFrame(frame);
		frame = 0;
		pending = view;
	}
	function focus(id: string, i = 0, animate = true) {
		const keepZoom = !animate && !animating;
		stop();
		selected = id;
		index = i;
		if (!spot || !overview) {
			view = pending = home;
			return;
		}
		const zoom = clamp(Math.min(width, height) / (ranges[id] ?? 720) / overview, 1, maxZoom);
		const target = { x: spot.x, y: spot.y, zoom: keepZoom ? view.zoom : zoom };
		if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
			view = pending = target;
			return;
		}
		const start = performance.now();
		function approach(time: number) {
			const t = clamp((time - start) / 1500, 0, 1);
			const eased = t * t * (3 - 2 * t);
			view = pending = { ...target, zoom: Math.max(1, zoom * 6 ** (eased - 1)) };
			animating = t < 1;
			frame = t < 1 ? requestAnimationFrame(approach) : 0;
		}
		approach(start);
	}

	export function focusLocation(id: string) {
		if (groups.some((group) => group.id === id && group.spots.length)) focus(id);
	}

	// Keep the same world point under the cursor or the midpoint of a pinch.
	function move(factor: number, from: Point, to = from) {
		if (!overview) return;
		const old = pending;
		const zoom = clamp(old.zoom * factor, 1, maxZoom);
		const x = old.x + ((from.x - width / 2) / old.zoom - (to.x - width / 2) / zoom) / overview;
		const y = old.y - ((from.y - height / 2) / old.zoom - (to.y - height / 2) / zoom) / overview;
		pending =
			zoom === 1 && factor < 1
				? home
				: { x: clamp(x, -3900, 6100), y: clamp(y, -6400, 7600), zoom };
		if (!frame)
			frame = requestAnimationFrame(() => {
				view = pending;
				frame = 0;
			});
	}
	function centerZoom(factor: number) {
		stop();
		move(factor, { x: width / 2, y: height / 2 });
	}
	function local(e: MouseEvent) {
		const rect = canvas.getBoundingClientRect();
		return { x: e.clientX - rect.left, y: e.clientY - rect.top };
	}
	function gesture() {
		const [a, b] = pointers.values();
		return b
			? {
					x: (a.x + b.x) / 2,
					y: (a.y + b.y) / 2,
					distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
				}
			: { ...a, distance: 1 };
	}
	function down(e: PointerEvent) {
		if (e.button !== 0) return;
		stop();
		canvas.setPointerCapture(e.pointerId);
		pointers.set(e.pointerId, local(e));
	}
	function drag(e: PointerEvent) {
		if (!pointers.has(e.pointerId)) return;
		const before = gesture();
		pointers.set(e.pointerId, local(e));
		const after = gesture();
		move(after.distance / before.distance, before, after);
	}
	function wheel(e: WheelEvent) {
		if ((e.target as Element).closest('.controls')) return;
		if (e.deltaY > 0 && pending.zoom === 1) return;
		e.preventDefault();
		if (animating) stop();
		move(2 ** clamp((-e.deltaY * (e.deltaMode === 1 ? 16 : 1)) / 350, -1, 1), local(e));
	}
	function keyboard(e: KeyboardEvent) {
		if (e.key === 'Home') {
			focus('');
			return;
		}
		if (['+', '=', '-'].includes(e.key)) {
			centerZoom(e.key === '-' ? 0.5 : 2);
			return;
		}
		if (!['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(e.key)) return;
		e.preventDefault();
		stop();
		move(
			1,
			{ x: 0, y: 0 },
			{
				x: e.key === 'ArrowLeft' ? 60 : e.key === 'ArrowRight' ? -60 : 0,
				y: e.key === 'ArrowUp' ? 60 : e.key === 'ArrowDown' ? -60 : 0
			}
		);
	}

	onMount(() => {
		const image = new Image();
		const island = new Image();
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				observer.disconnect();
				image.onload = () => (bitmap = image);
				image.src = '/images/gta/activity-map.webp?v=6';
				island.onload = () => (cayoBitmap = island);
				island.src = '/images/gta/cayo-radar.webp';
			},
			{ rootMargin: '300px' }
		);
		observer.observe(panel);
		panel.addEventListener('wheel', wheel, { passive: false });
		return () => {
			observer.disconnect();
			image.onload = null;
			island.onload = null;
			stop();
			panel.removeEventListener('wheel', wheel);
		};
	});
</script>

{#snippet icon(id: string, name = '')}
	{@const original = originalIcon(id, name)}
	{#if original}
		<img
			src={'/images/gta/blips/activity-' + original}
			class="h-full w-full object-contain"
			alt=""
		/>
	{:else}
		<svg
			viewBox="0 0 24 24"
			width="100%"
			height="100%"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
			><path d={icons[id] ?? 'M3 9Q3 5 7 5H17Q21 5 21 9V20H3ZM3 11H21M12 10V14'} /></svg
		>
	{/if}
{/snippet}
<article class="orb-card p-0! overflow-hidden grid md:grid-cols-[minmax(0,1fr)_17rem]">
	<div
		class="viewport relative isolate overflow-hidden min-w-0"
		bind:this={panel}
		bind:clientWidth={width}
		bind:clientHeight={height}
	>
		<canvas
			bind:this={canvas}
			class="absolute inset-0 h-full w-full touch-none cursor-grab active:cursor-grabbing"
			tabindex="0"
			aria-label="Activity map. Drag or use arrow keys to pan, scroll or use plus and minus to zoom, Home to reset."
			onpointerdown={down}
			onpointermove={drag}
			onlostpointercapture={(e) => pointers.delete(e.pointerId)}
			ondblclick={(e) => {
				stop();
				move(2, local(e));
			}}
			onkeydown={keyboard}
		></canvas>
		{#each ready ? pins : [] as pin (pin.g.id + pin.i)}
			{@const x = width / 2 + (pin.point.x - view.x) * scale}
			{@const y = height / 2 - (pin.point.y - view.y) * scale}
			<button
				class:pin={pin.point !== spot}
				class:sight={pin.point === spot}
				style:display={x < 0 || x > width || y < 0 || y > height ? 'none' : undefined}
				style:left={x + 'px'}
				style:top={y + 'px'}
				style:color={colors[pin.g.id]}
				title={pin.point.name}
				aria-label={pin.point.name}
				onclick={() => focus(pin.g.id, pin.i)}>{@render icon(pin.g.id, pin.point.name)}</button
			>
		{/each}
		{#if group && spot}<div
				class="absolute bottom-0 inset-x-0 text-center p-2 text-white bg-black/75 pointer-events-none"
				aria-live="polite"
			>
				<div class="font-display text-lg">{spot.name}</div>
			</div>
		{/if}
		<span class="absolute pointer-events-none top-3 left-3 text-white text-xs">↑ N</span>
		<div class="absolute z-10 top-3 right-3 flex flex-col gap-2 controls">
			<button aria-label="Zoom in" disabled={view.zoom >= maxZoom} onclick={() => centerZoom(1.6)}
				>+</button
			>
			<button aria-label="Zoom out" disabled={view.zoom <= 1} onclick={() => centerZoom(1 / 1.6)}
				>−</button
			>
			<button aria-label="Reset map" title="All locations" onclick={() => focus('')}>⌂</button>
			{#if spot}<button aria-label="Replay zoom" onclick={() => focus(selected, index)}>↻</button
				>{/if}
		</div>
	</div>
	<div class="p-3 flex flex-col gap-1">
		<button class="choice" aria-pressed={!group} onclick={() => focus('')}
			>All locations <span>{pins.length}</span></button
		>
		{#each groups as choice (choice.id)}
			<button class="choice" aria-pressed={choice === group} onclick={() => focus(choice.id)}>
				<span class="w-5 h-5" style:color={colors[choice.id]}>{@render icon(choice.id)}</span
				>{choice.title}<span>{choice.spots.length}</span></button
			>
		{/each}
		{#if group && group.spots.length > 1}
			<div class="mt-2 flex items-center justify-between text-sm">
				<button
					class="btn-secondary"
					aria-label="Previous location"
					onclick={() =>
						focus(selected, (index + group.spots.length - 1) % group.spots.length, false)}>‹</button
				>
				{index + 1} / {group.spots.length}
				<button
					class="btn-secondary"
					aria-label="Next location"
					onclick={() => focus(selected, (index + 1) % group.spots.length, false)}>›</button
				>
			</div>
		{/if}
	</div>
</article>

<style>
	.viewport {
		height: clamp(380px, 42vw, 480px);
		background: #384950;
	}
	.choice {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		padding: 0.5rem 0.65rem;
		cursor: pointer;
		font-size: 0.875rem;
		text-align: left;
	}
	.choice span:last-child {
		margin-left: auto;
		font-variant-numeric: tabular-nums;
	}
	.choice:hover,
	.choice[aria-pressed='true'] {
		background: var(--orb-highlight);
		color: #16141b;
	}
	.choice[aria-pressed='true'] span:first-child,
	.choice:hover span:first-child {
		color: inherit !important;
	}
	.pin {
		position: absolute;
		transform: translate(-50%, -50%);
		background: #111e;
		border: 1px solid currentColor;
		padding: 2px;
		width: 19px;
		height: 19px;
		cursor: pointer;
		border-radius: 50%;
	}
	.pin:hover,
	.pin:focus-visible {
		z-index: 2;
		transform: translate(-50%, -50%) scale(1.45);
	}
	.controls button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border-radius: 4px;
		background: #111d;
		color: white;
		cursor: pointer;
		font-size: 20px;
		line-height: 1;
	}
	.controls button:disabled {
		opacity: 0.5;
	}
	.sight {
		z-index: 1;
		cursor: pointer;
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: 30px;
		height: 30px;
		background: #301c43;
		border: 2px solid var(--orb-highlight);
		border-radius: 50%;
		padding: 4px;
		box-shadow: 0 0 0 2px #111;
	}
	.sight::before,
	.sight::after {
		pointer-events: none;
		content: '';
		position: absolute;
		top: 50%;
		left: 50%;
		width: 154px;
		height: 1px;
		background: linear-gradient(
			90deg,
			transparent,
			white 39%,
			transparent 39%,
			transparent 61%,
			white 61%,
			transparent
		);
		transform: translate(-50%, -50%);
		filter: drop-shadow(0 1px 1px black);
	}
	.sight::after {
		transform: translate(-50%, -50%) rotate(90deg);
	}
</style>
