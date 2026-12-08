<script lang="ts">
	import { fade, scale } from 'svelte/transition';
	import { browser } from '$app/environment';
	import { page } from '$app/state';
	import type { DevMail } from '$lib/types/auth';

	const SEEN_KEY = 'orb-dev-mail-seen';

	let seen = $state<string[]>(browser ? JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? '[]') : []);
	let openId = $state<string | null>(null);
	let listOpen = $state(false);

	const mails = $derived((page.data.devMail ?? []) as DevMail[]);
	const open = $derived(mails.find((m) => m.id === openId) ?? null);

	// A newly sent message pops open on its own, the way it would land in an inbox.
	$effect(() => {
		const fresh = mails.find((m) => !seen.includes(m.id));
		if (fresh && openId === null) openId = fresh.id;
	});

	$effect(() => {
		if (!open || seen.includes(open.id)) return;
		seen = [...seen, open.id];
		sessionStorage.setItem(SEEN_KEY, JSON.stringify(seen.slice(-50)));
	});

	function close() {
		openId = null;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			openId = null;
			listOpen = false;
		}
	}
</script>

<svelte:window onkeydown={onKeydown} />

{#if mails.length}
	<div class="fixed bottom-4 left-4 z-40">
		{#if listOpen}
			<div class="orb-card mb-2 w-72 p-2" transition:fade={{ duration: 100 }}>
				<div class="section-label px-2">Dev outbox</div>
				<ul class="m-0 max-h-64 list-none overflow-y-auto p-0">
					{#each mails as mail (mail.id)}
						<li>
							<button
								type="button"
								class="btn-link w-full px-2 py-1 text-left text-sm"
								onclick={() => {
									openId = mail.id;
									listOpen = false;
								}}
							>
								<span class="block truncate text-white">{mail.subject}</span>
								<span class="block truncate text-xs text-orb-subtle">{mail.to} · {new Date(mail.sentAt).toLocaleTimeString()}</span>
							</button>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
		<button type="button" class="btn-secondary btn-sm" onclick={() => (listOpen = !listOpen)}>
			✉ Dev outbox ({mails.length})
		</button>
	</div>
{/if}

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4" transition:fade={{ duration: 150 }}>
		<div class="overlay" role="presentation" onclick={close}></div>
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="dev-mail-subject"
			class="orb-card relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto"
			transition:scale={{ start: 0.96, duration: 150 }}
		>
			<button type="button" class="btn-link absolute top-3 right-3 text-orb-muted hover:text-white" aria-label="Close" onclick={close}>✕</button>

			<div class="section-label">Email not sent · dev outbox</div>
			<dl class="mb-4 grid grid-cols-[4rem_1fr] gap-y-1 text-sm">
				<dt class="text-orb-subtle">To</dt>
				<dd class="text-orb-highlight">{open.to}</dd>
				<dt class="text-orb-subtle">Subject</dt>
				<dd id="dev-mail-subject" class="text-white">{open.subject}</dd>
			</dl>

			{#each open.text.match(/https?:\/\/\S+/g) ?? [] as link (link)}
				<a href={link} onclick={close} class="btn btn-primary mb-4 block w-full truncate text-center no-underline">
					Open the link in this email
				</a>
			{/each}

			<!-- Rendered in a sandboxed frame so the email's own styles stay out of the site. -->
			<iframe title="Email body" srcdoc={`<base target="_top">${open.html}`} sandbox="allow-popups allow-top-navigation-by-user-activation" class="h-80 w-full rounded bg-white"></iframe>
		</div>
	</div>
{/if}
