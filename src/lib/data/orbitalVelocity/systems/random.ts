import type { StarSystem } from '$lib/types/orbitalVelocity';
import { placePhenomenon } from '../phenomena';
import { placeStation } from '../stations';
import crown from './crown.json';
import ember from './ember.json';
import { generateSystem } from './generate';
import lantern from './lantern.json';
import quillon from './quillon.json';
import tidewrack from './tidewrack.json';

/** Systems that are mostly made up from a seed. Their files only have what was edited in the game. */
export const RANDOM_SYSTEMS: StarSystem[] = [
	generateSystem(
		{
			id: 'tidewrack',
			faction: 'rose',
			traffic: { factions: { rose: 2, white: 1, gold: 1 } },
			name: 'Tidewrack',
			map: { x: 100, y: 80 },
			links: ['home', 'ashfall', 'lantern', 'redeye'],
			seed: 12,
			planets: [3, 5],
			stations: [1, 2],
			asteroids: 'dense',
			rocks: 'thick'
		},
		tidewrack
	),
	generateSystem(
		{
			id: 'quillon',
			faction: 'green',
			traffic: { factions: { green: 3, gold: 1, white: 1 } },
			name: 'Quillon',
			map: { x: -105, y: 85 },
			links: ['home', 'sol', 'ember', 'rivet'],
			seed: 31,
			planets: [2, 4],
			stations: [1, 3],
			asteroids: 'few',
			rocks: 'distant',
			extras: [
				placePhenomenon('quillon-wormhole', {
					name: 'The Sinkhole',
					description: 'Nobody built it and nobody knows why it stays open. It comes out far away.',
					x: -3300,
					y: -3100,
					radius: 95,
					gateway: { system: 'crown', object: 'crown-wormhole' },
					look: { phenomenon: 'wormhole' }
				})
			]
		},
		quillon
	),
	generateSystem(
		{
			id: 'ember',
			faction: 'green',
			traffic: { factions: { green: 3, gold: 1, white: 1 } },
			name: 'Low Ember',
			map: { x: -20, y: 170 },
			links: ['quillon', 'shoal'],
			seed: 8,
			planets: [1, 3],
			stations: [1, 1],
			asteroids: 'some',
			rocks: 'coal',
			extras: [
				placePhenomenon('ember-comet', {
					name: 'Old Faithless',
					description: 'A comet that comes by every so often, never when it said it would.',
					x: 0,
					y: 0,
					radius: 13,
					orbit: { parent: null, distance: 4700, speed: 0.004, start: 3.9, tilt: 0, angle: 0 },
					look: { phenomenon: 'comet' }
				})
			]
		},
		ember
	),
	generateSystem(
		{
			id: 'lantern',
			faction: 'rose',
			traffic: { factions: { rose: 2, white: 1, gold: 1 } },
			name: 'Lantern',
			map: { x: 235, y: 15 },
			links: ['tidewrack', 'ashfall', 'skint'],
			seed: 5,
			planets: [2, 3],
			stations: [1, 1],
			asteroids: 'some',
			rocks: 'passing',
			middle: placePhenomenon('lantern-star', {
				name: 'Lantern',
				description: 'A neutron star. It weighs more than the Sun and would fit inside a city.',
				x: 0,
				y: 0,
				radius: 26,
				axis: [0.45, 0.85, 0.28],
				look: { phenomenon: 'neutron-star' }
			}),
			extras: [
				placePhenomenon('lantern-remnant', {
					name: 'Lantern Remnant',
					description: 'The rest of the star that blew up here.',
					x: 0,
					y: 0,
					radius: 1500,
					look: { phenomenon: 'remnant' }
				})
			]
		},
		lantern
	),
	generateSystem(
		{
			id: 'crown',
			traffic: {
				most: 12,
				every: [3, 9],
				fleets: 0.35,
				factions: { blue: 3, white: 2 },
				groups: { 'military-patrols': 5, explorers: 0.5 }
			},
			name: 'Hollow Crown',
			map: { x: 245, y: -150 },
			links: ['ashfall', 'sentry'],
			seed: 17,
			planets: [1, 2],
			stations: [0, 0],
			asteroids: 'many',
			rocks: 'distant',
			middle: placePhenomenon('crown-hole', {
				name: 'Hollow Crown',
				description: 'A black hole wearing a ring of glowing gas. Looking is free.',
				x: 0,
				y: 0,
				radius: 120,
				axis: [0.28, 0.94, 0.2],
				look: { phenomenon: 'black-hole' }
			}),
			extras: [
				placeStation('observatory', {
					id: 'crown-observatory',
					name: 'Event Desk',
					description:
						'They watch things fall in and write down the time. It takes longer every year.',
					x: 0,
					y: 0,
					orbit: {
						parent: 'crown-hole',
						distance: 840,
						speed: 0.006,
						start: 2.6,
						tilt: 0.25,
						angle: 0.1
					}
				}),
				placePhenomenon('crown-wormhole', {
					name: 'The Drain',
					description: 'The other end of the Sinkhole, or the same end, depending on who you ask.',
					x: 3100,
					y: 3200,
					radius: 95,
					gateway: { system: 'quillon', object: 'quillon-wormhole' },
					look: { phenomenon: 'wormhole' }
				})
			]
		},
		crown
	)
];
