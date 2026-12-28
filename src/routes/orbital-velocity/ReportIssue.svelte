<script lang="ts">
	import {
		DETAILS_LENGTH,
		ISSUE_AREAS,
		ISSUE_HAPPENS,
		ISSUE_KINDS,
		ISSUE_SEVERITIES,
		SUMMARY_LENGTH
	} from '$lib/data/orbitalVelocity/issueReports';
	import type {
		IssueArea,
		IssueHappens,
		IssueKind,
		IssueSeverity
	} from '$lib/types/orbitalVelocity';
	import { untrack } from 'svelte';
	import { loadDiscordChoice } from './discordNews';
	import GameWindow from './ui/GameWindow.svelte';
	import Segmented from './ui/Segmented.svelte';
	import Toggle from './ui/Toggle.svelte';

	interface Props {
		/** What the game knows just now, sent along with the report. */
		context: () => Record<string, unknown>;
		onclose: () => void;
	}

	let { context, onclose }: Props = $props();

	/** Taken when the window opens, so it's where the problem was rather than where the report was sent. */
	const at = untrack(() => context());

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

<GameWindow title="Report an issue" kicker="Testing" tone="tester" size="small" {onclose}>
	{#if sent !== null}
		<p class="m-0 text-white" role="status">Sent as report #{sent}. Thanks!</p>
	{:else}
		<div class="flex flex-col gap-4">
			<label class="game-labelled">
				<span class="game-label">What happened</span>
				<input
					class="game-field"
					maxlength={SUMMARY_LENGTH}
					placeholder="One line, such as: the shuttle landed inside the station"
					bind:value={summary}
					{@attach (node) => node.focus({ preventScroll: true })}
					onkeydown={(event) => event.key === 'Enter' && void send()}
				/>
			</label>
			<div class="game-labelled">
				<span class="game-label">Kind</span>
				<Segmented label="Kind" options={ISSUE_KINDS} value={kind} onpick={(id) => (kind = id)} />
			</div>
			<div class="flex flex-wrap gap-x-6 gap-y-4">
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
			</div>
			<fieldset class="game-labelled m-0 border-0 p-0">
				<legend class="game-label mb-1 p-0">Where</legend>
				<div class="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-x-4">
					{#each ISSUE_AREAS as area (area.id)}
						<label class="game-check">
							<input
								class="game-check-box"
								type="checkbox"
								checked={areas.includes(area.id)}
								onchange={() => toggleArea(area.id)}
							/>
							{area.label}
						</label>
					{/each}
				</div>
			</fieldset>
			<label class="game-labelled">
				<span class="game-label">More detail (optional)</span>
				<textarea
					class="game-field min-h-24 resize-y"
					maxlength={DETAILS_LENGTH}
					placeholder="What you were doing, what you expected, how to make it happen again"
					bind:value={details}
				></textarea>
			</label>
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
						read by whoever works on the game, and by Claude, the AI that helps with it. You have to
						be in Orb’s Discord server to get messages.
					{/if}
				</p>
			</div>
			<p class="m-0 text-sm text-orb-subtle">
				Your ship, system, place, standing, escorts and any ships you’re fighting are sent with it,
				as they were when this opened. So are your browser, graphics card, screen, options, how fast
				the game was running, recent errors and where you were if the game closed by itself last
				time. If it happened in another browser, please send it from that one if you can, or say
				which it was.
			</p>
		</div>
	{/if}
	{#snippet status()}
		{#if error}<span class="game-error" role="alert">{error}</span>{/if}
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
