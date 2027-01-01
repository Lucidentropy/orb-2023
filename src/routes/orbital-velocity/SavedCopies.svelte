<script lang="ts">
	import { copiesFor, sendCopy } from './savedCopies';

	let { account }: { account: string } = $props();

	let copies = $derived(copiesFor(account));
	let sending = $state(false);
	let sent = $state<number | null>(null);
	let problem = $state('');

	const when = (at: number) =>
		new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

	async function send(at: number, copy: string) {
		sending = true;
		problem = '';
		try {
			await sendCopy(copy);
			sent = at;
		} catch (err) {
			problem = (err as Error).message;
		} finally {
			sending = false;
		}
	}
</script>

{#if copies.length}
	<section class="flex flex-col gap-0.5">
		<h3 class="game-heading">Copies of your pilot</h3>
		<p class="m-0 text-sm text-(--orb-subtle)">
			This browser keeps one for each of the last few days you played. If you lose progress, send
			one in and tell an admin. They can put it back
		</p>
		{#each copies as { at, copy, name } (copy)}
			<div class="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1">
				<span class="text-orb-highlight">
					{when(at)}
					{#if name}<span class="block text-sm text-(--orb-subtle)">From {name}</span>{/if}
				</span>
				<button
					class="game-btn-secondary game-btn-small"
					disabled={sending || sent === at}
					aria-label="Send in the copy from {when(at)}"
					onclick={() => void send(at, copy)}
				>
					{sent === at ? 'Sent' : 'Send in'}
				</button>
			</div>
		{/each}
		{#if problem}
			<p class="m-0 text-sm text-danger" role="alert">{problem}</p>
		{:else if sent}
			<p class="m-0 text-sm text-(--orb-muted)" role="status">
				Got it. Nothing changes until an admin puts it back. Sending in another one replaces it
			</p>
		{/if}
	</section>
{/if}
