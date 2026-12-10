<script lang="ts">
	import type { TopicRow } from '$lib/types/forums';
	import { BOARD, IMAGESET_PATH } from '$lib/data/forums/board';
	import { boardDate, topicPageItems, topicUrl } from './format';
	import { decodeEntities } from './entities';
	import PageLinks from './PageLinks.svelte';
	import Username from './Username.svelte';

	let {
		topics,
		heading,
		announcement = false
	}: { topics: TopicRow[]; heading: string; announcement?: boolean } = $props();

	function rowClass(t: TopicRow, i: number) {
		const classes = ['row', i % 2 === 0 ? 'bg1' : 'bg2'];
		if (t.type === 3) classes.push('global-announce');
		if (t.type === 2) classes.push('announce');
		if (t.type === 1) classes.push('sticky');
		return classes.join(' ');
	}
</script>

<div class="forumbg{announcement ? ' announcement' : ''}">
	<div class="inner">
		<ul class="topiclist">
			<li class="header">
				<dl class="icon">
					<dt>{heading}</dt>
					<dd class="poster">Author</dd>
					<dd class="posts">Replies</dd>
					<dd class="views">Views</dd>
					<dd class="lastpost"><span>Last post</span></dd>
				</dl>
			</li>
		</ul>
		<ul class="topiclist topics">
			{#each topics as topic, i (topic.id)}
				<li class={rowClass(topic, i)}>
					<dl>
						<dd class="indicator"></dd>
						<dt class="topicTitle">
							<a href={topicUrl(topic.movedTo ?? topic.id)} class="topictitle"
								>{#if topic.attachment}<img
										src="{IMAGESET_PATH}/icon_topic_attach.gif"
										width="7"
										height="10"
										alt="Attachment(s)"
										title="Attachment(s)"
									/>
								{/if}{topic.movedTo ? 'Moved: ' : ''}{decodeEntities(topic.title)}</a
							>
							{#if !topic.movedTo && topic.replies + 1 > BOARD.postsPerPage}
								<strong class="pagination"
									><span
										><PageLinks
											items={topicPageItems(topic.replies, BOARD.postsPerPage)}
											href={(start) => topicUrl(topic.id, start)}
										/></span
									></strong
								>
							{/if}
						</dt>
						<dd class="poster"><Username user={topic.author} /></dd>
						<dd class="posts">{topic.movedTo ? '-' : topic.replies} <dfn>Replies</dfn></dd>
						<dd class="views">{topic.movedTo ? '-' : topic.views} <dfn>Views</dfn></dd>
						<dd class="lastpost">
							<span
								>{boardDate(topic.firstPostTime)}<br />
								Last post by <Username user={topic.lastPost.user} />
							</span>
						</dd>
					</dl>
				</li>
			{/each}
		</ul>
	</div>
</div>
