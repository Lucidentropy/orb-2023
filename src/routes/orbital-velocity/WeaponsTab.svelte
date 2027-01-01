<script lang="ts">
	import {
		AMMO,
		ammoOf,
		rearmOf,
		SUPPLY_WORDS,
		suppliesOf,
		supplyLevel,
		type AmmoId
	} from '$lib/data/orbitalVelocity/ammo';
	import { kitOf } from '$lib/data/orbitalVelocity/fighterKits';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import {
		guardOf,
		hardpointsOf,
		minesBesideGuns,
		MOUNTS,
		mountName,
		weaponsOn
	} from '$lib/data/orbitalVelocity/outfits';
	import { weaponPicture } from '$lib/data/orbitalVelocity/pictures';
	import { isMiningShip } from '$lib/data/orbitalVelocity/shipCareers';
	import { damageRate, rangeOf } from '$lib/data/orbitalVelocity/weapons';
	import type { FireMode, SavedShip } from '$lib/types/orbitalVelocity';
	import { drawsPower } from './npcWeapons';
	import AbilityList from './AbilityList.svelte';
	import { keyName } from './controls.svelte';
	import AmmoIcon from './ui/AmmoIcon.svelte';
	import Segmented from './ui/Segmented.svelte';

	interface Props {
		ship: SavedShip;
		/** Rounds left on each hardpoint, by its index, or null where the weapon doesn't use them. */
		rounds: ({ left: number; most: number } | null)[];
		/** How each hardpoint fires, by its index. */
		modes: FireMode[];
		onmode: (indexes: number[], mode: FireMode) => void;
		credits: number;
		/** Landed at a port, where rounds can be bought. */
		landed: boolean;
		onrearm: (ammo: AmmoId | null) => void;
		/** Draws the ship from above in a square canvas, and returns where its hardpoints are, in the same order. */
		diagram: (ctx: CanvasRenderingContext2D, size: number) => [number, number][];
	}

	let { ship, rounds, modes, onmode, credits, landed, onrearm, diagram }: Props = $props();

	let kit = $derived(kitOf(ship.shipClass));
	let mining = $derived(isMiningShip(ship.shipClass));
	let aside = $derived(minesBesideGuns(ship));
	let guard = $derived(guardOf(ship.shipClass));
	let fitted = $derived(weaponsOn(ship));
	let hardpoints = $derived(
		hardpointsOf(ship.shipClass)
			.map((hardpoint, index) => ({
				...hardpoint,
				index,
				name: mountName(ship, index),
				weapon: fitted.find((mounted) => mounted.index === index)?.weapon ?? null
			}))
			.filter(({ mount }) => !kit || mount !== 'secondary')
	);
	type Mounted = (typeof hardpoints)[number];

	let loaded = $derived({ ...ship, rounds: rounds.map((held) => held?.left ?? null) });
	let supplies = $derived(suppliesOf(loaded));
	let short = $derived(supplies.some(({ left, most }) => supplyLevel(left, most) <= 1));
	let cost = $derived(rearmOf(loaded).cost);

	/** The turrets that can fire either way. */
	let turrets = $derived(
		hardpoints.filter(
			({ mount, weapon }) =>
				!mining && mount !== 'gun' && mount !== 'secondary' && weapon && !weapon.auto
		)
	);
	let allTurrets = $derived.by(() => {
		const [first, ...rest] = turrets.map(modeOf);
		return rest.every((mode) => mode === first) ? first : null;
	});

	/** The choices a hardpoint has. Weapons that fire by themselves can only be held. */
	function modesFor({ mount, weapon }: Mounted): { id: FireMode; label: string }[] {
		if (weapon?.auto)
			return [
				{ id: 'auto', label: 'Auto' },
				{ id: 'hold', label: 'Hold' }
			];
		if (mining)
			return [
				{ id: 'manual', label: 'Use' },
				{ id: 'hold', label: 'Hold' }
			];
		return [
			{ id: 'manual', label: 'Manual' },
			...(mount === 'gun' ? [] : [{ id: 'auto' as const, label: 'Auto' }]),
			{ id: 'hold', label: 'Hold' }
		];
	}

	function modeOf({ index, weapon }: Mounted): FireMode {
		const mode = modes[index] ?? 'manual';
		if (mining && !weapon?.auto && mode === 'auto') return 'manual';
		return weapon?.auto && mode === 'manual' ? 'auto' : mode;
	}

	/** The number key of a secondary, by its hardpoint. */
	const keyOf = (index: number) =>
		hardpoints
			.filter(({ mount }) => mount === 'secondary')
			.findIndex((one) => one.index === index) + 1;

	const round = (value: number) => Math.round(value).toLocaleString('en-US');

	/** Size of the picture of the ship, in CSS pixels. */
	const SIZE = 288;
	let spots = $state.raw<[number, number][]>([]);
	let picked = $state<number | null>(null);
	let list = $state<HTMLUListElement>();

	function picture(canvas: HTMLCanvasElement) {
		void ship;
		const dpr = window.devicePixelRatio || 1;
		canvas.width = canvas.height = Math.round(SIZE * dpr);
		const ctx = canvas.getContext('2d')!;
		ctx.scale(dpr, dpr);
		spots = diagram(ctx, SIZE);
	}

	function find(index: number) {
		picked = index;
		list?.children[index]?.scrollIntoView({ block: 'nearest' });
	}
</script>

{#snippet supply(ammo: AmmoId, left: number, most: number)}
	{@const level = supplyLevel(left, most)}
	{@const text = `${AMMO[ammo].name}: ${SUPPLY_WORDS[level].toLowerCase()}, ${round(left)} of ${round(most)}`}
	<span
		class={[
			'inline-flex items-center gap-1.5',
			level === 0
				? 'text-(--orb-danger)'
				: level === 1
					? 'text-(--orb-warning)'
					: 'text-orb-highlight'
		]}
		title={text}
	>
		<span class="sr-only">{text}</span>
		<AmmoIcon shape={AMMO[ammo].shape} />
		<span class="flex flex-col-reverse gap-0.5" aria-hidden="true">
			{#each [1, 2, 3] as pip (pip)}
				<span class={['h-1 w-2.5 border border-current', pip <= level && 'bg-current']}></span>
			{/each}
		</span>
		{#if level <= 1}
			<span class="text-sm" aria-hidden="true">{SUPPLY_WORDS[level]}</span>
		{/if}
	</span>
{/snippet}

{#snippet number(label: string, value: string, tone = 'text-white')}
	<div>
		<dt class="game-label">{label}</dt>
		<dd class={['game-text m-0 text-xl leading-none tabular-nums', tone]}>{value}</dd>
	</div>
{/snippet}

{#if !hardpoints.length}
	<p class="game-empty min-h-full">This ship has nowhere to put a weapon.</p>
{:else}
	<div class="grid gap-5 lg:h-full lg:grid-cols-[19rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
		<div class="flex flex-col gap-4 lg:overflow-y-auto">
			<div class="game-well relative mx-auto size-72 shrink-0">
				<canvas class="size-full" aria-hidden="true" {@attach picture}></canvas>
				{#each hardpoints as { index, name, mount, weapon } (index)}
					{#if spots[index] && mount !== 'secondary'}
						<button
							class={['game-pin absolute! -translate-1/2', !weapon && 'game-pin-empty']}
							style:left="{spots[index][0]}px"
							style:top="{spots[index][1]}px"
							aria-pressed={index === picked}
							aria-label="Hardpoint {index + 1}: {name ?? 'empty'}"
							onclick={() => find(index)}>{index + 1}</button
						>
					{/if}
				{/each}
			</div>
			{#if turrets.length}
				<section class="m-0 flex flex-col gap-2">
					<h3 class="game-heading m-0">All turrets</h3>
					<Segmented
						label="How every turret fires"
						options={[
							{ id: 'manual', label: 'Manual', title: 'They fire when you do' },
							{
								id: 'auto',
								label: 'Auto',
								title: 'They fire by themselves at missiles and ships fighting you'
							}
						]}
						value={allTurrets}
						onpick={(mode: FireMode) =>
							onmode(
								turrets.map(({ index }) => index),
								mode
							)}
					/>
				</section>
			{/if}
			{#if supplies.length}
				<section class="m-0 flex min-w-0 flex-col gap-2">
					<h3 class="game-heading m-0">Ammunition</h3>
					<div class="flex min-h-9 flex-wrap items-center gap-x-5 gap-y-2">
						{#each supplies as { ammo, left, most } (ammo)}
							{@render supply(ammo, left, most)}
						{/each}
						{#if landed && cost}
							<button
								class="game-btn-secondary game-btn-small"
								disabled={cost > credits}
								onclick={() => onrearm(null)}
							>
								Fill everything · {formatCredits(cost)}
							</button>
						{/if}
					</div>
					<p class={['m-0 text-sm', short ? 'text-(--orb-warning)' : 'text-orb-muted']}>
						{short ? 'Resupply in port before another fight.' : 'Enough for another fight.'}
					</p>
				</section>
			{/if}
		</div>

		<section class="m-0 flex min-w-0 flex-col gap-3 lg:overflow-y-auto lg:pr-2">
			{#if kit}
				<h3 class="game-heading m-0">Keys</h3>
				<AbilityList {kit} />
			{/if}
			<h3 class="game-heading m-0">Hardpoints</h3>
			<ul bind:this={list} class="hardpoints m-0 grid list-none gap-2 p-0">
				{#each hardpoints as hardpoint (hardpoint.index)}
					{@const { index, weapon } = hardpoint}
					{@const ammo = weapon && ammoOf(weapon)}
					{@const held = rounds[index]}
					<li
						class={[
							'game-item m-0 flex flex-col gap-2',
							index === picked && 'game-item-on',
							!weapon && 'opacity-60'
						]}
						onpointerenter={() => (picked = index)}
					>
						<div class="flex items-center gap-3">
							{#if weapon}
								<img
									src={weaponPicture(weapon.id)}
									alt=""
									class="game-well size-14 shrink-0 object-contain"
									draggable="false"
								/>
							{/if}
							<div class="min-w-0 flex-1">
								<div class="game-label">
									{index + 1} · {hardpoint.mount === 'secondary'
										? `Key ${keyOf(index)}`
										: MOUNTS[hardpoint.mount]}
								</div>
								<div class="game-text text-lg leading-tight text-white">
									{hardpoint.name ?? 'Empty'}
								</div>
							</div>
							{#if ammo && held}
								{@render supply(ammo, held.left, held.most)}
							{:else if weapon && drawsPower(weapon)}
								<span class="text-(--game-power)" title="Fires on power">
									<span class="sr-only">Fires on power</span>
									<AmmoIcon shape="power" class="size-5" />
								</span>
							{/if}
						</div>
						{#if weapon?.repairs}
							<div class="text-sm text-orb-highlight">Welds your hull and systems</div>
						{:else if weapon}
							{@const rate = damageRate(weapon)}
							<dl class="m-0 grid grid-cols-3 gap-2">
								{@render number('Range', `${round(rangeOf(weapon))} m`)}
								{@render number('Shield/s', round(rate.shield), 'text-(--game-shield)')}
								{@render number('Hull/s', round(rate.hull), 'text-(--game-hull)')}
							</dl>
						{/if}
						{#if weapon && (hardpoint.mount !== 'secondary' || weapon.auto)}
							<div class="mt-auto">
								<Segmented
									label={`How hardpoint ${index + 1} fires`}
									options={modesFor(hardpoint)}
									value={modeOf(hardpoint)}
									onpick={(mode) => onmode([index], mode)}
								/>
							</div>
						{/if}
					</li>
				{/each}
			</ul>
			<p class="m-0 text-sm text-orb-muted">
				{#if mining}
					{keyName('fire') || 'The button in flight'} turns your tools on and off. Ones on Hold stay off.
					{#if guard}
						The defense turret is built in. It fires by itself at ships fighting you,
						{round(damageRate(guard.weapon).shield)} shield or {round(damageRate(guard.weapon).hull)}
						hull a second, up to {round(rangeOf(guard.weapon))} m away.
					{/if}
				{:else}
					Manual weapons fire when you do. Auto turrets fire by themselves at missiles and at ships
					fighting you, and mining turrets at rocks. Held weapons don't fire at all.
					{#if aside}
						Mining tools on Manual don't fire with your guns. They run while mining mode is on, which
						you turn on and off with its tile in flight.
					{/if}
				{/if}
			</p>
		</section>
	</div>
{/if}

<style>
	.hardpoints {
		grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
	}
</style>
