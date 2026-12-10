<PageMeta
	title="Forum Archive"
	description="Read-only archive of the Clan Orb phpBB forums, with posts from 2001 to 2013."
	noindex
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import { FORUM_BASE } from '$lib/data/forums/board';
	import { boardDate } from './format';
	import ForumList from './ForumList.svelte';
	import Username from './Username.svelte';

	let { data } = $props();
	const stats = $derived(data.board.stats);
</script>

<p class="archive-note">Read only copy of the Legacy Orb PHPBB Boards, active from 2001 to 2013.</p>

<ForumList categories={data.board.categories} />

<h3>Who is online</h3>
<p>
	Most users ever online was <strong>{stats.recordUsers}</strong> on {boardDate(stats.recordDate)}
	<br />
	{#if data.showHidden}
		<a href={FORUM_BASE} class="hidden-groups">Hide Hidden Groups</a>
	{:else}
		<a href="{FORUM_BASE}?show=hidden" class="hidden-groups">Show Hidden Groups</a>
	{/if}
</p>

<h3>Statistics</h3>
<p>
	Total posts <strong>{stats.posts}</strong> &bull; Total topics <strong>{stats.topics}</strong>
	&bull; Total members <strong>{stats.users}</strong> &bull; Our newest member
	<strong><Username user={stats.newest} /></strong>
</p>
