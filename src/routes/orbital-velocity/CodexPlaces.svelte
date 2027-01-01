<script lang="ts">
	import type { CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexEntry, CodexSection } from '$lib/data/orbitalVelocity/codexTypes';
	import { isBlackHole, isSun } from '$lib/data/orbitalVelocity/phenomena';
	import { objectPicture } from '$lib/data/orbitalVelocity/pictures';
	import { sectionIcon } from './codexIcons';
	import CodexThumb from './CodexThumb.svelte';

	/** Width of a picture, in rem. The largest thing on a line gets the most. */
	const SIZES = { main: 9.5, least: 2.75, most: 6 };

	interface Props {
		section: CodexSection;
		onopen: (page: CodexPage) => void;
	}

	let { section, onopen }: Props = $props();

	const roomOf = ({ picture }: CodexEntry) => (picture?.kind === 'place' ? picture.width : 0);

	function isMain({ picture }: CodexEntry): boolean {
		if (picture?.kind !== 'place' || !('kind' in picture.object)) return false;
		return isSun(picture.object) || isBlackHole(picture.object);
	}

	/** Each system's largest star or black hole, and then the rest in the order they're in. */
	const systems = $derived.by(() => {
		const found = new Map<string, CodexEntry[]>();
		for (const entry of section.entries) {
			const group = entry.group ?? '';
			found.set(group, [...(found.get(group) ?? []), entry]);
		}
		return [...found].map(([name, entries]) => {
			const main = entries.filter(isMain).toSorted((a, b) => roomOf(b) - roomOf(a))[0];
			const rest = entries.filter((entry) => entry !== main);
			const largest = Math.max(1, ...rest.map(roomOf));
			const sized = rest.map((entry) => ({
				entry,
				size: SIZES.least + (SIZES.most - SIZES.least) * Math.sqrt(roomOf(entry) / largest)
			}));
			return {
				name,
				places: [...(main ? [{ entry: main, size: SIZES.main }] : []), ...sized]
			};
		});
	});
</script>

<div class="flex flex-col gap-5">
	{#each section.intro ?? [section.about] as line, at (at)}
		<p class="m-0 max-w-4xl text-lg text-orb-muted">{line}</p>
	{/each}
	{#each systems as { name, places } (name)}
		<section class="m-0 flex flex-col gap-3">
			{#if name}
				<h3 class="game-heading m-0">{name}</h3>
			{/if}
			<div class="scroll">
				<ul class="line m-0 list-none p-0" aria-label={name || section.title}>
					{#each places as { entry, size } (entry.id)}
						{@const source =
							entry.picture?.kind === 'place' ? objectPicture(entry.picture.tile) : undefined}
						<li class={['m-0', size === SIZES.main && 'main']}>
							<button class="place" onclick={() => onopen({ section: section.id, id: entry.id })}>
								<span class="picture">
									{#if source}
										<img
											src={source}
											alt=""
											loading="lazy"
											draggable="false"
											style:width="{size}rem"
										/>
									{:else}
										<span class="w-16">
											<CodexThumb picture={entry.picture} icon={sectionIcon(section.id)} />
										</span>
									{/if}
								</span>
								<span class="name">{entry.name}</span>
								{#if entry.secret}
									<span class="game-tone-admin text-sm text-orb-highlight">Hidden from players</span
									>
								{:else}
									<span class="text-sm text-orb-muted">{entry.facts[0]?.[1]}</span>
								{/if}
							</button>
						</li>
					{/each}
				</ul>
			</div>
		</section>
	{:else}
		<p class="game-empty">Nothing here yet.</p>
	{/each}
	{#if section.unseen}
		<p class="m-0 text-orb-subtle">
			{section.unseen.toLocaleString('en-US')} more you haven’t come across yet.
		</p>
	{/if}
</div>

<style>
	.scroll {
		overflow-x: auto;
		overflow-y: hidden;
	}

	.line {
		position: relative;
		display: flex;
		align-items: flex-start;
		width: max-content;
		min-width: 100%;
		padding: 0.25rem 0;
	}

	.line::before {
		content: '';
		position: absolute;
		top: 5.25rem;
		right: 0;
		left: 4.75rem;
		height: 1px;
		background: linear-gradient(
			90deg,
			var(--orb-border-strong),
			var(--orb-border) 70%,
			transparent
		);
	}

	li {
		flex: 0 1 8.5rem;
		min-width: 5.75rem;
	}

	li.main {
		flex: 0 0 11.5rem;
	}

	.place {
		position: relative;
		display: flex;
		width: 100%;
		min-height: 0;
		flex-direction: column;
		align-items: center;
		padding: 0;
		border: 0;
		background: none;
		letter-spacing: normal;
		text-align: center;
		text-transform: none;
	}

	.place:focus-visible {
		outline: 1px solid var(--orb-highlight);
		outline-offset: -1px;
	}

	.picture {
		display: flex;
		height: 10rem;
		align-items: center;
		justify-content: center;
	}

	.picture img {
		max-width: none;
		transition: transform 0.15s ease;
	}

	.place:is(:hover, :focus-visible) img {
		transform: scale(1.08);
	}

	.name {
		color: white;
		font-family: 'Saira Extra Condensed', var(--font-display);
		font-size: 1.3125rem;
		font-weight: 700;
		line-height: 1.1;
		text-wrap: balance;
	}

	li:not(.main) .name {
		margin-top: -1.25rem;
	}

	.place:is(:hover, :focus-visible) .name {
		color: var(--orb-highlight);
	}

	@media (prefers-reduced-motion: reduce) {
		.picture img {
			transition: none;
		}

		.place:is(:hover, :focus-visible) img {
			transform: none;
		}
	}
</style>
