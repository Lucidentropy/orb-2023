<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { car, comments, globe, steam } from 'svelte-awesome/icons';
	import { DISCORD_INVITE, openDiscordModal } from '$lib/stores/discord.svelte';
	import { linkSections } from '$lib/data/links/links';
	import type { LinkItem } from '$lib/types/links';

	let { data } = $props();

	const isExternal = (href: string) => /^https?:\/\//.test(href);
	const isDiscord = (href: string) => href === DISCORD_INVITE || href.includes('discord.gg/');

	function hostOf(href: string) {
		return isExternal(href) ? new URL(href).hostname.replace(/^www\./, '') : 'clanorb.com';
	}

	function displayUrl(href: string) {
		if (!isExternal(href)) return `clanorb.com${href}`;
		const url = new URL(href);
		return hostOf(href) + (url.pathname === '/' ? '' : url.pathname);
	}

	function iconFor(href: string) {
		if (isDiscord(href)) return comments;
		const host = hostOf(href);
		if (host.includes('steamcommunity')) return steam;
		if (host.includes('rockstargames')) return car;
		return globe;
	}

	const isOrbDiscord = (link: LinkItem) => link.href === DISCORD_INVITE;

	/** Orb's own Discord opens the Discord modal rather than linking to the invite. */
	const linkProps = (link: LinkItem) => {
		if (isOrbDiscord(link))
			return { type: 'button', class: 'btn-link w-full text-left', onclick: openDiscordModal };
		const external = isExternal(link.href);
		return {
			href: link.href,
			target: external ? '_blank' : undefined,
			rel: external ? 'noopener noreferrer' : undefined
		};
	};
</script>

<PageMeta
	title="Links"
	description="Orb's Discord, Steam and GTA crew, member projects and Tribes community links."
/>

<Container>
	<PageHeader
		title="Links"
		subtitle="Orb-related links, member projects and communities we overlap with"
	/>

	<div class="space-y-10">
		{#each linkSections as section, i (section.title)}
			{@const compact = section.links.every((l) => isDiscord(l.href) && !l.note)}
			<section class="space-y-3">
				<div>
					<h2 class="link-heading">{section.title}</h2>
					{#if section.description}
						<p class="text-sm text-orb-muted">{section.description}</p>
					{/if}
				</div>

				{#if compact}
					<div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
						{#each section.links as link (link.href)}
							<svelte:element
								this={isOrbDiscord(link) ? 'button' : 'a'}
								{...linkProps(link)}
								class="group rounded flex items-center gap-3 px-3 py-2 no-underline {linkProps(link)
									.class ?? ''}"
							>
								<span class="text-orb-subtle group-hover:text-orb-highlight">↗</span>
								<span class="truncate text-orb-link group-hover:text-white">{link.label}</span>
							</svelte:element>
						{/each}
					</div>
				{:else}
					<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 {i === 0 ? 'lg:grid-cols-3' : ''}">
						{#each section.links as link (link.href)}
							<svelte:element
								this={isOrbDiscord(link) ? 'button' : 'a'}
								{...linkProps(link)}
								class="group rounded flex items-start gap-4 p-4 no-underline {linkProps(link)
									.class ?? ''}"
							>
								<span
									class="flex size-10 shrink-0 items-center justify-center rounded border border-border-faint bg-bg-deep/50 text-orb-muted transition group-hover:border-border group-hover:text-orb-highlight"
								>
									<Icon data={iconFor(link.href)} scale={1.3} />
								</span>
								<span class="min-w-0 flex-1">
									<span class="flex items-center gap-2">
										<span class="font-medium text-orb-link group-hover:text-white"
											>{link.label}</span
										>
										<span class="text-orb-subtle group-hover:text-orb-highlight">
											{isExternal(link.href) && !isOrbDiscord(link) ? '↗' : '→'}
										</span>
									</span>
									{#if link.note}
										<span class="mt-0.5 block text-sm text-orb-muted">{link.note}</span>
									{/if}
									{#if !isOrbDiscord(link)}
										<span class="mt-0.5 block truncate text-xs text-orb-subtle">
											{displayUrl(link.href)}
										</span>
									{/if}
								</span>
							</svelte:element>
						{/each}
					</div>
				{/if}
			</section>
		{/each}

		<section class="space-y-3">
			<h2 class="link-heading">Site Map</h2>
			<div class="columns-1 gap-4 sm:columns-2 xl:columns-3">
				{#each data.siteMap as group (group.title)}
					<div class="orb-card mb-4 break-inside-avoid">
						<h3 class="section-label">{group.title}</h3>
						<ul class="space-y-1">
							{#each group.links as page (page.href)}
								<li class="flex items-baseline justify-between gap-3">
									<a href={page.href} class="min-w-0 truncate">{page.label}</a>
									<span class="min-w-0 shrink-[4] truncate text-xs text-orb-subtle"
										>{page.href}</span
									>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</div>
		</section>
	</div>
</Container>

<style>
	.link-heading {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0;
		background: none;
	}

	.link-heading::after {
		content: '';
		flex: 1;
		height: 1px;
		background: linear-gradient(to right, var(--orb-border-strong), transparent);
	}
</style>
