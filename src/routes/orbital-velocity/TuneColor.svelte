<script lang="ts">
	import type { LinearColor } from '$lib/types/orbitalVelocity';
	import { fromHex, toHex } from '$lib/orbitalVelocity/colors';

	interface Props {
		id: string;
		label: string;
		value: LinearColor;
		onchange: (value: LinearColor) => void;
		onrelease: () => void;
	}

	let { id, label, value, onchange, onrelease }: Props = $props();
</script>

<div class="flex items-center justify-between gap-2">
	<label class="text-orb-muted" for={id}>{label}</label>
	<input
		{id}
		type="color"
		class="field-input h-7 w-20 cursor-pointer p-0.5"
		value={toHex(value)}
		oninput={(e) => onchange(fromHex(e.currentTarget.value))}
		onchange={onrelease}
	/>
</div>
