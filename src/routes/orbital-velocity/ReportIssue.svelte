<script lang="ts">
	import {
		DETAILS_LENGTH,
		ISSUE_AREAS,
		ISSUE_HAPPENS,
		ISSUE_KINDS,
		ISSUE_PROMPTS,
		ISSUE_SEVERITIES,
		SUMMARY_LENGTH
	} from '$lib/data/orbitalVelocity/issueReports';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type {
		IssueArea,
		IssueHappens,
		IssueKind,
		IssueSeverity,
		ShipClassId
	} from '$lib/types/orbitalVelocity';
	import { untrack } from 'svelte';
	import { loadDiscordChoice } from './discordNews';
	import GameWindow from './ui/GameWindow.svelte';
	import IssueIcon from './ui/IssueIcon.svelte';
	import Segmented from './ui/Segmented.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';
	import Toggle from './ui/Toggle.svelte';

	interface Props {
		/** What the game knows just now, sent along with the report. */
		context: () => Record<string, unknown>;
		onclose: () => void;
	}

	let { context, onclose }: Props = $props();

	/** Taken when the window opens, so it's where the problem was rather than where the report was sent. */
	const at = untrack(() => context());

	const ship = SHIPS[at.ship as ShipClassId]?.name;
	const fps = (at.performance as { fps: number } | null)?.fps;
	const errors = (at.errors as unknown[] | undefined)?.length ?? 0;
	const recentErrors = `${errors || 'no'} recent ${errors === 1 ? 'error' : 'errors'}`;

	let kind = $state<IssueKind>('bug');
	let severity = $state<IssueSeverity>('annoying');
	let happens = $state<IssueHappens>('sometimes');
	let areas = $state<IssueArea[]>([]);
	let summary = $state('');
	let details = $state('');
	let mayMessage = $state(false);
	/** Null until it's known. */
	let linked = $state<boolean | null>(null);
	let sending = $state(false);
	let error = $state('');
	let sent = $state<number | null>(null);

	const prompt = $derived(ISSUE_PROMPTS[kind]);

	loadDiscordChoice().then(
		(choice) => (linked = choice.linked),
		() => {}
	);

	function toggleArea(area: IssueArea) {
		areas = areas.includes(area) ? areas.filter((one) => one !== area) : [...areas, area];
	}

	async function send() {
		if (!summary.trim() || sending) return;
		sending = true;
		error = '';
		try {
			const res = await fetch('/api/orbital-velocity/reports', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					kind,
					severity,
					happens,
					areas,
					summary,
					details,
					mayMessage,
					context: at
				}),
				signal: AbortSignal.timeout(10_000)
			});
			const body = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(body.message ?? `The server said ${res.status}.`);
			sent = body.id;
		} catch (err) {
			error = err instanceof Error ? err.message : 'It could not be sent.';
		} finally {
			sending = false;
		}
	}
</script>

<GameWindow
	title="Report an issue"
	kicker="Testing"
	tone="tester"
	size={sent === null ? 'medium' : 'small'}
	{onclose}
>
	{#if sent !== null}
		<div class="game-empty" role="status">
			<StatusIcon icon="held" class="size-12 text-orb-highlight" />
			<span class="text-2xl text-white">Report #{sent} sent. Thanks!</span>
			{#if mayMessage}<span class="text-base">Orbot can message you about it on Discord.</span>{/if}
		</div>
	{:else}
		<div class="grid flex-1 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
			<div class="flex min-w-0 flex-col gap-4">
				<div class="grid grid-cols-3 gap-2 sm:grid-cols-6" role="group" aria-label="Kind">
					{#each ISSUE_KINDS as { id, label } (id)}
						<button
							type="button"
							class="game-tile game-card items-center! justify-center text-center! leading-tight!"
							aria-pressed={id === kind}
							onclick={() => (kind = id)}
						>
							<IssueIcon icon={id} class="size-7" />
							<span>{label}</span>
						</button>
					{/each}
				</div>
				<label class="game-labelled">
					<span class="flex justify-between">
						<span class="game-label">{prompt.title}</span>
						<span class="game-label tabular-nums" aria-hidden="true"
							>{summary.length}/{SUMMARY_LENGTH}</span
						>
					</span>
					<input
						class="game-field min-h-(--game-control)! text-lg!"
						maxlength={SUMMARY_LENGTH}
						placeholder={prompt.example}
						bind:value={summary}
						{@attach (node) => node.focus({ preventScroll: true })}
						onkeydown={(event) => event.key === 'Enter' && void send()}
					/>
				</label>
				<label class="game-labelled flex-1">
					<span class="game-label">More detail (optional)</span>
					<textarea
						class="game-field min-h-20 flex-1 resize-none"
						maxlength={DETAILS_LENGTH}
						placeholder={prompt.details}
						bind:value={details}
					></textarea>
				</label>
				<div class="game-labelled">
					<span class="game-label">How bad</span>
					<Segmented
						label="How bad"
						options={ISSUE_SEVERITIES}
						value={severity}
						onpick={(id) => (severity = id)}
					/>
				</div>
				<div class="game-labelled">
					<span class="game-label">How often</span>
					<Segmented
						label="How often"
						options={ISSUE_HAPPENS}
						value={happens}
						onpick={(id) => (happens = id)}
					/>
				</div>
				{#if kind === 'slow' || severity === 'crash'}
					<p class="m-0 text-sm text-orb-subtle">
						If it happened in another browser, please send this from that one, or say which it was.
					</p>
				{/if}
			</div>
			<div class="flex min-w-0 flex-col gap-4">
				<fieldset class="m-0 border-0 p-0">
					<legend class="game-label mb-1 p-0">Where (optional)</legend>
					<div class="grid sm:max-lg:grid-cols-2">
						{#each ISSUE_AREAS as area (area.id)}
							<label class="game-check">
								<input
									class="game-check-box"
									type="checkbox"
									checked={areas.includes(area.id)}
									onchange={() => toggleArea(area.id)}
								/>
								<IssueIcon icon={area.id} />
								{area.label}
							</label>
						{/each}
					</div>
				</fieldset>
				<div class="game-labelled">
					<span class="game-label">Sent with it</span>
					<p class="m-0 text-white">
						{[ship, fps !== undefined && `${Math.round(fps)} FPS`, recentErrors]
							.filter(Boolean)
							.join(', ')}
					</p>
					<details class="text-sm">
						<summary class="cursor-pointer hover:text-white">Everything that’s sent</summary>
						<p class="m-0 mt-1">
							Your ship, system, place, standing, escorts and any ships you’re fighting, as they
							were when this opened. Also your browser, graphics card, screen, options, how fast the
							game was running, recent errors and where you were if the game closed by itself last
							time.
						</p>
					</details>
				</div>
				<div>
					<Toggle
						label="Orbot may message me on Discord about this"
						checked={mayMessage}
						disabled={!linked}
						onchange={(on) => (mayMessage = on)}
					/>
					<p class="m-0 text-sm text-orb-subtle">
						{#if linked === false}
							You need Discord linked to your Orb account for that.
						{:else}
							It may ask you a question, and it can tell you when a fix is live. What you answer is
							read by whoever works on the game, and by Claude, the AI that helps with it. You have
							to be in Orb’s Discord server to get messages.
						{/if}
					</p>
				</div>
			</div>
		</div>
	{/if}
	{#snippet status()}
		{#if error}
			<span class="game-error" role="alert">{error}</span>
		{:else if sent === null && !summary.trim()}
			One line is enough to send it.
		{/if}
	{/snippet}
	{#snippet actions()}
		{#if sent !== null}
			<button class="game-btn-primary" onclick={onclose}>Close</button>
		{:else}
			<button class="game-btn-secondary" onclick={onclose}>Cancel</button>
			<button class="game-btn-primary" disabled={!summary.trim() || sending} onclick={send}
				>{sending ? 'Sending…' : 'Send report'}</button
			>
		{/if}
	{/snippet}
</GameWindow>
