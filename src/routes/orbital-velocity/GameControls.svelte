<script lang="ts">
	import GameWindow from './ui/GameWindow.svelte';
	import { padName } from './gamepad.svelte';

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
						'Fly to that spot and stop there. On a planet or station, it targets that too. Flying by hand takes over again. You can turn flying by mouse off in Options.'
				},
				{
					input: 'Hold the mouse button',
					action: 'Keep flying toward the pointer. Let go to coast.'
				},
				{
					input: 'Double-click',
					action: 'Fly to the middle of a planet or station.'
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
						'Ask the planet or station you’ve picked for clearance to land. Press it again to land, once you’re over it and flying slowly. The ship flies there first if it’s too far away. With none picked, it asks the closest. In port, take off. Gateways, wormholes and places where nobody lives don’t need asking.'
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
				{
					keys: ['Space'],
					action:
						'Hold to fire your guns, turrets and mining tools. On a ship with salvage tools and no guns, like the Vulture, press it to turn the salvage gear on or off.'
				},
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
						'Open a map of the system you’re in. Click anything on it, or its name, to target it. Zoom with the mouse wheel, drag to look around once you’re zoomed in, and right-click a spot to fly there. Right-clicking the radar does the same for that spot.'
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
				{
					keys: ['U'],
					action: 'Who’s online. Clicking the pilot count next to your name does the same.'
				},
				{ keys: ['O'], action: 'Options.' },
				{
					keys: ['Shift+M'],
					action: 'Open the radio, or click it in the panel with your credits.'
				},
				{ keys: ['H'], action: 'These controls.' },
				{ keys: ['F1'], action: 'The Codex.' },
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

	/** What a controller's buttons do. */
	const PAD_CONTROLS: { title: string; controls: { buttons: string[]; action: string }[] }[] =
		$derived([
			{
				title: 'Controller, in flight',
				controls: [
					{
						buttons: ['Left stick'],
						action:
							'Point the ship that way. With Directional controls off in Options, left and right turn it.'
					},
					{ buttons: [padName('lt')], action: 'Speed up.' },
					{
						buttons: [padName('lb')],
						action: 'Turn against the way you’re drifting, or brake, the same as S.'
					},
					{ buttons: [padName('rb')], action: 'Hold to burn the afterburner.' },
					{
						buttons: [padName('rt')],
						action: 'Hold to fire your guns, turrets and tools, the same as Space.'
					},
					{
						buttons: ['D-pad'],
						action: 'Use the secondaries: up is 1, right is 2, down is 3 and left is 4.'
					},
					{
						buttons: [padName('a')],
						action:
							'Ask to land, and again to land. With a wreck or a ship without power targeted, tow it or board it. While you’re fishing, reel in.'
					},
					{
						buttons: [padName('b')],
						action: 'Hail your target, or answer a ship that’s calling you.'
					},
					{ buttons: [padName('x')], action: 'Next target. Hold it for the list of targets.' },
					{
						buttons: [padName('y')],
						action: `Open the ring, which has your fighters, escorts, cloak and so on. Hold it, point with a stick and let go, or tap it and pick with ${padName('a')}.`
					},
					{
						buttons: [padName('r3')],
						action: 'Click the right stick to target the closest ship that’s after you.'
					},
					{ buttons: [padName('l3')], action: 'Click the left stick to send out a radar ping.' },
					{ buttons: ['Right stick'], action: 'Up and down zoom in and out.' },
					{ buttons: [padName('view')], action: 'Open the map. Hold it to jump.' },
					{ buttons: [padName('menu')], action: 'Open the menu.' }
				]
			},
			{
				title: 'Controller without sticks, in flight',
				controls: [
					{
						buttons: ['D-pad'],
						action:
							'Fly that way, diagonals too. With Directional controls off in Options, or in the view from behind the ship, it works like the arrow keys.'
					},
					{
						buttons: [padName('rb')],
						action: 'Turn against the way you’re drifting, or brake, the same as S.'
					},
					{ buttons: [padName('lb')], action: 'Hold to fire, the same as Space.' },
					{
						buttons: [`${padName('rb')} + D-pad`],
						action: 'Use the secondaries: up is 1, right is 2, down is 3 and left is 4.'
					},
					{
						buttons: [`${padName('rb')} + ${padName('lb')}`],
						action: 'Burn the afterburner.'
					},
					{
						buttons: [`${padName('rb')} + ${padName('x')}`],
						action: 'Target the closest ship that’s after you.'
					},
					{ buttons: [`${padName('rb')} + ${padName('b')}`], action: 'Send out a radar ping.' },
					{
						buttons: [`${padName('rb')} + ${padName('y')}`, `${padName('rb')} + ${padName('a')}`],
						action: 'Zoom in and out.'
					}
				]
			},
			{
				title: 'Controller, in windows',
				controls: [
					{
						buttons: ['D-pad', 'Left stick'],
						action:
							'Move around. Left and right change a slider. During a hail only the D-pad does this, and the rest flies the ship.'
					},
					{ buttons: [padName('a')], action: 'Pick what’s outlined.' },
					{ buttons: [padName('b')], action: 'Go back, or hang up.' },
					{ buttons: [padName('x')], action: 'The same as a right-click.' },
					{
						buttons: [padName('lb'), padName('rb')],
						action: 'The tab before or after. On the map, between the systems and the buttons.'
					},
					{
						buttons: ['Right stick'],
						action: `Scroll, or move the map. ${padName('lt')} and ${padName('rt')} zoom the map.`
					}
				]
			}
		]);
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
	{#each PAD_CONTROLS as { title, controls } (title)}
		<h3 class="game-heading mt-2 mb-0">{title}</h3>
		<dl class="m-0 grid gap-x-6 gap-y-2 sm:grid-cols-[11rem_1fr]">
			{#each controls as { buttons, action } (action)}
				<div class="contents">
					<dt class="flex flex-wrap items-center gap-1 self-start text-white">
						{#each buttons as button (button)}
							<kbd class="game-key">{button}</kbd>
						{/each}
					</dt>
					<dd class="m-0 text-orb-highlight max-sm:mb-2">{action}</dd>
				</div>
			{/each}
		</dl>
	{/each}
	<p class="m-0 text-orb-muted">
		The game notices a controller once you press a button on it. The D-pad flies the ship until you
		move a stick, and then it uses the secondaries. If nothing happens on a Steam Deck, pick a
		gamepad layout for the browser in Steam’s controller settings.
	</p>
</GameWindow>
