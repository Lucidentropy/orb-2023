<script lang="ts">
	import {
		KEY_CONTROLS,
		PAD_CONTROLS,
		type FixedControl,
		type KeyControl,
		type PadControl
	} from '$lib/data/orbitalVelocity/controlsGuide';
	import {
		isBindable,
		isHeld,
		keyLabel,
		keyOf,
		withKey
	} from '$lib/data/orbitalVelocity/keyBindings';
	import { withButton } from '$lib/data/orbitalVelocity/padBindings';
	import type { KeyAction, PadChoice } from '$lib/types/orbitalVelocity';
	import { controls } from './controls.svelte';
	import { askForButton, flightName, pad, padName } from './gamepad.svelte';
	import type { PlayerOptions } from './playerOptions.svelte';
	import Segmented from './ui/Segmented.svelte';

	interface Props {
		options: PlayerOptions;
		/** What the last change did, for the line at the bottom of the window. */
		news: string;
	}

	let { options, news = $bindable() }: Props = $props();

	type AnyControl = KeyControl | PadControl | FixedControl;

	const DEVICES = [
		{ id: 'keys', label: 'Keyboard and mouse' },
		{ id: 'pad', label: 'Controller' }
	] as const;

	let device = $state<'keys' | 'pad'>(pad.active ? 'pad' : 'keys');
	let groups = $derived(device === 'keys' ? KEY_CONTROLS : PAD_CONTROLS);
	/** The one the pointer or focus was on last, which is explained at the side. */
	let shown = $state.raw<AnyControl>();
	/** What's waiting for a key, and for which of its two, or for a button. */
	let asking = $state.raw<
		{ control: KeyControl; at: 0 | 1 } | { control: PadControl; at?: undefined } | null
	>(null);
	let refused = $state('');
	/** The key that was just set, which still has to be let go. */
	let down = '';
	let shiftAlone = false;

	const KEY_NAMES = new Map(
		KEY_CONTROLS.flatMap(({ controls }) => controls).flatMap((one) =>
			'action' in one ? [[one.action, one.name] as const] : []
		)
	);
	const JOB_NAMES = new Map(
		PAD_CONTROLS.flatMap(({ controls }) => controls).flatMap((one) =>
			'job' in one ? [[one.job, one.name] as const] : []
		)
	);

	function ask(wanted: NonNullable<typeof asking>) {
		asking = wanted;
		shown = wanted.control;
		refused = '';
		shiftAlone = false;
	}

	function stop() {
		asking = null;
		refused = '';
	}

	function pick(device_: typeof device) {
		stop();
		device = device_;
		shown = undefined;
	}

	function setKey(action: KeyAction, at: 0 | 1, key: string | null) {
		const { changes, lost } = withKey(options.current.keys, action, at, key);
		options.change({ keys: changes });
		const name = KEY_NAMES.get(action);
		if (!key) news = `Cleared a key for ${name}`;
		else {
			news = `${keyLabel(key)} is now ${name}`;
			if (lost) {
				const left = controls.keys[lost].find(Boolean);
				news += `. ${KEY_NAMES.get(lost)} ${left ? `is still on ${keyLabel(left)}` : 'has no key now'}`;
			}
		}
		stop();
	}

	function setButton(job: PadChoice, button: PadChoice) {
		const { changes, swapped } = withButton(options.current.padButtons, job, button);
		options.change({ padButtons: changes });
		news = `${padName(button)} is now ${JOB_NAMES.get(job)}`;
		if (swapped) news += `, and ${flightName(swapped)} is ${JOB_NAMES.get(swapped)}`;
		stop();
	}

	$effect(() => {
		const control = asking?.at === undefined ? asking?.control : null;
		if (!control) return;
		return askForButton((button) => (button ? setButton(control.job, button) : stop()));
	});

	function swallow(event: KeyboardEvent) {
		event.preventDefault();
		event.stopImmediatePropagation();
	}

	function onkeydown(event: KeyboardEvent) {
		if (!asking) return;
		swallow(event);
		if (event.repeat) return;
		if (event.key === 'Escape') return stop();
		if (asking.at === undefined) return;
		const { control, at } = asking;
		if (event.key === 'Backspace') {
			down = event.code;
			return setKey(control.action, at, null);
		}
		shiftAlone = event.key === 'Shift';
		if (shiftAlone) return;
		const key = event.shiftKey && !isHeld(control.action) ? `Shift+${keyOf(event)}` : keyOf(event);
		if (!isBindable(key) || event.ctrlKey || event.altKey || event.metaKey) {
			refused = 'That one can’t be used here. Press another.';
			return;
		}
		down = event.code;
		setKey(control.action, at, key);
	}

	function onkeyup(event: KeyboardEvent) {
		if (down && event.code === down) {
			down = '';
			return swallow(event);
		}
		if (!asking) return;
		swallow(event);
		if (event.key === 'Shift' && shiftAlone && asking.at !== undefined)
			setKey(asking.control.action, asking.at, 'Shift');
	}

	function onpointerdown({ target }: PointerEvent) {
		if (asking && !(target instanceof Element && target.closest('[data-binds]'))) stop();
	}
</script>

<svelte:window
	onkeydowncapture={onkeydown}
	onkeyupcapture={onkeyup}
	onpointerdowncapture={onpointerdown}
	onblur={stop}
/>

{#snippet bind(control: KeyControl, at: 0 | 1)}
	{@const key = controls.keys[control.action][at]}
	{@const waiting = asking?.control === control && asking.at === at}
	<button
		data-binds
		class={['bind', waiting && 'waiting', !key && 'empty']}
		aria-label="{control.name}, {at ? 'second key' : 'key'}: {key ? keyLabel(key) : 'not set'}"
		onclick={() => ask({ control, at })}
		oncontextmenu={(event) => {
			event.preventDefault();
			if (key) setKey(control.action, at, null);
		}}
	>
		{waiting ? 'Press a key' : key ? keyLabel(key) : '–'}
	</button>
{/snippet}

<div
	class="flex min-h-0 flex-1 flex-col gap-3 px-4 pt-3 sm:px-5"
>
	<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
		<Segmented label="Controls for" options={DEVICES} value={device} onpick={pick} />
		{#if device === 'pad'}
			<label class="flex cursor-pointer items-center gap-3">
				Directional controls
				<input
					type="checkbox"
					role="switch"
					class="game-switch"
					checked={options.current.directional}
					onchange={(event) => options.change({ directional: event.currentTarget.checked })}
				/>
			</label>
		{/if}
	</div>

	<div class="grid min-h-0 flex-1 gap-5 md:grid-cols-[minmax(0,1fr)_17rem]">
		<div class="min-h-0 overflow-y-auto pb-4 [scrollbar-gutter:stable]">
			{#each groups as { title, controls: list } (title)}
				<section class="m-0 mb-4">
					<h3 class="game-heading sticky top-0 z-10 m-0 bg-bg-deep py-1">{title}</h3>
					{#each list as control (control.name)}
						<div
							class={['row', shown === control && 'shown']}
							role="group"
							aria-label={control.name}
							onpointerenter={() => asking || (shown = control)}
							onfocusin={() => asking || (shown = control)}
						>
							<span class="name">{control.name}</span>
							{#if 'action' in control}
								{@render bind(control, 0)}
								{@render bind(control, 1)}
							{:else if 'job' in control}
								{@const waiting = asking?.control === control}
								<button
									data-binds
									class={['bind wide', waiting && 'waiting']}
									aria-label="{control.name}: {flightName(control.job)}"
									onclick={() => ask({ control })}
								>
									{waiting ? 'Press a button' : flightName(control.job)}
								</button>
							{:else}
								<span class="bind fixed-input wide">{control.input}</span>
							{/if}
						</div>
					{/each}
				</section>
			{/each}
			{#if device === 'pad'}
				<p class="m-0 text-(--orb-muted)">
					In windows, {padName('a')} picks, {padName('b')} goes back, {padName('x')} is a right-click,
					{padName('lb')} and {padName('rb')} change tab and the right stick scrolls. Those stay the same.
				</p>
			{/if}
		</div>

		<aside class="about" aria-live="polite">
			{#if asking}
				{@const { control, at } = asking}
				<h3 class="game-text m-0 text-2xl leading-tight text-white">{control.name}</h3>
				<p class="m-0 text-lg text-white">
					{at === undefined ? 'Press a button on the controller.' : 'Press the key you want.'}
				</p>
				{#if refused}<p class="m-0 text-(--orb-warning)" role="alert">{refused}</p>{/if}
				<div class="flex flex-wrap gap-2" data-binds>
					{#if at !== undefined}
						<button class="game-btn-secondary" onclick={() => setKey(control.action, at, null)}
							>Clear <kbd class="game-key">Backspace</kbd></button
						>
					{/if}
					<button class="game-btn-secondary" onclick={stop}
						>Cancel <kbd class="game-key">Esc</kbd></button
					>
				</div>
			{:else if shown}
				<h3 class="game-text m-0 text-2xl leading-tight text-white">{shown.name}</h3>
				<p class="m-0">{shown.about}</p>
				{#if 'input' in shown}
					<p class="m-0 text-sm text-(--orb-subtle)">This one can’t be changed.</p>
				{:else if 'action' in shown}
					<p class="m-0 text-sm text-(--orb-subtle)">
						Click a key to change it. Right-click clears it.
					</p>
				{:else}
					<p class="m-0 text-sm text-(--orb-subtle)">
						Click the button to change it. The two buttons trade places.
					</p>
				{/if}
			{:else if device === 'keys'}
				<p class="m-0">
					Click a key to change it. Everything can have two. If another action has the key you
					press, it moves over.
				</p>
				<p class="m-0 text-(--orb-muted) sm:hidden">On a phone, use the buttons at the bottom.</p>
			{:else}
				<p class="m-0">
					Click a button to change it, then press the one you want on the controller. The two trade
					places.
				</p>
				<p class="m-0 text-(--orb-muted) max-md:hidden">
					The game notices a controller once you press a button on it. If nothing happens on a Steam
					Deck, pick a gamepad layout for the browser in Steam’s controller settings.
				</p>
				{#if !pad.sticks}
					<p class="m-0 text-(--orb-muted) max-md:hidden">
						Without sticks, the D-pad flies the ship, and {flightName('lb')} fires too. Hold
						{flightName('rb')} for the rest: the D-pad for secondaries, {flightName('lb')} for the afterburner,
						{flightName('x')} for the closest enemy, {flightName('b')} for a ping, and
						{flightName('y')} and {flightName('a')} to zoom. On its own it brakes.
					</p>
				{/if}
			{/if}
		</aside>
	</div>
</div>

<style>
	.row {
		display: grid;
		min-height: 2.25rem;
		grid-template-columns: minmax(0, 1fr) 7.5rem 7.5rem;
		align-items: center;
		gap: 3px;
		margin-top: 2px;
		border-left: 2px solid var(--orb-border);
		background: var(--game-bar);
	}

	.row.shown {
		border-left-color: white;
		background: var(--game-lit);
	}

	.name {
		padding: 0.25rem 0.625rem;
		line-height: 1.2;
	}

	.shown .name {
		color: white;
	}

	.bind {
		display: flex;
		width: 100%;
		min-height: 2.25rem;
		align-self: stretch;
		align-items: center;
		justify-content: center;
		padding: 0 0.5rem;
		border: 1px solid var(--orb-border-faint);
		border-bottom: 2px solid var(--orb-border);
		background: var(--game-lit);
		color: white;
		font-family: var(--font-display);
		font-size: 1.0625rem;
		letter-spacing: 0.04em;
		line-height: 1.1;
		text-align: center;
		text-transform: none;
	}

	.wide {
		grid-column: span 2;
	}

	.empty {
		border-bottom-color: var(--orb-border-faint);
		background: var(--game-bar);
		color: var(--orb-subtle);
	}

	.fixed-input {
		border-color: transparent;
		background: none;
		color: var(--orb-muted);
	}

	button.bind:is(:hover, :focus-visible) {
		border-color: var(--game-on);
		background: var(--game-lit-strong);
		outline: none;
	}

	button.bind.waiting {
		border-color: var(--game-solid);
		background: var(--game-solid);
		color: var(--game-solid-ink);
		animation: wait 1.1s ease-in-out infinite alternate;
	}

	@keyframes wait {
		to {
			background: color-mix(in srgb, var(--game-solid) 65%, white);
		}
	}

	.about {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		align-self: start;
		margin-bottom: 1rem;
		padding: 0.875rem 1rem;
		border-left: 2px solid var(--game-on);
		background: var(--game-bar);
		color: var(--orb-muted);
	}

	@media (max-width: 47.99rem) {
		.row {
			grid-template-columns: minmax(0, 1fr) 5.5rem 5.5rem;
		}

		.about {
			order: -1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		button.bind.waiting {
			animation: none;
		}
	}
</style>
