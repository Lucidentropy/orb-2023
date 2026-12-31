<script lang="ts">
	import { toShown, toStored, type NumberControl } from '$lib/data/orbitalVelocity/tuning';
	import AxisField from './AxisField.svelte';
	import ChoiceField from './ChoiceField.svelte';

	interface Props {
		control: NumberControl;
		value: number;
		disabled?: boolean;
		onstart?: () => void;
		onchange: (value: number) => void;
	}

	let { control, value, disabled = false, onstart, onchange }: Props = $props();

	const ACROSS = 300;

	const shown = $derived(toShown(control, value));
	const [, label, unit = ''] = $derived(/^(.*?)(?: \(([^)]+)\))?$/.exec(control.label)!);
	const span = $derived(control.max - control.min || 1);
	const decimalsOf = (number: number) =>
		(String(Number(number.toFixed(3))).split('.')[1] ?? '').length;
	const nudge = $derived.by(() => {
		const steps = span / control.step / 100;
		if (!(steps > 1)) return control.step;
		const ten = 10 ** Math.floor(Math.log10(steps));
		return control.step * ten * [1, 2, 5, 10].find((one) => one * ten >= steps * 0.999)!;
	});

	const put = (next: number) => onchange(toStored(control, Number(next.toPrecision(10))));
	const within = (next: number) => Math.min(control.max, Math.max(control.min, next));

	function putNow(next: number) {
		onstart?.();
		put(next);
	}
</script>

{#if control.names}
	<ChoiceField
		name={control.label}
		options={control.names.map((name, i): [number, string] => [i, name])}
		value={Math.round(value)}
		{disabled}
		onchange={(next) => {
			onstart?.();
			onchange(next);
		}}
	/>
{:else}
	<AxisField
		name={label}
		value={shown}
		{unit}
		decimals={Math.max(decimalsOf(control.step), decimalsOf(shown))}
		perPixel={span / ACROSS}
		grain={control.step}
		filled={(shown - control.min) / span}
		{disabled}
		onstart={() => onstart?.()}
		onpull={(by, from) => put(within((from ?? 0) + by))}
		onend={() => {}}
		onset={putNow}
		onnudge={(way) => putNow(within(shown + way * nudge))}
	/>
{/if}
