<PageMeta title="Two-step authentication" description="Enter the code from your authenticator app." noindex />

<script lang="ts">
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import AuthShell from '$lib/components/AuthShell.svelte';

	const LENGTH = 6;
	const RECOVERY_LENGTH = 10;

	let { form } = $props();
	let pending = $state(false);
	let useRecovery = $state(false);
	let recoveryCode = $state('');
	let digits = $state<string[]>(Array(LENGTH).fill(''));
	let shaking = $state(false);
	let formEl = $state<HTMLFormElement>();
	let boxes = $state<HTMLInputElement[]>([]);

	const code = $derived(digits.join(''));

	function focusBox(i: number) {
		const box = boxes[Math.max(0, Math.min(LENGTH - 1, i))];
		box?.focus();
		box?.select();
	}

	async function submitIfComplete() {
		if (pending || digits.some((d) => !d)) return;
		await tick();
		formEl?.requestSubmit();
	}

	async function submitRecoveryIfComplete() {
		if (pending || recoveryCode.replace(/[\s-]/g, '').length !== RECOVERY_LENGTH) return;
		await tick();
		formEl?.requestSubmit();
	}

	/** Spreads pasted or autofilled digits across the boxes from `from` onwards. */
	function fillFrom(from: number, text: string) {
		const chars = text.replace(/\D/g, '').split('');
		if (!chars.length) return;
		const start = chars.length >= LENGTH ? 0 : from;
		chars.slice(0, LENGTH - start).forEach((c, k) => (digits[start + k] = c));
		focusBox(start + chars.length);
		submitIfComplete();
	}

	function onInput(i: number, e: Event & { currentTarget: HTMLInputElement }) {
		const value = e.currentTarget.value;
		if (value.replace(/\D/g, '').length > 1) {
			fillFrom(i, value);
		} else {
			const digit = value.replace(/\D/g, '').slice(-1);
			digits[i] = digit;
			if (digit) {
				focusBox(i + 1);
				submitIfComplete();
			}
		}
		e.currentTarget.value = digits[i];
	}

	function onKeydown(i: number, e: KeyboardEvent) {
		if (e.key === 'Backspace' && !digits[i] && i > 0) {
			e.preventDefault();
			digits[i - 1] = '';
			focusBox(i - 1);
		} else if (e.key === 'ArrowLeft') {
			e.preventDefault();
			focusBox(i - 1);
		} else if (e.key === 'ArrowRight') {
			e.preventDefault();
			focusBox(i + 1);
		}
	}

	function onPaste(i: number, e: ClipboardEvent) {
		const text = e.clipboardData?.getData('text') ?? '';
		e.preventDefault();
		if (/[a-z]/i.test(text) || text.replace(/[\s-]/g, '').length === RECOVERY_LENGTH) {
			useRecovery = true;
			recoveryCode = text.trim();
			submitRecoveryIfComplete();
			return;
		}
		fillFrom(i, text);
	}

	async function rejectCode() {
		digits = Array(LENGTH).fill('');
		shaking = false;
		await tick();
		shaking = true;
		focusBox(0);
	}
</script>

<AuthShell heading="Two-step authentication">
	{#if form?.message}
		<div class="alert-danger mb-4" role="alert">{form.message}</div>
	{/if}

	<form
		method="POST"
		bind:this={formEl}
		use:enhance={() => {
			pending = true;
			return async ({ result, update }) => {
				await update();
				pending = false;
				if (result.type === 'failure' && !useRecovery) rejectCode();
			};
		}}
	>
		{#if useRecovery}
			<p class="body-secondary mb-4 text-center">Enter one of the recovery codes you saved when you set this up.</p>
			<div class="mb-5">
				<label class="sr-only" for="code">Recovery code</label>
				<!-- svelte-ignore a11y_autofocus -->
				<input
					id="code"
					name="code"
					class="field-input text-center font-mono tracking-widest"
					autocomplete="off"
					autocapitalize="off"
					spellcheck="false"
					maxlength="12"
					required
					autofocus
					bind:value={recoveryCode}
					oninput={submitRecoveryIfComplete}
				/>
			</div>
			<button class="btn-primary mb-4 w-full" disabled={pending}>{pending ? 'Checking…' : 'Sign in'}</button>
			<p class="mb-4 text-center text-sm">
				<button type="button" class="btn-link" onclick={() => (useRecovery = false)}>Use your authenticator app instead</button>
			</p>
		{:else}
			<p class="body-secondary mb-5 text-center">Enter the 6-digit code from your authenticator app.</p>
			<input type="hidden" name="code" value={code} />
			<fieldset class="mb-5 border-0 p-0" disabled={pending}>
				<legend class="sr-only">6-digit code</legend>
				<div class="flex justify-center gap-2" class:shaking onanimationend={() => (shaking = false)}>
					{#each digits as digit, i (i)}
						<!-- svelte-ignore a11y_autofocus -->
						<input
							bind:this={boxes[i]}
							class="code-box field-input h-14 w-11 p-0 text-center font-mono text-2xl text-white"
							class:filled={!!digit}
							class:mr-3={i === LENGTH / 2 - 1}
							aria-label="Digit {i + 1} of {LENGTH}"
							inputmode="numeric"
							autocomplete={i === 0 ? 'one-time-code' : 'off'}
							autofocus={i === 0}
							value={digit}
							oninput={(e) => onInput(i, e)}
							onkeydown={(e) => onKeydown(i, e)}
							onpaste={(e) => onPaste(i, e)}
							onfocus={(e) => e.currentTarget.select()}
						/>
					{/each}
				</div>
			</fieldset>
			<p class="mb-4 h-5 text-center text-sm text-orb-subtle" aria-live="polite">{pending ? 'Checking…' : ''}</p>
			<p class="mb-4 text-center text-sm">
				Lost your phone? <button type="button" class="btn-link" onclick={() => (useRecovery = true)}>Use a recovery code</button>
			</p>
		{/if}
	</form>

	<p class="text-center text-sm"><a href="/login">Back to login</a></p>
</AuthShell>

<style>
	.code-box {
		caret-color: transparent;
		transition:
			border-color 0.15s ease,
			box-shadow 0.15s ease,
			transform 0.15s ease;
	}

	.code-box:focus {
		border-color: var(--orb-highlight);
		box-shadow: 0 0 10px color-mix(in srgb, var(--orb-highlight) 45%, transparent);
		transform: translateY(-1px);
	}

	.code-box.filled {
		border-color: color-mix(in srgb, var(--orb-highlight) 60%, transparent);
	}

	fieldset:disabled .code-box {
		animation: checking 1s ease-in-out infinite;
	}

	.shaking {
		animation: shake 0.4s ease;
	}

	@keyframes checking {
		50% {
			opacity: 0.55;
		}
	}

	@keyframes shake {
		20%,
		60% {
			transform: translateX(-6px);
		}
		40%,
		80% {
			transform: translateX(6px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.shaking,
		fieldset:disabled .code-box {
			animation: none;
		}
	}
</style>
