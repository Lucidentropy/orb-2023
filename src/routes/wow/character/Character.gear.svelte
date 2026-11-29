<script lang="ts">
    import { wowQualityColor } from '$lib/wow/format';
    import { itemEnchant, itemGems, wowheadAttrs as itemLinkAttrs } from '$lib/wow/items';
    import CharacterModel from './Character.model.svelte';
    import type { WowCharacterData, WowEditionConfig, WowSlotItem, WowMediaAsset } from '$lib/types/wow';

    let {
        charData,
        classId,
        edition,
    }: {
        charData: WowCharacterData | null;
        edition: WowEditionConfig;
        classId: number | undefined;
    } = $props();

    const leftSlots  = ['HEAD','NECK','SHOULDER','BACK','CHEST','SHIRT','TABARD','WRIST'];
    const rightSlots = ['HANDS','WAIST','LEGS','FEET','FINGER_1','FINGER_2','TRINKET_1','TRINKET_2'];
    const weaponSlots = $derived(
        edition.id === 'forever' ? ['MAIN_HAND','OFF_HAND','RANGED'] : ['MAIN_HAND','OFF_HAND']
    );

    const slotMap = $derived(charData?.equipment?.slotMap ?? {} as Record<string, WowSlotItem>);

    function itemTitle(item: WowSlotItem) {
        return edition.features.itemLevel
            ? `${item.name} (ilvl ${item.level?.value ?? '?'})`
            : (item.name ?? '');
    }

    function wowheadAttrs(item: WowSlotItem) {
        return itemLinkAttrs(item, Object.values(slotMap), edition);
    }
</script>

<div
    class="relative w-full flex-1 min-h-0 overflow-hidden"
    style={classId ? `background: url('/images/wow/character_bg_${classId}.webp') center center / 150% no-repeat; background-color: #000;` : 'background-color: #000;'}
>
    <div class="absolute inset-0 z-0 pointer-events-none" style="background: radial-gradient(ellipse at center, transparent 20%, rgba(0,0,0,0.55) 60%, rgba(0,0,0,0.9) 100%);"></div>

    <div class="relative h-full p-6">
        {#if charData?.equipment}
            <div class="relative flex h-full items-stretch justify-center gap-4 mx-auto max-w-[920px]">

                <!-- Left slots -->
                <div class="absolute left-6 top-6 z-20 flex w-[240px] flex-col gap-1 shrink-0">
                    {#each [...leftSlots] as slotType (slotType)}
                        {@const item = slotMap[slotType]}
                        {@const wh = item ? wowheadAttrs(item) : null}
                        <div
                            class="flex min-h-[44px] items-center gap-2"
                            title={item ? itemTitle(item) : slotType.replace(/_/g,' ')}
                        >
                            <div class="relative z-20 shrink-0 group">
                                {#if item?.iconUrl && wh}
                                    <a href={wh.href} data-wowhead={wh.dataWowhead} target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
                                        <img
                                            src={item.iconUrl}
                                            alt={item.name}
                                            class="h-11 w-11 rounded-sm border border-black/60 object-cover"
                                            style="outline: 1px solid {wowQualityColor(item.quality?.type)}; box-shadow: 0 0 4px {wowQualityColor(item.quality?.type)}44;"
                                            onerror={(e) => { (e.target as HTMLImageElement).style.display='none'; }}
                                        />
                                    </a>
                                {:else}
                                    <div class="flex h-11 w-11 items-center justify-center rounded-sm border border-border-faint/20 bg-black/30">
                                        <span class="px-0.5 text-center text-[8px] uppercase leading-tight text-orb-highlight/20">
                                            {slotType.replace(/_\d/,'').replace(/_/g,' ')}
                                        </span>
                                    </div>
                                {/if}
                            </div>

                            {#if item && wh}
                                {@const enchant = itemEnchant(item)}
                                {@const gems = itemGems(item)}
                                <div class="min-w-0 flex-1">
                                    <a
                                        href={wh.href}
                                        data-wowhead={wh.dataWowhead}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="mb-0 block truncate text-[11px] font-medium"
                                        style={`text-decoration:none;color: ${wowQualityColor(item.quality?.type)}; text-shadow: 0 1px 2px rgba(0,0,0,0.95), 0 0 8px rgba(0,0,0,0.9);`}
                                    >
                                        {item.name}
                                    </a>
                                    {#if gems.length}
                                        <div class="flex items-center gap-0.5 mt-0.5">
                                            {#each gems as gem (gem)}
                                                <img
                                                    src={gem.iconUrl}
                                                    alt={gem.name}
                                                    title="{gem.name}: {gem.displayString}"
                                                    class="h-3 w-3 rounded-sm"
                                                    onerror={(e) => { (e.target as HTMLImageElement).style.display='none'; }}
                                                />
                                            {/each}
                                        </div>
                                    {/if}
                                    {#if enchant}
                                        <p
                                            class="mb-0 truncate text-[9px]"
                                            style="color: rgba(30,255,0,0.85); text-shadow: 0 1px 2px rgba(0,0,0,0.95);"
                                            title={enchant.text}
                                        >
                                            {enchant.text}
                                        </p>
                                    {/if}
                                    {#if edition.features.itemLevel}
                                        <p
                                            class="mb-0 text-[10px]"
                                            style="color: rgba(255,255,255,0.78); text-shadow: 0 1px 2px rgba(0,0,0,0.95), 0 0 8px rgba(0,0,0,0.9);"
                                        >
                                            {item.level?.value ?? '—'}
                                        </p>
                                    {/if}
                                </div>
                            {:else}
                                <div class="flex-1"></div>
                            {/if}
                        </div>
                    {/each}
                </div>

                <!-- Character model + weapons -->
                <div class="relative flex-1 z-10" style="min-height: 480px;">
                    <div class="absolute inset-0 z-10">
                        <CharacterModel
                            realm={edition.features.model3d ? charData.meta?.realm : undefined}
                            name={edition.features.model3d ? charData.meta?.name : undefined}
                            fallbackUrl={charData.media?.assets?.find((a: WowMediaAsset) => a.key === 'main-raw')?.value}
                        />
                    </div>

                    <!-- The bar lets drags through to the model; only its contents take clicks -->
                    <div class="pointer-events-none absolute bottom-0 left-0 right-0 z-20 flex items-start justify-center gap-3 pb-1 [&>div>*]:pointer-events-auto">
                        <!-- Main hand label -->
                        <div class="w-[180px] text-right leading-tight">
                            {#if slotMap['MAIN_HAND']}
                                {@const wh = wowheadAttrs(slotMap['MAIN_HAND'])}
                                {@const enchant = itemEnchant(slotMap['MAIN_HAND'])}
                                <a
                                    href={wh.href}
                                    data-wowhead={wh.dataWowhead}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="mb-0 block truncate text-[11px] font-medium"
                                    style={`text-decoration:none;color: ${wowQualityColor(slotMap['MAIN_HAND']?.quality?.type)}; text-shadow: 0 1px 2px rgba(0,0,0,0.95), 0 0 8px rgba(0,0,0,0.9);`}
                                >
                                    {slotMap['MAIN_HAND']?.name}
                                </a>
                                {#if enchant}
                                    <a
                                        href="https://www.wowhead.com/{edition.wowheadPath}spell={enchant.id}"
                                        data-wowhead="spell={enchant.id}{edition.wowheadPath ? `&domain=${edition.id}` : ''}"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="mb-0 block truncate text-[9px]"
                                        style="text-decoration:none; color: rgba(30,255,0,0.85); text-shadow: 0 1px 2px rgba(0,0,0,0.95);"
                                        title={enchant.text}
                                    >
                                        {enchant.text}
                                    </a>
                                {/if}
                                {#if edition.features.itemLevel}
                                    <p
                                        class="mb-0 text-[10px]"
                                        style="color: rgba(255,255,255,0.78); text-shadow: 0 1px 2px rgba(0,0,0,0.95), 0 0 8px rgba(0,0,0,0.9);"
                                    >
                                        {slotMap['MAIN_HAND']?.level?.value ?? '—'}
                                    </p>
                                {/if}
                            {/if}
                        </div>

                        <!-- Weapon icons -->
                        <div class="flex shrink-0 justify-center gap-2">
                            {#each weaponSlots as slotType (slotType)}
                                {@const item = slotMap[slotType]}
                                {@const wh = item ? wowheadAttrs(item) : null}
                                <div class="relative" title={item ? itemTitle(item) : slotType.replace(/_/g,' ')}>
                                    {#if item?.iconUrl && wh}
                                        <a href={wh.href} data-wowhead={wh.dataWowhead} target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
                                            <img
                                                src={item.iconUrl}
                                                alt={item.name}
                                                class="h-12 w-12 rounded-sm border border-black/60 object-cover"
                                                style="outline: 1px solid {wowQualityColor(item.quality?.type)}; box-shadow: 0 0 4px {wowQualityColor(item.quality?.type)}44;"
                                                onerror={(e) => { (e.target as HTMLImageElement).style.display='none'; }}
                                            />
                                        </a>
                                    {:else}
                                        <div class="flex h-12 w-12 items-center justify-center rounded-sm border border-border-faint/20 bg-black/30">
                                            <span class="px-0.5 text-center text-[8px] uppercase leading-tight text-orb-highlight/20">
                                                {slotType.replace(/_/g,' ')}
                                            </span>
                                        </div>
                                    {/if}
                                </div>
                            {/each}
                        </div>

                        <!-- Off hand label -->
                        <div class="w-[180px] text-left leading-tight items-start">
                            {#if slotMap['OFF_HAND']}
                                {@const wh = wowheadAttrs(slotMap['OFF_HAND'])}
                                {@const enchant = itemEnchant(slotMap['OFF_HAND'])}
                                <a
                                    href={wh.href}
                                    data-wowhead={wh.dataWowhead}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="mb-0 block truncate text-[11px] font-medium"
                                    style={`text-decoration:none;color: ${wowQualityColor(slotMap['OFF_HAND']?.quality?.type)}; text-shadow: 0 1px 2px rgba(0,0,0,0.95), 0 0 8px rgba(0,0,0,0.9);`}
                                >
                                    {slotMap['OFF_HAND']?.name}
                                </a>
                                {#if enchant}
                                    <a
                                        href="https://www.wowhead.com/{edition.wowheadPath}spell={enchant.id}"
                                        data-wowhead="spell={enchant.id}{edition.wowheadPath ? `&domain=${edition.id}` : ''}"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="mb-0 block truncate text-[9px]"
                                        style="text-decoration:none; color: rgba(30,255,0,0.85); text-shadow: 0 1px 2px rgba(0,0,0,0.95);"
                                        title={enchant.text}
                                    >
                                        {enchant.text}
                                    </a>
                                {/if}
                                {#if edition.features.itemLevel}
                                    <p
                                        class="mb-0 text-[10px]"
                                        style="color: rgba(255,255,255,0.78); text-shadow: 0 1px 2px rgba(0,0,0,0.95), 0 0 8px rgba(0,0,0,0.9);"
                                    >
                                        {slotMap['OFF_HAND']?.level?.value ?? '—'}
                                    </p>
                                {/if}
                            {/if}
                        </div>
                    </div>
                </div>

                <!-- Right slots -->
                <div class="absolute right-6 top-6 z-20 flex w-[240px] flex-col gap-1 shrink-0">
                    {#each [...rightSlots] as slotType (slotType)}
                        {@const item = slotMap[slotType]}
                        {@const wh = item ? wowheadAttrs(item) : null}
                        <div
                            class="flex min-h-[44px] items-center gap-2"
                            title={item ? itemTitle(item) : slotType.replace(/_/g,' ')}
                        >
                            {#if item && wh}
                                {@const enchant = itemEnchant(item)}
                                {@const gems = itemGems(item)}
                                
                                <div class="relative z-20 min-w-0 flex-1 text-right leading-tight">
                                    <a
                                        href={wh.href}
                                        data-wowhead={wh.dataWowhead}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="mb-0 block truncate text-[11px] font-medium"
                                        style={`text-decoration:none;color: ${wowQualityColor(item.quality?.type)}; text-shadow: 0 1px 2px rgba(0,0,0,0.95), 0 0 8px rgba(0,0,0,0.9);`}
                                    >
                                        {item.name}
                                    </a>
                                    {#if gems.length}
                                        <div class="flex items-center justify-end gap-0.5 mt-0.5">
                                            {#each gems as gem (gem)}
                                                <img
                                                    src={gem.iconUrl}
                                                    alt={gem.name}
                                                    title="{gem.name}: {gem.displayString}"
                                                    class="h-3 w-3 rounded-sm"
                                                    onerror={(e) => { (e.target as HTMLImageElement).style.display='none'; }}
                                                />
                                            {/each}
                                        </div>
                                    {/if}
                                    {#if enchant}
                                        <p
                                            class="mb-0 truncate text-[9px]"
                                            style="color: rgba(30,255,0,0.85); text-shadow: 0 1px 2px rgba(0,0,0,0.95);"
                                            title={enchant.text}
                                        >
                                            {enchant.text}
                                        </p>
                                    {/if}
                                    {#if edition.features.itemLevel}
                                        <p
                                            class="mb-0 text-[10px]"
                                            style="color: rgba(255,255,255,0.78); text-shadow: 0 1px 2px rgba(0,0,0,0.95), 0 0 8px rgba(0,0,0,0.9);"
                                        >
                                            {item.level?.value ?? '—'}
                                        </p>
                                    {/if}
                                </div>
                            {:else}
                                <div class="flex-1"></div>
                            {/if}

                            <div class="relative z-20 shrink-0 group">
                                {#if item?.iconUrl && wh}
                                    <a href={wh.href} data-wowhead={wh.dataWowhead} target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
                                        <img
                                            src={item.iconUrl}
                                            alt={item.name}
                                            class="h-11 w-11 rounded-sm border border-black/60 object-cover"
                                            style="outline: 1px solid {wowQualityColor(item.quality?.type)}; box-shadow: 0 0 4px {wowQualityColor(item.quality?.type)}44;"
                                            onerror={(e) => { (e.target as HTMLImageElement).style.display='none'; }}
                                        />
                                    </a>
                                {:else}
                                    <div class="flex h-11 w-11 items-center justify-center rounded-sm border border-border-faint/20 bg-black/30">
                                        <span class="px-0.5 text-center text-[8px] uppercase leading-tight text-orb-highlight/20">
                                            {slotType.replace(/_\d/,'').replace(/_/g,' ')}
                                        </span>
                                    </div>
                                {/if}
                            </div>
                        </div>
                    {/each}
                </div>

            </div>
        {:else}
            <div class="py-8 text-center text-xs text-orb-highlight/30">Loading gear...</div>
        {/if}
    </div>
</div>