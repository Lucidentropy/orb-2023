<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		/** A short line over the title. */
		kicker?: string;
		size?: 'normal' | 'wide' | 'widest' | 'full';
		/** A tool's sidebar is open, so the window moves over. */
		aside?: boolean;
		/** Takes all the height there is, so it holds its size as what's inside changes. */
		tall?: boolean;
		children: Snippet;
		/** Buttons along the bottom. */
		actions?: Snippet;
	}

	let {
		title,
		kicker,
		size = 'normal',
		aside = false,
		tall = false,
		children,
		actions
	}: Props = $props();

	const id = $props.id();
</script>

<div
	class={[
		'pointer-events-none! absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-6',
		aside && 'sm:pl-126'
	]}
>
	<section
		class={[
			'game-frame pointer-events-auto m-0 max-h-full w-full rounded-none p-5 sm:p-6',
			tall && 'flex h-full flex-col',
			{ normal: 'max-w-4xl', wide: 'max-w-6xl', widest: 'max-w-7xl', full: 'max-w-[112rem]' }[size]
		]}
		aria-labelledby={id}
	>
		{#if kicker}
			<p class="game-kicker">{kicker}</p>
		{/if}
		<h2 {id} class="game-title">{title}</h2>
		<div class="game-streak" aria-hidden="true"></div>
		<div class={['mt-6 flex min-h-0 flex-col gap-3 overflow-y-auto pr-1', tall && 'flex-1']}>
			{@render children()}
		</div>
		{#if actions}
			<div class="mt-5 flex flex-wrap items-center gap-2">
				{@render actions()}
			</div>
		{/if}
	</section>
</div>
