import type { ObjectGroup } from './spaceObjects';

/** What the real thing behind a kind of space object is, and a few real numbers, for the Codex and the Space objects poster. */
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
		redPlanet: {
			text: 'Mars is red because the iron in its dust has rusted. It once had rivers and lakes, but most of its air leaked away into space and the water froze or went with it.',
			numbers: [
				'Valles Marineris: a canyon about 4,000 km long',
				'Olympus Mons: a volcano about 22 km high'
			]
		},
		frozenDwarf: {
			text: 'Pluto is smaller than the Moon and still has mountains of water ice and a plain of frozen nitrogen that slowly turns itself over, which wipes the craters away.',
			numbers: ['Pluto: 2,377 km across', 'A year on Pluto: 248 years']
		},
		eyeball: {
			text: 'A planet close to a small star can end up with one side always facing it, as the Moon does with Earth. If it has water, only the warm side might melt.',
			numbers: [
				'Candidate: LHS 1140 b, 48 light-years away',
				'Its ocean, if it has one: about 4,000 km across'
			]
		},
		hotGiant: {
			text: 'Giant planets can’t form this close to a star, so they most likely moved in later. Some are so hot that metals in their air turn to gas.',
			numbers: ['KELT-9b: about 4,300 °C on its day side', 'A year there: 1.5 days']
		},
		brownDwarf: {
			text: 'It formed like a star but never got heavy enough to fuse ordinary hydrogen. It glows with leftover heat and cools for billions of years.',
			numbers: ['Mass: about 13 to 80 Jupiters', 'Luhman 16: a pair of them 6.5 light-years away']
		},
		stormGiant: {
			text: 'Saturn really has a six-sided jet stream around its north pole, and Jupiter has lightning and permanent auroras. Fast spin and deep air keep storms going for a very long time.',
			numbers: [
				'Saturn’s hexagon: about 30,000 km across',
				'First seen in Voyager pictures from 1980 and 1981'
			]
		},
		hazyMoon: {
			text: 'Titan is the only moon with thick air. Sunlight turns the methane in it into orange haze, and methane rain fills rivers and lakes below.',
			numbers: ['Titan: 5,150 km across', 'Air pressure: about 1.5 times Earth’s']
		},
		veiledWorld: {
			text: 'Venus traps heat under thick carbon dioxide, which makes it the hottest planet around the Sun, hotter than Mercury. Its clouds are mostly sulfuric acid.',
			numbers: [
				'Surface: about 467 °C, enough to melt lead',
				'Air pressure: about 93 times Earth’s',
				'A turn on its axis: 243 days, longer than its year'
			]
		},
		metalWorld: {
			text: 'A big enough collision can strip the rock off a planet and leave mostly the iron core. That may be how Mercury got a core so large for its size.',
			numbers: [
				'Mercury’s core: about 85% of its radius',
				'GJ 367 b: mostly iron, with a year of 7.7 hours'
			]
		},
		carbonWorld: {
			text: 'A planet that forms with more carbon than oxygen could have a crust of graphite, with diamond deeper down. The idea is sound, but nobody has confirmed one.',
			numbers: ['Mercury: dark partly because of graphite']
		},
		oceanWorld: {
			text: 'With enough water, a planet’s sea could be hundreds of kilometers deep, with a floor of ice made by pressure instead of cold. A storm would have no land to break it up.',
			numbers: ['Candidate: TOI-1452 b, about 100 light-years away']
		},
		saltWorld: {
			text: 'When a salty sea dries up or freezes, the salt stays behind in a bright crust. It has happened on Earth, Mars and the dwarf planet Ceres.',
			numbers: [
				'Salar de Uyuni in Bolivia: over 10,000 km² of salt',
				'Occator on Ceres: a 92 km crater with bright salt in it'
			]
		},
		twoFaced: {
			text: 'Iapetus sweeps up dark dust on the side that faces forward. The dark side warms up more, its ice evaporates and settles on the bright side, and the difference keeps growing.',
			numbers: [
				'Iapetus: about 1,470 km across',
				'The ridge around its equator: up to about 20 km high'
			]
		},
		tigerMoon: {
			text: 'Enceladus has a salty ocean under its ice. Saturn’s tides open cracks near the south pole, and the water that sprays out feeds one of Saturn’s rings.',
			numbers: ['Enceladus: about 500 km across', 'Its tiger stripes: about 130 km long each']
		},
		basinMoon: {
			text: 'A huge impact on an icy world sends waves through it that freeze into rings, like a stone dropped in a pond.',
			numbers: ['Valhalla on Callisto: rings about 3,800 km across', 'Callisto: 4,821 km across']
		},
		iceGiant: {
			text: 'Neptune is mostly hot, dense water, ammonia and methane under a hydrogen sky. Methane soaks up red light, which leaves the blue.',
			numbers: [
				'Neptune: 49,528 km across',
				'Winds: up to about 2,000 km/h',
				'A year there: about 165 years'
			]
		},
		paleGiant: {
			text: 'Uranus looks blank because haze hides its clouds. It lies on its side, probably knocked over long ago, so each pole gets decades of day and then decades of night.',
			numbers: ['Uranus: 51,118 km across', 'Its tilt: 98 degrees', 'Coldest air measured: −224 °C']
		},
		volcanic: {
			text: 'Jupiter and its other big moons keep pulling Io out of shape, and the rubbing melts it inside. It’s the most volcanic place around the Sun.',
			numbers: ['Io: 3,643 km across', 'Its plumes: up to about 400 km high']
		},
		redGiant: {
			text: 'When a star runs out of hydrogen in its core, it swells up and its surface cools to red. The Sun will do this in about 5 billion years.',
			numbers: [
				'Betelgeuse, a red supergiant: roughly 700 times as wide as the Sun',
				'Surface: about 3,300 °C'
			]
		},
		blueGiant: {
			text: 'The heaviest stars have the most fuel and burn it by far the fastest. They last millions of years, not billions, and most end in a supernova.',
			numbers: ['Rigel: roughly 75 times as wide as the Sun', 'Surface: about 12,000 °C']
		},
		redDwarf: {
			text: 'The most common kind of star, and too dim to see without a telescope. They burn so slowly that none has ever died of old age.',
			numbers: [
				'About three in four stars',
				'Proxima Centauri: 4.2 light-years away, 15% as wide as the Sun'
			]
		},
		youngStar: {
			text: 'A star forms where a cloud of gas falls in on itself, and what’s left spins out into a disc. Planets grow in it and clear lanes as they go.',
			numbers: ['HL Tauri: under a million years old', 'Its distance: about 450 light-years']
		},
		flattenedStar: {
			text: 'A star has no solid surface, so a fast spin makes it bulge. The equator ends up further from the middle, and so cooler and dimmer than the poles.',
			numbers: [
				'Achernar: about 35% wider at its equator than at its poles',
				'Its spin: about 300 km/s'
			]
		},
		feedingPair: {
			text: 'Two stars born together age at different speeds. When one swells into a red giant, the small, dense remains of the other can pull gas away from it.',
			numbers: [
				'Mira: a red giant about 300 light-years away',
				'Its white dwarf companion: first seen in 1923'
			]
		},
		whiteDwarf: {
			text: 'Once a star like the Sun has burned its fuel, its core shrinks to the size of a planet. Nothing burns in it anymore. It just cools.',
			numbers: [
				'Sirius B: as heavy as the Sun and about as wide as Earth',
				'Its surface: about 25,000 °C'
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
