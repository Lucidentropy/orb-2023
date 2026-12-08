<script lang="ts">
	import { page } from '$app/state';
	import Container from '$lib/ThemeHandler.svelte';

	let { children } = $props();

	const tabs = [
		{ href: '/account', label: 'Account' },
		{ href: '/account/security', label: 'Security' },
		{ href: '/account/connections', label: 'Connections' }
	];
</script>

<Container>
	<h1>
		Your account
		<p>Signed in as {page.data.account.displayName}</p>
	</h1>

	<div class="mx-auto max-w-2xl">
		<div class="mb-6 flex items-end justify-between gap-4">
			<nav class="tabs flex-1">
				{#each tabs as tab (tab.href)}
					<a href={tab.href} class="tab no-underline" class:active={page.url.pathname === tab.href}>{tab.label}</a>
				{/each}
			</nav>
			<form method="POST" action="/logout">
				<button class="btn-ghost btn-sm">Log out</button>
			</form>
		</div>

		{@render children()}
	</div>
</Container>
