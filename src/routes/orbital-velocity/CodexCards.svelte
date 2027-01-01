<script lang="ts">
	import type { CodexFound, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexEntry } from '$lib/data/orbitalVelocity/codexTypes';
	import { objectPicture } from '$lib/data/orbitalVelocity/pictures';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { sectionIcon } from './codexIcons';
	import CodexCard from './CodexCard.svelte';
	import CodexShipCard from './CodexShipCard.svelte';
	import ObjectCard from './ui/ObjectCard.svelte';

	const WORLDS = ['Planet', 'Star', 'Moon'];

	interface Props {
		entries: CodexFound[];
		/** The line under each name. The first fact if not given. */
		subtitle?: (entry: CodexEntry, section: string) => string;
		label: string;
		/** Puts ships in frames, close together, for a page that lays them out as a table. */
		framed?: boolean;
		onopen: (page: CodexPage) => void;
	}

	let { entries, subtitle, label, framed = false, onopen }: Props = $props();

	const pictured = $derived(entries.some(({ entry }) => entry.picture));

	/** What a place is in its own system, such as a moon that looks like any other rocky world. */
	function typeFor(entry: CodexEntry, section: string): string | undefined {
		if (section !== 'places') return undefined;
		const kind = entry.facts.find(([label]) => label === 'Kind')?.[1];
		return kind && WORLDS.includes(kind) ? kind : undefined;
	}

	function lineFor(entry: CodexEntry, section: string): string {
		if (entry.secret) return 'Hidden from players';
		const [fact] = entry.facts;
		return (
			subtitle?.(entry, section) ??
			entry.line?.text ??
			(pictured ? fact?.[1] : fact?.join(': ')) ??
			''
		);
	}
</script>

{#snippet line(entry: CodexEntry, section: string)}
	<span
		class={['line', entry.secret && 'game-tone-admin text-orb-highlight']}
		style:color={entry.secret || subtitle ? undefined : entry.line?.tone}
	>
		{lineFor(entry, section)}
	</span>
{/snippet}

<ul
	class={[
		'cards m-0 grid list-none p-0',
		framed ? 'gap-2' : 'gap-x-3 gap-y-5',
		!pictured && 'plain',
		pictured && !framed && 'items-start'
	]}
	aria-label={label}
>
	{#each entries as { section, entry } (`${section}:${entry.id}`)}
		{@const onpick = () => onopen({ section, id: entry.id })}
		<li class="m-0">
			{#if section === 'ships' && entry.picture?.kind === 'ship'}
				<CodexShipCard
					ship={SHIPS[entry.picture.id]}
					secret={entry.secret}
					subtitle={subtitle?.(entry, section)}
					frameless={!framed}
					{onpick}
				/>
			{:else if entry.picture?.kind === 'place' && objectPicture(entry.picture.tile)}
				<ObjectCard
					tile={entry.picture.tile}
					type={typeFor(entry, section)}
					name={entry.name}
					secret={entry.secret}
					{onpick}
				>
					{#snippet note()}{@render line(entry, section)}{/snippet}
				</ObjectCard>
			{:else if pictured}
				<CodexCard {entry} icon={sectionIcon(section)} {onpick}>
					{#snippet note()}{@render line(entry, section)}{/snippet}
				</CodexCard>
			{:else}
				<button class="game-tile words" onclick={onpick}>
					<span class="min-w-0">
						<span class="name block text-white">{entry.name}</span>
						<span class="note block truncate text-orb-muted">{@render line(entry, section)}</span>
						{#if entry.description}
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
		grid-template-columns: repeat(auto-fill, minmax(min(10.5rem, 50% - 0.375rem), 1fr));
	}

	.plain {
		grid-template-columns: repeat(auto-fill, minmax(min(19rem, 100%), 1fr));
	}

	.words.words.words.words {
		--game-fill: var(--game-lit);
		height: 100%;
		align-items: flex-start;
		border-color: transparent !important;
		background: none !important;
	}

	.words.words.words.words:focus-visible {
		outline: 1px solid var(--orb-highlight);
	}

	/* The same letters as on the cards with pictures. */
	.name {
		font-family: 'Saira Extra Condensed', var(--font-display);
		font-size: 1.5rem;
		font-weight: 700;
		letter-spacing: 0.02em;
		line-height: 1.1;
	}

	.note {
		font-family: 'Rajdhani', var(--font-display);
		font-size: 1.125rem;
		font-weight: 600;
		line-height: 1.25;
	}

	.line,
	.about {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		white-space: normal;
	}

	.about {
		color: color-mix(in srgb, white 80%, transparent);
	}
</style>
