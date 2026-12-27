import { BAR_MUSIC } from './barMusic';

const CC0 = {
	label: 'CC0 1.0',
	href: 'https://creativecommons.org/publicdomain/zero/1.0/'
};

const PUBLIC_DOMAIN = {
	label: 'Public domain',
	href: 'https://creativecommons.org/publicdomain/mark/1.0/'
};

function track(
	title: string,
	artist: string,
	detail: string,
	length: string,
	path: string,
	license = CC0
) {
	const file = path.slice(path.lastIndexOf('/') + 1);
	return {
		title,
		artist,
		license,
		detail,
		length,
		source: 'Wikimedia Commons',
		href: `https://commons.wikimedia.org/wiki/File:${file}`,
		src: `https://upload.wikimedia.org/wikipedia/commons/transcoded/${path}/${file}.mp3`
	};
}

const electronic = [
	track(
		'Careful palindromes',
		'Mesostic',
		'Ambient synth',
		'9:20',
		'1/11/Careful_palindromes_(disquiet0344).ogg'
	),
	track('3 am West End', 'statusq', 'Chillout', '4:51', 'b/b0/Statusq_-_3_am_West_End.opus'),
	track('Limit 70', 'Kevin MacLeod', 'Moog & ukulele', '5:02', '8/88/Kevin_MacLeod_-_Limit_70.ogg'),
	track(
		'Alien Spaceship Atmosphere',
		'Kevin MacLeod',
		'Dark ambient',
		'2:04',
		'9/9a/Kevin_MacLeod_-_Alien_Spaceship_Atmosphere_(cc0).ogg'
	),
	track('Alien Invasion', 'Rafael Krux', 'Sci-fi', '3:05', '8/8b/Rafael_Krux_-_Alien_Invasion.ogg'),
	track(
		'Trance D Base Dance',
		'Frank Nora',
		'Trance',
		'5:30',
		'b/b2/Frank_Nora_-_Trance_D_Base_Dance.ogg'
	),
	track(
		'Higher Intelligent Probes',
		'Magnetic Myths (Omnicore)',
		'Space ambient',
		'7:22',
		'6/6c/Magnetic_Myths_-_Higher_Intelligent_Probes.wav'
	),
	track(
		'Red Sleaves',
		'Magnetic Myths (Omnicore)',
		'Dance',
		'7:31',
		'f/f7/Magnetic_Myths_-_Red_Sleaves.wav'
	),
	track(
		'Dig Monkey',
		'Magnetic Myths (Omnicore)',
		'Acid jazz house',
		'5:05',
		'0/06/Magnetic_Myths_-_Dig_monkey.wav'
	),
	track(
		'Happy Happy HardPopCoreTastic',
		'Mesostic',
		'Electronic pop',
		'4:33',
		'6/61/Happy_Happy_HardPopCoreTastic.ogg'
	)
];

const chiptune = [
	track(
		'Mechanical Complex',
		'HydroGene',
		'Chiptune',
		'2:58',
		'e/e2/8-bit_Music_for_GameDev_-_04._Mechanical_Complex.opus'
	),
	track(
		'Slay The Evil',
		'HydroGene',
		'Chiptune',
		'1:31',
		'a/aa/8-bit_Music_for_GameDev_-_01._Slay_The_Evil.opus'
	),
	track('Arpeggio Dreamer', 'dolphinana', 'Chiptune', '5:42', 'f/f5/Arpeggio_Dreamer.ogg'),
	track(
		'Perilous Dungeon',
		'HydroGene',
		'Chiptune',
		'2:02',
		'd/dd/8-bit_Music_for_GameDev_-_02._Perilous_Dungeon.opus'
	),
	track('Bitpop', 'Laurel Wreath of Victors', 'Bitpop', '1:28', '5/5c/Bitpop.wav'),
	track(
		'Boss Battle',
		'HydroGene',
		'Chiptune',
		'1:58',
		'c/c2/8-bit_Music_for_GameDev_-_03._Boss_Battle.opus'
	),
	track('4 RNDD!', 'Drozerix', 'Chiptune', '2:02', '8/8d/Drozerix_-_4_RNDD!.flac'),
	track(
		'Last Mission',
		'HydroGene',
		'Chiptune',
		'2:21',
		'b/be/8-bit_Music_for_GameDev_-_05._Last_Mission.opus'
	)
];

function prelude(number: number, key: string, length: string, folder: string) {
	const piece = `Prelude No. ${number} in ${key}`;
	const position = String(number * 2 - 1).padStart(2, '0');
	const file = `Kimiko Ishizaka - Bach - Well-Tempered Clavier, Book 1 - ${position} ${piece}, BWV ${845 + number}.ogg`;
	return track(
		piece,
		'J. S. Bach · Kimiko Ishizaka',
		'Piano',
		length,
		`${folder}/${file.replaceAll(' ', '_')}`
	);
}

const piano = [
	track(
		'Nocturne in B major, Op. 62 No. 1',
		'Chopin · Olga Gurevich',
		'Piano',
		'6:20',
		'1/1a/Frederic_Chopin_-_nocturne_no._1_in_b_major,_op._62.oga'
	),
	track(
		'Nocturne in C minor, Op. 48 No. 1',
		'Chopin · Luke Faulkner',
		'Piano',
		'6:19',
		'e/e7/Chopin_Nocturne_in_C_minor_Op._48_no._1_Luke_Faulkner.ogg'
	),
	track(
		'Pathétique · Adagio cantabile',
		'Beethoven · Paul Pitman',
		'Piano',
		'4:58',
		'6/63/Beethoven,_Sonata_No._8_in_C_Minor_Pathetique,_Op._13_-_II._Adagio_cantabile.ogg'
	),
	prelude(1, 'C major', '2:43', 'b/b6'),
	prelude(2, 'C minor', '1:47', '4/4d'),
	prelude(4, 'C-sharp minor', '2:58', 'f/f9'),
	prelude(8, 'E-flat minor', '3:58', '3/35'),
	prelude(9, 'E major', '1:45', 'b/bc'),
	prelude(12, 'F minor', '2:53', 'f/f3'),
	prelude(14, 'F-sharp minor', '1:05', 'f/fc'),
	prelude(16, 'G minor', '2:14', '1/19'),
	prelude(22, 'B-flat minor', '2:28', '1/16'),
	prelude(24, 'B minor', '2:28', '2/2e')
];

const orchestral = [
	track(
		'The Planets',
		'Gustav Holst · London Symphony Orchestra',
		'Columbia, 1922–23',
		'44:41',
		'5/5f/Holst_-_The_Planets_(Columbia_1922-23).flac',
		PUBLIC_DOMAIN
	),
	track(
		'Italian Symphony · I. Allegro vivace',
		'Mendelssohn · Musopen Symphony Orchestra',
		'Orchestral',
		'7:43',
		"6/67/Mendelssohn,_Symphony_No._4_in_A_Major,_Op._90_'Italian'_-_I._Allegro_vivace.ogg"
	),
	track(
		'Italian Symphony · II. Andante con moto',
		'Mendelssohn · Musopen Symphony Orchestra',
		'Orchestral',
		'5:48',
		"9/9f/Mendelssohn,_Symphony_No._4_in_A_Major,_Op._90_'Italian'_-_II._Andante_con_moto.ogg"
	),
	track(
		'Italian Symphony · III. Con moto moderato',
		'Mendelssohn · Musopen Symphony Orchestra',
		'Orchestral',
		'7:06',
		"3/3f/Mendelssohn,_Symphony_No._4_in_A_Major,_Op._90_'Italian'_-_III._Con_moto_moderato.ogg"
	),
	track(
		'Italian Symphony · IV. Saltarello',
		'Mendelssohn · Musopen Symphony Orchestra',
		'Orchestral',
		'6:08',
		"1/1d/Mendelssohn,_Symphony_No._4_in_A_Major,_Op._90_'Italian'_-_IV._Saltarello_(Presto).ogg"
	),
	track(
		'Symphony No. 1 · First movement',
		'Brahms · Musopen Symphony Orchestra',
		'Orchestral',
		'15:09',
		'a/a7/Brahms,_Symphony_No._1_in_C_Minor,_Op._68_-_I._Un_poco_sostenuto_-_Allegro.ogg'
	)
];

/** The local entries in Webamp.svelte use the game as the artist. Credits come from the MP3 tags. */
function webampTrack(
	title: string,
	artist: string,
	length: string,
	src: string,
	detail = 'Game soundtrack'
) {
	return { title, artist, length, src, detail, source: 'Webamp', href: null, license: null };
}

const webamp = [
	webampTrack(
		'Corneria',
		'Starfox',
		'1:40',
		'/audio/Star Fox Original Soundtrack-09. BGM (CORNERIA).mp3',
		'Hajime Hirasawa · Kisho Yamanaka'
	),
	webampTrack(
		'Battle With Magus',
		'Chrono Trigger',
		'2:51',
		'/audio/Chrono Trigger - Battle with Magus.mp3'
	),
	webampTrack(
		'Aquatic Ambience',
		'Donkey Kong Country',
		'3:23',
		'/audio/Donkey Kong Country 1 - Aquatic Ambience.mp3'
	),
	webampTrack(
		'Stickerbush Symphony',
		'Donkey Kong Country 2',
		'2:23',
		'/audio/DKC2 - Stickerbush Symphony.mp3',
		'David Wise'
	),
	webampTrack(
		'Giygas Final Battle',
		'Earthbound',
		'2:15',
		'/audio/Earthbound - Giygas Final Battle.mp3'
	),
	webampTrack(
		'New Junk City',
		'Earthworm Jim',
		'4:14',
		'/audio/Earthworm Jim - New Junk City.mp3',
		'Mark Miller'
	),
	webampTrack('Big Blue', 'F-Zero', '3:00', '/audio/F-Zero - Big Blue.mp3'),
	webampTrack(
		'Battle on the Big Bridge',
		'Final Fantasy V',
		'2:32',
		'/audio/FF5 - Battle to the Death at the Big Bridge.mp3',
		'Nobuo Uematsu · Yuko Komiyama, Hidenori Miyanaga'
	),
	webampTrack(
		'One Winged Angel',
		'Final Fantasy VII',
		'7:19',
		'/audio/Final Fantasy VII - One Winged Angel.mp3'
	),
	webampTrack(
		'Creative Exercise',
		'Mario Paint',
		'1:52',
		'/audio/Mario Paint - Creative Exercise.mp3'
	),
	webampTrack(
		'Pyre Light',
		'Mechwarrior 2',
		'2:15',
		'/audio/Mechwarrior 2- Pyre Light.mp3',
		'Gregory Alper & Jeehun Hwang'
	),
	webampTrack('Password Screen', 'Megaman X', '2:37', '/audio/Megaman X - Password.mp3'),
	webampTrack(
		'Subwoofer Lullaby',
		'Minecraft',
		'3:27',
		'/audio/03 - Subwoofer Lullaby.mp3',
		'C418'
	),
	webampTrack(
		'Fear of the Heavens',
		'Secret of Mana',
		'1:44',
		"/audio/01 - 天使の怖れ - Fear of the Heavens (Angel's Fear).mp3",
		'菊田裕樹 (Hiroki Kikuta)'
	),
	webampTrack(
		'Chemical Plant Zone',
		'Sonic the Hedgehog 2',
		'2:01',
		'/audio/Sonic the Hedgehog 2 - Chemical Plant Zone - Masato Nakamura.mp3',
		'Masato Nakamura'
	),
	webampTrack(
		'Underwater Theme',
		'Super Mario Brothers',
		'1:01',
		'/audio/Super Mario Brothers - Underwater Theme.mp3',
		'Koji Kondo'
	),
	webampTrack(
		"Beware the Forest's Mushrooms",
		'Super Mario RPG',
		'2:12',
		"/audio/Super Mario RPG - Beware the Forest's Mushrooms.mp3",
		'Yoko Shimomura'
	),
	webampTrack('Brinstar', 'Super Metroid', '4:06', '/audio/Super Metroid - Brinstar.mp3'),
	webampTrack('Overworld', 'The Legend of Zelda', '3:00', '/audio/Legend of Zelda - Overworld.mp3'),
	webampTrack(
		'Windmill Hut',
		'The Legend of Zelda: Ocarina of Time',
		'0:52',
		'/audio/[N64] The Legend of Zelda Ocarina of Time Original Soundtrack-57 Windmill Hut.mp3'
	),
	webampTrack(
		'Foregone Destruction',
		'Unreal Tournament',
		'4:11',
		'/audio/Foregone Destruction.mp3',
		'Michiel van den Bos'
	),
	webampTrack(
		'Athletic Theme',
		"Yoshi's Island",
		'2:11',
		"/audio/Yoshi's Island - Athletic.mp3",
		'Koji Kondo'
	)
];

const bar = BAR_MUSIC.tracks.map((song) => ({
	...song,
	artist: BAR_MUSIC.artist,
	license: {
		label: BAR_MUSIC.license,
		href: 'https://creativecommons.org/licenses/by/4.0/'
	},
	detail: BAR_MUSIC.album,
	source: 'Bandcamp',
	href: BAR_MUSIC.href
}));

export const FLIGHT_MUSIC = [
	...webamp,
	...bar,
	...electronic,
	...chiptune,
	...piano,
	...orchestral
];

export const PLAYLISTS: { name: string; tracks: typeof FLIGHT_MUSIC }[] = [
	{ name: 'All tracks', tracks: FLIGHT_MUSIC },
	{ name: 'Webamp', tracks: webamp },
	{ name: 'Bar', tracks: bar },
	{ name: 'Electronic', tracks: electronic },
	{ name: 'Chiptune', tracks: chiptune },
	{ name: 'Piano', tracks: piano },
	{ name: 'Orchestral', tracks: orchestral }
];
