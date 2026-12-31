<script lang="ts" generics="T extends string | number">
	interface Props {
		name: string;
		options: [value: T, label: string][];
		value: T;
		disabled?: boolean;
		onchange: (value: T) => void;
	}

	let { name, options, value, disabled = false, onchange }: Props = $props();

	const at = $derived(options.findIndex(([one]) => one === value));

	function step(way: number) {
		const next = at < 0 ? 0 : (at + way + options.length) % options.length;
		onchange(options[next][0]);
	}
</script>

<div class="studio-field" role="group" aria-label={name}>
	<button class="nudge" aria-label="{name}, previous" {disabled} onclick={() => step(-1)}>
		<svg viewBox="0 0 8 12" aria-hidden="true"><path d="M7 1v10L1 6z" /></svg>
	</button>
	<label>
		<span>{name}</span>
		<select
			value={at}
			{disabled}
			onchange={(event) => onchange(options[Number(event.currentTarget.value)][0])}
		>
			{#each options as [one, label], i (one)}
				<option value={i}>{label}</option>
			{/each}
		</select>
	</label>
	<button class="nudge" aria-label="{name}, next" {disabled} onclick={() => step(1)}>
		<svg viewBox="0 0 8 12" aria-hidden="true"><path d="M1 1v10l6-5z" /></svg>
	</button>
</div>

<style>
	label {
		position: relative;
		display: flex;
		min-width: 0;
		align-items: center;
		padding-left: 0.5rem;
		color: #e8f5ff;
	}

	label span {
		flex: none;
		pointer-events: none;
	}

	select {
		min-width: 0;
		height: 100%;
		flex: 1;
		border: 0;
		background: none;
		padding: 0 0.5rem;
		color: white;
		font: inherit;
		text-align: right;
		text-align-last: right;
		appearance: none;
		cursor: pointer;
		outline: none;
	}

	option {
		background: #030a13;
		color: white;
		text-align: left;
	}
</style>
