<script lang="ts">
	import { tribesVoiceUrl } from '$lib/data/tribesVoice';
	import { onDestroy } from 'svelte';
	import { fly } from 'svelte/transition';
	import TribesHeader from './replay/TribesHeader.svelte';
	import type {
		TribesMap,
		TribesReplay,
		TribesVgsItem,
		TribesVgsMenu
	} from '$lib/types/tribes';

	let {
		title,
		logo,
		map,
		recording
	}: { title: string; logo: string; map: TribesMap; recording?: TribesReplay } = $props();
	let expanded = $state(false);

	const menus: TribesVgsMenu[] = [
		{
			id: 'root',
			title: 'Root Menu',
			items: [
				{ key: 'v', label: 'Offense', subMenu: 'offense' },
				{ key: 't', label: 'Target', subMenu: 'target' },
				{ key: 'd', label: 'Defense', subMenu: 'defense' },
				{ key: 'f', label: 'Flag', subMenu: 'flag' },
				{ key: 'r', label: 'Need', subMenu: 'need' },
				{ key: 'e', label: 'Team', subMenu: 'team' },
				{ key: 'g', label: 'Global', subMenu: 'global' },
				{ key: 'a', label: 'Animations', subMenu: 'animations' }
			]
		},
		{
			id: 'offense',
			title: 'Offense',
			items: [
				{ key: 'a', label: 'Attack!', phrase: 'Attack!', sound: 'attack' },
				{
					key: 'w',
					label: 'Wait for signal',
					phrase: 'Wait for my signal to attack.',
					sound: 'waitsig'
				},
				{ key: 'c', label: 'Cease fire', phrase: 'Cease fire!', sound: 'cease' },
				{ key: 'm', label: 'Move out', phrase: 'Move out.', sound: 'moveout' },
				{ key: 'r', label: 'Retreat', phrase: 'Retreat!', sound: 'retreat' },
				{ key: 'h', label: 'Hit deck', phrase: 'Hit the deck!', sound: 'hitdeck' },
				{ key: 'e', label: 'Regroup', phrase: 'Regroup.', sound: 'regroup' },
				{ key: 'v', label: 'Cover me', phrase: 'Cover me!', sound: 'coverme' },
				{ key: 'g', label: 'Going offense', phrase: 'Going offense.', sound: 'ono' },
				{
					key: 'z',
					label: 'APC ready',
					phrase: 'APC ready to go... waiting for passengers.',
					sound: 'waitpas'
				}
			]
		},
		{
			id: 'target',
			title: 'Target',
			items: [
				{ key: 'a', label: 'Target acquired', phrase: 'Target Acquired', sound: 'tgtacq' },
				{ key: 'f', label: 'Fire on my target', phrase: 'Fire on my target', sound: 'firetgt' },
				{ key: 'n', label: 'Target needed', phrase: 'I need a target.', sound: 'needtgt' },
				{ key: 'o', label: 'Target out of range', phrase: 'Target out of range.', sound: 'tgtout' },
				{
					key: 'd',
					label: 'Destroy Enemy Generator',
					phrase: 'Destroy the enemy generator.',
					sound: 'desgen'
				},
				{
					key: 'e',
					label: 'Enemy Generator Destroyed',
					phrase: 'Enemy generator destroyed.',
					sound: 'gendes'
				},
				{
					key: 't',
					label: 'Destroy Enemy Turret',
					phrase: 'Destroy enemy turret.',
					sound: 'destur'
				},
				{
					key: 's',
					label: 'Enemy Turret Destroyed',
					phrase: 'Enemy turret destroyed.',
					sound: 'turdes'
				}
			]
		},
		{
			id: 'defense',
			title: 'Defense',
			items: [
				{ key: 'i', label: 'Incoming Enemies', phrase: 'Incoming enemies!', sound: 'incom2' },
				{ key: 'a', label: 'Attacked', phrase: 'We are being attacked.', sound: 'basatt' },
				{
					key: 'e',
					label: 'Enemy is attacking base',
					phrase: 'The enemy is attacking our base.',
					sound: 'basundr'
				},
				{ key: 'n', label: 'Need more defense', phrase: 'We need more defense.', sound: 'needdef' },
				{ key: 'b', label: 'Defend our base', phrase: 'Defend our base.', sound: 'defbase' },
				{ key: 'd', label: 'Defending base', phrase: 'Defending our base.', sound: 'defend' },
				{ key: 't', label: 'Base Taken', phrase: 'Base is taken.', sound: 'basetkn' },
				{ key: 'c', label: 'Base Clear', phrase: 'Base is secured.', sound: 'bsclr2' },
				{ key: 'q', label: 'Is Base Clear?', phrase: 'Is our base clear?', sound: 'isbsclr' }
			]
		},
		{
			id: 'flag',
			title: 'Flag',
			items: [
				{ key: 'g', label: 'Flag gone', phrase: 'Our flag is not in the base!', sound: 'flgtkn1' },
				{ key: 'e', label: 'Enemy has flag', phrase: 'The enemy has our flag!', sound: 'flgtkm2' },
				{ key: 'h', label: 'Have enemy flag', phrase: 'I have the enemy flag.', sound: 'haveflg' },
				{ key: 's', label: 'Flag secure', phrase: 'Our flag is secure.', sound: 'flaghm' },
				{
					key: 'r',
					label: 'Return our flag',
					phrase: 'Return our flag to base.',
					sound: 'retflag'
				},
				{ key: 'f', label: 'Get enemy flag', phrase: 'Get the enemy flag.', sound: 'geteflg' },
				{ key: 'm', label: 'Flag mined', phrase: 'Our flag is mined.', sound: 'flgmine' },
				{
					key: 'c',
					label: 'Clear mines',
					phrase: 'Clear the mines from our flag.',
					sound: 'clrflg'
				},
				{ key: 'd', label: 'Mines cleared', phrase: 'Mines have been cleared.', sound: 'mineclr' }
			]
		},
		{
			id: 'need',
			title: 'Need',
			items: [
				{ key: 'r', label: 'Need Repairs', phrase: 'Need repairs.', sound: 'needrep' },
				{ key: 'a', label: 'Need APC Pickup', phrase: 'I need an APC pickup.', sound: 'needpku' },
				{
					key: 'e',
					label: 'Need Escort',
					phrase: 'I need an escort back to base.',
					sound: 'needesc'
				},
				{ key: 't', label: 'Need Ammo', phrase: 'Can anyone bring me some ammo?', sound: 'needamo' }
			]
		},
		{
			id: 'team',
			title: 'Team',
			items: [
				{
					key: 'w',
					label: 'Watch Shooting',
					phrase: "Watch where you're shooting!",
					sound: 'wshoot3'
				},
				{ key: 'd', label: "Don't know", phrase: "I don't know.", sound: 'dontkno' },
				{ key: 'n', label: 'No', phrase: 'No.', sound: 'no' },
				{ key: 'y', label: 'Yes', phrase: 'Yes.', sound: 'yes' },
				{ key: 't', label: 'Thanks', phrase: 'Thanks.', sound: 'thanks' },
				{ key: 'a', label: 'No Problem', phrase: 'No Problem.', sound: 'noprob' },
				{ key: 's', label: 'Sorry', phrase: 'Sorry.', sound: 'sorry' }
			]
		},
		{
			id: 'global',
			title: 'Global',
			items: [
				{ key: 'z', label: 'Doh', phrase: 'Doh!', sound: 'oops1' },
				{ key: 'o', label: 'Oops', phrase: 'Oops!', sound: 'oops2' },
				{ key: 's', label: 'Shazbot', phrase: 'Shazbot!', sound: 'color2' },
				{ key: 'q', label: 'Damnit', phrase: 'Damnit!', sound: 'color6' },
				{ key: 'c', label: 'Crap', phrase: 'Ah Crap!', sound: 'color7' },
				{ key: 'e', label: 'Duh', phrase: 'Duh.', sound: 'dsgst1' },
				{ key: 'x', label: 'You Idiot', phrase: 'You Idiot!', sound: 'dsgst2' }
			]
		},
		{
			id: 'animations',
			title: 'Animations',
			items: [
				{ key: 'o', label: 'Over here', phrase: 'Over here!', sound: 'ovrhere' },
				{ key: 'd', label: 'Move out of way', sound: 'outway' },
				{ key: 'r', label: 'Retreat', sound: 'retreat' },
				{ key: 's', label: 'Stop', sound: 'dsgst4' },
				{ key: 'f', label: 'Salute', sound: 'yes' },
				{ key: 'z', label: 'Kneel Pose' },
				{ key: 'x', label: 'Stand Pose' },
				{ key: 'q', label: 'Celebrate 1', sound: 'cheer1' },
				{ key: 'e', label: 'Celebrate 2', sound: 'cheer2' },
				{ key: 'w', label: 'Celebrate 3', sound: 'cheer3' },
				{ key: 'v', label: "Taunt 1 - how'd that feel?", sound: 'taunt10' },
				{ key: 'g', label: 'Taunt 2 - Come get some', sound: 'taunt4' },
				{ key: 'h', label: 'Wave - Hi', sound: 'hello' },
				{ key: 'b', label: 'Wave - Bye', sound: 'bye' }
			]
		}
	];

	let isLoading = $state(false);
	let isOpen = $state(false);
	let currentMenuId = $state('root');
	let said = $state<string | null>(null);
	let textShown = $state(true);
	let timers: ReturnType<typeof setTimeout>[] = [];
	let wrapper: HTMLDivElement | undefined = $state();
	let keyButton: HTMLButtonElement | undefined = $state();
	let panelPos = $state({ top: 0, left: 0 });

	const currentMenu = $derived(menus.find((m) => m.id === currentMenuId) ?? menus[0]);

	onDestroy(() => timers.forEach(clearTimeout));

	function closeMenu() {
		isOpen = false;
		currentMenuId = 'root';
	}

	/** Opens the root menu just below the V key. */
	function openMenu() {
		if (wrapper && keyButton) {
			const box = wrapper.getBoundingClientRect();
			const key = keyButton.getBoundingClientRect();
			panelPos = { top: key.bottom - box.top + 6, left: key.left - box.left };
		}
		currentMenuId = 'root';
		isOpen = true;
	}

	function toggleMenu() {
		if (isOpen) closeMenu();
		else openMenu();
	}

	/** Fades the subtitle to the last thing said, then back to the default after a few seconds. */
	function say(text: string) {
		timers.forEach(clearTimeout);
		textShown = false;
		timers = [
			setTimeout(() => {
				said = text;
				textShown = true;
			}, 250),
			setTimeout(() => (textShown = false), 6000),
			setTimeout(() => {
				said = null;
				textShown = true;
			}, 6250)
		];
	}

	/** Plays a voice clip, then calls onReady once it can play, fails to load, or three seconds pass. */
	function playSound(token: string, onReady?: () => void) {
		let settled = false;
		const done = () => {
			if (settled) return;
			settled = true;
			clearTimeout(timeout);
			isLoading = false;
			onReady?.();
		};
		const timeout = setTimeout(done, 3000);

		try {
			const audio = new Audio(tribesVoiceUrl(token));
			isLoading = true;
			if (audio.readyState >= 3) {
				done();
			} else {
				audio.addEventListener('canplaythrough', done, { once: true });
				audio.addEventListener('error', done, { once: true });
			}
			audio.play().catch(done);
		} catch {
			done();
		}
	}

	/** Opens an item's submenu, or plays its clip and shows its phrase once the clip is ready. */
	function handleItem(item: TribesVgsItem) {
		if (item.subMenu) {
			currentMenuId = item.subMenu;
			return;
		}

		closeMenu();
		const text = item.phrase ?? item.label;
		if (item.sound) playSound(item.sound, () => say(text));
		else say(text);
	}

	/** Mirrors the in-game VGS keys: V opens the menu, letters pick items, Escape closes. */
	function onKeydown(e: KeyboardEvent) {
		if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
		if (e.ctrlKey || e.metaKey || e.altKey) return;

		if (!isOpen) {
			if (e.key === 'v' || e.key === 'V') {
				e.preventDefault();
				openMenu();
			}
			return;
		}

		if (e.key === 'Escape') {
			e.preventDefault();
			closeMenu();
			return;
		}

		const item = currentMenu.items.find((i) => i.key === e.key.toLowerCase());
		if (item) {
			e.preventDefault();
			handleItem(item);
		}
	}
</script>

<svelte:window onkeydown={onKeydown} />

<div class="vgs-wrapper" bind:this={wrapper}>
	<div class="tribes-brackets">
		{#key map.id}
			<TribesHeader {title} {logo} {map} {recording} bind:expanded />
		{/key}
		<div class="vgs-line">
			<button
				type="button"
				class="vgs-key-btn"
				class:active={isOpen}
				class:loading={isLoading}
				aria-label="Voice menu (V)"
				aria-expanded={isOpen}
				bind:this={keyButton}
				onclick={toggleMenu}>V</button
			>
			<span class="vgs-said" class:hidden-text={!textShown} aria-live="polite">{said ?? ''}</span>
		</div>
	</div>

	{#if isOpen}
		<div
			class="vgs-panel"
			style:top="{panelPos.top}px"
			style:left="{panelPos.left}px"
			transition:fly={{ y: -4, duration: 150 }}
		>
			<ul class="vgs-list">
				{#each currentMenu.items as item (item.key)}
					<li>
						<button type="button" onclick={() => handleItem(item)}>
							<span class="vgs-key">{item.key.toLowerCase()}:</span>
							<span class="vgs-label">{item.label}</span>
						</button>
					</li>
				{/each}
			</ul>
			{#if currentMenuId !== 'root'}
				<button type="button" class="vgs-back" onclick={() => (currentMenuId = 'root')}>
					ESC · Root Menu
				</button>
			{/if}
		</div>
	{/if}
</div>

<style>
	.vgs-wrapper {
		position: relative;
	}

	/* The lettering sits below the middle of the logo image, so lift it to center it in the header. */
	.vgs-wrapper :global(.page-header .logo) {
		transform: translateY(-6%);
		margin-block: 3.25rem;

		transform-origin: top left;
		transition:
			transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1),
			margin 0.6s cubic-bezier(0.2, 0.7, 0.2, 1);
	}

	/* With the header expanded, the logo tucks into the top left corner. */
	.vgs-wrapper :global(.page-header.expanded .logo) {
		transform: scale(0.6);
		margin-block: -0.5rem 0;
	}

	.vgs-line {
		position: absolute;
		left: 0.5rem;
		bottom: 0.4rem;
		z-index: 2;
		display: flex;
		align-items: center;
		gap: 0.6rem;
		font-size: 0.875rem;
		letter-spacing: 0.025em;
		color: color-mix(in srgb, #53d1f3 70%, #fff);
		text-shadow:
			0 1px 1px rgba(0, 0, 0, 0.9),
			0 0 8px rgba(83, 209, 243, 0.35);
	}

	.vgs-key-btn {
		all: unset;
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.5rem;
		height: 1.5rem;
		border: 1px solid #3cec07;
		border-radius: 3px;
		background: rgba(0, 0, 0, 0.45);
		color: #3cec07;
		font-family: 'Courier New', monospace;
		font-weight: bold;
		font-size: 0.875rem;
		cursor: pointer;
		box-shadow: 0 0 6px rgba(60, 236, 7, 0.35);
		opacity: 0.35;
		transition:
			opacity 0.2s,
			background 0.15s,
			box-shadow 0.15s;
	}

	.vgs-key-btn:hover,
	.vgs-key-btn:focus-visible,
	.vgs-key-btn.active {
		opacity: 1;
		background: rgba(60, 236, 7, 0.2);
		box-shadow: 0 0 10px rgba(60, 236, 7, 0.6);
	}

	.vgs-key-btn.loading {
		animation: vgs-pulse 0.6s ease-in-out infinite alternate;
	}

	@keyframes vgs-pulse {
		to {
			box-shadow: 0 0 2px rgba(60, 236, 7, 0.1);
			opacity: 0.6;
		}
	}

	.vgs-said {
		transition: opacity 0.25s ease;
	}

	.vgs-said.hidden-text {
		opacity: 0;
	}

	.vgs-panel {
		position: absolute;
		background: rgba(0, 0, 0, 0.85);
		padding: 8px 20px 8px 4px;
		min-width: 220px;
		font-family: 'Courier New', monospace;
		font-size: 0.78rem;
		color: #3cec07;
		z-index: 500;
	}

	.vgs-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
	}

	.vgs-list li button {
		all: unset;
		display: flex;
		gap: 8px;
		align-items: baseline;
		cursor: pointer;
		padding: 1px 4px;
		width: 100%;
		box-sizing: border-box;
	}

	.vgs-key {
		color: #3cec07;
		font-weight: bold;
		min-width: 18px;
		text-transform: lowercase;
	}

	.vgs-label {
		color: #3cec07;
	}

	.vgs-back {
		all: unset;
		display: block;
		margin-top: 6px;
		font-size: 0.65rem;
		color: rgba(102, 204, 255, 0.3);
		cursor: pointer;
		transition: color 0.15s;
	}

	.vgs-back:hover {
		color: rgba(102, 204, 255, 0.7);
	}
</style>
