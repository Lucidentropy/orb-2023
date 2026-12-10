<script lang="ts">
	import { page } from '$app/state';
	import { FORUM_BASE, SITE_IMAGES, STYLESHEET } from '$lib/data/forums/board';
	import type { Crumb } from '$lib/types/forums';
	import { CRUMB_SEP, DEAD_LINK, forumUrl, memberListUrl } from './format';
	import { decodeEntities } from './entities';

	let { children } = $props();

	const crumbs = $derived((page.data.crumbs ?? []) as Crumb[]);
	const section = $derived(page.route.id?.split('/')[2]?.replace('.php', '') ?? 'index');

	let zoomed = $state(false);

	/** Everything here is a read-only copy: links to pages that no longer exist and every form do nothing. */
	function deadClick(event: MouseEvent) {
		const link = (event.target as Element).closest('a');
		if (link?.getAttribute('href') === DEAD_LINK) event.preventDefault();
	}
</script>

<svelte:head>
	<link rel="stylesheet" href={STYLESHEET} />
</svelte:head>

<div
	id="phpbb"
	class="section-{section} ltr"
	onclickcapture={deadClick}
	onsubmitcapture={(e) => e.preventDefault()}
	role="presentation"
>
	<a id="top" aria-label="Top"></a>
	<div id="container">
		<header>
			<div id="shadow_left"></div>
			<div id="shadow_right"></div>
			<div id="randomquotes">
				<img
					src="{SITE_IMAGES}/icon_b0x0rz.gif"
					id="superpants"
					alt=""
					class:zoomed
					ondblclick={() => (zoomed = true)}
					onanimationend={() => (zoomed = false)}
				/>
				New random Orb Quote generator will go here.
			</div>
			<img src="{SITE_IMAGES}/page_cap_topl.png" id="brace_topl" alt="" /><img
				src="{SITE_IMAGES}/page_cap_topr.png"
				id="brace_topr"
				alt=""
			/><img src="{SITE_IMAGES}/page_cap_botl.png" id="brace_botl" alt="" /><img
				src="{SITE_IMAGES}/page_cap_botr.png"
				id="brace_botr"
				alt=""
			/>
			<a href={FORUM_BASE}
				><img src="{SITE_IMAGES}/header2.png" alt="Clan Orb" class="header_image" /></a
			>
			<ul class="right">
				<li><a href={memberListUrl()} title="View complete list of members">Members</a></li>
			</ul>
		</header>
		<div id="message-area">
			<div id="shadow_left"></div>
			<div id="shadow_right"></div>
			<a href="/">Clanorb.com</a> &#187;
			<a href={FORUM_BASE}>Forum Index</a>{#each crumbs as crumb (crumb.id)}{CRUMB_SEP}<a
					href={forumUrl(crumb.id)}>{decodeEntities(crumb.name)}</a
				>{/each}
		</div>
		<div id="main">
			<div id="shadow_left"></div>
			<div id="shadow_right"></div>
			<img src="{SITE_IMAGES}/page_cap_topl.png" id="brace_topl" alt="" /><img
				src="{SITE_IMAGES}/page_cap_topr.png"
				id="brace_topr"
				alt=""
			/>
			<a id="start_here" aria-label="Start of content"></a>

			{@render children()}

			<div class="cl"></div>
		</div>
		<div class="cl"></div>

		<div id="footer">
			<img src="{SITE_IMAGES}/page_cap_botl.png" id="brace_botl" alt="" /><img
				src="{SITE_IMAGES}/page_cap_botr.png"
				id="brace_botr"
				alt=""
			/>
			&copy; 2012 Clan Orb. Site design and content developed by Lucid and other members of Orb
		</div>
	</div>
	<div id="coolpeople">Only Cool people find this hidden text.</div>
	<a id="bottom" aria-label="Bottom"></a>
</div>

<style>
	/* The old header's double-click joke: the icon grows to fill the window, then fades away. */
	#superpants.zoomed {
		position: fixed;
		top: 0;
		left: 0;
		z-index: 1000;
		animation: superpants 2s ease-in forwards;
	}

	@keyframes superpants {
		0% {
			width: 16px;
			height: 16px;
			opacity: 1;
		}
		75% {
			width: 100vw;
			height: 100vh;
			opacity: 1;
		}
		100% {
			width: 100vw;
			height: 100vh;
			opacity: 0;
		}
	}
</style>
