<script lang="ts">
	import {
		canWear,
		COSMETIC_IDS,
		COSMETIC_KINDS,
		COSMETICS,
		isCosmetic,
		NO_COSMETICS,
		withWorn
	} from '$lib/data/orbitalVelocity/cosmetics';
	import type { CosmeticId, CosmeticKind, PilotCosmetics } from '$lib/types/orbitalVelocity';
	import Toggle from './ui/Toggle.svelte';

	interface Props {
		cosmetics: PilotCosmetics;
		onchange: (cosmetics: PilotCosmetics) => void;
	}

	let { cosmetics, onchange }: Props = $props();

	let current = $derived(cosmetics);

	const kinds = (Object.keys(COSMETIC_KINDS) as CosmeticKind[]).map((kind) => ({
		kind,
		name: COSMETIC_KINDS[kind],
		ids: COSMETIC_IDS.filter((id) => COSMETICS[id].kind === kind)
	}));
	const isChoice = ({ ids }: { ids: CosmeticId[] }) => ids.length > 1 && canWear(ids[0]);
	const choices = kinds.filter(isChoice);
	const switches = kinds.filter((kind) => !isChoice(kind)).flatMap(({ ids }) => ids);

	function change(next: PilotCosmetics) {
		current = next;
		onchange(next);
	}

	const having = (id: CosmeticId) => [...new Set([...current.owned, id])];

	const wear = (id: CosmeticId, on: boolean) =>
		change({ owned: having(id), worn: withWorn(current.worn, id, on) });

	function pick(ids: CosmeticId[], picked: string) {
		if (isCosmetic(picked)) wear(picked, true);
		else change({ ...current, worn: current.worn.filter((id) => !ids.includes(id)) });
	}

	function turn(id: CosmeticId, on: boolean) {
		if (canWear(id)) wear(id, on);
		else
			change({
				...current,
				owned: on ? having(id) : current.owned.filter((other) => other !== id)
			});
	}
</script>

<div class="mt-1 flex items-center justify-between gap-2">
	<h3 class="game-heading m-0 grow" id="sandbox-tool-cosmetics" tabindex="-1">
		Travelling merchant
	</h3>
	<button
		class="game-btn-secondary game-btn-small"
		title="Has everything he sells, and leaves on what’s on"
		onclick={() => change({ ...current, owned: COSMETIC_IDS })}>Everything</button
	>
	<button
		class="game-btn-secondary game-btn-small"
		title="Has nothing he sells"
		onclick={() => change(NO_COSMETICS)}>Nothing</button
	>
</div>
<div class="grid grid-cols-2 gap-2">
	{#each choices as { kind, name, ids } (kind)}
		<label class="flex flex-col gap-1">
			<span class="game-label">{name}</span>
			<select
				class="game-field w-full min-w-0"
				value={current.worn.find((id) => ids.includes(id)) ?? ''}
				onchange={(e) => pick(ids, e.currentTarget.value)}
			>
				<option value="">None</option>
				{#each ids as id (id)}
					<option value={id}>{COSMETICS[id].name}</option>
				{/each}
			</select>
		</label>
	{/each}
</div>
<div class="grid grid-cols-2 gap-x-5 gap-y-2">
	{#each switches as id (id)}
		<Toggle
			label={COSMETICS[id].name}
			kind="switch"
			checked={(canWear(id) ? current.worn : current.owned).includes(id)}
			onchange={(on) => turn(id, on)}
		/>
	{/each}
</div>
