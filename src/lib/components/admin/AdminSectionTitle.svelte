<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import type { user } from 'svelte-awesome/icons';

	let {
		icon,
		title,
		about,
		danger = false,
		children
	}: { icon: typeof user; title: string; about?: string; danger?: boolean; children?: Snippet } = $props();
</script>

<div>
	<p class="admin-title {danger ? 'text-danger' : ''}" role="heading" aria-level="2">
		<span class="admin-title-icon {danger ? 'text-danger' : ''}" aria-hidden="true"><Icon data={icon} scale={1.1} /></span>
		{title}
	</p>
	{#if about}<p class="admin-about">{about}</p>{/if}
	{#if children}<div class="mt-3 pl-[1.875rem]">{@render children()}</div>{/if}
</div>
