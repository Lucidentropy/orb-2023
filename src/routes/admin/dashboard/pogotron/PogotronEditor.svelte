<script lang="ts">
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { film, list, plus } from 'svelte-awesome/icons';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import type { PogotronClip } from '$lib/types/admin';
	import { canManageAdmin } from '$lib/admin';

	let {
		clips,
		games,
		form
	}: {
		clips: PogotronClip[];
		games: { name: string; clips: number; steamAppId: number | null }[];
		form: { message?: string; done?: string; game?: string; url?: string; domain?: string; token?: string } | null;
	} = $props();

	const PAGE_SIZE = 25;
	let game = $state('');
	let pageNumber = $state(1);

	const readOnly = $derived(!canManageAdmin());

	let addForm = $state<HTMLFormElement | null>(null);
	let newGame = $state('');
	let newUrl = $state('');
	let preview = $state<{ game: string; domain: string; token: string } | null>(null);

	async function pasteLink(event: ClipboardEvent) {
		const text = event.clipboardData?.getData('text').trim();
		if (!text) return;
		event.preventDefault();
		newUrl = text;
		await tick();
		if (newGame.trim()) addForm?.requestSubmit();
	}

	function previewUris(clip: { domain: string; token: string }): string[] {
		return clip.domain === 'imgur'
			? [`https://i.imgur.com/${clip.token}.mp4`]
			: ['DASH_720', 'CMAF_720', 'DASH_480'].map((q) => `https://v.redd.it/${clip.token}/${q}.mp4`);
	}
	const filtered = $derived(game ? clips.filter((c) => c.game === game) : clips);
	const pages = $derived(Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
	const shown = $derived(filtered.slice((pageNumber - 1) * PAGE_SIZE, pageNumber * PAGE_SIZE));

	$effect(() => {
		if (pageNumber > pages) pageNumber = pages;
	});

	function sourceUrl(clip: PogotronClip): string {
		return clip.domain === 'imgur' ? `https://imgur.com/${clip.token}` : `https://v.redd.it/${clip.token}`;
	}
</script>

<div class="flex flex-col gap-6">
	<AdminSectionTitle icon={film} title="Pogotron" />

	{#if form?.message}
		<div class="alert-danger" role="alert">{form.message}</div>
	{:else if form?.done}
		<div class="alert-success" role="status">{form.done}</div>
	{/if}

	<dl class="admin-facts">
		<div><dt>Clips</dt><dd>{clips.length}</dd></div>
		<div><dt>Games</dt><dd>{games.length}</dd></div>
		<div><dt>Games with Steam art</dt><dd>{games.filter((g) => g.steamAppId).length}</dd></div>
	</dl>

	<section class="admin-section">
		<AdminSectionTitle icon={plus} title="Add a clip" about="A v.redd.it or Imgur video link, shown under its game." />
		<div class="flex flex-col gap-6 lg:flex-row lg:items-start">
		<form
			method="POST"
			action="?/add"
			class="min-w-0 flex-1"
			bind:this={addForm}
			use:enhance={({ formData }) => {
				const game = String(formData.get('game') ?? '').trim();
				return async ({ result, update }) => {
					await update({ reset: false });
					if (result.type === 'success' && result.data?.token) {
						preview = { game, domain: String(result.data.domain), token: String(result.data.token) };
						newUrl = '';
					}
				};
			}}
		>
			<fieldset class="m-0 grid max-w-xl gap-4 border-0 p-0 sm:grid-cols-2" disabled={readOnly}>
				<div>
					<label class="admin-field-label" for="pogo-game">Game</label>
					<input
						id="pogo-game"
						name="game"
						class="field-input"
						placeholder="Rocket League"
						list="pogo-games"
						maxlength="100"
						required
						bind:value={newGame}
					/>
					<datalist id="pogo-games">
						{#each games as g (g.name)}<option value={g.name}></option>{/each}
					</datalist>
				</div>
				<div class="sm:col-span-2">
					<label class="admin-field-label" for="pogo-url">Video link</label>
					<input
						id="pogo-url"
						name="url"
						class="field-input font-mono"
						placeholder="https://v.redd.it/lds7umgg8qte1"
						required
						bind:value={newUrl}
						onpaste={pasteLink}
					/>
				</div>
				<div><button type="submit" class="btn-primary btn-lg">Add clip</button></div>
			</fieldset>
		</form>
		{#if preview}
			<figure class="m-0 w-full shrink-0 lg:w-80">
				{#key preview.token}
					<video class="aspect-video w-full rounded bg-bg-deep" autoplay muted loop playsinline controls>
						{#each previewUris(preview) as uri (uri)}<source src={uri} type="video/mp4" />{/each}
					</video>
				{/key}
				<figcaption class="mt-2 text-sm text-orb-muted">{preview.game} · <span class="font-mono">{preview.token}</span></figcaption>
			</figure>
		{/if}
		</div>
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
					{#each shown as clip (clip.id)}
						<tr>
							<td class="text-white">{clip.game}</td>
							<td class="text-orb-muted">{clip.domain}</td>
							<td class="font-mono">
								<a href={sourceUrl(clip)} target="_blank" rel="noopener noreferrer">{clip.token}</a>
							</td>
							<td class="text-right whitespace-nowrap">
								<form
									method="POST"
									action="?/remove"
									use:enhance={({ cancel }) => {
										if (!confirm(`Remove the ${clip.game} clip ${clip.token}?`)) cancel();
									}}
								>
									<input type="hidden" name="id" value={clip.id} />
									<button type="submit" class="btn-secondary btn-lg" disabled={readOnly}>Remove</button>
								</form>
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
