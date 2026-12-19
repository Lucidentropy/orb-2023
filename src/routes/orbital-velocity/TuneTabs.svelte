<script lang="ts" generics="Tab extends string">
	interface Props {
		/** Each tab's ID and label. */
		tabs: readonly (readonly [Tab, string])[];
		tab: Tab;
	}

	let { tabs, tab = $bindable() }: Props = $props();
</script>

<div class="tabs sticky top-0 z-10 shrink-0 bg-bg-deep" role="tablist" aria-label="What to edit">
	{#each tabs as [id, label] (id)}
		<button
			class="tab"
			class:active={tab === id}
			role="tab"
			aria-selected={tab === id}
			onclick={() => (tab = id)}>{label}</button
		>
	{/each}
</div>
