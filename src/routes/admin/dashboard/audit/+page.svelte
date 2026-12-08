<PageMeta title="Audit log" description="Admin actions and sign-in events on the site." noindex />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import AuditLog from './AuditLog.svelte';

	let { data } = $props();
</script>

<AuditLog {data} />
