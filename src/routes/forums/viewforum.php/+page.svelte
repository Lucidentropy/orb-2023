<PageMeta
	title="{decodeEntities(data.forum.forum.name)} | Forum Archive"
	description={decodeEntities(data.forum.forum.desc) || 'A forum from the Clan Orb phpBB archive.'}
	noindex
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import { decodeEntities } from '../entities';
	import { forumUrl, plural } from '../format';
	import ForumList from '../ForumList.svelte';
	import Pagination from '../Pagination.svelte';
	import TopicList from '../TopicList.svelte';

	let { data } = $props();
	const f = $derived(data.forum);
	const hasTopics = $derived(f.topics.length > 0 || f.announcements.length > 0);
	const href = (start: number) => forumUrl(f.forum.id, start);
</script>

<h2><a href={forumUrl(f.forum.id)}>{decodeEntities(f.forum.name)}</a></h2>
{#if f.forum.desc}<div class="forum-desc">{decodeEntities(f.forum.desc)}</div>{/if}

{#if f.subforums}
	<ForumList categories={[f.subforums]} />
{/if}

{#if hasTopics}
	<div class="topic-actions" style:margin-top={f.subforums ? '2em' : null}>
		<Pagination total={f.totalTopics} perPage={f.perPage} start={f.start} {href} />
	</div>

	{#if f.announcements.length}
		<TopicList topics={f.announcements} heading="Announcements" announcement />
	{/if}
	{#if f.topics.length}
		<TopicList topics={f.topics} heading="Topics" />
	{/if}

	<div class="topic-actions">
		<Pagination
			total={f.totalTopics}
			perPage={f.perPage}
			start={f.start}
			{href}
			label={plural(f.totalTopics, 'topic', 'topics')}
		/>
	</div>
{:else if !f.subforums}
	<div class="panel">
		<div class="inner">
			<span class="corners-top"><span></span></span>
			<strong>There are no topics or posts in this forum.</strong>
		</div>
	</div>
{/if}

<p></p>
<p><a href="/forums" class="left-box left">Return to Board index</a></p>
