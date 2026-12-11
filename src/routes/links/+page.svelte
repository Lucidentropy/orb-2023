<PageMeta
	title="Links"
	description="Orb's Discord, Steam and GTA crew, member projects and Tribes community links."
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { DISCORD_INVITE, openDiscordModal } from '$lib/stores/discord.svelte';
	import { linkSections } from '$lib/data/links/links';

	let { data } = $props();

	const isExternal = (href: string) => /^https?:\/\//.test(href);

	function displayUrl(href: string) {
		if (!isExternal(href)) return `clanorb.com${href}`;
		const url = new URL(href);
		return url.hostname.replace(/^www\./, '') + (url.pathname === '/' ? '' : url.pathname);
	}
</script>

<Container>
	<PageHeader
		title="Links"
		subtitle="Orb-related links, member projects and communities we overlap with"
	/>

	<div class="space-y-8">
		{#each linkSections as section (section.title)}
			<section class="space-y-3">
				<h2>{section.title}</h2>
				{#if section.description}
					<p class="text-sm text-orb-muted">{section.description}</p>
				{/if}

				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
					{#each section.links as link (link.href)}
						{@const external = isExternal(link.href)}
						<a
							href={link.href}
							target={external ? '_blank' : undefined}
							rel={external ? 'noopener noreferrer' : undefined}
							onclick={link.href === DISCORD_INVITE ? openDiscordModal : undefined}
							class="group block rounded border border-border-faint/60 bg-bg-deep/20 px-4 py-3 no-underline transition hover:border-border hover:bg-bg-deep/35"
						>
							<div class="flex items-center justify-between gap-4">
								<span class="font-medium text-orb-link group-hover:text-white">{link.label}</span>
								<span class="text-orb-subtle transition group-hover:text-orb-highlight">
									{external ? '↗' : '→'}
								</span>
							</div>
							{#if link.note}
								<div class="mt-1 text-sm text-orb-muted">{link.note}</div>
							{/if}
							<div class="mt-1 truncate text-xs text-orb-subtle">{displayUrl(link.href)}</div>
						</a>
					{/each}
				</div>
			</section>
		{/each}

		<section class="space-y-3">
			<h2>Site Map</h2>
			<div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
				{#each data.siteMap as group (group.title)}
					<div>
						<h3 class="section-label">{group.title}</h3>
						<ul class="space-y-1">
							{#each group.links as page (page.href)}
								<li class="truncate">
									<a href={page.href}>{page.label}</a>
									<span class="text-xs text-orb-subtle">{page.href}</span>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</div>
		</section>
	</div>
</Container>
