<script lang="ts">
	import { cog, gamepad, hashtag, list } from 'svelte-awesome/icons';
	import { enhance } from '$app/forms';
	import { canManageAdmin } from '$lib/admin';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import { LFG_DEFAULTS, LFG_GAMES, LFG_HOURS } from '$lib/data/admin/orbotLfg';
	import type { LfgSettings, LfgSummary } from '$lib/types/orbotLfg';
	import LfgPreview from './LfgPreview.svelte';

	let { lfg }: { lfg: LfgSummary | null } = $props();

	const readOnly = $derived(!canManageAdmin());
	let settings = $state<LfgSettings>({ ...LFG_DEFAULTS });

	function sizeLabel(sizes: number[]): string {
		return sizes.length > 1 ? `${sizes[0]}–${sizes.at(-1)}` : String(sizes[0]);
	}
</script>

<section class="admin-section-wide">
	<AdminSectionTitle
		icon={gamepad}
		title="LFG"
		about="Members post a group they want to run, others join it, and Orbot makes them a voice channel."
	/>
	<div class="alert-info max-w-2xl">
		<p class="m-0">
			This preview runs in this page only, and nothing in it is sent to Discord. The settings under
			it only change the preview: on Discord, Orbot always uses the ones they start with.
		</p>
	</div>
	<LfgPreview {settings} />
</section>

<section class="admin-section">
	<AdminSectionTitle
		icon={hashtag}
		title="Channel"
		about="Where the board and the groups are posted. /lfg works in every channel. Voice channels are made in the same category and can be joined by whoever can join that category."
	/>
	{#if !lfg}
		<p class="m-0 text-sm text-orb-muted">Couldn't load the channel.</p>
	{:else if lfg.channels}
		<form
			method="POST"
			action="?/lfgChannel"
			class="flex flex-wrap items-end gap-3"
			use:enhance={({ formData, cancel }) => {
				if (
					lfg.channelId &&
					!formData.get('channel') &&
					!confirm('Turn LFG off? This closes every open group and removes its post.')
				)
					cancel();
				return ({ update }) => update({ reset: false });
			}}
		>
			<fieldset disabled={readOnly} class="contents">
				<div class="w-full sm:max-w-xs">
					<label class="admin-field-label" for="lfg-channel">Channel</label>
					<select
						id="lfg-channel"
						name="channel"
						class="field-input py-2.5"
						value={lfg.channelId ?? ''}
					>
						<option value="">Off</option>
						{#each lfg.channels as channel (channel.id)}
							<option value={channel.id}>#{channel.name}</option>
						{/each}
					</select>
				</div>
				<button class="btn-secondary btn-lg">Save</button>
			</fieldset>
		</form>
	{:else}
		<p class="m-0 text-sm text-orb-muted">
			LFG is {lfg.channelId ? 'on' : 'off'}. Orbot has to be online here to change the channel.
		</p>
	{/if}
</section>

<section class="admin-section">
	<AdminSectionTitle icon={cog} title="Settings" about="Changes show in the preview above." />
	<div class="flex flex-col gap-5">
		<div class="w-full sm:max-w-md">
			<label class="admin-field-label" for="lfg-layout">Posts</label>
			<select id="lfg-layout" class="field-input py-2.5" bind:value={settings.layout}>
				<option value="posts">A board, plus a post for each group</option>
				<option value="board">Only the board, with every group on it</option>
			</select>
		</div>
		<div class="w-full sm:max-w-md">
			<label class="admin-field-label" for="lfg-room">Make the voice channel</label>
			<select id="lfg-room" class="field-input py-2.5" bind:value={settings.room}>
				<option value="full">When the group fills or its host starts</option>
				<option value="posted">As soon as the group is posted</option>
			</select>
			<p class="field-hint">Once the group has started, it's removed when everyone has left it.</p>
		</div>
		<div class="w-full sm:max-w-md">
			<label class="admin-field-label" for="lfg-hours">Groups stay open for</label>
			<select id="lfg-hours" class="field-input py-2.5" bind:value={settings.hours}>
				{#each LFG_HOURS as hours (hours)}<option value={hours}>{hours} hours</option>{/each}
			</select>
			<p class="field-hint">
				The host can pick another time when posting. Orbot asks them an hour before it closes
				whether they're still looking.
			</p>
		</div>
		<div class="w-full sm:max-w-md">
			<label class="admin-field-label" for="lfg-ping">Time between pings for one group</label>
			<select id="lfg-ping" class="field-input py-2.5" bind:value={settings.pingHours}>
				<option value={1}>1 hour</option>
				<option value={2}>2 hours</option>
				<option value={6}>6 hours</option>
			</select>
		</div>
		<label class="check">
			<input type="checkbox" role="switch" class="switch-input" bind:checked={settings.move} />
			Move members who are already in voice into their group's channel
		</label>
	</div>
</section>

<section class="admin-section-wide">
	<AdminSectionTitle
		icon={list}
		title="Games"
		about="What a host can pick, and the role Orbot pings for it. Sizes include the host."
	/>
	{#if lfg?.pingProblems.length}
		<div class="alert-warning max-w-2xl">
			<ul class="m-0 list-none space-y-1 p-0">
				{#each lfg.pingProblems as problem (problem)}<li>{problem}</li>{/each}
			</ul>
		</div>
	{/if}
	<div class="overflow-x-auto">
		<table class="admin-table min-w-[32rem]">
			<thead><tr><th>Activity</th><th>Game</th><th>Players</th><th>Pings</th></tr></thead>
			<tbody>
				{#each LFG_GAMES as game (game.id)}
					{#each game.activities as activity (activity.name)}
						<tr>
							<td class="text-white">{activity.name}</td>
							<td class="text-orb-muted">{game.name}</td>
							<td class="text-white tabular-nums">{sizeLabel(activity.sizes)}</td>
							<td class="text-white">@{game.role}</td>
						</tr>
					{/each}
				{/each}
			</tbody>
		</table>
	</div>
</section>
