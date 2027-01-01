<script lang="ts" generics="Tab extends string">
	interface Props {
		/** Each tab's ID and label, and a number to show beside it if there is one. */
		tabs: readonly (readonly [Tab, string, number?])[];
		/** Null when none of them is showing, such as during a search. */
		tab: Tab | null;
		/** Tabs with something in them to look at, which are yellow. */
		alerts?: readonly Tab[];
		label?: string;
		/** Larger, in boxes, for the main parts of a window. */
		large?: boolean;
		/** Stays at the top of whatever scrolls. */
		sticky?: boolean;
		onpick?: (tab: Tab) => void;
	}

	let {
		tabs,
		tab = $bindable(),
		alerts = [],
		label = 'What to edit',
		large = false,
		sticky = true,
		onpick
	}: Props = $props();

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
		'game-tabs shrink-0',
		large && 'game-tabs-large',
		sticky && 'sticky top-0 z-10 bg-bg-deep'
	]}
	role="tablist"
	tabindex="-1"
	aria-label={label}
	{onkeydown}
>
	{#each tabs as [id, name, count] (id)}
		<button
			class={['game-tab', alerts.includes(id) && 'text-(--orb-warning)!']}
			role="tab"
			aria-selected={tab === id}
			tabindex={tab === id || (tab === null && id === tabs[0][0]) ? 0 : -1}
			onclick={() => {
				tab = id;
				onpick?.(id);
			}}
		>
			{#if alerts.includes(id)}
				<span class="sr-only">Something to look at:</span>
			{/if}
			{name}
			{#if count !== undefined}<span class="game-tab-count">{count}</span>{/if}
		</button>
	{/each}
</div>
