<script lang="ts">
	import type { CodexEntry } from '$lib/data/orbitalVelocity/codexTypes';
	import { randomHelmet } from '$lib/data/orbitalVelocity/helmets';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
	import type { ShipClass, Weapon } from '$lib/types/orbitalVelocity';
	import { seededRandom } from '$lib/orbitalVelocity/random';
	import { sectionIcon } from './codexIcons';
	import CodexThumb from './CodexThumb.svelte';
	import { planetView } from './planetView';
	import HelmetView from './ui/HelmetView.svelte';

	/** How fast things turn, in radians a second. */
	const SPIN = 0.45;

	interface Props {
		entry: CodexEntry;
		section: string;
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
	}

	let { entry, section, preview, previewWeapon }: Props = $props();

	const picture = $derived(entry.picture);
	const helmet = $derived(
		picture?.kind === 'pilot'
			? picture.helmet
			: picture?.kind === 'helmet'
				? randomHelmet(seededRandom(entry.name.length), [picture.id])
				: null
	);
	const ship = $derived(picture?.kind === 'ship' ? SHIPS[picture.id] : null);
	const weapon = $derived(picture?.kind === 'weapon' ? WEAPONS[picture.id] : null);

	/** Keeps a picture turning at the canvas's own size, redrawn every frame so changes show at once. */
	function turning(paint: (ctx: CanvasRenderingContext2D, size: number, angle: number) => void) {
		return (canvas: HTMLCanvasElement) => {
			const ctx = canvas.getContext('2d')!;
			let frame = 0;
			const draw = (now: number) => {
				const dpr = window.devicePixelRatio || 1;
				const size = canvas.clientWidth;
				const pixels = Math.round(size * dpr);
				if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				ctx.clearRect(0, 0, size, size);
				if (size) paint(ctx, size, (now / 1000) * SPIN);
				frame = requestAnimationFrame(draw);
			};
			frame = requestAnimationFrame(draw);
			return () => cancelAnimationFrame(frame);
		};
	}
</script>

<div class="game-well flex items-center justify-center">
	{#if ship}
		<canvas
			class="block aspect-square w-full"
			aria-label="The {ship.name}, turning"
			{@attach turning((ctx, size, angle) => preview(ctx, ship, size, angle, 'codex'))}
		></canvas>
	{:else if weapon}
		<canvas
			class="block aspect-square w-full"
			aria-label="The {entry.name}, turning"
			{@attach turning((ctx, size, angle) => previewWeapon(ctx, weapon, size, angle))}
		></canvas>
	{:else if picture?.kind === 'place' && picture.planet}
		<canvas
			class="block aspect-square w-full opacity-0 transition-opacity duration-700 motion-reduce:transition-none"
			aria-label="{entry.name}, turning"
			{@attach planetView(picture.planet)}
		></canvas>
	{:else if helmet}
		<HelmetView {helmet} live class="w-full" />
	{:else}
		<div class="w-1/2">
			<CodexThumb {picture} icon={sectionIcon(section)} />
		</div>
	{/if}
</div>
