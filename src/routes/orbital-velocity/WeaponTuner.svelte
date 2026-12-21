<script module lang="ts">
	import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
	import {
		tuneWeapon,
		weaponControls,
		weaponSettings,
		type WeaponSettings
	} from '$lib/data/orbitalVelocity/weaponTuning';
	import type { LinearColor, Weapon } from '$lib/types/orbitalVelocity';

	/** What's in the files, as the weapons themselves change while editing. */
	let saved = $state.raw<Record<string, WeaponSettings>>(
		Object.fromEntries(Object.values(WEAPONS).map((each) => [each.id, weaponSettings(each)]))
	);
</script>

<script lang="ts">
	import { saveTuning } from './saveTuning';
	import TuneColor from './ui/TuneColor.svelte';
	import TunePanel from './ui/TunePanel.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	interface Props {
		weapon: Weapon;
		name: string;
		/** Called when a control is let go, so what else shows the weapon can follow. */
		onrelease: () => void;
	}

	let { weapon, name, onrelease }: Props = $props();

	let settings = $derived(weaponSettings(weapon));
	let changed = $derived(JSON.stringify(settings) !== JSON.stringify(saved[weapon.id]));
	const controls = $derived(weaponControls(weapon));

	/** Changes the weapon itself, so it can be tried out before it's saved. */
	function change(changes: WeaponSettings) {
		tuneWeapon(weapon, changes);
		settings = weaponSettings(weapon);
	}

	async function save() {
		const { id } = weapon;
		const sent = settings;
		await saveTuning('weapons', { id, settings: sent });
		saved = { ...saved, [id]: sent };
	}
</script>

<TunePanel
	title="Tune"
	noun="weapon"
	inline
	options={[{ id: weapon.id, name }]}
	selected={weapon.id}
	onselect={onrelease}
	{changed}
	onsave={save}
	onreset={() => {
		change(saved[weapon.id]);
		onrelease();
	}}
>
	{#each controls.flags as [path, label] (path)}
		<label class="game-check">
			<input
				type="checkbox"
				class="game-check-box"
				checked={settings[path] as boolean}
				onchange={(e) => {
					change({ [path]: e.currentTarget.checked });
					onrelease();
				}}
			/>
			{label}
		</label>
	{/each}
	{#each controls.numbers as [path, control] (path)}
		<TuneSlider
			id="weapon-{path}"
			{control}
			value={settings[path] as number}
			onchange={(value) => change({ [path]: value })}
			{onrelease}
		/>
	{/each}
	{#each controls.colors as [path, label] (path)}
		<TuneColor
			id="weapon-{path}"
			{label}
			value={settings[path] as LinearColor}
			onchange={(color) => change({ [path]: color })}
			{onrelease}
		/>
	{/each}
</TunePanel>
