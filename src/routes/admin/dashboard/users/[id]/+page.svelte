<PageMeta title="{data.account.displayName} · Users" description="Admin view of one account." noindex />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import UserDetail from './UserDetail.svelte';

	let { data, form } = $props();
</script>

<UserDetail account={data.account} activity={data.activity} currentSessionId={data.currentSessionId} {form} />
