<script lang="ts">
	import type { CodexEntry, CodexPicture } from '$lib/data/orbitalVelocity/codexTypes';
	import { randomHelmet } from '$lib/data/orbitalVelocity/helmets';
	import { captainPicture, TILE_ROOM } from '$lib/data/orbitalVelocity/pictures';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
	import type { ShipClass, Weapon } from '$lib/types/orbitalVelocity';
	import { seededRandom } from '$lib/orbitalVelocity/random';
	import { sectionIcon } from './codexIcons';
	import CodexThumb from './CodexThumb.svelte';
	import { ammoModel } from './ammoDrawing';
	import { ammoView } from './ammoView';
	import { objectView } from './objectView';
	import { pixelShip, pixelView } from './shipPixels';
	import { TILE_POSE } from './shipPoses';
	import { framed } from './shipFrame';
	import HelmetView from './ui/HelmetView.svelte';

	/** How fast things turn, in radians a second. */
	const SPIN = 0.45;
	/** Milliseconds between two pictures of something in pixel art, and how many pixels across it starts with. */
	const SPRITE_MS = 1000 / 12;
	const SPRITE = 64;
	/** How long the live picture can take before it counts as failed, in ms. It still shows if it comes later. */
	const PATIENCE_MS = 30_000;

	interface Props {
		entry: CodexEntry;
		section: string;
		/** Shows the ship this captain flies instead of the captain. */
		aboard?: boolean;
		/** Leaves out the box around it. */
		bare?: boolean;
		/** Draws a ship in the middle of a square canvas `size` CSS pixels wide. Returns false until it can. */
		preview: (
			ctx: CanvasRenderingContext2D,
			ship: ShipClass,
			size: number,
			angle?: number,
			id?: string,
			tilt?: number
		) => boolean;
		/** Draws a weapon on its own the same way. */
		previewWeapon: (
			ctx: CanvasRenderingContext2D,
			weapon: Weapon,
			size: number,
			angle: number,
			tilt?: number
		) => boolean;
		/** Draws the ship of a captain the same way, looking the way theirs does. */
		previewCaptain: (
			ctx: CanvasRenderingContext2D,
			captain: string,
			size: number,
			angle: number,
			tilt?: number
		) => boolean;
	}

	let {
		entry,
		section,
		aboard = false,
		bare = false,
		preview,
		previewWeapon,
		previewCaptain
	}: Props = $props();

	const flown = $derived(aboard && entry.flies ? SHIPS[entry.flies] : null);
	const flownPicture = $derived(flown && captainPicture(entry.id, flown.id));
	const name = $derived(flown?.name ?? entry.name);
	const picture = $derived<CodexPicture | undefined>(
		flown ? { kind: 'ship', id: flown.id, captain: entry.id } : entry.picture
	);
	const helmet = $derived(
		picture?.kind === 'pilot'
			? picture.helmet
			: picture?.kind === 'helmet'
				? randomHelmet(seededRandom(entry.name.length), [picture.id])
				: null
	);
	const ship = $derived(picture?.kind === 'ship' ? SHIPS[picture.id] : null);
	const weapon = $derived(picture?.kind === 'weapon' ? WEAPONS[picture.id] : null);

	/** Whether there's a ready-made picture to show until the live one is there. */
	const still = $derived(
		picture && ['ship', 'weapon', 'ammo', 'helmet', 'pilot', 'place'].includes(picture.kind)
	);

	let state = $state<'waiting' | 'drawn' | 'failed'>('waiting');
	const said = (drawn: boolean) => (state = drawn ? 'drawn' : 'failed');
	$effect(() => {
		const late = setTimeout(() => {
			if (state === 'waiting') said(false);
		}, PATIENCE_MS);
		return () => clearTimeout(late);
	});

	/**
	 * Keeps a picture turning at the canvas's own size, redrawn every frame so changes show at once, or
	 * `every` so many milliseconds for one that clears the canvas itself once it has the next picture.
	 */
	function turning(
		paint: (ctx: CanvasRenderingContext2D, size: number, angle: number) => boolean,
		every = 0
	) {
		return (canvas: HTMLCanvasElement) => {
			const ctx = canvas.getContext('2d')!;
			let frame = 0;
			let began: number | undefined;
			let last = -Infinity;
			const draw = (now: number) => {
				frame = requestAnimationFrame(draw);
				if (now - last < every) return;
				const dpr = window.devicePixelRatio || 1;
				const size = canvas.clientWidth;
				const pixels = Math.round(size * dpr);
				if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				if (!every) ctx.clearRect(0, 0, size, size);
				const turned = ((now - (began ?? now)) / 1000) * SPIN;
				if (size && paint(ctx, size, TILE_POSE.angle + turned)) {
					began ??= now;
					last = now;
					said(true);
				}
			};
			frame = requestAnimationFrame(draw);
			return () => cancelAnimationFrame(frame);
		};
	}

	/** Draws the live picture, for the entries that have one. */
	const live = $derived.by(() => {
		if (helmet) return () => {};
		if (flown) {
			const draw = framed((ctx, size, angle, tilt) =>
				previewCaptain(ctx, entry.id, size, angle, tilt)
			);
			return flownPicture ? turning(pixelView(flownPicture, draw), SPRITE_MS) : turning(draw);
		}
		if (ship)
			return turning(
				framed(
					(ctx, size, angle, tilt) => preview(ctx, ship, size, angle, 'codex', tilt),
					() => ship.look
				)
			);
		if (picture?.kind === 'ammo' && ammoModel(picture.id)) {
			const view = ammoView(picture.id);
			const turn = turning(framed(view.draw));
			return (canvas: HTMLCanvasElement) => {
				const stop = turn(canvas);
				return () => {
					stop();
					view.dispose();
				};
			};
		}
		if (weapon) return turning((ctx, size, angle) => previewWeapon(ctx, weapon, size, angle));
		if (picture?.kind === 'place') {
			const side = Math.max(picture.width, picture.height) * TILE_ROOM;
			return objectView(picture.object, (w, h) => ({ x: w / 2, y: h / 2, zoom: w / side }), said);
		}
		return null;
	});
</script>

<div class={['relative flex items-center justify-center', !bare && 'game-well']}>
	{#if live}
		{#if state !== 'drawn'}
			<div class="absolute inset-0 flex items-center justify-center">
				{#if flownPicture}
					{#await pixelShip(flownPicture, SPRITE) then src}
						<img class="size-full [image-rendering:pixelated]" {src} alt="" draggable="false" />
					{/await}
				{:else if still}<CodexThumb {picture} icon={sectionIcon(section)} />{/if}
				<p
					class={[
						'wait game-text absolute inset-x-0 m-0 text-center text-orb-muted',
						still && 'bottom-3'
					]}
					role="status"
				>
					{state === 'failed' ? 'Couldn’t draw this one' : 'Loading'}
				</p>
			</div>
		{/if}
		{#if helmet}
			<HelmetView {helmet} live bare class="w-full" ondrawn={() => said(true)} />
		{:else}
			<canvas
				class={[
					'block aspect-square w-full',
					!flownPicture && 'transition-opacity duration-500 motion-reduce:transition-none',
					state !== 'drawn' && 'opacity-0'
				]}
				aria-label="{name}, turning"
				{@attach live}
			></canvas>
		{/if}
	{:else}
		<div class="w-1/2">
			<CodexThumb {picture} icon={sectionIcon(section)} />
		</div>
	{/if}
</div>

<style>
	/* Most pictures are there at once, so this only shows when one isn't. */
	.wait {
		animation: appear 0.2s 0.2s backwards;
		text-shadow: 0 0 0.5rem black;
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}
</style>
