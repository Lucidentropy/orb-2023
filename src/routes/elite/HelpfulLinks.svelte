<script lang="ts">
	const links = [
		{ title: 'EDSM', href: 'https://www.edsm.net', desc: 'Elite Dangerous Star Map: track your exploration log and find systems' },
		{ title: 'Inara', href: 'https://inara.cz', desc: 'Commander profiles, squadron tools, engineers and trade routes' },
		{ title: 'EDSY', href: 'https://edsy.org', desc: 'Ship outfitter and build planner' },
		{ title: 'Spansh', href: 'https://spansh.co.uk', desc: 'Neutron highway plotter and galaxy route tools' },
		{ title: 'Roguey', href: 'https://roguey.co.uk/elite-dangerous/', desc: 'Guides and reference pages for ships, engineers and more' },
		{ title: 'Canonn', href: 'https://canonn.science', desc: 'Xenobiology, Thargoid and Guardian research database' }
	];
</script>

<div class="ed-panel flex h-full flex-col gap-4 p-4 sm:p-5">
	<div class="ed-title">External resources</div>
	<div class="ed-scroll grid min-h-0 flex-1 grid-cols-1 content-start gap-2 overflow-y-auto sm:grid-cols-2 xl:grid-cols-3">
		{#each links as { title, href, desc } (href)}
			<a {href} target="_blank" rel="noopener" class="link-tile">
				<div class="text-lg tracking-widest uppercase">{title} ↗</div>
				<div class="tile-rule"></div>
				<div class="text-sm leading-relaxed tracking-wide uppercase opacity-80">{desc}</div>
			</a>
		{/each}
	</div>
</div>

<style>
	.link-tile {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 1rem;
		min-height: 9rem;
		color: var(--ed-accent-bright);
		background: rgba(102, 204, 255, 0.1);
		transition:
			background 0.12s,
			color 0.12s,
			box-shadow 0.12s;
	}
	.tile-rule {
		height: 1px;
		background: currentColor;
	}
	.link-tile:hover {
		background: var(--ed-accent);
		color: #000;
		box-shadow: 0 0 18px rgba(102, 204, 255, 0.45);
	}
</style>
