<script lang="ts">
	import { isCalm } from './graphics';

	interface Props {
		lines: string[];
		/** How many letters have been overheard so far, over all the lines. */
		heard: number;
	}

	let { lines, heard = $bindable() }: Props = $props();

	/** How fast people talk, in ms a letter, and how long the murmur takes over between two lines. */
	const LETTER = 55;
	const MURMUR = 2600;

	let starts = $derived(lines.map((_, index) => lines.slice(0, index).join('').length));
	let total = $derived(lines.join('').length);
	/** The line being told, or about to be. */
	let current = $derived(lines.findIndex((line, index) => heard < starts[index] + line.length));
	let waiting = $derived(heard < total && heard === starts[current]);

	$effect(() => {
		if (heard >= total) return;
		const { length } = lines[current];
		const whole = isCalm();
		const timer = setTimeout(
			() => (heard = whole ? starts[current] + length : heard + 1),
			waiting ? MURMUR + (whole ? length * LETTER : 0) : LETTER
		);
		return () => clearTimeout(timer);
	});
</script>

{#if lines.length}
	<ul class="m-0 flex max-w-5xl list-none flex-col gap-6 p-0" aria-label="Overheard">
		{#each lines as line, index (line)}
			{@const said = heard - starts[index]}
			{#if said > 0}
				<li
					class={[
						'game-text m-0 border-l-4 pl-5 text-2xl leading-snug transition-colors duration-1000 sm:text-4xl sm:leading-snug',
						index === current
							? 'border-orb-highlight text-white'
							: 'border-border-faint text-orb-muted'
					]}
				>
					<span class="sr-only">{line}</span>
					<span aria-hidden="true"
						>{line.slice(0, said)}<span class="invisible">{line.slice(said)}</span></span
					>
				</li>
			{/if}
		{/each}
	</ul>
	<p class="mt-6 mb-0 min-h-8 text-xl text-orb-subtle">
		{#if heard >= total}
			That’s all anyone has to say for now.
		{:else if waiting}
			<span class="motion-safe:animate-pulse">Murmuring, and the clink of glasses.</span>
		{/if}
	</p>
{:else}
	<p class="m-0 text-2xl text-orb-muted">Nothing anyone thinks is worth repeating.</p>
{/if}
