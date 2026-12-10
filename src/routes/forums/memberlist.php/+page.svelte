<PageMeta
	title={data.profile
		? `${decodeEntities(data.profile.user.name)} | Forum Archive`
		: 'Members | Forum Archive'}
	description={data.profile
		? `${decodeEntities(data.profile.user.name)}'s profile on the Clan Orb phpBB forum archive.`
		: 'Members of the Clan Orb phpBB forums.'}
	type={data.profile ? 'profile' : undefined}
	noindex
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import { decodeEntities } from '../entities';
	import MemberList from './MemberList.svelte';
	import Profile from './Profile.svelte';

	let { data } = $props();
</script>

{#if data.profile}
	<Profile profile={data.profile} />
{:else if data.members}
	<MemberList list={data.members} />
{/if}
