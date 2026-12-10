<PageMeta
	title="{decodeEntities(t.topic.title)} | Forum Archive"
	description="A topic from the Clan Orb phpBB archive, in {decodeEntities(t.topic.forumName)}."
	type="article"
	noindex
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import { decodeEntities } from '../entities';
	import {
		boardDate,
		CRUMB_SEP,
		fileSize,
		forumUrl,
		plural,
		profileUrl,
		topicUrl
	} from '../format';
	import Pagination from '../Pagination.svelte';
	import Username from '../Username.svelte';
	import PollBox from './PollBox.svelte';

	let { data } = $props();
	const t = $derived(data.topic);
	const href = (start: number) => topicUrl(t.topic.id, start);
</script>

<div class="topic-headerinfo">
	<h2>{decodeEntities(t.topic.title)}</h2>
	<a href="/forums">Forum Index</a>{#each t.crumbs as crumb (crumb.id)}{CRUMB_SEP}<a
			href={forumUrl(crumb.id)}>{decodeEntities(crumb.name)}</a
		>{/each}
</div>

<div class="topic-actions">
	<Pagination
		total={t.totalPosts}
		perPage={t.perPage}
		start={t.start}
		{href}
		label={plural(t.totalPosts, 'post', 'posts')}
	/>
</div>
<div class="clear"></div>

{#if t.poll}
	<PollBox poll={t.poll} />
{/if}

{#each t.posts as post, i (post.id)}
	<div id="p{post.id}" class="post {i % 2 === 0 ? 'bg2' : 'bg1'}">
		<div class="inner">
			<div class="postbody">
				<p class="author">{boardDate(post.time)}</p>
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				<div class="content">{@html post.html}</div>

				{#if post.attachments.length}
					<dl class="attachbox">
						<dt>Attachments</dt>
						{#each post.attachments as file (file.url)}
							<dd>
								{#if file.isImage}
									<dl class="file">
										<dt class="attach-image">
											<img src={file.url} class="postimage" alt={file.name} />
										</dt>
										{#if file.comment}<dd>{decodeEntities(file.comment)}</dd>{/if}
										<dd>
											{file.name} ({fileSize(file.size)}) Viewed {plural(
												file.downloads,
												'time',
												'times'
											)}
										</dd>
									</dl>
								{:else}
									<dl class="file">
										<dt><a class="postlink" href={file.url}>{file.name}</a></dt>
										{#if file.comment}<dd>{decodeEntities(file.comment)}</dd>{/if}
										<dd>
											({fileSize(file.size)}) Downloaded {plural(file.downloads, 'time', 'times')}
										</dd>
									</dl>
								{/if}
							</dd>
						{/each}
					</dl>
				{/if}

				{#if post.edited}
					<div class="notice">
						Last edited by <Username user={post.edited.user} /> on {boardDate(post.edited.time)},
						edited {plural(post.edited.count, 'time', 'times')} in total.
						{#if post.edited.reason}<br /><strong>Reason:</strong>
							<em>{decodeEntities(post.edited.reason)}</em>{/if}
					</div>
				{/if}

				{#if post.signature}
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					<div id="sig{post.id}" class="signature">{@html post.signature}</div>
				{/if}
			</div>

			<dl class="postprofile" id="profile{post.id}">
				<dt>
					{#if post.author.id === null}<strong><Username user={post.author} /></strong
						>{:else}<Username user={post.author} />{/if}
					<div class="cl"></div>
					{#if post.author.avatar && post.author.id !== null}
						<a href={profileUrl(post.author.id)}
							><img
								src={post.author.avatar.url}
								width={post.author.avatar.width || undefined}
								height={post.author.avatar.height || undefined}
								alt="User avatar"
								loading="lazy"
								onerror={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
							/></a
						><br />
					{/if}
				</dt>
				{#if post.author.rank}<dd>{post.author.rank}</dd>{/if}
				<dd>&nbsp;</dd>
				{#if post.author.posts !== null}<dd><strong>Posts:</strong> {post.author.posts}</dd>{/if}
				{#if post.author.joined}<dd>
						<strong>Joined:</strong>
						{boardDate(post.author.joined)}
					</dd>{/if}
				{#if post.author.from}<dd>
						<strong>Location:</strong>
						{decodeEntities(post.author.from)}
					</dd>{/if}
				{#each post.author.fields as field (field.label)}
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					<dd><strong>{field.label}:</strong> {@html field.html}</dd>
				{/each}
			</dl>

			<div class="cl"></div>
		</div>
	</div>
	<hr class="divider" />
{/each}

<div class="topic-actions">
	<Pagination
		total={t.totalPosts}
		perPage={t.perPage}
		start={t.start}
		{href}
		label={plural(t.totalPosts, 'post', 'posts')}
	/>
</div>

<p></p>
<p>
	<a href={forumUrl(t.topic.forumId)} class="left-box left"
		>Return to {decodeEntities(t.topic.forumName)}</a
	>
</p>
