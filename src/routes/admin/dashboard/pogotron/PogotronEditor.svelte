<script lang="ts">
	import { film, list, plus } from 'svelte-awesome/icons';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import type { PogotronClip } from '$lib/types/admin';
	import { canManageAdmin } from '$lib/admin';

	let {
		clips,
		games
	}: { clips: PogotronClip[]; games: { name: string; clips: number; steamAppId: number | null }[] } = $props();

	const PAGE_SIZE = 25;
	let game = $state('');
	let pageNumber = $state(1);

	const filtered = $derived(game ? clips.filter((c) => c.game === game) : clips);
	const pages = $derived(Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
	const shown = $derived(filtered.slice((pageNumber - 1) * PAGE_SIZE, pageNumber * PAGE_SIZE));

	function sourceUrl(clip: PogotronClip): string {
		return clip.domain === 'imgur' ? `https://imgur.com/${clip.token}` : `https://v.redd.it/${clip.token}`;
	}
</script>

<div class="flex flex-col gap-6">
	<AdminSectionTitle icon={film} title="Pogotron">
		<p class="m-0 text-sm text-orb-muted">
			Read only for now, from <code>src/lib/data/videoPlayerDB.js</code>. Adding, editing and removing clips is planned.
		</p>
	</AdminSectionTitle>

	<dl class="admin-facts">
		<div><dt>Clips</dt><dd>{clips.length}</dd></div>
		<div><dt>Games</dt><dd>{games.length}</dd></div>
		<div><dt>Games with Steam art</dt><dd>{games.filter((g) => g.steamAppId).length}</dd></div>
	</dl>

	<section class="admin-section">
		<AdminSectionTitle icon={plus} title="Add a clip" about="A Reddit or Imgur video, shown under its game." />
		<fieldset class="m-0 grid max-w-xl gap-4 border-0 p-0 opacity-50 sm:grid-cols-2" disabled>
			<div>
				<label class="admin-field-label" for="pogo-game">Game</label>
				<input id="pogo-game" class="field-input" placeholder="Rocket League" />
			</div>
			<div>
				<label class="admin-field-label" for="pogo-source">Source</label>
				<select id="pogo-source" class="field-input">
					<option>reddit</option>
					<option>imgur</option>
				</select>
			</div>
			<div class="sm:col-span-2">
				<label class="admin-field-label" for="pogo-token">Video ID</label>
				<input id="pogo-token" class="field-input font-mono" placeholder="lds7umgg8qte1" />
			</div>
			<div><button type="button" class="btn-primary btn-lg" disabled={!canManageAdmin()}>Add clip</button></div>
		</fieldset>
	</section>

	<section class="admin-section-wide">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<AdminSectionTitle icon={list} title="Clips" />
			<select class="field-input w-auto py-2.5" aria-label="Filter by game" bind:value={game} onchange={() => (pageNumber = 1)}>
				<option value="">All games ({clips.length})</option>
				{#each games as g (g.name)}
					<option value={g.name}>{g.name} ({g.clips})</option>
				{/each}
			</select>
		</div>
		<div class="overflow-x-auto">
			<table class="admin-table min-w-[36rem]">
				<thead>
					<tr><th>Game</th><th>Source</th><th>Video</th><th><span class="sr-only">Actions</span></th></tr>
				</thead>
				<tbody>
					{#each shown as clip (clip.domain + clip.token)}
						<tr>
							<td class="text-white">{clip.game}</td>
							<td class="text-orb-muted">{clip.domain}</td>
							<td class="font-mono">
								<a href={sourceUrl(clip)} target="_blank" rel="noopener noreferrer">{clip.token}</a>
							</td>
							<td class="text-right whitespace-nowrap">
								<button type="button" class="btn-secondary btn-lg" disabled title="Editing isn't wired up yet">Edit</button>
								<button type="button" class="btn-secondary btn-lg ml-2" disabled title="Editing isn't wired up yet">Remove</button>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if pages > 1}
			<nav class="pager" aria-label="Clip pages">
				<button type="button" class="pager-btn" disabled={pageNumber === 1} onclick={() => pageNumber--} aria-label="Previous page">←</button>
				<span class="px-2 text-sm text-orb-muted">Page {pageNumber} of {pages}</span>
				<button type="button" class="pager-btn" disabled={pageNumber === pages} onclick={() => pageNumber++} aria-label="Next page">→</button>
			</nav>
		{/if}
	</section>
</div>
