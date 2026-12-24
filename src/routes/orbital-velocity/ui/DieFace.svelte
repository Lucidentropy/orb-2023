<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		/** Its place in `SYMBOLS`. */
		symbol: number;
		class?: ClassValue;
	}

	let { symbol, class: extra }: Props = $props();

	/** The symbols that are only lines, by their place. */
	const LINES: Record<number, string> = {
		6: 'M22 17 C15 19 17 29 26 28 C38 26 37 8 24 8 C12 8 9 18 11 25 M24 28 V41 M13 41 H35',
		7: 'M30 7 A18 18 0 1 0 41 30 A14.5 14.5 0 0 1 30 7 Z M6 42 L42 6',
		8: 'M8 32 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0 M26 32 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0 M15 25 C15 6 33 6 33 25',
		9: 'M15 6 V42 M33 6 V42 M15 14 H33 M15 24 H33 M15 34 H26',
		10: 'M24 5 L29 17 L42 18 L32 26 L35 39 L24 32 L13 39 L16 26 L6 18 L19 17 Z M24 39 V44',
		11: 'M12 9 V39 M24 9 V29 M36 9 V39 M24 38 V39',
		13: 'M7 10 H24 V38 H41 M19 24 H29',
		14: 'M7 23 H41 C41 36 33 41 24 41 C15 41 7 36 7 23 Z M17 16 C13 12 21 10 17 6 M31 16 C27 12 35 10 31 6',
		15: 'M24 24 C24 20 30 20 30 25 C30 32 18 32 18 24 C18 14 36 14 36 26 C36 41 11 41 11 24 C11 8 29 5 39 12',
		16: 'M8 24 H38 M28 13 L39 24 L28 35',
		17: 'M9 8 H39 L24 24 L39 40 H9 L24 24 Z M24 34 V35'
	};
</script>

<svg
	class={extra}
	viewBox="0 0 48 48"
	fill="none"
	stroke="currentColor"
	stroke-width="3"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#if symbol === 0}
		<circle cx="24" cy="24" r="16" stroke-dasharray="7 9.75" />
		<circle cx="24" cy="24" r="4" fill="currentColor" stroke="none" />
	{:else if symbol === 1}
		<path d="M30 7 A18 18 0 1 0 41 30 A14.5 14.5 0 0 1 30 7 Z" fill="currentColor" />
	{:else if symbol === 2}
		<circle cx="33" cy="15" r="7" fill="currentColor" />
		<path d="M23 15 L7 31 M27 22 L10 39 M34 26 L20 40" />
	{:else if symbol === 3}
		<circle cx="24" cy="24" r="10" fill="currentColor" stroke="none" />
		<path d="M14.5 27 C5 34 3 39 8 40 C16 41 41 21 40 11 C39 7 33 10 28.5 13.5" />
	{:else if symbol === 4}
		<circle cx="24" cy="24" r="8" fill="currentColor" stroke="none" />
		{#each [0, 45, 90, 135, 180, 225, 270, 315] as angle (angle)}
			<path d="M24 5 V11" transform="rotate({angle} 24 24)" />
		{/each}
	{:else if symbol === 5}
		<circle cx="24" cy="24" r="6.5" />
		<path
			d="M13 24 H9 M35 24 H39 M13 9 C5 9 11 21 4 24 C11 27 5 39 13 39 M35 9 C43 9 37 21 44 24 C37 27 43 39 35 39"
		/>
	{:else if symbol === 12}
		<path d={LINES[6]} transform="rotate(180 24 24)" />
	{:else}
		<path d={LINES[symbol]} />
	{/if}
</svg>
