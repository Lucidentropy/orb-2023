<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import {
		DETAILS_LENGTH,
		ISSUE_AREAS,
		ISSUE_HAPPENS,
		ISSUE_KINDS,
		ISSUE_PROMPTS,
		ISSUE_SEVERITIES,
		SUMMARY_LENGTH
	} from '$lib/data/orbitalVelocity/issueReports';
	import { BOUNTY } from '$lib/data/orbitalVelocity/mail';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type {
		IssueArea,
		IssueSeverity,
		ShipClassId,
		TopReporter
	} from '$lib/types/orbitalVelocity';
	import { untrack } from 'svelte';
	import { loadDiscordChoice } from './discordNews';
	import { reportDraft as draft } from './reportDraft.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import HoverTip from './ui/HoverTip.svelte';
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

	/** Taken when a report is started, so it's where the problem was rather than where the report was sent. */
	function takeContext() {
		draft.context = context();
	}
	untrack(() => {
		if (!draft.started) takeContext();
	});

	const at = $derived(draft.context);
	const ship = $derived(SHIPS[at.ship as ShipClassId]?.name);
	const fps = $derived((at.performance as { fps: number } | null)?.fps);
	const errors = $derived((at.errors as unknown[] | undefined)?.length ?? 0);
	const recentErrors = $derived(`${errors || 'no'} recent ${errors === 1 ? 'error' : 'errors'}`);

	let summaryField = $state<HTMLInputElement>();
	/** Null until it's known. */
	let linked = $state<boolean | null>(null);
	let topReporters = $state.raw<TopReporter[]>([]);
	let error = $state('');
	let sent = $state<{ id: number; mayMessage: boolean } | null>(null);

	const SEVERITY_COLORS: Record<IssueSeverity, string> = {
		minor: 'var(--orb-highlight)',
		annoying: 'var(--orb-warning)',
		blocking: 'color-mix(in srgb, var(--orb-warning) 45%, var(--orb-danger))',
		crash: 'var(--orb-danger)'
	};
	const severities = ISSUE_SEVERITIES.map((one) => ({ ...one, color: SEVERITY_COLORS[one.id] }));

	const prompt = $derived(ISSUE_PROMPTS[draft.kind]);

	loadDiscordChoice().then(
		(choice) => (linked = choice.linked),
		() => {}
	);

	fetch('/api/orbital-velocity/reports/top', { signal: AbortSignal.timeout(10_000) })
		.then((res) => (res.ok ? res.json() : []))
		.then(
			(top: TopReporter[]) => (topReporters = top),
			() => {}
		);

	function toggleArea(area: IssueArea) {
		draft.areas = draft.areas.includes(area)
			? draft.areas.filter((one) => one !== area)
			: [...draft.areas, area];
	}

	function discard() {
		draft.clear();
		error = '';
		takeContext();
		summaryField?.focus({ preventScroll: true });
	}

	async function send() {
		if (!draft.summary.trim() || draft.sending) return;
		const { kind, severity, happens, areas, summary, details, mayMessage } = draft;
		draft.sending = true;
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
			sent = { id: body.id, mayMessage };
			draft.clear();
		} catch (err) {
			error = err instanceof Error ? err.message : 'It could not be sent.';
		} finally {
			draft.sending = false;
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
			<span class="text-2xl text-white">Report #{sent.id} sent. Thanks!</span>
			{#if sent.mayMessage}<span class="text-base">Orbot can message you about it on Discord.</span
				>{/if}
		</div>
	{:else}
		<div class="report grid flex-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
			<div class="flex min-w-0 flex-col gap-5">
				<div class="grid grid-cols-3 gap-2 sm:grid-cols-6" role="group" aria-label="Kind">
					{#each ISSUE_KINDS as { id, label } (id)}
						<button
							type="button"
							class="game-tile game-card items-center! justify-center text-center! leading-tight!"
							aria-pressed={id === draft.kind}
							onclick={() => (draft.kind = id)}
						>
							<IssueIcon icon={id} class="size-7" />
							<span class="text-white">{label}</span>
						</button>
					{/each}
				</div>
				<label class="game-labelled">
					<span class="flex items-baseline justify-between">
						<span class="text-lg text-white">{prompt.title}</span>
						<span class="text-sm text-(--orb-subtle) tabular-nums" aria-hidden="true"
							>{draft.summary.length}/{SUMMARY_LENGTH}</span
						>
					</span>
					<input
						class="game-field min-h-(--game-control)! text-lg!"
						maxlength={SUMMARY_LENGTH}
						placeholder={prompt.example}
						bind:this={summaryField}
						bind:value={draft.summary}
						{@attach (node) => node.focus({ preventScroll: true })}
						onkeydown={(event) => event.key === 'Enter' && void send()}
					/>
				</label>
				<label class="game-labelled flex-1">
					<span class="text-lg text-white"
						>More detail <span class="text-sm text-(--orb-subtle)">optional</span></span
					>
					<textarea
						class="game-field min-h-20 flex-1 resize-none"
						maxlength={DETAILS_LENGTH}
						placeholder={prompt.details}
						bind:value={draft.details}
					></textarea>
				</label>
				<div class="game-labelled">
					<span class="text-lg text-white">How bad</span>
					<Segmented
						label="How bad"
						options={severities}
						value={draft.severity}
						onpick={(id) => (draft.severity = id)}
					/>
				</div>
				<div class="game-labelled">
					<span class="text-lg text-white">How often</span>
					<Segmented
						label="How often"
						options={ISSUE_HAPPENS}
						value={draft.happens}
						onpick={(id) => (draft.happens = id)}
					/>
				</div>
			</div>
			<div class="flex min-w-0 flex-col gap-3 bg-(--game-bar) p-3">
				<fieldset class="m-0 border-0 p-0">
					<legend class="mb-1 p-0 text-lg text-white">
						Where <span class="text-sm text-(--orb-subtle)">optional</span>
					</legend>
					<div class="grid sm:max-lg:grid-cols-2">
						{#each ISSUE_AREAS as area (area.id)}
							<label class="game-check">
								<input
									class="game-check-box"
									type="checkbox"
									checked={draft.areas.includes(area.id)}
									onchange={() => toggleArea(area.id)}
								/>
								<IssueIcon icon={area.id} class="size-4 text-orb-highlight" />
								{area.label}
							</label>
						{/each}
					</div>
				</fieldset>
				<div class="game-labelled game-rule">
					<span class="text-lg text-white">Sent with it</span>
					<p class="m-0">
						{[ship, fps !== undefined && `${Math.round(fps)} FPS`, recentErrors]
							.filter(Boolean)
							.join(', ')}
					</p>
					<details class="text-sm">
						<summary class="cursor-pointer text-orb-highlight hover:text-white"
							>Everything that’s sent</summary
						>
						<p class="m-0 mt-1">
							Your ship, system, place, standing, escorts and any ships you’re fighting, as they
							were when you started this report. Also your browser, graphics card, screen, options,
							how fast the game was running, recent errors and where you were if the game closed by
							itself last time.
						</p>
					</details>
				</div>
				<div class="game-rule">
					<Toggle
						label="Orbot may message me on Discord"
						checked={draft.mayMessage}
						disabled={!linked}
						onchange={(on) => (draft.mayMessage = on)}
					/>
					<p class="m-0 text-sm text-(--orb-subtle)">
						{#if linked === false}
							You need Discord linked to your Orb account for that.
						{:else}
							It may ask about this report, or tell you when a fix is live. Your answers are read by
							whoever works on the game, and by Claude, the AI that helps with it. You have to be in
							Orb’s Discord server.
						{/if}
					</p>
				</div>
				{#if topReporters.length}
					<div class="mt-auto text-sm leading-tight text-(--orb-subtle)">
						<span id="top-reporters">Top 3 Bug Reporters</span>
						<ol class="m-0 mt-1 list-none p-0" aria-labelledby="top-reporters">
							{#each topReporters as { name, reports }, i (i)}
								<li class="flex justify-between gap-3">
									<span class="truncate">{name}</span>
									<span class="tabular-nums">{reports}</span>
								</li>
							{/each}
						</ol>
					</div>
				{/if}
				<HoverTip reachable class={['self-end', !topReporters.length && 'mt-auto']}>
					<button type="button" class="bounty">
						<span class="game-label">Bug bounty</span>
						<span class="text-2xl leading-none text-(--orb-success) tabular-nums"
							>{formatCredits(BOUNTY)}</span
						>
					</button>
					{#snippet tip()}
						<span class="block border border-border bg-bg-deep px-3 py-1.5 text-base">
							You get this for each bug you report that gets fixed. It comes in a letter you can
							pick up at a Port authority.
						</span>
					{/snippet}
				</HoverTip>
			</div>
		</div>
	{/if}
	{#snippet status()}
		{#if error}
			<span class="game-error" role="alert">{error}</span>
		{:else if sent === null && !draft.summary.trim()}
			One line is enough to send it.
		{/if}
	{/snippet}
	{#snippet actions()}
		{#if sent !== null}
			<button class="game-btn-primary" onclick={onclose}>Close</button>
		{:else}
			{#if draft.started}
				<button class="game-btn-secondary" disabled={draft.sending} onclick={discard}
					>Discard</button
				>
			{/if}
			<button class="game-btn-secondary" onclick={onclose}>Close</button>
			<button
				class="game-btn-primary"
				disabled={!draft.summary.trim() || draft.sending}
				onclick={send}>{draft.sending ? 'Sending…' : 'Send report'}</button
			>
		{/if}
	{/snippet}
</GameWindow>

<style>
	/* Gray for what's only read, so that blue is left for what can be pressed. */
	.report {
		--orb-muted: color-mix(in srgb, white 60%, #8f9bab);
		--orb-subtle: color-mix(in srgb, white 12%, #8f9bab);
	}

	.report .game-field::placeholder {
		color: color-mix(in srgb, var(--orb-subtle) 80%, black);
	}

	button.bounty {
		display: flex;
		align-items: baseline;
		gap: 0.75rem;
		min-height: 0;
		padding: 0;
		border: 0;
		background: none;
		cursor: help;
		font: inherit;
		letter-spacing: normal;
		text-transform: none;
	}
</style>
