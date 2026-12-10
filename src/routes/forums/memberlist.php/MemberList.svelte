<script lang="ts">
	import type { MemberListData, MemberSortKey } from '$lib/types/forums';
	import { decodeEntities } from '../entities';
	import { boardDate, memberListUrl, plural, shortUrl, userPostsUrl } from '../format';
	import Pagination from '../Pagination.svelte';
	import Username from '../Username.svelte';

	let { list }: { list: MemberListData } = $props();

	const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');
	const SPACE = ' ';
	const label = $derived(plural(list.total, 'user', 'users'));

	const href = (start: number) =>
		memberListUrl({ firstChar: list.firstChar, sk: list.sortKey, sd: list.sortDir, start });

	/** A column heading's link: sorts by that column, or flips the order when it already does. */
	const sortUrl = (sk: MemberSortKey) =>
		memberListUrl({
			firstChar: list.firstChar,
			sk,
			sd: list.sortKey === sk && list.sortDir === 'a' ? 'd' : 'a'
		});
</script>

<h2 class="solo">Members</h2>

<div class="panel">
	<div class="inner">
		<span class="corners-top"><span></span></span>
		<ul class="linklist">
			<li>
				<strong class="letters"
					><a href={memberListUrl({ sk: list.sortKey, sd: list.sortDir })}>All</a
					>{#each LETTERS as letter (letter)}{SPACE}<a
							href={memberListUrl({ firstChar: letter, sk: list.sortKey, sd: list.sortDir })}
							class:current={list.firstChar === letter}>{letter.toUpperCase()}</a
						>{/each}{SPACE}<a
						href={memberListUrl({ firstChar: 'other', sk: list.sortKey, sd: list.sortDir })}
						class:current={list.firstChar === 'other'}>#</a
					></strong
				>
			</li>
		</ul>
		<span class="corners-bottom"><span></span></span>
	</div>
</div>

<div class="topic-actions">
	<Pagination total={list.total} perPage={list.perPage} start={list.start} {href} {label} />
</div>

<div class="forumbg forumbg-table">
	<div class="inner">
		<span class="corners-top"><span></span></span>
		<table class="table1" id="memberlist">
			<thead>
				<tr>
					<th class="name"
						><span class="rank-img"><a href={sortUrl('m')}>Rank</a></span><a href={sortUrl('a')}
							>Username</a
						></th
					>
					<th class="posts"><a href={sortUrl('d')}>Posts</a></th>
					<th class="info"
						><a href={sortUrl('f')}>Website</a>, <a href={sortUrl('b')}>Location</a></th
					>
					<th class="joined"><a href={sortUrl('c')}>Joined</a></th>
				</tr>
			</thead>
			<tbody>
				{#each list.members as member, i (member.user.id)}
					<tr class={i % 2 === 0 ? 'bg1' : 'bg2'}>
						<td><span class="rank-img">{member.rank}</span><Username user={member.user} /></td>
						<td class="posts"
							>{#if member.posts}<a href={userPostsUrl(member.user.id)} title="Search user’s posts"
									>{member.posts}</a
								>{:else}0{/if}</td
						>
						<td class="info"
							>{#if member.website}<div>
									<a href={member.website} title="Visit website: {member.website}"
										>{shortUrl(member.website)}</a
									>
								</div>{/if}{#if member.from}<div>{decodeEntities(member.from)}</div>{/if}</td
						>
						<td>{boardDate(member.joined)}</td>
					</tr>
				{:else}
					<tr class="bg1"><td colspan="4">No members found for this search criterion.</td></tr>
				{/each}
			</tbody>
		</table>
		<span class="corners-bottom"><span></span></span>
	</div>
</div>

<div class="topic-actions">
	<Pagination total={list.total} perPage={list.perPage} start={list.start} {href} {label} />
</div>
