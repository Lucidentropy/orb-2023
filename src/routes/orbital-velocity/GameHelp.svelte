<script lang="ts">
	import GameWindow from './ui/GameWindow.svelte';

	interface Props {
		onclose: () => void;
	}

	let { onclose }: Props = $props();

	const CONTROLS = [
		[
			'Arrows or WASD',
			'Fly. Down or S turns you against your momentum, ready to slow down. With retro thrusters or an inertialess drive it brakes instead.'
		],
		['Click', 'Fly to a spot in space and stop there. Flying by hand takes over again.'],
		[
			'Hold the mouse button',
			'Keep flying toward the pointer, wherever you move it. Let go to coast, or click a spot to stop there.'
		],
		['Double-click', 'On a planet or station, fly there.'],
		['Right-click', 'See what you can do with what is under the pointer.'],
		[
			'Space',
			'Hold to fire your guns, turrets and mining tools. Turrets aim by themselves, at ships that are shooting at you first. Energy weapons run on the ship’s power, which runs down in a long burst and comes back in a few seconds. Run it flat and it takes three seconds before it starts to come back. Heavy guns run out of rounds, which ports sell.'
		],
		[
			'1 to 4',
			'Use your secondaries: missiles, torpedoes, mines, repair bots and so on. Hold the key to keep firing. The boxes at the bottom show what’s in each slot and how much is left, and clicking or tapping one does the same. Outfitters fill the slots, and bigger ships carry more in each. Ports sell more rounds.'
		],
		[
			'5',
			'Launch your fighters or drones, if your ship carries them. Once they’re out, tap it to call them in close or send them out again, and hold it to dock them.'
		],
		[
			'P',
			'Launch a pair of survey probes at the planet under the mouse, or at the targeted planet. One comes down where the mouse is and the other on the opposite side of the planet. Needs survey probes fitted. Send probe in a planet’s right-click menu does the same.'
		],
		['Mouse wheel', 'Zoom in on your ship, or out to see more around it.'],
		[
			'Z',
			'Hold to burn the afterburner, if you have one fitted. It uses the same fuel as your jumps, and heats the ship a little.'
		],
		[
			'V',
			'Vent coolant to lose most of the ship’s heat at once, if you have a coolant flush fitted. It takes 40 seconds to be ready again.'
		],
		[
			'Heat',
			'Lasers and plasma heat up the ship they hit, even through a shield. Your own energy weapons and afterburner heat yours a little. From 60% weapons reload slower, the ship turns slower, and the shield and weapon power are slower to come back. At 100% the ship overheats: weapon power stops coming back and the afterburner won’t light until it has cooled to 70%. It cools by itself once you’re out of the fire. Heat sinks, radiators, reflective plating and a coolant flush help.'
		],
		[
			'F',
			'Fade out for a few seconds, if you have Fade fitted. Ships after you lose track of you. With a cloaking device fitted, F cloaks the ship until you press it again, fire, or run out of what it runs on.'
		],
		[
			'G',
			'Launch your fighters or drones to fly with you, if your ship carries them, or dock them. They launch by themselves when someone attacks you.'
		],
		['Tab or click', 'Target a ship, planet or station. Tab starts with the closest ship.'],
		['Click a message', 'Target the ship that’s calling you or talking on the radio.'],
		[
			'Answer hail',
			'Shows beside the message when a ship hails you. It targets the ship and opens the channel. The ship stops and waits a minute and a half for you.'
		],
		['N', 'Target the closest ship that’s after you.'],
		[
			'Y',
			'Hail the ship you have targeted: buy fuel or repairs, demand its cargo, ask for a translation, or pay it to stop shooting. With a planet or station targeted and no ship, Y hails the port, to pay for clearance to land or to demand tribute.'
		],
		[
			'B',
			'Board the derelict ship you have targeted, once you’re next to it and flying slowly. From there you can take its credits, cargo, equipment, fuel and ammunition, or try to capture it as an escort.'
		],
		[
			'Crates',
			'Cargo drifting in space goes in the hold when you fly over it. Destroyed ships leave some, and so do rocks if you have an ore scoop. Jettison in the status window puts your own out.'
		],
		[
			'Jammers',
			'Guided missiles follow heat, radar, engine wake or a ship’s power field. A jammer for that kind shakes them off for a moment, and some ships carry one. A faction scanner shows what your target jams.'
		],
		['E', 'Change your escorts’ orders: engage, stay in formation or hold where they are.'],
		['T', 'Send your escorts after the ship you have targeted.'],
		[
			'R',
			'Send out a radar ping. Your scanners read every ship the wave goes over, so the radar shows how heavy they are and who they fly for, and cloaked ships show up for a few seconds. It takes 15 seconds to be ready again. Bigger ships have stronger pings, and small ones hardly find cloaked ships at all. Everyone can see where a ping came from, so it also drops your own cloak, and ships you hide from send out red pings that can find you.'
		],
		[
			'L',
			"Target the closest place to land. Once you're there and flying slowly, land on it. Gateways and wormholes take you somewhere far away."
		],
		[
			'Left and right arrows',
			'In a shipyard or at an outfitter, look at what’s before or after in the row.'
		],
		['M', 'Open the map and pick the systems to jump to, one after another.'],
		[
			'J',
			"Jump there, once you're well away from the middle of the system. Heavier ships have to go further out."
		],
		[
			'C',
			'Open or close your ship’s status: shield, hull, damaged systems and cargo, with tabs for weapons, missions, escorts, how the factions feel about you and your record. The Weapons tab shows roughly how much ammunition is left, and sets turrets to fire by themselves, all at once or one by one.'
		],
		[
			'I',
			'Open or close your missions, on a tab of the same window: what each one wants next, how long it has, and a button to set a course there.'
		],
		[
			'U',
			'See everyone online, what they fly and where they are. Clicking the pilot count at the bottom left does the same.'
		],
		['O', 'Open or close the options.'],
		['H', 'Open or close this help.'],
		['Esc', 'Open the menu, or close whatever is in front. In port, it takes off again.']
	];
</script>

<GameWindow title="How to fly" {onclose}>
	<p class="m-0 text-orb-muted">
		Fly around and jump between systems. Other players in the same system show up as ships with
		their names over them, along with traders going about their business, a patrol or convoy now and
		then, and the odd familiar face. Asteroids bounce off you, or break if you hit them hard enough.
		Either way it costs you some shield, then hull. Dock somewhere to get patched up, and look for
		an outfitter to change what your ship carries.
	</p>
	<dl class="game-facts gap-y-2!">
		{#each CONTROLS as [keys, action] (keys)}
			<dt class="text-white">{keys}</dt>
			<dd>{action}</dd>
		{/each}
	</dl>
	<p class="m-0 text-orb-muted sm:hidden">On a phone, use the buttons at the bottom.</p>
</GameWindow>
