type Part = {
	index: number;
	indices: number;
	texture: number;
	color: number[];
	emission?: number;
	emissionColor?: number[];
	moss?: number;
	blend?: 'fog' | 'sky';
};
type Light = {
	type: 'point' | 'spot' | 'directional';
	color: number[];
	intensity: number;
	range: number;
	angle: number;
	position: number[];
	direction: number[];
};
type MenuMeta = {
	layer: number;
	layers: number;
	extra: Record<'forest' | 'forestDark' | 'moss' | 'dirt' | 'flipbook' | 'spark', number>;
	terrain: string[];
	models: Record<string, Part[]>;
	instances: Record<string, number[][]>;
	lights: Light[];
	glows: { kind: 'eye' | 'chest'; position: number[]; right: number[] }[];
	camera: { matrix: number[]; fov: number };
	settings: {
		fog: number[];
		fogDensity: number;
		ambientSky: number[];
		ambientEquator: number[];
		ambientGround: number[];
	};
};

const FLAMES = 40;
const SPARKS = 24;
const SMOKE = 28;
const FIRE_SCALE = 0.62;
const MAX_LIGHTS = 6;
// The game colours grass from a terrain colour map; this is its Black Forest tone.
const TINT: Record<string, number[]> = { clutter_grass: [0.42, 0.52, 0.24] };

const COMMON = `#version 300 es
precision highp float;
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
uniform vec4 uLightColor[${MAX_LIGHTS}];
uniform vec4 uLightDir[${MAX_LIGHTS}];
uniform vec3 uAmbientSky;
uniform vec3 uAmbientEquator;
uniform vec3 uAmbientGround;
uniform vec3 uFog;
uniform float uFogDensity;
uniform float uSunShadow;
uniform vec3 uSunDir;
vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }
vec3 lights(vec3 n, vec3 world) {
	vec3 sum = vec3(0.0);
	for (int i = 0; i < ${MAX_LIGHTS}; i++) {
		if (i >= uLightCount) break;
		vec3 color = toLinear(uLightColor[i].rgb) * uLightColor[i].a;
		if (uLightPos[i].w < 0.0) {
			sum += color * max(dot(n, -uLightDir[i].xyz), 0.0) * uSunShadow;
			continue;
		}
		vec3 to = uLightPos[i].xyz - world;
		float d = length(to);
		vec3 l = to / max(d, 0.001);
		float r = d / uLightPos[i].w;
		float atten = clamp(1.0 - r * r, 0.0, 1.0);
		atten = atten * atten / (1.0 + 25.0 * r * r);
		if (uLightDir[i].w > 0.0) {
			float cosAngle = dot(-l, uLightDir[i].xyz);
			atten *= smoothstep(uLightDir[i].w, mix(uLightDir[i].w, 1.0, 0.3), cosAngle);
		}
		if (distance(uLightPos[i].xyz, uFirePos) < 0.01) atten *= uFireGlow;
		sum += color * atten * (max(dot(n, l), 0.0) * 0.85 + 0.15);
	}
	return sum;
}
vec3 shade(vec3 albedo, vec3 n, vec3 world, vec3 emission) {
	vec3 ambient = n.y > 0.0
		? mix(uAmbientEquator, uAmbientSky, n.y)
		: mix(uAmbientEquator, uAmbientGround, -n.y);
	vec3 c = toLinear(albedo) * (toLinear(ambient) + lights(n, world)) + emission;
	float dist = length(world - uEye);
	float fog = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
	// Mist pools in low ground, as Valheim's height fog does.
	float low = exp(-max(world.y - 46.0, 0.0) / 4.0) * smoothstep(4.0, 30.0, dist);
	fog = max(fog, low * 0.55);
	float nearFire = exp(-length(world - uFirePos) / 7.0) * uFireGlow;
	vec3 view = normalize(world - uEye);
	float toSun = max(dot(view, uSunDir), 0.0);
	vec3 fogColor = toLinear(uFog) + vec3(0.55, 0.2, 0.06) * nearFire * 0.5
		+ vec3(1.0, 0.5, 0.2) * (pow(toSun, 6.0) * 0.5 + pow(toSun, 40.0) * 0.8);
	return mix(c, fogColor, fog);
}
vec4 finish(vec3 c) { return vec4(pow(c / (c + 0.6) * 1.6, vec3(1.0 / 2.2)), 1.0); }
`;

const MODEL_VS = `${COMMON}
in vec3 aPos;
in vec3 aNormal;
in vec2 aUv;
in mat4 aModel;
uniform float uSway;
out vec3 vWorld;
out vec3 vNormal;
out vec2 vUv;
void main() {
	vec4 world = aModel * vec4(aPos, 1.0);
	// Wind bends plants away from a steady direction, more toward their tips, with passing gusts.
	vec3 base = aModel[3].xyz;
	float bend = pow(max(aPos.y, 0.0), 1.5) * uSway;
	float gust = 0.6 + 0.4 * sin(uTime * 0.7 + dot(base.xz, vec2(0.05, 0.03)));
	float flutter = sin(uTime * 2.1 + base.x * 0.4 + base.z * 0.3 + aPos.y * 0.8);
	vec2 wind = normalize(vec2(0.8, 0.6));
	world.xz += wind * bend * gust * (0.6 + 0.4 * flutter);
	vWorld = world.xyz;
	vNormal = mat3(aModel) * aNormal;
	vUv = aUv;
	gl_Position = uViewProj * world;
}`;

const MODEL_FS = `${COMMON}
${LIGHT}
in vec3 vWorld;
in vec3 vNormal;
in vec2 vUv;
uniform float uLayer;
uniform vec3 uColor;
uniform float uEmissionLayer;
uniform vec3 uEmission;
uniform vec4 uGround;
uniform float uFade;
uniform float uMoss;
uniform int uMode;
out vec4 outColor;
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
	vec4 tex = texture(uTex, vec3(vUv, uLayer));
	if (uGround.x >= 0.0) {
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
	float cut = 0.45;
	if (uFade > 0.0) cut = mix(0.45, 1.01, smoothstep(uFade * 0.6, uFade, length(vWorld - uEye)));
	vec3 n = normalize(vNormal);
	if (!gl_FrontFacing) n = -n;
	if (uMode == 2) {
		outColor = vec4(tex.rgb * uColor * vec3(0.75, 0.8, 0.95), tex.a);
		return;
	}
	if (uMode == 1) {
		// The game scrolls its dust texture across the fog sheets with the wind.
		vec2 drift = normalize(vec2(0.8, 0.6)) * uTime * 0.25;
		float m1 = texture(uTex, vec3((vWorld.xz + drift) / 14.0, uLayer)).a;
		float m2 = texture(uTex, vec3((vWorld.xz - drift * 0.6) / 9.0 + 0.37, uLayer)).a;
		tex.a = (m1 * 0.6 + m2 * 0.4) * 1.4;
		float nearFire = exp(-length(vWorld - uFirePos) / 18.0) * uFireGlow;
		vec3 haze = toLinear(uFog) * 1.3 + vec3(0.7, 0.28, 0.08) * nearFire;
		float fade = smoothstep(2.0, 10.0, length(vWorld - uEye));
		outColor = vec4(finish(haze).rgb, tex.a * 0.22 * fade);
		return;
	}
	if (uMoss >= 0.0) {
		// Valheim's rock shader keeps the painted rock on its own UVs and lays world-mapped moss
		// over upward faces, with a broken edge.
		vec3 rock = tex.rgb;
		vec3 moss = texture(uTex, vec3(vWorld.xz / 3.0, uMoss)).rgb * vec3(0.8, 0.95, 0.7);
		float edge = noise(vWorld.xz * 1.3) * 0.25 + noise(vWorld.xz * 4.0) * 0.1;
		float cover = smoothstep(0.55, 0.75, n.y + edge - 0.15);
		tex = vec4(mix(rock, moss, cover), 1.0);
	}
	if (tex.a < cut) discard;
	vec3 emission = vec3(0.0);
	if (uEmissionLayer >= 0.0)
		emission = toLinear(texture(uTex, vec3(vUv, uEmissionLayer)).rgb) * uEmission * uFireGlow;
	outColor = finish(shade(tex.rgb * uColor, n, vWorld, emission));
}`;

const FLAME_VS = `${COMMON}
in vec2 aCorner;
in vec4 aSeed;
out vec2 vUv;
out float vLife;
out float vFrame;
float rnd(float a, float b) { return fract(sin(a * 91.7 + b * 47.3) * 43758.5453); }
void main() {
	float life = mix(0.5, 0.75, aSeed.x);
	float clock = uTime + aSeed.y * life;
	float cycle = floor(clock / life);
	float age = clock - cycle * life;
	float k = age / life;
	float ang = rnd(aSeed.z, cycle) * 6.2832;
	float rad = sqrt(rnd(aSeed.w, cycle)) * 0.5 * ${FIRE_SCALE};
	float speed = mix(1.0, 3.5, rnd(aSeed.z + 3.1, cycle)) * ${FIRE_SCALE};
	float size = 1.5 * ${FIRE_SCALE} * mix(1.0, 0.277, k);
	vec3 centre = uFirePos + vec3(cos(ang) * rad, -0.6 + speed * age * 0.55, sin(ang) * rad);
	vec3 toEye = uEye - centre;
	vec3 right = normalize(vec3(toEye.z, 0.0, -toEye.x));
	float spin = rnd(aSeed.w + 7.0, cycle) * 6.2832;
	vec2 c = vec2(cos(spin) * aCorner.x - sin(spin) * aCorner.y, sin(spin) * aCorner.x + cos(spin) * aCorner.y);
	vec3 p = centre + right * c.x * size + vec3(0.0, 1.0, 0.0) * c.y * size;
	vUv = aCorner + 0.5;
	vLife = k;
	vFrame = floor(k * 63.99);
	gl_Position = uViewProj * vec4(p, 1.0);
}`;

// The game maps the grey flipbook through a fire gradient and fades it to black over its life.
const FLAME_FS = `${COMMON}
in vec2 vUv;
in float vLife;
in float vFrame;
uniform float uLayer;
out vec4 outColor;
void main() {
	vec2 cell = vec2(mod(vFrame, 8.0), floor(vFrame / 8.0));
	vec2 uv = (cell + clamp(vUv, 0.01, 0.99)) / 8.0;
	float v = texture(uTex, vec3(uv, uLayer)).r;
	float fadeIn = smoothstep(0.0, 0.12, vLife);
	float heat = v * (1.0 - smoothstep(0.35, 1.0, vLife));
	vec3 ramp = mix(vec3(0.35, 0.03, 0.0), vec3(1.0, 0.36, 0.04), smoothstep(0.05, 0.45, heat));
	ramp = mix(ramp, vec3(1.0, 0.78, 0.35), smoothstep(0.45, 0.85, heat));
	outColor = vec4(ramp * v * fadeIn * 1.7, 0.0);
}`;

// Smoke rising from the fire: soft puffs that grow, drift with the wind and fade.
const SMOKE_VS = `${COMMON}
in vec2 aCorner;
in vec4 aSeed;
out vec2 vUv;
out float vLife;
out float vHeat;
void main() {
	float life = mix(5.0, 8.0, aSeed.x);
	float clock = uTime + aSeed.y * life;
	float cycle = floor(clock / life);
	float k = (clock - cycle * life) / life;
	float r = fract(sin(aSeed.z * 91.7 + cycle * 47.3) * 43758.5);
	float h = k * 9.0;
	vec3 centre = uFirePos + vec3(0.0, 0.3 + h, 0.0);
	centre.xz += normalize(vec2(0.8, 0.6)) * h * h * 0.05 + (r - 0.5) * vec2(0.6, 0.4) * (0.3 + k);
	float size = mix(0.6, 3.2, k);
	vec3 toEye = uEye - centre;
	vec3 right = normalize(vec3(toEye.z, 0.0, -toEye.x));
	vec3 p = centre + right * aCorner.x * size + vec3(0.0, 1.0, 0.0) * aCorner.y * size;
	vUv = aCorner * 2.0;
	vLife = k;
	vHeat = exp(-h / 3.0);
	gl_Position = uViewProj * vec4(p, 1.0);
}`;

const SMOKE_FS = `${COMMON}
in vec2 vUv;
in float vLife;
in float vHeat;
out vec4 outColor;
void main() {
	float d = length(vUv);
	float a = (1.0 - smoothstep(0.2, 1.0, d)) * smoothstep(0.0, 0.15, vLife) * (1.0 - vLife) * 0.45;
	vec3 color = mix(vec3(0.16, 0.17, 0.2), vec3(0.9, 0.38, 0.14), vHeat * uFireGlow);
	outColor = vec4(color, a);
}`;

const GLOW_POINT_VS = `${COMMON}
in vec4 aGlow;
out float vKind;
void main() {
	vec4 clip = uViewProj * vec4(aGlow.xyz, 1.0);
	gl_Position = clip;
	float blink = step(0.04, fract(uTime * 0.13 + aGlow.x * 0.37));
	vKind = aGlow.w;
	gl_PointSize = (aGlow.w > 0.5 ? 2.2 : 0.09) * 900.0 / clip.w * (aGlow.w > 0.5 ? 1.0 : blink);
	gl_PointSize = aGlow.w > 0.5 ? gl_PointSize : max(gl_PointSize, 1.5 * blink);
}`;

const GLOW_POINT_FS = `${COMMON}
in float vKind;
out vec4 outColor;
void main() {
	float d = length(gl_PointCoord - 0.5) * 2.0;
	float a = exp(-d * d * (vKind > 0.5 ? 3.0 : 5.0));
	vec3 c = vKind > 0.5 ? vec3(0.5, 0.15, 0.03) * 0.5 : vec3(1.0, 0.45, 0.1) * 1.5;
	outColor = vec4(c * a, 0.0);
}`;

const SPARK_VS = `${COMMON}
in vec4 aSeed;
out float vLife;
float rnd(float a, float b) { return fract(sin(a * 91.7 + b * 47.3) * 43758.5453); }
void main() {
	float life = mix(3.0, 5.0, aSeed.x);
	float clock = uTime + aSeed.y * life;
	float cycle = floor(clock / life);
	float age = clock - cycle * life;
	float ang = rnd(aSeed.z, cycle) * 6.2832;
	float rad = sqrt(rnd(aSeed.w, cycle)) * 0.5 * ${FIRE_SCALE};
	float rise = rnd(aSeed.z + 1.3, cycle) * 0.5;
	float force = mix(0.2, 0.4, rnd(aSeed.w + 2.1, cycle));
	vec3 p = uFirePos + vec3(cos(ang) * rad, -0.4 + rise * age + 0.5 * force * age * age, sin(ang) * rad);
	p.x += sin(age * 1.7 + aSeed.z * 20.0) * age * 0.18;
	p.z += cos(age * 1.3 + aSeed.w * 20.0) * age * 0.18;
	vLife = age / life;
	vec4 clip = uViewProj * vec4(p, 1.0);
	gl_Position = clip;
	float size = mix(0.01, 0.05, fract(aSeed.w)) * (1.0 - vLife);
	gl_PointSize = max(1.5, size * 2600.0 / clip.w);
}`;

const SPARK_FS = `${COMMON}
in float vLife;
uniform float uLayer;
out vec4 outColor;
void main() {
	float a = texture(uTex, vec3(gl_PointCoord, uLayer)).a;
	float fade = smoothstep(0.0, 0.1, vLife) * (1.0 - smoothstep(0.75, 1.0, vLife));
	vec3 color = mix(vec3(1.0, 0.8, 0.0), vec3(1.0, 0.19, 0.0), vLife);
	outColor = vec4(color * vec3(4.0, 2.27, 0.6) * 0.35 * a * fade, 0.0);
}`;

const GLOW_VS = `${COMMON}
in vec2 aCorner;
out vec2 vUv;
void main() {
	vec3 centre = uFirePos + vec3(0.0, 0.2, 0.0);
	vec3 toEye = normalize(uEye - centre);
	vec3 right = normalize(vec3(toEye.z, 0.0, -toEye.x));
	vec3 up = cross(toEye, right);
	vec3 p = centre + toEye * 1.5 + (right * aCorner.x + up * aCorner.y) * 9.0;
	vUv = aCorner;
	gl_Position = uViewProj * vec4(p, 1.0);
}`;

const GLOW_FS = `${COMMON}
in vec2 vUv;
out vec4 outColor;
void main() {
	float d = length(vUv) * 2.0;
	float g = exp(-d * d * 4.0) * 0.12 * uFireGlow;
	outColor = vec4(vec3(1.0, 0.42, 0.14) * g, 0.0);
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
uniform mat4 uInvViewProj;
uniform vec3 uSun;
uniform vec3 uFog;
out vec4 outColor;
void main() {
	vec2 ndc = vUv * 2.0 - 1.0;
	vec4 far = uInvViewProj * vec4(ndc, 1.0, 1.0);
	vec4 near = uInvViewProj * vec4(ndc, -1.0, 1.0);
	vec3 dir = normalize(far.xyz / far.w - near.xyz / near.w);
	float up = clamp(dir.y, 0.0, 1.0);
	vec3 sky = mix(vec3(0.3, 0.36, 0.5), vec3(0.06, 0.12, 0.32), pow(up, 0.5));
	float s = max(dot(dir, uSun), 0.0);
	sky += vec3(1.0, 0.55, 0.25) * pow(s, 6.0) * 0.6 + vec3(1.0, 0.85, 0.6) * pow(s, 400.0) * 3.0;
	sky = mix(sky, uFog * 1.6, (1.0 - smoothstep(0.0, 0.25, up)) * 0.6);
	outColor = vec4(sky / (sky + 0.6) * 1.6, 1.0);
}`;

const BRIGHT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
out vec4 outColor;
void main() {
	vec3 c = texture(uSrc, vUv).rgb;
	float l = max(c.r, max(c.g, c.b));
	outColor = vec4(c * smoothstep(0.8, 1.0, l), 1.0);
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

// Bloom, light shafts from the low sun, and a grade toward the game's look.
const COMPOSITE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSrc;
uniform sampler2D uBloom;
uniform vec2 uSunUv;
out vec4 outColor;
void main() {
	vec3 c = texture(uSrc, vUv).rgb + texture(uBloom, vUv).rgb * 0.6;
	vec2 step = (vUv - uSunUv) / 24.0;
	vec3 shafts = vec3(0.0);
	vec2 uv = vUv;
	for (int i = 0; i < 24; i++) {
		uv -= step;
		shafts += texture(uBloom, uv).rgb;
	}
	c += shafts / 24.0 * vec3(1.0, 0.7, 0.45) * 0.35;
	float l = dot(c, vec3(0.299, 0.587, 0.114));
	c = mix(c, c * vec3(0.85, 1.0, 1.12), (1.0 - smoothstep(0.0, 0.4, l)) * 0.5);
	c = mix(vec3(l), c, 1.3);
	c = pow(c, vec3(1.15));
	outColor = vec4(c, 1.0);
}`;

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

function lookAt(eye: number[], target: number[]) {
	const z = normalize([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
	const x = normalize([z[2], 0, -z[0]]);
	const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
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

/** Inverse of a projection × view matrix, built from the camera instead of a general 4×4 inverse. */
function inverseViewProj(fov: number, aspect: number, view: number[]) {
	const f = 1 / Math.tan(fov / 2);
	const near = 0.3;
	const far = 2500;
	const invProj = [
		aspect / f,
		0,
		0,
		0,
		0,
		1 / f,
		0,
		0,
		0,
		0,
		0,
		(near - far) / (2 * far * near),
		0,
		0,
		-1,
		(far + near) / (2 * far * near)
	];
	const r = [
		view[0],
		view[4],
		view[8],
		0,
		view[1],
		view[5],
		view[9],
		0,
		view[2],
		view[6],
		view[10],
		0
	];
	const t = [view[12], view[13], view[14]];
	const pos = [0, 1, 2].map((i) => -(r[i * 4] * t[0] + r[i * 4 + 1] * t[1] + r[i * 4 + 2] * t[2]));
	const invView = [
		r[0],
		r[4],
		r[8],
		0,
		r[1],
		r[5],
		r[9],
		0,
		r[2],
		r[6],
		r[10],
		0,
		pos[0],
		pos[1],
		pos[2],
		1
	];
	return multiply(invView, invProj);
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
	const res = await fetch('/data/valheim/menu.bin', { signal: AbortSignal.timeout(20000) });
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
	resize(width: number, height: number): void;
	dispose(): void;
};

/** Draws Valheim's start-screen scene from the game's own camera, lights and fog. */
export async function createValheimScene(canvas: HTMLCanvasElement): Promise<ValheimScene | null> {
	const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
	if (!gl) return null;

	const [{ meta, vertices, indices }, sheet] = await Promise.all([
		loadMeta(),
		loadImage('/images/valheim/menu-textures.png')
	]);

	const tex = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
	gl.texImage3D(
		gl.TEXTURE_2D_ARRAY,
		0,
		gl.RGBA,
		meta.layer,
		meta.layer,
		meta.layers,
		0,
		gl.RGBA,
		gl.UNSIGNED_BYTE,
		sheet
	);
	gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
	gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

	const models = program(gl, MODEL_VS, MODEL_FS);
	const flames = program(gl, FLAME_VS, FLAME_FS);
	const sparks = program(gl, SPARK_VS, SPARK_FS);
	const smoke = program(gl, SMOKE_VS, SMOKE_FS);
	const glowPoints = program(gl, GLOW_POINT_VS, GLOW_POINT_FS);
	const glow = program(gl, GLOW_VS, GLOW_FS);
	const sky = program(gl, FULL_VS, SKY_FS);
	const bright = program(gl, FULL_VS, BRIGHT_FS);
	const blur = program(gl, FULL_VS, BLUR_FS);
	const composite = program(gl, FULL_VS, COMPOSITE_FS);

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
	const sun = meta.lights.find((l) => l.type === 'directional');
	const sunDir = sun ? normalize(sun.direction.map((v) => -v)) : [0, 0.2, -1];
	const lightList = meta.lights.slice(0, MAX_LIGHTS);
	const lightPos = new Float32Array(MAX_LIGHTS * 4);
	const lightColor = new Float32Array(MAX_LIGHTS * 4);
	const lightDir = new Float32Array(MAX_LIGHTS * 4);
	lightList.forEach((l, i) => {
		lightPos.set([...l.position, l.type === 'directional' ? -1 : l.range], i * 4);
		lightColor.set([...l.color, l.intensity], i * 4);
		const cone = l.type === 'spot' ? Math.cos(((l.angle / 2) * Math.PI) / 180) : 0;
		lightDir.set([...normalize(l.direction), cone], i * 4);
	});

	const corners = new Float32Array([
		-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5
	]);
	const seeds = (count: number, salt: number) => {
		const s = new Float32Array(count * 4);
		for (let i = 0; i < count; i++)
			s.set([hash(i, salt), i / count, hash(i, salt + 1) * 10, hash(i, salt + 2) * 10], i * 4);
		return s;
	};
	const flameVao = gl.createVertexArray();
	gl.bindVertexArray(flameVao);
	buffer(gl, flames, corners, [['aCorner', 2]]);
	buffer(gl, flames, seeds(FLAMES, 50), [['aSeed', 4]], 1);
	const glowData: number[] = [];
	for (const g of meta.glows ?? []) {
		if (g.kind === 'chest') glowData.push(...g.position, 1);
		else
			for (const side of [-0.07, 0.07])
				glowData.push(...g.position.map((v, i) => v + g.right[i] * side), 0);
	}
	const glowPointVao = gl.createVertexArray();
	gl.bindVertexArray(glowPointVao);
	buffer(gl, glowPoints, new Float32Array(glowData), [['aGlow', 4]]);
	const smokeVao = gl.createVertexArray();
	gl.bindVertexArray(smokeVao);
	buffer(gl, smoke, corners, [['aCorner', 2]]);
	buffer(gl, smoke, seeds(SMOKE, 70), [['aSeed', 4]], 1);
	const sparkVao = gl.createVertexArray();
	gl.bindVertexArray(sparkVao);
	buffer(gl, sparks, seeds(SPARKS, 60), [['aSeed', 4]]);
	const glowVao = gl.createVertexArray();
	gl.bindVertexArray(glowVao);
	buffer(gl, glow, corners, [['aCorner', 2]]);
	const fullVao = gl.createVertexArray();
	gl.bindVertexArray(fullVao);
	buffer(gl, sky, new Float32Array([-1, -1, 3, -1, -1, 3]), [['aCorner', 2]]);

	type Target = { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number };
	const target = (w: number, h: number): Target => {
		const t = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		const fb = gl.createFramebuffer()!;
		gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
		return { fb, tex: t, w, h };
	};
	const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);
	const msFb = gl.createFramebuffer();
	const msColor = gl.createRenderbuffer();
	const msDepth = gl.createRenderbuffer();
	let sceneTarget: Target | null = null;
	let bloomA: Target | null = null;
	let bloomB: Target | null = null;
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

	const cam = meta.camera.matrix;
	const baseEye = [cam[12], cam[13], cam[14]];
	const forward = normalize([cam[8], cam[9], cam[10]]);
	const s = meta.settings;
	let aspect = 1;

	return {
		resize(width, height) {
			canvas.width = width;
			canvas.height = height;
			aspect = width / Math.max(height, 1);
			gl.bindRenderbuffer(gl.RENDERBUFFER, msColor);
			gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, width, height);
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
			for (const t of [sceneTarget, bloomA, bloomB]) freeTarget(t);
			sceneTarget = target(width, height);
			bloomA = target(Math.max(1, width >> 2), Math.max(1, height >> 2));
			bloomB = target(Math.max(1, width >> 2), Math.max(1, height >> 2));
		},
		render(time) {
			if (!sceneTarget || !bloomA || !bloomB) return;
			const t = time / 1000;
			const eye = [
				baseEye[0] + Math.sin(t * 0.05) * 0.4,
				baseEye[1] + Math.sin(t * 0.07) * 0.15,
				baseEye[2] + Math.sin(t * 0.04) * 0.4
			];
			const look = [
				eye[0] + forward[0],
				eye[1] + forward[1] + Math.sin(t * 0.03) * 0.01,
				eye[2] + forward[2] + Math.sin(t * 0.045) * 0.02
			];
			// Unity's 60° is vertical; narrow screens widen it so the fire stays in view.
			const fov = ((meta.camera.fov * Math.PI) / 180) * Math.max(1, Math.min(1.6, 1.3 / aspect));
			const view = lookAt(eye, look);
			const viewProj = multiply(perspective(fov, aspect, 0.3, 2500), view);
			const level =
				0.88 + Math.sin(t * 9.3) * 0.05 + Math.sin(t * 13.7) * 0.04 + Math.sin(t * 3.1) * 0.04;

			gl.bindFramebuffer(gl.FRAMEBUFFER, msFb);
			gl.viewport(0, 0, sceneTarget.w, sceneTarget.h);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
			gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
			gl.disable(gl.BLEND);
			gl.disable(gl.CULL_FACE);

			gl.disable(gl.DEPTH_TEST);
			gl.useProgram(sky);
			gl.uniformMatrix4fv(u(sky, 'uInvViewProj'), false, inverseViewProj(fov, aspect, view));
			gl.uniform3fv(u(sky, 'uSun'), sunDir);
			gl.uniform3fv(u(sky, 'uFog'), s.fog);
			gl.bindVertexArray(fullVao);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.enable(gl.DEPTH_TEST);

			use(models, viewProj, eye, t, level);
			gl.uniform1i(u(models, 'uLightCount'), lightList.length);
			gl.uniform4fv(u(models, 'uLightPos'), lightPos);
			gl.uniform4fv(u(models, 'uLightColor'), lightColor);
			gl.uniform4fv(u(models, 'uLightDir'), lightDir);
			gl.uniform3fv(u(models, 'uAmbientSky'), s.ambientSky);
			gl.uniform3fv(u(models, 'uAmbientEquator'), s.ambientEquator);
			gl.uniform3fv(u(models, 'uAmbientGround'), s.ambientGround);
			gl.uniform3fv(u(models, 'uFog'), s.fog);
			gl.uniform1f(u(models, 'uFogDensity'), s.fogDensity * 0.55);
			gl.uniform3fv(u(models, 'uSunDir'), sunDir);
			gl.uniform1f(u(models, 'uSunShadow'), 0.5);
			const modeOf = (g: (typeof groups)[number]) => meta.models[g.model][0]?.blend;
			const drawGroups = (list: typeof groups) => {
				for (const g of list) {
					const mode = modeOf(g);
					gl.uniform1i(u(models, 'uMode'), mode === 'fog' ? 1 : mode === 'sky' ? 2 : 0);
					const ground = meta.terrain.includes(g.model);
					const clutter = g.model.startsWith('clutter_');
					const x = meta.extra;
					gl.uniform4f(u(models, 'uGround'), ground ? x.forest : -1, x.forestDark, x.moss, x.dirt);
					const solid = ground || meta.models[g.model].some((p) => p.moss !== undefined);
					gl.uniform1f(u(models, 'uSway'), clutter ? 0.08 : solid ? 0 : 0.0012);
					gl.uniform1f(u(models, 'uFade'), clutter ? 70 : 0);
					gl.bindVertexArray(g.vao);
					for (const part of meta.models[g.model]) {
						gl.uniform1f(u(models, 'uLayer'), part.texture);
						gl.uniform3fv(u(models, 'uColor'), TINT[g.model] ?? part.color.slice(0, 3));
						gl.uniform1f(u(models, 'uMoss'), part.moss ?? -1);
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
			gl.depthMask(false);
			drawGroups(groups.filter((g) => modeOf(g) === 'sky'));
			gl.disable(gl.BLEND);
			gl.depthMask(true);
			drawGroups(groups.filter((g) => !modeOf(g)));
			gl.enable(gl.BLEND);
			gl.depthMask(false);
			drawGroups(groups.filter((g) => modeOf(g) === 'fog'));
			gl.depthMask(true);

			gl.enable(gl.BLEND);
			gl.blendFunc(gl.ONE, gl.ONE);
			gl.depthMask(false);
			gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
			use(smoke, viewProj, eye, t, level);
			gl.bindVertexArray(smokeVao);
			gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, SMOKE);
			gl.blendFunc(gl.ONE, gl.ONE);
			use(glowPoints, viewProj, eye, t, level);
			gl.bindVertexArray(glowPointVao);
			gl.drawArrays(gl.POINTS, 0, glowData.length / 4);
			use(glow, viewProj, eye, t, level);
			gl.bindVertexArray(glowVao);
			gl.drawArrays(gl.TRIANGLES, 0, 6);
			use(flames, viewProj, eye, t, level);
			gl.uniform1f(u(flames, 'uLayer'), meta.extra.flipbook);
			gl.bindVertexArray(flameVao);
			gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, FLAMES);
			use(sparks, viewProj, eye, t, level);
			gl.uniform1f(u(sparks, 'uLayer'), meta.extra.spark);
			gl.bindVertexArray(sparkVao);
			gl.drawArrays(gl.POINTS, 0, SPARKS);
			gl.depthMask(true);
			gl.disable(gl.BLEND);
			gl.disable(gl.DEPTH_TEST);

			const { w, h } = sceneTarget;
			gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msFb);
			gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sceneTarget.fb);
			gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
			pass(bright, bloomA, sceneTarget.tex, bloomA.w, bloomA.h);
			for (let i = 0; i < 3; i++) {
				gl.useProgram(blur);
				gl.uniform2f(u(blur, 'uStep'), 1 / bloomA.w, 0);
				pass(blur, bloomB, bloomA.tex, bloomA.w, bloomA.h);
				gl.useProgram(blur);
				gl.uniform2f(u(blur, 'uStep'), 0, 1 / bloomA.h);
				pass(blur, bloomA, bloomB.tex, bloomA.w, bloomA.h);
			}
			const far = [0, 1, 2].map((i) => eye[i] + sunDir[i] * 1000);
			const clip = [0, 1, 3].map(
				(r) =>
					viewProj[r] * far[0] +
					viewProj[4 + r] * far[1] +
					viewProj[8 + r] * far[2] +
					viewProj[12 + r]
			);
			gl.useProgram(composite);
			gl.uniform2f(
				u(composite, 'uSunUv'),
				(clip[0] / clip[2]) * 0.5 + 0.5,
				(clip[1] / clip[2]) * 0.5 + 0.5
			);
			gl.activeTexture(gl.TEXTURE2);
			gl.bindTexture(gl.TEXTURE_2D, bloomA.tex);
			gl.uniform1i(u(composite, 'uBloom'), 2);
			pass(composite, null, sceneTarget.tex, w, h);
			gl.activeTexture(gl.TEXTURE0);
		},
		dispose() {
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}
