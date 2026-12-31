<script lang="ts">
	interface Props {
		axis?: string;
		name: string;
		color?: string;
		value: number | null;
		unit: string;
		decimals: number;
		perPixel: number;
		grain: number;
		filled?: number;
		disabled?: boolean;
		onstart: () => void;
		onpull: (far: number, from: number | null) => void;
		onend: () => void;
		onset: (value: number) => void;
		onnudge: (way: number) => void;
	}

	let {
		axis,
		name,
		color = 'transparent',
		value,
		unit,
		decimals,
		perPixel,
		grain,
		filled,
		disabled = false,
		onstart,
		onpull,
		onend,
		onset,
		onnudge
	}: Props = $props();

	const SLOW = 0.2;
	const DEAD = 3;

	let drag: { pointer: number; x: number; far: number; pulling: boolean } | null = null;
	let pulled = $state<{ from: number | null; by: number } | null>(null);
	let typing = $state(false);

	const format = (number: number) =>
		`${(Math.abs(number) < grain / 100 ? 0 : number).toFixed(decimals)}${unit && ` ${unit}`}`;
	const shown = $derived.by(() => {
		if (!pulled) return value === null ? 'Mixed' : format(value);
		if (pulled.from !== null) return format(pulled.from + pulled.by);
		return `${pulled.by < 0 ? '' : '+'}${format(pulled.by)}`;
	});

	function press(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (event.button !== 0 || drag) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		drag = { pointer: event.pointerId, x: event.clientX, far: 0, pulling: false };
	}

	function move(event: PointerEvent) {
		if (drag?.pointer !== event.pointerId) return;
		const dx = event.clientX - drag.x;
		if (!drag.pulling) {
			if (Math.abs(dx) < DEAD) return;
			drag.pulling = true;
			pulled = { from: value, by: 0 };
			onstart();
		}
		drag.x = event.clientX;
		drag.far += dx * perPixel * (event.shiftKey ? SLOW : 1);
		const by = Math.round(drag.far / grain) * grain;
		if (!pulled || by === pulled.by) return;
		pulled = { ...pulled, by };
		onpull(by, pulled.from);
	}

	function release(event: PointerEvent) {
		if (drag?.pointer !== event.pointerId) return;
		const { pulling } = drag;
		drag = null;
		pulled = null;
		if (pulling) onend();
		else if (event.type === 'pointerup') typing = true;
	}

	function finish(event: Event & { currentTarget: HTMLInputElement }) {
		if (!typing) return;
		typing = false;
		const text = event.currentTarget.value.trim();
		const next = Number(text);
		if (!text || !Number.isFinite(next)) return;
		if (value === null || Number(value.toFixed(decimals)) !== next) onset(next);
	}
</script>

<div
	class="studio-field"
	style:--axis={color}
	style:--filled={filled === undefined ? 0 : Math.min(1, Math.max(0, filled))}
	role="group"
	 aria-label={name}
>
	<button class="nudge" aria-label="{name}, down a little" {disabled} onclick={() => onnudge(-1)}>
		<svg viewBox="0 0 8 12" aria-hidden="true"><path d="M7 1v10L1 6z" /></svg>
	</button>
	{#if typing}
		<!-- svelte-ignore a11y_autofocus -->
		<input
			type="text"
			inputmode="decimal"
			aria-label={name}
			value={value === null ? '' : value.toFixed(decimals)}
			autofocus
			onfocus={(event) => event.currentTarget.select()}
			onblur={finish}
			onkeydown={(event) => {
				if (event.key === 'Enter') event.currentTarget.blur();
				else if (event.key === 'Escape') typing = false;
				else return;
				event.stopPropagation();
			}}
		/>
	{:else}
		<button
			class="amount"
			{disabled}
			title="Drag to change, click to type"
			onpointerdown={press}
			onpointermove={move}
			onpointerup={release}
			onpointercancel={release}
			onlostpointercapture={release}
			onkeydown={(event) => {
				if (event.key !== 'Enter' && event.key !== ' ') return;
				event.preventDefault();
				typing = true;
			}}
		>
			<span>{#if axis !== undefined}<b>{axis}</b> {/if}{name}</span>
			<span class="number">{shown}</span>
		</button>
	{/if}
	<button class="nudge" aria-label="{name}, up a little" {disabled} onclick={() => onnudge(1)}>
		<svg viewBox="0 0 8 12" aria-hidden="true"><path d="M1 1v10l6-5z" /></svg>
	</button>
</div>

<style>
	input {
		min-width: 0;
		margin: 0;
		border: 0;
		border-radius: 0;
		font: inherit;
	}

	.amount {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		background: linear-gradient(#1f6c9c, #1f6c9c) no-repeat left / calc(var(--filled) * 100%) 100%;
		padding: 0 0.5rem;
		cursor: ew-resize;
		touch-action: none;
		user-select: none;
	}

	b {
		display: inline-block;
		width: 1rem;
		color: var(--axis);
	}

	.number,
	input {
		color: white;
		font-variant-numeric: tabular-nums;
	}

	input {
		padding: 0 0.375rem;
		background: var(--game-well);
		text-align: right;
	}
</style>
