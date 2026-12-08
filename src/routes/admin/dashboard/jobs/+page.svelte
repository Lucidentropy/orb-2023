<PageMeta title="Jobs" description="Scheduled jobs, when they last ran and how it went." noindex />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import JobsPanel from './JobsPanel.svelte';

	let { data, form } = $props();
</script>

<JobsPanel jobs={data.jobs} {form} />
