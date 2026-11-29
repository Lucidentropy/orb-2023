<script lang="ts">
	// src/lib/components/gallery/ScreenshotViewer.svelte
	import { onMount, untrack } from 'svelte';
	import { browser } from '$app/environment';
	import { galleryFocus } from '$lib/stores/galleryState';
	import { galleryGameUrl } from '$lib/gallerySlug';
	import SteamIcon from '$lib/components/SteamIcon.svelte';
	import type { ViewerData, ViewerShot } from '$lib/types/steam';

	type Props = {
		data: ViewerData;
		closeHref: string;
		onNavigate: (url: string) => void;
		onClose: () => void;
	};

	let { data, closeHref, onNavigate, onClose }: Props = $props();

	const MIN_MAX_ZOOM = 6;
	const MAX_ACTUAL_ZOOM = 4;
	const ZOOM_STEP = 1.5;
	const ZOOM_SENSITIVITY = 0.0015;
	const IMAGE_LOAD_TIMEOUT_MS = 10_000;
	const LOADING_HINT_DELAY_MS = 150;
	const PRELOAD_AHEAD = 3;
	const PRELOAD_BEHIND = 1;
	const SWIPE_MIN_PX = 50;
	const SLIDESHOW_INTERVALS = [3, 5, 10, 15, 30];

	type Drag = {
		id: number;
		startX: number;
		startY: number;
		baseX: number;
		baseY: number;
		moved: boolean;
	};

	// The shot being moved to shows straight away; the URL and neighbours catch up when data arrives.
	let optimisticId = $state<string | null>(null);
	const strip = $derived(data.strip);
	const shot = $derived(
		(optimisticId ? strip.find((s) => s.steam_file_id === optimisticId) : undefined) ?? data.shot
	);
	const index = $derived(
		shot ? strip.findIndex((s) => s.steam_file_id === shot.steam_file_id) : -1
	);
	const newer = $derived(index > 0 ? strip[index - 1] : null);
	const older = $derived(index >= 0 && index < strip.length - 1 ? strip[index + 1] : null);
	const position = $derived(
		data.stripStart !== null && index >= 0 ? data.stripStart + index : null
	);

	$effect(() => {
		const id = data.shot?.steam_file_id;
		if (id && id === untrack(() => optimisticId)) optimisticId = null;
	});

	// Image loading: the previous image stays up until the next one has decoded.
	const decoded = new Set<string>();
	const pending = new Map<string, Promise<void>>();
	let shown = $state<ViewerShot | null>(null);
	const displayed = $derived(shown ?? data.shot);
	let firstLoaded = $state(false);
	let loadFailed = $state(false);
	let showLoadingHint = $state(false);
	let retryKey = $state(0);
	let naturalTick = $state(0);
	let loadToken = 0;

	let zoom = $state(1);
	let panX = $state(0);
	let panY = $state(0);
	let containPan = $state(true);
	let transitions = $state(true);
	let drag = $state<Drag | null>(null);
	let pinching = $state(false);
	let slideshowActive = $state(false);
	let slideshowInterval = $state(5);
	let downloadStarted = $state(false);

	let stage: HTMLElement | undefined = $state();
	let imageEl: HTMLImageElement | undefined = $state();
	let filmstrip: HTMLElement | undefined = $state();

	const pointers = new Map<number, { x: number; y: number }>();
	let pinchStart: { dist: number; zoom: number } | null = null;
	let swallowClick = false;

	function fullSrc(s: ViewerShot | null | undefined): string {
		return s?.image_url ?? s?.preview_url ?? '';
	}

	function loadImage(src: string): Promise<void> {
		if (!src || decoded.has(src)) return Promise.resolve();
		let promise = pending.get(src);
		if (!promise) {
			promise = new Promise<void>((resolve, reject) => {
				const img = new Image();
				const timer = setTimeout(() => reject(new Error('timed out')), IMAGE_LOAD_TIMEOUT_MS);
				img.onload = () => {
					clearTimeout(timer);
					img
						.decode()
						.catch(() => {})
						.then(() => {
							decoded.add(src);
							resolve();
						});
				};
				img.onerror = () => {
					clearTimeout(timer);
					reject(new Error('failed'));
				};
				img.src = src;
			}).finally(() => pending.delete(src));
			pending.set(src, promise);
		}
		return promise;
	}

	function reveal(target: ViewerShot) {
		shown = target;
		firstLoaded = true;
		resetView();
	}

	$effect(() => {
		const target = shot;
		void retryKey;
		if (!browser || !target) return;

		const src = fullSrc(target);
		if (!src || src === fullSrc(untrack(() => displayed))) return;

		const token = ++loadToken;
		loadFailed = false;
		if (decoded.has(src)) {
			reveal(target);
			return;
		}

		const hint = setTimeout(() => {
			if (token === loadToken) showLoadingHint = true;
		}, LOADING_HINT_DELAY_MS);

		loadImage(src)
			.then(() => {
				if (token === loadToken) reveal(target);
			})
			.catch(() => {
				if (token === loadToken) {
					loadFailed = true;
					slideshowActive = false;
				}
			})
			.finally(() => {
				clearTimeout(hint);
				if (token === loadToken) showLoadingHint = false;
			});
	});

	$effect(() => {
		if (!browser || index < 0) return;
		const nearby = [
			...strip.slice(index + 1, index + 1 + PRELOAD_AHEAD),
			...strip.slice(Math.max(0, index - PRELOAD_BEHIND), index)
		];
		for (const s of nearby) loadImage(fullSrc(s)).catch(() => {});
	});

	$effect(() => {
		if (!shot) return;
		galleryFocus.setFocus({ id: shot.steam_file_id, app: data.app, member: data.member });
		downloadStarted = false;
	});

	function handleImageLoad() {
		decoded.add(fullSrc(displayed));
		firstLoaded = true;
		naturalTick++;
	}

	function handleImageError() {
		if (!shown) loadFailed = true;
	}

	function retry() {
		loadFailed = false;
		if (fullSrc(shot) === fullSrc(displayed)) {
			window.location.reload();
			return;
		}
		retryKey++;
	}

	// Navigation
	function viewerUrl(id: string): string {
		const u = new URLSearchParams({ id });
		if (data.app) u.set('app', data.app);
		if (data.member) u.set('member', data.member);
		const page = browser ? new URLSearchParams(window.location.search).get('p') : null;
		if (page) u.set('p', page);
		return `/gallery/viewer?${u}`;
	}

	function go(target: ViewerShot | null) {
		if (!target) return;
		optimisticId = target.steam_file_id;
		onNavigate(viewerUrl(target.steam_file_id));
	}

	const goNext = () => go(older);
	const goPrev = () => go(newer);

	function isPlainClick(e: MouseEvent): boolean {
		return !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);
	}

	function toggleRandom() {
		document.cookie = `gallery_viewer_random=${data.random ? '0' : '1'}; path=/gallery/viewer; SameSite=Lax; max-age=86400`;
		go(older ?? newer ?? shot);
	}

	// Slideshow
	$effect(() => {
		if (!slideshowActive) return;
		const next = older;
		const timer = setTimeout(() => {
			if (next) go(next);
			else slideshowActive = false;
		}, slideshowInterval * 1000);
		return () => clearTimeout(timer);
	});

	// Zoom and pan
	function clamp(n: number, min: number, max: number): number {
		return Math.min(Math.max(n, min), max);
	}

	function fitScale(): number {
		if (!stage || !imageEl?.naturalWidth || !imageEl.naturalHeight) return 1;
		return Math.min(
			stage.clientWidth / imageEl.naturalWidth,
			stage.clientHeight / imageEl.naturalHeight,
			1
		);
	}

	function actualZoom(): number {
		return 1 / fitScale();
	}

	function maxZoom(): number {
		return Math.max(MIN_MAX_ZOOM, actualZoom() * MAX_ACTUAL_ZOOM);
	}

	const zoomPercent = $derived.by(() => {
		void naturalTick;
		void displayed;
		return Math.round(fitScale() * zoom * 100);
	});

	function constrainPan() {
		if (!stage || !imageEl || zoom <= 1) {
			panX = 0;
			panY = 0;
			return;
		}
		if (!containPan) return;
		const maxX = Math.max(0, (imageEl.clientWidth * zoom - stage.clientWidth) / 2);
		const maxY = Math.max(0, (imageEl.clientHeight * zoom - stage.clientHeight) / 2);
		panX = clamp(panX, -maxX, maxX);
		panY = clamp(panY, -maxY, maxY);
	}

	$effect(() => {
		if (containPan) untrack(constrainPan);
	});

	/** Zooms so the point at (x, y), measured from the stage centre, stays under the cursor. */
	function zoomAt(x: number, y: number, next: number) {
		const target = clamp(next, 1, maxZoom());
		if (target === zoom) return;
		const localX = (x - panX) / zoom;
		const localY = (y - panY) / zoom;
		zoom = target;
		panX = x - localX * target;
		panY = y - localY * target;
		constrainPan();
	}

	function stagePoint(clientX: number, clientY: number) {
		const rect = stage!.getBoundingClientRect();
		return { x: clientX - rect.left - rect.width / 2, y: clientY - rect.top - rect.height / 2 };
	}

	function resetView() {
		zoom = 1;
		panX = 0;
		panY = 0;
	}

	function toggleActualSize() {
		if (zoom > 1) {
			resetView();
		} else {
			zoom = clamp(actualZoom(), 1, maxZoom());
			panX = 0;
			panY = 0;
			constrainPan();
		}
	}

	function wheelZoom(node: HTMLElement) {
		const onWheel = (e: WheelEvent) => {
			e.preventDefault();
			const point = stagePoint(e.clientX, e.clientY);
			zoomAt(point.x, point.y, zoom * Math.exp(-e.deltaY * ZOOM_SENSITIVITY));
		};
		node.addEventListener('wheel', onWheel, { passive: false });
		return { destroy: () => node.removeEventListener('wheel', onWheel) };
	}

	function isControl(target: EventTarget | null): boolean {
		return Boolean(
			(target as HTMLElement | null)?.closest('button, a, select, input, label, summary')
		);
	}

	function handlePointerDown(e: PointerEvent) {
		if (isControl(e.target)) return;
		pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
		stage?.setPointerCapture(e.pointerId);

		if (pointers.size === 2) {
			const [a, b] = [...pointers.values()];
			pinchStart = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
			pinching = true;
			drag = null;
			return;
		}

		drag = {
			id: e.pointerId,
			startX: e.clientX,
			startY: e.clientY,
			baseX: panX,
			baseY: panY,
			moved: false
		};
	}

	function handlePointerMove(e: PointerEvent) {
		if (!pointers.has(e.pointerId)) return;
		pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

		if (pinchStart && pointers.size >= 2) {
			const [a, b] = [...pointers.values()];
			const point = stagePoint((a.x + b.x) / 2, (a.y + b.y) / 2);
			zoomAt(
				point.x,
				point.y,
				(pinchStart.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / pinchStart.dist
			);
			return;
		}

		if (!drag || drag.id !== e.pointerId) return;
		const dx = e.clientX - drag.startX;
		const dy = e.clientY - drag.startY;
		if (Math.abs(dx) > 3 || Math.abs(dy) > 3) drag.moved = true;
		if (zoom > 1) {
			panX = drag.baseX + dx;
			panY = drag.baseY + dy;
			constrainPan();
		}
	}

	function handlePointerUp(e: PointerEvent) {
		pointers.delete(e.pointerId);
		if (pointers.size < 2) {
			pinchStart = null;
			pinching = false;
		}
		if (!drag || drag.id !== e.pointerId) return;

		const dx = e.clientX - drag.startX;
		const dy = e.clientY - drag.startY;
		if (drag.moved) swallowClick = true;
		if (zoom <= 1 && Math.abs(dx) > SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy)) {
			if (dx < 0) goNext();
			else goPrev();
		}
		drag = null;
	}

	function handleStageClick(e: MouseEvent) {
		if (swallowClick) {
			swallowClick = false;
			return;
		}
		if (isControl(e.target) || loadFailed) return;
		toggleActualSize();
	}

	function handleKey(e: KeyboardEvent) {
		if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;

		if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
			e.preventDefault();
			goNext();
		} else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
			e.preventDefault();
			goPrev();
		} else if (e.key === 'Escape') {
			if (zoom > 1) resetView();
			else onClose();
		} else if (e.key === ' ') {
			e.preventDefault();
			slideshowActive = !slideshowActive;
		} else if (e.key === 'z' || e.key === 'Z') {
			toggleActualSize();
		} else if (e.key === '+' || e.key === '=') {
			zoomAt(0, 0, zoom * ZOOM_STEP);
		} else if (e.key === '-') {
			zoomAt(0, 0, zoom / ZOOM_STEP);
		}
	}

	function downloadImage() {
		if (!shot || downloadStarted) return;
		downloadStarted = true;
		const iframe = document.createElement('iframe');
		iframe.src = `/gallery/download?id=${encodeURIComponent(shot.steam_file_id)}`;
		iframe.style.display = 'none';
		iframe.setAttribute('aria-hidden', 'true');
		document.body.appendChild(iframe);
		setTimeout(() => iframe.remove(), 60_000);
	}

	// Filmstrip
	function horizontalWheel(node: HTMLElement) {
		const onWheel = (e: WheelEvent) => {
			if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
			e.preventDefault();
			node.scrollLeft += e.deltaY;
		};
		node.addEventListener('wheel', onWheel, { passive: false });
		return { destroy: () => node.removeEventListener('wheel', onWheel) };
	}

	$effect(() => {
		const id = shot?.steam_file_id;
		void strip;
		if (!filmstrip || !id) return;
		const thumb = filmstrip.querySelector<HTMLElement>(`[data-id="${id}"]`);
		if (!thumb) return;
		filmstrip.scrollTo({
			left: thumb.offsetLeft - filmstrip.clientWidth / 2 + thumb.clientWidth / 2,
			behavior: 'smooth'
		});
	});

	const gameUrl = $derived(galleryGameUrl(shot?.app_id ? shot.app_name : null));
	const memberUrl = $derived(shot?.steam_id ? `${gameUrl}?member=${shot.steam_id}` : null);
	const avatar = $derived(shot?.steam_id ? data.avatars[shot.steam_id] : undefined);
	const steamUrl = $derived(
		shot ? `https://steamcommunity.com/sharedfiles/filedetails/?id=${shot.steam_file_id}` : ''
	);
	const shotDate = $derived(
		shot?.file_created_at
			? new Date(shot.file_created_at).toLocaleDateString('en-US', {
					year: 'numeric',
					month: 'short',
					day: 'numeric'
				})
			: null
	);

	onMount(() => {
		// A server-rendered image can finish loading before its load handler is attached.
		if (imageEl?.complete && imageEl.naturalWidth) handleImageLoad();

		const root = document.documentElement;
		const previousOverflow = root.style.overflow;
		root.style.overflow = 'hidden';
		const onResize = () => constrainPan();
		window.addEventListener('resize', onResize);

		return () => {
			root.style.overflow = previousOverflow;
			window.removeEventListener('resize', onResize);
		};
	});
</script>

<svelte:window onkeydown={handleKey} />

<orb-viewer
	class="viewer-root fixed inset-0 z-[1000] flex flex-col text-orb-highlight"
	role="dialog"
	aria-modal="true"
	aria-label="Screenshot viewer"
>
	<orb-viewer-top class="flex items-center gap-2 px-3 py-2 sm:gap-3 sm:px-5">
		<a
			href={closeHref}
			class="viewer-btn"
			aria-label="Back to the gallery"
			onclick={(e) => {
				if (!isPlainClick(e)) return;
				e.preventDefault();
				onClose();
			}}
		>
			✕ <span class="hidden sm:inline">Close</span>
		</a>

		<span
			class="font-mono text-xs tracking-wider whitespace-nowrap text-orb-highlight/50 uppercase"
		>
			{#if data.random}
				Random{#if data.total}
					· {data.total.toLocaleString()} shots{/if}
			{:else if position && data.total}
				{position.toLocaleString()} / {data.total.toLocaleString()}
			{/if}
		</span>

		<orb-viewer-actions class="ml-auto flex items-center gap-1.5">
			{#if shot}
				<a
					href={fullSrc(shot)}
					target="_blank"
					rel="noreferrer"
					class="viewer-btn"
					aria-label="Open full size image"
				>
					<span class="hidden sm:inline">Full size</span> ↗
				</a>
				<button
					type="button"
					class="viewer-btn btn-link"
					onclick={downloadImage}
					disabled={downloadStarted}
					aria-label="Download image"
				>
					<span class="hidden sm:inline">{downloadStarted ? 'Saving…' : 'Download'}</span> ↓
				</button>
				<a
					href={steamUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="viewer-btn"
					aria-label="View on Steam"
					title="View on Steam"
				>
					<SteamIcon class="h-4 w-4" />
				</a>
			{/if}
		</orb-viewer-actions>
	</orb-viewer-top>

	<orb-viewer-stage
		bind:this={stage}
		class="viewer-stage group relative flex min-h-0 flex-1 select-none items-center justify-center overflow-hidden"
		role="presentation"
		onpointerdown={handlePointerDown}
		onpointermove={handlePointerMove}
		onpointerup={handlePointerUp}
		onpointercancel={handlePointerUp}
		onclick={handleStageClick}
		use:wheelZoom
	>
		{#if displayed}
			<img
				bind:this={imageEl}
				src={fullSrc(displayed)}
				alt={displayed.title || `${displayed.app_name ?? 'Steam'} screenshot`}
				draggable="false"
				class="viewer-image block max-h-full max-w-full select-none object-contain
					{transitions && !drag && !pinching ? 'is-animated' : ''}
					{showLoadingHint || !firstLoaded ? 'opacity-0' : 'opacity-100'}"
				style="transform: translate3d({panX}px, {panY}px, 0) scale({zoom}); cursor: {zoom > 1
					? drag
						? 'grabbing'
						: 'grab'
					: 'zoom-in'};"
				onload={handleImageLoad}
				onerror={handleImageError}
			/>
		{/if}

		{#if showLoadingHint && shot?.preview_url}
			<img
				src={shot.preview_url}
				alt=""
				class="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-70 blur-md"
			/>
		{/if}

		{#if (!firstLoaded || showLoadingHint) && !loadFailed}
			<orb-viewer-loading
				class="pointer-events-none absolute inset-0 flex items-center justify-center"
			>
				<span class="viewer-loader" aria-label="Loading image"></span>
			</orb-viewer-loading>
		{/if}

		{#if loadFailed}
			<orb-viewer-error
				class="absolute inset-0 z-20 flex items-center justify-center bg-black/70 px-4"
			>
				<orb-viewer-error-panel
					class="block rounded border border-border-faint bg-bg-deep/90 px-5 py-4 text-center shadow-panel"
				>
					<p class="mb-3 font-mono text-xs tracking-wider text-orb-highlight/70 uppercase">
						That screenshot didn't load
					</p>
					<span class="flex justify-center gap-2">
						<button type="button" class="viewer-btn btn-link" onclick={retry}>Try again</button>
						{#if older}
							<button type="button" class="viewer-btn btn-link" onclick={goNext}>Skip →</button>
						{/if}
					</span>
				</orb-viewer-error-panel>
			</orb-viewer-error>
		{/if}

		<button
			type="button"
			class="viewer-nav btn-link left-0"
			onclick={goPrev}
			disabled={!newer}
			aria-label="Previous screenshot"
		>
			‹
		</button>
		<button
			type="button"
			class="viewer-nav btn-link right-0"
			onclick={goNext}
			disabled={!older}
			aria-label="Next screenshot"
		>
			›
		</button>

		<orb-viewer-zoom
			class="absolute right-3 bottom-3 z-10 flex items-center gap-0.5 rounded bg-black/65 p-1 opacity-80 transition-opacity group-hover:opacity-100 sm:opacity-0"
		>
			<button
				type="button"
				class="viewer-zoom-btn btn-link"
				onclick={() => zoomAt(0, 0, zoom / ZOOM_STEP)}
				disabled={zoom <= 1}
				aria-label="Zoom out">−</button
			>
			<button
				type="button"
				class="viewer-zoom-btn btn-link min-w-[3.5rem]"
				onclick={toggleActualSize}
				title="Toggle actual size (Z)"
			>
				{zoomPercent}%
			</button>
			<button
				type="button"
				class="viewer-zoom-btn btn-link"
				onclick={() => zoomAt(0, 0, zoom * ZOOM_STEP)}
				aria-label="Zoom in">+</button
			>
			<button
				type="button"
				class="viewer-zoom-btn btn-link"
				onclick={resetView}
				disabled={zoom <= 1}
				title="Fit to screen">Fit</button
			>
		</orb-viewer-zoom>

		{#if slideshowActive && shot}
			<orb-slideshow-track
				class="pointer-events-none absolute right-0 bottom-0 left-0 block h-[2px] bg-white/10"
			>
				{#key `${shot.steam_file_id}-${slideshowInterval}`}
					<orb-slideshow-progress
						class="viewer-progress block h-full bg-white/50"
						style="animation-duration: {slideshowInterval}s;"
					></orb-slideshow-progress>
				{/key}
			</orb-slideshow-track>
		{/if}
	</orb-viewer-stage>

	{#if shot}
		<orb-viewer-info
			class="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border-faint/60 px-3 py-2.5 sm:px-5"
		>
			<orb-viewer-meta class="flex w-full min-w-0 items-center gap-3 sm:w-auto sm:flex-1">
				{#if avatar}
					<img
						src={avatar}
						alt=""
						class="h-9 w-9 shrink-0 rounded-full border border-border-faint"
					/>
				{/if}
				<span class="min-w-0">
					{#if shot.app_name}
						<a href={gameUrl} class="block truncate text-base text-white hover:text-white">
							{shot.app_name}
						</a>
					{/if}
					<span class="block truncate text-xs text-orb-highlight/60">
						{#if shot.steam_name}
							by
							{#if memberUrl}
								<a href={memberUrl}>{shot.steam_name}</a>
							{:else}
								{shot.steam_name}
							{/if}
						{/if}
						{#if shotDate}
							<span class="text-orb-highlight/30">·</span> {shotDate}
						{/if}
					</span>
				</span>
			</orb-viewer-meta>

			<orb-viewer-browse class="flex items-center gap-1.5">
				<button
					type="button"
					class="viewer-btn btn-link {slideshowActive ? 'is-on' : ''}"
					onclick={() => (slideshowActive = !slideshowActive)}
					disabled={!older && !slideshowActive}
					aria-pressed={slideshowActive}
				>
					{slideshowActive ? '❚❚ Pause' : '▶ Slideshow'}
				</button>
				<select
					bind:value={slideshowInterval}
					class="viewer-select"
					aria-label="Seconds per screenshot"
				>
					{#each SLIDESHOW_INTERVALS as seconds (seconds)}
						<option value={seconds}>{seconds}s</option>
					{/each}
				</select>
				<button
					type="button"
					class="viewer-btn btn-link {data.random ? 'is-on' : ''}"
					onclick={toggleRandom}
					aria-pressed={data.random}
				>
					⤨ Random
				</button>
				<details class="viewer-options relative">
					<summary class="viewer-btn" aria-label="Viewer options">⚙</summary>
					<orb-viewer-options-panel
						class="absolute right-0 bottom-full z-30 mb-2 flex w-56 flex-col gap-2 rounded border border-border-faint bg-bg-deep p-3 text-xs shadow-panel"
					>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={containPan} />
							Keep image in view when panning
						</label>
						<label class="flex items-center gap-2">
							<input type="checkbox" bind:checked={transitions} />
							Smooth zoom
						</label>
						<span class="mt-1 block border-t border-border-faint pt-2 text-orb-highlight/50">
							← → browse · Space slideshow · Z actual size · + − zoom · Esc close
						</span>
					</orb-viewer-options-panel>
				</details>
			</orb-viewer-browse>
		</orb-viewer-info>
	{/if}

	{#if !data.random && strip.length > 1}
		<orb-viewer-filmstrip
			bind:this={filmstrip}
			class="viewer-filmstrip relative flex gap-1.5 overflow-x-auto px-3 pb-3 sm:px-5"
			use:horizontalWheel
		>
			{#each strip as item (item.steam_file_id)}
				<a
					href={viewerUrl(item.steam_file_id)}
					data-id={item.steam_file_id}
					class="viewer-thumb block aspect-video h-12 shrink-0 overflow-hidden rounded-sm sm:h-14
						{item.steam_file_id === shot?.steam_file_id ? 'is-current' : ''}"
					aria-label="Show screenshot from {item.app_name ?? 'Steam'}"
					onclick={(e) => {
						if (!isPlainClick(e)) return;
						e.preventDefault();
						go(item);
					}}
				>
					{#if item.preview_url}
						<img src={item.preview_url} alt="" loading="lazy" class="h-full w-full object-cover" />
					{/if}
				</a>
			{/each}
		</orb-viewer-filmstrip>
	{/if}
</orb-viewer>

<style>
	.viewer-root {
		background:
			radial-gradient(
				ellipse at center,
				color-mix(in srgb, var(--orb-bg-mid) 22%, transparent),
				transparent 65%
			),
			#040608;
	}

	.viewer-stage {
		touch-action: none;
	}

	.viewer-image {
		will-change: transform;
		transition: opacity 0.12s ease-out;
	}

	.viewer-image.is-animated {
		transition:
			transform 0.15s ease-out,
			opacity 0.12s ease-out;
	}

	.viewer-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		height: 2rem;
		padding: 0 0.7rem;
		border: 1px solid var(--orb-border-faint);
		border-radius: 0.2rem;
		background: rgba(0, 0, 0, 0.35);
		box-shadow: none;
		text-shadow: none;
		color: color-mix(in srgb, var(--orb-highlight) 80%, white);
		font-family: var(--font-mono);
		font-size: 0.72rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		list-style: none;
		transition:
			border-color 0.15s ease,
			color 0.15s ease;
	}

	.viewer-btn::before,
	.viewer-btn::-webkit-details-marker {
		display: none;
	}

	.viewer-btn:hover {
		border-color: var(--orb-border-strong);
		background: rgba(0, 0, 0, 0.35);
		color: #fff;
		text-decoration: none;
	}

	.viewer-btn:disabled {
		cursor: default;
		opacity: 0.35;
	}

	.viewer-btn.is-on {
		border-color: color-mix(in srgb, var(--orb-highlight) 70%, white);
		color: #fff;
	}

	.viewer-select {
		height: 2rem;
		padding: 0 0.4rem;
		border: 1px solid var(--orb-border-faint);
		border-radius: 0.2rem;
		background: rgba(0, 0, 0, 0.35);
		color: #fff;
		font-family: var(--font-mono);
		font-size: 0.72rem;
	}

	.viewer-select option {
		background: var(--orb-bg-deep);
	}

	.viewer-nav {
		position: absolute;
		top: 50%;
		z-index: 10;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 3.5rem;
		height: 6rem;
		transform: translateY(-50%);
		border: 0;
		background: transparent;
		box-shadow: none;
		color: #fff;
		font-size: 3rem;
		line-height: 1;
		text-shadow: 0 0 12px #000;
		opacity: 0.35;
		transition: opacity 0.15s ease;
	}

	.viewer-nav::before {
		display: none;
	}

	.viewer-nav:hover {
		background: transparent;
		color: #fff;
		opacity: 1;
	}

	.viewer-nav:disabled {
		visibility: hidden;
	}

	.viewer-zoom-btn {
		min-width: 2rem;
		height: 1.8rem;
		padding: 0 0.4rem;
		border: 0;
		background: transparent;
		box-shadow: none;
		text-shadow: none;
		color: #fff;
		font-family: var(--font-mono);
		font-size: 0.75rem;
	}

	.viewer-zoom-btn::before {
		display: none;
	}

	.viewer-zoom-btn:hover {
		background: rgba(255, 255, 255, 0.1);
		color: #fff;
	}

	.viewer-zoom-btn:disabled {
		opacity: 0.35;
	}

	.viewer-filmstrip {
		scrollbar-width: thin;
		scrollbar-color: color-mix(in srgb, var(--orb-highlight) 30%, transparent) transparent;
	}

	.viewer-thumb {
		opacity: 0.45;
		outline: 1px solid transparent;
		transition:
			opacity 0.15s ease,
			outline-color 0.15s ease;
	}

	.viewer-thumb:hover {
		opacity: 0.85;
	}

	.viewer-thumb.is-current {
		opacity: 1;
		outline-color: color-mix(in srgb, var(--orb-highlight) 85%, white);
		outline-offset: 1px;
	}

	.viewer-loader {
		width: 2.75rem;
		height: 2.75rem;
		border: 1px solid color-mix(in srgb, var(--orb-highlight) 20%, transparent);
		border-top-color: color-mix(in srgb, var(--orb-highlight) 85%, white);
		border-radius: 9999px;
		animation: viewer-spin 0.75s linear infinite;
	}

	.viewer-progress {
		width: 0%;
		animation-name: viewer-progress-fill;
		animation-timing-function: linear;
		animation-fill-mode: forwards;
	}

	@keyframes viewer-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes viewer-progress-fill {
		to {
			width: 100%;
		}
	}
</style>
