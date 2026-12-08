<PageMeta title="Users" description="Accounts on the site, their sign-in methods and roles." noindex />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Users from './Users.svelte';

	let { data, form } = $props();
</script>

<Users {data} {form} />
