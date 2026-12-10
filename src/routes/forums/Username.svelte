<script lang="ts">
	import type { ForumUserRef } from '$lib/types/forums';
	import { profileUrl } from './format';
	import { decodeEntities } from './entities';

	let { user }: { user: ForumUserRef } = $props();
</script>

{#if user.id === null}{decodeEntities(user.name)}{:else if user.colour}<a
		href={profileUrl(user.id)}
		style:color={user.colour}
		class="username-coloured">{decodeEntities(user.name)}</a
	>{:else}<a href={profileUrl(user.id)}>{decodeEntities(user.name)}</a>{/if}
