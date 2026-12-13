<script lang="ts">
	import { onMount } from 'svelte';
	import { slide, fade } from 'svelte/transition';
	import ServerModal from './ServerModal.svelte';
	import {
		hasBuddy,
		loadBuddyList,
		loadFavorites,
		refreshFavorites,
		removeBuddy,
		toggleFavorite,
		useBuddy,
		type BuddyList,
		type FavoriteServers
	} from './browserPrefs';
	import type {
		LegacyTribesListServer,
		LegacyTribesMasterResponse,
		LegacyTribesServerDetail,
		TribesColumn,
		TribesSortKey
	} from '$lib/types/tribes';

	// The Join Game screen's columns, without CPU and Address.
	const columns: TribesColumn[] = [
		{ label: 'Favorites', key: 'favorite', width: 52 },
		{ label: 'Connection', width: 52 },
		{ label: 'Status', width: 54 },
		{ label: 'Server Name', key: 'name', width: 433 },
		{ label: 'Ping', key: 'ping', width: 43 },
		{ label: 'Mission Type', key: 'game', width: 90 },
		{ label: 'Mission Name', key: 'map', width: 90 },
		{ label: '#Plyrs', key: 'currentPlayers', width: 59 },
		{ label: 'Version', key: 'version', width: 100 },
		{ label: 'Server Type', key: 'mods', width: 90 }
	];
	const totalWidth = columns.reduce((sum, c) => sum + c.width, 0);

	let serverList = $state<LegacyTribesListServer[]>([]);
	let serverData = $state<LegacyTribesServerDetail | null>(null);
	let sortKey = $state<TribesSortKey>('currentPlayers');
	let sortDirection = $state(-1);
	let favorites = $state<FavoriteServers>({});
	let buddies = $state<BuddyList>({ active: '', entries: [] });
	let buddyInput = $state('');
	let buddyOpen = $state(false);
	let loading = $state(true);
	let randomBg = $state(1);
	let selectSound: HTMLAudioElement | undefined = $state();
	let openSound: HTMLAudioElement | undefined = $state();

	const totalPlayers = $derived(
		serverList.reduce((total, server) => total + server.currentPlayers, 0)
	);

	const online = $derived(new Set(serverList.map((s) => s.address)));

	const rows = $derived(
		[
			...serverList,
			...Object.values(favorites)
				.filter((s) => !online.has(s.address))
				.map((s) => ({ ...s, currentPlayers: 0, ping: Infinity }))
		].sort((a, b) => {
			const aValue = sortValue(a, sortKey);
			const bValue = sortValue(b, sortKey);
			if (aValue < bValue) return -sortDirection;
			if (aValue > bValue) return sortDirection;
			return 0;
		})
	);

	function sortValue(server: LegacyTribesListServer, key: TribesSortKey): string | number {
		if (key === 'favorite') return favorites[server.address] ? 1 : 0;
		if (key === 'game') return server.server.game;
		if (key === 'version') return server.server.version ?? '';
		if (key === 'mods') return server.server.mods?.trim() || 'base';
		return server[key];
	}

	/** Sorts the list by a column, flipping direction when the same column is chosen again. */
	function sort(column: TribesSortKey) {
		if (sortKey === column) {
			sortDirection = -sortDirection;
		} else {
			sortKey = column;
			sortDirection = 1;
		}
	}

	function play(sound: HTMLAudioElement | undefined) {
		if (!sound) return;
		sound.currentTime = 0;
		sound.play().catch(() => {});
	}

	/** Opens or closes the past searches; the game clicks deeper on open than on close. */
	function showBuddies(open: boolean) {
		if (open === buddyOpen) return;
		buddyOpen = open;
		play(open ? openSound : selectSound);
	}

	function commitBuddy(search: string) {
		buddies = useBuddy(buddies, search);
		buddyInput = buddies.active;
		showBuddies(false);
	}

	function dropBuddy(entry: string) {
		buddies = removeBuddy(buddies, entry);
		buddyInput = buddies.active;
		if (!buddies.entries.length) showBuddies(false);
	}

	async function openModal(address: string) {
		const response = await fetch(`/api/tribes/${address}`);
		if (!response.ok) return;
		serverData = await response.json();
	}

	function selectServer(address: string) {
		openModal(address);
		window.location.hash = address;
		play(selectSound);
	}

	function closeModal() {
		serverData = null;
		history.replaceState(null, '', ' ');
	}

	onMount(async () => {
		buddies = loadBuddyList();
		buddyInput = buddies.active;
		favorites = loadFavorites();
		try {
			const response = await fetch('/api/tribes/master');
			const master: LegacyTribesMasterResponse = await response.json();
			serverList = master.servers;
			favorites = refreshFavorites(favorites, serverList);
			randomBg = Math.floor(Math.random() * 3) + 1;
			const hashAddress = window.location.hash.slice(1);
			if (hashAddress && serverList.some((s) => s.address === hashAddress)) openModal(hashAddress);
		} catch (e) {
			console.error('Failed to fetch server list:', e);
		} finally {
			loading = false;
		}
	});
</script>

<audio bind:this={selectSound} src="/audio/Button4.wav" preload="auto"></audio>
<audio bind:this={openSound} src="/audio/Button5.wav" preload="auto"></audio>

{#if serverData}
	<ServerModal bind:server={serverData} onClose={closeModal} />
{/if}

{#if loading}
	<div class="space-y-3 py-6 text-center">
		<div
			class="mx-auto h-8 w-full max-w-md overflow-hidden"
			style="background: #000; border: 1px solid var(--bright-green);"
		>
			<div
				class="h-full w-full animate-[loadingBar_3.2s_cubic-bezier(0.2,0.8,0.2,1)_forwards]"
				style="background: var(--dark-green); transform-origin: left;"
			></div>
		</div>

		<p
			class="text-xs font-bold uppercase tracking-wide text-shadow-2xs"
			style="color: var(--dark-orange);"
		>
			Establishing uplink with satellite network...
		</p>
	</div>
{:else}
	<div in:slide={{ duration: 500, delay: 300 }}>
		<div in:fade={{ duration: 500, delay: 300 }}>
			<div class="buddy-bar">
				<label for="tribes-buddy">Buddy List</label>
				<div
					class="combo"
					onfocusout={(e) => {
						if (!e.currentTarget.contains(e.relatedTarget as Node | null)) showBuddies(false);
					}}
				>
					<input
						id="tribes-buddy"
						type="text"
						maxlength="32"
						autocomplete="off"
						spellcheck="false"
						bind:value={buddyInput}
						onkeydown={(e) => {
							if (e.key === 'Enter') commitBuddy(buddyInput);
							if (e.key === 'Escape') showBuddies(false);
						}}
					/>
					<button
						type="button"
						class="combo-arrow btn-link"
						aria-label="Past buddy searches"
						aria-expanded={buddyOpen}
						disabled={!buddies.entries.length}
						onclick={() => showBuddies(!buddyOpen)}
					></button>
					{#if buddyOpen}
						<ul class="combo-list green-border">
							{#each buddies.entries as entry (entry)}
								<li>
									<button type="button" class="combo-entry btn-link" onclick={() => commitBuddy(entry)}>
										{entry}
									</button>
									<button
										type="button"
										class="combo-remove btn-link"
										aria-label="Remove {entry}"
										onclick={() => dropBuddy(entry)}>-</button
									>
								</li>
							{/each}
						</ul>
					{/if}
				</div>
				<p class="counts">
					<strong>{totalPlayers}</strong> players online in <strong>{serverList.length}</strong> servers
				</p>
			</div>

			<table id="tribesMasterList" class="green-border bg{randomBg}" width="100%" border="0">
				<colgroup>
					{#each columns as column (column.label)}
						<col style:width="{(column.width / totalWidth) * 100}%" />
					{/each}
				</colgroup>
				<thead>
					<tr>
						{#each columns as column (column.label)}
							<th title={column.label}>
								{#if column.key}
									{@const key = column.key}
									<button type="button" class="btn-link" onclick={() => sort(key)}>
										{column.label}
										{#if sortKey === key}
											<img
												class="sort"
												src="/images/tribes/browser/ch-sort{sortDirection < 0 ? 'down' : 'up'}.png"
												alt=""
											/>
										{/if}
									</button>
								{:else}
									{column.label}
								{/if}
							</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each rows as server (server.address)}
						{@const answered = online.has(server.address)}
						<tr
							role="button"
							tabindex="0"
							class:offline={!answered}
							onclick={() => selectServer(server.address)}
							onkeydown={(e) => {
								if (e.key !== 'Enter' && e.key !== ' ') return;
								e.preventDefault();
								selectServer(server.address);
							}}
						>
							<td class="favorite">
								<button
									type="button"
									class="btn-link"
									aria-label={favorites[server.address] ? 'Remove from favorites' : 'Add to favorites'}
									aria-pressed={!!favorites[server.address]}
									onclick={(e) => {
										e.stopPropagation();
										favorites = toggleFavorite(favorites, server);
									}}
								>
									{#if favorites[server.address]}
										<img src="/images/tribes/browser/i-favorite.png" alt="" />
									{/if}
								</button>
							</td>
							<td>
								{#if !answered}
									<img src="/images/tribes/browser/i-timeout.png" alt="No answer" />
								{:else if server.ping < 75}
									<img src="/images/tribes/browser/i-pinggreen.png" alt="Good connection" />
								{:else if server.ping < 100}
									<img src="/images/tribes/browser/i-pingyellow.png" alt="Fair connection" />
								{:else}
									<img src="/images/tribes/browser/i-pingred.png" alt="Poor connection" />
								{/if}
							</td>
							<td class="status">
								{#if answered && hasBuddy(server, buddies.active)}
									<img src="/images/tribes/browser/i-buddy.svg" alt="Buddy on server" />
								{/if}
								{#if server.server.needpass}
									<img src="/images/tribes/browser/i-locked.png" alt="Server Locked" />
								{/if}
								{#if server.server.dedicated}
									<img src="/images/tribes/browser/i-dedicated.png" alt="Dedicated Server" />
								{/if}
							</td>
							<td class="block">{server.name}</td>
							<td>{answered ? server.ping : ''}</td>
							<td>{server.server.game}</td>
							<td>{server.map}</td>
							<td>{server.currentPlayers} / {server.maxPlayers}</td>
							<td>{server.server.version ?? ''}</td>
							<td class="block">{server.server.mods?.trim() || 'base'}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
{/if}

<style lang="scss">
	:root {
		--bright-green: #3cec07;
		--dark-green: #336600;
		--light-orange: #ffd07b;
		--dark-orange: #d88e00;
	}

	.counts {
		margin: 0 0 0 auto;
		color: var(--tribes-gold);

		strong {
			color: #fff;
		}
	}

	#tribesMasterList {
		text-align: center;
		border-collapse: collapse;
		table-layout: fixed;
		position: relative;
		background: #000 top right;
		background-size: contain;
		background-repeat: no-repeat;
		box-shadow: 0 0 8px #000;
		font-size: 13px;
		color: var(--dark-orange);
		padding: 2px;
		z-index: 1;
		cursor: url('/images/tribes/tribes-hand.cur'), default;

		&.bg1 {
			background-image: url('/images/tribes/tribesbg1.gif');
		}
		&.bg2 {
			background-image: url('/images/tribes/tribesbg2.gif');
		}
		&.bg3 {
			background-image: url('/images/tribes/tribesbg3.gif');
		}

		th {
			background-color: #002800;
			border: 1px solid var(--dark-green);
			padding: 4px 5px;
			font-size: 12px;
			font-weight: bold;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
			color: #e8e8d8;
			cursor: pointer;
			text-shadow: -1px 1px 0px #000;

			button {
				color: inherit;
				white-space: nowrap;
				overflow: hidden;
				text-overflow: ellipsis;
				max-width: 100%;
			}

			.sort {
				display: inline-block;
				width: 13px;
				height: 8px;
				margin-left: 3px;
				vertical-align: middle;
				image-rendering: pixelated;
			}
		}

		tr:hover {
			color: #fff;
		}

		td {
			border: 1px solid var(--dark-green);
			padding: 2px 5px;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
		}

		td img {
			display: inline-block;
			image-rendering: pixelated;
		}

		.status img + img {
			margin-left: 3px;
		}

		.favorite button {
			display: block;
			width: 100%;
			min-height: 12px;
		}

		tr.offline {
			color: #8a6a2a;
		}
	}

	.buddy-bar {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 10px;
		font-size: 13px;

		label {
			color: #e8dcb0;
			font-weight: bold;
			text-shadow: -1px 1px 0px #000;
		}
	}

	.combo {
		position: relative;
		display: flex;
		align-items: center;
		width: 200px;

		input {
			flex: 1;
			min-width: 0;
			background: transparent;
			border: 0;
			border-bottom: 1px solid var(--dark-green);
			border-radius: 0;
			box-shadow: none;
			padding: 1px 2px;
			color: #f2c14e;
			font: inherit;
			outline: none;

			&:focus {
				border-bottom-color: var(--bright-green);
			}
		}
	}

	.combo-arrow {
		flex: none;
		width: 23px;
		height: 15px;
		background: url('/images/tribes/browser/pop-arrow-df.png') no-repeat;
		image-rendering: pixelated;

		&:hover:not(:disabled) {
			background-image: url('/images/tribes/browser/pop-arrow-on.png');
		}

		&:active:not(:disabled),
		&[aria-expanded='true'],
		&[aria-expanded='true']:hover {
			background-image: url('/images/tribes/browser/pop-arrow-md.png');
		}

		&:disabled {
			background-image: url('/images/tribes/browser/pop-arrow-na.png');
		}
	}

	.combo .combo-list {
		position: absolute;
		top: calc(100% + 6px);
		left: 0;
		right: 0;
		z-index: 5;
		margin: 0;
		padding: 2px 0;
		list-style: none;
		background: #1d4010;
		box-shadow: 0 2px 6px #000;

		li {
			display: flex;
			align-items: center;
			margin: 0;
		}
	}

	.combo-entry {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		padding: 1px 6px;
		text-align: left;
		color: #f2c14e;

		&:hover {
			color: #fff;
			background: var(--dark-green);
		}
	}

	.combo-remove {
		padding: 0 6px;
		color: var(--dark-orange);
		font-weight: bold;

		&:hover {
			color: #fff;
		}
	}

	.green-border {
		outline: 1px solid var(--bright-green);
		position: relative;
		z-index: 1;

		&::before {
			content: '';
			position: absolute;
			inset: 0 -4px;
			border-left: 1px solid var(--bright-green);
			border-right: 1px solid var(--bright-green);
			z-index: -1;
		}

		&::after {
			content: '';
			position: absolute;
			inset: -4px 0;
			border-top: 1px solid var(--bright-green);
			border-bottom: 1px solid var(--bright-green);
			z-index: -1;
		}
	}

	@media (max-width: 900px) {
		#tribesMasterList tr > :nth-child(9),
		#tribesMasterList col:nth-child(9),
		#tribesMasterList tr > :nth-child(6),
		#tribesMasterList col:nth-child(6),
		#tribesMasterList tr > :nth-child(2),
		#tribesMasterList col:nth-child(2) {
			display: none;
		}
	}

	@media (max-width: 800px) {
		#tribesMasterList tr > :nth-child(5),
		#tribesMasterList col:nth-child(5) {
			display: none;
		}
	}

	@media (max-width: 700px) {
		#tribesMasterList tr > :nth-child(10),
		#tribesMasterList col:nth-child(10),
		#tribesMasterList tr > :nth-child(7),
		#tribesMasterList col:nth-child(7) {
			display: none;
		}
	}
</style>