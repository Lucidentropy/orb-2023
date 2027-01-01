<script lang="ts">
	import {
		abilityAt,
		ABILITIES,
		gunsText,
		kitCharges,
		type ChargedAbility,
		type FighterKit
	} from '$lib/data/orbitalVelocity/fighterKits';
	import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
	import { SLOT_ACTIONS } from '$lib/data/orbitalVelocity/keyBindings';
	import { keyName } from './controls.svelte';
	import { lookOf } from './fighterAbilities';
	import SlotIcon from './ui/SlotIcon.svelte';

	interface Props {
		kit: FighterKit;
	}

	let { kit }: Props = $props();

	const BOLTS = { 'yellow-bolt': '#ffc22e', 'blue-bolt': '#5c9dff' };

	let charges = $derived(kitCharges(kit));
	let rows = $derived(
		abilityAt(kit).flatMap((id, i) => {
			if (!id) return [];
			const carried = id in charges ? charges[id as ChargedAbility] : 0;
			return [
				{
					key: keyName(SLOT_ACTIONS[i]),
					...ABILITIES[id],
					...lookOf(id, kit),
					carried: carried > 1 && carried
				}
			];
		})
	);
	let bolt = $derived(WEAPONS[kit.bolt]);
</script>

<ul class="m-0 flex list-none flex-col gap-2 p-0">
	<li class="game-item m-0 flex items-center gap-3">
		<kbd class="game-key w-14 shrink-0 text-center">{keyName('fire')}</kbd>
		<span class="shrink-0" style:color={BOLTS[kit.bolt]}>
			<SlotIcon shape="power" />
		</span>
		<div class="min-w-0">
			<div class="game-text text-lg leading-tight text-white">{gunsText(kit)}</div>
			<div class="text-sm text-orb-muted">
				{bolt.damage.shield} damage each, one shot every {kit.reload} s.
			</div>
		</div>
	</li>
	{#each rows as { key, name, about, shape, tone, carried } (name)}
		<li class="game-item m-0 flex items-center gap-3">
			<kbd class="game-key w-14 shrink-0 text-center">{key}</kbd>
			<span class="shrink-0" style:color={tone}><SlotIcon {shape} /></span>
			<div class="min-w-0">
				<div class="game-text text-lg leading-tight text-white">
					{name}{carried ? ` ×${carried}` : ''}
				</div>
				<div class="text-sm text-orb-muted">{about}</div>
			</div>
		</li>
	{/each}
</ul>
