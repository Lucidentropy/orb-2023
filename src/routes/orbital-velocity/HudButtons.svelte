<script lang="ts">
	import type { HudBox, HudPart } from './hud';
	import HoverTip from './ui/HoverTip.svelte';

	interface Props {
		/** Where each instrument is, in pixels of the view. */
		boxes: HudBox[];
		/** What pressing each one does. Those without a title can't be pressed. */
		titles: Partial<Record<HudPart, string>>;
		/** The same for those that explain themselves in a tooltip. */
		tips: Partial<Record<HudPart, { title: string; text: string }>>;
		onpress: (part: HudPart, event: MouseEvent & { currentTarget: HTMLElement }) => void;
		onwheel: (event: WheelEvent) => void;
	}

	let { boxes, titles, tips, onpress, onwheel }: Props = $props();
</script>

<div class="pointer-events-none absolute inset-0" role="group" aria-label="Instruments" {onwheel}>
	{#each boxes as { part, x, y, width, height } (part)}
		{@const about = tips[part]}
		{#if about}
			<div
				class="pointer-events-auto absolute"
				style:left="{x}px"
				style:top="{y}px"
				style:width="{width}px"
				style:height="{height}px"
			>
				<HoverTip class="block size-full">
					<button
						class="game-instrument absolute! inset-0 rounded-full! border-transparent!"
						aria-label="{about.title}. {about.text}"
						onmousedown={(event) => event.preventDefault()}
						onclick={(event) => onpress(part, event)}
						oncontextmenu={(event) => event.preventDefault()}
					></button>
					{#snippet tip()}
						<span class="block border border-border bg-bg-deep px-3 py-1.5 text-orb-highlight">
							<span class="block text-white">{about.title}</span>
							{about.text}
						</span>
					{/snippet}
				</HoverTip>
			</div>
		{:else if titles[part]}
			<button
				class={[
					'game-instrument pointer-events-auto absolute!',
					part === 'pilots' && 'border-transparent!'
				]}
				aria-label={titles[part]}
				title={titles[part]}
				style:left="{x}px"
				style:top="{y}px"
				style:width="{width}px"
				style:height="{height}px"
				onmousedown={(event) => event.preventDefault()}
				onclick={(event) => onpress(part, event)}
				oncontextmenu={(event) => {
					event.preventDefault();
					if (['radar', 'target', 'own', 'performance', 'course'].includes(part))
						onpress(part, event);
				}}
			></button>
		{/if}
	{/each}
</div>
