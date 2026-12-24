<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';
	import { page } from '$app/state';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { DASHBOARD_TABS } from '$lib/data/admin/dashboard';
	import { ORBOT_STATES } from '$lib/data/admin/orbot';
	import { canManageAdmin } from '$lib/admin';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	const orbotLabel = $derived(ORBOT_STATES[data.orbotState].label);
	const orbotTone = $derived(
		data.orbotState === 'online'
			? 'text-success'
			: data.orbotState === 'starting' || data.orbotState === 'reconnecting'
				? 'text-warning'
				: 'text-danger'
	);
</script>

<Container>
	<PageHeader title="Admin" effect="radar">
		{#snippet subtitle()}
			Dashboard
			{#if !canManageAdmin()}
				<span class="badge-neutral ml-2 align-middle">Admin Viewer</span>
			{/if}
		{/snippet}
	</PageHeader>

	<nav class="tabs mb-8" aria-label="Dashboard sections">
		{#each DASHBOARD_TABS.filter((tab) => !tab.ownerOnly || data.owner) as tab (tab.href)}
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
				{#if tab.href === '/admin/dashboard/orbot'}
					<span
						class="size-2 rounded-full bg-current {orbotTone}"
						role="img"
						aria-label="Orbot {orbotLabel.toLowerCase()}"
						title="Orbot {orbotLabel.toLowerCase()}"
					></span>
				{/if}
			</a>
		{/each}
	</nav>

	<div class="flex flex-col" data-page-slot="/admin/dashboard">
		{@render children()}
	</div>
</Container>
