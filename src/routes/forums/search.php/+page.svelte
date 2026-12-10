<PageMeta
	title="Posts by {name} | Forum Archive"
	description="Posts by {name} in the Clan Orb phpBB forum archive."
	noindex
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import { decodeEntities } from '../entities';
	import {
		boardDate,
		forumUrl,
		plural,
		postUrl,
		profileUrl,
		topicUrl,
		userPostsUrl
	} from '../format';
	import Pagination from '../Pagination.svelte';
	import Username from '../Username.svelte';

	let { data } = $props();
	const r = $derived(data.results);
	const name = $derived(decodeEntities(r.author.name));
	const href = (start: number) => userPostsUrl(r.author.id ?? 0, start);
	const matches = $derived(`Search found ${plural(r.total, 'match', 'matches')}`);
</script>

<h2>{matches}</h2>

{#if r.author.id !== null}
	<p><a class="left" href={profileUrl(r.author.id)}>Return to {name}’s profile</a></p>
{/if}

<div class="topic-actions">
	<Pagination total={r.total} perPage={r.perPage} start={r.start} {href} label={matches} />
</div>

{#each r.posts as post, i (post.id)}
	<div class="search post {i % 2 === 0 ? 'bg2' : 'bg1'}">
		<div class="inner">
			<span class="corners-top"><span></span></span>
			<div class="postbody">
				<h3><a href={postUrl(post.id)}>{decodeEntities(post.subject)}</a></h3>
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				<div class="content">{@html post.html}</div>
			</div>

			<dl class="postprofile">
				<dt class="author">by <Username user={r.author} /></dt>
				<dd>{boardDate(post.time)}</dd>
				<dd>&nbsp;</dd>
				<dd>Forum: <a href={forumUrl(post.forumId)}>{decodeEntities(post.forumName)}</a></dd>
				<dd>Topic: <a href={topicUrl(post.topicId)}>{decodeEntities(post.topicTitle)}</a></dd>
				<dd>Replies: <strong>{post.replies}</strong></dd>
				<dd>Views: <strong>{post.views}</strong></dd>
			</dl>

			<ul class="searchresults">
				<li><a href={postUrl(post.id)} class="right-link">Jump to post</a></li>
			</ul>
			<span class="corners-bottom"><span></span></span>
		</div>
	</div>
	<hr class="divider" />
{:else}
	<div class="panel">
		<div class="inner">
			<span class="corners-top"><span></span></span>
			<strong>No suitable matches were found.</strong>
			<span class="corners-bottom"><span></span></span>
		</div>
	</div>
{/each}

<div class="topic-actions">
	<Pagination total={r.total} perPage={r.perPage} start={r.start} {href} label={matches} />
</div>
