<script lang="ts">
	interface Props {
		label: string;
		checked: boolean;
		/** A switch is for a setting that applies at once, a box for one that's saved with the rest. */
		kind?: 'switch' | 'box';
		disabled?: boolean;
		onchange: (checked: boolean) => void;
	}

	let { label, checked, kind = 'box', disabled = false, onchange }: Props = $props();
</script>

<label class="game-check">
	<input
		type="checkbox"
		role={kind === 'switch' ? 'switch' : undefined}
		class={kind === 'switch' ? 'game-switch' : 'game-check-box'}
		{checked}
		{disabled}
		onchange={(e) => onchange(e.currentTarget.checked)}
	/>
	{label}
</label>
