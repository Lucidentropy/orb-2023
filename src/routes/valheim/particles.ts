// Unity particle systems from the start scene, simulated statelessly on the GPU from their exported
// module settings: each slot is a particle that is reborn every (slots / rate) seconds.

type Range = [number, number];
type Axes = { x: Range; y: Range; z: Range; world: boolean };
type Gradient = { colors: number[][]; alpha: number[][] };

export type ParticleSystemMeta = {
	name: string;
	matrix: number[];
	max: number;
	scaling: number;
	life: Range;
	speed: Range;
	size: Range;
	sizeY?: Range;
	rotation: Range;
	gravity: Range;
	color: [number[], number[]];
	rate: Range;
	shape: {
		enabled: number;
		type: number;
		radius: number;
		radiusThickness: number;
		angle: number;
		scale: number[];
		position: number[];
		rotation: number[];
	};
	sizeOverLife?: number[][];
	colorOverLife?: Gradient;
	customColor?: Gradient;
	customColor2?: Gradient;
	spin?: Range;
	velocity?: Axes;
	force?: Axes;
	noise?: { strength: Range; frequency: number; scroll: Range };
	sheet?: { tiles: number[]; frame: number[][]; cycles: number };
	render: {
		material: string;
		shader: string;
		texture: number;
		tint: number[];
		tintDoubled: boolean;
		floats: Record<string, number>;
		mode: number;
		maxSize: number;
		lengthScale: number;
	};
};

const KEYS = 8;

export const PARTICLE_VS = (common: string, light: string) => `${common}
${light}
in vec2 aCorner;
in vec4 aSeed;
uniform mat4 uEmitter;
uniform vec2 uLife, uSpeed, uSize, uSizeY, uRot0, uSpin, uGravity;
uniform vec4 uColorA, uColorB;
uniform float uRate, uSlots;
uniform int uShapeType;
uniform vec3 uShape;
uniform vec3 uShapeScale;
uniform mat4 uShapeMatrix;
uniform vec3 uVelMin, uVelMax, uForceMin, uForceMax;
uniform vec2 uWorldAxes;
uniform vec3 uNoise;
uniform vec2 uSizeKeys[${KEYS}];
uniform int uSizeCount;
uniform vec4 uColorKeys[${KEYS}];
uniform int uColorCount;
uniform vec2 uAlphaKeys[${KEYS}];
uniform int uAlphaCount;
uniform vec4 uCustomKeys[${KEYS}];
uniform int uCustomCount;
uniform vec4 uCustom2Keys[${KEYS}];
uniform int uCustom2Count;
uniform vec3 uSheet;
uniform vec2 uFrameKeys[${KEYS}];
uniform int uFrameCount;
uniform int uRenderMode;
uniform float uLengthScale, uMaxSize, uTanHalfFov;
uniform vec3 uCamRight, uCamUp;
out vec2 vUv;
out vec4 vColor;
out vec3 vCustom;
out vec3 vCustom2;
out vec3 vWorld;
out vec3 vLocalLight;
out vec3 vSunLight;
uniform int uMaterial;
uniform vec2 uWrap;
float h(float cycle, float n) {
	return fract(sin(dot(vec3(aSeed.x, cycle, n), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}
float curve(vec2 keys[${KEYS}], int count, float t) {
	if (count == 0) return 1.0;
	float v = keys[0].y;
	for (int i = 1; i < ${KEYS}; i++) {
		if (i >= count) break;
		if (t <= keys[i].x) return mix(keys[i - 1].y, keys[i].y, clamp((t - keys[i - 1].x) / max(keys[i].x - keys[i - 1].x, 1e-5), 0.0, 1.0));
		v = keys[i].y;
	}
	return v;
}
vec3 ramp(vec4 keys[${KEYS}], int count, float t) {
	if (count == 0) return vec3(1.0);
	vec3 v = keys[0].yzw;
	for (int i = 1; i < ${KEYS}; i++) {
		if (i >= count) break;
		if (t <= keys[i].x) return mix(keys[i - 1].yzw, keys[i].yzw, clamp((t - keys[i - 1].x) / max(keys[i].x - keys[i - 1].x, 1e-5), 0.0, 1.0));
		v = keys[i].yzw;
	}
	return v;
}
void main() {
	float clock = uTime + 1000.0 - aSeed.x / max(uRate, 1e-4);
	float period = uSlots / max(uRate, 1e-4);
	float cycle = uRate > 0.0 ? floor(clock / period) : 0.0;
	float age = uRate > 0.0 ? clock - cycle * period : uTime;
	float life = mix(uLife.x, uLife.y, h(cycle, 1.0));
	if (age > life) {
		gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
		return;
	}
	float k = clamp(age / life, 0.0, 1.0);

	vec3 p = vec3(0.0);
	vec3 dir = vec3(0.0, 0.0, 1.0);
	if (uShapeType == 5) {
		p = (vec3(h(cycle, 2.0), h(cycle, 3.0), h(cycle, 4.0)) - 0.5) * uShapeScale;
	} else if (uShapeType == 0 || uShapeType == 2) {
		float z = h(cycle, 2.0) * 2.0 - 1.0;
		if (uShapeType == 2) z = abs(z);
		float a = h(cycle, 3.0) * 6.2831853;
		dir = vec3(sqrt(1.0 - z * z) * cos(a), sqrt(1.0 - z * z) * sin(a), z);
		float inner = 1.0 - uShape.y;
		p = dir * uShape.x * mix(inner, 1.0, pow(h(cycle, 4.0), 1.0 / 3.0)) * uShapeScale;
	} else if (uShapeType == 4) {
		float a = h(cycle, 2.0) * 6.2831853;
		float inner = 1.0 - uShape.y;
		float r = sqrt(mix(inner * inner, 1.0, h(cycle, 3.0)));
		vec2 disk = vec2(cos(a), sin(a)) * r;
		p = vec3(disk * uShape.x, 0.0) * uShapeScale;
		dir = normalize(vec3(disk * tan(uShape.z), 1.0));
	}
	if (uShapeType >= 0) {
		p = (uShapeMatrix * vec4(p, 1.0)).xyz;
		dir = mat3(uShapeMatrix) * dir;
	}
	vec3 v0 = dir * mix(uSpeed.x, uSpeed.y, h(cycle, 5.0));
	vec3 vel = mix(uVelMin, uVelMax, vec3(h(cycle, 6.0), h(cycle, 7.0), h(cycle, 8.0)));
	vec3 force = mix(uForceMin, uForceMax, vec3(h(cycle, 9.0), h(cycle, 10.0), h(cycle, 11.0)));
	vec3 local = p + v0 * age;
	vec3 localVel = v0;
	if (uWorldAxes.x < 0.5) { local += vel * age; localVel += vel; }
	if (uWorldAxes.y < 0.5) { local += 0.5 * force * age * age; localVel += force * age; }
	vec3 world = (uEmitter * vec4(local, 1.0)).xyz;
	vec3 worldVel = mat3(uEmitter) * localVel;
	if (uWorldAxes.x > 0.5) { world += vel * age; worldVel += vel; }
	if (uWorldAxes.y > 0.5) { world += 0.5 * force * age * age; worldVel += force * age; }
	float gravity = mix(uGravity.x, uGravity.y, h(cycle, 12.0)) * 9.81;
	world.y -= 0.5 * gravity * age * age;
	worldVel.y -= gravity * age;
	// Unity's noise module is curl noise; this is a smooth periodic stand-in of the same strength.
	if (uNoise.x > 0.0) {
		vec3 q = world * uNoise.y + uTime * uNoise.z + aSeed.yzw * 6.2831853;
		world += uNoise.x * vec3(sin(q.y + q.z * 1.3), sin(q.z + q.x * 1.7), sin(q.x + q.y * 1.1)) * min(age, 1.0);
	}

	float sizeCurve = curve(uSizeKeys, uSizeCount, k);
	float pick = h(cycle, 13.0);
	vec2 size = vec2(mix(uSize.x, uSize.y, pick), mix(uSizeY.x, uSizeY.y, pick)) * sizeCurve;
	float dist = length(world - uEye);
	size = min(size, vec2(uMaxSize * 2.0 * dist * uTanHalfFov));
	float angle = mix(uRot0.x, uRot0.y, h(cycle, 14.0)) + mix(uSpin.x, uSpin.y, h(cycle, 15.0)) * age;
	vec2 c = aCorner;
	vec3 right, up;
	if (uRenderMode == 1) {
		vec3 toEye = normalize(uEye - world);
		up = normalize(worldVel + vec3(0.0, 1e-5, 0.0));
		right = normalize(cross(up, toEye));
		size.y *= uLengthScale;
	} else {
		c = vec2(cos(angle) * c.x - sin(angle) * c.y, sin(angle) * c.x + cos(angle) * c.y);
		if (uRenderMode == 2) {
			right = vec3(1.0, 0.0, 0.0);
			up = vec3(0.0, 0.0, 1.0);
		} else if (uRenderMode == 3) {
			up = vec3(0.0, 1.0, 0.0);
			right = normalize(cross(up, uEye - world));
		} else {
			right = uCamRight;
			up = uCamUp;
		}
	}
	vWorld = world + right * c.x * size.x + up * c.y * size.y;
	// Exported textures have v flipped (v = 1 - v in Unity), so the quad's top samples v = 0.
	vec2 uv = vec2(aCorner.x + 0.5, 0.5 - aCorner.y);
	if (uSheet.x > 0.0) {
		float frames = uSheet.x * uSheet.y;
		float f = mod(floor(curve(uFrameKeys, uFrameCount, fract(k * uSheet.z)) * frames), frames);
		uv = (vec2(mod(f, uSheet.x), floor(f / uSheet.x)) + clamp(uv, 0.01, 0.99)) / uSheet.xy;
	}
	vUv = uv;
	vec4 start = mix(uColorA, uColorB, h(cycle, 16.0));
	vColor = vec4(start.rgb * ramp(uColorKeys, uColorCount, k), start.a * curve(uAlphaKeys, uAlphaCount, k));
	vCustom = ramp(uCustomKeys, uCustomCount, k);
	vCustom2 = uCustom2Count > 0 ? ramp(uCustom2Keys, uCustom2Count, k) : vCustom;
	vLocalLight = vSunLight = vec3(0.0);
	if (uMaterial == 1) {
		// Lit particles on a camera-facing card. Custom/LitParticles lights the card by
		// mix(N·L, 1, 1 - _LightNormalFactor); the Lux shader uses wrapped diffuse and translucency.
		vec3 n = normalize(uEye - vWorld);
		vec3 front = localLights(n, vWorld);
		vec3 back = localLights(-n, vWorld);
		float facing = dot(n, uSunDir);
		float sunFront = max(facing, 0.0), sunBack = max(-facing, 0.0);
		vLocalLight = toLinear(uAmbientSky) + mix(front, 0.5 * (front + back), uWrap.x) + back * uWrap.y;
		vSunLight = uSunColor * (mix(sunFront, 0.5 * (sunFront + sunBack), uWrap.x) + sunBack * uWrap.y);
	}
	gl_Position = uViewProj * vec4(vWorld, 1.0);
}`;

export const PARTICLE_FS = (common: string, light: string) => `${common}
${light}
in vec2 vUv;
in vec4 vColor;
in vec3 vCustom;
in vec3 vCustom2;
in vec3 vWorld;
in vec3 vLocalLight;
in vec3 vSunLight;
uniform float uLayer;
uniform bool uMipmapped;
uniform int uMaterial;
uniform vec4 uTint;
uniform vec4 uChannels;
uniform vec3 uFade;
uniform float uSoftNear;
uniform bool uUseFog;
uniform highp sampler2D uSceneDepth;
uniform int uDepthScale;
uniform vec2 uClipPlanes;
out vec4 outColor;
float fogVisibility() {
	float depth = max((2.0 * gl_FragCoord.z - 1.0) / gl_FragCoord.w, 0.0);
	float d = depth * uFogDensity;
	if (uFogMode == 1) return clamp((uFogRange.y - depth) / (uFogRange.y - uFogRange.x), 0.0, 1.0);
	return uFogMode == 2 ? exp(-d) : uFogMode == 3 ? exp(-d * d) : 1.0;
}
void main() {
	// Textures imported without mipmaps (the fire's flipbook) are always sampled at full size.
	vec4 tex = uMipmapped ? texture(uTex, vec3(vUv, uLayer)) : textureLod(uTex, vec3(vUv, uLayer), 0.0);
	float near = uClipPlanes.x, far = uClipPlanes.y;
	float background = near * far / mix(far, near, texelFetch(uSceneDepth, ivec2(gl_FragCoord.xy) * uDepthScale, 0).r);
	float eye = 1.0 / gl_FragCoord.w;
	// The game's soft particles: fully faded within _SoftNearFade of the geometry behind them.
	float soft = uFade.x > 0.0 ? clamp((background - eye - uSoftNear) / uFade.x, 0.0, 1.0) : 1.0;
	float camera = uFade.z > uFade.y ? clamp((eye - uFade.y) / (uFade.z - uFade.y), 0.0, 1.0) : 1.0;
	float fade = eye > background ? 0.0 : soft * camera;
	if (uMaterial == 2) {
		// Custom/Gradient Mapped Particle: the flipbook value scales the custom-data colour.
		float g = tex[int(uChannels.x)];
		float a = vColor.a * (uChannels.y > 0.5 ? g : 1.0) * fade;
		// Custom vertex streams reach the shader raw; vertex colours and the sRGB texture are linearised.
		// From the game's compiled shader: the two custom streams are the gradient's bright and dark
		// ends, mixed by the texture value, then scaled by it.
		// The flipbook is gradient data, used as stored rather than converted from sRGB.
		// Hand-set colours: deep yellow centres with orange edges, fading with the game's colour ramp.
		float life = vCustom.r / 2.0;
		vec3 core = vec3(1.0, 0.72, 0.08) * life;
		vec3 rim = vec3(0.95, 0.34, 0.02) * life;
		vec3 gradient = mix(core, rim, 1.0 - g) * g;
		outColor = vec4(gradient * toLinear(vColor.rgb) * vColor.a * fade, a);
		return;
	}
	vec4 c = vec4(vColor.rgb * uTint.rgb, vColor.a * uTint.a);
	float alpha = uChannels.z > 2.5 ? tex.a : tex[int(uChannels.z)];
	c.rgb *= tex.rgb;
	c.a *= alpha * fade;
	if (uMaterial == 1) {
		if (c.a < 0.001) discard;
		vec3 lit = vLocalLight + vSunLight * sunVisibility(vec3(0.0), vWorld);
		vec3 radiance = toLinear(c.rgb) * lit;
		outColor = finish(mix(fogColorAt(vWorld), radiance, fogVisibility()));
		outColor.a = c.a;
		return;
	}
	c.rgb = toLinear(c.rgb);
	if (uUseFog) {
		float v = fogVisibility();
		c.rgb = uChannels.w > 0.5 ? c.rgb * v : mix(fogColorAt(vWorld), c.rgb, v);
	}
	outColor = c;
}`;

const BLEND: Record<number, number> = {
	0: 0, // Zero
	1: 1, // One
	2: 0x0306, // DstColor
	3: 0x0300, // SrcColor
	4: 0x0307, // OneMinusDstColor
	5: 0x0302, // SrcAlpha
	6: 0x0301, // OneMinusSrcColor
	7: 0x0304, // DstAlpha
	8: 0x0305, // OneMinusDstAlpha
	9: 0x0308, // SrcAlphaSaturate
	10: 0x0303 // OneMinusSrcAlpha
};

export function eulerZXY(deg: number[]) {
	const [x, y, z] = deg.map((d) => (d * Math.PI) / 180);
	const cx = Math.cos(x),
		sx = Math.sin(x),
		cy = Math.cos(y),
		sy = Math.sin(y),
		cz = Math.cos(z),
		sz = Math.sin(z);
	// Unity applies Z, then X, then Y.
	return [
		[cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx],
		[cx * sz, cx * cz, -sx],
		[-sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx]
	];
}

function keys(list: number[][] | undefined, width: number) {
	const out = new Float32Array(KEYS * width);
	(list ?? []).slice(0, KEYS).forEach((k, i) => out.set(k.slice(0, width), i * width));
	return { data: out, count: Math.min(list?.length ?? 0, KEYS) };
}

/** Uniform values and blend state for one exported particle system. */
export function particleSettings(p: ParticleSystemMeta) {
	const r = p.render;
	const f = r.floats;
	const legacy = r.shader.startsWith('Legacy Shaders/Particles/');
	const additive = legacy ? r.shader.includes('Additive') : (f._DstBlend ?? 10) === 1;
	const blend = legacy
		? [0x0302, additive ? 1 : 0x0303]
		: [BLEND[f._SrcBlend ?? 5], BLEND[f._DstBlend ?? 10]];
	const material = r.shader.startsWith('Custom/Gradient Mapped')
		? 2
		: r.shader === 'Custom/LitParticles' || r.shader.startsWith('Lux Lit Particles')
			? 1
			: 0;
	const tintScale = r.tintDoubled ? 2 : 1;
	// Each shader family names its soft-particle and camera-fade settings differently.
	let soft = 0;
	if (f._ZFadeDistance !== undefined) soft = f._ZFadeDistance;
	else if (f._InvFade) soft = 1 / f._InvFade;
	else if ((f._SoftParticles ?? 0) > 0 && f._SoftFadeFactor) soft = 1 / f._SoftFadeFactor;
	else if ((f._SoftParticlesEnabled ?? 0) > 0)
		soft = (f._SoftParticlesFarFadeDistance ?? 1) - (f._SoftParticlesNearFadeDistance ?? 0);
	const cameraFade =
		f._CameraFadeDistanceMax !== undefined
			? [f._CameraFadeDistanceMin ?? 0, f._CameraFadeDistanceMax]
			: [0, f._CamFadeDistance ?? 0];
	const scale = p.scaling === 2 ? 1 : Math.hypot(p.matrix[0], p.matrix[1], p.matrix[2]);
	// Hand-set: the flames are drawn 10% smaller than the game's size.
	const flameScale = p.customColor ? 0.9 : 1;
	const shapeRot = eulerZXY(p.shape.rotation);
	const shapeMatrix = [
		...shapeRot.map((row) => row[0]),
		0,
		...shapeRot.map((row) => row[1]),
		0,
		...shapeRot.map((row) => row[2]),
		0,
		...p.shape.position,
		1
	];
	const tilesX = p.sheet?.tiles[0] ?? 0;
	const slots = p.rate[1] > 0 ? Math.min(p.max, Math.ceil(p.rate[1] * p.life[1])) : p.max;
	return {
		slots,
		blend,
		depthDistance: Math.hypot(p.matrix[12], p.matrix[13], p.matrix[14]),
		material,
		layer: r.texture,
		tint: r.tint.map((c) => c * tintScale),
		channels: [
			f._GradientChannel ?? 0,
			f._GradientAsAlpha ?? 1,
			f._AlphaChannel ?? 3,
			additive ? 1 : 0
		],
		fade: [soft, ...cameraFade],
		softNear:
			r.shader.startsWith('Custom/Gradient Mapped Particle') && soft > 0
				? (f._SoftNearFade ?? 0.5)
				: 0,
		wrap: [f._WrappedDiffuse ?? 0, f._Translucency ?? 0],
		fog: material !== 2 && (f._FejdFog ?? 1) > 0,
		emitter: p.matrix,
		life: p.life,
		speed: p.speed,
		size: p.size.map((v) => v * scale * flameScale),
		sizeY: (p.sizeY ?? p.size).map((v) => v * scale * flameScale),
		rot0: p.rotation,
		spin: p.spin ?? [0, 0],
		gravity: p.gravity,
		colorA: p.color[0],
		colorB: p.color[1],
		rate: p.rate[1],
		shapeType: p.shape.enabled ? p.shape.type : -1,
		shape: [p.shape.radius, p.shape.radiusThickness, (p.shape.angle * Math.PI) / 180],
		shapeScale: p.shape.scale,
		shapeMatrix,
		velMin: p.velocity ? [p.velocity.x[0], p.velocity.y[0], p.velocity.z[0]] : [0, 0, 0],
		velMax: p.velocity ? [p.velocity.x[1], p.velocity.y[1], p.velocity.z[1]] : [0, 0, 0],
		forceMin: p.force ? [p.force.x[0], p.force.y[0], p.force.z[0]] : [0, 0, 0],
		forceMax: p.force ? [p.force.x[1], p.force.y[1], p.force.z[1]] : [0, 0, 0],
		worldAxes: [p.velocity?.world ? 1 : 0, p.force?.world ? 1 : 0],
		noise: p.noise ? [p.noise.strength[1], p.noise.frequency, p.noise.scroll[1]] : [0, 0, 0],
		sizeKeys: keys(p.sizeOverLife, 2),
		colorKeys: keys(p.colorOverLife?.colors, 4),
		alphaKeys: keys(p.colorOverLife?.alpha, 2),
		customKeys: keys(p.customColor?.colors, 4),
		custom2Keys: keys(p.customColor2?.colors, 4),
		sheet: [tilesX, p.sheet?.tiles[1] ?? 0, p.sheet?.cycles ?? 1],
		frameKeys: keys(p.sheet?.frame, 2),
		renderMode: r.mode,
		lengthScale: r.lengthScale,
		maxSize: r.maxSize
	};
}
