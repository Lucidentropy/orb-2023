<script lang="ts">
	import { hashtag, key } from 'svelte-awesome/icons';
	import { enhance } from '$app/forms';
	import { canManageAdmin } from '$lib/admin';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import type { RelaySummary } from '$lib/types/orbotRelay';

	let { relay, newKey }: { relay: RelaySummary | null; newKey?: string } = $props();

	const readOnly = $derived(!canManageAdmin());
	const envLine = $derived(newKey ? `ORBOT_RELAY_KEY=${newKey}` : '');
	let copied = $state('');

	function when(value: string): string {
		return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	}

	async function copy() {
		await navigator.clipboard.writeText(envLine);
		copied = envLine;
	}
</script>

{#if !relay}
	<p class="m-0 text-sm text-orb-muted">Couldn't load the Claude settings.</p>
{:else}
	<section class="admin-section">
		<AdminSectionTitle
			icon={hashtag}
			title="Channel"
			about="Claude Code can read this channel and its threads, pictures included, and post in it as Orbot. It can't reach any other channel, and nothing it posts pings anyone."
		/>
		<div class="flex flex-col gap-5">
			{#if relay.canReadText === false}
				<div class="alert-warning max-w-xl">
					<p class="m-0">
						Messages come through blank until the Message Content intent is on in the Discord
						developer portal, under Bot.
					</p>
				</div>
			{/if}
			{#if relay.missing.length}
				<div class="alert-warning max-w-xl">
					<p class="m-0">Orbot needs {relay.missing.join(', ')} in this channel.</p>
				</div>
			{/if}
			{#if relay.channels}
				<form
					method="POST"
					action="?/relayChannel"
					class="flex flex-wrap items-end gap-3"
					use:enhance={() =>
						({ update }) =>
							update({ reset: false })}
				>
					<fieldset disabled={readOnly} class="contents">
						<div class="w-full sm:max-w-xs">
							<label class="admin-field-label" for="relay-channel">Channel</label>
							<select
								id="relay-channel"
								name="channel"
								class="field-input py-2.5"
								value={relay.channelId ?? ''}
							>
								<option value="">Off</option>
								{#each relay.channels as channel (channel.id)}
									<option value={channel.id}>#{channel.name}</option>
								{/each}
							</select>
						</div>
						<button class="btn-secondary btn-lg">Save</button>
					</fieldset>
				</form>
			{:else}
				<p class="m-0 text-sm text-orb-muted">
					The relay is {relay.channelId ? 'on' : 'off'}. Orbot has to be online here to change the
					channel.
				</p>
			{/if}
			<p class="m-0 text-sm text-orb-muted">
				{relay.notes
					? `Last change notes: v${relay.notes.version}, posted ${when(relay.notes.at)}.`
					: 'No change notes posted yet.'}
			</p>
		</div>
	</section>

	<section class="admin-section">
		<AdminSectionTitle
			icon={key}
			title="Key"
			about="Each computer Claude Code runs on needs this in the .env of its clanorb checkout. There's one key at a time, so a new one stops the old one working."
		/>
		<div class="flex flex-col gap-5">
			{#if newKey}
				<div class="w-full max-w-xl">
					<label class="admin-field-label" for="relay-key">Line for .env</label>
					<div class="flex flex-wrap gap-3">
						<input
							id="relay-key"
							class="field-input min-w-0 flex-1 font-mono"
							readonly
							value={envLine}
							onfocus={(e) => e.currentTarget.select()}
						/>
						<button type="button" class="btn-secondary btn-lg" onclick={copy}
							>{copied === envLine ? 'Copied' : 'Copy'}</button
						>
					</div>
					<p class="field-hint">It's only shown this once.</p>
				</div>
			{/if}
			<p class="m-0 text-sm text-orb-muted">
				{relay.keyMadeAt ? `Current key made ${when(relay.keyMadeAt)}.` : 'No key yet.'}
			</p>
			<div class="flex flex-wrap gap-3">
				<form
					method="POST"
					action="?/relayKey"
					use:enhance={({ cancel }) => {
						if (relay.keyMadeAt && !confirm('Make a new key? The current one stops working.'))
							cancel();
					}}
				>
					<fieldset disabled={readOnly} class="contents">
						<button class="btn-secondary btn-lg">New key</button>
					</fieldset>
				</form>
				{#if relay.keyMadeAt}
					<form
						method="POST"
						action="?/relayKeyRemove"
						use:enhance={({ cancel }) => {
							if (!confirm('Remove the key? Claude loses access until there is a new one.'))
								cancel();
						}}
					>
						<fieldset disabled={readOnly} class="contents">
							<button class="btn-danger btn-lg">Remove key</button>
						</fieldset>
					</form>
				{/if}
			</div>
		</div>
	</section>
{/if}
