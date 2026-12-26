<script lang="ts">
	interface Props {
		/** 1 to 5. */
		level: number;
		/** Only the word, in small letters. */
		short?: boolean;
	}

	let { level, short = false }: Props = $props();

	const LEVELS = ['', 'Easy', 'Medium', 'Hard', 'Very hard', 'Brutal'];
	const TONES = [
		'',
		'var(--orb-success)',
		'var(--orb-highlight)',
		'var(--orb-warning)',
		'var(--game-afterburner)',
		'var(--orb-danger-muted)'
	];
</script>

<span class={['level', short && 'short']} style:--tone={TONES[level]}>
	{#if !short}
		<span class="flex gap-1" aria-hidden="true">
			{#each { length: 5 }, at (at)}<i class={[at < level && 'on']}></i>{/each}
		</span>
	{/if}
	{LEVELS[level]}
</span>

<style>
	.level {
		display: inline-flex;
		align-items: center;
		gap: 0.75rem;
		color: var(--tone);
		font-size: 1.125rem;
	}

	.short {
		display: flex;
		margin-bottom: 0.125rem;
		font-size: 0.8125rem;
		line-height: 1;
	}

	i {
		width: 1rem;
		height: 0.75rem;
		background: color-mix(in srgb, var(--tone) 22%, transparent);
	}

	.on {
		background: var(--tone);
	}
</style>
