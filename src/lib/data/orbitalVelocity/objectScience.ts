import type { ObjectGroup } from './spaceObjects';

/** What the real thing behind a kind of space object is, and a few real numbers, for the Space objects poster. */
export interface Science {
	text: string;
	numbers: string[];
}

/** A few words on each group as a whole. */
export const GROUP_SCIENCE: Record<ObjectGroup, string> = {
	planets:
		'Planets form in the disc of gas and dust around a young star. Close in, only rock and metal survive the heat. Further out, ice and gas pile up into giants. Each kind is shown in its usual look, with two more generated the way the game makes new ones.',
	stations:
		'Nothing in space stays put. A station is always falling around something, like the Moon around Earth, and only stays up because it keeps missing. Rings and wheels spin so that the floor pushes on the people inside, which feels like gravity.',
	phenomena:
		'Most of these are what stars leave behind. How a star ends depends on how much mass it has: a gentle fade, a supernova and a neutron star, or a black hole.',
	asteroids:
		'Rubble left over from when the planets formed. Their color says what they are made of, and the darkest ones are also the most common.'
};

/** By group, then by the ID of the planet style, phenomenon or asteroid material. */
export const OBJECT_SCIENCE: Partial<Record<ObjectGroup, Record<string, Science>>> = {
	planets: {
		earthlike: {
			text: 'A rocky planet at the right distance from its star for liquid water on the surface. Its air and oceans carry heat around, which makes weather.',
			numbers: [
				'Earth: 12,742 km across',
				'Surface gravity: 1 g',
				'About 71% of the surface is ocean'
			]
		},
		waterWorld: {
			text: 'Rock under one ocean that covers everything, possibly hundreds of kilometers deep. None has been confirmed, but some planets around other stars are light enough for their size to be one.',
			numbers: ['Candidate: Kepler-22b, about twice as wide as Earth']
		},
		desert: {
			text: 'A rocky planet with little or no water on the surface. Wind piles sand into dunes, and thin air holds little heat, so days are hot and nights are bitter.',
			numbers: ['Mars: 6,779 km across', 'Air under 1% as thick as Earth’s']
		},
		crateredRock: {
			text: 'A small world with too little air to burn up falling rock, and no weather to wear the craters down, so the surface keeps a record of billions of years of impacts.',
			numbers: ['Mercury: 4,879 km across', 'The Moon: about a million craters wider than 1 km']
		},
		lava: {
			text: 'Hot enough for molten rock at the surface, either from orbiting very close to its star or from tides that knead the inside of the planet.',
			numbers: ['Io: about 400 active volcanoes', '55 Cancri e: over 1,500 °C on its day side']
		},
		ice: {
			text: 'Cold enough that water ice is as hard as rock. Many icy moons hide liquid oceans under the shell, kept warm by the tides of the planet they orbit.',
			numbers: ['Europa: ice shell about 15 to 25 km thick', 'Surface: around −160 °C']
		},
		gasGiant: {
			text: 'Mostly hydrogen and helium, with no solid surface to stand on. A fast spin stretches the clouds into bands, and storms can last for centuries.',
			numbers: [
				'Jupiter: 139,820 km across',
				'A day on Jupiter: under 10 hours',
				'The Great Red Spot: watched since 1831'
			]
		},
		ringedGiant: {
			text: 'A giant planet with rings of ice and rock, most pieces between pebble and house sized, kept in a thin, flat disc by the planet’s gravity.',
			numbers: ['Saturn’s main rings: about 280,000 km across', 'Often only about 10 m thick']
		},
		shatteredWorld: {
			text: 'Planets get hit hard, mostly while they are young. A big enough hit throws rock into orbit, where it spreads out, falls back or gathers into a moon. A real planet this size would slowly sag back into a ball.',
			numbers: [
				'The Moon: probably from a hit about 4.5 billion years ago',
				'Rheasilvia on Vesta: a crater 505 km wide on a 525 km world'
			]
		},
		star: {
			text: 'A ball of hot gas held together by its own gravity, turning hydrogen into helium in its core. Loops and flares on the surface follow its magnetic field.',
			numbers: [
				'The Sun: 1.39 million km across',
				'Surface: about 5,500 °C',
				'Core: about 15 million °C'
			]
		},
		dustyStar: {
			text: 'Young stars keep a disc of dust from comets and rocks grinding each other down. Planets clear lanes in it as they go around, which is one of the ways to find them.',
			numbers: ['Beta Pictoris: disc photographed in 1984', 'PDS 70: two planets seen in the gap']
		},
		twinStars: {
			text: 'About half of all stars like the Sun have at least one companion. Bigger stars burn hotter and bluer, so a pair can have two colors at once.',
			numbers: ['Albireo: one gold and one blue', 'Alpha Centauri A and B: 80 years an orbit']
		},
		novaStar: {
			text: 'A white dwarf pulls hydrogen off a red giant until the layer on its surface explodes. The star survives, and the whole thing starts over.',
			numbers: ['T Coronae Borealis: seen in 1866 and 1946', 'It goes off about every 80 years']
		},
		dimmingStar: {
			text: 'KIC 8462852, or Tabby’s Star, dims at odd times and by odd amounts. The light loses more blue than red, which points to fine dust and not to anything built.',
			numbers: ['Deepest dip: about 22%', 'Discovered in 2015 by volunteers']
		}
	},
	phenomena: {
		comet: {
			text: 'A lump of ice and dust a few kilometers across. Near a star the ice turns to gas, making a glowing head and tails that point away from the star, pushed by sunlight and the solar wind.',
			numbers: ['Halley’s Comet: about 15 km long', 'Tails can be over 100 million km long']
		},
		'neutron-star': {
			text: 'The core left when a massive star explodes: more mass than the Sun squeezed into a ball about 20 km across. Beams from its magnetic poles sweep around as it spins, and seen from Earth that is a pulsar.',
			numbers: [
				'A teaspoon of it: about a billion tons',
				'The fastest spin over 700 times a second'
			]
		},
		wormhole: {
			text: 'A shortcut through spacetime that general relativity allows on paper. Nobody has found one, and holding one open would take matter with negative energy, which isn’t known to exist in useful amounts.',
			numbers: ['Also called an Einstein–Rosen bridge, after their 1935 paper']
		},
		remnant: {
			text: 'The cloud left by a supernova. The blast heats the gas until it glows, and spreads the heavy elements the star made out into space, where they end up in new stars and planets.',
			numbers: [
				'The Crab Nebula: from a supernova seen in 1054',
				'Still growing at about 1,500 km/s'
			]
		},
		'black-hole': {
			text: 'So much mass in so little space that not even light gets out past the event horizon. Its gravity bends the light from behind it into rings and arcs, and gas falling in forms a hot, glowing disc.',
			numbers: [
				'Sagittarius A*, in the middle of our galaxy: about 4 million Suns',
				'First photographed in 2019 (M87*)'
			]
		},
		microquasar: {
			text: 'A black hole pulling gas off a companion star faster than it can take it in. Magnetic fields fling some of it out along the poles close to the speed of light. If the poles wobble, the jets wind up like a corkscrew.',
			numbers: ['SS 433: jets at 26% of the speed of light', 'Its corkscrew turns once in 162 days']
		},
		'planetary-nebula': {
			text: 'When a star like the Sun runs out of fuel, it puffs off its outer layers and leaves a white dwarf, whose ultraviolet light makes the gas glow. Early telescopes showed them as round and greenish, like planets, so the name stuck.',
			numbers: [
				'The Ring Nebula: about 2,600 light-years away',
				'They fade after some 20,000 years'
			]
		},
		'lobed-nebula': {
			text: 'Some stars are so massive that they can barely hold themselves together, and now and then they throw off whole Suns’ worth of gas. A second star or a fast spin sends it out in two lobes.',
			numbers: [
				'Eta Carinae: the second brightest star in the sky in 1843',
				'Its lobes grow at about 650 km/s'
			]
		},
		pinwheel: {
			text: 'Two hot stars with fierce winds orbit each other. Dust forms where the winds collide, and is blown straight out while the stars keep turning, the way a garden sprinkler draws a spiral.',
			numbers: ['WR 104: one turn in about 241 days', 'Apep: named after an Egyptian serpent']
		}
	},
	asteroids: {
		stone: {
			text: 'Stony asteroids are silicate rock with some nickel and iron, and are common in the inner asteroid belt.',
			numbers: ['Eros: 34 km long']
		},
		brown: {
			text: 'Clay forms when water seeps through rock, so clay in an asteroid means it was once wet. Samples brought back from Ryugu and Bennu were full of it.',
			numbers: ['Bennu: about 490 m across']
		},
		rust: {
			text: 'Iron-rich rock. Some metal-rich asteroids may be the cores of small worlds that broke apart long ago.',
			numbers: ['16 Psyche: about 220 km across']
		},
		carbon: {
			text: 'Carbon-rich asteroids are the most common kind. They reflect only a few percent of the light that reaches them, about as much as charcoal.',
			numbers: ['About three in four known asteroids']
		},
		ice: {
			text: 'Far enough from the star, water freezes into the rock. Icy bodies like this may have brought some of Earth’s water.',
			numbers: ['Ceres: up to a quarter water ice']
		},
		metal: {
			text: 'Iron meteorites are nearly pure iron and nickel. They cooled so slowly inside larger bodies that the metal grew into crystals centimeters long.',
			numbers: ['Hoba meteorite: about 60 tons, the largest in one piece']
		},
		copper: {
			text: 'Copper turns green when it reacts with air and water over the years. Small grains of native copper have been found in meteorites, never a whole asteroid of it.',
			numbers: ['Statue of Liberty: green after about 30 years']
		},
		crystal: {
			text: 'Some meteorites really do carry gems. Pallasites are metal full of olivine crystals, the gemstone peridot, and others hold tiny diamonds made by impacts.',
			numbers: ['Fukang meteorite: about 1 ton, half of it olivine']
		}
	}
};
