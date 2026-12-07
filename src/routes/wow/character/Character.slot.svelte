<script lang="ts">
	import { wowQualityColor } from '$lib/wow/format';
	import { itemEnchant, itemGems, wowheadAttrs } from '$lib/wow/items';
	import type { WowEditionConfig, WowSlotItem } from '$lib/types/wow';

	let {
		slotType,
		item,
		equipped,
		edition,
		align = 'left',
		mogged = false
	}: {
		slotType: string;
		item: WowSlotItem | undefined;
		equipped: WowSlotItem[];
		edition: WowEditionConfig;
		/** Which side the icon sits on; the text follows on the inside. */
		align?: 'left' | 'right';
		/** Shows the transmog in place of the equipped item, when the slot has one. */
		mogged?: boolean;
	} = $props();

	const look = $derived(mogged ? (item?.look ?? null) : null);
	const wh = $derived(
		look
			? { href: `https://www.wowhead.com/item=${look.id}`, dataWowhead: `item=${look.id}` }
			: item
				? wowheadAttrs(item, equipped, edition)
				: null
	);
	const enchant = $derived(item && !look ? itemEnchant(item) : null);
	const gems = $derived(item && !look ? itemGems(item) : []);
	const color = $derived(wowQualityColor(look ? (look.quality ?? undefined) : item?.quality?.type));
	const iconUrl = $derived(look ? look.iconUrl : item?.iconUrl);
	const shownName = $derived(look ? look.name : item?.name);
	const slotLabel = $derived(slotType.replace(/_\d/, '').replace(/_/g, ' ').toLowerCase());
</script>

<div
	class="slot pointer-events-auto flex min-h-12 items-center gap-2.5 {align === 'right'
		? 'md:flex-row-reverse md:text-right'
		: ''}"
	title={shownName ?? slotLabel}
>
	{#if iconUrl && wh}
		<a
			href={wh.href}
			data-wowhead={wh.dataWowhead}
			target="_blank"
			rel="noopener noreferrer"
			class="slot-icon shrink-0 no-underline"
			style="--quality: {color};"
		>
			<img
				src={iconUrl}
				alt={shownName}
				class="h-11 w-11 rounded border border-black object-cover"
				onerror={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
			/>
		</a>
	{:else}
		<div class="h-11 w-11 shrink-0 rounded border border-border-faint/30 bg-black/40"></div>
	{/if}

	{#if item && wh}
		<div class="min-w-0 flex-1 leading-tight">
			<a
				href={wh.href}
				data-wowhead={wh.dataWowhead}
				target="_blank"
				rel="noopener noreferrer"
				class="slot-text block truncate text-sm font-medium no-underline"
				style="color: {color};"
			>
				{shownName}
			</a>
			<p
				class="slot-text mb-0 flex items-center gap-1.5 text-xs text-orb-muted {align === 'right'
					? 'md:justify-end'
					: ''}"
			>
				{#if look}
					<span class="truncate">Transmog</span>
				{:else if edition.features.itemLevel}
					<span class="font-semibold text-white/85 tabular-nums">{item.level?.value ?? '—'}</span>
				{/if}
				{#each gems as gem (gem)}
					<img
						src={gem.iconUrl}
						alt={gem.name}
						title="{gem.name}: {gem.displayString}"
						class="h-3.5 w-3.5 rounded-sm"
						onerror={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
					/>
				{/each}
				{#if enchant}
					<span class="enchant truncate" title={enchant.text}>{enchant.text}</span>
				{/if}
			</p>
		</div>
	{:else}
		<p class="slot-text mb-0 flex-1 text-xs text-orb-subtle capitalize">{slotLabel}</p>
	{/if}
</div>

<style>
	.slot-icon img {
		outline: 1px solid var(--quality);
		box-shadow:
			0 0 6px color-mix(in srgb, var(--quality) 45%, transparent),
			0 2px 6px rgba(0, 0, 0, 0.8);
		transition: box-shadow 150ms ease;
	}

	.slot-icon:hover img {
		box-shadow:
			0 0 12px var(--quality),
			0 2px 6px rgba(0, 0, 0, 0.8);
	}

	.slot-text {
		text-shadow:
			0 1px 2px rgba(0, 0, 0, 0.95),
			0 0 8px rgba(0, 0, 0, 0.9);
	}

	.enchant {
		color: rgba(30, 255, 0, 0.85);
	}
</style>
