import { matchingPreset } from '$lib/data/orbitalVelocity/options';
import { VERSION } from '$lib/data/orbitalVelocity/version';
import { browserStorage } from './browserStorage';
import type { FrameStats } from './frameStats';
import { graphics } from './graphics';

const STORAGE_KEY = 'orbital-velocity-session';
const MARK_MS = 5000;
const STILL_OPEN_MS = 12_000;
const MOST_ERRORS = 10;
const ERROR_LENGTH = 400;

const rounded = (value: number) => Math.round(value * 10) / 10;

function describe(value: unknown): string {
	if (value instanceof Error)
		return `${value.message} ${value.stack?.split('\n').slice(0, 4).join(' | ') ?? ''}`;
	if (typeof value === 'string') return value;
	try {
		return JSON.stringify(value) ?? String(value);
	} catch {
		return String(value);
	}
}

export function graphicsCard(gl: WebGL2RenderingContext): Record<string, unknown> {
	const info = gl.getExtension('WEBGL_debug_renderer_info');
	const renderer = String(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
	return {
		renderer,
		vendor: String(gl.getParameter(info?.UNMASKED_VENDOR_WEBGL ?? gl.VENDOR)),
		software: /llvmpipe|softpipe|swiftshader|software|basic render/i.test(renderer),
		version: String(gl.getParameter(gl.VERSION)),
		maxTexture: gl.getParameter(gl.MAX_TEXTURE_SIZE),
		backgroundCompile: !!gl.getExtension('KHR_parallel_shader_compile'),
		lost: gl.isContextLost()
	};
}

export function computer(): Record<string, unknown> {
	const { userAgentData, deviceMemory } = navigator as Navigator & {
		userAgentData?: { brands: { brand: string; version: string }[]; platform: string };
		deviceMemory?: number;
	};
	return {
		browser: navigator.userAgent,
		brands: userAgentData?.brands.map(({ brand, version }) => `${brand} ${version}`) ?? null,
		platform: userAgentData?.platform || navigator.platform,
		cores: navigator.hardwareConcurrency ?? null,
		memoryGb: deviceMemory ?? null,
		screen: [screen.width, screen.height, window.devicePixelRatio || 1],
		touch: matchMedia('(pointer: coarse)').matches
	};
}

export function performanceNow(stats: FrameStats | null): Record<string, unknown> | null {
	const report = stats?.report;
	if (!report) return null;
	const { frames, slowest, canvases, megabytes, scriptMegabytes, scene, connection } = report;
	return {
		fps: frames.fps,
		slowestFps: rounded(frames.low),
		worstMs: rounded(frames.worst),
		scriptMs: rounded(frames.script),
		gpuMs: frames.gpu === null ? null : rounded(frames.gpu),
		slowest: slowest.map(([name, ms]) => [name, rounded(ms)]),
		draws: frames.draws,
		triangles: frames.triangles,
		canvases,
		graphicsMb: Math.round(megabytes),
		scriptMb: scriptMegabytes === null ? null : Math.round(scriptMegabytes),
		pixels: [scene.columns, scene.rows],
		asteroids: scene.asteroids,
		particles: scene.particles,
		latencyMs: connection && Math.round(connection.latency)
	};
}

export function graphicsOptions(untouched: boolean): Record<string, unknown> {
	return {
		preset: matchingPreset(graphics)?.name ?? 'Custom',
		chosen: !untouched,
		...graphics
	};
}

export class SessionLog {
	readonly errors: { secondsIn: number; text: string }[] = [];
	readonly unfinished: Record<string, unknown> | null;
	private marked = -Infinity;
	private phase: unknown = null;
	private consoleError = console.error;

	constructor(private keeps: boolean) {
		this.unfinished = keeps ? this.lastVisit() : null;
		console.error = (...parts: unknown[]) => {
			this.consoleError.apply(console, parts);
			this.add(parts.map(describe).join(' '));
		};
		window.addEventListener('error', this.onError);
		window.addEventListener('unhandledrejection', this.onRejection);
		window.addEventListener('pagehide', this.forget);
	}

	private onError = (event: ErrorEvent) => this.add(describe(event.error ?? event.message));
	private onRejection = (event: PromiseRejectionEvent) => this.add(describe(event.reason));

	add(text: string): void {
		this.errors.push({
			secondsIn: Math.round(performance.now() / 1000),
			text: text.slice(0, ERROR_LENGTH)
		});
		if (this.errors.length > MOST_ERRORS) this.errors.shift();
	}

	mark(now: number, phase: unknown, place: () => Record<string, unknown>): void {
		if (!this.keeps || (now - this.marked < MARK_MS && phase === this.phase)) return;
		this.marked = now;
		this.phase = phase;
		try {
			const visit = { at: Date.now(), version: VERSION, ...place() };
			browserStorage().setItem(STORAGE_KEY, JSON.stringify(visit));
		} catch {
			this.keeps = false;
		}
	}

	private lastVisit(): Record<string, unknown> | null {
		try {
			const visit = JSON.parse(browserStorage().getItem(STORAGE_KEY) ?? 'null');
			if (typeof visit?.at !== 'number' || Date.now() - visit.at < STILL_OPEN_MS) return null;
			return { ...visit, at: new Date(visit.at).toISOString() };
		} catch {
			return null;
		}
	}

	private forget = () => {
		if (!this.keeps) return;
		this.marked = -Infinity;
		try {
			browserStorage().removeItem(STORAGE_KEY);
		} catch {
			this.keeps = false;
		}
	};

	close(): void {
		console.error = this.consoleError;
		window.removeEventListener('error', this.onError);
		window.removeEventListener('unhandledrejection', this.onRejection);
		window.removeEventListener('pagehide', this.forget);
		this.forget();
	}
}
