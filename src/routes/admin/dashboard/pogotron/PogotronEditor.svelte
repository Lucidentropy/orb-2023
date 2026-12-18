<script lang="ts">
	import { tick } from 'svelte';
	import { deserialize, enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { fade } from 'svelte/transition';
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
	const UNCONFIRMED = '\u0000unconfirmed';
	const readOnly = $derived(!canManageAdmin());

	let addOpen = $state(false);
	let addForm = $state<HTMLFormElement | null>(null);
	let urlInput = $state<HTMLInputElement | null>(null);
	let newGame = $state('');
	let newUrl = $state('');
	let added = $state<{ game: string; domain: string; token: string; confirmedUrl: string | null } | null>(null);
	let renameFrom = $state('');
	let renameTo = $state('');
	let renameError = $state('');
	let renaming = $state(false);
	let renameInput = $state<HTMLInputElement | null>(null);
	let renameButton = $state<HTMLButtonElement | null>(null);

	let sort = $state<'fewest' | 'most' | 'name'>('name');
	let search = $state('');
	let selected = $state('');
	let playingId = $state<number | null>(null);
	let slideshow = $state(true);
	/** The slideshow sits out the Disabled view, where most clips fail and it would skip through them forever. */
	const advancing = $derived(slideshow && selected !== DISABLED);

	const active = $derived(clips.filter((c) => !c.disabledDate));
	const disabled = $derived(clips.filter((c) => c.disabledDate));
	/** Addresses saved since the page loaded, so the Unconfirmed URL view updates without a reload. */
	let confirmedNow = $state<Record<string, string>>({});
	const unconfirmed = $derived(
		active.filter((c) => c.id === playingId || !(c.confirmedUrl || confirmedNow[c.domain + c.token]))
	);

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
		selected === DISABLED
			? disabled
			: selected === UNCONFIRMED
				? unconfirmed
				: selected
					? clips.filter((c) => c.game === selected)
					: active
	);
	const playing = $derived(shown.find((c) => c.id === playingId) ?? null);
	const playingIndex = $derived(playing ? shown.indexOf(playing) : -1);

	function pick(game: string) {
		selected = game;
		manual = false;
		playingId = shown[0]?.id ?? null;
		if (game && game !== DISABLED && game !== UNCONFIRMED) newGame = game;
	}

	let clipList = $state<HTMLUListElement | null>(null);

	$effect(() => {
		const row = playingId === null ? null : clipList?.querySelector<HTMLElement>(`[data-clip="${playingId}"]`);
		if (!clipList || !row) return;
		const top = row.offsetTop - clipList.offsetTop;
		const bottom = top + row.offsetHeight;
		if (top < clipList.scrollTop) clipList.scrollTo({ top, behavior: 'smooth' });
		else if (bottom > clipList.scrollTop + clipList.clientHeight)
			clipList.scrollTo({ top: bottom - clipList.clientHeight, behavior: 'smooth' });
	});

	let checkNotice = $state('');
	let noticeTimer: ReturnType<typeof setTimeout> | undefined;

	function showNotice(text: string) {
		checkNotice = text;
		clearTimeout(noticeTimer);
		noticeTimer = setTimeout(() => (checkNotice = ''), 5000);
	}

	/** When a preview fails on every address, has the server check the clip and disable it if it's gone. */
	async function previewFailed(clip: PogotronClip) {
		let result: string | undefined;
		if (!clip.disabledDate && !readOnly) {
			const body = new FormData();
			body.set('id', String(clip.id));
			try {
				const res = await fetch('?/check', { method: 'POST', body, headers: { 'x-sveltekit-action': 'true' } });
				const action = deserialize(await res.text());
				if (action.type === 'success') result = action.data?.checked as string | undefined;
			} catch {
				result = undefined;
			}
			showNotice(
				result === 'disabled'
					? `${clip.token} didn't load from any address and was disabled.`
					: result === 'working'
						? `${clip.token} failed here but the server found a working address. Try it again.`
						: `${clip.token} didn't load, and the server couldn't tell why. It's still in rotation.`
			);
		}
		if (advancing && playingId === clip.id) {
			if (result === 'disabled') step(1, true);
			else setTimeout(() => playingId === clip.id && advancing && step(1, true), 1500);
		}
		if (result === 'disabled' || result === 'working') await invalidateAll();
	}

	/** Moves through the clips; auto is true when the slideshow moves on by itself. */
	function step(by: number, auto = false) {
		manual = !auto;
		if (!shown.length) return;
		playingId = shown[(playingIndex + by + shown.length) % shown.length].id;
	}

	async function openAdd() {
		addOpen = true;
		await tick();
		(newGame ? urlInput : document.getElementById('pogo-game'))?.focus();
	}

	async function openRename() {
		renameFrom = selected;
		renameTo = selected;
		renameError = '';
		await tick();
		renameInput?.focus();
		renameInput?.select();
	}

	function closeRename() {
		if (renaming) return;
		renameFrom = '';
		renameButton?.focus();
	}

	async function pasteLink(event: ClipboardEvent) {
		const text = event.clipboardData?.getData('text').trim();
		if (!text) return;
		event.preventDefault();
		newUrl = text;
		await tick();
		if (newGame.trim()) addForm?.requestSubmit();
	}

	let manual = false;

	/** A preview loaded: saves its address, and puts an auto-disabled clip back in rotation when it was opened by hand. */
	async function previewLoaded(clip: PogotronClip, url: string) {
		if (clip.disabledReason !== 'auto' || !clip.disabledDate || !manual || readOnly) {
			if (url !== clip.confirmedUrl) saveSource(clip, url);
			return;
		}
		const body = new FormData();
		body.set('id', String(clip.id));
		body.set('url', url);
		const res = await fetch('?/reactivate', { method: 'POST', body, headers: { 'x-sveltekit-action': 'true' } }).catch(() => null);
		if (res?.ok && deserialize(await res.text()).type === 'success') {
			showNotice(`${clip.token} loaded and is back in rotation.`);
			await invalidateAll();
		}
	}

	/** Saves the address an admin preview played from, through the admin action rather than the public endpoint. */
	async function saveSource(clip: { domain: string; token: string }, url: string) {
		const body = new FormData();
		body.set('domain', clip.domain);
		body.set('token', clip.token);
		body.set('url', url);
		const res = await fetch('?/confirm', { method: 'POST', body, headers: { 'x-sveltekit-action': 'true' } }).catch(() => null);
		const result = res ? deserialize(await res.text()) : null;
		if (result?.type === 'success') confirmedNow[clip.domain + clip.token] = url;
		else showNotice(`Couldn't save the address for ${clip.token}.`);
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
				<button type="button" class="btn-filter game-chip" aria-pressed={selected === UNCONFIRMED} onclick={() => pick(UNCONFIRMED)}>
					Unconfirmed URL <span class="chip-count">{unconfirmed.length}</span>
				</button>
			</div>
		</div>

		<div class="mt-2 flex flex-wrap items-baseline justify-between gap-2">
			<div class="flex flex-wrap items-baseline gap-2">
				<h3 class="m-0 text-white">{selected === DISABLED ? 'Disabled clips' : selected === UNCONFIRMED ? 'Clips with an unconfirmed URL' : selected || 'All clips in rotation'}</h3>
				{#if !readOnly && selected && selected !== DISABLED && selected !== UNCONFIRMED}
					<button type="button" class="btn-link text-xs text-orb-muted hover:text-white" aria-haspopup="dialog" aria-label={`Rename ${selected}`} onclick={openRename} bind:this={renameButton}>rename</button>
				{/if}
			</div>
			<span class="text-sm text-orb-muted">{shown.length} {shown.length === 1 ? 'clip' : 'clips'}</span>
		</div>

		<div class="grid gap-6 lg:grid-cols-[minmax(0,22rem)_1fr] lg:items-start">
			<ul class="m-0 flex max-h-[40rem] list-none flex-col overflow-y-auto p-0" bind:this={clipList}>
				{#each shown as clip (clip.id)}
					<li class="clip-row" class:off={clip.disabledDate} class:current={clip.id === playingId} data-clip={clip.id}>
						<button type="button" class="btn-ghost clip-pick" onclick={() => {
								manual = true;
								playingId = clip.id;
							}}>
							<span class="font-mono text-white">{clip.token}</span>
							{#if !selected || selected === DISABLED || selected === UNCONFIRMED}<span class="text-xs text-orb-subtle">{clip.game}</span>{/if}
							{#if clip.disabledDate}
								<span class="text-xs text-orb-subtle">{clip.disabledReason === 'auto' ? 'Auto-disabled' : 'Disabled'} {day(clip.disabledDate)}</span>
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
					<div class="player-frame group relative">
						{#key playing.id}
							<ClipPlayer
								domain={playing.domain}
								token={playing.token}
								confirmedUrl={playing.confirmedUrl}
								onsource={(url) => playing && previewLoaded(playing, url)}
								loop={!advancing}
								onended={() => advancing && step(1, true)}
								onfailed={() => playing && previewFailed(playing)}
							/>
						{/key}
						<button type="button" class="btn-ghost side-btn left-0" onclick={() => step(-1)} aria-label="Previous clip">◀</button>
						<button type="button" class="btn-ghost side-btn right-0" onclick={() => step(1)} aria-label="Next clip">▶</button>
						{#if checkNotice}
							<div class="alert-info notice absolute inset-x-3 top-3 z-10 shadow-panel" role="status" transition:fade={{ duration: 300 }}>{checkNotice}</div>
						{/if}
					</div>
					<nav class="pager justify-center" aria-label="Clips">
						<button type="button" class="pager-btn" onclick={() => step(-1)} aria-label="Previous clip">◀</button>
						<span class="px-2 text-sm text-orb-muted">{playingIndex + 1} of {shown.length}</span>
						<button type="button" class="pager-btn" onclick={() => step(1)} aria-label="Next clip">▶</button>
					</nav>
					<label class="check self-center" title={selected === DISABLED ? "Off in the Disabled view" : undefined}>
						<input type="checkbox" class="check-input" bind:checked={slideshow} disabled={selected === DISABLED} />
						Auto slideshow
					</label>
				{:else}
					<div class="flex aspect-video items-center justify-center rounded border border-border-faint text-orb-muted">Pick a clip to watch it.</div>
				{/if}
			</div>
		</div>
	</section>
</div>

<Modal open={!!renameFrom} onclose={closeRename} labelledby="pogo-rename-title">
	<form
		method="POST"
		action="?/rename"
		class="flex flex-col gap-4 p-6"
		use:enhance={() => {
			const oldGame = renameFrom;
			renameError = '';
			renaming = true;
			return async ({ result, update }) => {
				try {
					if (result.type === 'failure') {
						renameError = String(result.data?.renameError ?? 'Could not rename the game.');
						return;
					}
					if (result.type !== 'success' || typeof result.data?.renamedGame !== 'string') {
						renameError = 'Could not rename the game.';
						return;
					}
					const name = result.data.renamedGame;
					await update({ reset: false });
					if (selected === oldGame) selected = name;
					if (newGame === oldGame) newGame = name;
					if (added?.game === oldGame) added.game = name;
					renameFrom = '';
					await tick();
					renameButton?.focus();
				} finally {
					renaming = false;
				}
			};
		}}
	>
		<h2 id="pogo-rename-title" class="m-0 text-white">Rename game</h2>
		{#if renameError}<div class="alert-danger" role="alert">{renameError}</div>{/if}
		<input type="hidden" name="oldGame" value={renameFrom} />
		<div>
			<label class="admin-field-label" for="pogo-rename-game">Game name</label>
			<input id="pogo-rename-game" name="newGame" class="field-input" required maxlength={100} bind:this={renameInput} bind:value={renameTo} disabled={renaming} />
		</div>
		<div class="flex justify-end gap-2">
			<button type="button" class="btn-ghost" onclick={closeRename} disabled={renaming}>Cancel</button>
			<button type="submit" class="btn-primary" disabled={renaming}>Rename</button>
		</div>
	</form>
</Modal>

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
							added = {
								game,
								domain: String(result.data.domain),
								token: String(result.data.token),
								confirmedUrl: (result.data.confirmedUrl as string | null) ?? null
							};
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
					{#key added.token}
						<ClipPlayer
							domain={added.domain}
							token={added.token}
							confirmedUrl={added.confirmedUrl}
							onsource={(url) => url !== added?.confirmedUrl && saveSource(added!, url)}
						/>
					{/key}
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

	.notice {
		--tint: color-mix(in srgb, var(--orb-highlight) 8%, transparent);
		background-color: var(--color-bg-deep);
		background-image: linear-gradient(var(--tint), var(--tint));
	}

	.side-btn {
		position: absolute;
		top: 50%;
		translate: 0 -50%;
		z-index: 5;
		padding: 1.25rem 0.75rem;
		border: 0;
		color: #fff;
		background: rgba(0, 0, 0, 0.45);
		opacity: 0;
		transition: opacity 0.2s ease;
	}

	.player-frame:hover .side-btn,
	.side-btn:focus-visible {
		opacity: 1;
	}

	.side-btn:hover {
		background: rgba(0, 0, 0, 0.7);
	}

	.off {
		filter: grayscale(1);
		opacity: 0.55;
	}
</style>
