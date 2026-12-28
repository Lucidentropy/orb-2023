import { BAR_MUSIC } from './barMusic';

const CC0 = {
	label: 'CC0 1.0',
	href: 'https://creativecommons.org/publicdomain/zero/1.0/'
};

const PUBLIC_DOMAIN = {
	label: 'Public domain',
	href: 'https://creativecommons.org/publicdomain/mark/1.0/'
};

const CC_BY = {
	label: 'CC BY 4.0',
	href: 'https://creativecommons.org/licenses/by/4.0/'
};

const fileName = (title: string) =>
	title
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

/** He asks for a credit with the title, his name, incompetech.com and the license. */
const macleod = (title: string, detail: string, length: string, isrc: string, composer = '') => ({
	title,
	artist: composer ? `${composer} · Kevin MacLeod` : 'Kevin MacLeod',
	license: CC_BY,
	detail,
	length,
	source: 'incompetech.com',
	href: `https://incompetech.com/music/royalty-free/index.html?isrc=${isrc}`,
	src: `/audio/kevin-macleod/${fileName(title)}.mp3`
});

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
		src: `/audio/commons/${fileName(title)}.mp3`
	};
}

const dance = [
	track(
		'Trance D Base Dance',
		'Frank Nora',
		'Trance',
		'5:30',
		'b/b2/Frank_Nora_-_Trance_D_Base_Dance.ogg'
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
	),
	macleod('Brain Dance', 'Electronic', '3:35', 'USUAN2300006'),
	macleod('Realizer', 'Disco', '5:10', 'USUAN1900024'),
	macleod('Deep and Dirty', 'Electronic', '7:22', 'USUAN1900021'),
	macleod('Neon Laser Horizon', 'Synth', '2:59', 'USUAN2000023'),
	macleod('Ethernight Club', 'Marimba & synth', '5:06', 'USUAN2100002'),
	macleod('Voxel Revolution', 'Electronic', '2:10', 'USUAN2000025'),
	macleod('Raving Energy', 'Electronic', '4:28', 'USUAN1900013'),
	macleod('Laser Groove', 'Electronic', '2:48', 'USUAN1700017'),
	macleod('Show Your Moves', 'Electronic', '3:35', 'USUAN1100751'),
	macleod('Voltaic', 'Electronic', '3:16', 'USUAN1600056'),
	macleod('Killing Time', 'Electronic', '3:24', 'USUAN1100570'),
	macleod('Newer Wave', 'Synth & drums', '2:55', 'USUAN2000024')
];

const ambient = [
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
		'Higher Intelligent Probes',
		'Magnetic Myths (Omnicore)',
		'Space ambient',
		'7:22',
		'6/6c/Magnetic_Myths_-_Higher_Intelligent_Probes.wav'
	),
	macleod('On Hold for You', 'Sax & electric piano', '3:38', 'USUAN2000019'),
	macleod('Space Jazz', 'Synth jazz', '6:10', 'USUAN2100030'),
	macleod('Equatorial Complex', 'Synth & choir', '4:00', 'USUAN2300008'),
	macleod('Ether Vox', 'Synth & voice', '3:26', 'USUAN2000022'),
	macleod('Airport Lounge', 'Lounge jazz', '5:08', 'USUAN1100806'),
	macleod('Lobby Time', 'Vibraphone lounge', '3:13', 'USUAN1600054'),
	macleod('Windswept', 'Guitar & strings', '3:28', 'USUAN1100757'),
	macleod('Numinous Shine', 'Ambient synth', '4:18', 'USUAN1100129')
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
	),
	macleod('Canon In D For 8 Bit Synths', '8-bit', '3:15', 'USUAN2000017', 'Pachelbel'),
	macleod('Screen Saver', 'Synth', '3:02', 'USUAN1900046'),
	macleod('Bleeping Demo', 'Synth', '3:34', 'USUAN2000021'),
	macleod('Bit Shift', '8-bit', '3:12', 'USUAN1600045'),
	macleod('Bit Quest', '8-bit', '3:12', 'USUAN1500073'),
	macleod('Itty Bitty 8 Bit', '8-bit', '3:14', 'USUAN1100764'),
	macleod('Pixelland', '8-bit Dixieland', '3:54', 'USUAN1500076'),
	macleod('Airship Serenity', '8-bit', '4:00', 'USUAN1600046'),
	macleod('Pixel Peeker Polka', '8-bit polka', '3:22', 'USUAN1100833'),
	macleod('Reformat', '8-bit', '3:39', 'USUAN1500020')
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
	prelude(24, 'B minor', '2:28', '2/2e'),
	macleod('A Very Brady Special', 'Piano', '6:28', 'USUAN1900060'),
	macleod('Valse Gymnopedie', 'Piano & drums', '3:12', 'USUAN2100012', 'Erik Satie'),
	macleod('Maple Leaf Rag', 'Ragtime piano', '2:59', 'USUAN1900058', 'Scott Joplin'),
	macleod('The Entertainer', 'Ragtime piano', '3:13', 'USUAN1900059', 'Scott Joplin'),
	macleod('Gymnopédie No. 3', 'Piano', '2:25', 'USUAN1100785', 'Erik Satie')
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
	),
	macleod('Aquarium', 'Orchestral', '2:24', 'USUAN1900026', 'Saint-Saëns'),
	macleod('Royal Coupling', 'Orchestral', '2:14', 'USUAN1900054'),
	macleod('Danse Macabre', 'Orchestral', '6:46', 'USUAN1100546', 'Saint-Saëns'),
	macleod('Canon in D', 'Strings & harp', '5:56', 'USUAN1100301', 'Pachelbel'),
	macleod(
		'Brandenburg Concerto No. 4 · I. Allegro',
		'Orchestral',
		'7:18',
		'USUAN1100303',
		'J. S. Bach'
	),
	macleod('Thaxted', 'Orchestral', '2:33', 'USUAN1100051', 'Gustav Holst'),
	macleod('Dance of the Sugar Plum Fairy', 'Orchestral', '2:00', 'USUAN1100625', 'Tchaikovsky'),
	macleod('Hall of the Mountain King', 'Orchestral', '2:33', 'USUAN1200072', 'Edvard Grieg'),
	macleod('Sheep May Safely Graze', 'Celesta, harp & marimba', '3:58', 'USUAN1100079', 'J. S. Bach')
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

/** The game's CD, whose first track is the game itself. The files' tags give the songs no other names. */
const tribes = ['2:29', '2:27', '2:40', '2:47', '2:50', '2:42', '2:46', '2:34', '2:42', '2:33'].map(
	(length, i) => ({
		...webampTrack(
			`Track ${i + 2}`,
			'Starsiege: Tribes',
			length,
			`/audio/StarsiegeTribesSoundtrack/Starsiege${i ? i + 1 : ''}.mp3`
		),
		source: 'Tribes'
	})
);

const games = [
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

const bar = [
	...BAR_MUSIC.tracks.map((song) => ({
		...song,
		artist: BAR_MUSIC.artist,
		license: CC_BY,
		detail: BAR_MUSIC.album,
		source: 'Bandcamp',
		href: BAR_MUSIC.href
	})),
	macleod('Night in Venice', 'Sax jazz', '3:38', 'USUAN1900056'),
	macleod('Late Night Radio', 'Electric piano', '4:24', 'USUAN2100003'),
	macleod('Vibing Over Venus', 'Vibraphone jazz', '6:51', 'USUAN2300005'),
	macleod('Study And Relax', 'Sax & piano', '3:43', 'USUAN1900030'),
	macleod('Hard Boiled', 'Piano jazz', '3:01', 'USUAN1700076'),
	macleod('Deuces', 'Organ jazz', '3:11', 'USUAN1700075'),
	macleod('Apero Hour', 'Guitar & organ jazz', '4:43', 'USUAN1700070'),
	macleod('Bossa Antigua', 'Bossa nova', '4:43', 'USUAN1700069'),
	macleod('Backbay Lounge', 'Piano jazz', '4:27', 'USUAN1700068'),
	macleod('Cool Vibes', 'Vibraphone jazz', '3:38', 'USUAN1100863')
];

/** Every track once, station by station. */
export const FLIGHT_MUSIC = [
	...tribes,
	...games,
	...bar,
	...ambient,
	...dance,
	...chiptune,
	...piano,
	...orchestral
];

export interface Station {
	/** What saved options call it. */
	id: string;
	/** An SVG path on a 24 by 24 grid. */
	icon: string;
	name: string;
	/** Where it is on the dial. */
	dial: string;
	/** Where it broadcasts from. */
	from: string;
	/** The port it broadcasts from, by ID. Scan has none. */
	home?: { system: string; port: string };
	/** Its slogan and who hosts it. Scan has neither. */
	slogan?: string;
	host?: string;
	/** What the host says, or what Scan does. */
	about: string;
	tracks: typeof FLIGHT_MUSIC;
}

export const STATIONS: Station[] = [
	{
		id: 'scan',
		icon: 'M2 5h20v14H2zM4 7v10h16V7zM6 9h1.5v3H6zM9 9h1.5v5H9zM12 9h1.5v3H12zM16.5 8H18v8h-1.5zM6 15h8v1H6z',
		name: 'Scan',
		dial: 'All',
		from: 'Every station',
		about:
			'The radio goes up and down the dial and plays whatever it finds, in no particular order. Good for long trips, or for two pilots who can’t agree.',
		tracks: FLIGHT_MUSIC
	},
	{
		id: 'broadside',
		icon: 'M12 2a8 8 0 0 1 8 8c0 2.6-1.2 4.4-3 5.7V20h-2.5v-2.5h-1.5V20h-2v-2.5H9.5V20H7v-4.3C5.2 14.4 4 12.6 4 10a8 8 0 0 1 8-8zM8.5 8.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM15.5 8.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 12.5L10.8 15h2.4z',
		name: 'Broadside',
		dial: '87.5',
		from: 'Redeye Relay, in the Gutter',
		home: { system: 'redeye', port: 'redeye-station-1' },
		slogan: 'All guns, no ads.',
		host: 'Whoever Has the Mic',
		about:
			'You’re locked on to Broadside, coming to you from Redeye Relay until somebody stops us. We play it loud so you can hear it over the shields. Shout-out to the freighter that just left. We’ll be right behind you.',
		tracks: tribes
	},
	{
		id: 'orb-rebel',
		icon: 'M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6zM1 10.8h3.5v2.4H1zM19.5 10.8H23v2.4h-3.5zM12 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z',
		name: 'Orb Rebel Radio',
		dial: '89.5',
		from: 'Washer Relay, in Hallam Reach',
		home: { system: 'washer', port: 'washer-station-1' },
		slogan: 'They told us to turn it off.',
		host: 'Dez',
		about:
			'This is Orb Rebel Radio, live from a relay that was only meant to carry the weather. We have one crate of games from Earth and nobody’s getting it back. Tonight’s big question: was the plumber the good guy? Call in.',
		tracks: games
	},
	{
		id: 'slow-fi',
		icon: 'M3 10h14v1.5h1.5a3.5 3.5 0 0 1 0 7H16.4A5 5 0 0 1 12 21H8a5 5 0 0 1-5-5zM17 13.5v3h1.5a1.5 1.5 0 0 0 0-3zM6 2h2c0 2 1.6 2.4 1.6 4.2 0 .8-.3 1.3-.6 1.8H7c.3-.6.6-1 .6-1.6C7.6 5 6 4.3 6 2zM11 2h2c0 2 1.6 2.4 1.6 4.2 0 .8-.3 1.3-.6 1.8h-2c.3-.6.6-1 .6-1.6C12.6 5 11 4.3 11 2z',
		name: 'Slow-Fi',
		dial: '92.2',
		from: 'Polaris Relay, in the Cordon',
		home: { system: 'polaris', port: 'polaris-relay' },
		slogan: 'Nobody’s in a hurry.',
		host: 'Moss',
		about:
			'You’re on Slow-Fi with Moss, from the back booth at Polaris Relay. No news, no ads, no requests. If you’re in a bar, order something. If you’re in a cockpit, ease off the throttle. The next port will still be there.',
		tracks: bar
	},
	{
		id: 'earth-sounds',
		icon: 'M12 2c3.6 0 6 2.5 6 5.3 1.8.6 3 2 3 3.9 0 2.5-2 4.3-4.6 4.3H13.2V20H19v2H5v-2h5.8v-4.5H7.6C5 15.5 3 13.7 3 11.2c0-1.9 1.2-3.3 3-3.9C6 4.5 8.4 2 12 2z',
		name: 'Earth Sounds',
		dial: '94.0',
		from: 'Albireo Relay, in Farcall Space',
		home: { system: 'holdmusic', port: 'holdmusic-relay' },
		slogan: 'Breathe in. That’s air.',
		host: 'Wren',
		about:
			'Welcome back to Earth Sounds, for anyone who’s never been. Most of us at Albireo Relay haven’t either, so we play what we think it was like. That last one was a forest, or possibly an elevator. Stay with us. Rain is next.',
		tracks: ambient
	},
	{
		id: 'night-shift',
		icon: 'M4 3h11l5 4v2h-5V8h-1v3h-4V8H4zM10 12.5h4V22h-4z',
		name: 'Night Shift',
		dial: '98.6',
		from: 'Hallamgate Relay, in Hallam Reach',
		home: { system: 'hallamgate', port: 'hallamgate-station-2' },
		slogan: 'Eight hours, no slow songs.',
		host: 'Rivet',
		about:
			'It’s Night Shift from Hallamgate Relay, and this one goes out to dock nine, who are behind. We keep the beat and you keep the hulls coming. The day shift has asked us to turn it down, so here’s another one.',
		tracks: dance
	},
	{
		id: 'nostalginator',
		icon: 'M7.5 1L12 5l4.5-4L18 2.5 15 5h7v15H2V5h7L6 2.5zM4 7v11h12V7zM18 8v2h2V8zM18 12v2h2v-2zM6 9h2v2h2v2H8v2H6v-2h2v-2H6zM11 13h3v2h-3z',
		name: 'Nostalginator',
		dial: '101.1',
		from: 'Gull Outpost, in the Far Shoals',
		home: { system: 'gull', port: 'gull-station-1' },
		slogan: 'Now with more beeps.',
		host: 'Pip and Bo',
		about:
			'You’ve switched on the Nostalginator! We built it at Gull Outpost from a dead nav computer and a lunchbox, and it turns electricity into the good old days. We weren’t around for those, so write in and tell us if it’s working.',
		tracks: chiptune
	},
	{
		id: 'npr-ancients',
		icon: 'M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zM5 10h2v1a5 5 0 0 0 10 0v-1h2v1a7 7 0 0 1-6 6.9V21h4v2H7v-2h4v-3.1A7 7 0 0 1 5 11z',
		name: 'NPR Ancients',
		dial: '104.8',
		from: 'Sightseers’ Beacon, on the Border',
		home: { system: 'edge6', port: 'edge6-relay' },
		slogan: 'Supported by listeners like you.',
		host: 'Alder Finch',
		about:
			'From Sightseers’ Beacon, this is NPR Ancients. The NPR is for No Piano Radio, since ours was sold to pay for fuel. This hour, very old recordings of pianos, discussed at length. It’s also pledge week. Twelve more credits gets us a stool.',
		tracks: piano
	},
	{
		id: 'galaxywide',
		icon: 'M12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM12 3c6 0 10 4 10 9h-2.2c0-3.8-3.2-6.8-7.8-6.8-3.3 0-5.6 2-5.6 4.6H4.2C4.2 6 7.4 3 12 3zM12 21C6 21 2 17 2 12h2.2c0 3.8 3.2 6.8 7.8 6.8 3.3 0 5.6-2 5.6-4.6h2.2C19.8 18 16.6 21 12 21z',
		name: 'Galaxywide Radio',
		dial: '107.0',
		from: 'Sheliak Relay, in Farcall Space',
		home: { system: 'echo', port: 'echo-relay' },
		slogan: 'Heard everywhere, eventually.',
		host: 'Marguerite Vane',
		about:
			'Good evening, good morning, and whatever it is where you are. This is Galaxywide Radio from Sheliak Relay, with the great orchestras of Earth. Our signal reaches every system, though some of you are hearing last year’s program.',
		tracks: orchestral
	}
];

/** The one that plays everything, in any order. */
export const SCAN = 0;

/** The one bars put on. */
export const BAR_STATION = STATIONS.findIndex(({ tracks }) => tracks === bar);
