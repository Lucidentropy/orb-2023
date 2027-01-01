<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { captainPicture, PICTURES } from '$lib/data/orbitalVelocity/pictures';
	import type { LossCost } from '$lib/data/orbitalVelocity/shipLoss';
	import { SPECIAL_PILOTS } from '$lib/data/orbitalVelocity/specialPilots';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { DamageEntry, DeathReport, ShipClass } from '$lib/types/orbitalVelocity';
	import SadMusic from './SadMusic.svelte';
	import Blocks from './ui/Blocks.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import ShowStage from './ui/ShowStage.svelte';

	interface Props {
		/** What the lost ship was called. */
		ship: string;
		report: DeathReport;
		/** Draws a ship in the middle of a square canvas `size` CSS pixels wide, or straight onto the game's canvas without one. */
		preview: (
			ctx: CanvasRenderingContext2D | null,
			ship: ShipClass,
			size: number,
			angle?: number,
			id?: string,
			tilt?: number,
			at?: [number, number]
		) => void;
		/** The pilot got away in an escape pod. */
		pod: boolean;
		/** How well the internals work after coming back, 0 to 1, and how well they would without a pod. */
		internals: number;
		without: number;
		/** What it took to get the ship back. */
		cost: LossCost;
		/** The Sandbox's sidebar is open beside it. */
		aside: boolean;
		/** Another window is open, which hides this one until it's closed. */
		covered: boolean;
		/** The port the ship comes back at, or null if there's none. */
		port: string | null;
		/** The system that port is in, if it's another one. */
		away: string | null;
		/** It's the last port they landed at, rather than the closest. */
		last: boolean;
		/** It's the friendly port they picked over a hostile one. */
		rerouted: boolean;
		/** The closest friendly port, while the pilot is asked whether to go back to a hostile one. */
		friendly: { port: string; system: string; jumps: number } | null;
		/** Respawn has been pressed, and that system is still loading. */
		returning: boolean;
		/** The volume of the flight music, 0 to 100, and whether that's muted. */
		volume: number;
		muted: boolean;
		/** The sad music starts and stops. */
		onmusic: (playing: boolean) => void;
		onrespawn: () => void;
		/** Answers that question. */
		onpick: (friendly: boolean) => void;
		/** Brings the ship back where it was destroyed instead, for admins. */
		onhere?: () => void;
	}

	let {
		ship,
		report,
		preview,
		pod,
		internals,
		without,
		cost,
		aside,
		covered,
		port,
		away,
		last,
		rerouted,
		friendly,
		returning,
		volume,
		muted,
		onmusic,
		onrespawn,
		onpick,
		onhere
	}: Props = $props();

	/** How many sources of damage are listed. */
	const LISTED = 4;
	const BLOCKS = 10;
	/** The smallest that a ship is shown, against the one that did the most damage. */
	const SMALLEST = 0.3;
	/** How close two ships can be, against their sizes together. */
	const CLOSEST = 0.75;
	/** Where the ships behind the killer fly, in a loose vee: how far back, aside and up, against the largest one's reach, and how far they're turned from its heading. */
	const PLACES = [
		{ back: 0.95, side: -0.9, up: 0.15, turn: 0.1 },
		{ back: 0.5, side: 1.05, up: -0.2, turn: -0.12 },
		{ back: 1.3, side: -1.85, up: -0.25, turn: -0.08 },
		{ back: 1.75, side: 1.45, up: 0.3, turn: 0.06 },
		{ back: 2.35, side: -2.1, up: 0.2, turn: 0.14 },
		{ back: 1.9, side: 2.45, up: -0.1, turn: -0.05 }
	];
	/** How far the camera leans back from overhead, in radians. Low enough for the vee to fill the wide stage. */
	const LEAN = 1.18;
	/** The share of its picture's size that `preview` makes a ship's length. */
	const FILLS = 0.8;

	const points = (amount: number) => Math.round(amount).toLocaleString('en-US');
	const percent = (share: number) => `${Math.round(share * 100)}%`;
	const about = ({ detail, weapon, name }: DamageEntry) =>
		[detail, weapon !== name && weapon].filter(Boolean).join(' · ');

	/** Without what would show as 0. */
	let entries = $derived(report.entries.filter(({ shield, hull }) => shield + hull >= 0.5));
	let listed = $derived(entries.slice(0, LISTED));
	let others = $derived(entries.slice(LISTED));
	let worst = $derived(listed[0] ? listed[0].shield + listed[0].hull : 0);
	let total = $derived(report.shield + report.hull);
	const captainOf = (name: string) => SPECIAL_PILOTS.find((one) => one.name === name)?.id ?? '';
	let killerShip = $derived(report.killer?.shipClass && SHIPS[report.killer.shipClass]);
	let shipCount = $derived(report.ships.length + (killerShip ? 1 : 0));
	/**
	 * The ships that hit the pilot, with the others in a loose vee behind the killer, turning around
	 * its middle. The more damage one did, the larger it's shown, whatever its real size.
	 */
	let vee = $derived.by(() => {
		const stand = killerShip && PICTURES.ships[killerShip.id]?.stand;
		if (!stand) return null;
		const { around } = stand;
		const shown = [
			{ shipClass: killerShip.id, damage: report.dealt, back: 0, side: 0, up: 0, turn: 0 },
			...report.ships.slice(0, PLACES.length).map((attacker, i) => ({ ...attacker, ...PLACES[i] }))
		];
		const most = Math.max(...shown.map(({ damage }) => damage));
		const ships = shown.map((attacker) => ({
			...attacker,
			size: most > 0 ? Math.max(SMALLEST, Math.sqrt(attacker.damage / most)) : 1
		}));
		const spread = Math.max(
			1,
			...ships.flatMap((a, i) =>
				ships
					.slice(0, i)
					.map((b) => (CLOSEST * (a.size + b.size)) / Math.hypot(a.back - b.back, a.side - b.side))
			)
		);
		const middle = (Math.max(...ships.map(({ back }) => back)) * spread) / 2;
		const far = ships.map(
			({ back, side, size }) => Math.hypot(back * spread - middle, side * spread) + size / 2
		);
		return {
			reach: { ...stand, around: Math.max(1, ...far) * around },
			ships: ships.map(({ shipClass, size, back, side, up, turn }, i) => ({
				id: i ? `wing-${i}` : 'killer',
				ship: SHIPS[shipClass],
				scale: (size * around) / (PICTURES.ships[shipClass]?.stand.around ?? around),
				back: (back * spread - middle) * around,
				side: side * spread * around,
				up: up * spread * around,
				turn
			}))
		};
	});
	let portNote = $derived(
		rerouted
			? 'The nearest friendly port'
			: pod && !away
				? 'The closest port'
				: 'The last port you landed at'
	);

	const turning = (lead: ShipClass) => (size: number, angle: number, tilt: number) => {
		const unit = (size * FILLS) / lead.stats.length;
		vee?.ships
			.map(({ id, ship, scale, back, side, up, turn }) => {
				const x = side * Math.cos(angle) - back * Math.sin(angle);
				const y = (side * Math.sin(angle) + back * Math.cos(angle)) * Math.cos(tilt);
				const wide = (unit * scale * ship.stats.length) / FILLS;
				return { id, ship, wide, heading: angle + turn, x, y, high: up * Math.sin(tilt) };
			})
			.sort((a, b) => a.y - b.y)
			.forEach(({ id, ship, wide, heading, x, y, high }) =>
				preview(null, ship, wide, heading, id, tilt, [
					size / 2 + x * unit,
					size / 2 + (y - high) * unit
				])
			);
	};

	function onkeydown(event: KeyboardEvent) {
		if (event.key !== 'Enter' || event.repeat || event.target !== event.currentTarget) return;
		event.preventDefault();
		if (!friendly) onrespawn();
	}
</script>

{#snippet damageBar(
	{ shield, hull }: { shield: number; hull: number },
	most: number,
	height: string
)}
	<div class={['flex w-full bg-border-faint', height]} aria-hidden="true">
		<div class="bg-(--game-shield)" style:width="{(shield / most) * 100}%"></div>
		<div class="bg-(--game-hull)" style:width="{(hull / most) * 100}%"></div>
	</div>
{/snippet}

<!-- The window takes the focus rather than its button, or a pilot still holding Space to fire would press it. -->
<div
	role="alertdialog"
	aria-label="Your ship was destroyed"
	tabindex="-1"
	class={['lost outline-none', covered && 'invisible']}
	{onkeydown}
	{@attach (node) => {
		if (!covered) node.focus({ preventScroll: true });
	}}
>
	<GameWindow title="Your ship was destroyed" kicker={ship} size="small" {aside}>
		{#if friendly}
			<div class="game-error flex flex-col gap-1">
				<p class="m-0 text-white">
					The {last ? 'last port you landed at' : 'nearest port'}, {port}{away
						? ` in the ${away} system`
						: ''}, is now hostile. Would you like to return there anyway?
				</p>
				<p class="m-0 text-orb-highlight">
					The nearest friendly port is {friendly.port}
					{friendly.jumps
						? `in the ${friendly.system} system, ${friendly.jumps} ${friendly.jumps === 1 ? 'jump' : 'jumps'} away`
						: 'in this system'}.
				</p>
			</div>
		{/if}
		{#if report.killer}
			<div class="killer shrink-0">
				{#if killerShip}
					{@const ship = killerShip}
					<ShowStage
						id={ship.id}
						label="The {ship.name}, turning"
						length={ship.stats.length}
						reach={vee?.reach}
						lean={LEAN}
						draw={(ctx, size, angle, tilt) => preview(ctx, ship, size, angle, 'killer', tilt)}
						live={turning(ship)}
						space
						paused={covered}
						class="border-0! {report.ships.length ? 'h-66' : 'h-54'}"
					>
						<div class="marked" aria-hidden="true"></div>
					</ShowStage>
				{/if}
				<div class="flex flex-wrap items-center justify-between gap-x-4 px-3 py-2">
					<div class="min-w-0">
						<p class="game-label m-0">Killed by</p>
						<p class="game-text m-0 text-2xl leading-tight text-white">{report.killer.name}</p>
						{#if about(report.killer)}
							<p class="m-0 text-sm leading-tight text-orb-muted">{about(report.killer)}</p>
						{/if}
					</div>
					{#if report.overkill >= 1}
						<p
							class="overkill game-title m-0"
							title="Hull damage past what it took to destroy your ship"
						>
							Overkill <span class="tabular-nums">{points(report.overkill)}</span>
						</p>
					{/if}
				</div>
			</div>
		{/if}
		{#if total > 0}
			<div class="flex flex-col gap-1.5">
				{@render damageBar(report, total, 'h-2.5')}
				<dl class="m-0 flex justify-between gap-4">
					<div class="flex items-baseline gap-2">
						<dt class="game-label text-(--game-shield)!">Shield</dt>
						<dd class="m-0 text-white tabular-nums">{points(report.shield)}</dd>
					</div>
					<div class="flex items-baseline gap-2">
						<dt class="game-label">Damage</dt>
						<dd class="m-0 text-white tabular-nums">{points(total)}</dd>
					</div>
					<div class="flex items-baseline gap-2">
						<dt class="game-label text-(--game-hull)!">Hull</dt>
						<dd class="m-0 text-white tabular-nums">{points(report.hull)}</dd>
					</div>
				</dl>
			</div>
		{/if}
		{#if listed.length > 1}
			<div class="flex items-center gap-3">
				<h3 class="game-heading flex-1">What hit you</h3>
				{#if others.length || shipCount > 1}
					<p class="m-0 text-sm text-orb-muted tabular-nums">
						{[
							others.length &&
								`${others.length} more did ${points(others.reduce((sum, { shield, hull }) => sum + shield + hull, 0))}`,
							shipCount > 1 && `${shipCount} ships in all`
						]
							.filter(Boolean)
							.join(' · ')}
					</p>
				{/if}
			</div>
			<ul class="m-0 grid list-none gap-1.5 p-0 sm:grid-cols-2">
				{#each listed as entry (`${entry.name}|${entry.detail}|${entry.weapon}`)}
					{@const hitter =
						entry.shipClass && captainPicture(captainOf(entry.name), entry.shipClass)}
					<li class="game-item m-0 flex items-center gap-2.5 p-1.5! pr-3!">
						{#if hitter}
							<img src={hitter} alt="" draggable="false" class="size-11 shrink-0 object-contain" />
						{/if}
						<div class="flex min-w-0 flex-1 flex-col gap-1">
							<div class="flex items-baseline justify-between gap-3 leading-tight">
								<span class="min-w-0 text-white">{entry.name}</span>
								<span class="shrink-0 text-white tabular-nums">
									{points(entry.shield + entry.hull)}
								</span>
							</div>
							{#if about(entry)}
								<span class="text-sm leading-tight text-orb-muted">{about(entry)}</span>
							{/if}
							{@render damageBar(entry, worst, 'h-1')}
						</div>
					</li>
				{/each}
			</ul>
		{/if}
		{#if pod}
			<p class="m-0 text-orb-highlight">You got out in the escape pod.</p>
		{/if}
		<dl class="m-0 flex flex-wrap gap-1.5">
			{#if !friendly}
				<div class="game-readout flex-[1_1_12rem]">
					<dt class="game-label">Your ship will be at</dt>
					<dd class="m-0">
						<span class="game-text block text-xl leading-tight text-white">
							{port ?? (pod ? 'Where the pod is' : 'Right here')}
						</span>
						<span class="block text-sm leading-tight text-orb-muted">
							{#if port}{portNote}{away ? `, in the ${away} system` : ''}{:else}There’s no port to
								go to{/if}
						</span>
					</dd>
				</div>
			{/if}
			<div class="game-readout flex-[1_1_11rem]">
				<dt class="game-label">Internals</dt>
				<dd class="m-0 flex flex-col gap-1">
					<span class="flex items-center gap-2.5">
						<span class="game-text text-xl leading-tight text-white">{percent(internals)}</span>
						<span class="flex-1">
							<Blocks lit={Math.round(internals * BLOCKS)} of={BLOCKS} tone="var(--game-hull)" />
						</span>
					</span>
					<span class="block text-sm leading-tight text-orb-muted">
						{pod ? `Instead of ${percent(without)}. ` : ''}{port && !friendly
							? 'Land there to mend them'
							: 'Landing at a port mends them'}
					</span>
				</dd>
			</div>
			{#if cost.fee || cost.tons}
				<div class="game-readout flex-[1_1_10rem]">
					<dt class="game-label">{cost.fee ? 'Getting it back cost' : 'Lost with it'}</dt>
					<dd class="m-0">
						<span class="game-text block text-xl leading-tight text-(--orb-warning)">
							{cost.fee ? formatCredits(cost.fee) : `${cost.tons} t of goods`}
						</span>
						{#if cost.fee && cost.tons}
							<span class="block text-sm leading-tight text-(--orb-warning)">
								And the {cost.tons} t of goods in your hold
							</span>
						{/if}
					</dd>
				</div>
			{/if}
		</dl>
		{#snippet status()}
			<SadMusic {volume} {muted} onplaying={onmusic} />
		{/snippet}
		{#snippet actions()}
			{#if onhere}
				<button
					class="game-btn-secondary game-tone-admin"
					title="Only admins have this. Brings the ship back without going to a port"
					onclick={onhere}
				>
					Respawn here
				</button>
			{/if}
			{#if friendly}
				<button class="game-btn-secondary" onclick={() => onpick(false)}>Yes</button>
				<button class="game-btn-primary" onclick={() => onpick(true)}>Nearest friendly</button>
			{:else}
				<button class="game-btn-primary" disabled={returning} onclick={onrespawn}>
					{returning ? 'On the way…' : 'Respawn'}
				</button>
			{/if}
		{/snippet}
	</GameWindow>
</div>

<style>
	.lost :global(.game-frame)::before,
	.lost :global(.game-frame)::after {
		border-color: var(--orb-danger);
	}

	.lost :global(.game-kicker) {
		color: var(--orb-danger-muted);
	}

	.lost :global(.game-title) {
		text-shadow: 0 0 1.5rem var(--orb-danger);
	}

	.lost :global(.game-streak) {
		background: linear-gradient(90deg, var(--orb-danger), transparent);
	}

	.killer {
		border: 1px solid color-mix(in srgb, var(--orb-danger) 45%, transparent);
	}

	.killer > :last-child {
		background: color-mix(in srgb, var(--orb-danger) 12%, transparent);
	}

	.overkill {
		color: var(--game-afterburner);
		text-shadow: 0 0 1.25rem var(--orb-danger);
		animation: slam 0.45s 0.5s cubic-bezier(0.2, 0.9, 0.3, 1) backwards;
	}

	@keyframes slam {
		from {
			opacity: 0;
			transform: skewX(-12deg) scale(2.2);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.overkill {
			animation: none;
		}
	}

	.marked {
		--mark: var(--orb-danger);
		position: absolute;
		inset-block: 0.75rem;
		left: 50%;
		width: min(35rem, 100% - 1.5rem);
		background:
			linear-gradient(var(--mark) 0 0) 0 0 / 1.5rem 2px,
			linear-gradient(var(--mark) 0 0) 0 0 / 2px 1.5rem,
			linear-gradient(var(--mark) 0 0) 100% 0 / 1.5rem 2px,
			linear-gradient(var(--mark) 0 0) 100% 0 / 2px 1.5rem,
			linear-gradient(var(--mark) 0 0) 0 100% / 1.5rem 2px,
			linear-gradient(var(--mark) 0 0) 0 100% / 2px 1.5rem,
			linear-gradient(var(--mark) 0 0) 100% 100% / 1.5rem 2px,
			linear-gradient(var(--mark) 0 0) 100% 100% / 2px 1.5rem;
		background-repeat: no-repeat;
		pointer-events: none;
		transform: translateX(-50%);
	}
</style>
