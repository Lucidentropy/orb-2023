<script lang="ts">
	import { isCalm } from '../graphics';
	import { CLEAR_MS, DARKEN_MS, loadingScreen } from '../loadingScreen.svelte';
	import LoadingOrbit from './LoadingOrbit.svelte';

	const { phase, label, progress } = $derived(loadingScreen);

	let screen = $state<HTMLElement>();

	/** An animation rather than a CSS transition, as the site turns those off while it changes pages. */
	$effect(() => {
		if (!screen || phase === 'off' || phase === 'black') return;
		const dark = phase === 'darkening';
		const fade = screen.animate(
			{ opacity: [getComputedStyle(screen).opacity, dark ? '1' : '0'] },
			{
				duration: isCalm() ? 0 : dark ? DARKEN_MS : CLEAR_MS,
				easing: dark ? 'ease-out' : 'ease-in-out',
				fill: 'forwards'
			}
		);
		if (dark) fade.finished.then(() => loadingScreen.darkened()).catch(() => {});
	});
</script>

{#if phase !== 'off'}
	<!-- A popover, so it lies over the site's header and works in full screen too. -->
	<div
		bind:this={screen}
		class={[
			'screen fixed inset-0 z-50 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-black p-6 text-sm opacity-0',
			phase === 'clearing' && 'pointer-events-none'
		]}
		popover="manual"
		{@attach (node) => node.showPopover()}
	>
		<div class={['inside flex h-full items-center justify-center', isCalm() && 'calm']}>
			<LoadingOrbit {label} {progress} />
		</div>
	</div>
{/if}

<style>
	/* Keeps it in front of the page while the site changes pages. */
	.screen {
		view-transition-name: loading-screen;
	}

	:global(::view-transition-group(loading-screen)),
	:global(::view-transition-new(loading-screen)),
	:global(::view-transition-old(loading-screen)) {
		animation: none;
	}

	/* Comes in once it's nearly black, so it doesn't mix with what was there. */
	.inside {
		animation: appear 0.4s 0.25s ease-out backwards;
	}

	.inside.calm {
		animation: none;
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}
</style>
