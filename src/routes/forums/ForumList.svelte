<script lang="ts">
	import type { ForumCategory } from '$lib/types/forums';
	import { IMAGESET_PATH } from '$lib/data/forums/board';
	import { boardDate, forumUrl, postUrl } from './format';
	import Username from './Username.svelte';
	import { decodeEntities } from './entities';

	let { categories }: { categories: ForumCategory[] } = $props();

	function folder(forum: ForumCategory['forums'][number]) {
		if (forum.type === 2) return 'forum_link';
		if (forum.locked) return 'forum_read_locked';
		return forum.subforums.length ? 'forum_read_subforum' : 'forum_read';
	}
</script>

{#each categories as cat (cat.id)}
	<div class="forabg">
		<div class="inner">
			<span class="corners-top"><span></span></span>
			<ul class="topiclist">
				<li class="header">
					<dl class="icon">
						<dt>
							{#if cat.id}<a href={forumUrl(cat.id)}>{decodeEntities(cat.name)}</a>{:else}Forum{/if}
						</dt>
						<dd class="topics">Topics</dd>
						<dd class="posts">Posts</dd>
						<dd class="lastpost"><span>Last post</span></dd>
					</dl>
				</li>
			</ul>
			<ul class="topiclist forums">
				{#each cat.forums as forum (forum.id)}
					<li class="row">
						<dl
							class="icon"
							style="background-image: url({IMAGESET_PATH}/{folder(
								forum
							)}.png); background-repeat: no-repeat;"
						>
							<dt title={forum.locked ? 'Forum locked' : 'No unread posts'}>
								<a href={forum.type === 2 ? forum.link : forumUrl(forum.id)} class="forumtitle"
									>{decodeEntities(forum.name)}</a
								><br />
								{decodeEntities(forum.desc)}
								{#if forum.subforums.length}
									<br /><strong>Subforum{forum.subforums.length > 1 ? 's' : ''}:</strong>
									{#each forum.subforums as sub, i (sub.id)}{i ? ', ' : ''}<a
											href={forumUrl(sub.id)}
											class="subforum read"
											title="No unread posts">{decodeEntities(sub.name)}</a
										>{/each}
								{/if}
							</dt>
							{#if forum.type !== 2}
								<dd class="topics">{forum.topics} <dfn>Topics</dfn></dd>
								<dd class="posts">{forum.posts} <dfn>Posts</dfn></dd>
								<dd class="lastpost">
									<span>
										{#if forum.lastPost}
											<dfn>Last post</dfn> by <Username user={forum.lastPost.user} />
											<a href={postUrl(forum.lastPost.postId)}
												><img
													src="{IMAGESET_PATH}/icon_topic_latest.gif"
													width="11"
													height="9"
													alt="View the latest post"
													title="View the latest post"
												/></a
											><br />{boardDate(forum.lastPost.time)}
										{:else}
											No posts<br />&nbsp;
										{/if}
									</span>
								</dd>
							{/if}
						</dl>
					</li>
				{/each}
			</ul>
			<span class="corners-bottom"><span></span></span>
		</div>
	</div>
{/each}
