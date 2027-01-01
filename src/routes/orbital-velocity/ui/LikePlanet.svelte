<script lang="ts">
	import { isCalm } from '../graphics';

	interface Props {
		seed: number | string;
		note?: string;
	}

	let { seed: given, note = '' }: Props = $props();

	const seed = $derived(`${given}`);

	const LIKED_KEY = 'ov-liked-planets';
	/** Seeds liked in this browser, so each counts once. */
	let likedSeeds = $state<string[]>(readLiked());
	const liked = $derived(likedSeeds.includes(seed));
	/** Plays the animation, which a planet liked earlier doesn't get. */
	let justLiked = $state<string | null>(null);
	const label = $derived(liked ? 'You like this one' : 'Like this one');

	function readLiked(): string[] {
		try {
			const saved: unknown = JSON.parse(localStorage.getItem(LIKED_KEY) ?? '[]');
			return Array.isArray(saved) ? saved.map(String) : [];
		} catch {
			return [];
		}
	}

	async function like() {
		if (liked) return;
		const wanted = seed;
		likedSeeds.push(wanted);
		justLiked = wanted;
		try {
			const res = await fetch('/api/planet-likes', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ seed: wanted }),
				signal: AbortSignal.timeout(8000)
			});
			if (!res.ok) throw new Error(`Status ${res.status}`);
		} catch {
			likedSeeds = likedSeeds.filter((one) => one !== wanted);
			return;
		}
		try {
			localStorage.setItem(LIKED_KEY, JSON.stringify(likedSeeds));
		} catch {
			// Without storage the like still counts, and is only forgotten by this browser.
		}
	}
</script>

<button
	class={['like', liked && 'liked', justLiked === seed && 'just-liked', isCalm() && 'calm']}
	aria-pressed={liked}
	aria-label={label}
	title={note ? `${label}. ${note}` : label}
	onclick={like}
>
	<span class="heart" aria-hidden="true">
		<svg viewBox="0 0 16 16" width="14" height="14" stroke="currentColor" stroke-width="1.5">
			<path
				d="M8 13.8C3.6 10.6 1.8 8.4 1.8 5.9a3.2 3.2 0 0 1 6.2-1.2 3.2 3.2 0 0 1 6.2 1.2c0 2.5-1.8 4.7-6.2 7.9z"
			/>
		</svg>
		{#each { length: 6 }, i (i)}
			<span class="spark" style:--turn="{i * 60}deg"></span>
		{/each}
	</span>
	Like
</button>

<style>
	.like {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.25rem;
		border: 0;
		border-bottom: 2px solid transparent;
		border-radius: 0;
		background: none;
		outline: none;
		color: var(--orb-highlight);
		font-size: 0.75rem;
		letter-spacing: 0.08em;
		/* A dark edge, so it can be read over a bright planet. */
		filter: drop-shadow(0 0 1px black) drop-shadow(0 0 3px black);
	}

	.like:is(:hover, :focus-visible) {
		color: white;
	}

	.like.liked {
		color: var(--orb-danger);
	}

	.heart {
		position: relative;
		display: block;
	}

	.heart svg {
		display: block;
		fill: none;
	}

	.liked .heart svg {
		fill: currentColor;
	}

	.spark {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 3px;
		height: 3px;
		margin: -1.5px;
		border-radius: 50%;
		background: var(--orb-danger);
		opacity: 0;
	}

	.just-liked .heart svg {
		animation: beat 0.6s ease-out;
	}

	.just-liked .spark {
		animation: spark 0.6s ease-out;
	}

	.calm .heart svg,
	.calm .spark {
		animation: none;
	}

	@keyframes beat {
		0% {
			transform: scale(0.4);
		}
		40% {
			transform: scale(1.6);
		}
		70% {
			transform: scale(0.9);
		}
	}

	@keyframes spark {
		0% {
			opacity: 1;
			transform: rotate(var(--turn)) translateX(4px);
		}
		100% {
			opacity: 0;
			transform: rotate(var(--turn)) translateX(18px) scale(0.3);
		}
	}
</style>
