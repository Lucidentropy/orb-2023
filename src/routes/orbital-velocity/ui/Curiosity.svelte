<script lang="ts">
	import type { CosmeticId } from '$lib/types/orbitalVelocity';

	let { id }: { id: CosmeticId } = $props();

	const STARS = [
		[132, 118, 1.6],
		[176, 104, 1.1],
		[150, 146, 0.9],
		[190, 158, 1.8],
		[126, 178, 1.2],
		[164, 196, 1],
		[186, 218, 1.3],
		[138, 226, 1.7],
		[158, 172, 0.7]
	];
</script>

<svg viewBox="0 30 320 300" class="block w-80 max-w-full" aria-hidden="true">
	<defs>
		<radialGradient id="curiosity-light" cx="50%" cy="38%" r="55%">
			<stop offset="0" stop-color="#6b5a86" stop-opacity="0.5" />
			<stop offset="1" stop-color="#6b5a86" stop-opacity="0" />
		</radialGradient>
		<linearGradient id="curiosity-brass" x1="0" x2="1">
			<stop offset="0" stop-color="#4d3310" />
			<stop offset="0.3" stop-color="#e2b45a" />
			<stop offset="0.55" stop-color="#8c611f" />
			<stop offset="1" stop-color="#3a260b" />
		</linearGradient>
		<linearGradient id="curiosity-paper" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0" stop-color="#f1e4c4" />
			<stop offset="1" stop-color="#c9b283" />
		</linearGradient>
	</defs>
	<rect width="320" height="340" fill="url(#curiosity-light)" />
	<path d="M84 282h152l12 18H72z" fill="url(#curiosity-brass)" />
	<path d="M72 300h176v12H72z" fill="#2b1c08" />
	<path d="M92 276h136v6H92z" fill="#e2b45a" />
	{#if id === 'plain-rock'}
		<path d="M88 276l-10-42 22-48 44-30 52 8 34 38 8 48-14 26z" fill="#5d5b59" />
		<path d="M100 186l44-30 18 34-34 26z" fill="#97928c" />
		<path d="M144 156l52 8-34 26z" fill="#aaa49c" />
		<path d="M196 164l34 38-30 10-38-22z" fill="#7d7873" />
		<path d="M78 234l22-48 28 30-8 36z" fill="#75716d" />
		<path d="M128 216l34-26 38 22-14 40-66 0z" fill="#6a6663" />
		<path d="M200 212l30-10 8 48-52 2z" fill="#4c4a49" />
		<path d="M88 276l-10-42 42 18 66 0 52-2-14 26z" fill="#393838" />
		<path
			d="M131 220l22 5-6 15M176 196l9 12M104 196l12 8"
			stroke="#2e2d2d"
			stroke-width="2"
			fill="none"
		/>
	{:else if id === 'star-deed'}
		<path d="M66 88l178-20 12 176-182 20z" fill="url(#curiosity-paper)" />
		<path d="M78 98l156-17 10 153-159 18z" fill="none" stroke="#8a6b33" stroke-width="2" />
		<path d="M83 104l146-16 10 142-149 17z" fill="none" stroke="#8a6b33" stroke-width="0.8" />
		<g transform="rotate(-6.4 160 166)" fill="#3a2a12">
			<text x="160" y="130" text-anchor="middle" font-size="25" font-family="Georgia, serif"
				>Deed</text
			>
			<text x="160" y="149" text-anchor="middle" font-size="12" font-family="Georgia, serif"
				>to one (1) star</text
			>
			<path d="M104 166h112v1.5H104zM104 178h112v1.5H104zM104 190h78v1.5h-78z" opacity="0.55" />
			<path
				d="M104 220c8-14 12-14 13-4s8 2 13-5 7 8 13 3 9-9 14-1"
				fill="none"
				stroke="#1f2f6b"
				stroke-width="1.8"
			/>
		</g>
		<path d="M202 208l8 48 9-9 10 7 -3-49z" fill="#7c1420" />
		<circle cx="211" cy="208" r="19" fill="#a81d2c" />
		<circle cx="211" cy="208" r="14" fill="none" stroke="#5e0d16" stroke-width="1.5" />
		<path d="M211 197l3 7.5 8 .5-6 5 2 8-7-4.5-7 4.5 2-8-6-5 8-.5z" fill="#d6505c" />
	{:else}
		<path d="M112 98h96l10 24v132l-12 22h-92l-12-22V122z" fill="#05070f" />
		{#each STARS as [cx, cy, r], at (at)}
			<circle {cx} {cy} {r} fill={at % 3 ? '#ffffff' : '#9fd0ff'} />
		{/each}
		<path
			d="M112 98h96l10 24v132l-12 22h-92l-12-22V122z"
			fill="#a8d8ff"
			fill-opacity="0.09"
			stroke="#b9dcf2"
			stroke-opacity="0.75"
			stroke-width="2"
		/>
		<path d="M112 126l7-18h9l-8 20v122h-8z" fill="#ffffff" opacity="0.3" />
		<path d="M204 130h5v112h-5z" fill="#ffffff" opacity="0.16" />
		<path d="M106 76h108v22H106z" fill="url(#curiosity-brass)" />
		<path d="M106 82h108M106 91h108" stroke="#3a260b" stroke-width="1.5" />
		<path d="M128 208h64v32h-64z" fill="#e9dcb9" />
		<text
			x="160"
			y="222"
			text-anchor="middle"
			font-size="11"
			font-family="Georgia, serif"
			fill="#3a2a12">SPACE</text
		>
		<text
			x="160"
			y="234"
			text-anchor="middle"
			font-size="7.5"
			font-family="Georgia, serif"
			fill="#3a2a12">do not open</text
		>
	{/if}
</svg>
