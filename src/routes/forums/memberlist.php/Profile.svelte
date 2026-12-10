<script lang="ts">
	import type { ProfileData } from '$lib/types/forums';
	import { decodeEntities } from '../entities';
	import { boardDate, forumUrl, plural, postUrl, topicUrl, userPostsUrl } from '../format';

	let { profile: p }: { profile: ProfileData } = $props();
	const u = $derived(p.user);
	const name = $derived(decodeEntities(u.name));
</script>

<h2>Viewing profile - {name}</h2>

<form method="post" id="viewprofile">
	<div class="panel bg1">
		<div class="inner">
			<span class="corners-top"><span></span></span>
			{#if u.avatar}
				<dl class="left-box">
					<dt>
						<img
							src={u.avatar.url}
							width={u.avatar.width || undefined}
							height={u.avatar.height || undefined}
							alt="User avatar"
							onerror={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
						/>
					</dt>
					{#if u.rank}<dd style="text-align: center;">{u.rank}</dd>{/if}
				</dl>
			{/if}
			<dl class="left-box details" style="width: 80%;">
				<dt>Username:</dt>
				<dd>
					{#if u.colour}<span style="color: {u.colour}; font-weight: bold;">{name}</span
						>{:else}<span>{name}</span>{/if}
				</dd>
				{#if !u.avatar && u.rank}<dt>Rank:</dt>
					<dd>{u.rank}</dd>{/if}
				{#if u.from}<dt>Location:</dt>
					<dd>{decodeEntities(u.from)}</dd>{/if}
				{#if u.occupation}<dt>Occupation:</dt>
					<dd>{decodeEntities(u.occupation)}</dd>{/if}
				{#if u.interests}<dt>Interests:</dt>
					<dd>{decodeEntities(u.interests)}</dd>{/if}
				{#each u.fields as field (field.label)}
					<dt>{field.label}:</dt>
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					<dd>{@html field.html}</dd>
				{/each}
				{#if u.groups.length}
					<dt>Groups:</dt>
					<dd>{u.groups.map(decodeEntities).join(', ')}</dd>
				{/if}
			</dl>
			<span class="corners-bottom"><span></span></span>
		</div>
	</div>

	<div class="panel bg2">
		<div class="inner">
			<span class="corners-top"><span></span></span>
			<div class="column1">
				<h3>Contact {name}</h3>
				<dl class="details">
					{#if u.website}<dt>Website:</dt>
						<dd><a href={u.website} title="Visit website: {u.website}">{u.website}</a></dd>{/if}
					{#each u.contacts as contact (contact.label)}
						<dt>{contact.label}:</dt>
						<dd>{decodeEntities(contact.value)}</dd>
					{/each}
					{#if !u.website && !u.contacts.length}<dt>&nbsp;</dt>
						<dd>No contact details given.</dd>{/if}
				</dl>
			</div>
			<div class="column2">
				<h3>User statistics</h3>
				<dl class="details">
					<dt>Joined:</dt>
					<dd>{u.joined ? boardDate(u.joined) : '-'}</dd>
					<dt>Last visited:</dt>
					<dd>{u.lastVisit ? boardDate(u.lastVisit) : '-'}</dd>
					<dt>Total posts:</dt>
					<dd>
						{u.posts}
						{#if u.posts && u.id !== null}| <strong
								><a href={userPostsUrl(u.id)}>Search user’s posts</a></strong
							>{/if}
						<br />({p.postsPct} of all posts / {p.postsPerDay} posts per day)
					</dd>
					{#if u.posts}
						<dt>Most active forum:</dt>
						<dd>
							{#if p.activeForum}<strong
									><a href={forumUrl(p.activeForum.id)}>{decodeEntities(p.activeForum.name)}</a
									></strong
								><br />({plural(p.activeForum.posts, 'Post', 'Posts')} / {p.activeForum.pct} of user’s
								posts){:else}
								-{/if}
						</dd>
						<dt>Most active topic:</dt>
						<dd>
							{#if p.activeTopic}<strong
									><a href={topicUrl(p.activeTopic.id)}>{decodeEntities(p.activeTopic.title)}</a
									></strong
								><br />({plural(p.activeTopic.posts, 'Post', 'Posts')} / {p.activeTopic.pct} of user’s
								posts){:else}
								-{/if}
						</dd>
					{/if}
				</dl>
			</div>
			<span class="corners-bottom"><span></span></span>
		</div>
	</div>

	{#if u.signature}
		<div class="panel bg1">
			<div class="inner">
				<span class="corners-top"><span></span></span>
				<h3>Signature</h3>
				<div class="postbody">
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					<div class="signature" style="border-top:none; margin-top: 0;">{@html u.signature}</div>
				</div>
				<span class="corners-bottom"><span></span></span>
			</div>
		</div>
	{/if}
</form>

{#if p.recentPosts.length}
	<div class="forumbg recent-posts">
		<div class="inner">
			<span class="corners-top"><span></span></span>
			<ul class="topiclist">
				<li class="header">
					<dl class="icon">
						<dt>Last {p.recentPosts.length} posts</dt>
						<dd class="lastpost"><span>Posted</span></dd>
					</dl>
				</li>
			</ul>
			<ul class="topiclist topics">
				{#each p.recentPosts as post, i (post.id)}
					<li class="row {i % 2 === 0 ? 'bg1' : 'bg2'}">
						<dl class="icon">
							<dt>
								<a href={forumUrl(post.forumId)}>{decodeEntities(post.forumName)}</a>
								<a href={postUrl(post.id)} class="topictitle">{decodeEntities(post.topicTitle)}</a>
							</dt>
							<dd class="lastpost"><span>{boardDate(post.time)}</span></dd>
						</dl>
					</li>
				{/each}
			</ul>
			<span class="corners-bottom"><span></span></span>
		</div>
	</div>
	{#if u.id !== null && (u.posts ?? 0) > p.recentPosts.length}
		<p class="right"><a href={userPostsUrl(u.id)}>Search user’s posts</a> &raquo;</p>
	{/if}
{/if}
