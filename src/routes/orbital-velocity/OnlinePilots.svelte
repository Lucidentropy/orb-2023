<script lang="ts">
	import { helmetOf } from '$lib/data/orbitalVelocity/helmets';
	import { PORT_SPOTS } from '$lib/data/orbitalVelocity/portSpots';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { findSystem } from '$lib/data/orbitalVelocity/systems';
	import { titled } from '$lib/data/orbitalVelocity/titles';
	import type { OnlinePilot } from '$lib/types/orbitalVelocity';
	import GameWindow from './ui/GameWindow.svelte';
	import HelmetView from './ui/HelmetView.svelte';

	interface Props {
		/** Everyone playing, or null until the server has said. */
		pilots: OnlinePilot[] | null;
		myId: string;
		connected: boolean;
		onclose: () => void;
	}

	let { pilots, myId, connected, onclose }: Props = $props();

	const sorted = $derived(
		(pilots ?? []).toSorted(
			(a, b) => Number(b.id === myId) - Number(a.id === myId) || a.name.localeCompare(b.name)
		)
	);

	function whereIs({ at, sandbox }: OnlinePilot): { place: string; doing: string } {
		if (sandbox) return { place: 'Playing in the sandbox', doing: '' };
		if (!at) return { place: 'Joining', doing: '' };
		const system = findSystem(at.system);
		if (!system) return { place: 'In hyperspace', doing: '' };
		const port = system.objects.find(({ id }) => id === at.landed);
		if (port) {
			const doing = `${port.kind === 'station' ? 'Docked at' : 'Landed on'} ${port.name}`;
			return { place: system.name, doing };
		}
		return { place: system.name, doing: at.jumping ? 'Jumping' : 'Flying' };
	}
</script>

<GameWindow
	title="Pilots online"
	size="small"
	kicker={connected && pilots ? `${pilots.length} playing` : undefined}
	{onclose}
>
	{#if !connected}
		<p class="m-0 text-orb-muted">Not connected to the server</p>
	{:else if !pilots}
		<p class="m-0 text-orb-muted">Checking who’s online…</p>
	{:else}
		<table class="w-full border-collapse text-left">
			<thead>
				<tr class="border-b border-border-faint text-sm text-orb-subtle">
					<th class="py-1 pr-3 font-normal">Pilot</th>
					<th class="py-1 pr-3 font-normal">Ship</th>
					<th class="py-1 font-normal">Where</th>
				</tr>
			</thead>
			<tbody>
				{#each sorted as pilot (pilot.id)}
					{@const { place, doing } = whereIs(pilot)}
					<tr class="border-b border-border-faint align-middle">
						<td class="py-2 pr-3">
							<div class="flex items-center gap-3">
								<HelmetView helmet={helmetOf(pilot.helmet, pilot.name)} class="size-16 shrink-0" />
								<span class="wrap-anywhere">
									<span class="game-text text-white">{titled(pilot.name, pilot.title)}</span>
									{#if pilot.id === myId}
										<span class="text-sm text-orb-subtle">(you)</span>
									{/if}
								</span>
							</div>
						</td>
						<td class="py-2 pr-3 text-orb-highlight">
							{pilot.at ? SHIPS[pilot.at.shipClass].name : ''}
						</td>
						<td class="py-2">
							<div class="text-orb-highlight">{place}</div>
							{#if doing}
								<div class="text-sm text-orb-muted">{doing}</div>
							{/if}
							{#if pilot.spot && !pilot.sandbox}
								<div class="text-sm text-orb-muted">{PORT_SPOTS[pilot.spot]}</div>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	{/if}
</GameWindow>
