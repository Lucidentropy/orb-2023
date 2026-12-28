<PageMeta title="{data.account.displayName} · Users" description="Admin view of one account." noindex />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import UserDetail from './UserDetail.svelte';

	let { data, form } = $props();
</script>

<UserDetail account={data.account} activity={data.activity} pilotCopies={data.pilotCopies} currentSessionId={data.currentSessionId} {form} />
