<script lang="ts">
	import { onMount } from 'svelte';
	import type { SubmitFunction } from '@sveltejs/kit';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { enhance } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import {
		android,
		clockO,
		commentO,
		envelopeO,
		smileO,
		headphones,
		history,
		lock,
		plug,
		puzzlePiece,
		server,
		tags,
		thumbsUp,
		users as usersIcon,
		volumeUp
	} from 'svelte-awesome/icons';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import {
		ACTIVITY_GROUPS,
		GREETING_LIMIT,
		ORBOT_STATES,
		ORBOT_TABS,
		type OrbotTab
	} from '$lib/data/admin/orbot';
	import {
		FLAG_MESSAGE_COOLDOWN_HOURS,
		FLAG_MESSAGE_DELAY_SECONDS,
		FLAG_MESSAGES
	} from '$lib/data/admin/orbotFlagMessages';
	import { openDiscordModal } from '$lib/stores/discord.svelte';
	import type {
		OrbotActivityReport,
		OrbotCopy,
		OrbotEmojiUsage,
		OrbotGreeting,
		OrbotGuild,
		OrbotHolder,
		OrbotMember,
		OrbotStatus
	} from '$lib/types/orbot';
	import type { LfgSummary } from '$lib/types/orbotLfg';
	import type { RelaySummary } from '$lib/types/orbotRelay';
	import { FLAG_NAMES, FLAGS } from '$lib/types/auth';
	import { canManageAdmin } from '$lib/admin';
	import LfgPanel from './LfgPanel.svelte';
	import RelayPanel from './RelayPanel.svelte';

	let {
		data,
		form
	}: {
		data: {
			tab: OrbotTab;
			status: OrbotStatus;
			elsewhere: OrbotHolder | null;
			guild: OrbotGuild | null;
			q: string;
			page: number;
			pages: number;
			pageSize: number;
			total: number;
			members: OrbotMember[];
			activity: OrbotActivityReport | null;
			emoji: OrbotEmojiUsage[];
			words: string[];
			greeting: OrbotGreeting | null;
			lfg: LfgSummary | null;
			relay: RelaySummary | null;
		};
		form: { message?: string; done?: string; relayKey?: string } | null;
	} = $props();

	const PRESENCE: Record<NonNullable<OrbotMember['status']>, { label: string; tone: string }> = {
		online: { label: 'Online', tone: 'text-success' },
		idle: { label: 'Idle', tone: 'text-warning' },
		dnd: { label: 'Busy', tone: 'text-danger' },
		offline: { label: 'Offline', tone: 'text-orb-subtle' }
	};

	const LOG_TONES = {
		info: 'text-white',
		warn: 'text-warning',
		error: 'text-danger',
		event: 'font-mono text-xs break-all text-orb-muted'
	};

	const status = $derived(data.status);
	const guild = $derived(data.guild);
	const stateInfo = $derived(ORBOT_STATES[status.state]);
	const busy = $derived(status.state === 'starting' || status.state === 'reconnecting');
	const running = $derived(busy || status.state === 'online');
	const recording = $derived(!!status.recordingUntil);
	const elsewhere = $derived(data.elsewhere);
	const missingRoomPermissions = $derived(
		guild
			? [
					!guild.rooms.canManage && 'Manage Channels',
					!guild.rooms.canMove && 'Move Members'
				].filter(Boolean)
			: []
	);
	const visibleTabs = $derived(ORBOT_TABS.filter((tab) => guild || !('needsServer' in tab)));
	const assignableRoles = $derived(guild ? guild.roles.filter((role) => role.assignable) : []);
	const activity = $derived(data.activity);
	const SOURCES = {
		message: { icon: commentO, label: 'Posted' },
		reaction: { icon: smileO, label: 'Reacted' },
		voice: { icon: volumeUp, label: 'In voice' }
	};
	const groupCounts = $derived(
		ACTIVITY_GROUPS.map((_, g) => activity?.members.filter((m) => m.group === g).length ?? 0)
	);
	const fastPoll = $derived(
		busy ||
			(recording && data.tab === 'activity') ||
			(data.tab === 'reactivate' && !!activity?.scanning)
	);

	let refreshing = $state(false);
	let now = $state(Date.now());

	const facts = $derived(
		guild
			? [
					{ label: 'Members', value: guild.memberCount.toLocaleString() },
					{ label: 'Online', value: guild.online === null ? '—' : guild.online.toLocaleString() },
					{ label: 'In voice', value: guild.inVoice.toLocaleString() },
					{ label: 'Bots', value: guild.bots.toLocaleString() },
					{ label: 'Roles', value: guild.roles.length.toLocaleString() }
				]
			: []
	);

	const tabCounts = $derived<Partial<Record<OrbotTab, number>>>(
		guild ? { roles: guild.roles.length, members: guild.memberCount } : {}
	);

	const first = $derived(data.total === 0 ? 0 : (data.page - 1) * data.pageSize + 1);
	const last = $derived(Math.min(data.page * data.pageSize, data.total));

	/** Page numbers to show: the first, the last, and two either side of the current one. */
	const pageList = $derived.by(() => {
		const list: (number | null)[] = [];
		for (let p = 1; p <= data.pages; p++) {
			if (p === 1 || p === data.pages || Math.abs(p - data.page) <= 2) list.push(p);
			else if (list.at(-1) !== null) list.push(null);
		}
		return list;
	});

	// Status lives in the site's memory, so polling it costs Discord nothing. Faster while a connection is settling.
	onMount(() => {
		let timer: ReturnType<typeof setTimeout>;
		const tick = async () => {
			now = Date.now();
			if (document.visibilityState === 'visible') await invalidate('orbot:status');
			timer = setTimeout(tick, fastPoll ? 3000 : 30000);
		};
		timer = setTimeout(tick, fastPoll ? 3000 : 30000);
		return () => clearTimeout(timer);
	});

	function withParams(changes: Record<string, string | null>): string {
		const params = new URLSearchParams(page.url.searchParams);
		for (const [key, value] of Object.entries(changes)) {
			if (value === null) params.delete(key);
			else params.set(key, value);
		}
		const query = params.toString();
		return query ? `?${query}` : '?';
	}

	function when(value: string | null): string {
		return value
			? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
			: '—';
	}

	function time(value: string): string {
		return new Date(value).toLocaleTimeString(undefined, {
			hour: 'numeric',
			minute: '2-digit',
			second: '2-digit'
		});
	}

	function date(value: string | null): string {
		return value ? new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '—';
	}

	function since(value: string | null): string {
		if (!value) return '';
		const minutes = Math.max(0, Math.floor((now - new Date(value).getTime()) / 60000));
		if (minutes < 1) return 'just now';
		if (minutes < 60) return `${minutes} min`;
		const hours = Math.floor(minutes / 60);
		return hours < 48 ? `${hours} h ${minutes % 60} min` : `${Math.floor(hours / 24)} days`;
	}

	function ago(value: string): string {
		const text = since(value);
		return text === 'just now' ? text : `${text} ago`;
	}

	function copyLabel(copy: OrbotCopy): string {
		return `${copy.dev ? 'Development' : 'Production'} on ${copy.host}`;
	}

	async function refresh() {
		refreshing = true;
		now = Date.now();
		await invalidate('orbot:status');
		refreshing = false;
	}

	const keepForm =
		() =>
		async ({ update }: { update: (options?: { reset?: boolean }) => Promise<void> }) =>
			update({ reset: false });

	/** Puts the greeting switch back when turning it on or off was refused. */
	const switchGreeting: SubmitFunction = ({ formElement }) => {
		return async ({ result, update }) => {
			await update({ reset: false });
			const toggle = formElement.elements.namedItem('on');
			if (result.type !== 'success' && toggle instanceof HTMLInputElement)
				toggle.checked = !!data.greeting?.on;
		};
	};

	const readOnly = $derived(!canManageAdmin());
</script>

<div class="flex flex-col">
	<div class="flex flex-wrap items-center justify-between gap-3 pb-6">
		<AdminSectionTitle icon={android} title="Orbot" about="Orb's Discord bot." />
		<div class="flex flex-wrap items-center gap-x-8 gap-y-3">
			<p class="m-0 flex items-center gap-2 text-sm font-semibold {stateInfo.tone}" role="status">
				<span
					class="size-2 rounded-full bg-current {busy ? 'motion-safe:animate-pulse' : ''}"
					aria-hidden="true"
				></span>
				{stateInfo.label}
				{#if status.state === 'online' && status.readyAt}<span class="font-normal text-orb-muted"
						>for {since(status.readyAt)}</span
					>{/if}
			</p>
			<div class="flex flex-wrap gap-3">
				{#if elsewhere && !running}
					<form
						method="POST"
						action="?/start"
						use:enhance={({ cancel }) => {
							if (
								!confirm(
									`Orbot is running on ${copyLabel(elsewhere)}. Run it here instead? That copy goes offline within 30 seconds.`
								)
							)
								cancel();
							return keepForm();
						}}
					>
						<fieldset disabled={readOnly} class="contents">
							<input type="hidden" name="takeover" value="on" />
							<button class="btn-primary btn-lg" disabled={!status.configured}>Take over</button>
						</fieldset>
					</form>
				{:else}
					<form method="POST" action="?/start" use:enhance={keepForm}>
						<fieldset disabled={readOnly} class="contents">
							<button class="btn-primary btn-lg" disabled={!status.configured || running}
								>Start</button
							>
						</fieldset>
					</form>
				{/if}
				<form method="POST" action="?/restart" use:enhance={keepForm}>
					<fieldset disabled={readOnly} class="contents">
						<button class="btn-secondary btn-lg" disabled={!status.configured}>Restart</button>
					</fieldset>
				</form>
				<form
					method="POST"
					action="?/stop"
					use:enhance={({ cancel }) => {
						if (
							!confirm(
								'Take Orbot offline? It stays offline until started again or the site restarts.'
							)
						)
							cancel();
						return keepForm();
					}}
				>
					<fieldset disabled={readOnly} class="contents">
						<button class="btn-danger btn-lg" disabled={!running && status.state !== 'error'}
							>Stop</button
						>
					</fieldset>
				</form>
			</div>
			<div class="flex flex-wrap gap-3">
				<button type="button" class="btn-secondary btn-lg" onclick={() => openDiscordModal()}
					>Open Discord</button
				>
				<button type="button" class="btn-secondary btn-lg" onclick={refresh} disabled={refreshing}
					>{refreshing ? 'Refreshing…' : 'Refresh'}</button
				>
			</div>
		</div>
	</div>

	{#if form?.message}
		<div class="alert-danger mb-6" role="alert">{form.message}</div>
	{:else if form?.done}
		<div class="alert-success mb-6" role="status">{form.done}</div>
	{/if}

	<nav class="tabs mb-8" aria-label="Orbot sections">
		{#each visibleTabs as tab, i (tab.id)}
			{@const count = tabCounts[tab.id]}
			{@const plugin = 'plugin' in tab}
			{#if plugin && !('plugin' in visibleTabs[i - 1])}
				<span class="mx-1 my-2 w-px shrink-0 bg-border-faint" aria-hidden="true"></span>
			{/if}
			<a
				href="?tab={tab.id}"
				class="tab no-underline"
				class:active={data.tab === tab.id}
				aria-current={data.tab === tab.id ? 'page' : undefined}
				title={plugin ? 'Plugin: a feature Orbot adds to the server' : undefined}
				data-sveltekit-noscroll
			>
				{#if plugin}<span class="mr-1 inline-flex align-[-0.1em]" aria-hidden="true"
						><Icon data={puzzlePiece} scale={0.75} /></span
					>{/if}
				{tab.label}
				{#if count !== undefined}<span class="ml-1 text-orb-muted tabular-nums"
						>{count.toLocaleString()}</span
					>{/if}
			</a>
		{/each}
	</nav>

	<div class="flex flex-col [&>section:first-child]:border-t-0 [&>section:first-child]:pt-0">
		{#if data.tab === 'overview'}
			<section class="admin-section">
				<AdminSectionTitle icon={plug} title="Connection" />
				<div class="flex flex-col gap-6">
					{#if !status.configured}
						<div class="alert-info max-w-xl">
							<p class="m-0">
								Orbot needs its bot token. Copy it from the Bot page of the Orbot application in the
								Discord developer portal into <code>ORBOT_TOKEN</code> in <code>.env</code>, then
								restart the site.
							</p>
						</div>
					{/if}
					<dl class="admin-rows">
						<div class="admin-row">
							<dt>This copy</dt>
							<dd>{copyLabel(status.here)}</dd>
						</div>
						{#if elsewhere}
							<div class="admin-row">
								<dt>Running on</dt>
								<dd class="text-warning">
									{copyLabel(elsewhere)}
									<span class="text-orb-muted"
										>· started {when(elsewhere.startedAt)}, checked in {ago(elsewhere.seenAt)}</span
									>
								</dd>
							</div>
						{/if}
						{#if status.bot}
							<div class="admin-row">
								<dt>Signed in as</dt>
								<dd class="flex items-center gap-2">
									<img src={status.bot.avatarUrl} alt="" class="size-6 rounded-full" />
									{status.bot.tag}
								</dd>
							</div>
						{/if}
						<div class="admin-row">
							<dt>Server</dt>
							<dd>
								{#if guild}
									<span class="flex items-center gap-2">
										{#if guild.iconUrl}<img
												src={guild.iconUrl}
												alt=""
												class="size-6 rounded-full"
											/>{/if}
										{guild.name}
									</span>
								{:else if status.state === 'online'}
									<span class="text-danger">Not in the Orb server</span>
								{:else}
									<span class="font-mono text-orb-muted">{status.guildId}</span>
								{/if}
							</dd>
						</div>
						{#if status.ping !== null}
							<div class="admin-row">
								<dt>Ping</dt>
								<dd class="tabular-nums">{status.ping} ms</dd>
							</div>
						{/if}
						<div class="admin-row">
							<dt>Member data</dt>
							<dd>
								{#if !running}
									<span class="text-orb-muted">—</span>
								{:else if status.intents.members}
									<span class="text-success">Full</span>
									<span class="text-orb-muted">· member list and online status</span>
								{:else}
									<span class="text-warning">Partial</span>
									<span class="text-orb-muted"
										>· turn on Server Members and Presence intents in the developer portal</span
									>
								{/if}
							</dd>
						</div>
						<div class="admin-row">
							<dt>Starts with the site</dt>
							<dd>
								{#if status.autostart}
									<span class="text-success">Yes</span>
								{:else}
									No <span class="text-orb-muted"
										>· set <code>ORBOT_AUTOSTART=on</code>; never in development</span
									>
								{/if}
							</dd>
						</div>
						{#if status.lastError}
							<div class="admin-row">
								<dt>Last error</dt>
								<dd class="text-danger">
									{status.lastError.message}
									<span class="text-orb-muted">· {when(status.lastError.at)}</span>
								</dd>
							</div>
						{/if}
					</dl>
				</div>
			</section>

			{#if status.otherGuilds.length}
				<section class="admin-section">
					<AdminSectionTitle
						icon={server}
						title="Other servers"
						about="Orbot ignores these. Turn off Public Bot in the developer portal so nobody else can add it."
						danger
					/>
					<ul class="m-0 list-none space-y-2 p-0 text-sm">
						{#each status.otherGuilds as other (other.id)}
							<li class="flex items-start justify-between gap-3 text-white">
								<div class="min-w-0">
									{other.name} <span class="font-mono text-orb-subtle">{other.id}</span>
									<span class="block text-orb-muted">
										Owner {other.owner ?? other.ownerId} · {other.members.toLocaleString()}
										member{other.members === 1 ? '' : 's'} · created {date(other.createdAt)} · Orbot
										added
										{date(other.joinedAt)}
									</span>
								</div>
								<form
									method="POST"
									action="?/leave"
									class="shrink-0"
									use:enhance={({ cancel }) => {
										if (
											!confirm(
												`Remove Orbot from ${other.name}? Only someone there can add it back.`
											)
										)
											cancel();
										return keepForm();
									}}
								>
									<fieldset disabled={readOnly} class="contents">
										<input type="hidden" name="id" value={other.id} />
										<button class="btn-danger btn-sm" disabled={status.state !== 'online'}
											>Leave</button
										>
									</fieldset>
								</form>
							</li>
						{/each}
					</ul>
				</section>
			{/if}

			{#if guild}
				<section class="admin-section">
					<AdminSectionTitle
						icon={lock}
						title="Permissions"
						about="What Orbot can do in the server. Custom VC needs Manage Channels and Move Members. Reactivate and managing roles need Manage Roles, and only work for roles below Orbot's own."
					/>
					<dl class="admin-rows">
						<div class="admin-row">
							<dt>Administrator</dt>
							<dd class={guild.permissions.administrator ? 'text-warning' : 'text-success'}>
								{guild.permissions.administrator
									? 'Yes · more than Orbot needs; remove it from its role'
									: 'No'}
							</dd>
						</div>
						<div class="admin-row">
							<dt>View channels</dt>
							<dd class={guild.permissions.viewChannels ? 'text-success' : 'text-orb-muted'}>
								{guild.permissions.viewChannels ? 'Yes' : 'No'}
							</dd>
						</div>
						<div class="admin-row">
							<dt>Send messages</dt>
							<dd class={guild.permissions.sendMessages ? 'text-success' : 'text-orb-muted'}>
								{guild.permissions.sendMessages ? 'Yes' : 'No'}
							</dd>
						</div>
						<div class="admin-row">
							<dt>Manage channels</dt>
							<dd class={guild.permissions.manageChannels ? 'text-success' : 'text-orb-muted'}>
								{guild.permissions.manageChannels ? 'Yes' : 'No'}
							</dd>
						</div>
						<div class="admin-row">
							<dt>Move members</dt>
							<dd class={guild.permissions.moveMembers ? 'text-success' : 'text-orb-muted'}>
								{guild.permissions.moveMembers ? 'Yes' : 'No'}
							</dd>
						</div>
						<div class="admin-row">
							<dt>Manage roles</dt>
							<dd class={guild.permissions.manageRoles ? 'text-success' : 'text-orb-muted'}>
								{guild.permissions.manageRoles ? 'Yes' : 'No'}
							</dd>
						</div>
					</dl>
				</section>
			{/if}
		{:else if data.tab === 'activity'}
			<section class="admin-section-wide">
				<AdminSectionTitle
					icon={history}
					title="Activity"
					about="Since the site last started, newest first."
				/>
				<form method="POST" action="?/record" class="mb-4" use:enhance={keepForm}>
					<fieldset disabled={readOnly} class="contents">
						<label class="check">
							<input
								type="checkbox"
								role="switch"
								class="switch-input"
								name="on"
								checked={recording}
								disabled={!running}
								onchange={(e) => e.currentTarget.form?.requestSubmit()}
							/>
							Record every event
						</label>
						<p class="m-0 mt-1 text-sm text-orb-muted">
							{recording
								? `Recording the raw data Discord sends Orbot. Stops by itself at ${time(status.recordingUntil!)}.`
								: 'Adds the raw data of everything Discord sends Orbot to this log, for up to 15 minutes.'}
						</p>
					</fieldset>
				</form>
				{#if status.log.length}
					<div class="overflow-x-auto">
						<table class="admin-table min-w-[20rem] table-fixed">
							<colgroup><col class="w-32" /><col /></colgroup>
							<thead><tr><th>Time</th><th>Event</th></tr></thead>
							<tbody>
								{#each status.log as entry, i (`${entry.at}-${i}`)}
									<tr>
										<td class="whitespace-nowrap text-orb-muted tabular-nums" title={when(entry.at)}
											>{time(entry.at)}</td
										>
										<td class="break-words {LOG_TONES[entry.level]}">{entry.message}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<p class="m-0 text-sm text-orb-muted">Nothing yet.</p>
				{/if}
			</section>
		{:else if data.tab === 'greeting'}
			<section class="admin-section">
				<AdminSectionTitle
					icon={envelopeO}
					title="Greeting"
					about="Orbot sends this as a direct message to each person who joins the server. Anyone who joins while Orbot is offline, or who doesn't accept direct messages, won't get it."
				/>
				{#if data.greeting}
					<div class="flex flex-col gap-5">
						{#if running && !status.intents.members}
							<div class="alert-warning max-w-xl">
								<p class="m-0">
									Orbot can't see people join until the Server Members intent is on in the Discord
									developer portal.
								</p>
							</div>
						{/if}
						<form method="POST" action="?/greetingSwitch" use:enhance={switchGreeting}>
							<fieldset disabled={readOnly} class="contents">
								<label class="check">
									<input
										type="checkbox"
										role="switch"
										class="switch-input"
										name="on"
										checked={data.greeting.on}
										onchange={(e) => e.currentTarget.form?.requestSubmit()}
									/>
									Greet new members
								</label>
							</fieldset>
						</form>
						<form
							method="POST"
							action="?/greetingMessage"
							class="flex flex-col gap-4"
							use:enhance={keepForm}
						>
							<fieldset disabled={readOnly} class="contents">
								<div class="w-full max-w-xl">
									<label class="admin-field-label" for="greeting-message">Message</label>
									<textarea
										id="greeting-message"
										name="message"
										rows="10"
										maxlength={GREETING_LIMIT}
										class="field-input"
										value={data.greeting.message}
									></textarea>
									<p class="field-hint">
										Up to {GREETING_LIMIT.toLocaleString()}
										characters. Discord formatting works, such as **bold** and links.
									</p>
								</div>
								<div>
									<div class="flex flex-wrap gap-3">
										<button class="btn-secondary btn-lg">Save</button>
										<button
											class="btn-ghost btn-lg"
											formaction="?/greetingTest"
											disabled={status.state !== 'online'}>Send test to Lucid</button
										>
									</div>
									<p class="field-hint">
										The test sends the message as written above, without saving it or turning the
										greeting on.{status.state === 'online' ? '' : ' Orbot has to be online here.'}
									</p>
								</div>
							</fieldset>
						</form>
					</div>
				{:else}
					<p class="m-0 text-sm text-orb-muted">Couldn't load the greeting.</p>
				{/if}
			</section>
			<section class="admin-section">
				<AdminSectionTitle
					icon={envelopeO}
					title="Access messages"
					about="Orbot sends these as a direct message when an admin turns the flag on, {FLAG_MESSAGE_DELAY_SECONDS} seconds later and only if it's still on. Nobody gets the same one twice within {FLAG_MESSAGE_COOLDOWN_HOURS} hours."
				/>
				<ul class="m-0 flex list-none flex-col gap-5 p-0">
					{#each FLAG_NAMES.filter((name) => FLAG_MESSAGES[name]) as flag (flag)}
						<li class="flex flex-wrap items-center justify-between gap-3">
							<div class="min-w-0 flex-1">
								<p class="m-0 text-sm text-white">
									{FLAGS[flag].label} <span class="text-xs text-orb-subtle">{flag}</span>
								</p>
								<p class="m-0 text-sm text-orb-muted">{FLAG_MESSAGES[flag]}</p>
							</div>
							<form method="POST" action="?/flagMessageTest" use:enhance>
								<input type="hidden" name="flag" value={flag} />
								<button class="btn-ghost btn-lg" disabled={readOnly || status.state !== 'online'}
									>Send test to Lucid</button
								>
							</form>
						</li>
					{/each}
				</ul>
				{#if status.state !== 'online'}
					<p class="field-hint">Orbot has to be online here to send a test.</p>
				{/if}
			</section>
		{:else if data.tab === 'lfg'}
			<LfgPanel lfg={data.lfg} />
		{:else if data.tab === 'claude'}
			<RelayPanel relay={data.relay} newKey={form?.relayKey} />
		{:else if !guild}
			<p class="m-0 text-sm text-orb-muted">
				{running ? 'Waiting for the server data from Discord.' : 'Start Orbot to see the server.'}
			</p>
		{:else if data.tab === 'server'}
			<section class="admin-section-wide">
				<AdminSectionTitle icon={server} title={guild.name} />
				<dl class="admin-facts">
					{#each facts as fact (fact.label)}
						<div>
							<dt>{fact.label}</dt>
							<dd>{fact.value}</dd>
						</div>
					{/each}
				</dl>
				<p class="m-0 text-sm text-orb-muted">
					{guild.channels.text} text and {guild.channels.voice} voice channels in {guild.channels
						.categories} categories · boost level {guild.boostTier} with {guild.boosts} boosts · created
					{date(guild.createdAt)}
				</p>
			</section>
			<section class="admin-section-wide">
				<AdminSectionTitle
					icon={smileO}
					title="Reactions"
					about="The most used reaction emoji, from the history scan and since. Counts include bots."
				/>
				{#if data.emoji.length}
					<ol class="m-0 grid list-none gap-x-10 p-0 sm:grid-cols-2 lg:grid-cols-3">
						{#each data.emoji as item, i (item.emoji)}
							<li class="flex items-center gap-3 border-b border-border-faint py-2 text-sm">
								<span class="w-6 text-right text-orb-subtle tabular-nums">{i + 1}</span>
								{#if item.imageUrl}<img
										src={item.imageUrl}
										alt=":{item.name}:"
										title=":{item.name}:"
										class="size-6 object-contain"
										loading="lazy"
									/>{:else}<span class="w-6 text-center text-xl leading-none">{item.emoji}</span
									>{/if}
								<span class="min-w-0 flex-1 truncate text-orb-muted"
									>{item.imageUrl ? `:${item.name}:` : ''}</span
								>
								<span class="text-white tabular-nums">{item.uses.toLocaleString()}</span>
								<span class="w-24 text-right text-orb-muted tabular-nums"
									>{item.messages.toLocaleString()} msgs</span
								>
							</li>
						{/each}
					</ol>
				{:else}
					<p class="m-0 text-sm text-orb-muted">
						No reactions stored yet. Scan the message history from the Reactivate tab.
					</p>
				{/if}
			</section>
			<section class="admin-section">
				<AdminSectionTitle icon={volumeUp} title="Voice" />
				{#if guild.voice.length}
					<div class="flex flex-col gap-5">
						{#each guild.voice as channel (channel.id)}
							<div>
								<p class="m-0 mb-2 text-sm font-semibold text-white">{channel.name}</p>
								<ul class="m-0 flex list-none flex-col gap-1.5 p-0 text-sm">
									{#each channel.members as member (member.id)}
										<li class="flex items-center gap-2 text-white">
											{#if member.avatarUrl}<img
													src={member.avatarUrl}
													alt=""
													class="size-5 rounded-full"
												/>{:else}<span
													class="size-5 rounded-full bg-orb-subtle/30"
													aria-hidden="true"
												></span>{/if}
											{member.name}
											{#if member.streaming}<span class="text-orb-muted">· streaming</span>{/if}
											{#if member.deafened}<span class="text-orb-subtle">· deafened</span
												>{:else if member.muted}<span class="text-orb-subtle">· muted</span>{/if}
										</li>
									{/each}
								</ul>
							</div>
						{/each}
					</div>
				{:else}
					<p class="m-0 text-sm text-orb-muted">Nobody is in voice.</p>
				{/if}
			</section>
		{:else if data.tab === 'roles'}
			<section class="admin-section-wide">
				<AdminSectionTitle
					icon={tags}
					title="Roles"
					about="Highest first. Roles below Orbot's own role can be assigned by it once it has Manage Roles."
				/>
				<div class="overflow-x-auto">
					<table class="admin-table min-w-[32rem]">
						<thead><tr><th>Role</th><th>Members</th><th>Orbot can assign</th></tr></thead>
						<tbody>
							{#each guild.roles as role (role.id)}
								<tr>
									<td class="text-white">
										<span class="inline-flex items-center gap-2">
											<span
												class="size-2.5 rounded-full {role.color ? '' : 'bg-orb-subtle'}"
												style:background-color={role.color}
												aria-hidden="true"
											></span>
											{role.name}
										</span>
									</td>
									<td class="tabular-nums text-white"
										>{guild.membersComplete || role.members
											? role.members.toLocaleString()
											: '—'}</td
									>
									<td
										class={role.assignable && guild.permissions.manageRoles
											? 'text-success'
											: 'text-orb-muted'}
									>
										{role.managed
											? 'No · managed by an integration'
											: role.assignable
												? guild.permissions.manageRoles
													? 'Yes'
													: 'Needs Manage Roles'
												: 'No · above Orbot'}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</section>
		{:else if data.tab === 'custom-vc'}
			<section class="admin-section">
				<AdminSectionTitle
					icon={headphones}
					title="Custom VC"
					about="Joining the hub channel makes a voice channel named after that person, such as Name's Tavern, and moves them into it. Its owner can rename or limit it, and Orbot removes it once it's empty."
				/>
				<div class="flex flex-col gap-5">
					{#if guild.rooms.hubId && missingRoomPermissions.length}
						<div class="alert-warning max-w-xl">
							<p class="m-0">
								Orbot needs {missingRoomPermissions.join(' and ')} on the hub's category before it can
								make rooms.
							</p>
						</div>
					{/if}
					<form
						method="POST"
						action="?/roomsHub"
						class="flex flex-wrap items-end gap-3"
						use:enhance={keepForm}
					>
						<fieldset disabled={readOnly} class="contents">
							<div class="w-full sm:max-w-xs">
								<label class="admin-field-label" for="rooms-hub">Hub channel</label>
								<select
									id="rooms-hub"
									name="hub"
									class="field-input py-2.5"
									value={guild.rooms.hubId ?? ''}
								>
									<option value="">Off</option>
									{#each guild.rooms.channels as channel (channel.id)}
										<option value={channel.id}>{channel.name}</option>
									{/each}
								</select>
							</div>
							<button class="btn-secondary btn-lg">Save</button>
						</fieldset>
					</form>
				</div>
			</section>
			<section class="admin-section">
				<AdminSectionTitle
					icon={tags}
					title="Room words"
					about="Each new room gets one of these at random after its owner's name."
				/>
				<div class="flex flex-col gap-4">
					<form
						method="POST"
						action="?/roomWordAdd"
						class="flex flex-wrap items-end gap-3"
						use:enhance={keepForm}
					>
						<fieldset disabled={readOnly} class="contents">
							<div class="w-full sm:max-w-xs">
								<label class="admin-field-label" for="room-word">New word</label>
								<input id="room-word" name="word" maxlength="40" class="field-input" required />
							</div>
							<button class="btn-secondary btn-lg">Add</button>
						</fieldset>
					</form>
					<ul class="m-0 flex list-none flex-wrap gap-2 p-0">
						{#each data.words as word (word)}
							<li>
								<form method="POST" action="?/roomWordRemove" use:enhance={keepForm}>
									<input type="hidden" name="word" value={word} />
									<button
										class="btn-ghost btn-sm inline-flex items-center gap-2"
										disabled={readOnly}
										title="Remove {word}"
									>
										{word}<span aria-hidden="true">×</span>
									</button>
								</form>
							</li>
						{/each}
					</ul>
				</div>
			</section>
			<section class="admin-section">
				<AdminSectionTitle icon={volumeUp} title="Open rooms" />
				{#if guild.rooms.active.length}
					<ul class="m-0 list-none space-y-2 p-0 text-sm">
						{#each guild.rooms.active as room (room.id)}
							<li class="text-white">
								{room.name}
								<span class="text-orb-muted"
									>· {room.owner} · {room.members} in it · opened {ago(room.createdAt)}</span
								>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="m-0 text-sm text-orb-muted">No rooms open.</p>
				{/if}
			</section>
		{:else if data.tab === 'reactivate'}
			<section class="admin-section">
				<AdminSectionTitle
					icon={thumbsUp}
					title="Reactivate"
					about="Reacting 👍 to the message gives that member the role. Orbot then removes their reaction, so the message keeps a single 👍 to click. Roles with moderator permissions can't be used."
				/>
				<div class="flex flex-col gap-5">
					{#if guild.reactivate.link && !guild.permissions.manageRoles}
						<div class="alert-warning max-w-xl">
							<p class="m-0">
								Orbot needs Manage Roles to give the role, and its own role has to be above it.
							</p>
						</div>
					{/if}
					<form
						method="POST"
						action="?/reactivate"
						class="flex flex-col gap-4"
						use:enhance={keepForm}
					>
						<fieldset disabled={readOnly} class="contents">
							<div class="w-full max-w-xl">
								<label class="admin-field-label" for="reactivate-link">Message link</label>
								<input
									id="reactivate-link"
									name="link"
									type="url"
									class="field-input py-2.5"
									placeholder="https://discord.com/channels/…"
									value={guild.reactivate.link ?? ''}
								/>
								<p class="field-hint">
									In Discord, right-click the message and choose Copy Message Link. Leave it empty
									to turn Reactivate off.
								</p>
							</div>
							<div class="w-full sm:max-w-xs">
								<label class="admin-field-label" for="reactivate-role">Role</label>
								<select
									id="reactivate-role"
									name="role"
									class="field-input py-2.5"
									value={guild.reactivate.roleId ?? ''}
								>
									<option value="">Choose a role</option>
									{#each assignableRoles as role (role.id)}
										<option value={role.id}>{role.name}</option>
									{/each}
								</select>
							</div>
							<div><button class="btn-secondary btn-lg">Save</button></div>
						</fieldset>
					</form>
					{#if guild.reactivate.link}
						<p class="m-0 text-sm text-orb-muted">
							Watching a message in <span class="text-white"
								>#{guild.reactivate.channel ?? 'unknown'}</span
							>
							· <a href={guild.reactivate.link} target="_blank" rel="noopener">Open in Discord</a>
						</p>
					{/if}
				</div>
			</section>
			{#if guild.reactivate.roleId}
				<section class="admin-section-wide">
					<AdminSectionTitle
						icon={clockO}
						title="Activity"
						about="When each member with the role was last active: their latest message, reaction or time in voice. Nothing is removed; this shows who would be."
					/>
					{#if activity}
						<dl class="admin-facts">
							{#each ACTIVITY_GROUPS as group, g (group.label)}
								<div>
									<dt>{group.label}</dt>
									<dd
										class={g < ACTIVITY_GROUPS.length - 1 && groupCounts[g] ? 'text-warning' : ''}
									>
										{groupCounts[g].toLocaleString()}
									</dd>
								</div>
							{/each}
						</dl>
						<p class="m-0 text-sm text-orb-muted">
							{activity.total.toLocaleString()} members have {activity.role}. Each group runs until
							the next, so 3 months means 3 to 6 months. Members Orbot has never seen count from
							when they joined.
						</p>
						{#if !activity.scanned && !activity.scanning}
							<div class="alert-warning max-w-2xl">
								<p class="m-0">
									Orbot has only seen activity since {date(activity.trackingSince)}, so anyone quiet
									since then looks inactive. Scanning the message history fills in the past year.
								</p>
							</div>
						{/if}
						<div class="flex flex-wrap items-center gap-3">
							<form method="POST" action="?/scanHistory" use:enhance={keepForm}>
								<fieldset disabled={readOnly} class="contents">
									<button class="btn-secondary btn-lg" disabled={!!activity.scanning}
										>{activity.scanned ? 'Scan again' : 'Scan message history'}</button
									>
								</fieldset>
							</form>
							<p class="m-0 text-sm text-orb-muted">
								{#if activity.scanning}
									Scanning: {activity.scanning.channelsDone} of {activity.scanning.channelsTotal} channels,
									{activity.scanning.messages.toLocaleString()} messages and
									{activity.scanning.reactions.toLocaleString()} reactions read
								{:else}
									Reads the last year of messages and who reacted to them, in every channel Orbot
									can see. It keeps who and when, and emoji totals, never what was said.
									{#if activity.scanned}Last scanned {when(activity.scanned.at)}.{/if}
								{/if}
							</p>
						</div>
						<p class="m-0 text-sm text-orb-muted">
							Time in voice is known from {date(activity.trackingSince)} on. A reaction found by the
							scan counts from when its message was posted.
						</p>
						{#each ACTIVITY_GROUPS as group, g (group.label)}
							{#if groupCounts[g]}
								<div>
									<p class="m-0 mb-2 font-semibold text-white">
										{group.label}
										<span class="font-normal text-orb-muted">· {groupCounts[g]}</span>
									</p>
									<ul class="m-0 grid list-none gap-x-10 p-0 lg:grid-cols-2">
										{#each activity.members.filter((m) => m.group === g) as member (member.id)}
											<li class="flex items-center gap-3 border-b border-border-faint py-2 text-sm">
												<img
													src={member.avatarUrl}
													alt=""
													class="size-7 shrink-0 rounded-full"
													loading="lazy"
												/>
												<span class="min-w-0 flex-1 truncate font-medium text-white"
													>{member.name}</span
												>
												{#if member.lastActive && member.lastSource}
													{@const source = SOURCES[member.lastSource]}
													<span
														class="flex shrink-0 items-center gap-1.5 text-white"
														title="{source.label} {when(member.lastActive)}"
													>
														<span class="text-orb-muted" aria-label={source.label}
															><Icon data={source.icon} scale={0.85} /></span
														>
														{date(member.lastActive)}
													</span>
												{:else}
													<span class="shrink-0 text-orb-subtle">Not seen</span>
												{/if}
												<span
													class="w-28 shrink-0 text-right text-orb-muted"
													title="Joined {date(member.joinedAt)}">{date(member.joinedAt)}</span
												>
											</li>
										{/each}
									</ul>
								</div>
							{/if}
						{/each}
						<p class="m-0 flex flex-wrap gap-x-4 gap-y-1 text-xs text-orb-muted">
							{#each Object.values(SOURCES) as source (source.label)}
								<span class="flex items-center gap-1.5"
									><Icon data={source.icon} scale={0.75} /> {source.label}</span
								>
							{/each}
							<span>· right-hand date is when they joined</span>
						</p>
						{#if !activity.total}
							<p class="m-0 text-sm text-orb-muted">Nobody has {activity.role}.</p>
						{/if}
					{:else}
						<p class="m-0 text-sm text-orb-muted">Couldn't load activity.</p>
					{/if}
				</section>
			{/if}
		{:else}
			<section class="admin-section-wide">
				<div class="flex flex-wrap items-center justify-between gap-3">
					<AdminSectionTitle
						icon={usersIcon}
						title="Members"
						about={guild.membersComplete
							? undefined
							: 'Only members Discord sent with the server; the full list needs the Server Members intent.'}
					/>
					<form
						method="GET"
						class="flex w-full gap-2 sm:max-w-md"
						data-sveltekit-keepfocus
						data-sveltekit-noscroll
						role="search"
					>
						<input type="hidden" name="tab" value="members" />
						<input
							name="q"
							class="field-input py-2.5"
							type="search"
							placeholder="Search name"
							aria-label="Search members"
							value={data.q}
						/>
						<button class="btn-secondary btn-lg shrink-0">Search</button>
					</form>
				</div>
				<p class="m-0 text-sm text-orb-muted">
					{#if data.total}
						Showing <span class="text-white tabular-nums">{first}–{last}</span> of
						<span class="text-white tabular-nums">{data.total.toLocaleString()}</span>, newest first
					{:else}
						No members
					{/if}
					{#if data.q}matching "{data.q}" ·
						<a href={withParams({ q: null, page: null })} data-sveltekit-noscroll>Clear</a>{/if}
				</p>
				<div class="overflow-x-auto">
					<table class="admin-table min-w-[52rem]">
						<thead
							><tr
								><th>Member</th><th>Status</th><th>Roles</th><th>Joined</th><th>Site account</th
								></tr
							></thead
						>
						<tbody>
							{#each data.members as member (member.id)}
								<tr>
									<td>
										<span class="flex items-center gap-3">
											<img
												src={member.avatarUrl}
												alt=""
												class="size-8 shrink-0 rounded-full"
												loading="lazy"
											/>
											<span>
												<span class="font-medium text-white">{member.displayName}</span>
												{#if member.bot}<span class="badge-neutral ml-1">Bot</span>{/if}
												<span class="block text-xs text-orb-muted">{member.username}</span>
											</span>
										</span>
									</td>
									<td class="whitespace-nowrap">
										{#if member.status}
											<span class={PRESENCE[member.status].tone}
												>{PRESENCE[member.status].label}</span
											>
											{#if member.activity}<span class="block text-xs text-orb-muted"
													>{member.activity}</span
												>{/if}
										{:else}
											<span class="text-orb-subtle">—</span>
										{/if}
									</td>
									<td>
										{#if member.roles.length}
											<ul class="m-0 flex max-w-72 list-none flex-wrap gap-x-3 gap-y-1 p-0 text-xs">
												{#each member.roles as role (role.id)}
													<li
														class="inline-flex items-center gap-1.5 whitespace-nowrap text-orb-highlight"
													>
														<span
															class="size-2 rounded-full {role.color ? '' : 'bg-orb-subtle'}"
															style:background-color={role.color}
															aria-hidden="true"
														></span>
														{role.name}
													</li>
												{/each}
											</ul>
										{:else}
											<span class="text-xs text-orb-subtle">None</span>
										{/if}
									</td>
									<td class="whitespace-nowrap text-white">{date(member.joinedAt)}</td>
									<td>
										{#if member.siteUser}
											<a
												href="/admin/dashboard/users/{member.siteUser.id}"
												class="text-white no-underline hover:underline"
												>{member.siteUser.displayName}</a
											>
										{:else}
											<span class="text-orb-subtle">Not linked</span>
										{/if}
									</td>
								</tr>
							{:else}
								<tr>
									<td colspan="5" class="py-10 text-center text-orb-muted"
										>{data.q ? 'No members match that search.' : 'No members cached.'}</td
									>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				{#if data.pages > 1}
					<nav class="pager" aria-label="Member list pages">
						<a
							class="pager-btn"
							href={withParams({ page: String(data.page - 1) })}
							aria-disabled={data.page === 1}
							aria-label="Previous page"
							data-sveltekit-noscroll>◀</a
						>
						{#each pageList as p, i (p ?? `gap-${i}`)}
							{#if p === null}
								<span class="pager-gap">…</span>
							{:else}
								<a
									class="pager-btn"
									href={withParams({ page: String(p) })}
									aria-current={p === data.page ? 'page' : undefined}
									data-sveltekit-noscroll>{p}</a
								>
							{/if}
						{/each}
						<a
							class="pager-btn"
							href={withParams({ page: String(data.page + 1) })}
							aria-disabled={data.page === data.pages}
							aria-label="Next page"
							data-sveltekit-noscroll>▶</a
						>
					</nav>
				{/if}
			</section>
		{/if}
	</div>
</div>
