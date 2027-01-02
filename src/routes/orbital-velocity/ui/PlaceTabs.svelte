<script lang="ts" module>
	import { toneClass, type Tone } from './tone';

	export interface PlaceTab<Tab extends string> {
		id: Tab;
		label: string;
		note: string;
		/** There's something here for the pilot. */
		news?: boolean;
		/** Who it's for, if it isn't for every player. */
		tone?: Tone;
	}
</script>

<script lang="ts" generics="Tab extends string">
	import type { Snippet } from 'svelte';

	interface Props {
		tabs: PlaceTab<Tab>[];
		tab: Tab;
		label: string;
		icon: Snippet<[Tab]>;
	}

	let { tabs, tab = $bindable(), label, icon }: Props = $props();

	/** Left and right move between tabs, as they do in a desktop app. */
	function onkeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
		const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
		if (!step) return;
		const buttons = [...event.currentTarget.querySelectorAll('button')];
		const at = buttons.findIndex((button) => button === document.activeElement);
		if (at < 0) return;
		event.preventDefault();
		event.stopPropagation();
		const next = buttons[(at + step + buttons.length) % buttons.length];
		next.focus();
		next.click();
	}
</script>

<div
	class={[
		'grid shrink-0 grid-cols-2 gap-2',
		tabs.length > 5
			? 'sm:max-lg:grid-cols-3 lg:auto-cols-auto lg:grid-flow-col lg:grid-cols-none 2xl:auto-cols-fr'
			: 'md:auto-cols-fr md:grid-flow-col md:grid-cols-none',
		tabs.length === 5 && 'lg:auto-cols-auto'
	]}
	role="tablist"
	tabindex="-1"
	aria-label={label}
	{onkeydown}
>
	{#each tabs as { id, label: name, note, news, tone } (id)}
		<button
			class={['game-tile place-tab max-sm:gap-2! max-sm:px-2!', toneClass(tone)]}
			role="tab"
			aria-selected={tab === id}
			tabindex={tab === id ? 0 : -1}
			onclick={() => (tab = id)}
		>
			{@render icon(id)}
			<span class="min-w-0 flex-1">
				<span
					class={[
						'game-text block truncate leading-tight sm:text-xl',
						tone ? 'text-orb-highlight' : 'text-white'
					]}
				>
					{#if news}<span class="news short" aria-hidden="true"></span>{/if}{name}
				</span>
				<span class={['note block truncate', news ? 'text-white' : 'text-orb-muted']}>
					{#if news}<span class="news" aria-hidden="true"></span>{/if}{note}
				</span>
			</span>
		</button>
	{/each}
</div>

<style>
	.place-tab.game-tile {
		border-left-width: 1px;
		border-bottom: 3px solid var(--orb-border);
		padding-block: 0.25rem;
	}

	.place-tab.game-tile[aria-selected='true'] {
		border-color: var(--orb-border-strong);
		border-bottom-color: var(--game-on);
		background: var(--game-lit-strong);
		color: white;
	}

	.place-tab:global([class*='game-tone-']) {
		--game-accent: var(--orb-highlight);
	}

	.news.short {
		display: none;
	}

	@media (max-width: 39.99rem), (max-height: 57.5rem) {
		.note {
			display: none;
		}

		.place-tab.game-tile > :global(svg) {
			width: 1.5rem;
			height: 1.5rem;
		}

		.news.short {
			display: inline-block;
		}
	}

	.news {
		display: inline-block;
		width: 0.5rem;
		height: 0.5rem;
		margin-right: 0.5rem;
		background: var(--game-on);
	}
</style>
