<script lang="ts">
	import type { CodexFound, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexEntry } from '$lib/data/orbitalVelocity/codexTypes';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { sectionIcon } from './codexIcons';
	import CodexShipCard from './CodexShipCard.svelte';
	import CodexThumb from './CodexThumb.svelte';

	interface Props {
		entries: CodexFound[];
		/** The line under each name. The first fact if not given. */
		subtitle?: (entry: CodexEntry, section: string) => string;
		label: string;
		onopen: (page: CodexPage) => void;
	}

	let { entries, subtitle, label, onopen }: Props = $props();

	const pictured = $derived(entries.some(({ entry }) => entry.picture));

	function lineFor(entry: CodexEntry, section: string): string {
		if (entry.secret) return 'Hidden from players';
		const [fact] = entry.facts;
		return subtitle?.(entry, section) ?? (pictured ? fact?.[1] : fact?.join(': ')) ?? '';
	}
</script>

<ul class={['cards m-0 grid list-none gap-2 p-0', !pictured && 'plain']} aria-label={label}>
	{#each entries as { section, entry } (`${section}:${entry.id}`)}
		<li class="m-0">
			{#if section === 'ships' && entry.picture?.kind === 'ship'}
				<CodexShipCard
					ship={SHIPS[entry.picture.id]}
					secret={entry.secret}
					subtitle={subtitle?.(entry, section)}
					onpick={() => onopen({ section, id: entry.id })}
				/>
			{:else}
				<button
					class={['game-tile h-full', pictured ? 'game-card' : 'items-start']}
					onclick={() => onopen({ section, id: entry.id })}
				>
					{#if pictured}
						<CodexThumb picture={entry.picture} icon={sectionIcon(section)} />
					{/if}
					<span class={['min-w-0', !pictured && 'px-2 py-1']}>
						<span class="game-text block leading-tight text-white">{entry.name}</span>
						<span
							class={[
								'block truncate text-sm',
								entry.secret ? 'game-tone-admin text-orb-highlight' : 'text-orb-muted'
							]}
						>
							{lineFor(entry, section)}
						</span>
						{#if !pictured && entry.description}
							<span class="about mt-1 text-base">{entry.description}</span>
						{/if}
					</span>
				</button>
			{/if}
		</li>
	{/each}
</ul>

<style>
	.cards {
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
	}

	.plain {
		grid-template-columns: repeat(auto-fill, minmax(min(19rem, 100%), 1fr));
	}

	.about {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		color: color-mix(in srgb, white 80%, transparent);
	}
</style>
