<script lang="ts">
	import type { HudBox, HudPart } from './hud';

	interface Props {
		/** Where each instrument is, in pixels of the view. */
		boxes: HudBox[];
		/** What pressing each one does. Those without a title can't be pressed. */
		titles: Partial<Record<HudPart, string>>;
		onpress: (part: HudPart, event: MouseEvent & { currentTarget: HTMLElement }) => void;
		onwheel: (event: WheelEvent) => void;
	}

	let { boxes, titles, onpress, onwheel }: Props = $props();
</script>

<div class="pointer-events-none absolute inset-0" role="group" aria-label="Instruments" {onwheel}>
	{#each boxes as { part, x, y, width, height } (part)}
		{#if titles[part]}
			<button
				class={[
					'game-instrument pointer-events-auto absolute!',
					(part === 'pilots' || part === 'range') && 'border-transparent!'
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
