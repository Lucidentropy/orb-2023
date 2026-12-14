<script lang="ts">
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { ban, film, list, plus, trash, undo } from 'svelte-awesome/icons';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import ClipPlayer from './ClipPlayer.svelte';
	import Combobox from '$lib/components/Combobox.svelte';
	import type { PogotronClip, PogotronGame } from '$lib/types/admin';
	import { canManageAdmin } from '$lib/admin';

	let {
		clips,
		games,
		form
	}: {
		clips: PogotronClip[];
		games: PogotronGame[];
		form: { message?: string; done?: string; game?: string; url?: string; domain?: string; token?: string } | null;
	} = $props();

	const DISABLED = '\u0000disabled';
	const readOnly = $derived(!canManageAdmin());

	let addOpen = $state(false);
	let addForm = $state<HTMLFormElement | null>(null);
	let urlInput = $state<HTMLInputElement | null>(null);
	let newGame = $state('');
	let newUrl = $state('');
	let added = $state<{ game: string; domain: string; token: string } | null>(null);

	let sort = $state<'fewest' | 'most' | 'name'>('name');
	let search = $state('');
	let selected = $state('');
	let playingId = $state<number | null>(null);
	let slideshow = $state(true);

	const active = $derived(clips.filter((c) => !c.disabledDate));
	const disabled = $derived(clips.filter((c) => c.disabledDate));

	const gameList = $derived(
		games
			.filter((g) => g.name.toLowerCase().includes(search.trim().toLowerCase()))
			.sort((a, b) =>
				sort === 'name'
					? a.name.localeCompare(b.name)
					: (sort === 'fewest' ? a.clips - b.clips : b.clips - a.clips) || a.name.localeCompare(b.name)
			)
	);

	const gameOptions = $derived(
		[...games].sort((a, b) => a.name.localeCompare(b.name)).map((g) => ({ value: g.name, hint: g.clips }))
	);

	const shown = $derived(
		selected === DISABLED ? disabled : selected ? clips.filter((c) => c.game === selected) : active
	);
	const playing = $derived(shown.find((c) => c.id === playingId) ?? null);
	const playingIndex = $derived(playing ? shown.indexOf(playing) : -1);

	function pick(game: string) {
		selected = game;
		playingId = null;
		if (game && game !== DISABLED) newGame = game;
	}

	function skipDead(id: number) {
		if (slideshow) setTimeout(() => playingId === id && slideshow && step(1), 1500);
	}

	function step(by: number) {
		if (!shown.length) return;
		playingId = shown[(playingIndex + by + shown.length) % shown.length].id;
	}

	async function openAdd() {
		addOpen = true;
		await tick();
		(newGame ? urlInput : document.getElementById('pogo-game'))?.focus();
	}

	async function pasteLink(event: ClipboardEvent) {
		const text = event.clipboardData?.getData('text').trim();
		if (!text) return;
		event.preventDefault();
		newUrl = text;
		await tick();
		if (newGame.trim()) addForm?.requestSubmit();
	}

	function sourceUrl(clip: { domain: string; token: string }): string {
		return clip.domain === 'imgur' ? `https://imgur.com/${clip.token}` : `https://v.redd.it/${clip.token}`;
	}

	function day(value: Date | string): string {
		return new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' });
	}
</script>

{#snippet result()}
	{#if form?.message}
		<div class="alert-danger" role="alert">{form.message}</div>
	{:else if form?.done}
		<div class="alert-success" role="status">{form.done}</div>
	{/if}
{/snippet}

<div class="flex flex-col gap-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<AdminSectionTitle icon={film} title="Pogotron" />
		<button type="button" class="btn-primary btn-lg inline-flex items-center gap-2" disabled={readOnly} onclick={openAdd}>
			<Icon data={plus} aria-hidden="true" /> Add clips
		</button>
	</div>

	{#if !addOpen}{@render result()}{/if}

	<dl class="admin-facts">
		<div><dt>Clips in rotation</dt><dd>{active.length}</dd></div>
		<div><dt>Disabled</dt><dd>{disabled.length}</dd></div>
		<div><dt>Games</dt><dd>{games.length}</dd></div>
		<div><dt>Games with 3 or fewer</dt><dd>{games.filter((g) => g.clips <= 3).length}</dd></div>
	</dl>

	<section class="admin-section-wide">
		<AdminSectionTitle icon={list} title="Browse clips" about="Pick a game, then a clip to watch it." />
		<div class="flex flex-col gap-3">
			<div class="flex flex-wrap items-center gap-2">
				<input class="field-input w-56" type="search" placeholder="Find a game" aria-label="Find a game" bind:value={search} />
				<div class="flex flex-wrap gap-2" role="group" aria-label="Sort games">
					<button type="button" class="btn-filter" aria-pressed={sort === 'name'} onclick={() => (sort = 'name')}>A–Z</button>
					<button type="button" class="btn-filter" aria-pressed={sort === 'fewest'} onclick={() => (sort = 'fewest')}>Fewest</button>
					<button type="button" class="btn-filter" aria-pressed={sort === 'most'} onclick={() => (sort = 'most')}>Most</button>
				</div>
			</div>
			<div class="flex flex-wrap gap-1" role="group" aria-label="Games">
				<button type="button" class="btn-filter game-chip" aria-pressed={selected === ''} onclick={() => pick('')}>
					All <span class="chip-count">{active.length}</span>
				</button>
				{#each gameList as g (g.name)}
					<button
						type="button"
						class="btn-filter game-chip"
						aria-pressed={selected === g.name}
						title={g.disabled ? `${g.clips} in rotation, ${g.disabled} disabled` : `${g.clips} in rotation`}
						onclick={() => pick(g.name)}
					>
						{g.name} <span class="chip-count">{g.clips}{#if g.disabled}<span class="text-orb-subtle">/{g.clips + g.disabled}</span>{/if}</span>
					</button>
				{/each}
				<button type="button" class="btn-filter game-chip" aria-pressed={selected === DISABLED} onclick={() => pick(DISABLED)}>
					Disabled <span class="chip-count">{disabled.length}</span>
				</button>
			</div>
		</div>

		<div class="mt-2 flex flex-wrap items-baseline justify-between gap-2">
			<h3 class="m-0 text-white">{selected === DISABLED ? 'Disabled clips' : selected || 'All clips in rotation'}</h3>
			<span class="text-sm text-orb-muted">{shown.length} {shown.length === 1 ? 'clip' : 'clips'}</span>
		</div>

		<div class="grid gap-6 lg:grid-cols-[minmax(0,22rem)_1fr] lg:items-start">
			<ul class="m-0 flex max-h-[40rem] list-none flex-col overflow-y-auto p-0">
				{#each shown as clip (clip.id)}
					<li class="clip-row" class:off={clip.disabledDate} class:current={clip.id === playingId}>
						<button type="button" class="btn-ghost clip-pick" onclick={() => (playingId = clip.id)}>
							<span class="font-mono text-white">{clip.token}</span>
							{#if !selected || selected === DISABLED}<span class="text-xs text-orb-subtle">{clip.game}</span>{/if}
							{#if clip.disabledDate}
								<span class="text-xs text-orb-subtle">{clip.disabledReason === 'auto' ? 'Auto-disabled' : 'Disabled'} {day(clip.disabledDate)}</span>
							{:else if clip.failures}
								<span class="badge-warning self-start">{clip.failures} {clip.failures === 1 ? 'report' : 'reports'}</span>
							{/if}
						</button>
						<div class="clip-actions">
							<form method="POST" action={clip.disabledDate ? '?/enable' : '?/disable'} use:enhance>
								<input type="hidden" name="id" value={clip.id} />
								<button
									type="submit"
									class="btn-secondary"
									disabled={readOnly}
									title={clip.disabledDate ? 'Put back in rotation' : 'Disable'}
									aria-label={clip.disabledDate ? `Put ${clip.token} back in rotation` : `Disable ${clip.token}`}
								>
									<Icon data={clip.disabledDate ? undo : ban} aria-hidden="true" />
								</button>
							</form>
							<form
								method="POST"
								action="?/remove"
								use:enhance={({ cancel }) => {
									if (!confirm(`Remove the ${clip.game} clip ${clip.token}?`)) cancel();
								}}
							>
								<input type="hidden" name="id" value={clip.id} />
								<button type="submit" class="btn-danger" disabled={readOnly} title="Remove" aria-label={`Remove ${clip.token}`}>
									<Icon data={trash} aria-hidden="true" />
								</button>
							</form>
						</div>
					</li>
				{:else}
					<li class="text-orb-muted">No clips here.</li>
				{/each}
			</ul>

			<div class="flex min-w-0 flex-col gap-3 lg:sticky lg:top-4" class:off={playing?.disabledDate}>
				{#if playing}
					<div class="flex flex-wrap items-baseline justify-between gap-2 text-sm">
						<a class="font-mono" href={sourceUrl(playing)} target="_blank" rel="noopener noreferrer">{playing.token}</a>
						<span class="text-orb-muted">{playing.game} · {playing.domain} · added {day(playing.createdAt)}</span>
					</div>
					{#key playing.id}
						<ClipPlayer domain={playing.domain} token={playing.token} loop={!slideshow} onended={() => slideshow && step(1)} onfailed={() => skipDead(playing.id)} />
					{/key}
					<nav class="pager justify-center" aria-label="Clips">
						<button type="button" class="pager-btn" onclick={() => step(-1)} aria-label="Previous clip">◀</button>
						<span class="px-2 text-sm text-orb-muted">{playingIndex + 1} of {shown.length}</span>
						<button type="button" class="pager-btn" onclick={() => step(1)} aria-label="Next clip">▶</button>
					</nav>
					<label class="check self-center">
						<input type="checkbox" class="check-input" bind:checked={slideshow} />
						Auto slideshow
					</label>
				{:else}
					<div class="flex aspect-video items-center justify-center rounded border border-border-faint text-orb-muted">Pick a clip to watch it.</div>
				{/if}
			</div>
		</div>
	</section>
</div>

<Modal open={addOpen} onclose={() => (addOpen = false)} labelledby="pogo-add-title" class="max-w-3xl">
	<div class="flex flex-col gap-4 p-6">
		<h2 id="pogo-add-title" class="m-0 text-white">Add clips</h2>
		<p class="m-0 text-sm text-orb-muted">Paste a v.redd.it or Imgur link. With a game picked, pasting adds it straight away.</p>
		{@render result()}
		<div class="flex flex-col gap-6 md:flex-row md:items-start">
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
							added = { game, domain: String(result.data.domain), token: String(result.data.token) };
							newUrl = '';
							urlInput?.focus();
						}
					};
				}}
			>
				<fieldset class="m-0 grid gap-4 border-0 p-0" disabled={readOnly}>
					<div>
						<label class="admin-field-label" for="pogo-game">Game</label>
						<Combobox
							id="pogo-game"
							name="game"
							placeholder="Pick or type a game"
							maxlength={100}
							required
							newLabel="New game"
							options={gameOptions}
							bind:value={newGame}
						/>
					</div>
					<div>
						<label class="admin-field-label" for="pogo-url">Video link</label>
						<input
							id="pogo-url"
							name="url"
							class="field-input font-mono"
							placeholder="https://v.redd.it/lds7umgg8qte1"
							required
							bind:this={urlInput}
							bind:value={newUrl}
							onpaste={pasteLink}
						/>
					</div>
					<div><button type="submit" class="btn-primary btn-lg">Add clip</button></div>
				</fieldset>
			</form>
			<figure class="m-0 w-full shrink-0 md:w-72">
				{#if added}
					{#key added.token}<ClipPlayer domain={added.domain} token={added.token} />{/key}
					<figcaption class="mt-2 text-sm text-orb-muted">Just added: {added.game} · <span class="font-mono">{added.token}</span></figcaption>
				{:else}
					<div class="flex aspect-video items-center justify-center rounded border border-border-faint text-sm text-orb-muted">The clip you add plays here.</div>
				{/if}
			</figure>
		</div>
	</div>
</Modal>

<style>
	.game-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}

	.chip-count {
		color: var(--orb-highlight);
		opacity: 0.7;
		font-variant-numeric: tabular-nums;
	}

	.game-chip[aria-pressed='true'] .chip-count {
		color: white;
	}

	.clip-row {
		display: flex;
		align-items: center;
		border-bottom: 1px solid var(--color-border-faint);
		border-left: 2px solid transparent;
	}

	.clip-row.current {
		border-left-color: var(--orb-accent);
		background: color-mix(in srgb, var(--orb-accent) 12%, transparent);
	}

	.clip-pick {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.25rem;
		padding: 0.75rem 1rem;
		text-align: left;
		border-color: transparent;
		background: transparent;
		box-shadow: none;
	}

	.clip-pick:hover {
		border-color: transparent;
		background: color-mix(in srgb, var(--orb-highlight) 6%, transparent);
	}

	.clip-actions {
		display: flex;
		margin-right: 0.75rem;
	}

	.clip-actions button {
		padding: 0.5rem 0.75rem;
	}

	.clip-actions form:first-child button {
		border-top-right-radius: 0;
		border-bottom-right-radius: 0;
	}

	.clip-actions form:last-child button {
		border-top-left-radius: 0;
		border-bottom-left-radius: 0;
		border-left-width: 0;
	}

	.off {
		filter: grayscale(1);
		opacity: 0.55;
	}
</style>
