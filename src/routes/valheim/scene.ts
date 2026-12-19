import { afterPaint } from '$lib/client/afterPaint';
import { imagePixels } from '$lib/client/imagePixels';
import { PARTICLE_FS, PARTICLE_VS, particleSettings, type ParticleSystemMeta } from './particles';
import {
	GRADING_GLSL,
	bloomPrefilter,
	gradingUniforms,
	type BloomMeta,
	type GradingMeta
} from './grading';

type Part = {
	index: number;
	indices: number;
	texture: number;
	color: number[];
	emission?: number;
	emissionColor?: number[];
	moss?: number;
	mossParams?: { scale: number; transition: number };
	blend?: 'fog' | 'sky';
};
type Light = {
	type: 'point' | 'spot' | 'directional';
	color: number[];
	intensity: number;
	range: number;
	angle: number;
	innerAngle?: number;
	position: number[];
	direction: number[];
	shadow?: { strength: number; bias: number; normalBias: number };
};
type MenuMeta = {
	layer: number;
	layers: number;
	columns: number;
	filters: number[];
	mipmapped: boolean[];
	extra: Record<'forest' | 'forestDark' | 'moss' | 'dirt', number>;
	terrain: string[];
	models: Record<string, Part[]>;
	instances: Record<string, number[][]>;
	lights: Light[];
	particles: ParticleSystemMeta[];
	camera: { matrix: number[]; fov: number; near: number; far: number };
	bloom: BloomMeta;
	grading: GradingMeta;
	menuScene: { sunFogColor: number[]; fogColor: number[]; ambient: number[]; fogDensity: number };
	sunShafts: {
		position: number[];
		maxRadius: number;
		intensity: number;
		color: number[];
		threshold: number[];
		blurRadius: number;
		iterations: number;
	};
	fogPlaneDepthFade: number;
	skySunDisk: { size: number; exposure: number };
	settings: {
		fog: number[];
		fogEnabled: boolean;
		fogMode: number;
		fogDensity: number;
		fogStart: number;
		fogEnd: number;
		ambientSky: number[];
		ambientEquator: number[];
		ambientGround: number[];
	};
};

const MAX_LIGHTS = 6;
// The game colours grass from a terrain colour map; this is its Black Forest tone.
const TINT: Record<string, number[]> = { clutter_grass: [0.42, 0.52, 0.24] };

const COMMON = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
uniform mat4 uViewProj;
uniform vec3 uEye;
uniform float uTime;
uniform float uFireGlow;
uniform vec3 uFirePos;
uniform sampler2DArray uTex;
`;

// Unity's forward lighting for the scene's lights, then its exponential-squared fog.
const LIGHT = `
uniform int uLightCount;
uniform vec4 uLightPos[${MAX_LIGHTS}];
uniform vec3 uLightColor[${MAX_LIGHTS}];
uniform vec4 uLightDir[${MAX_LIGHTS}];
uniform float uInnerCone[${MAX_LIGHTS}];
uniform vec3 uAmbientSky;
uniform vec3 uAmbientEquator;
uniform vec3 uAmbientGround;
uniform vec3 uFog;
uniform vec3 uSunFog;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uFogDensity;
uniform int uFogMode;
uniform vec2 uFogRange;
uniform highp sampler2DShadow uSunDepth;
uniform mat4 uSunViewProj;
uniform vec3 uShadowSettings;
vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }
// A 3x3 filter of hardware-filtered lookups, folded into four by sampling between texels.
float sunVisibility(vec3 n, vec3 world) {
	vec3 uv = (uSunViewProj * vec4(world + n * uShadowSettings.y, 1.0)).xyz * 0.5 + 0.5;
	if (any(lessThan(uv, vec3(0.0))) || any(greaterThan(uv, vec3(1.0)))) return 1.0;
	vec2 texel = uv.xy / uShadowSettings.z - 0.5;
	vec2 f = fract(texel);
	vec2 base = floor(texel) + 0.5;
	vec2 w0 = 2.0 - f, w1 = 1.0 + f;
	vec2 p0 = (base - 1.0 + 1.0 / w0) * uShadowSettings.z;
	vec2 p1 = (base + 1.0 + f / w1) * uShadowSettings.z;
	float visibility = w0.x * w0.y * textureLod(uSunDepth, vec3(p0, uv.z), 0.0)
		+ w1.x * w0.y * textureLod(uSunDepth, vec3(p1.x, p0.y, uv.z), 0.0)
		+ w0.x * w1.y * textureLod(uSunDepth, vec3(p0.x, p1.y, uv.z), 0.0)
		+ w1.x * w1.y * textureLod(uSunDepth, vec3(p1, uv.z), 0.0);
	return mix(1.0, visibility / 9.0, uShadowSettings.x);
}
vec3 localLights(vec3 n, vec3 world) {
	vec3 sum = vec3(0.0);
	for (int i = 0; i < ${MAX_LIGHTS}; i++) {
		if (i >= uLightCount) break;
		vec3 to = uLightPos[i].xyz - world;
		float d = length(to);
		float r = d / uLightPos[i].w;
		if (r >= 1.0) continue;
		vec3 l = to / max(d, 0.001);
		float atten = 1.0 - r * r;
		atten = atten * atten / (1.0 + 25.0 * r * r);
		if (uLightDir[i].w > 0.0) {
			float cosAngle = dot(-l, uLightDir[i].xyz);
			float outer = uLightDir[i].w;
			float inner = uInnerCone[i];
			atten *= inner > outer ? smoothstep(outer, inner, cosAngle) : step(outer, cosAngle);
		}
		sum += uLightColor[i] * atten * (max(dot(n, l), 0.0) * 0.85 + 0.15);
	}
	return sum;
}
vec3 lights(vec3 n, vec3 world) {
	float facing = dot(n, uSunDir);
	vec3 sum = localLights(n, world);
	if (facing > 0.0) sum += uSunColor * facing * sunVisibility(n, world);
	return sum;
}
// Valheim's fog (from its compiled shaders): MenuScene's sun fog colour when looking toward
// the sun, its fog colour away from it.
vec3 fogColorAt(vec3 world) {
	float toSun = clamp(dot(normalize(world - uEye), uSunDir), 0.0, 1.0);
	return mix(uFog, uSunFog, toSun);
}
vec4 finish(vec3 c) { return vec4(c, 1.0); }
`;

const SHADE = `
vec3 shade(vec3 albedo, vec3 n, vec3 world, vec3 emission) {
	vec3 ambient = n.y > 0.0
		? mix(uAmbientEquator, uAmbientSky, n.y)
		: mix(uAmbientEquator, uAmbientGround, -n.y);
	vec3 c = toLinear(albedo) * (toLinear(ambient) + lights(n, world)) + emission;
	// Unity's built-in fog uses clip-space depth on OpenGL.
	float depth = max((2.0 * gl_FragCoord.z - 1.0) / gl_FragCoord.w, 0.0);
	float opticalDepth = depth * uFogDensity;
	float visibility = 1.0;
	if (uFogMode == 1) {
		visibility = clamp((uFogRange.y - depth) / (uFogRange.y - uFogRange.x), 0.0, 1.0);
	} else if (uFogMode == 2) {
		visibility = exp(-opticalDepth);
	} else if (uFogMode == 3) {
		visibility = exp(-opticalDepth * opticalDepth);
	}
	return mix(fogColorAt(world), c, visibility);
}
`;

const MODEL_VS = `${COMMON}
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;
layout(location = 3) in mat4 aModel;
uniform float uSway;
invariant gl_Position;
out vec3 vWorld;
out vec3 vNormal;
out vec2 vUv;
void main() {
	vec4 world = aModel * vec4(aPos, 1.0);
	// A steady breeze: plants lean with the wind and rock on a slow wave, more toward their tips.
	// Each plant has its own phase; grass rocks faster than trees.
	vec3 base = aModel[3].xyz;
	float bend = pow(max(aPos.y, 0.0), 1.5) * uSway;
	float phase = dot(base.xz, vec2(0.37, 0.23));
	float speed = uSway > 0.01 ? 1.8 : 0.6;
	float wave = 0.55 + 0.45 * sin(uTime * speed + phase);
	// MenuScene.m_windDir (0, 0, 1); x is mirrored, z is unchanged.
	vec2 wind = vec2(0.0, 1.0);
	world.xz += wind * bend * wave;
	vWorld = world.xyz;
	vNormal = mat3(aModel) * aNormal;
	vUv = aUv;
	gl_Position = uViewProj * world;
}`;

const MODEL_FS = `${COMMON}
${LIGHT}
${SHADE}
in vec3 vWorld;
in vec3 vNormal;
in vec2 vUv;
uniform float uLayer;
uniform vec3 uColor;
uniform float uEmissionLayer;
uniform vec3 uEmission;
uniform vec4 uGround;
uniform float uMoss;
uniform sampler2DArray uMossTex;
uniform vec2 uMossParams;
uniform int uMode;
uniform highp sampler2D uSceneDepth;
uniform int uDepthScale;
uniform vec2 uClipPlanes;
uniform float uFogDepthFade;
uniform float uFogAlpha;
out vec4 outColor;
float eyeDepth(float depth) {
	float near = uClipPlanes.x, far = uClipPlanes.y;
	return near * far / mix(far, near, depth);
}
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5);
	float b = fract(sin(dot(i + vec2(1, 0), vec2(127.1, 311.7))) * 43758.5);
	float c = fract(sin(dot(i + vec2(0, 1), vec2(127.1, 311.7))) * 43758.5);
	float d = fract(sin(dot(i + vec2(1, 1), vec2(127.1, 311.7))) * 43758.5);
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
void main() {
	vec4 tex;
	if (uGround.x < 0.0) {
		tex = texture(uTex, vec3(vUv, uLayer));
	} else {
		vec2 uv = vWorld.xz / 5.0;
		vec3 forest = texture(uTex, vec3(uv, uGround.x)).rgb;
		vec3 dark = texture(uTex, vec3(uv * 0.8, uGround.y)).rgb;
		vec3 moss = texture(uTex, vec3(uv * 0.7, uGround.z)).rgb;
		vec3 dirt = texture(uTex, vec3(uv * 1.3, uGround.w)).rgb;
		float n1 = noise(vWorld.xz / 9.0), n2 = noise(vWorld.xz / 6.0 + 7.0);
		vec3 c = mix(dark, forest, smoothstep(0.3, 0.7, n1));
		c = mix(c, moss, smoothstep(0.55, 0.85, n2) * 0.8);
		c = mix(c, dirt, smoothstep(4.0, 1.5, length(vWorld.xz - uFirePos.xz)));
		tex = vec4(c, 1.0);
	}
	vec3 n = normalize(vNormal);
	if (!gl_FrontFacing) n = -n;
	if (uMode == 2) {
		outColor = vec4(tex.rgb * uColor * vec3(0.75, 0.8, 0.95), tex.a);
		return;
	}
	if (uMode == 1) {
		// Custom/LitParticles on the fog planes: _Color times the dust texture, its alpha from the
		// texture, faded near the camera (0 to 2 m) and against geometry behind it.
		vec3 haze = shade(uColor * tex.rgb, n, vWorld, vec3(0.0));
		float fade = clamp(length(vWorld - uEye) / 2.0, 0.0, 1.0);
		float background = texelFetch(uSceneDepth, ivec2(gl_FragCoord.xy) * uDepthScale, 0).r;
		float separation = eyeDepth(background) - 1.0 / gl_FragCoord.w;
		float soft = clamp(separation / uFogDepthFade, 0.0, 1.0);
		outColor = vec4(finish(haze).rgb, tex.a * uFogAlpha * fade * soft);
		return;
	}
	if (uMoss >= 0.0) {
		// Valheim's rock shader keeps the painted rock on its own UVs and lays world-mapped moss
		// over upward faces, with a broken edge.
		vec3 rock = tex.rgb;
		// The material's _MossTex tiling (x) sets the moss scale and _MossTransition (y) how far
		// down the sides it reaches. The moss is sampled smoothly so its pixel art doesn't speckle.
		vec3 moss = texture(uMossTex, vec3(vWorld.xz * uMossParams.x / 16.0, uMoss)).rgb;
		float edge = noise(vWorld.xz * 1.3) * 0.12;
		float lo = 0.95 - uMossParams.y;
		float cover = smoothstep(lo, lo + 0.15, n.y + edge);
		tex = vec4(mix(rock, moss, cover), 1.0);
	}
	vec3 emission = vec3(0.0);
	if (uEmissionLayer >= 0.0)
		emission = toLinear(texture(uTex, vec3(vUv, uEmissionLayer)).rgb) * uEmission * uFireGlow;
	outColor = finish(shade(tex.rgb * uColor, n, vWorld, emission));
}`;

const SHADOW_FS = `${COMMON}
in vec2 vUv;
uniform float uLayer;
void main() {
	if (uLayer >= 0.0 && texture(uTex, vec3(vUv, uLayer)).a < 0.45) discard;
}`;

// Lays down the camera's depth first, so the lit pass shades each visible pixel only once.
const DEPTH_FS = `${COMMON}
in vec3 vWorld;
in vec2 vUv;
uniform float uLayer;
uniform float uFade;
void main() {
	if (uLayer < 0.0) return;
	float cut = 0.45;
	if (uFade > 0.0) cut = mix(0.45, 1.01, smoothstep(uFade * 0.6, uFade, length(vWorld - uEye)));
	if (texture(uTex, vec3(vUv, uLayer)).a < cut) discard;
}`;

// Blends the half-size mist over the scene, favouring texels at the pixel's own depth so it
// doesn't bleed across edges. Alpha holds how much of the scene still shows through.
const MIST_FS = `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform highp sampler2D uSceneDepth;
uniform vec2 uClipPlanes;
out vec4 outColor;
float eyeDepth(ivec2 p) {
	float near = uClipPlanes.x, far = uClipPlanes.y;
	return near * far / mix(far, near, texelFetch(uSceneDepth, p, 0).r);
}
void main() {
	ivec2 size = textureSize(uSrc, 0);
	float depth = eyeDepth(ivec2(gl_FragCoord.xy));
	vec2 p = gl_FragCoord.xy * 0.5 - 0.5;
	vec2 f = fract(p);
	vec4 sum = vec4(0.0);
	float total = 0.0;
	for (int i = 0; i < 4; i++) {
		ivec2 o = ivec2(i & 1, i >> 1);
		ivec2 t = clamp(ivec2(floor(p)) + o, ivec2(0), size - 1);
		vec2 b = mix(1.0 - f, f, vec2(o));
		float w = (b.x * b.y + 1e-3) / (0.02 + abs(depth - eyeDepth(t * 2)) / depth);
		sum += texelFetch(uSrc, t, 0) * w;
		total += w;
	}
	outColor = sum / total;
}`;

const FULL_VS = `#version 300 es
in vec2 aCorner;
out vec2 vUv;
void main() {
	vUv = aCorner * 0.5 + 0.5;
	gl_Position = vec4(aCorner, 0.9999, 1.0);
}`;

// Sky behind the trees: dusk blue overhead, the low sun's glow toward the horizon.
const SKY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform mat3 uCameraToWorld;
uniform vec2 uHalfFrustum;
uniform vec3 uSun;
uniform vec3 uSunDiskColor;
uniform float uSunDiskSize;
uniform vec3 uFog;
uniform vec3 uSunFog;
uniform vec3 uSunDir;
uniform float uFlatLight;
out vec4 outColor;
void main() {
	vec2 ndc = vUv * 2.0 - 1.0;
	vec3 dir = normalize(uCameraToWorld * vec3(ndc * uHalfFrustum, -1.0));
	float up = clamp(dir.y, 0.0, 1.0);
	// Hand-painted: golden light on the left of the view, forest-blue haze on the right.
	float side = smoothstep(-0.9, 0.7, ndc.x);
	vec3 horizon = mix(vec3(1.0, 0.66, 0.34), vec3(0.22, 0.42, 0.52), side);
	vec3 zenith = mix(vec3(0.45, 0.42, 0.4), vec3(0.08, 0.2, 0.36), side);
	vec3 sky = mix(horizon, zenith, pow(up, 0.6));
	float s = max(dot(dir, uSun), 0.0);
	sky += vec3(1.0, 0.55, 0.25) * pow(s, 6.0) * 0.6;
	float sunDistance = length(dir - uSun);
	float edgeWidth = max(fwidth(sunDistance), 0.0001);
	float disk = 1.0 - smoothstep(uSunDiskSize - edgeWidth, uSunDiskSize + edgeWidth, sunDistance);
	sky += uSunDiskColor * disk;
	outColor = vec4(pow(sky / (sky + 0.6) * 1.6, vec3(2.2)), 1.0);
}`;

const BRIGHT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
uniform float uThreshold;
uniform vec3 uKnee;
out vec4 outColor;
// Post-processing v1's bloom prefilter: a soft-knee threshold on the brightest channel.
void main() {
	vec3 c = texture(uSrc, vUv).rgb;
	float br = max(c.r, max(c.g, c.b));
	float rq = clamp(br - uKnee.x, 0.0, uKnee.y);
	rq = uKnee.z * rq * rq;
	outColor = vec4(c * max(rq, br - uThreshold) / max(br, 1e-5), 1.0);
}`;

const BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uStep;
out vec4 outColor;
void main() {
	vec3 c = texture(uSrc, vUv).rgb * 0.227;
	c += (texture(uSrc, vUv + uStep * 1.385).rgb + texture(uSrc, vUv - uStep * 1.385).rgb) * 0.316;
	c += (texture(uSrc, vUv + uStep * 3.231).rgb + texture(uSrc, vUv - uStep * 3.231).rgb) * 0.07;
	outColor = vec4(c, 1.0);
}`;

const SHAFT_MASK_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
uniform highp sampler2D uSceneDepth;
uniform vec2 uSunUv;
uniform float uRadius;
uniform vec3 uThreshold;
out vec4 outColor;
void main() {
	float sky = step(1.0, texture(uSceneDepth, vUv).r);
	float radius = max(uRadius - distance(vUv, uSunUv), 0.0);
	vec2 edge = step(fwidth(vUv), min(vUv, 1.0 - vUv));
	vec3 highlights = max(texture(uSrc, vUv).rgb - uThreshold, vec3(0.0));
	outColor = vec4(vec3(sky * radius * edge.x * edge.y * dot(highlights, vec3(1.0))), 1.0);
}`;

const SHAFT_BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
uniform vec2 uSunUv;
uniform float uBlurStep;
out vec4 outColor;
void main() {
	vec2 stride = (uSunUv - vUv) * uBlurStep;
	float mask = 0.0;
	for (int i = 0; i < 6; i++) {
		mask += texture(uSrc, vUv + float(i) * stride).r;
	}
	outColor = vec4(vec3(mask / 6.0), 1.0);
}`;

const COMPOSITE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
uniform sampler2D uBloom;
uniform float uBloomStrength;
uniform sampler2D uShafts;
uniform vec3 uShaftColor;
uniform bool uGrade;
out vec4 outColor;
${GRADING_GLSL}
void main() {
	vec3 c = texture(uSrc, vUv).rgb;
	vec3 shafts = clamp(texture(uShafts, vUv).r * uShaftColor, 0.0, 1.0);
	c = 1.0 - (1.0 - c) * (1.0 - shafts);
	c += texture(uBloom, vUv).rgb * uBloomStrength;
	if (uGrade) c = grade(c);
	outColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

// Hand-tuned against an in-game screenshot: the game's own distance fog read far heavier here,
// and the foreground too dark to make out.
const FOG_SCALE = 0.4;
const AMBIENT_SCALE = 1.8;
const SUN_SCALE = 1.6;

function normalize(v: number[]) {
	const l = Math.hypot(v[0], v[1], v[2]) || 1;
	return [v[0] / l, v[1] / l, v[2] / l];
}

function hash(x: number, z: number) {
	const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
	return s - Math.floor(s);
}

function perspective(fov: number, aspect: number, near: number, far: number) {
	const f = 1 / Math.tan(fov / 2);
	const nf = 1 / (near - far);
	return [
		f / aspect,
		0,
		0,
		0,
		0,
		f,
		0,
		0,
		0,
		0,
		(far + near) * nf,
		-1,
		0,
		0,
		2 * far * near * nf,
		0
	];
}

function menuView(camera: number[], eye: number[]) {
	// Exported Unity camera looks along +Z. OpenGL's camera looks along -Z.
	const x = camera.slice(0, 3).map((v) => -v);
	const y = camera.slice(4, 7);
	const z = camera.slice(8, 11).map((v) => -v);
	const dot = (a: number[]) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2];
	return [
		x[0],
		y[0],
		z[0],
		0,
		x[1],
		y[1],
		z[1],
		0,
		x[2],
		y[2],
		z[2],
		0,
		-dot(x),
		-dot(y),
		-dot(z),
		1
	];
}

function multiply(a: number[], b: number[]) {
	const out = new Array(16).fill(0);
	for (let c = 0; c < 4; c++)
		for (let r = 0; r < 4; r++)
			for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
	return out;
}

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
	const p = gl.createProgram()!;
	for (const [type, src] of [
		[gl.VERTEX_SHADER, vs],
		[gl.FRAGMENT_SHADER, fs]
	] as const) {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? '');
		gl.attachShader(p, s);
	}
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? '');
	return p;
}

function buffer(
	gl: WebGL2RenderingContext,
	p: WebGLProgram,
	data: Float32Array,
	layout: [string, number][],
	divisor = 0
) {
	const b = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, b);
	gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
	const stride = layout.reduce((n, [, size]) => n + size, 0) * 4;
	let offset = 0;
	for (const [name, size] of layout) {
		const loc = gl.getAttribLocation(p, name);
		if (loc >= 0) {
			gl.enableVertexAttribArray(loc);
			gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
			gl.vertexAttribDivisor(loc, divisor);
		}
		offset += size * 4;
	}
}

async function loadMeta() {
	const res = await fetch('/data/valheim/menu.bin?v=10', { signal: AbortSignal.timeout(20000) });
	if (!res.ok) throw new Error(`menu.bin ${res.status}`);
	const buf = await res.arrayBuffer();
	const len = new DataView(buf).getUint32(0, true);
	const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))) as MenuMeta;
	const start = 4 + len;
	const indexCount = Object.values(meta.models)
		.flat()
		.reduce((n, p) => Math.max(n, p.index + p.indices), 0);
	const vertexBytes = buf.byteLength - start - indexCount * 4;
	return {
		meta,
		vertices: new Float32Array(buf, start, vertexBytes / 4),
		indices: new Uint32Array(buf, start + vertexBytes, indexCount)
	};
}

function loadImage(src: string) {
	return new Promise<HTMLImageElement>((resolve, reject) => {
		const img = new Image();
		img.onload = () => resolve(img);
		img.onerror = () => reject(new Error(src));
		img.src = src;
	});
}

export type ValheimScene = {
	render(time: number): void;
	resize(width: number, height: number, samples: number): void;
	dispose(): void;
};

/** Draws Valheim's start-screen scene from the game's own camera, lights and fog. */
export async function createValheimScene(canvas: HTMLCanvasElement): Promise<ValheimScene | null> {
	await afterPaint();
	if (!canvas.isConnected) return null;
	const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
	if (!gl) return null;

	const [{ meta, vertices, indices }, sheet] = await Promise.all([
		loadMeta(),
		loadImage('/images/valheim/menu-textures.png?v=10')
	]);
	await afterPaint();
	if (gl.isContextLost()) return null;

	const tex = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
	gl.texStorage3D(
		gl.TEXTURE_2D_ARRAY,
		Math.log2(meta.layer) + 1,
		gl.RGBA8,
		meta.layer,
		meta.layer,
		meta.layers
	);
	const pixels = imagePixels(sheet);
	gl.pixelStorei(gl.UNPACK_ROW_LENGTH, sheet.width);
	gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, sheet.height);
	for (let i = 0; i < meta.layers; i++) {
		gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, (i % meta.columns) * meta.layer);
		gl.pixelStorei(gl.UNPACK_SKIP_ROWS, Math.floor(i / meta.columns) * meta.layer);
		gl.texSubImage3D(
			gl.TEXTURE_2D_ARRAY,
			0,
			0,
			0,
			i,
			meta.layer,
			meta.layer,
			1,
			gl.RGBA,
			gl.UNSIGNED_BYTE,
			pixels
		);
	}
	gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
	gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 0);
	gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
	gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
	gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
	gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
	// Unity's Point filter mode, which nearly all of the scene's textures use, and its Bilinear.
	const pointSampler = gl.createSampler()!;
	gl.samplerParameteri(pointSampler, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
	gl.samplerParameteri(pointSampler, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST);
	const linearSampler = gl.createSampler()!;
	gl.samplerParameteri(linearSampler, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.samplerParameteri(linearSampler, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
	const sampleLayer = (layer: number) =>
		gl.bindSampler(0, meta.filters[layer] === 0 ? pointSampler : linearSampler);

	await afterPaint();
	if (gl.isContextLost()) return null;
	const models = program(gl, MODEL_VS, MODEL_FS);
	const shadowProgram = program(gl, MODEL_VS, SHADOW_FS);
	const depthProgram = program(gl, MODEL_VS, DEPTH_FS);
	const particles = program(gl, PARTICLE_VS(COMMON, LIGHT), PARTICLE_FS(COMMON, LIGHT));
	const sky = program(gl, FULL_VS, SKY_FS);
	const bright = program(gl, FULL_VS, BRIGHT_FS);
	const blur = program(gl, FULL_VS, BLUR_FS);
	const composite = program(gl, FULL_VS, COMPOSITE_FS);
	const shaftMask = program(gl, FULL_VS, SHAFT_MASK_FS);
	const shaftBlur = program(gl, FULL_VS, SHAFT_BLUR_FS);
	const mistBlend = program(gl, FULL_VS, MIST_FS);

	const uniforms = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
	const u = (p: WebGLProgram, name: string) => {
		let m = uniforms.get(p);
		if (!m) uniforms.set(p, (m = new Map()));
		if (!m.has(name)) m.set(name, gl.getUniformLocation(p, name));
		return m.get(name)!;
	};

	const modelVbo = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, modelVbo);
	gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
	const modelIbo = gl.createBuffer();

	const groups = Object.entries(meta.instances).map(([model, list]) => {
		const vao = gl.createVertexArray()!;
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, modelVbo);
		let offset = 0;
		for (const [name, size] of [
			['aPos', 3],
			['aNormal', 3],
			['aUv', 2]
		] as const) {
			const loc = gl.getAttribLocation(models, name);
			gl.enableVertexAttribArray(loc);
			gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 32, offset);
			offset += size * 4;
		}
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list.flat()), gl.STATIC_DRAW);
		const loc = gl.getAttribLocation(models, 'aModel');
		for (let i = 0; i < 4; i++) {
			gl.enableVertexAttribArray(loc + i);
			gl.vertexAttribPointer(loc + i, 4, gl.FLOAT, false, 64, i * 16);
			gl.vertexAttribDivisor(loc + i, 1);
		}
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, modelIbo);
		return { model, vao, count: list.length };
	});
	gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

	const fire =
		meta.lights.find((l) => l.type === 'point' && l.color[1] > 0.5 && l.color[1] < 0.6) ??
		meta.lights[0];
	const firePos = fire.position;
	const linear = (color: number[], scale = 1) => color.map((c) => Math.pow(c, 2.2) * scale);
	const lightList = meta.lights.filter((l) => l.type !== 'directional').slice(0, MAX_LIGHTS);
	const lightPos = new Float32Array(MAX_LIGHTS * 4);
	const lightColor = new Float32Array(MAX_LIGHTS * 3);
	const lightDir = new Float32Array(MAX_LIGHTS * 4);
	const innerCone = new Float32Array(MAX_LIGHTS);
	lightList.forEach((l, i) => {
		lightPos.set([...l.position, l.range], i * 4);
		const cone = l.type === 'spot' ? Math.cos(((l.angle / 2) * Math.PI) / 180) : 0;
		lightDir.set([...normalize(l.direction), cone], i * 4);
		if (l.innerAngle !== undefined) {
			innerCone[i] = Math.cos((l.innerAngle * Math.PI) / 360);
		}
	});

	const card = (cells: number) => {
		const quad = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
		const out: number[] = [];
		for (let y = 0; y < cells; y++)
			for (let x = 0; x < cells; x++)
				quad.forEach((v, i) => out.push((v + (i % 2 ? y : x)) / cells - 0.5));
		return new Float32Array(out);
	};
	const particleSystems = meta.particles.map((system) => {
		const settings = particleSettings(system);
		const vao = gl.createVertexArray()!;
		gl.bindVertexArray(vao);
		// Specks too small for the half-size mist buffer are drawn with the scene instead.
		const speck = settings.size[1] < 0.1;
		// Lit cards are lit per vertex, so large ones are split up to keep the firelight's shape.
		const corners = card(settings.material === 1 && !speck ? 6 : 1);
		buffer(gl, particles, corners, [['aCorner', 2]]);
		const seeds = new Float32Array(settings.slots * 4);
		for (let i = 0; i < settings.slots; i++)
			seeds.set([i, hash(i, 11), hash(i, 12), hash(i, 13)], i * 4);
		buffer(gl, particles, seeds, [['aSeed', 4]], 1);
		return { settings, vao, speck, vertices: corners.length / 2 };
	});
	const fullVao = gl.createVertexArray();
	gl.bindVertexArray(fullVao);
	buffer(gl, sky, new Float32Array([-1, -1, 3, -1, -1, 3]), [['aCorner', 2]]);

	type Target = { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number };
	const target = (w: number, h: number): Target => {
		const t = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.texImage2D(
			gl.TEXTURE_2D,
			0,
			colorFormat,
			w,
			h,
			0,
			gl.RGBA,
			hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
			null
		);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		const fb = gl.createFramebuffer()!;
		gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
		return { fb, tex: t, w, h };
	};
	const maxSamples = gl.getParameter(gl.MAX_SAMPLES) as number;
	const msFb = gl.createFramebuffer();
	const msColor = gl.createRenderbuffer();
	const msDepth = gl.createRenderbuffer();
	let sceneTarget: Target | null = null;
	let bloomA: Target | null = null;
	let bloomB: Target | null = null;
	let shaftA: Target | null = null;
	let shaftB: Target | null = null;
	let mist: Target | null = null;
	const sceneDepth = gl.createTexture()!;
	const depthFb = gl.createFramebuffer();
	const freeTarget = (t: Target | null) => {
		if (!t) return;
		gl.deleteFramebuffer(t.fb);
		gl.deleteTexture(t.tex);
	};

	function pass(p: WebGLProgram, dst: Target | null, src: WebGLTexture, w: number, h: number) {
		gl!.bindFramebuffer(gl!.FRAMEBUFFER, dst ? dst.fb : null);
		gl!.viewport(0, 0, w, h);
		gl!.useProgram(p);
		gl!.activeTexture(gl!.TEXTURE1);
		gl!.bindTexture(gl!.TEXTURE_2D, src);
		gl!.uniform1i(u(p, 'uSrc'), 1);
		gl!.bindVertexArray(fullVao);
		gl!.drawArrays(gl!.TRIANGLES, 0, 3);
	}

	function use(p: WebGLProgram, viewProj: number[], eye: number[], time: number, level: number) {
		gl!.useProgram(p);
		gl!.uniformMatrix4fv(u(p, 'uViewProj'), false, viewProj);
		gl!.uniform3fv(u(p, 'uEye'), eye);
		gl!.uniform1f(u(p, 'uTime'), time);
		gl!.uniform1f(u(p, 'uFireGlow'), level);
		gl!.uniform3fv(u(p, 'uFirePos'), firePos);
		gl!.uniform1i(u(p, 'uTex'), 0);
	}

	const { matrix: camera, fov: verticalFov, near, far } = meta.camera;
	const eye = camera.slice(12, 15);
	const view = menuView(camera, eye);
	const fov = (verticalFov * Math.PI) / 180;
	const skyRotation = [
		view[0],
		view[4],
		view[8],
		view[1],
		view[5],
		view[9],
		view[2],
		view[6],
		view[10]
	];
	const halfFrustumHeight = Math.tan(fov / 2);
	const particleOrder = [...particleSystems].sort(
		(a, b) =>
			Math.hypot(...b.settings.emitter.slice(12, 15).map((v, i) => v - eye[i])) -
			Math.hypot(...a.settings.emitter.slice(12, 15).map((v, i) => v - eye[i]))
	);
	const sunLight = meta.lights.find((light) => light.type === 'directional');
	const sunDirection = normalize(
		sunLight?.direction.map((component) => -component) ??
			meta.sunShafts.position.map((component, i) => component - eye[i])
	);
	// The trees barely move, so their shadows are redrawn less often than the scene.
	const shadowInterval = 100;
	let shadowTime = -Infinity;
	const shadowSize = 2048;
	const shadowWidth = 240;
	const shadowDepth = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, shadowDepth);
	gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, shadowSize, shadowSize);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	const shadowFramebuffer = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFramebuffer);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowDepth, 0);
	gl.drawBuffers([gl.NONE]);
	gl.readBuffer(gl.NONE);
	const lightRight = normalize([sunDirection[2], 0, -sunDirection[0]]);
	const lightUp = [
		sunDirection[1] * lightRight[2] - sunDirection[2] * lightRight[1],
		sunDirection[2] * lightRight[0] - sunDirection[0] * lightRight[2],
		sunDirection[0] * lightRight[1] - sunDirection[1] * lightRight[0]
	];
	const sunViewProj = [0, 1, 2, 3].flatMap((column) => {
		const component = (axis: number[]) =>
			column === 3 ? -axis.reduce((sum, value, i) => sum + value * firePos[i], 0) : axis[column];
		return [
			(2 * component(lightRight)) / shadowWidth,
			(2 * component(lightUp)) / shadowWidth,
			-component(sunDirection) / shadowWidth,
			column === 3 ? 1 : 0
		];
	});
	const modeOf = (g: (typeof groups)[number]) => meta.models[g.model][0]?.blend;
	const opaqueGroups = groups.filter((g) => !modeOf(g));
	const isClutter = (model: string) => model.startsWith('clutter_');
	const fadeOf = (model: string) => (isClutter(model) ? 70 : 0);
	const sway = (model: string) => {
		if (isClutter(model)) return 0.36;
		if (meta.terrain.includes(model)) return 0;
		return meta.models[model].some((part) => part.moss !== undefined) ? 0 : 0.0055;
	};
	const s = meta.settings;
	let aspect = 1;
	const grading = gradingUniforms(meta.grading);
	const prefilter = bloomPrefilter(meta.bloom);
	// Unity renders the menu in linear HDR; fall back to 8-bit where float targets are missing.
	const hdr = !!gl.getExtension('EXT_color_buffer_float');
	const colorFormat = hdr ? gl.RGBA16F : gl.RGBA8;

	return {
		resize(width, height, wantedSamples) {
			// Even sizes keep the half-size mist lined up with the scene's pixels.
			width = Math.max(2, width & ~1);
			height = Math.max(2, height & ~1);
			const samples = Math.min(wantedSamples, maxSamples);
			canvas.width = width;
			canvas.height = height;
			aspect = width / Math.max(height, 1);
			gl.bindRenderbuffer(gl.RENDERBUFFER, msColor);
			gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, colorFormat, width, height);
			gl.bindRenderbuffer(gl.RENDERBUFFER, msDepth);
			gl.renderbufferStorageMultisample(
				gl.RENDERBUFFER,
				samples,
				gl.DEPTH_COMPONENT24,
				width,
				height
			);
			gl.bindFramebuffer(gl.FRAMEBUFFER, msFb);
			gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msColor);
			gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, msDepth);
			for (const t of [sceneTarget, bloomA, bloomB, shaftA, shaftB, mist]) freeTarget(t);
			sceneTarget = target(width, height);
			gl.bindTexture(gl.TEXTURE_2D, sceneDepth);
			gl.texImage2D(
				gl.TEXTURE_2D,
				0,
				gl.DEPTH_COMPONENT24,
				width,
				height,
				0,
				gl.DEPTH_COMPONENT,
				gl.UNSIGNED_INT,
				null
			);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
			gl.bindFramebuffer(gl.FRAMEBUFFER, depthFb);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sceneDepth, 0);
			gl.drawBuffers([gl.NONE]);
			bloomA = target(Math.max(1, width >> 2), Math.max(1, height >> 2));
			bloomB = target(Math.max(1, width >> 2), Math.max(1, height >> 2));
			shaftA = target(Math.max(1, width >> 1), Math.max(1, height >> 1));
			shaftB = target(shaftA.w, shaftA.h);
			mist = target(width >> 1, height >> 1);
		},
		render(time) {
			const lighting = (p: WebGLProgram) => {
				gl.uniform1i(u(p, 'uLightCount'), lightList.length);
				gl.uniform4fv(u(p, 'uLightPos'), lightPos);
				gl.uniform3fv(u(p, 'uLightColor'), lightColor);
				gl.uniform4fv(u(p, 'uLightDir'), lightDir);
				gl.uniform1fv(u(p, 'uInnerCone'), innerCone);
				gl.uniform3fv(
					u(p, 'uAmbientSky'),
					s.ambientSky.map((c) => c * AMBIENT_SCALE)
				);
				gl.uniform3fv(
					u(p, 'uAmbientEquator'),
					s.ambientEquator.map((c) => c * AMBIENT_SCALE)
				);
				gl.uniform3fv(
					u(p, 'uAmbientGround'),
					s.ambientGround.map((c) => c * AMBIENT_SCALE)
				);
				gl.uniform3fv(u(p, 'uFog'), linear(meta.menuScene.fogColor));
				gl.uniform3fv(u(p, 'uSunFog'), linear(meta.menuScene.sunFogColor));
				gl.uniform3fv(u(p, 'uSunDir'), sunDirection);
				gl.uniform3fv(
					u(p, 'uSunColor'),
					linear(sunLight?.color ?? [0, 0, 0], (sunLight?.intensity ?? 0) * SUN_SCALE)
				);
				gl.uniform1f(u(p, 'uFogDensity'), meta.menuScene.fogDensity * FOG_SCALE);
				gl.uniform1i(u(p, 'uFogMode'), s.fogEnabled ? s.fogMode : 0);
				gl.uniform2f(u(p, 'uFogRange'), s.fogStart, s.fogEnd);
				gl.activeTexture(gl.TEXTURE5);
				gl.bindTexture(gl.TEXTURE_2D, shadowDepth);
				gl.uniform1i(u(p, 'uSunDepth'), 5);
				gl.uniformMatrix4fv(u(p, 'uSunViewProj'), false, sunViewProj);
				gl.uniform3f(
					u(p, 'uShadowSettings'),
					sunLight?.shadow?.strength ?? 1,
					((sunLight?.shadow?.normalBias ?? 0.4) * shadowWidth) / shadowSize,
					1 / shadowSize
				);
			};
			if (!sceneTarget || !bloomA || !bloomB || !shaftA || !shaftB || !mist) return;
			const t = time / 1000;
			const viewProj = multiply(perspective(fov, aspect, near, far), view);
			const level =
				0.88 + Math.sin(t * 9.3) * 0.05 + Math.sin(t * 13.7) * 0.04 + Math.sin(t * 3.1) * 0.04;
			lightList.forEach((l, i) =>
				lightColor.set(linear(l.color, l.intensity * (l === fire ? level : 1)), i * 3)
			);

			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
			gl.disable(gl.BLEND);
			gl.disable(gl.CULL_FACE);
			gl.enable(gl.DEPTH_TEST);
			const drawDepth = (p: WebGLProgram) => {
				for (const group of opaqueGroups) {
					const ground = meta.terrain.includes(group.model);
					gl.uniform1f(u(p, 'uSway'), sway(group.model));
					gl.uniform1f(u(p, 'uFade'), fadeOf(group.model));
					gl.bindVertexArray(group.vao);
					for (const part of meta.models[group.model]) {
						const solid = ground || (p === depthProgram && part.moss !== undefined);
						gl.uniform1f(u(p, 'uLayer'), solid ? -1 : part.texture);
						if (p === depthProgram) sampleLayer(part.texture);
						gl.drawElementsInstanced(
							gl.TRIANGLES,
							part.indices,
							gl.UNSIGNED_INT,
							part.index * 4,
							group.count
						);
					}
				}
			};
			if (Math.abs(time - shadowTime) >= shadowInterval) {
				shadowTime = time;
				gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFramebuffer);
				gl.viewport(0, 0, shadowSize, shadowSize);
				gl.enable(gl.POLYGON_OFFSET_FILL);
				gl.polygonOffset(1, (sunLight?.shadow?.bias ?? 0.05) * 100);
				gl.clear(gl.DEPTH_BUFFER_BIT);
				use(shadowProgram, sunViewProj, eye, t, level);
				drawDepth(shadowProgram);
				gl.disable(gl.POLYGON_OFFSET_FILL);
			}
			gl.bindFramebuffer(gl.FRAMEBUFFER, msFb);
			gl.viewport(0, 0, sceneTarget.w, sceneTarget.h);
			gl.activeTexture(gl.TEXTURE6);
			gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
			gl.bindSampler(6, linearSampler);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
			gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
			gl.colorMask(false, false, false, false);
			use(depthProgram, viewProj, eye, t, level);
			drawDepth(depthProgram);
			gl.colorMask(true, true, true, true);
			gl.depthMask(false);

			gl.useProgram(sky);
			gl.uniformMatrix3fv(u(sky, 'uCameraToWorld'), false, skyRotation);
			gl.uniform2f(u(sky, 'uHalfFrustum'), aspect * halfFrustumHeight, halfFrustumHeight);
			const sunPosition = meta.sunShafts.position;
			gl.uniform3fv(u(sky, 'uSun'), sunDirection);
			gl.uniform1f(u(sky, 'uSunDiskSize'), meta.skySunDisk.size);
			gl.uniform3fv(
				u(sky, 'uSunDiskColor'),
				meta.sunShafts.color.map((channel) => channel * meta.skySunDisk.exposure)
			);
			gl.uniform3fv(u(sky, 'uFog'), s.fog);
			gl.bindVertexArray(fullVao);
			gl.drawArrays(gl.TRIANGLES, 0, 3);

			use(models, viewProj, eye, t, level);
			lighting(models);
			gl.activeTexture(gl.TEXTURE3);
			gl.bindTexture(gl.TEXTURE_2D, sceneDepth);
			gl.uniform1i(u(models, 'uMossTex'), 6);
			gl.uniform1i(u(models, 'uDepthScale'), 2);
			gl.uniform1i(u(models, 'uSceneDepth'), 3);
			gl.uniform2f(u(models, 'uClipPlanes'), near, far);
			gl.uniform1f(u(models, 'uFogDepthFade'), meta.fogPlaneDepthFade);
			const drawGroups = (list: typeof groups) => {
				for (const g of list) {
					const mode = modeOf(g);
					gl.uniform1i(u(models, 'uMode'), mode === 'fog' ? 1 : mode === 'sky' ? 2 : 0);
					const ground = meta.terrain.includes(g.model);
					const x = meta.extra;
					gl.uniform4f(u(models, 'uGround'), ground ? x.forest : -1, x.forestDark, x.moss, x.dirt);
					gl.uniform1f(u(models, 'uSway'), sway(g.model));
					gl.bindVertexArray(g.vao);
					for (const part of meta.models[g.model]) {
						gl.uniform1f(u(models, 'uLayer'), part.texture);
						sampleLayer(part.texture);
						gl.uniform3fv(u(models, 'uColor'), TINT[g.model] ?? part.color.slice(0, 3));
						gl.uniform1f(u(models, 'uFogAlpha'), part.color[3] ?? 1);
						gl.uniform1f(u(models, 'uMoss'), part.moss ?? -1);
						if (part.mossParams)
							gl.uniform2f(
								u(models, 'uMossParams'),
								part.mossParams.scale,
								part.mossParams.transition
							);
						gl.uniform1f(u(models, 'uEmissionLayer'), part.emission ?? -1);
						gl.uniform3fv(u(models, 'uEmission'), part.emissionColor ?? [0, 0, 0]);
						gl.drawElementsInstanced(
							gl.TRIANGLES,
							part.indices,
							gl.UNSIGNED_INT,
							part.index * 4,
							g.count
						);
					}
				}
			};
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
			drawGroups(groups.filter((g) => modeOf(g) === 'sky'));
			gl.disable(gl.BLEND);
			gl.depthFunc(gl.EQUAL);
			drawGroups(opaqueGroups);
			gl.depthFunc(gl.LESS);
			const { w, h } = sceneTarget;
			gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, depthFb);
			gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);

			gl.enable(gl.BLEND);
			gl.disable(gl.DEPTH_TEST);
			gl.bindFramebuffer(gl.FRAMEBUFFER, mist.fb);
			gl.viewport(0, 0, mist.w, mist.h);
			gl.clearColor(0, 0, 0, 1);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
			drawGroups(groups.filter((g) => modeOf(g) === 'fog'));

			use(particles, viewProj, eye, t, level);
			lighting(particles);
			gl.activeTexture(gl.TEXTURE3);
			gl.bindTexture(gl.TEXTURE_2D, sceneDepth);
			gl.uniform1i(u(particles, 'uSceneDepth'), 3);
			gl.uniform2f(u(particles, 'uClipPlanes'), near, far);
			gl.activeTexture(gl.TEXTURE0);
			gl.uniform3f(u(particles, 'uCamRight'), view[0], view[4], view[8]);
			gl.uniform3f(u(particles, 'uCamUp'), view[1], view[5], view[9]);
			gl.uniform1f(u(particles, 'uTanHalfFov'), halfFrustumHeight);
			const drawParticles = ({ settings: q, vao, vertices }: (typeof particleSystems)[number]) => {
				const pu = (name: string) => u(particles, name);
				const veil = q.blend[1] === gl.ONE_MINUS_SRC_ALPHA ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE;
				gl.blendFuncSeparate(q.blend[0], q.blend[1], gl.ZERO, veil);
				gl.uniformMatrix4fv(pu('uEmitter'), false, q.emitter);
				gl.uniform2fv(pu('uLife'), q.life);
				gl.uniform2fv(pu('uSpeed'), q.speed);
				gl.uniform2fv(pu('uSize'), q.size);
				gl.uniform2fv(pu('uSizeY'), q.sizeY);
				gl.uniform2fv(pu('uRot0'), q.rot0);
				gl.uniform2fv(pu('uSpin'), q.spin);
				gl.uniform2fv(pu('uGravity'), q.gravity);
				gl.uniform4fv(pu('uColorA'), q.colorA);
				gl.uniform4fv(pu('uColorB'), q.colorB);
				gl.uniform1f(pu('uRate'), q.rate);
				gl.uniform1f(pu('uSlots'), q.slots);
				gl.uniform1i(pu('uShapeType'), q.shapeType);
				gl.uniform3fv(pu('uShape'), q.shape);
				gl.uniform3fv(pu('uShapeScale'), q.shapeScale);
				gl.uniformMatrix4fv(pu('uShapeMatrix'), false, q.shapeMatrix);
				gl.uniform3fv(pu('uVelMin'), q.velMin);
				gl.uniform3fv(pu('uVelMax'), q.velMax);
				gl.uniform3fv(pu('uForceMin'), q.forceMin);
				gl.uniform3fv(pu('uForceMax'), q.forceMax);
				gl.uniform2fv(pu('uWorldAxes'), q.worldAxes);
				gl.uniform3fv(pu('uNoise'), q.noise);
				gl.uniform2fv(pu('uSizeKeys'), q.sizeKeys.data);
				gl.uniform1i(pu('uSizeCount'), q.sizeKeys.count);
				gl.uniform4fv(pu('uColorKeys'), q.colorKeys.data);
				gl.uniform1i(pu('uColorCount'), q.colorKeys.count);
				gl.uniform2fv(pu('uAlphaKeys'), q.alphaKeys.data);
				gl.uniform1i(pu('uAlphaCount'), q.alphaKeys.count);
				gl.uniform4fv(pu('uCustomKeys'), q.customKeys.data);
				gl.uniform1i(pu('uCustomCount'), q.customKeys.count);
				gl.uniform4fv(pu('uCustom2Keys'), q.custom2Keys.data);
				gl.uniform1i(pu('uCustom2Count'), q.custom2Keys.count);
				gl.uniform3fv(pu('uSheet'), q.sheet);
				gl.uniform2fv(pu('uFrameKeys'), q.frameKeys.data);
				gl.uniform1i(pu('uFrameCount'), q.frameKeys.count);
				gl.uniform1i(pu('uRenderMode'), q.renderMode);
				gl.uniform1f(pu('uLengthScale'), q.lengthScale);
				gl.uniform1f(pu('uMaxSize'), q.maxSize);
				gl.uniform1f(pu('uLayer'), q.layer);
				gl.uniform1i(pu('uMipmapped'), meta.mipmapped[q.layer] ? 1 : 0);
				sampleLayer(q.layer);
				// Hand-set: the flame flipbook is imported point-filtered, but its 32-pixel frames
				// stretched over 1.5 to 3 m cards read as blocks, so gradient-mapped flames sample smoothly.
				if (q.material === 2) gl.bindSampler(0, linearSampler);
				gl.uniform1i(pu('uMaterial'), q.material);
				gl.uniform4fv(pu('uTint'), q.tint);
				gl.uniform4fv(pu('uChannels'), q.channels);
				gl.uniform3fv(pu('uFade'), q.fade);
				gl.uniform1f(pu('uSoftNear'), q.softNear);
				gl.uniform2fv(pu('uWrap'), q.wrap);
				gl.uniform1i(pu('uUseFog'), q.fog ? 1 : 0);
				gl.bindVertexArray(vao);
				gl.drawArraysInstanced(gl.TRIANGLES, 0, vertices, q.slots);
			};
			gl.uniform1i(u(particles, 'uDepthScale'), 2);
			for (const p of particleOrder) if (!p.speck) drawParticles(p);
			gl.bindFramebuffer(gl.FRAMEBUFFER, msFb);
			gl.viewport(0, 0, w, h);
			gl.uniform1i(u(particles, 'uDepthScale'), 1);
			for (const p of particleOrder) if (p.speck) drawParticles(p);
			gl.bindSampler(0, null);
			gl.depthMask(true);

			gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msFb);
			gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sceneTarget.fb);
			gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
			gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
			gl.blendFunc(gl.ONE, gl.SRC_ALPHA);
			gl.useProgram(mistBlend);
			gl.uniform1i(u(mistBlend, 'uSceneDepth'), 3);
			gl.uniform2f(u(mistBlend, 'uClipPlanes'), near, far);
			pass(mistBlend, sceneTarget, mist.tex, w, h);
			gl.disable(gl.BLEND);
			gl.useProgram(bright);
			gl.uniform1f(u(bright, 'uThreshold'), prefilter.threshold);
			gl.uniform3fv(u(bright, 'uKnee'), prefilter.curve);
			pass(bright, bloomA, sceneTarget.tex, bloomA.w, bloomA.h);
			for (let i = 0; i < 3; i++) {
				gl.useProgram(blur);
				gl.uniform2f(u(blur, 'uStep'), 1 / bloomA.w, 0);
				pass(blur, bloomB, bloomA.tex, bloomA.w, bloomA.h);
				gl.useProgram(blur);
				gl.uniform2f(u(blur, 'uStep'), 0, 1 / bloomA.h);
				pass(blur, bloomA, bloomB.tex, bloomA.w, bloomA.h);
			}
			const clip = [0, 1, 3].map(
				(r) =>
					viewProj[r] * sunPosition[0] +
					viewProj[4 + r] * sunPosition[1] +
					viewProj[8 + r] * sunPosition[2] +
					viewProj[12 + r]
			);
			const shafts = meta.sunShafts;
			if (clip[2] > 0) {
				const sunUv = [(clip[0] / clip[2]) * 0.5 + 0.5, (clip[1] / clip[2]) * 0.5 + 0.5];
				gl.useProgram(shaftMask);
				gl.uniform1i(u(shaftMask, 'uSceneDepth'), 3);
				gl.uniform2fv(u(shaftMask, 'uSunUv'), sunUv);
				gl.uniform1f(u(shaftMask, 'uRadius'), shafts.maxRadius);
				gl.uniform3fv(u(shaftMask, 'uThreshold'), shafts.threshold);
				pass(shaftMask, shaftA, sceneTarget.tex, shaftA.w, shaftA.h);
				gl.useProgram(shaftBlur);
				gl.uniform2fv(u(shaftBlur, 'uSunUv'), sunUv);
				// Unity's radial blur uses a widening six-tap kernel on each pass.
				for (let i = 0; i < shafts.iterations * 2; i++) {
					const source = i % 2 === 0 ? shaftA : shaftB;
					const destination = i % 2 === 0 ? shaftB : shaftA;
					gl.uniform1f(u(shaftBlur, 'uBlurStep'), (shafts.blurRadius * Math.max(1, i * 6)) / 768);
					pass(shaftBlur, destination, source.tex, destination.w, destination.h);
				}
			}
			gl.useProgram(composite);
			gl.uniform3fv(
				u(composite, 'uShaftColor'),
				shafts.color.map((channel) => (clip[2] > 0 ? channel * shafts.intensity : 0))
			);
			gl.activeTexture(gl.TEXTURE4);
			gl.bindTexture(gl.TEXTURE_2D, shaftA.tex);
			gl.uniform1i(u(composite, 'uShafts'), 4);
			gl.activeTexture(gl.TEXTURE2);
			gl.bindTexture(gl.TEXTURE_2D, bloomA.tex);
			gl.uniform1i(u(composite, 'uBloom'), 2);
			gl.uniform1f(u(composite, 'uBloomStrength'), meta.bloom.intensity);
			gl.uniform1i(u(composite, 'uGrade'), meta.grading.enabled ? 1 : 0);
			gl.uniform1f(u(composite, 'uExposure'), grading.exposure);
			gl.uniform3fv(u(composite, 'uBalance'), grading.balance);
			gl.uniform1f(u(composite, 'uContrast'), grading.contrast);
			gl.uniform1f(u(composite, 'uSaturation'), grading.saturation);
			gl.uniform1f(u(composite, 'uHueShift'), grading.hueShift);
			gl.uniform1i(u(composite, 'uTonemapper'), grading.tonemapper);
			gl.uniform4fv(u(composite, 'uCurves'), grading.curves);
			gl.uniform1fv(u(composite, 'uLumSat'), grading.lumSat);
			pass(composite, null, sceneTarget.tex, w, h);
			gl.activeTexture(gl.TEXTURE0);
		},
		dispose() {
			void afterPaint().then(() => gl.getExtension('WEBGL_lose_context')?.loseContext());
		}
	};
}
