<script lang="ts">
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { rankWith } from '$lib/data/orbitalVelocity/law';
	import { STANDING_LIMIT, standingName } from '$lib/data/orbitalVelocity/record';
	import { portNamed, tributeOf } from '$lib/data/orbitalVelocity/tribute';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import type { Faction, PilotHoldings } from '$lib/types/orbitalVelocity';

	interface Props {
		holdings: PilotHoldings;
		/** Lets a port off paying tribute. */
		onrelease: (port: string) => void;
	}

	let { holdings, onrelease }: Props = $props();

	/** Blocks on each side of the middle. */
	const SIDE = 10;

	let paying = $derived(holdings.dominated.flatMap((id) => portNamed(id) ?? []));
	let standings = $derived(
		Object.values(FACTIONS)
			.map((faction) => ({
				faction,
				level: Math.round(holdings.standing[faction.id] ?? 0)
			}))
			.sort((a, b) => b.level - a.level)
	);

	/** What a faction does about how it feels, or null while it leaves the pilot be. */
	function treatment({ id, law }: Faction, level: number): string | null {
		if (level <= law.hunted) return 'Sends ships after you';
		if (level <= law.hostile) return 'Turns you away and opens fire';
		return rankWith(holdings.standing, id)?.name ?? null;
	}

	/** The color of a block, counted from the middle: below nothing to the left, above it to the right. */
	function toneOf(at: number, level: number): string | undefined {
		const reach = (level / STANDING_LIMIT) * SIDE;
		if (at < 0) return reach < at + 0.5 ? 'var(--orb-danger)' : undefined;
		return reach >= at + 0.5 ? 'var(--orb-highlight)' : undefined;
	}
</script>

<div class="flex flex-col gap-5">
	<ul class="factions m-0 grid list-none gap-2 p-0">
		{#each standings as { faction, level } (faction.id)}
			{@const what = treatment(faction, level)}
			{@const hostile = level <= faction.law.hostile}
			<li class="game-item m-0 flex flex-col gap-2" style:--tint={toHex(faction.color)}>
				<div class="flex items-center gap-3">
					<span class="emblem game-text" aria-hidden="true"><span>{faction.name[0]}</span></span>
					<div class="min-w-0 flex-1">
						<div class="game-text text-lg leading-tight text-white">{faction.name}</div>
						<div class="text-sm text-orb-muted">{faction.kind}</div>
					</div>
					<div class="text-right">
						<div
							class={[
								'game-text text-2xl leading-none tabular-nums',
								hostile ? 'text-(--orb-danger)' : 'text-white'
							]}
						>
							{level > 0 ? '+' : ''}{level}
						</div>
						<div class="game-label">{standingName(level)}</div>
					</div>
				</div>
				<div class="scale" aria-hidden="true">
					{#each { length: SIDE * 2 }, at (at)}
						<i class={at === SIDE ? 'middle' : ''} style:background={toneOf(at - SIDE, level)}></i>
					{/each}
				</div>
				{#if what}
					<div class={['text-sm', hostile ? 'text-(--orb-danger)' : 'text-orb-highlight']}>
						{what}
					</div>
				{/if}
			</li>
		{/each}
	</ul>
	<p class="m-0 text-sm text-orb-muted">
		Attacking a faction’s ships lowers your standing with it and its allies, and raises it a little
		with its enemies.
	</p>
	{#if paying.length}
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Stations that pay you tribute</h3>
			<ul class="factions m-0 grid list-none gap-2 p-0">
				{#each paying as port (port.id)}
					<li class="game-item m-0 flex items-center gap-3">
						<div class="min-w-0 flex-1">
							<div class="game-text text-white">{port.name}</div>
							<div class="text-sm text-(--game-tribute) tabular-nums">
								{formatCredits(tributeOf(port))} a day
							</div>
						</div>
						<button class="game-btn-secondary game-btn-small" onclick={() => onrelease(port.id)}>
							Let it go
						</button>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

<style>
	.factions {
		grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
	}

	.emblem {
		display: grid;
		width: 2rem;
		height: 2rem;
		flex-shrink: 0;
		place-items: center;
		margin: 0.375rem;
		border: 1px solid white;
		background: color-mix(in srgb, var(--tint) 70%, black);
		color: white;
		rotate: 45deg;
		text-shadow: 0 0 0.25rem black;
	}

	.emblem > span {
		rotate: -45deg;
	}

	.scale {
		display: grid;
		height: 0.625rem;
		grid-auto-columns: minmax(0, 1fr);
		grid-auto-flow: column;
		gap: 2px;
	}

	.scale > i {
		background: var(--orb-border-faint);
	}

	.scale > .middle {
		box-shadow: -2px 0 white;
	}
</style>
