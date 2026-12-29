<script module lang="ts">
	import { NAME_TOKENS, type Known } from './names';
	import { toneClass, type Tone } from './ui/tone';

	export interface SpaceMenuItem {
		label: string;
		tone?: Tone;
		action: () => void;
	}

	export interface SpaceMenuSection {
		title?: string;
		/** Whose ship it's about, when that gives its name a color. */
		known?: Known;
		items: SpaceMenuItem[];
	}
</script>

<script lang="ts">
	interface Props {
		/** Where it was opened, in pixels from the view's top left. */
		x: number;
		y: number;
		title: string;
		/** Whose ship it's about, when that gives its name a color. */
		known?: Known;
		items: SpaceMenuItem[];
		/** What else is there, each under its own title. */
		more?: SpaceMenuSection[];
		/** Also called before an item's action. */
		onclose: () => void;
	}

	let { x, y, title, known, items, more = [], onclose }: Props = $props();

	const id = $props.id();
	let roomWidth = $state(0);
	let roomHeight = $state(0);
	let width = $state(0);
	let height = $state(0);
	let left = $derived(Math.max(8, Math.min(x, roomWidth - width - 8)));
	let sections = $derived<SpaceMenuSection[]>([{ title, known, items }, ...more]);
	let top = $derived(Math.max(8, Math.min(y, roomHeight - height - 8)));

	function takeFocus(menu: HTMLElement) {
		menu.querySelector('button')?.focus({ preventScroll: true });
	}

	function onkeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
		if (event.key === 'Escape' || event.key === 'Tab') {
			event.preventDefault();
			onclose();
			return;
		}
		const buttons = [...event.currentTarget.querySelectorAll('button')];
		const at = buttons.findIndex((button) => button === document.activeElement);
		const next = {
			ArrowDown: at + 1,
			ArrowUp: at - 1 + buttons.length,
			Home: 0,
			End: buttons.length - 1
		}[event.key];
		if (next === undefined) return;
		event.preventDefault();
		buttons[next % buttons.length].focus();
	}
</script>

<div
	class="absolute inset-0 z-20"
	role="presentation"
	bind:clientWidth={roomWidth}
	bind:clientHeight={roomHeight}
	onclick={onclose}
	oncontextmenu={(event) => {
		event.preventDefault();
		onclose();
	}}
>
	<div
		class="game-frame game-menu absolute!"
		style:max-height="{roomHeight - 16}px"
		role="menu"
		tabindex="-1"
		aria-labelledby="{id}-0"
		style:left="{left}px"
		style:top="{top}px"
		bind:offsetWidth={width}
		bind:offsetHeight={height}
		{onkeydown}
		{@attach takeFocus}
	>
		<div class="min-h-0 overflow-y-auto">
			{#each sections as section, part (part)}
				<div
					class={[part > 0 && 'mt-1 border-t border-border-faint pt-1']}
					role="group"
					aria-labelledby={section.title && `${id}-${part}`}
				>
					{#if section.title}
						<p
							id="{id}-{part}"
							class="game-label px-3 pt-2 pb-1"
							style:color={section.known && NAME_TOKENS[section.known]}
						>
							{section.title}
						</p>
					{/if}
					{#each section.items as { label, tone, action }, at (at)}
						<button
							class={['game-menu-item', toneClass(tone)]}
							role="menuitem"
							tabindex="-1"
							onclick={(event) => {
								event.stopPropagation();
								onclose();
								action();
							}}
							onpointerenter={(event) => event.currentTarget.focus({ preventScroll: true })}
						>
							{label}
						</button>
					{/each}
				</div>
			{/each}
		</div>
	</div>
</div>
