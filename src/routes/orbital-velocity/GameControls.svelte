<script lang="ts">
	import GameWindow from './ui/GameWindow.svelte';

	interface Props {
		onclose: () => void;
	}

	let { onclose }: Props = $props();

	interface Control {
		/** Keys to press, each shown as a key. */
		keys?: string[];
		/** Anything that isn't a key, such as a mouse button. */
		input?: string;
		action: string;
	}

	const CONTROLS: { title: string; controls: Control[] }[] = [
		{
			title: 'Flying',
			controls: [
				{ keys: ['W', '↑'], action: 'Speed up.' },
				{ keys: ['A', 'D', '←', '→'], action: 'Turn left and right.' },
				{
					keys: ['S', '↓'],
					action:
						'Turn against the way you’re drifting, ready to slow down. With retro thrusters or an inertialess drive it brakes instead.'
				},
				{ keys: ['Z'], action: 'Hold to burn the afterburner, if you have one fitted.' },
				{
					input: 'Click in space',
					action:
						'With a nav computer, fly to that spot and stop there. Flying by hand takes over again.'
				},
				{
					input: 'Hold the mouse button',
					action: 'With a nav computer, keep flying toward the pointer. Let go to coast.'
				},
				{
					input: 'Double-click',
					action: 'With a nav computer, fly to a planet or station.'
				},
				{ input: 'Mouse wheel', action: 'Zoom in and out.' }
			]
		},
		{
			title: 'Landing and jumping',
			controls: [
				{
					keys: ['L'],
					action:
						'Ask the planet or station you’ve picked for clearance to land. Press it again to land, once you’re over it and flying slowly. With a nav computer, the ship flies there first. With none picked, it asks the closest. In port, take off. Gateways, wormholes and places where nobody lives don’t need asking.'
				},
				{
					keys: ['M'],
					action:
						'Open the map and pick the systems to jump to, one after another. Clicking the Hyperspace box opens it too.'
				},
				{
					keys: ['J'],
					action: 'Jump to the next system you picked, once you’re well clear of stars and planets.'
				}
			]
		},
		{
			title: 'Weapons and equipment',
			controls: [
				{ keys: ['Space'], action: 'Hold to fire your guns, turrets and mining tools.' },
				{
					keys: ['1', '2', '3', '4'],
					action:
						'Use what’s in that slot: missiles, mines, repair bots and so on. Hold to keep firing. Clicking the boxes at the bottom does the same.'
				},
				{
					keys: ['5'],
					action:
						'Launch your fighters or drones. Once they’re out, tap to call them in close or send them out again, and hold to dock them.'
				},
				{ keys: ['G'], action: 'Launch your fighters or drones, or dock them.' },
				{ keys: ['V'], action: 'Vent the ship’s heat, if you have a coolant flush fitted.' },
				{
					keys: ['F'],
					action:
						'Fade out for a few seconds, or turn a cloaking device on and off, if you have one.'
				},
				{ keys: ['R'], action: 'Send out a radar ping. It’s ready again after 15 seconds.' },
				{
					keys: ['P'],
					action:
						'Launch survey probes at the planet under the mouse, or at the targeted one, if you have them fitted.'
				},
				{
					keys: ['Q'],
					action:
						'Open a ring of things you do less often, such as jettisoning cargo or giving escorts orders. Click one or press its number. Or hold Q, point at one and let go.'
				},
				{
					keys: ['X'],
					action:
						'Cast a fishing line toward the mouse, if you have a fishing rig fitted. From the Q ring, you click where to cast it. Click the bobber when something drags it off.'
				}
			]
		},
		{
			title: 'Targets and other ships',
			controls: [
				{
					keys: ['Tab'],
					action:
						'Go through the ships, closest first, then the closest crate, then planets and stations.'
				},
				{ keys: ['N'], action: 'Target the closest ship that’s after you.' },
				{
					keys: ['K'],
					action:
						'Pick a target from a list of everything here. Clicking the Target box does the same. Right-click something in the list to hail it, land there and so on.'
				},
				{
					input: 'Click the radar',
					action:
						'Open a map of the system you’re in. Click a spot on it to target what’s there, or fly there with a nav computer. Right-clicking the radar does the same for that spot.'
				},
				{ input: 'Click', action: 'Target a ship, crate, planet or station.' },
				{ input: 'Click a message', action: 'Target the ship it came from.' },
				{
					input: 'Click a message beacon',
					action:
						'Read what another pilot left there. Right-click open space to leave one of your own, or pick Leave a message under Social in the Q ring.'
				},
				{ input: 'Right-click', action: 'See what you can do with what’s under the pointer.' },
				{
					keys: ['Y'],
					action:
						'Hail the ship, planet or station you have targeted. Answer hail beside a message opens the channel to a ship that’s calling you, and Ignore hides it. You keep flying while you talk: the number keys pick what to say, Shift with a number uses that slot, and Y hangs up.'
				},
				{
					keys: ['B'],
					action:
						'Board the derelict ship you have targeted, once you’re next to it and flying slowly. With a class B tractor beam, it pulls in a ship that’s further off, or a hostile one, and lets go of it again.'
				},
				{
					keys: ['E'],
					action: 'Change your escorts’ orders: engage, stay in formation or hold where they are.'
				},
				{ keys: ['T'], action: 'Send your escorts after the ship you have targeted.' }
			]
		},
		{
			title: 'Windows',
			controls: [
				{ keys: ['C'], action: 'Your ship’s status, cargo and weapons.' },
				{ keys: ['I'], action: 'Your missions.' },
				{ keys: ['U'], action: 'Who’s online. Clicking the pilot count does the same.' },
				{ keys: ['O'], action: 'Options.' },
				{ keys: ['Shift+M'], action: 'Open the radio, or click Radio above Credits.' },
				{ keys: ['H'], action: 'These controls.' },
				{ input: '1 to 9', action: 'In port, go to the place with that number.' },
				{
					keys: ['←', '→'],
					action: 'In a shipyard or at an outfitter, go to the one before or after.'
				},
				{
					keys: ['Esc'],
					action: 'Close whatever is in front, or open the menu. In port, take off.'
				}
			]
		}
	];
</script>

<GameWindow title="Controls" {onclose}>
	<p class="m-0 text-orb-muted sm:hidden">On a phone, use the buttons at the bottom.</p>
	{#each CONTROLS as { title, controls } (title)}
		<h3 class="game-heading mt-2 mb-0">{title}</h3>
		<dl class="m-0 grid gap-x-6 gap-y-2 sm:grid-cols-[11rem_1fr]">
			{#each controls as { keys, input, action } (action)}
				<div class="contents">
					<dt class="flex flex-wrap items-center gap-1 self-start text-white">
						{#each keys ?? [] as key (key)}
							<kbd class="game-key">{key}</kbd>
						{/each}
						{input}
					</dt>
					<dd class="m-0 text-orb-highlight max-sm:mb-2">{action}</dd>
				</div>
			{/each}
		</dl>
	{/each}
</GameWindow>
