<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { shipPicture } from '$lib/data/orbitalVelocity/pictures';
	import { LICENSES, shipLicenses, shipPrice } from '$lib/data/orbitalVelocity/prices';
	import { SHIP_PATHS, type PathFact } from '$lib/data/orbitalVelocity/shipPaths';
	import { isStartingShip, SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { ShipClass } from '$lib/types/orbitalVelocity';
	import TuneTabs from './ui/TuneTabs.svelte';

	const TABS = SHIP_PATHS.map(({ id, name }) => [id, name] as const);
	let tab = $state<string | null>(SHIP_PATHS[0].id);
	let path = $derived(SHIP_PATHS.find(({ id }) => id === tab) ?? SHIP_PATHS[0]);

	const count = (value: number, noun: string) =>
		`${value.toLocaleString('en-US')} ${noun}${value === 1 ? '' : 's'}`;

	const FACTS: Record<PathFact, (ship: ShipClass) => string> = {
		cargo: ({ specs }) => `${specs.cargo.toLocaleString('en-US')} t cargo`,
		passengers: ({ specs }) => count(specs.passengers, 'seat'),
		jumps: ({ specs }) => count(specs.fuel, 'jump'),
		speed: ({ stats }) => `Speed ${stats.maxSpeed}`,
		guns: ({ specs }) =>
			[count(specs.guns, 'gun'), specs.turrets && count(specs.turrets, 'turret')]
				.filter(Boolean)
				.join(', '),
		armor: ({ specs }) =>
			`Shield ${specs.shield.toLocaleString('en-US')}, hull ${specs.health.toLocaleString('en-US')}`
	};

	function licenseOf(ship: ShipClass): string | null {
		const [license] = shipLicenses(ship);
		return license ? LICENSES[license].name : null;
	}
</script>

<div class="flex flex-col gap-3">
	<TuneTabs tabs={TABS} bind:tab label="Paths" sticky={false} />
	<p class="m-0">{path.about}</p>
	{#key path.id}
		<ol class="m-0 flex list-none flex-col gap-2 p-0">
			{#each path.ships as [id, why], at (id)}
				{@const ship = SHIPS[id]}
				{@const license = licenseOf(ship)}
				<li class="game-item m-0 flex items-center gap-3">
					<span class="game-text w-4 shrink-0 text-xl leading-tight" aria-hidden="true"
						>{at + 1}</span
					>
					<img
						class="block size-22 shrink-0 max-sm:size-16"
						src={shipPicture(id)}
						alt=""
						loading="lazy"
						draggable="false"
					/>
					<div class="flex min-w-0 flex-1 flex-col gap-1">
						<div class="flex flex-wrap items-baseline justify-between gap-x-4">
							<span class="game-text text-lg leading-tight text-white">{ship.name}</span>
							<span class="text-white tabular-nums">
								{isStartingShip(id) ? 'You may start with it' : formatCredits(shipPrice(id))}
							</span>
						</div>
						<span>{why}</span>
						<span class="text-sm text-orb-muted">
							{path.facts.map((fact) => FACTS[fact](ship)).join(' · ')}{license
								? ` · Needs the ${license.toLowerCase()}`
								: ''}
						</span>
					</div>
				</li>
			{/each}
		</ol>
	{/key}
	<p class="m-0">{path.after}</p>
</div>
