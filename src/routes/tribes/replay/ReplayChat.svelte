<script lang="ts">
	import { tick } from 'svelte';
	import type { ReplayMessage } from './replayChat';

	let {
		messages,
		end,
		seek,
		top,
		width
	}: { messages: ReplayMessage[]; end: number; seek: number; top: number; width?: number } =
		$props();

	let scroll: HTMLDivElement | undefined = $state();
	let previousEnd = 0;
	let previousSeek = 0;
	$effect.pre(() => {
		const moved = seek !== previousSeek || end < previousEnd;
		const el = scroll;
		if (!el) return;
		const following = !previousEnd || el.scrollHeight - el.scrollTop - el.clientHeight < 4;
		previousEnd = end;
		previousSeek = seek;
		if (moved || following) {
			void tick().then(() => (el.scrollTop = el.scrollHeight));
		}
	});
</script>

<section
	class="chat"
	aria-label="Replay chat"
	data-replay-chat
	style:--chat-top={`${top}px`}
	style:width={width === undefined ? undefined : `${width}px`}
>
	<div class="messages" bind:this={scroll}>
		{#each messages.slice(0, end) as [, text, sender], i (i)}
			<div class:player={sender}>{sender ? `${sender}: ${text}` : text}</div>
		{/each}
	</div>
</section>

<style>
	@font-face {
		font-family: 'Tribes Replay HUD';
		src: url('/images/tribes/replay/tribes-hud.woff') format('woff');
		font-display: swap;
	}

	.chat {
		position: absolute;
		inset: var(--chat-top) auto auto 50%;
		transform: translateX(-50%);
		width: min(33rem, calc(100% - 1rem));
		max-height: max(0px, calc(100% - var(--chat-top) - 3rem));
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		z-index: 1;
		padding: 3px 7px;
		background:
			linear-gradient(#35ff24, #35ff24) left top / 5px 1px no-repeat,
			linear-gradient(#35ff24, #35ff24) left bottom / 5px 1px no-repeat,
			linear-gradient(#35ff24, #35ff24) right top / 5px 1px no-repeat,
			linear-gradient(#35ff24, #35ff24) right bottom / 5px 1px no-repeat,
			#151922;
		border-inline: 1px solid #35ff24;
		color: #fff;
		font:
			18px / 14px 'Tribes Replay HUD',
			monospace;
		font-weight: 400;
		font-synthesis: none;
		overflow-wrap: anywhere;
		animation: chat-in 0.25s ease-out;
	}

	@keyframes chat-in {
		from {
			opacity: 0;
		}
	}

	.messages {
		max-height: min(120px, 24vh);
		overflow: auto;
		overscroll-behavior: contain;
		scrollbar-width: thin;
		scrollbar-color: #4b5a4b #151922;
	}

	.player {
		color: #ffd47a;
	}
</style>
