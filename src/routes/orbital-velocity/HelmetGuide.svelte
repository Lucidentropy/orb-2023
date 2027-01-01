<script lang="ts">
	import { ACHIEVEMENTS, MILESTONES } from '$lib/data/orbitalVelocity/deeds';
	import {
		FOUND_HELMETS,
		HELMETS,
		OPEN_HELMETS,
		RESERVED_HELMETS
	} from '$lib/data/orbitalVelocity/helmets';
	import { helmetPicture } from '$lib/data/orbitalVelocity/pictures';
	import type { Deed, HelmetId } from '$lib/types/orbitalVelocity';
	import GameWindow from './ui/GameWindow.svelte';

	interface Props {
		onclose: () => void;
	}

	let { onclose }: Props = $props();

	interface Entry {
		id: HelmetId;
		deed?: Deed;
	}

	const earnedBy = (deeds: Deed[]): Entry[] =>
		deeds.flatMap((deed) => (deed.helmet ? [{ id: deed.helmet, deed }] : []));

	const groups: [title: string, note: string, entries: Entry[]][] = [
		['From the start', 'Anyone can wear these.', OPEN_HELMETS.map((id) => ({ id }))],
		['Achievements', 'These are hard to pull off.', earnedBy(ACHIEVEMENTS)],
		['Milestones', 'You get these as you play.', earnedBy(MILESTONES)],
		[
			'Found by luck',
			'You can’t earn these. You have to come across them.',
			FOUND_HELMETS.map((id) => ({ id }))
		],
		[
			'One of a kind',
			'You can’t wear these, but you might meet someone who does.',
			RESERVED_HELMETS.map((id) => ({ id }))
		]
	];
</script>

<GameWindow title="Helmets" {onclose}>
	{#each groups as [title, note, entries] (title)}
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">{title}, {entries.length}</h3>
			<p class="m-0 text-sm text-orb-muted">{note}</p>
			<ul class="m-0 grid list-none gap-2 p-0 md:grid-cols-2">
				{#each entries as { id, deed } (id)}
					{@const { name, about, found } = HELMETS[id]}
					<li class="game-item m-0 flex items-center gap-3">
						<img
							class="block size-32 shrink-0 [image-rendering:pixelated]"
							src={helmetPicture(id)}
							alt=""
							loading="lazy"
							draggable="false"
						/>
						<div class="flex min-w-0 flex-1 flex-col gap-1 leading-tight">
							<div class="text-lg leading-tight text-white">{name}</div>
							<div class="text-sm text-orb-muted">{about}</div>
							{#if deed}
								<div class="text-white">
									{deed.name ? `${deed.name}: ${deed.how}` : deed.how}
								</div>
							{:else if found}
								<div class="text-white">{found}</div>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</GameWindow>
