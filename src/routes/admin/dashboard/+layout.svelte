<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import { DASHBOARD_TABS } from '$lib/data/admin/dashboard';

	let { children }: { children: Snippet } = $props();
</script>

<Container>
	<h1>
		Admin
		<p>Dashboard</p>
	</h1>

	<nav class="tabs mb-8" aria-label="Dashboard sections">
		{#each DASHBOARD_TABS as tab (tab.href)}
			{@const active = page.url.pathname.startsWith(tab.href)}
			<a
				href={tab.href}
				class="tab inline-flex items-center gap-2 no-underline"
				class:active
				aria-current={active ? 'page' : undefined}
				data-sveltekit-noscroll
			>
				<Icon data={tab.icon} aria-hidden="true" />
				{tab.label}
			</a>
		{/each}
	</nav>

	<div class="flex flex-col" data-page-slot="/admin/dashboard">
		{@render children()}
	</div>
</Container>
