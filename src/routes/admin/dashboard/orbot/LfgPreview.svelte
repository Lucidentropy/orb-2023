<script lang="ts">
	import type { Snippet } from 'svelte';
	import { LFG_GAMES, LFG_HOURS, LFG_PEOPLE } from '$lib/data/admin/orbotLfg';
	import type { LfgGroup, LfgSettings } from '$lib/types/orbotLfg';

	let { settings }: { settings: LfgSettings } = $props();

	const LOUNGE = 'lounge';

	let nextId = 1;
	let clock = $state(0);
	let viewer = $state(LFG_PEOPLE[0]);
	let groups = $state<LfgGroup[]>([]);
	/** Where each person is in voice: the lounge, or a group's ID. */
	let voice = $state<Record<string, string | null>>({});
	/** Who has each ping role, as "person role". */
	let pingRoles = $state<Record<string, boolean>>({});
	/** The private message open for the viewer. */
	let panel = $state<'start' | 'roles' | 'reply' | null>(null);
	let reply = $state<{ text: string; groupId: number | null }>({ text: '', groupId: null });
	let events = $state<{ id: number; text: string }[]>([]);

	let gameId = $state(LFG_GAMES[0].id);
	let activityName = $state(LFG_GAMES[0].activities[0].name);
	let size = $state(4);
	let hours = $state(12);

	const game = $derived(LFG_GAMES.find((g) => g.id === gameId) ?? LFG_GAMES[0]);
	const activity = $derived(
		game.activities.find((a) => a.name === activityName) ?? game.activities[0]
	);
	const posted = $derived(groups.filter((g) => !g.done));
	const replyGroup = $derived(posted.find((g) => g.id === reply.groupId) ?? null);
	const channels = $derived([
		{ id: LOUNGE, name: 'Lounge' },
		...groups.filter((g) => g.room).map((g) => ({ id: String(g.id), name: roomName(g) }))
	]);
	const nextPerson = $derived(
		LFG_PEOPLE.find((p) => p !== viewer && posted.some((g) => canJoin(g, p))) ?? null
	);

	function canJoin(group: LfgGroup, person: string): boolean {
		return group.members.length < group.size && !group.members.includes(person);
	}

	function inRoom(group: LfgGroup): string[] {
		return LFG_PEOPLE.filter((p) => voice[p] === String(group.id));
	}

	function roomName(group: LfgGroup): string {
		return `${group.members[0]}'s ${group.activity}`;
	}

	function spots(group: LfgGroup): string {
		const left = group.size - group.members.length;
		return `${left} spot${left === 1 ? '' : 's'} left`;
	}

	function note(text: string) {
		events = [{ id: nextId++, text }, ...events].slice(0, 8);
	}

	function pickGame() {
		activityName = game.activities[0].name;
		pickActivity();
	}

	function pickActivity() {
		size = activity.sizes.at(-1) ?? size;
	}

	function openStart() {
		hours = settings.hours;
		panel = 'start';
	}

	function dismiss() {
		panel = null;
	}

	function tell(text: string, group: LfgGroup | null = null) {
		reply = { text, groupId: group?.id ?? null };
		panel = 'reply';
	}

	function moveIn(group: LfgGroup, person: string) {
		if (!settings.move || voice[person] !== LOUNGE) return;
		voice[person] = String(group.id);
		note(`Orbot moved ${person} into ${roomName(group)}.`);
	}

	function makeRoom(group: LfgGroup) {
		if (group.room) return;
		group.room = true;
		note(`Orbot made the voice channel ${roomName(group)}.`);
	}

	function begin(group: LfgGroup) {
		if (group.started) return;
		group.started = true;
		makeRoom(group);
		group.members.forEach((p) => moveIn(group, p));
		const waiting = group.members.filter((p) => voice[p] !== String(group.id));
		if (waiting.length)
			note(`Orbot pinged ${waiting.map((p) => `@${p}`).join(' ')} with a link to the channel.`);
	}

	function close(group: LfgGroup, why: string) {
		for (const p of inRoom(group)) voice[p] = null;
		groups = groups.filter((g) => g.id !== group.id);
		note(`${group.activity} closed: ${why}.`);
	}

	function post() {
		if (posted.some((g) => g.members[0] === viewer))
			return tell('You already have a group open. Mark it done before starting another.');
		groups.push({
			id: nextId++,
			game,
			activity: activity.name,
			size,
			members: [viewer],
			hours,
			closesAt: clock + hours,
			pingedAt: clock,
			asked: false,
			room: false,
			started: false,
			done: false
		});
		const group = groups[groups.length - 1];
		note(`${viewer} posted ${group.activity}. Orbot pinged @${game.role}.`);
		if (settings.room === 'posted') {
			makeRoom(group);
			moveIn(group, viewer);
		}
		tell('Your group is posted.', group);
	}

	function addMember(group: LfgGroup, person: string) {
		group.members.push(person);
		note(`${person} joined ${group.activity}.`);
		if (group.room) moveIn(group, person);
		if (group.members.length >= group.size) begin(group);
	}

	function join(group: LfgGroup) {
		if (group.members.includes(viewer)) return tell("You're already in this group.", group);
		if (!canJoin(group, viewer)) return tell('This group is full.');
		addMember(group, viewer);
		if (voice[viewer] === String(group.id))
			tell("You're in. Orbot moved you to the voice channel.", group);
		else if (group.room) tell("You're in. Click the voice channel to join it.", group);
		else tell("You're in. Orbot pings you when the group fills or its host starts.", group);
	}

	function leave(group: LfgGroup) {
		if (!group.members.includes(viewer)) return tell("You aren't in this group.");
		const wasHost = group.members[0] === viewer;
		if (group.members.length === 1) close(group, 'nobody left in it');
		else {
			group.members = group.members.filter((p) => p !== viewer);
			note(`${viewer} left ${group.activity}.`);
			if (wasHost) note(`${group.members[0]} is the host now.`);
		}
		tell('You left the group.');
	}

	function hostOptions(group: LfgGroup) {
		if (group.members[0] !== viewer)
			return tell(`Only ${group.members[0]}, the host, can do that.`);
		tell('Host options', group);
	}

	function startNow(group: LfgGroup) {
		begin(group);
		tell('Started. Open spots can still be joined.', group);
	}

	function pingAgain(group: LfgGroup) {
		const wait = group.pingedAt + settings.pingHours - clock;
		if (wait > 0) return tell(`You can ping again in ${wait}h.`, group);
		group.pingedAt = clock;
		note(`Orbot pinged @${group.game.role} again for ${group.activity}.`);
		tell('Pinged.', group);
	}

	function keepOpen(group: LfgGroup) {
		group.closesAt = clock + group.hours;
		group.asked = false;
		tell(`Open for another ${group.hours}h.`, group);
	}

	function finish(group: LfgGroup) {
		if (inRoom(group).length) {
			group.done = true;
			note(`${group.activity} marked done. Its channel goes once everyone leaves.`);
		} else close(group, 'marked done');
		tell('Marked done.');
	}

	function enterVoice(channel: string | null) {
		const before = voice[viewer];
		if (before === channel) return;
		voice[viewer] = channel;
		const group = groups.find((g) => String(g.id) === before);
		if (!group || inRoom(group).length) return;
		// A channel made early can empty while its group is still looking.
		if (group.started || group.done) close(group, 'everyone left voice');
	}

	function someoneJoins() {
		const person = nextPerson;
		const group = person && posted.find((g) => canJoin(g, person));
		if (group) addMember(group, person);
	}

	function skipHour() {
		clock++;
		for (const group of [...groups]) {
			if (inRoom(group).length) continue;
			if (group.started) close(group, 'nobody turned up in voice');
			else if (clock >= group.closesAt) close(group, 'it ran out of time');
			else if (!group.asked && group.closesAt - clock <= 1) {
				group.asked = true;
				note(`Orbot asked ${group.members[0]} whether they're still looking.`);
			}
		}
	}

	function reset() {
		clock = 0;
		groups = [];
		voice = {};
		pingRoles = {};
		events = [];
		panel = null;
	}
</script>

{#snippet message(body: Snippet, hidden: boolean)}
	<div class="dc-message" class:dc-private={hidden}>
		<span class="dc-avatar" aria-hidden="true">O</span>
		<div class="min-w-0 flex-1">
			<p class="m-0 flex items-center gap-2 text-sm font-semibold text-white">
				Orbot <span class="dc-app">APP</span>
			</p>
			{@render body()}
			{#if hidden}
				<p class="dc-faint m-0 mt-2 text-xs">
					Only you can see this ·
					<button type="button" class="dc-link" onclick={dismiss}>Dismiss message</button>
				</p>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet summary(group: LfgGroup)}
	<p class="m-0 font-semibold text-white">
		{group.activity}
		<span class="dc-faint font-normal">· {group.members.length}/{group.size}</span>
	</p>
	<p class="dc-faint m-0 text-sm">
		{group.game.name} ·
		{#if group.members.length >= group.size}full{:else if group.started}started, {spots(
				group
			)}{:else}{spots(group)}, closes in {group.closesAt - clock}h{/if}
	</p>
	<p class="m-0 mt-1 text-sm">
		{group.members[0]} (host){group.members
			.slice(1)
			.map((p) => `, ${p}`)
			.join('')}
	</p>
	{#if group.room}
		<button type="button" class="dc-mention mt-1" onclick={() => enterVoice(String(group.id))}
			>🔊 {roomName(group)}</button
		>
	{/if}
{/snippet}

{#snippet board()}
	<div class="dc-embed">
		<p class="m-0 font-semibold text-white">Looking for group</p>
		{#if !posted.length}
			<p class="dc-faint m-0 mt-1 text-sm">No groups right now.</p>
		{:else if settings.layout === 'board'}
			<ul class="m-0 mt-2 list-none space-y-3 p-0">
				{#each posted as group (group.id)}
					<li class="flex items-start justify-between gap-3">
						<div class="min-w-0">{@render summary(group)}</div>
						<button type="button" class="dc-button dc-green" onclick={() => join(group)}
							>Join</button
						>
					</li>
				{/each}
			</ul>
		{:else}
			<ul class="m-0 mt-1 list-none space-y-1 p-0 text-sm">
				{#each posted as group (group.id)}
					<li>{group.activity} · {group.members.length}/{group.size} · {group.members[0]}</li>
				{/each}
			</ul>
		{/if}
	</div>
	<div class="mt-2 flex flex-wrap gap-2">
		<button type="button" class="dc-button dc-blurple" onclick={openStart}>Start a group</button>
		<button type="button" class="dc-button" onclick={() => (panel = 'roles')}>Get pinged</button>
	</div>
{/snippet}

{#snippet startForm()}
	<div class="mt-2 flex max-w-sm flex-col gap-2">
		<select class="dc-select" aria-label="Game" bind:value={gameId} onchange={pickGame}>
			{#each LFG_GAMES as option (option.id)}<option value={option.id}>{option.name}</option>{/each}
		</select>
		<select
			class="dc-select"
			aria-label="Activity"
			bind:value={activityName}
			onchange={pickActivity}
		>
			{#each game.activities as option (option.name)}<option value={option.name}
					>{option.name}</option
				>{/each}
		</select>
		<select class="dc-select" aria-label="Players" bind:value={size}>
			{#each activity.sizes as count (count)}<option value={count}>{count} players</option>{/each}
		</select>
		<select class="dc-select" aria-label="Stays open for" bind:value={hours}>
			{#each LFG_HOURS as count (count)}<option value={count}>Open for {count} hours</option>{/each}
		</select>
		<div class="flex gap-2">
			<button type="button" class="dc-button dc-green" onclick={post}>Post group</button>
			<button type="button" class="dc-button" onclick={dismiss}>Cancel</button>
		</div>
	</div>
{/snippet}

{#snippet roleForm()}
	<p class="m-0 text-sm">Pick what you want to be pinged for.</p>
	<div class="mt-2 flex flex-wrap gap-2">
		{#each LFG_GAMES as option (option.id)}
			{@const key = `${viewer} ${option.role}`}
			<button
				type="button"
				class="dc-button"
				class:dc-green={pingRoles[key]}
				aria-pressed={!!pingRoles[key]}
				onclick={() => (pingRoles[key] = !pingRoles[key])}
				>{pingRoles[key] ? '✓ ' : ''}{option.role}</button
			>
		{/each}
	</div>
{/snippet}

{#snippet replyBody()}
	<p class="m-0 text-sm">{reply.text}</p>
	{#if replyGroup?.members.includes(viewer)}
		{@const group = replyGroup}
		<div class="mt-2 flex flex-wrap gap-2">
			{#if group.members[0] === viewer}
				{#if !group.started}
					<button type="button" class="dc-button dc-green" onclick={() => startNow(group)}
						>Start now</button
					>
					<button type="button" class="dc-button" onclick={() => keepOpen(group)}
						>Keep open longer</button
					>
				{/if}
				{#if group.members.length < group.size}
					<button type="button" class="dc-button" onclick={() => pingAgain(group)}
						>Ping again</button
					>
				{/if}
				<button type="button" class="dc-button dc-red" onclick={() => finish(group)}>Done</button>
			{/if}
			<button type="button" class="dc-button" onclick={() => leave(group)}>Leave group</button>
		</div>
	{/if}
{/snippet}

<div class="flex flex-wrap items-end gap-x-6 gap-y-4">
	<div class="w-40">
		<label class="admin-field-label" for="lfg-viewer">View as</label>
		<select id="lfg-viewer" class="field-input py-2.5" bind:value={viewer} onchange={dismiss}>
			{#each LFG_PEOPLE as person (person)}<option value={person}>{person}</option>{/each}
		</select>
	</div>
	<div class="flex flex-wrap gap-3">
		<button type="button" class="btn-secondary btn-lg" onclick={someoneJoins} disabled={!nextPerson}
			>Someone else joins</button
		>
		<button type="button" class="btn-secondary btn-lg" onclick={skipHour}>Skip an hour</button>
		<button type="button" class="btn-ghost btn-lg" onclick={reset}>Reset</button>
	</div>
</div>

<div class="dc">
	<div class="dc-side">
		<p class="dc-faint m-0 mb-2 px-2 text-xs font-semibold">Text channels</p>
		<p class="dc-channel dc-current"># lfg</p>
		<p class="dc-faint m-0 mt-4 mb-2 px-2 text-xs font-semibold">Voice channels</p>
		{#each channels as channel (channel.id)}
			<button type="button" class="dc-channel" onclick={() => enterVoice(channel.id)}
				>🔊 {channel.name}</button
			>
			{#each LFG_PEOPLE.filter((p) => voice[p] === channel.id) as person (person)}
				<p class="m-0 py-0.5 pl-8 text-sm">{person}</p>
			{/each}
		{/each}
		{#if voice[viewer]}
			<button type="button" class="dc-button dc-red mx-2 mt-4" onclick={() => enterVoice(null)}
				>Leave voice</button
			>
		{/if}
	</div>
	<div class="dc-main">
		{@render message(board, false)}
		{#each posted as group (group.id)}
			{#snippet groupPost()}
				<p class="m-0 text-sm">
					<span class="dc-mention">@{group.game.role}</span>
					{group.members[0]} is looking for a group.
				</p>
				<div class="dc-embed">{@render summary(group)}</div>
				<div class="mt-2 flex flex-wrap gap-2">
					<button
						type="button"
						class="dc-button dc-green"
						disabled={group.members.length >= group.size}
						onclick={() => join(group)}
						>{group.members.length >= group.size ? 'Full' : 'Join'}</button
					>
					<button type="button" class="dc-button" onclick={() => leave(group)}>Leave</button>
					<button type="button" class="dc-button" onclick={() => hostOptions(group)}
						>Host options</button
					>
				</div>
			{/snippet}
			{#snippet stillLooking()}
				<p class="m-0 text-sm">
					<span class="dc-mention">@{group.members[0]}</span> still looking for {group.activity}? It
					closes in {group.closesAt - clock}h.
				</p>
				<div class="mt-2 flex gap-2">
					<button type="button" class="dc-button dc-green" onclick={() => keepOpen(group)}
						>Keep it open</button
					>
					<button type="button" class="dc-button" onclick={() => finish(group)}>Close it</button>
				</div>
			{/snippet}
			{#if settings.layout === 'posts'}{@render message(groupPost, false)}{/if}
			{#if group.asked && !group.started && group.members[0] === viewer}
				{@render message(stillLooking, false)}
			{/if}
		{/each}
		{#if panel}
			{@render message(
				panel === 'start' ? startForm : panel === 'roles' ? roleForm : replyBody,
				true
			)}
		{/if}
		<button type="button" class="dc-composer" onclick={openStart}>/lfg</button>
	</div>
</div>

{#if events.length}
	<div>
		<p class="m-0 mb-2 text-sm font-medium text-white">What happened</p>
		<ul class="m-0 list-none space-y-1 p-0 text-sm text-orb-muted" aria-live="polite">
			{#each events as event (event.id)}<li>{event.text}</li>{/each}
		</ul>
	</div>
{/if}

<style>
	/* Discord's own dark theme colors. */
	.dc {
		--dc-text: #dbdee1;
		--dc-faint: #949ba4;
		display: grid;
		overflow: hidden;
		border-radius: 0.25rem;
		background: #313338;
		color: var(--dc-text);
	}

	@media (min-width: 48rem) {
		.dc {
			grid-template-columns: 15rem minmax(0, 1fr);
		}
	}

	.dc button {
		text-shadow: none;
	}

	.dc-side {
		padding: 1rem 0.5rem;
		background: #2b2d31;
	}

	.dc .dc-channel {
		display: block;
		width: 100%;
		margin: 0;
		padding: 0.375rem 0.5rem;
		overflow: hidden;
		border: 0;
		border-radius: 0.25rem;
		background: transparent;
		color: var(--dc-faint);
		font-size: 0.875rem;
		text-align: left;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.dc button.dc-channel:hover,
	.dc .dc-current {
		background: #404249;
		color: #fff;
	}

	.dc-main {
		display: flex;
		min-height: 26rem;
		flex-direction: column;
		gap: 1.25rem;
		padding: 1rem;
	}

	.dc-message {
		display: flex;
		gap: 0.75rem;
	}

	.dc-private {
		margin: 0 -1rem;
		padding: 0.5rem 1rem;
		background: rgb(88 101 242 / 0.1);
	}

	.dc-avatar {
		display: grid;
		width: 2.5rem;
		height: 2.5rem;
		flex-shrink: 0;
		place-items: center;
		border-radius: 50%;
		background: #5865f2;
		color: #fff;
		font-weight: 600;
	}

	.dc-app {
		padding: 0 0.25rem;
		border-radius: 0.125rem;
		background: #5865f2;
		font-size: 0.75rem;
		font-weight: 500;
	}

	.dc-faint {
		color: var(--dc-faint);
	}

	.dc-embed {
		max-width: 32rem;
		margin-top: 0.25rem;
		padding: 0.75rem 1rem;
		border-left: 4px solid #5865f2;
		border-radius: 0.25rem;
		background: #2b2d31;
	}

	.dc .dc-button {
		flex-shrink: 0;
		padding: 0.5rem 1rem;
		border: 0;
		background: #4e5058;
		color: #fff;
		font-size: 0.875rem;
	}

	.dc .dc-button:hover:not(:disabled) {
		filter: brightness(1.15);
	}

	.dc .dc-blurple {
		background: #5865f2;
	}

	.dc .dc-green {
		background: #248046;
	}

	.dc .dc-red {
		background: #da373c;
	}

	.dc .dc-mention,
	.dc .dc-link {
		padding: 0 0.125rem;
		border: 0;
		border-radius: 0.1875rem;
		background: rgb(88 101 242 / 0.3);
		color: #c9cdfb;
		font-size: 0.875rem;
	}

	.dc .dc-link {
		background: transparent;
		color: #00a8fc;
		font-size: 0.75rem;
	}

	.dc-select {
		width: 100%;
		padding: 0.5rem 0.75rem;
		border: 1px solid #1e1f22;
		border-radius: 0.25rem;
		background: #1e1f22;
		color: var(--dc-text);
		font-size: 0.875rem;
	}

	.dc .dc-composer {
		display: block;
		width: 100%;
		margin-top: auto;
		padding: 0.75rem 1rem;
		border: 0;
		background: #383a40;
		color: var(--dc-text);
		font-size: 0.875rem;
		text-align: left;
	}
</style>
