<script lang="ts">
	import type { classBuffs } from '$lib/data/orbitalVelocity/classBuffs';

	interface Props {
		buffs: ReturnType<typeof classBuffs>;
		/** Leaves out their boxes, one under the other. */
		plain?: boolean;
	}

	let { buffs, plain = false }: Props = $props();
</script>

<ul class={['m-0 grid list-none p-0', plain ? 'content-start gap-5' : 'buffs gap-3']}>
	{#each buffs as { id, name, about, shape, tone } (id)}
		<li class={['m-0 flex items-start gap-4', !plain && 'game-well p-4']}>
			<span class="buff flex size-12 shrink-0 items-center justify-center" style:color={tone}>
				<svg viewBox="0 0 24 24" class="size-8" aria-hidden="true">
					<path d={shape} fill="currentColor" fill-rule="evenodd" />
				</svg>
			</span>
			<div class="flex min-w-0 flex-col gap-1">
				<h5 class="game-text m-0 text-xl leading-tight text-white">{name}</h5>
				<p class="m-0 leading-relaxed text-orb-muted">{about}</p>
			</div>
		</li>
	{/each}
</ul>

<style>
	.buffs {
		grid-template-columns: repeat(auto-fit, minmax(min(24rem, 100%), 1fr));
	}

	.buff {
		border: 2px solid var(--orb-highlight);
		background: rgb(4 8 14 / 0.82);
	}
</style>
