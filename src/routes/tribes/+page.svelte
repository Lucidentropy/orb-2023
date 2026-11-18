<script lang="ts">
	// routes/tribes/+page.svelte
	import { onMount } from 'svelte';
	import { slide, fade } from 'svelte/transition';
	import Container from '$lib/ThemeHandler.svelte';
	import VgsMenu from './vgsMenu.svelte';
	import ServerModal from './ServerModal.svelte';
	import Icon from 'svelte-awesome';
	import { faArrowUpRightFromSquare, faBan } from '@fortawesome/free-solid-svg-icons';
	import type {
		LegacyTribesListServer,
		LegacyTribesMasterResponse,
		LegacyTribesServerDetail,
		TribesColumn,
		TribesPageData,
		TribesSortKey
	} from '$lib/types/tribes';

	let { data }: { data: TribesPageData } = $props();

	const columns: TribesColumn[] = [
		{ label: 'Conn' },
		{ label: 'Status' },
		{ label: 'Server Name', key: 'name' },
		{ label: 'Ping', key: 'ping' },
		{ label: 'Type', key: 'game' },
		{ label: 'Mission', key: 'map' },
		{ label: 'Players', key: 'currentPlayers' },
		{ label: 'Server Type/Mods', key: 'mods' }
	];

	let serverList = $state<LegacyTribesListServer[]>([]);
	let sortKey = $state<TribesSortKey | null>(null);
	let sortDirection = $state(1);
	let loading = $state(true);
	let randomBg = $state(1);
	let showModal = $state(false);
	let serverData = $state<LegacyTribesServerDetail | null>(null);
	let button4Sound: HTMLAudioElement | undefined = $state();

	const totalPlayers = $derived(serverList.reduce((acc, server) => acc + server.currentPlayers, 0));
	const totalServers = $derived(serverList.length);

	function sortValue(server: LegacyTribesListServer, key: TribesSortKey): string | number {
		if (key === 'game') return server.server.game;
		if (key === 'mods') return server.server.mods?.trim() || 'base';
		return server[key];
	}

	function sort(column: TribesSortKey) {
		if (sortKey === column) {
			sortDirection = -sortDirection;
		} else {
			sortKey = column;
			sortDirection = 1;
		}
		serverList = [...serverList].sort((a, b) => {
			const aValue = sortValue(a, column);
			const bValue = sortValue(b, column);
			if (aValue < bValue) return -sortDirection;
			if (aValue > bValue) return sortDirection;
			return 0;
		});
	}

	async function openModal(serverIP: string) {
		const response = await fetch(`/api/tribes/${serverIP}`);
		if (!response.ok) return;
		serverData = await response.json();
		showModal = true;
	}

	function selectServer(address: string) {
		openModal(address);
		window.location.hash = address;
		button4Sound?.play().catch(() => {});
	}

	function closeModal() {
		showModal = false;
		history.replaceState(null, '', ' ');
	}

	onMount(async () => {
		try {
			const response = await fetch('/api/tribes/master');
			const master: LegacyTribesMasterResponse = await response.json();
			serverList = master.servers.sort((a, b) => b.currentPlayers - a.currentPlayers);
			randomBg = Math.floor(Math.random() * 3) + 1;
			const hashIp = window.location.hash.slice(1);
			if (hashIp && serverList.some((s) => s.address === hashIp)) openModal(hashIp);
		} catch (e) {
			console.error('Failed to fetch server list:', e);
		} finally {
			loading = false;
		}
	});
</script>

<svelte:head>
	<title>Orb - Tribes</title>
	<meta name="description" content="Orb in Starseige:Tribes, the original game we were founded in." />
</svelte:head>

<Container>
    <div class="relative">
        <h1>Tribes <p>the original</p></h1>
        <div class="pointer-events-none absolute top-[10px] left-1/2 -translate-x-1/2 -translate-y-1/2 [&_*]:pointer-events-auto">
            <VgsMenu />
        </div>
    </div>

    <p>Orb was founded in Tribes as well as contributed to several of the game's several widely used mods such as Annhilation, Tribes RPG, and Shifter. There is not a lot of servers still online, but the game is freeware and available to all to download and play.</p>
    <section class="mt-4">
        <h2>Tribes 1 Realtime Master Server List</h2>

        <audio bind:this={button4Sound} src="/audio/Button4.wav" preload="auto"></audio>


        {#if showModal && serverData}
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

                <p class="text-xs font-bold uppercase tracking-wide text-shadow-2xs" style="color: var(--dark-orange);">
                    Establishing uplink with satellite network...
                </p>
            </div>
        {:else}

            <div in:slide={{ duration: 400 }}>
                <p class="counts" in:fade={{ duration: 400 }}>
                    <strong>{totalPlayers}</strong> players online in <strong>{totalServers}</strong> servers
                </p>
            </div>

            <div in:slide={{ duration: 500, delay: 300 }}>
                <div in:fade={{ duration: 500, delay: 300 }}>
                    <table
                    id="tribesMasterList"
                    class="green-border bg{randomBg}"
                    width="100%"
                    border="0"
                    >
                        <thead>
                            <tr>
                                {#each columns as column (column.label)}
                                    <th>
                                        {#if column.key}
                                            {@const key = column.key}
                                            <button type="button" class="cursor-pointer uppercase btn-link" onclick={() => sort(key)}>{column.label}</button>
                                        {:else}
                                            {column.label}
                                        {/if}
                                    </th>
                                {/each}
                            </tr>
                        </thead>
                        <tbody>
                            {#each serverList as server (server.address)}
                                <tr
                                    role="button"
                                    tabindex="0"
                                    onclick={() => selectServer(server.address)}
                                    onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), selectServer(server.address))}
                                >
                                    <td>
                                        <div class="conn {server.ping < 75 ? 'good' : server.ping < 100 ? 'okay' : 'bad'}"></div>
                                    </td>
                                    <td class="status">
                                        {#if server.server.needpass}
                                            <img src="/images/tribes/tribes-server-locked.gif" alt="Server Locked" />
                                        {/if}
                                        {#if server.server.dedicated}
                                            <img src="/images/tribes/tribes-server-dedicated.gif" alt="Dedicated Server" />
                                        {/if}
                                    </td>
                                    <td class="name block">{server.name}</td>
                                    <td>{server.ping}</td>
                                    <td>{server.server.game}</td>
                                    <td>{server.map}</td>
                                    <td>{server.currentPlayers}/{server.maxPlayers}</td>
                                    <td class="block">{server.server.mods?.trim() || 'base'}</td>
                                </tr>
                            {/each}
                        </tbody>
                    </table>
                </div>
            </div>
        {/if}
    </section>

    <section class="space-y-4">
        <h2>Download</h2>
        <p class="text-orb-highlight/75">
            Note: Since tribes0.com has gone down, I am searching for updated archives of these files.
        </p>

        <div class="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_480px] xl:grid-cols-[minmax(0,1fr)_560px]">
            <div class="space-y-4">
                <div class="rounded border border-border-faint/60 bg-bg-deep/20 p-4">
                    <a
                        href="https://www.tribes0.com/FullTribes_1.41.zip"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="font-semibold text-orb-link hover:text-white"
                    >
                        Download Original Tribes ↗
                    </a>
                    <p class="mt-2 mb-0 text-sm text-orb-highlight/70">
                        114 MB — Bugs fixed and 1.41 patch by The Community<br />
                        Game set 1.40v by GarageGames
                    </p>
                </div>

                <div class="rounded border border-border-faint/60 bg-bg-deep/20 p-4">
                    <a
                        href="https://www.tribes0.com/Tribes_2015.zip"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="font-semibold text-orb-link hover:text-white"
                    >
                        Download Tribes 2015 Version ↗
                    </a>
                    <p class="mt-2 mb-0 text-sm text-orb-highlight/70">
                        349 MB — High Quality Textures and Interface.<br />
                        Game set released by FSB-SPY
                    </p>
                </div>

                <div class="rounded border border-border-faint/60 bg-bg-deep/20 p-4">
                    <a
                        href="https://www.pcrpg.org/main.php?action=viewpage&page=downloads&startdl=33"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="font-semibold text-orb-link hover:text-white"
                    >
                        Download Tribes RPG ↗
                    </a>
                    <p class="mt-2 mb-0 text-sm text-orb-highlight/70">
                        134 MB — Tribes RPG Starter pack<br />
                        For Particle's Custom RPG.
                        <a
                            href="https://www.pcrpg.org/main.php?action=viewpage&page=downloads&viewfile=33"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="ml-1 text-orb-link hover:text-white"
                        >
                            more info ↗
                        </a>
                    </p>
                </div>
            </div>

            <div class="self-start rounded border border-border-faint/60 bg-bg-deep/20 p-2 shadow-panel">
                <img
                    src="/images/tribes/titanshot6.jpg"
                    alt="Clan Orb Heavy Skin for Tribes"
                    class="w-full rounded object-cover"
                />
            </div>
        </div>
    </section>

    <section class="space-y-4">
        <h2>Links</h2>
        <p class="text-orb-highlight/75">
            Please note - Tribes is a game from 1998, many of these sites will fade away over time. I've attempted to keep as many links to old resources here as possible.
        </p>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {#each data.links as link (link.href)}
                {#if link.defunct}
                    <span class="flex items-center gap-3 rounded border border-border-faint/30 bg-bg-deep/10 px-4 py-3 text-orb-highlight/25 line-through cursor-not-allowed select-none">
                        <Icon data={faBan} class="shrink-0 text-[0.8rem]" />
                        {link.label}
                    </span>
                {:else}
                    
                    <a href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        class="flex items-center gap-3 rounded border border-border-faint/60 bg-bg-deep/20 px-4 py-3 text-orb-link no-underline transition hover:border-border hover:text-white"
                    >
                        <Icon data={faArrowUpRightFromSquare} class="shrink-0 text-[0.8rem] opacity-50" />
                        {link.label}
                    </a>
                {/if}
            {/each}
        </div>
    </section>
</Container>

<style lang="scss">

    :root {
	    --bright-green: #3cec07;;
        --dark-green:#336600;
        --light-orange:#FFD07B;
        --dark-orange:#D88E00;
    }

    @media (max-width: 768px) {
        .twocol {
            flex-direction: row;
            flex-direction: column-reverse;
            justify-content: center;
            align-items: center;
        }
    }
.orbskin {
        max-width:35%;
        display:flex;
        align-items: center;
        justify-content: center;
        text-align:center;
    img {
     border-radius: 5px;
    }
}

.counts {
    margin:0 0 10px;
    text-align:center;
    strong {
        color:#fff;
    }
}

#tribesMasterList {
    text-align: center;
    border-collapse: collapse;
    position:relative;

    background:#000 top right;
    background-size:contain;
    background-repeat: no-repeat;
    box-shadow:0 0 8px #000;
    font-size:13px;
    color: var(--dark-orange);
    padding:2px;
    z-index: 1;

    cursor: url("/images/tribes/tribes-hand.cur"), default;

    &.bg1 {
        background-image:url('/images/tribes/tribesbg1.gif');
    }
    &.bg2 {
        background-image:url('/images/tribes/tribesbg2.gif');
    }
    &.bg3 {
        background-image:url('/images/tribes/tribesbg3.gif');
    }

    th {
        background-color:#002800;
       

        // font-weight: bold;
        padding: 5px;
        text-transform: uppercase;
        font-size: 10px;
        cursor:pointer;
        text-shadow:-1px 1px 0px #000;

        button {
            color:var(--light-orange);
        }
    }
    tr:hover {
        color:#fff;
    }
    td {
        border: 1px solid var(--dark-green);
        padding: 2px 5px;
    }
    .name {
        // text-align: left;
        white-space: nowrap;
    }

    .status img {
        display:inline-block;
    }

    .conn {
        border-radius: 100%;
        height:10px;
        aspect-ratio:1;
        display:block;
        margin:0 auto;
        &.good {
            background-color:var(--bright-green);
        }
        &.okay {
           background-color:#f4ca3d;
        }
        &.bad {
            background-color:red;
        }
    }


}

.green-border {
    outline:1px solid var(--bright-green);
    position:relative;
    z-index: 1;

    &::before {
        content: "";
        position: absolute;
        top: 0;
        left: -4px;
        right: -4px;
        bottom: 0;
        border-left: 1px solid var(--bright-green);
        border-right: 1px solid var(--bright-green);
        z-index: -1;
    }

    &::after {
        content: "";
        position: absolute;
        top: -4px;
        left: 0;
        right: 0;
        bottom: -4px;
        border-top: 1px solid var(--bright-green);
        border-bottom: 1px solid var(--bright-green);
        z-index: -1;
    }
}
@media (max-width: 900px) {
    #tribesMasterList tr *:nth-child(5),
    #tribesMasterList tr *:nth-child(2),
    #tribesMasterList tr *:nth-child(1) {
        display:none;
    }
}
@media (max-width: 800px) {
    #tribesMasterList tr *:nth-child(4) {
        display:none;
    }
}
@media (max-width: 700px) {
    #tribesMasterList tr *:nth-child(8),
    #tribesMasterList tr *:nth-child(6) {
        display:none;
    }
}

</style>