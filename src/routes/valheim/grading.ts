// Unity Post-processing Stack v1 bloom prefilter and colour grading, from the camera's profile.

type Curve = { keys: number[][]; zero: number };

export type GradingMeta = {
	enabled: number;
	tonemapper: number;
	postExposure: number;
	temperature: number;
	tint: number;
	hueShift: number;
	saturation: number;
	contrast: number;
	curves: Record<'master' | 'red' | 'green' | 'blue' | 'lumVSsat', Curve>;
};

export type BloomMeta = { intensity: number; threshold: number; softKnee: number };

export const CURVE_STEPS = 64;

export const GRADING_GLSL = `
uniform float uExposure;
uniform vec3 uBalance;
uniform float uContrast;
uniform float uSaturation;
uniform float uHueShift;
uniform int uTonemapper;
uniform vec4 uCurves[${CURVE_STEPS}];
uniform float uLumSat[${CURVE_STEPS}];
const mat3 LIN_2_LMS = mat3(
	3.90405e-1, 7.08416e-2, 2.31082e-2,
	5.49941e-1, 9.63172e-1, 1.28021e-1,
	8.92632e-3, 1.35775e-3, 9.36245e-1);
const mat3 LMS_2_LIN = mat3(
	2.85847e+0, -2.10182e-1, -4.18120e-2,
	-1.62879e+0, 1.15820e+0, -1.18169e-1,
	-2.48910e-2, 3.24281e-4, 1.06867e+0);
float logC(float x) {
	return x > 0.011361 ? 0.244161 * log(5.555556 * x + 0.047996) / log(10.0) + 0.386036 : 5.301883 * x + 0.092819;
}
float logCToLinear(float x) {
	return x > 0.1496582 ? (pow(10.0, (x - 0.386036) / 0.244161) - 0.047996) / 5.555556 : (x - 0.092819) / 5.301883;
}
vec3 rgbToHsv(vec3 c) {
	vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
	vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
	vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
	float d = q.x - min(q.w, q.y);
	return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-4)), d / (q.x + 1e-4), q.x);
}
vec3 hsvToRgb(vec3 c) {
	vec3 p = abs(fract(c.xxx + vec3(1.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
	return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y);
}
vec4 curveAt(float t) {
	float x = clamp(t, 0.0, 1.0) * float(${CURVE_STEPS - 1});
	int i = int(floor(x));
	return mix(uCurves[i], uCurves[min(i + 1, ${CURVE_STEPS - 1})], x - float(i));
}
float lumSatAt(float t) {
	float x = clamp(t, 0.0, 1.0) * float(${CURVE_STEPS - 1});
	int i = int(floor(x));
	return mix(uLumSat[i], uLumSat[min(i + 1, ${CURVE_STEPS - 1})], x - float(i));
}
// A fitted approximation of the ACES reference rendering and output transforms.
vec3 aces(vec3 x) {
	return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
vec3 grade(vec3 color) {
	color *= uExposure;
	color = LMS_2_LIN * ((LIN_2_LMS * color) * uBalance);
	const float midGray = 0.4135884;
	color = vec3(
		logCToLinear((logC(color.r) - midGray) * uContrast + midGray),
		logCToLinear((logC(color.g) - midGray) * uContrast + midGray),
		logCToLinear((logC(color.b) - midGray) * uContrast + midGray));
	color = max(color, 0.0);
	float lum = dot(color, vec3(0.2126, 0.7152, 0.0722));
	vec3 hsv = rgbToHsv(color);
	hsv.x = fract(hsv.x + uHueShift);
	// The grading LUT is built over LogC-encoded colour, so the curve is indexed in LogC.
	hsv.y *= uSaturation * lumSatAt(logC(lum));
	color = hsvToRgb(hsv);
	if (uTonemapper == 1) color = aces(color);
	color = clamp(color, 0.0, 1.0);
	color = vec3(curveAt(color.r).w, curveAt(color.g).w, curveAt(color.b).w);
	return vec3(curveAt(color.r).r, curveAt(color.g).g, curveAt(color.b).b);
}
`;

/** Unity's AnimationCurve.Evaluate: cubic Hermite between keys, clamped outside them. */
function evaluate(keys: number[][], t: number, fallback: number) {
	if (!keys.length) return fallback;
	if (t <= keys[0][0]) return keys[0][1];
	for (let i = 1; i < keys.length; i++) {
		const [t1, v1, inSlope] = keys[i];
		const [t0, v0, , outSlope] = keys[i - 1];
		if (t > t1) continue;
		const dt = t1 - t0;
		const s = (t - t0) / dt;
		const s2 = s * s,
			s3 = s2 * s;
		return (
			(2 * s3 - 3 * s2 + 1) * v0 +
			(s3 - 2 * s2 + s) * outSlope * dt +
			(-2 * s3 + 3 * s2) * v1 +
			(s3 - s2) * inSlope * dt
		);
	}
	return keys[keys.length - 1][1];
}

function lms(x: number, y: number) {
	const X = x / y;
	const Z = (1 - x - y) / y;
	return [
		0.7328 * X + 0.4296 - 0.1624 * Z,
		-0.7036 * X + 1.6975 + 0.0061 * Z,
		0.003 * X + 0.0136 + 0.9834 * Z
	];
}

/** White balance multipliers in LMS space for the profile's temperature and tint. */
function whiteBalance(temperature: number, tint: number) {
	const t1 = temperature / 100;
	const t2 = tint / 100;
	const x = 0.31271 - t1 * (t1 < 0 ? 0.1 : 0.05);
	const y = 2.87 * x - 3 * x * x - 0.27509507 + t2 * 0.05;
	const target = lms(x, y);
	const d65 = [0.949237, 1.03542, 1.08728];
	return d65.map((w, i) => w / target[i]);
}

export function gradingUniforms(g: GradingMeta) {
	const curves = new Float32Array(CURVE_STEPS * 4);
	const lumSat = new Float32Array(CURVE_STEPS);
	for (let i = 0; i < CURVE_STEPS; i++) {
		const t = i / (CURVE_STEPS - 1);
		curves.set(
			[
				evaluate(g.curves.red.keys, t, t),
				evaluate(g.curves.green.keys, t, t),
				evaluate(g.curves.blue.keys, t, t),
				evaluate(g.curves.master.keys, t, t)
			],
			i * 4
		);
		// Saturation curves are centred on 0.5, which leaves saturation unchanged.
		lumSat[i] = evaluate(g.curves.lumVSsat.keys, t, g.curves.lumVSsat.zero) * 2;
	}
	return {
		exposure: Math.pow(2, g.postExposure),
		balance: whiteBalance(g.temperature, g.tint),
		contrast: g.contrast,
		saturation: g.saturation,
		hueShift: g.hueShift / 360,
		tonemapper: g.tonemapper,
		curves,
		lumSat
	};
}

/** Bloom prefilter threshold and soft-knee curve, with the threshold converted to linear. */
export function bloomPrefilter(b: BloomMeta) {
	const threshold = Math.pow(b.threshold, 2.2);
	const knee = threshold * b.softKnee + 1e-5;
	return { threshold, curve: [threshold - knee, knee * 2, 0.25 / knee] };
}
