<script lang="ts">
	import type { BotHud } from './scene';

	let {
		hud,
		heading
	}: {
		hud: BotHud;
		/** Which way the view faces, in degrees clockwise from north. */
		heading: number;
	} = $props();

	const art = (name: string) => `/images/tribes/replay/hud/${name}.png`;
	/**
	 * Where the fill runs inside the meter plate (hudtrans.bmp): the 6-pixel end cap starts at x 35
	 * and a full bar ends at x 120, a pixel inside the border, on rows 9 to 21.
	 */
	const FILL = { x: 35, y: 9, run: 74 };
	/** The colour of each end cap, which the bar between the caps is filled with. */
	const CAP_COLORS: Record<string, string> = {
		'end-green': '#00ff00',
		'end-yellow': '#ffff00',
		'end-red': '#ff0000',
		'end-energy': '#04c5fc'
	};
	/** The compass face's letter ring, in pixels from its centre. */
	const LETTERS = 23;

	const pad = (n: number, width = 2) => String(Math.floor(n)).padStart(width, '0');
	const clock = $derived.by(() => {
		const s = hud.time / 1000;
		return `${pad(s / 3600)}:${pad((s / 60) % 60)}:${pad(s % 60)}.${Math.floor((s * 10) % 10)}`;
	});
	const meters = $derived.by(() => {
		if (!hud.followed) return [];
		const { health, energy } = hud.followed;
		const cap = health < 0.25 ? 'end-red' : health < 0.5 ? 'end-yellow' : 'end-green';
		return [
			{ icon: 'health', top: 2, value: health, cap },
			{ icon: 'energy', top: 5, value: energy, cap: 'end-energy' }
		].map((m) => ({
			...m,
			shown: Math.round((FILL.run + 12) * Math.max(0, Math.min(1, m.value)))
		}));
	});

	/** A compass letter's place, with the view's heading at the top. */
	function onDial(bearing: number) {
		const a = ((bearing - heading) * Math.PI) / 180;
		return [32 + Math.sin(a) * LETTERS, 32 - Math.cos(a) * LETTERS];
	}
</script>

<div class="hud" aria-hidden="true">
	<div class="meters">
		{#each meters as meter (meter.icon)}
			<div class="meter">
				<img class="at" src={art('plate')} alt="" style="left: 0; top: 0" />
				<!-- The bar's full shape, cut off flat where the reading ends. -->
				<span
					class="at fill"
					style:left="{FILL.x}px"
					style:top="{FILL.y}px"
					style:width="{meter.shown}px"
				>
					<img class="at" src={art(meter.cap)} alt="" style="left: 0; top: 0" />
					<span
						class="at run"
						style="left: 6px; top: 0"
						style:width="{FILL.run}px"
						style:background={CAP_COLORS[meter.cap]}
					></span>
					<img
						class="at flip"
						src={art(meter.cap)}
						alt=""
						style:left="{6 + FILL.run}px"
						style="top: 0"
					/>
				</span>
				<img class="at" src={art(meter.icon)} alt="" style="left: 5px" style:top="{meter.top}px" />
			</div>
		{/each}
	</div>
	<div class="readouts">
		<div class="time">
			<div class="radar">
				<img class="at" src={art('radar')} alt="" style="left: 0; top: 0" />
				{#if hud.followed?.spotted}
					<img class="at pinged" src={art('pinged')} alt="" style="left: 4px; top: 4px" />
				{/if}
			</div>
			<span class="panel">{clock}</span>
		</div>
		<div class="compass">
			<img class="at" src={art('compass')} alt="" style="left: 0; top: 0" />
			{#each [['N', 0], ['E', 90], ['S', 180], ['W', 270]] as const as [letter, bearing] (letter)}
				{@const [x, y] = onDial(bearing)}
				<span class="at letter" style:left="{x}px" style:top="{y}px">{letter}</span>
			{/each}
			<span class="at facing"></span>
			<span class="at letter" style="left: 32px; top: 32px">000</span>
		</div>
	</div>
</div>

<style>
	/* Laid out on the game's 640x480 pixel grid, then scaled up a whole number of times to keep the pixels square. */
	.hud {
		--hud-scale: 2;
		position: absolute;
		inset: 0.5rem 0.5rem auto;
		z-index: 1;
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		pointer-events: none;
		color: var(--hud-green);
		font:
			12px / 10px 'Tribes Replay HUD',
			monospace;
		font-weight: 400;
		font-synthesis: none;
	}

	.meters,
	.readouts {
		zoom: var(--hud-scale);
	}

	img {
		image-rendering: pixelated;
	}

	.at {
		position: absolute;
		display: block;
	}

	.meter {
		position: relative;
		width: 128px;
		height: 32px;
	}

	.fill {
		height: 13px;
		overflow: hidden;
	}

	.run {
		height: 13px;
	}

	.flip {
		transform: scaleX(-1);
	}

	.readouts {
		display: flex;
		align-items: flex-start;
		gap: 3px;
	}

	.time {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
	}

	.radar {
		position: relative;
		width: 32px;
		height: 23px;
	}

	/* The game's radar warning: the octagon fills red and blinks while an enemy can see you. */
	.pinged {
		animation: pinged 1s steps(1) infinite;
	}

	@keyframes pinged {
		50% {
			visibility: hidden;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pinged {
			animation: none;
		}
	}

	.panel {
		padding: 2px 4px;
		border-inline: 1px solid var(--hud-green);
		background: rgb(0 0 1 / 50%);
		color: #fff;
	}

	.compass {
		position: relative;
		width: 64px;
		height: 64px;
	}

	.letter {
		transform: translate(-50%, -50%);
		line-height: 1;
	}

	.facing {
		left: 31px;
		top: 2px;
		width: 2px;
		height: 7px;
		background: #ff0000;
	}
	@media (max-width: 1023px) {
		.hud {
			--hud-scale: 1;
		}
	}
</style>
