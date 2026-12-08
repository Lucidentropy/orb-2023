<PageMeta title="Connections" description="Accounts linked to your Clan Orb account." noindex />

<script lang="ts">
	import { enhance } from '$app/forms';
	import PageMeta from '$lib/components/PageMeta.svelte';

	let { data, form } = $props();

	const discord = $derived(data.linked.find((a) => a.provider === 'discord'));
</script>

<div class="space-y-4">
	<h2>Connections</h2>

	{#if form?.message ?? data.error}
		<div class="alert-danger" role="alert">{form?.message ?? data.error}</div>
	{:else if form?.unlinked}
		<div class="alert-success" role="status">Discord is unlinked.</div>
	{:else if data.justLinked === 'discord'}
		<div class="alert-success" role="status">Discord is linked. You can sign in with it now.</div>
	{/if}

	<div class="orb-card flex flex-wrap items-center justify-between gap-3 p-4">
		<div class="flex items-center gap-3">
			<img src="/images/discord.svg" alt="" class="size-6" />
			<div>
				<div class="text-white">Discord</div>
				<div class="text-sm text-orb-subtle">
					{discord ? `Linked as ${discord.username ?? 'unknown'}` : 'Not linked'}
				</div>
			</div>
		</div>
		{#if discord}
			<form method="POST" action="?/unlink" use:enhance>
				<button class="btn-ghost btn-sm">Unlink</button>
			</form>
		{:else if data.discordEnabled}
			<a href="/auth/discord" class="btn btn-secondary btn-sm no-underline" data-sveltekit-reload>Link Discord</a>
		{:else}
			<span class="text-sm text-orb-subtle">Discord sign-in isn't set up on this server</span>
		{/if}
	</div>

	<div class="orb-card flex items-center justify-between gap-3 p-4 opacity-60">
		<div>
			<div class="text-white">Battle.net</div>
			<div class="text-sm text-orb-subtle">Coming later</div>
		</div>
	</div>
</div>
