<script lang="ts">
	import { brokenImage } from '$lib/client/brokenImage';
	import type { CommunityGameMedia } from '$lib/types/about';

	let { games }: { games: CommunityGameMedia[] } = $props();

	let active = $state(0);
	let brokenLogos = $state<string[]>([]);
</script>

<ul class="flex h-[540px] list-none flex-col gap-1 pl-0 md:h-[270px] md:flex-row">
	{#each games as game, index (game.name)}
		{@const open = index === active}
		{@const showLogo = game.logo && !brokenLogos.includes(game.name)}
		<li
			class="relative min-h-0 min-w-0 basis-0 overflow-hidden rounded border bg-bg-deep transition-[flex-grow,border-color] duration-500 ease-out {open
				? 'grow-[6] border-border-strong'
				: 'grow border-border-faint'}"
			onmouseenter={() => (active = index)}
		>
			<button
				class="btn-link group absolute inset-0 block h-full w-full text-left"
				aria-expanded={open}
				aria-label={game.name}
				onclick={() => (active = index)}
				onfocus={() => (active = index)}
			>
				{#if game.image}
					<img
						src={game.image}
						alt=""
						loading="lazy"
						class="absolute inset-0 h-full w-full object-cover transition-[filter,transform] duration-500 {open
							? 'scale-100'
							: 'scale-110 brightness-50 grayscale-[40%] group-hover:brightness-75'}"
					/>
				{/if}
				<span class="shade absolute inset-0" aria-hidden="true"></span>

				{#if open}
					{#if showLogo}
						<img
							src={game.logo}
							alt=""
							class="logo absolute bottom-4 left-4 max-h-[45%] max-w-[60%] object-contain"
							use:brokenImage={() => (brokenLogos = [...brokenLogos, game.name])}
						/>
					{:else}
						<span class="absolute bottom-4 left-4 font-display text-3xl text-white">{game.name}</span>
					{/if}
				{:else}
					<span
						class="absolute inset-y-0 left-3 flex items-center font-mono text-xs tracking-widest whitespace-nowrap text-orb-highlight uppercase md:inset-x-0 md:top-auto md:bottom-4 md:left-0 md:justify-center md:[writing-mode:vertical-rl] md:rotate-180"
					>
						{game.name}
					</span>
				{/if}
			</button>		</li>
	{/each}
</ul>

<style>
	.shade {
		background: linear-gradient(to top, rgba(0, 0, 0, 0.75), transparent 60%);
	}

	.logo {
		filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.6));
	}
</style>
