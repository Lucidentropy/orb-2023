<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { tribesMaps } from '$lib/data/tribes/maps';
	import Icon from 'svelte-awesome';
	import TribesMusic from './TribesMusic.svelte';
	import ReplayScoreboard from './ReplayScoreboard.svelte';
	import {
		faBackwardStep,
		faCaretLeft,
		faCaretRight,
		faChevronLeft,
		faChevronRight,
		faCompress,
		faExpand,
		faFilm,
		faForwardStep,
		faPause,
		faPlay,
		faShuffle,
		faTableList,
		faVideo,
		faVolumeXmark
	} from '@fortawesome/free-solid-svg-icons';
	import ReplayChat from './ReplayChat.svelte';
	import ReplayHud from './ReplayHud.svelte';
	import { chatEndAt, type ReplayMessage } from './replayChat';
	import { createReplayAudio } from './replayAudio';
	import { createReplayScene, loadReplayMap, type BotHud, type FreeCamera, type ReplayKill, type ReplayScene } from './scene';
	import type { TribesMap, TribesReplay } from '$lib/types/tribes';

	let {
		title,
		logo,
		map,
		recording,
		expanded = $bindable(false)
	}: { title: string; logo: string; map: TribesMap; recording?: TribesReplay; expanded?: boolean } = $props();

	const SPEEDS = [0.25, 0.5, 1, 2, 4];
	/** How long before a kill the skip buttons land. */
	const LEAD_MS = 10_000;
	/** How far one nudge steps a paused replay. */
	const NUDGE_MS = 100;

	let canvas: HTMLCanvasElement | undefined = $state();
	let header: HTMLElement | undefined = $state();
	let brand: HTMLHeadingElement | undefined = $state();
	let expandHeight: number | null = $state(null);
	let restHeight = 0;
	let scene: ReplayScene | null = null;
	let sceneShown = $state(false);
	let loadRecording = () => {};
	let spot = $state(0);
	let views = $state.raw<string[]>([]);
	let replay = $state.raw<ReplayScene['replay']>(null);
	let replayTime = 0;
	let botChat = $state.raw<ReplayMessage[] | null>(null);
	let botHud = $state.raw<{ hud: BotHud; heading: number } | null>(null);
	let hudShownAt = 0;
	let shownTime = $state(0);
	let paused = $state(false);
	let speed = $state(1);
	let seekRevision = $state(0);
	let chatEnd = $state(0);
	let chatPlaced = $state(false);
	let hoveredKill = $state<ReplayKill | null>(null);
	let chatTop = $state(8);
	let chatWidth = $state<number | undefined>();
	let muted = $state(true);
	const VOLUMES = [0.35, 0.65, 1];
	const VOLUME_NAMES = ['Soft', 'Medium', 'Loud'];
	let volume = $state(1);
	// Sound comes on with the first expand, unless it has been switched off by hand since.
	let soundChosen = false;
	let autoCam = $state(false);
	let showBoard = $state(false);
	let music = $state<ReturnType<typeof TribesMusic>>();
	let boardShown = false;
	let boardTimer: ReturnType<typeof setTimeout> | undefined;

	/** The scoreboard opens by itself for the first 30 seconds of the first expand. */
	let introducing = $state(false);
	const boardInfo = $derived(
		[
			['Recording', recording?.title],
			['Map', map.name],
			['Mission', recording?.missionType],
			['Played', recording?.date],
			['Recorded by', recording?.recordedBy],
			['Mod', recording?.mod],
			['Length', replay?.length ? clockLabel(replay.length) : undefined]
		].filter((entry): entry is [string, string] => !!entry[1])
	);

	/**
	 * Each expand is a warm-up: Cinematic Cam with the scoreboard up for a minute, then the auto
	 * camera takes over from the host's view.
	 */
	function introduceBoard() {
		boardShown = true;
		autoCam = true;
		clearTimeout(boardTimer);
		selectSpot(0, true);
		if (!replay?.scoreboard) return;
		showBoard = true;
		introducing = true;
		boardTimer = setTimeout(hideBoard, 60_000);
	}

	function hideBoard() {
		clearTimeout(boardTimer);
		showBoard = false;
		if (!introducing) return;
		introducing = false;
		if (autoCam && hostView() >= 0) selectSpot(hostView(), true);
	}

	// The recording's host saw the match with no lag, so the auto camera watches the action through them.
	const hostView = () =>
		views.indexOf(`Follow ${recording?.recordedBy ?? replay?.absent[0]?.player}`);

	function toggleBoard() {
		if (showBoard) hideBoard();
		else showBoard = true;
	}
	let replayAudio: ReturnType<typeof createReplayAudio> | undefined;
	let rainAudio: HTMLAudioElement | undefined;
	let spotAt = -Infinity;
	// Cinematic Cam opens the page and gets a full rotation before the first change.
	let autoViewElapsed = -9000;
	let flying = $state(false);
	let mouseLocked = $state(false);
	let free: FreeCamera | null = null;
	const local = ['localhost', '127.0.0.1', '[::1]'].includes(page.url.hostname);
	let cameraReadout = $state('');

	/** The free camera in the mission's own terms: game x, y, height and a .MIS marker's rotation. */
	function readCamera(cam: FreeCamera, ground: number) {
		const [x, height, y] = [cam.eye[0], cam.eye[1], -cam.eye[2]];
		// A mission's heading looks along (-sin, cos); the free camera's yaw is turned half a circle from it.
		let heading = cam.yaw + Math.PI;
		heading -= Math.round(heading / (2 * Math.PI)) * 2 * Math.PI;
		const deg = (r: number) => ((r * 180) / Math.PI).toFixed(1);
		const n = (v: number) => v.toFixed(2);
		return [
			`x ${n(x)}  y ${n(y)}  height ${n(height)}  (${n(height - ground)} m above ground)`,
			`heading ${deg(heading)}°  pitch ${deg(cam.pitch)}°`,
			`position = "${n(x)} ${n(y)} ${n(height)}"; rotation = "${cam.pitch.toFixed(3)} 0 ${heading.toFixed(3)}";`
		].join('\n');
	}
	const held = new Set<string>();
	let refresh = () => {};

	const length = $derived(replay?.length ?? 0);
	// The view a cut away from a missing player left, to go back to once they reappear.
	let cutFrom: number | null = null;
	// Auto cameras hold a view at least this long, and change it at the latest after the longer.
	const HOLD_MS = 6000;
	const ROTATE_MS = 15_000;
	// Around a kill, from the fight before it to the moment after.
	const ACTION_BEFORE_MS = 15_000;
	const ACTION_AFTER_MS = 4000;
	// The shortest lull between fights that the auto camera cuts away for.
	const QUIET_MS = 5000;

	// The compact header only shows the Cinematic Cam and the map's fixed cameras.
	const fixedView = (index: number) =>
		index === 0 || map.observers.some(([name]) => name === views[index]);

	function stepSpot(by: number) {
		if (!views.length) return;
		let next = spot;
		do next = (next + by + views.length) % views.length;
		while (!expanded && !fixedView(next) && next !== spot);
		selectSpot(next);
	}

	/** The players a view watches: one for a follow view, both for the duel view. */
	function subjectsOf(view: string | undefined) {
		if (!view || !replay) return [];
		if (view.startsWith('Follow ')) return [view.slice(7)];
		return view === 'Duel Cam' ? [...new Set(replay.absent.map(({ player }) => player))] : [];
	}

	const missing = (player: string, time: number) =>
		!!replay?.absent.some((gap) => gap.player === player && time > gap.from && time < gap.to);

	/** Cuts away from a view whose player the recording lost, and back once they return. */
	function followPresence() {
		if (!replay) return;
		if (cutFrom !== null) {
			if (
				subjectsOf(views[cutFrom]).every((player) =>
					[0, 1000, 2000].every((ahead) => !missing(player, replayTime + ahead))
				)
			) {
				const back = cutFrom;
				cutFrom = null;
				selectSpot(back, true);
			}
			return;
		}
		const subjects = subjectsOf(views[spot]);
		if (!subjects.some((player) => missing(player, replayTime))) return;
		const players = [...new Set(replay.absent.map(({ player }) => player))];
		const present = players.find((player) => !missing(player, replayTime));
		const target = present ? views.indexOf(`Follow ${present}`) : 0;
		cutFrom = spot;
		selectSpot(Math.max(0, target), true);
	}

	const nearAction = (time: number) =>
		!!replay?.kills.some(
			(kill) => time > kill.time - ACTION_BEFORE_MS && time < kill.time + ACTION_AFTER_MS
		);

	/**
	 * Whether the auto camera should be on the host: inside a kill's window, or in a quiet stretch
	 * between windows too short (under QUIET_MS) to be worth cutting away for.
	 */
	function onAction(time: number) {
		if (nearAction(time)) return true;
		const kills = replay?.kills ?? [];
		const quietFrom = kills.findLast((k) => k.time + ACTION_AFTER_MS <= time)?.time ?? -Infinity;
		const quietTo = kills.find((k) => k.time - ACTION_BEFORE_MS > time)?.time ?? Infinity;
		return quietTo - ACTION_BEFORE_MS - (quietFrom + ACTION_AFTER_MS) < QUIET_MS;
	}

	/** The host's view through the action; a random base room in the lulls between. */
	function autoCamera(elapsed: number) {
		// Cinematic Cam, the opening view, gets its full hold before the first cut.
		if (spot === 0 && elapsed < HOLD_MS) return;
		const host = hostView();
		if (expanded && host >= 0 && onAction(replayTime)) {
			if (spot !== host) selectSpot(host, true);
			return;
		}
		const rooms = new Set(map.observers.map(([name]) => name));
		const choices = views.flatMap((view, index) =>
			(rooms.has(view) || (!expanded && index === 0)) && index !== spot ? [index] : []
		);
		const inRoom = rooms.has(views[spot]);
		if (!choices.length || (inRoom && elapsed < ROTATE_MS) || (!inRoom && elapsed < HOLD_MS / 3))
			return;
		selectSpot(choices[Math.floor(Math.random() * choices.length)], true);
	}

	function selectSpot(next: number, automatic = false) {
		if (!automatic) {
			cutFrom = null;
			autoCam = false;
		}
		spot = next;
		autoViewElapsed = 0;
		spotAt = matchMedia('(prefers-reduced-motion: reduce)').matches ? -Infinity : performance.now();
		refresh();
	}

	/** The header's height at its width with the screen's proportions, kept within the window. */
	function fullHeight() {
		if (!header) return 0;
		return Math.min((header.clientWidth * screen.height) / screen.width, innerHeight - 24);
	}

	async function selectMap(id: string, select?: HTMLSelectElement) {
		const url = new URL(page.url);
		url.searchParams.set('map', id);
		try {
			await goto(url, { noScroll: true, keepFocus: true });
		} catch {
			if (select) select.value = map.id;
		}
	}

	function stepMap(by: number) {
		const ids = Object.keys(tribesMaps);
		void selectMap(ids[(ids.indexOf(map.id) + by + ids.length) % ids.length]);
	}

	function placeReplayChat() {
		if (!header) return;
		const frame = header.getBoundingClientRect();
		const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
		const width = Math.min(33 * rem, frame.width - 16);
		// A bot match's HUD takes the top corners: health and energy on the left, clock and compass on the right.
		const corners = [...header.querySelectorAll('.hud > *')].map((el) => el.getBoundingClientRect().width);
		const side = botHud && corners.length ? Math.max(...corners) + 16 : 0;
		const centeredWidth = Math.min(width, frame.width - 2 * side);
		const canFitAtTop = centeredWidth >= Math.min(width, 16 * rem);
		chatWidth = canFitAtTop ? centeredWidth : width;
		chatTop = canFitAtTop ? 8 : 8 + 5.5 * rem;
	}

	/** Opens or closes the full view. `quiet` opens it without starting the music or sound. */
	function toggleExpanded(quiet = false) {
		if (!header) return;
		if (expanded) {
			replayAudio?.reset();
			rainAudio?.pause();
			autoViewElapsed = 0;
			expanded = false;
			chatPlaced = false;
			if (!fixedView(spot)) spot = 0;
			if (flying) toggleFlying();
			else refresh();
			expandHeight = restHeight;
			return;
		}
		seek(0);
		expanded = true;
		if (!quiet && !soundChosen && muted) toggleSound();
		else updateRainAudio();
		if (!quiet && !boardShown) music?.start();
		if (recording && !replay) loadRecording();
		else if (!boardShown) introduceBoard();
		restHeight = header.offsetHeight;
		expandHeight = restHeight;
		placeReplayChat();
		refresh();
		// Show the chat once the header has grown.
		setTimeout(() => {
			if (!expanded) return;
			placeReplayChat();
			chatPlaced = true;
		}, 650);
		requestAnimationFrame(() => requestAnimationFrame(() => (expandHeight = fullHeight())));
	}

	function toggleFlying() {
		if (!scene) return;
		flying = !flying;
		free = flying ? scene.camera() : null;
		held.clear();
		if (!flying && document.pointerLockElement) document.exitPointerLock();
		refresh();
	}

	function seek(ms: number) {
		if (!length) return;
		replayAudio?.reset();
		replayTime = Math.min(Math.max(0, ms), length - 1);
		shownTime = replayTime;
		seekRevision++;
		refresh();
	}

	/** Seeks to the lead-in of the next or previous kill on the timeline. */
	function skip(by: 1 | -1) {
		const kills = replay?.kills ?? [];
		const start = (time: number) => Math.max(0, time - LEAD_MS);
		const kill =
			by > 0
				? kills.find(({ time }) => start(time) > replayTime + 500)
				: kills.findLast(({ time }) => start(time) < replayTime - 1500);
		seek(kill ? start(kill.time) : by > 0 ? length - 1 : 0);
		if (!kill || flying) return;
		// Watch the kill from one of the two players in it.
		const people = [kill.victim, kill.killer].filter((name) => name !== null);
		const view = views.indexOf(`Follow ${people[Math.floor(Math.random() * people.length)]}`);
		if (view >= 0) selectSpot(view);
	}

	function togglePlayback() {
		paused = !paused;
		if (paused) replayAudio?.reset();
		refresh();
	}

	function cycleSpeed() {
		speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
		replayAudio?.reset();
	}

	function clockLabel(ms: number) {
		const seconds = Math.floor(ms / 1000);
		return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
	}

	/** Steps the sound from off through soft, medium and loud. */
	function stepVolume() {
		if (!muted && volume === VOLUMES.length - 1) return toggleSound();
		if (!muted) volume++;
		else volume = 0;
		replayAudio?.setVolume(VOLUMES[volume]);
		if (muted) toggleSound();
		else updateRainAudio();
	}

	function updateRainAudio() {
		if (!map.rain && !map.snow) return;
		if (muted || !expanded || document.hidden || scene?.rainSheltered()) {
			rainAudio?.pause();
			return;
		}
		rainAudio ??= new Audio(map.rain ? '/audio/tribes/rain.wav' : '/audio/tribes/snow.wav');
		rainAudio.loop = true;
		rainAudio.volume = 0.35 * VOLUMES[volume];
		if (rainAudio.paused) {
			void rainAudio.play().catch((error) => {
				if (error.name !== 'AbortError' && rainAudio?.paused) muted = true;
			});
		}
	}

	function toggleSound() {
		soundChosen = true;
		if (!muted) {
			muted = true;
			replayAudio?.reset();
			updateRainAudio();
			return;
		}
		if (!replay) {
			muted = false;
			updateRainAudio();
			return;
		}
		if (typeof AudioContext === 'undefined') return;
		replayAudio ??= createReplayAudio(replay);
		replayAudio.setVolume(VOLUMES[volume]);
		muted = false;
		updateRainAudio();
		void replayAudio.enable().catch(() => (muted = true));
	}

	const isControl = (target: EventTarget | null) =>
		target instanceof Element &&
		!!target.closest(
			'button, input, textarea, select, [contenteditable], [data-replay-chat], .replay-bar'
		);

	onMount(() => {
		if (!canvas) return;
		const el = canvas;
		const ctx = el.getContext('2d');
		if (!ctx) return;
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (still) paused = true;
		let sceneClock = 0;
		let frame = 0;
		let visible = true;
		let last = 0;
		let disposed = false;
		if (expanded && header) {
			restHeight = header.offsetHeight;
			expandHeight = fullHeight();
			chatPlaced = true;
		}

		const assets = loadReplayMap(map);
		let sceneRequest = 0;
		let recordingRequested = false;
		const openScene = async (withRecording: boolean) => {
			const request = ++sceneRequest;
			const next = await createReplayScene(map, withRecording ? recording : undefined, assets);
			if (disposed || request !== sceneRequest) return next?.dispose();
			if (withRecording && !next?.replay) recordingRequested = false;
			if (scene && (!next || (withRecording && !next.replay))) {
				next?.dispose();
				return;
			}
			scene?.dispose();
			scene = next;
			sceneShown = !!next;
			views = next?.views ?? [];
			replay = next?.replay ?? null;
			botChat = null;
			if (expanded && replay) {
				if (!soundChosen && muted) toggleSound();
				if (!boardShown) introduceBoard();
			}
			refresh();
		};
		loadRecording = () => {
			if (!recording || recordingRequested) return;
			recordingRequested = true;
			void openScene(true);
		};
		if (expanded && recording) loadRecording();
		else void openScene(false);

		const draw = () => {
			const w = el.clientWidth;
			const h = el.clientHeight;
			ctx.clearRect(0, 0, w, h);
			if (!scene) return;
			if (length) {
				shownTime = Math.floor(replayTime / 250) * 250;
				if (expanded && replay?.chat) chatEnd = chatEndAt(replay.chat, replayTime);
			}
			const hud = expanded ? scene.botHud() : null;
			const now = performance.now();
			if (!hud) botHud = null;
			else if (now - hudShownAt > 100) {
				hudShownAt = now;
				const cam = scene.camera();
				const first = !botHud;
				// A mission heading h looks along (-sin h, cos h); the camera's yaw is half a turn from it.
				botHud = {
					hud,
					heading: (-(cam.yaw + Math.PI) * 180) / Math.PI
				};
				if (first) void tick().then(placeReplayChat);
			}
			const live = expanded ? scene.botChat() : null;
			if (live) {
				botChat = live.messages;
				chatEnd = chatEndAt(live.messages, live.time);
			}
			const wasSheltered = scene.rainSheltered();
			ctx.drawImage(
				scene.draw(sceneClock, w, h, spot, 1, free ?? undefined, replayTime),
				0,
				0,
				w,
				h
			);
			if (wasSheltered !== scene.rainSheltered()) updateRainAudio();
			const black = 1 - (performance.now() - spotAt) / 700;
			if (black > 0) {
				ctx.fillStyle = `rgba(0,0,0,${black})`;
				ctx.fillRect(0, 0, w, h);
			}
			// The fade on the left, behind the logo, goes away as the header expands.
			const grown = restHeight ? (h - restHeight) / Math.max(1, fullHeight() - restHeight) : 0;
			const reach = w * 0.5 * (1 - Math.min(1, Math.max(0, grown)));
			if (reach <= 0) return;
			ctx.save();
			ctx.globalCompositeOperation = 'destination-out';
			const fade = ctx.createLinearGradient(0, 0, reach, 0);
			fade.addColorStop(0, 'rgba(0,0,0,1)');
			fade.addColorStop(1, 'rgba(0,0,0,0)');
			ctx.fillStyle = fade;
			ctx.fillRect(0, 0, reach, h);
			ctx.restore();
		};

		// WASD flies the free camera along the view, Space and C go up and down, Shift goes faster.
		const fly = (dt: number) => {
			if (!free) return;
			const pace = ((held.has('ShiftLeft') || held.has('ShiftRight') ? 80 : 25) * dt) / 1000;
			const ahead = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0);
			const side = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
			const rise = (held.has('Space') ? 1 : 0) - (held.has('KeyC') ? 1 : 0);
			const { yaw, pitch } = free;
			const flat = Math.cos(pitch);
			free.eye[0] += (Math.sin(yaw) * flat * ahead - Math.cos(yaw) * side) * pace;
			free.eye[1] += (Math.sin(pitch) * ahead + rise) * pace;
			free.eye[2] += (Math.cos(yaw) * flat * ahead + Math.sin(yaw) * side) * pace;
		};

		const loop = (now: number) => {
			const dt = last ? Math.min(now - last, 100) : 0;
			last = now;
			fly(dt);
			sceneClock += dt;
			if (!paused && length) replayTime = (replayTime + dt * speed) % length;
			if (!flying) followPresence();
			if (
				!still &&
				!flying &&
				(!expanded || (autoCam && !introducing)) &&
				!document.hidden &&
				views.length > 1 &&
				cutFrom === null
			) {
				autoViewElapsed += dt;
				autoCamera(autoViewElapsed);
			}
			draw();
			if (flying && local && free && scene)
				cameraReadout = readCamera(free, scene.ground(free.eye[0], -free.eye[2]));
			if (expanded && !paused && !muted && !document.hidden && scene)
				replayAudio?.update(replayTime, speed, scene.camera().eye, scene.jetSounds());
			frame = requestAnimationFrame(loop);
		};
		const start = () => {
			cancelAnimationFrame(frame);
			last = 0;
			if (still && !flying && paused) draw();
			else if (visible) frame = requestAnimationFrame(loop);
		};
		refresh = start;

		const resize = () => {
			const dpr = Math.min(devicePixelRatio, 2);
			el.width = el.clientWidth * dpr;
			el.height = el.clientHeight * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			start();
		};

		const host = el.parentElement!;
		let grabTimer: ReturnType<typeof setTimeout> | undefined;
		const next = (e: MouseEvent) => {
			if (isControl(e.target)) return;
			if (!expanded) return stepSpot(1);
			clearTimeout(grabTimer);
			if (document.fullscreenElement) void document.exitFullscreen();
			else void header?.requestFullscreen();
		};
		const noSelect = (e: MouseEvent) => {
			if (e.detail > 1 && !isControl(e.target)) e.preventDefault();
		};
		const grab = (e: MouseEvent) => {
			// Clicking the view steps into the free camera, and clicking again steps back out.
			if (!expanded || isControl(e.target)) return;
			clearTimeout(grabTimer);
			if (e.detail > 1) return;
			// Wait out a double click, which toggles full screen instead.
			grabTimer = setTimeout(() => {
				toggleFlying();
				if (flying) host.requestPointerLock();
			}, 250);
		};
		const locked = () => {
			mouseLocked = document.pointerLockElement === host;
			if (!mouseLocked && flying) toggleFlying();
		};
		const look = (e: MouseEvent) => {
			if (!free || !mouseLocked) return;
			free.yaw -= e.movementX * 0.0025;
			free.pitch = Math.max(-1.5, Math.min(1.5, free.pitch - e.movementY * 0.0025));
		};
		const FLY_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'Space', 'ShiftLeft', 'ShiftRight'];
		const press = (e: KeyboardEvent) => {
			if (!expanded || isControl(e.target)) return;
			if (flying && FLY_KEYS.includes(e.code)) {
				e.preventDefault();
				held.add(e.code);
			} else if (!flying && e.code === 'Space') {
				e.preventDefault();
				togglePlayback();
			} else if (paused && (e.code === 'Comma' || e.code === 'Period')) {
				e.preventDefault();
				seek(replayTime + (e.code === 'Comma' ? -NUDGE_MS : NUDGE_MS));
			} else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
				e.preventDefault();
				skip(e.code === 'ArrowLeft' ? -1 : 1);
			}
		};
		const release = (e: KeyboardEvent) => held.delete(e.code);
		const letGo = () => held.clear();
		const refit = () => {
			if (!expanded) return;
			expandHeight = fullHeight();
			placeReplayChat();
		};
		const visibility = () => {
			if (document.hidden) replayAudio?.reset();
			updateRainAudio();
		};
		host.addEventListener('dblclick', next);
		host.addEventListener('mousedown', noSelect);
		host.addEventListener('click', grab);
		document.addEventListener('pointerlockchange', locked);
		document.addEventListener('mousemove', look);
		document.addEventListener('visibilitychange', visibility);
		window.addEventListener('keydown', press);
		window.addEventListener('keyup', release);
		window.addEventListener('blur', letGo);
		window.addEventListener('resize', refit);

		const ro = new ResizeObserver(resize);
		ro.observe(el);
		const brandObserver = new ResizeObserver(() => {
			if (expanded) placeReplayChat();
		});
		if (brand) brandObserver.observe(brand);
		const io = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			if (visible) start();
			else {
				cancelAnimationFrame(frame);
				replayAudio?.reset();
			}
		});
		io.observe(el);

		// A link to a map opens it full size, without starting the music.
		if (!expanded && page.url.searchParams.has('map')) toggleExpanded(true);

		return () => {
			clearTimeout(grabTimer);
			disposed = true;
			cancelAnimationFrame(frame);
			ro.disconnect();
			brandObserver.disconnect();
			io.disconnect();
			host.removeEventListener('dblclick', next);
			host.removeEventListener('mousedown', noSelect);
			host.removeEventListener('click', grab);
			document.removeEventListener('pointerlockchange', locked);
			document.removeEventListener('mousemove', look);
			document.removeEventListener('visibilitychange', visibility);
			window.removeEventListener('keydown', press);
			window.removeEventListener('keyup', release);
			window.removeEventListener('blur', letGo);
			window.removeEventListener('resize', refit);
			if (document.pointerLockElement === host) document.exitPointerLock();
			refresh = () => {};
			replayAudio?.dispose();
			rainAudio?.pause();
			rainAudio = undefined;
			scene?.dispose();
			scene = null;
		};
	});
</script>

<header
	bind:this={header}
	class="page-header tribes-header relative mb-5 overflow-hidden rounded-md"
	class:expanded
	style:height={expandHeight === null ? undefined : `${expandHeight}px`}
	ontransitionend={(e) => {
		if (e.target === header && e.propertyName === 'height' && !expanded) expandHeight = null;
	}}
>
	<svg class="frame" aria-hidden="true">
		<rect class="trace" rx="6" pathLength="1" />
		<rect class="head" rx="6" pathLength="1" />
	</svg>
	<canvas
		bind:this={canvas}
		class="pointer-events-none absolute inset-0 size-full transition-opacity duration-1000 motion-reduce:transition-none"
		class:opacity-0={!sceneShown}
		aria-hidden="true"
	></canvas>
	<div class="brand relative px-5 py-6 sm:px-6">
		<h1 bind:this={brand}>
			<img class="logo" src={logo} alt={title} />
		</h1>
	</div>
	{#if expanded && chatPlaced && botHud && !replay}
		<ReplayHud hud={botHud.hud} heading={botHud.heading} />
	{/if}
	{#if expanded && chatPlaced && showBoard && replay?.scoreboard}
		<ReplayScoreboard board={replay.scoreboard} time={shownTime} info={boardInfo} />
	{/if}
	{#if expanded && chatPlaced && !showBoard && (replay?.chat ?? (botChat && chatEnd))}
		<ReplayChat
			messages={replay?.chat ?? botChat ?? []}
			end={chatEnd}
			seek={seekRevision}
			top={chatTop}
			width={chatWidth}
		/>
	{/if}
	{#if views.length}
		{#if expanded}
			<div
				class="replay-bar"
				role="group"
				aria-label="Replay controls"
				onpointerdown={(e) => {
					if (showBoard && !(e.target as Element).closest('[data-board]')) hideBoard();
				}}
			>
				{#if replay}
					<div class="track">
						<input
							type="range"
							aria-label="Replay position"
							aria-valuetext={`${clockLabel(shownTime)} of ${clockLabel(length)}`}
							min="0"
							max={length}
							step="250"
							value={shownTime}
							style:--progress={`${(shownTime / length) * 100}%`}
							oninput={(e) => seek(e.currentTarget.valueAsNumber)}
						/>
						{#each replay.kills as kill (kill.time + kill.victim)}
							<button
								class="btn-ghost kill"
								class:suicide={!kill.killer}
								style:left={`${(kill.time / length) * 100}%`}
								aria-label={`${clockLabel(kill.time)} ${kill.message ?? `${kill.victim} down`}`}
								onmouseenter={() => (hoveredKill = kill)}
								onmouseleave={() => (hoveredKill = null)}
								onfocus={() => (hoveredKill = kill)}
								onblur={() => (hoveredKill = null)}
								onclick={() => seek(kill.time - LEAD_MS)}
							></button>
						{/each}
						{#if hoveredKill}
							<div
								class="kill-tip"
								style:--at={`${(hoveredKill.time / length) * 100}%`}
								aria-hidden="true"
							>
								{hoveredKill.message ??
									(hoveredKill.killer
										? `${hoveredKill.killer} killed ${hoveredKill.victim}`
										: `${hoveredKill.victim} died`)}
							</div>
						{/if}
					</div>
				{/if}
				<div class="controls" class:solo={!replay}>
					{#if replay}
						<div class="group">
							<div class="hud-panel transport">
								<button
									class="btn-ghost hud-icon"
									aria-label="Previous kill"
									title="Previous kill"
									onclick={() => skip(-1)}><Icon data={faBackwardStep} /></button
								>
								<button
									class="btn-ghost hud-icon"
									aria-label="Step back"
									title="Step back"
									disabled={!paused}
									onclick={() => seek(replayTime - NUDGE_MS)}><Icon data={faCaretLeft} /></button
								>
								<button
									class="btn-ghost hud-icon play"
									aria-label={paused ? 'Play' : 'Pause'}
									title={paused ? 'Play' : 'Pause'}
									onclick={togglePlayback}><Icon data={paused ? faPlay : faPause} /></button
								>
								<button
									class="btn-ghost hud-icon"
									aria-label="Step forward"
									title="Step forward"
									disabled={!paused}
									onclick={() => seek(replayTime + NUDGE_MS)}><Icon data={faCaretRight} /></button
								>
								<button
									class="btn-ghost hud-icon"
									aria-label="Next kill"
									title="Next kill"
									onclick={() => skip(1)}><Icon data={faForwardStep} /></button
								>
							</div>
							<button
								class="btn-ghost hud-panel hud-text"
								aria-label={`Playback speed ${speed}x`}
								title="Playback speed"
								onclick={cycleSpeed}>{speed}x</button
							>
							<span class="time" aria-hidden="true"
								>{clockLabel(shownTime)}<span class="total"> / {clockLabel(length)}</span></span
							>
						</div>
					{/if}
					<div class="group camera">
						{#if flying}
							<span class="hint">
								{mouseLocked
									? 'WASD move, Space/C up and down, Shift faster, click or Esc to leave'
									: 'Click the view to leave free cam'}
							</span>
						{:else}
							<button
								class="btn-ghost hud-panel hud-icon"
								aria-pressed={autoCam}
								aria-label="Auto camera"
								title="Auto camera"
								onclick={() => {
									autoCam = !autoCam;
									autoViewElapsed = HOLD_MS;
								}}><Icon data={faShuffle} /></button
							>
							<div class="hud-panel camera-pick">
								<button
									class="btn-ghost hud-icon"
									aria-label="Previous camera"
									title="Previous camera"
									onclick={() => stepSpot(-1)}><Icon data={faChevronLeft} /></button
								>
								<span class="camera-icon" aria-hidden="true"><Icon data={faVideo} /></span>
								<select
									class="hud-select"
									aria-label="Camera"
									value={spot}
									onchange={(e) => selectSpot(Number(e.currentTarget.value))}
								>
									{#each views as view, index (view)}
										<option value={index}>{view}</option>
									{/each}
								</select>
								<button
									class="btn-ghost hud-icon"
									aria-label="Next camera"
									title="Next camera"
									onclick={() => stepSpot(1)}><Icon data={faChevronRight} /></button
								>
							</div>
						{/if}
						<button
							class="btn-ghost hud-panel hud-text pointer-coarse:hidden"
							aria-pressed={flying}
							onclick={() => {
								toggleFlying();
								if (flying) canvas?.parentElement?.requestPointerLock();
							}}>{flying ? 'Exit free cam' : 'Free cam'}</button
						>
					</div>
					<div class="group">
						{#if replay?.scoreboard}
							<button
								class="btn-ghost hud-panel hud-icon"
								aria-pressed={showBoard}
								aria-label="Scoreboard"
								data-board
								title="Scoreboard"
								onclick={toggleBoard}><Icon data={faTableList} /></button
							>
						{/if}
						<div class="hud-panel map-pick">
							<button
								class="btn-ghost hud-icon"
								aria-label="Previous map"
								title="Previous map"
								onclick={() => stepMap(-1)}><Icon data={faChevronLeft} /></button
							>
							<select
								class="hud-select"
								aria-label="Map"
								value={map.id}
								onchange={(event) => void selectMap(event.currentTarget.value, event.currentTarget)}
							>
								{#each Object.values(tribesMaps) as entry (entry.id)}
									<option value={entry.id}>{entry.name}</option>
								{/each}
							</select>
							<button
								class="btn-ghost hud-icon"
								aria-label="Next map"
								title="Next map"
								onclick={() => stepMap(1)}><Icon data={faChevronRight} /></button
							>
						</div>
						<button
							class="btn-ghost hud-panel hud-icon"
							aria-label={muted ? 'Sound off' : `Sound ${VOLUME_NAMES[volume].toLowerCase()}`}
							title={muted ? 'Sound off' : VOLUME_NAMES[volume]}
							onclick={stepVolume}
						>
							{#if muted}
								<Icon data={faVolumeXmark} />
							{:else}
								<svg class="volume" viewBox="0 0 24 18" aria-hidden="true">
									<path d="M1 6h4l5-4.5v15L5 12H1z" fill="currentColor" />
									{#each [0, 1, 2] as wave (wave)}
										<path
											d={`M${13.5 + wave * 3.4} ${5.5 - wave * 2}a${4 + wave * 3.4} ${4 + wave * 3.4} 0 0 1 0 ${7 + wave * 4}`}
											fill="none"
											stroke="currentColor"
											stroke-width="1.8"
											stroke-linecap="round"
											opacity={wave <= volume ? 1 : 0.18}
										/>
									{/each}
								</svg>
							{/if}
						</button>
						<button
							class="btn-ghost hud-panel hud-icon"
							aria-expanded="true"
							aria-label="Collapse"
							title="Collapse"
							onclick={() => toggleExpanded()}><Icon data={faCompress} /></button
						>
					</div>
				</div>
				{#if flying && local && cameraReadout}
					<pre class="camera-readout">{cameraReadout}</pre>
				{/if}
			</div>
		{:else}
			<span class="map-name">{map.name}</span>
			<button
				class="btn-ghost expand-text"
				aria-expanded="false"
				aria-label={recording ? 'Watch the replay' : 'Expand'}
				title={recording ? 'Watch the replay' : 'Expand'}
				onclick={() => toggleExpanded()}><Icon data={recording ? faFilm : faExpand} scale={1.25} /></button
			>
		{/if}
	{/if}
	<TribesMusic
		bind:this={music}
		first={map.cdTrack ? map.cdTrack - 2 : 0}
		volume={muted && expanded ? 0 : VOLUMES[volume]}
	/>
</header>

<style>
	@font-face {
		font-family: 'Tribes Replay HUD';
		src: url('/images/tribes/replay/tribes-hud.woff') format('woff');
		font-display: swap;
	}

	.tribes-header {
		--hud-green: #35ff24;
		--hud-gold: #ffd47a;
		--hud-panel: #151922;
		--orb-highlight: #53d1f3;
		--orb-bg-deep: #001626;
		--orb-bg-mid: #00304c;
		transition: height 0.6s cubic-bezier(0.2, 0.7, 0.2, 1);
		background: linear-gradient(90deg, var(--orb-bg-deep), var(--orb-bg-mid));
		box-shadow:
			inset 0 0 24px rgba(0, 0, 0, 0.6),
			0 4px 18px rgba(0, 0, 0, 0.45);
	}

	h1 {
		all: unset;
		display: block;
		filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.85));
	}

	.logo {
		display: block;
		height: clamp(3.2rem, 0.8rem + 7.2vw, 8rem);
		width: auto;
		max-width: 100%;
		object-fit: contain;
		object-position: left;
	}

	/* Expanded, the logo moves to the bottom corner, out of the way of the HUD along the top. */
	.expanded .brand {
		position: absolute;
		left: 0;
		bottom: 4.25rem;
		z-index: 1;
		padding: 0 0.75rem;
		pointer-events: none;
	}

	.expanded .logo {
		height: clamp(2.5rem, 1.5rem + 3vw, 4.5rem);
	}

	.expand-text {
		position: absolute;
		right: 0.5rem;
		bottom: 0.5rem;
		padding: 0.25rem 0.5rem;
		color: rgb(255 255 255 / 48%);
		background: transparent;
		border: 0;
		font-size: 0.875rem;
		transition: color 150ms ease;
	}

	.tribes-header:hover .expand-text,
	.expand-text:focus-visible {
		color: white;
	}

	.map-name {
		position: absolute;
		right: 2.75rem;
		bottom: 0.75rem;
		color: white;
		opacity: 0.55;
		mix-blend-mode: difference;
		font-size: 0.875rem;
		pointer-events: none;
	}

	@media (max-width: 639px) {
		.expand-text {
			display: none;
		}

		.map-name {
			right: 0.75rem;
		}
	}

	.camera-readout {
		margin: 0;
		align-self: flex-end;
		font-family: monospace;
		font-size: 0.75rem;
		line-height: 1.4;
		text-align: right;
		white-space: pre;
		user-select: text;
	}

	/* The replay bar copies the game's HUD panels: dark fill, green rails with corner ticks. */
	.replay-bar {
		position: absolute;
		inset: auto 0 0 0;
		z-index: 2;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		padding: 0.5rem 0.75rem 0.6rem;
		background:
			linear-gradient(var(--hud-green), var(--hud-green)) left top / 100% 1px no-repeat,
			linear-gradient(to top, rgb(0 0 0 / 70%), rgb(21 25 34 / 82%));
		font-family: 'Tribes Replay HUD', monospace;
		font-size: 1rem;
		line-height: 1;
		color: #fff;
	}

	.track {
		position: relative;
		height: 1rem;
	}

	.track input {
		position: absolute;
		inset: 0;
		width: 100%;
		margin: 0;
		appearance: none;
		background: transparent;
		cursor: pointer;
	}

	.track input::-webkit-slider-runnable-track {
		height: 6px;
		background:
			linear-gradient(var(--hud-gold), var(--hud-gold)) left / var(--progress) 100% no-repeat,
			#2a3140;
		border: 1px solid #4b5a4b;
	}

	.track input::-moz-range-track {
		height: 6px;
		background:
			linear-gradient(var(--hud-gold), var(--hud-gold)) left / var(--progress) 100% no-repeat,
			#2a3140;
		border: 1px solid #4b5a4b;
	}

	.track input::-webkit-slider-thumb {
		appearance: none;
		width: 6px;
		height: 16px;
		margin-top: -6px;
		background: var(--hud-green);
		border: 0;
	}

	.track input::-moz-range-thumb {
		width: 6px;
		height: 16px;
		background: var(--hud-green);
		border: 0;
		border-radius: 0;
	}

	.track input:focus-visible {
		outline: 1px solid var(--hud-green);
		outline-offset: 2px;
	}

	.kill {
		position: absolute;
		top: 0;
		width: 3px;
		height: 0.45rem;
		min-height: 0;
		padding: 0;
		transform: translateX(-1px);
		background: #ff4b3a;
		border: 0;
		border-radius: 0;
	}

	.kill.suicide {
		background: #8a93a6;
	}

	.kill:hover,
	.kill:focus-visible {
		height: 0.7rem;
		background: #fff;
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.4rem 1rem;
		/* Room for the voice menu key, which sits over the bottom left corner. */
		padding-left: 2.25rem;
	}

	.group {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	/* With no replay controls, the camera controls sit in the middle. */
	@media (min-width: 900px) {
		.controls.solo {
			display: grid;
			grid-template-columns: 1fr auto 1fr;
		}

		.controls.solo .camera {
			grid-column: 2;
		}

		.controls.solo > .group:last-child {
			justify-self: end;
		}
	}

	.hud-icon,
	.hud-text {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 2rem;
		padding: 0 0.55rem;
		background: transparent;
		border: 0;
		border-radius: 0;
		color: #dfe7f2;
		font: inherit;
		line-height: 1;
		transition:
			color 120ms ease,
			background 120ms ease;
	}

	.transport .hud-icon + .hud-icon {
		border-left: 1px solid rgb(53 255 36 / 12%);
	}

	.hud-icon:hover:not(:disabled),
	.hud-icon:focus-visible,
	.hud-text:hover,
	.hud-text:focus-visible,
	.hud-panel[aria-pressed='true'] {
		color: var(--hud-gold);
		background: rgb(53 255 36 / 8%);
	}

	.hud-icon:disabled {
		color: rgb(223 231 242 / 25%);
		cursor: default;
	}

	.play {
		min-width: 2.75rem;
		color: var(--hud-gold);
		background: rgb(255 212 122 / 8%);
	}

	.hud-text {
		min-width: 3.25rem;
	}

	/* Controls sit in HUD panels: dark fill, faint green edge, green corner ticks. */
	.hud-panel {
		display: flex;
		align-items: stretch;
		height: 2rem;
		background:
			linear-gradient(var(--hud-green), var(--hud-green)) left top / 6px 1px no-repeat,
			linear-gradient(var(--hud-green), var(--hud-green)) left top / 1px 6px no-repeat,
			linear-gradient(var(--hud-green), var(--hud-green)) right bottom / 6px 1px no-repeat,
			linear-gradient(var(--hud-green), var(--hud-green)) right bottom / 1px 6px no-repeat,
			rgb(21 25 34 / 88%);
		border: 1px solid rgb(53 255 36 / 22%);
		border-radius: 2px;
		color: #fff;
	}

	.volume {
		width: 1.25rem;
		height: 1rem;
	}

	.hud-panel.hud-icon,
	.hud-panel.hud-text {
		align-items: center;
	}

	.camera-icon {
		display: inline-flex;
		align-items: center;
		padding-left: 0.35rem;
		color: var(--hud-green);
		opacity: 0.7;
	}

	.hud-select {
		max-width: 13rem;
		padding: 0 0.5rem;
		background: transparent;
		border: 0;
		color: #fff;
		font: inherit;
		cursor: pointer;
	}

	.hud-select option {
		background: var(--hud-panel);
	}

	.map-pick {
		display: inline-flex;
		align-items: center;
	}

	.map-pick .hud-select option {
		font-size: 0.75rem;
	}

	.time,
	.hint {
		padding-inline: 0.4rem;
		color: var(--hud-gold);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.total {
		color: rgb(255 255 255 / 55%);
	}

	.hint {
		color: #fff;
		white-space: normal;
	}

	.kill-tip {
		position: absolute;
		bottom: calc(100% + 0.4rem);
		left: var(--at);
		/* Slides from left-aligned at the start of the bar to right-aligned at its end. */
		transform: translateX(calc(-1 * var(--at)));
		max-width: min(24rem, calc(100vw - 2rem));
		padding: 0.35rem 0.6rem;
		background:
			linear-gradient(var(--hud-green), var(--hud-green)) left top / 5px 1px no-repeat,
			linear-gradient(var(--hud-green), var(--hud-green)) right bottom / 5px 1px no-repeat,
			var(--hud-panel);
		border-inline: 1px solid var(--hud-green);
		color: #fff;
		width: max-content;
		line-height: 1.1;
		pointer-events: none;
	}

	.frame {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		overflow: visible;
	}

	.frame rect {
		width: 100%;
		height: 100%;
		fill: none;
		stroke: var(--orb-highlight);
		stroke-width: 2;
	}

	.frame .trace {
		stroke-opacity: 0.16;
	}

	.frame .head {
		stroke-opacity: 0;
		stroke-width: 3;
		stroke-linecap: round;
	}

	@media (prefers-reduced-motion: no-preference) {
		.frame .trace {
			stroke-dasharray: 1 1;
			animation: frame-draw 0.9s cubic-bezier(0.5, 0, 0.3, 1) 0.1s backwards;
		}

		.frame .head {
			stroke-dasharray: 0.03 0.97;
			animation: frame-head 0.9s cubic-bezier(0.5, 0, 0.3, 1) 0.1s;
		}
	}

	@keyframes frame-draw {
		from {
			stroke-dashoffset: 1;
		}
	}

	@keyframes frame-head {
		from {
			stroke-dashoffset: 0.03;
			stroke-opacity: 0.6;
		}
		to {
			stroke-dashoffset: -0.97;
			stroke-opacity: 0;
		}
	}
</style>
