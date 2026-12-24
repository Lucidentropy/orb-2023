<script lang="ts">
	import type { SandboxStatus } from '$lib/types/orbitalVelocity';

	interface Props {
		status: SandboxStatus | null;
		/** What Claude Code is doing, or empty when it isn't doing anything. */
		activity: string;
		/** Claude just came into the Sandbox. */
		entered: boolean;
		/** The Sandbox's sidebar is open beside it. */
		aside: boolean;
	}

	let { status, activity, entered, aside }: Props = $props();

	/** How long a change shows as going on, and how long a note is kept after the last one, in ms. */
	const BUSY = 5000;
	const KEPT = 15 * 60_000;

	let now = $state(Date.now());
	$effect(() => {
		if (!status) return;
		now = Date.now();
		const age = now - status.at;
		const timers = [BUSY, KEPT]
			.filter((end) => end > age)
			.map((end) => setTimeout(() => (now = Date.now()), end - age + 20));
		return () => timers.forEach(clearTimeout);
	});

	let busy = $derived(!!status && now - status.at < BUSY);
	let note = $derived(status && now - status.at < KEPT ? status.note : '');
</script>

<div
	class={[
		'pointer-events-none absolute inset-x-0 top-[20%] z-10 flex justify-center px-4',
		aside && 'lg:right-40 lg:left-[30rem]'
	]}
	role="status"
>
	{#if entered || busy || activity || note}
		<div class="game-frame max-w-[36rem] px-4 py-2 text-center">
			{#if entered}
				<div class="text-white">Claude entered the Sandbox</div>
			{/if}
			{#if busy}
				<div class="animate-pulse text-white motion-reduce:animate-none">
					Claude is changing the scene…
				</div>
			{/if}
			{#if activity}
				<div class="wrap-anywhere text-orb-highlight">Claude: {activity}</div>
			{/if}
			{#if note}
				<div class="text-orb-highlight">{busy || activity ? note : `Claude: ${note}`}</div>
			{/if}
		</div>
	{/if}
</div>
