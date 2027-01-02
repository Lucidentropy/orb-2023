import { afterPaint } from '$lib/client/afterPaint';
import { FINE_WEAPON_MODELS } from '$lib/data/orbitalVelocity/fineWeaponModels';
import { WEAPON_MODELS } from '$lib/data/orbitalVelocity/weaponModels';
import { fitted } from '$lib/data/orbitalVelocity/fittings';
import { OUTFITS } from '$lib/data/orbitalVelocity/outfits';
import { COLORS } from '$lib/data/orbitalVelocity/ships';
import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
import {
	dressedExhaust,
	FLAKES,
	exhaustSparks,
	exhaustTrail,
	RETRO_TRAIL,
	WELDING_COLOR,
	WELDING_SPARKS
} from '$lib/data/orbitalVelocity/effects';
import { ARM_GROUPS, MOUNTED_ARM } from '$lib/data/orbitalVelocity/robotArm';
import { filledLook } from '$lib/data/orbitalVelocity/capacity';
import { exhaustOf, paintedLook, type FancyExhaust } from '$lib/data/orbitalVelocity/cosmetics';
import type {
	CosmeticId,
	Hardpoint,
	LinearColor,
	ModelPart,
	Weapon,
	WeaponLook,
	ParticleStyle,
	ShipArm,
	ShipClass,
	ShipColors,
	ShipClassId,
	ShipExhaust,
	ShipFlags,
	ShipLook,
	ShipShape,
	ShipState,
	TrailStyle,
	OutfitId
} from '$lib/types/orbitalVelocity';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import { compileProgram } from './compileProgram';
import type { ShipCameraView } from './chaseCamera';
import { cropToView, drawCrop, startCrop, type Crop } from './crop';
import { DAMAGE_GLSL, scarOffset } from './damage';
import { deckHeights } from './deckHeights';
import type { Effects } from './effects/effects';
import { Trail } from './effects/trail';
import { graphics, isCalm } from './graphics';
import { GRIME_GLSL } from './grime';
import {
	armsAtRest,
	atRest,
	buildShipMesh,
	hasMovingParts,
	deleteModel,
	DETAIL_LEVELS,
	reachOf,
	SHIP_FLOATS,
	sortShip,
	uploadModel,
	uploadShip,
	uploadSorted,
	type ModelMesh,
	type SortedMesh
} from './modelMesh';
import { cockpitOf } from './cockpit';
import { nearer, poseArm, restingArm, stepArm, type ArmPose, type ArmState } from './robotArms';
import { colorLeft, PLAIN_SUNLIGHT, type ShipLight } from './lighting';
import {
	MOST_SPOT,
	MOST_SPOTS,
	MOST_HITS,
	onHull,
	Shields,
	shieldTint,
	SPOT_SECONDS,
	type HotSpot,
	type ShieldHit,
	type ShieldShell
} from './shield';
import { SURFACE_GLSL } from './surface';
import { SUN_GLSL, VIEW_TILT } from './view';
import { finishGpu, startGpu } from './gpuMeter';
import type { Stage } from './stage';
import { buildShipInWorker } from './shipMeshes';
import { drawLines } from './wireMesh';
import { splitMesh } from './wreckMesh';
import { bakeOutline, CAST_GLSL, CAST_UNIFORMS, MOST_CASTERS, ShipShadows } from './shipShadows';

/** The most canvas pixels across a ship is drawn with, unless that many of it are on screen. */
const MOST_PIXELS = 2048;
/** The fewest pixels long a ship has to be for each of `DETAIL_LEVELS`, with the detail set to high. */
const DETAIL_PIXELS = [240, 100, 0];
const IDLE_GLOW = 0.16;
/** How often each of a ship's welders throws sparks, in bursts per second. */
const SPARK_BURSTS = 0.35;
/** Pixels across a patch of haze, and how long one takes to drift by. */
const HAZE_PATCH = 260;
const HAZE_DRIFT_MS = 24000;
/** Seconds for the engines to mostly light up or die down. */
const THROTTLE_TIME = 0.12;
const LIGHT_TIME = 0.35;
/** Seconds to mostly roll into a turn or back out. */
const LEAN_TIME = 0.16;

const HULL_VERTEX = `#version 300 es
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec4 aLook;
layout(location = 4) in vec4 aFace;
uniform mat3 uRotation;
/** Half the drawn square, in model units. */
uniform float uReach;
/** How far the middle is from that of the square, as a share of half of it. */
uniform vec2 uNudge;
uniform float uPerspective;
/** Where a weapon is on the ship and how large it is. The hull itself is at 0 with a size of 1. */
uniform vec4 uMount;
/** Radians a weapon is turned from the nose. */
uniform float uAim;
/** How far the parts that spin have turned around y. */
uniform float uSpin;
/** Parts that turn flat on the deck: the x and y of the line they turn around, and how far they have turned. */
uniform vec3 uTurn;
/** A weapon's barrels turning around their own line: radians, and where that line crosses x and z. */
uniform vec3 uRoll;
/** A piece that has come off a wreck: turned by uTumble around uPivot, then moved by uDrift. */
uniform vec3 uPivot;
uniform mat3 uTumble;
uniform vec3 uDrift;
out vec3 vObject;
out vec3 vObjectNormal;
out vec3 vNormal;
out vec3 vColor;
out vec4 vLook;
out vec3 vPoint;
out vec4 vFace;
/** How far along a weapon this is, in its own units. */
out float vAlong;
void main() {
	float c = cos(uAim);
	float s = sin(uAim);
	mat3 aim = mat3(c, -s, 0.0, s, c, 0.0, 0.0, 0.0, 1.0);
	float rc = cos(uRoll.x);
	float rs = sin(uRoll.x);
	mat3 roll = mat3(rc, 0.0, rs, 0.0, 1.0, 0.0, -rs, 0.0, rc);
	vec3 line = vec3(uRoll.y, 0.0, uRoll.z);
	vObject = aim * (roll * (aPosition - line) + line) * uMount.w + uMount.xyz;
	vObjectNormal = aim * (roll * aNormal);
	vAlong = aPosition.y;
	// The hull's pattern is laid out where a part is at rest, so it turns along with it.
	float t = cos(uSpin);
	float u = sin(uSpin);
	mat3 spin = mat3(t, 0.0, u, 0.0, 1.0, 0.0, -u, 0.0, t);
	mat2 turn = mat2(cos(uTurn.z), -sin(uTurn.z), sin(uTurn.z), cos(uTurn.z));
	vec3 turned = vec3(turn * (vObject.xy - uTurn.xy) + uTurn.xy, vObject.z);
	vec3 loose = uTumble * (turned - uPivot) + uPivot + uDrift;
	vec3 p = uRotation * (spin * loose);
	vNormal = uRotation * (spin * (uTumble * vec3(turn * vObjectNormal.xy, vObjectNormal.z)));
	vColor = aColor;
	vLook = aLook;
	vPoint = p;
	vFace = aFace;
	float distance = max(0.25, 1.0 - p.z * uPerspective);
	gl_Position = vec4(p.xy / uReach + uNudge * distance, -p.z / 4.0, distance);
}`;

const HULL_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vObject;
in vec3 vObjectNormal;
in vec3 vNormal;
in vec3 vColor;
in vec4 vLook;
in vec3 vPoint;
in vec4 vFace;
in float vAlong;
/** 1 just after a weapon fired, down to 0. */
uniform float uFired;
uniform vec3 uAccent;
uniform vec3 uFaction;
/** Hull panels for each unit of the model. */
uniform float uPanels;
uniform vec3 uFlame;
uniform float uThrottle;
uniform float uPower;
uniform float uShine;
uniform float uPanelLines;
uniform float uWear;
uniform float uDamage;
/** 1 for a wreck, whose torn edges glow whether or not it has power. */
uniform float uBurning;
/** Seconds, for the energy that runs through sails. */
uniform float uTime;
uniform bool uDeckShade;
uniform bool uBellyShade;
/** Whether upright walls are left out of the deck shading. */
uniform bool uFlatShade;
uniform sampler2D uHeights;
uniform mat3 uRotation;
uniform vec3 uScar;
uniform vec3 uSky;
/** Light from a star or a planet nearby, black where there is none. */
uniform vec3 uStarFrom;
uniform vec3 uStarLight;
/** Its color as shown on screen, and its strength. */
uniform vec4 uHaze;
/** How far the haze has drifted, and how many patches of it fit from the middle of the ship to its nose. */
uniform vec3 uHazeAt;
/** Draws everything in one color, darker the farther away it is. */
uniform bool uWire;
out vec4 color;

${SUN_GLSL}

${DAMAGE_GLSL}

${SURFACE_GLSL}

${GRIME_GLSL}

${CAST_GLSL}

/** Where this is on the hull, with both sides of the ship the same. */
/** A repeatable number from 0 to 1. */
float chance(float n) {
	return fract(sin(n * 91.3458) * 47453.5453);
}

vec2 onHull() {
	vec3 side = abs(vObjectNormal);
	vec3 p = vec3(abs(vObject.x), vObject.yz);
	vec2 at = side.z > 0.6 ? p.xy : side.x > 0.6 ? p.zy : p.xz;
	return at * uPanels + vec2(0.5, 40.0);
}

/** The surface for what a part is made of. */
Surface surfaceOf(int material, vec2 at) {
	if (material == 1) return container(vFace.xy, vFace.zw);
	if (material == 0) return plates(at);
	if (material >= 4) return Surface(0.0, 1.0, 0.35, vec2(0.0));
	float soft = fwidth(at.x);
	Surface s = Surface(0.0, 1.0, 1.0, vec2(0.0));
	if (material == 2) {
		s.tone += streaks(at, soft) * 0.7;
		s.shine = 1.6;
	} else s.tone += (noise(vec3(at * 1.6, 5.0)) - 0.5) * 0.6 * (1.0 - smoothstep(0.3, 1.0, soft));
	return s;
}

// Repeated details on a single quad. Fade to the average coverage below a pixel
// so windows and cooling fins don't crawl as the ship turns.
vec3 machinery(vec3 lit, int kind) {
	vec2 p = vFace.z > vFace.w ? vFace.xy : vFace.yx;
	vec2 halfSize = vec2(max(vFace.z, vFace.w), min(vFace.z, vFace.w));
	if (halfSize.y <= 0.0) return lit;
	if (kind == 4) {
		vec2 count = max(vec2(1.0), floor(2.0 * halfSize / vec2(0.005, 0.006)));
		vec2 cell = (0.5 + 0.5 * p / halfSize) * count;
		vec2 blur = min(fwidth(cell), vec2(1.0));
		vec2 edge = abs(fract(cell) - 0.5);
		vec2 pane = 1.0 - smoothstep(vec2(0.21, 0.14), vec2(0.32, 0.26) + 0.22 * blur, edge);
		float clear = 1.0 - smoothstep(0.35, 1.1, max(blur.x, blur.y));
		float group = hash(floor(cell / vec2(5.0, 1.0)) + count);
		float on = step(0.42, hash(floor(cell)) + 0.3 * group);
		vec3 lamp = mix(vec3(0.38, 0.74, 1.0), vColor, smoothstep(0.3, 0.54, group));
		return lit * 0.018 + lamp * mix(0.075, pane.x * pane.y * on, clear) * uPower;
	}
	if (kind == 5) {
		float row = p.x * 220.0;
		float clear = 1.0 - smoothstep(0.28, 0.85, fwidth(row));
		float vane = smoothstep(0.35, 0.95, fract(row));
		float rim = smoothstep(0.7, 1.0, abs(p.y) / halfSize.y);
		return lit * mix(0.42, 0.07 + 1.25 * vane, clear) * (1.0 - 0.7 * rim);
	}
	// Longitudinal ribs on the outside and inside of a flared bell.
	float across = abs(p.y) / halfSize.y;
	float rib = smoothstep(0.52, 0.85, across);
	float clear = 1.0 - smoothstep(0.4, 1.5, fwidth(p.y) / halfSize.y);
	return lit * mix(0.82, 0.42 + 1.45 * rib, clear);
}

/** Glowing solar cloth, lit from inside: bright seams between its panels, and veins that gather where it's held. */
vec4 sail(vec3 normal) {
	float reached = vFace.y;
	float seam = abs(fract(vFace.x + 0.5) - 0.5);
	float seams = 1.0 - smoothstep(0.0, 0.05 + 1.3 * fwidth(vFace.x), seam);
	float edge = smoothstep(0.93, 0.99, reached);
	float held = pow(1.0 - reached, 3.0);
	float thin = pow(1.0 - abs(normal.z), 2.0);

	// Honeycomb veins, in patches that wander.
	vec2 p = vec2(vObject.x, vObject.z + vObject.y * 0.6) * 38.0;
	vec2 grid = vec2(1.0, 1.7320508);
	vec2 a = mod(p, grid) - grid * 0.5;
	vec2 b = mod(p - grid * 0.5, grid) - grid * 0.5;
	vec2 cell = abs(dot(a, a) < dot(b, b) ? a : b);
	float wall = max(dot(cell, vec2(0.5, 0.8660254)), cell.x);
	float blur = fwidth(p.x) + fwidth(p.y);
	float veins = mix(smoothstep(0.4 - blur * 0.5, 0.47, wall), 0.22, smoothstep(0.4, 1.2, blur));
	veins *= smoothstep(0.5, 0.72, noise(vec3(vObject.xy * 7.0, vObject.z * 7.0 + uTime * 0.12)));
	float flow = pow(0.5 + 0.5 * sin(reached * 11.0 + uTime * 1.8), 8.0);

	vec3 cloth = mix(vColor, vColor.brg, smoothstep(0.45, 1.0, reached));
	vec3 light = cloth * (0.13 + 0.3 * thin + 0.2 * abs(dot(normal, uSun)) + 0.16 * flow);
	light += cloth * (0.55 * seams + 1.1 * edge);
	light += mix(vec3(1.0, 0.72, 0.3), cloth, 0.72) * 0.75 * veins + vec3(1.0, 0.72, 0.3) * 0.75 * held;
	light *= mix(0.1, 0.85 + 0.5 * uThrottle, uPower);
	float solid = clamp(0.36 + 0.2 * thin + 0.3 * max(seams, edge) + 0.3 * (veins + held), 0.0, 0.9);
	return vec4(pow(min(light, 1.0), vec3(1.0 / 2.2)) * min(1.0, solid + 0.12), solid);
}

/** Clear glass: almost nothing seen straight on, more of a reflection at an angle, and a glint of the sun. */
vec4 pane(vec3 normal) {
	vec3 facing = normal.z < 0.0 ? -normal : normal;
	float slant = pow(1.0 - facing.z, 2.0);
	float glint = pow(max(dot(facing, normalize(uSun + vec3(0, 0, 1))), 0.0), 60.0);
	float solid = 0.1 + 0.34 * slant;
	vec3 tint = mix(vColor * 3.0, vec3(0.35, 0.5, 0.6), 0.35 + 0.4 * slant);
	vec3 shown = pow(min(tint, 1.0), vec3(1.0 / 2.2)) * solid + uSunColor * glint * 0.4 * uShine;
	return vec4(min(shown, 1.0), min(1.0, solid + glint * 0.3));
}

// Compare the deck with the local skyline at two scales, then toward the sun.
// Mip levels soften distant shadows without marching rays along the whole hull.
// Below the middle it's the same upside down.
float deckLight() {
	bool below = vObject.z < 0.0;
	vec4 side = below ? vec4(0.0, 1.0, 0.0, 0.0) : vec4(1.0, 0.0, 0.0, 0.0);
	vec2 uv = vObject.xy * vec2(1.0, 0.5) + 0.5;
	vec3 sun = uSun * uRotation;
	if (below) sun.z = -sun.z;
	vec2 stepUV = sun.xy * vec2(1.0, 0.5);
	float z = abs(vObject.z);
	float near = dot(textureLod(uHeights, uv, 2.2), side) * 0.5 - z;
	float far = dot(textureLod(uHeights, uv, 4.0), side) * 0.5 - z;
	float occlusion = smoothstep(0.0008, 0.006, near) + smoothstep(0.001, 0.019, far);
	float a = dot(textureLod(uHeights, uv + stepUV * 0.009, 1.2), side) * 0.5 - z - sun.z * 0.009;
	float b = dot(textureLod(uHeights, uv + stepUV * 0.035, 3.1), side) * 0.5 - z - sun.z * 0.035;
	float shadow = max(smoothstep(0.0, 0.006, a), smoothstep(0.0, 0.024, b));
	return (1.0 - occlusion * 0.29) * (1.0 - shadow * 0.6 * smoothstep(0.0, 0.35, sun.z));
}

void main() {
	if (uWire) {
		color = vec4(vec3(0.4, 0.8, 1.0) * mix(0.25, 1.0, smoothstep(-0.5, 0.5, vPoint.z)), 1.0);
		return;
	}
	vec3 normal = normalize(vNormal);
	int code = int(vLook.x + 0.5);
	int paint = code % 4;
	int material = code / 4;
	vec3 base = paint == 2 ? uFaction : paint == 1 ? uAccent : vColor;
	vec2 at = onHull();
	Surface surface = surfaceOf(material, at);
	vec2 rim = vFace.zw - abs(vFace.xy);
	vec2 thin = fwidth(vFace.xy) * 1.4;
	bool painted = max(vLook.y, max(vLook.z, vLook.w)) < 0.5;
	bool golden = material == 7;
	float matte = 0.0;
	float gleam = 1.0;
	if (painted) {
		vec2 laid = material == 1 ? vFace.xy : at;
		normal = tilted(normal, vPoint, laid, surface.slope * uTexture);
		base *= mix(1.0, surface.tone, uTexture);
		base *= 1.0 - 0.75 * surface.seam * (material == 1 ? uTexture : uPanelLines);
		gleam = mix(1.0, surface.shine, uTexture);
		if (material == 0 && int(uFinish + 0.5) == 6) {
			float value = clamp(dot(base, vec3(0.3, 0.6, 0.1)) * 1.8, 0.3, 1.1);
			base = mix(base, vec3(0.95, 0.52, 0.1) * value, uTexture);
		}
		// Paint is worn off along the edges.
		if (vFace.z > 0.0 && vFace.w > 0.0) {
			vec2 worn = 1.0 - smoothstep(vec2(0.0), thin, rim);
			base *= 1.0 + 0.4 * uTexture * max(worn.x, worn.y);
		}
	}
	if (uWear > 0.0 && painted && !golden)
		matte = weathered(base, vObject, vObjectNormal, vFace, uPanels, surface.seam, uScar);
	float ember = 0.0;
	float inside = 0.0;
	if (uDamage > 0.0 && vLook.w < 0.5) {
		float left = strength(vObject * 0.9 + uScar) - mix(0.2, 0.49, uDamage);
		if (left < 0.0) discard;
		float burnt = 1.0 - smoothstep(0.0, 0.05 + 0.12 * uDamage, left);
		// The far side, seen through a hole.
		inside = smoothstep(0.05, 0.2, -normal.z);
		ember = 0.7 * (1.0 - smoothstep(0.0, 0.012 + 0.02 * uBurning, left)) * max(uPower, uBurning);
		matte = max(matte, burnt);
		base = mix(base, vec3(0.012, 0.011, 0.01), burnt * 0.88);
	}
	if (material >= 8) {
		color = material == 8 ? sail(normal) : pane(normal);
		return;
	}
	float sun = max(dot(normal, uSun), 0.0) * (1.0 - inside);
	float shine = pow(max(dot(normal, normalize(uSun + vec3(0, 0, 1))), 0.0), 24.0);
	if (uCasters > 0 && sun + shine > 0.0) {
		float unshaded = 1.0 - castShadow();
		sun *= unshaded;
		shine *= unshaded;
	}
	vec3 lit = base * (vec3(2.3, 2.15, 1.95) * uSunColor * sun + vec3(0.2, 0.24, 0.33) * uSky * (0.6 + 0.4 * normal.z));
	lit += uSunColor * shine * mix(0.08, 0.9, vLook.z) * uShine * gleam * (1.0 - matte);
	// A star is so big and close that its light wraps some way around the ship.
	float starlit = max((dot(normal, uStarFrom) + 0.25) / 1.25, 0.0) * (1.0 - inside);
	float starShine = pow(max(dot(normal, normalize(uStarFrom + vec3(0, 0, 1))), 0.0), 16.0);
	lit += uStarLight * base * (2.4 * starlit + 0.12);
	lit += uStarLight * starShine * mix(0.08, 0.7, vLook.z) * uShine * gleam * (1.0 - matte);
	lit += vec3(1.0, 0.3, 0.06) * ember;
	int finish = golden ? 6 : int(uFinish + 0.5);
	vec4 mirror = golden || (material == 0 && painted) ? mirrorOf(finish) : vec4(0.0);
	float polish = golden ? 1.0 : uTexture;
	if (mirror.a > 0.0) {
		// Space has nothing to reflect but the dark, a faint glow and the lights, so that's all it shows.
		vec3 seen = reflect(vec3(0.0, 0.0, -1.0), normal);
		vec3 around = mix(vec3(0.015, 0.02, 0.03), vec3(0.16, 0.18, 0.24), 0.5 + 0.5 * seen.y);
		around += uSunColor * pow(max(dot(seen, uSun), 0.0), 48.0) * 3.0;
		around += uStarLight * pow(max(dot(seen, uStarFrom), 0.0), 24.0) * 2.5;
		if (finish == 6) {
			float sweep = seen.y * 2.6 - seen.x * 1.7 + (vPoint.y * 0.9 - vPoint.x * 0.6);
			float wave = 0.5 + 0.5 * sin(sweep * 2.4 + 0.6);
			float streak = pow(wave, 9.0) + 0.45 * pow(0.5 + 0.5 * sin(sweep * 6.1 + 2.0), 14.0);
			float up = clamp(0.35 + 0.75 * dot(normal, uSun), 0.0, 1.0);
			float bright = (0.12 + 0.5 * smoothstep(0.0, 0.7, wave)) * (0.4 + 0.75 * up);
			bright *= 0.4 + 0.9 * clamp(dot(base, vec3(0.45)), 0.0, 1.0);
			vec3 gold = mix(vec3(0.05, 0.011, 0.0005), vec3(0.86, 0.41, 0.022), smoothstep(0.02, 0.62, bright));
			gold += vec3(0.75, 0.55, 0.16) * streak * up * 0.8;
			gold *= (0.3 + 0.9 * sun) * mix(vec3(0.7), uSunColor, 0.8);
			gold += uSunColor * vec3(1.0, 0.85, 0.5) * pow(max(dot(seen, uSun), 0.0), 40.0) * sun * 1.4;
			gold += uStarLight * vec3(1.0, 0.6, 0.18) * (0.5 * starlit + starShine);
			if (golden) {
				float across = seen.x * 5.0 - seen.y * 7.0 + dot(vObject, vec3(5.0, 8.0, 0.0));
				float band = smoothstep(-0.25, 0.1, sin(across)) * (1.0 - 0.6 * smoothstep(0.55, 0.9, sin(across + 0.5)));
				gold = gold * 1.6 + uSunColor * vec3(0.85, 0.42, 0.06) * pow(max(dot(seen, uSun), 0.0), 5.0) * (0.12 + 0.45 * sun);
				gold *= mix(0.6, 1.2, band);
			}
			lit = mix(lit, gold * surface.tone, mirror.a * polish * (1.0 - matte) * (1.0 - inside));
		} else {
			vec3 hue = base / max(max(base.r, base.g), max(base.b, 0.04));
			vec3 tint = mirror.rgb * mix(vec3(1.0), hue, 0.4);
			lit = mix(lit, around * tint * surface.tone, mirror.a * uTexture * (1.0 - matte) * (1.0 - inside));
		}
	}

	if (uDeckShade && (uBellyShade || vObject.z > 0.0) && vObject.y > -0.92 && painted && !golden) {
		float shaded = smoothstep(0.0, 0.04, abs(vObject.z));
		if (uFlatShade) shaded *= smoothstep(0.3, 0.8, abs(vObjectNormal.z));
		lit *= mix(1.0, deckLight(), shaded);
	}
	// The engines light up whatever is near them and facing back.
	float near = (1.0 - smoothstep(-1.1, 0.1, vObject.y)) * (0.25 + 0.75 * max(-vObjectNormal.y, 0.0));
	lit += (base + 0.04) * uFlame * near * uThrottle * 2.2;
	if (material >= 4 && !golden) lit = machinery(lit, material);

	float lamp = vLook.y;
	if (lamp > 5.5) {
		// Each part keeps its own pace, and its twin on the other side another.
		float own = fract(lamp) * 2.5 + step(0.0, vObject.x) * 0.37;
		if (lamp > 6.5) {
			float busy = step(0.55, chance(own * 17.0 + floor(uTime * 0.4 + own * 5.0)));
			lamp = 2.2 * busy * step(0.45, chance(own * 3.0 + floor(uTime * 24.0)));
		} else {
			float beat = floor(uTime * (0.5 + 1.8 * chance(own)) + own * 9.0);
			lamp = 0.05 + 0.95 * step(0.45, chance(own * 31.0 + beat));
		}
	} else if (lamp > 4.5) {
		// Dark steel that glows for a moment after each shot.
		lit = vec3(dot(lit, vec3(0.3, 0.6, 0.1))) * 0.42;
		lamp = 1.5 * uFired;
	} else if (lamp > 3.5) lamp = 0.3 + 0.9 * pow(0.5 + 0.5 * sin(vAlong * 9.0 - uTime * 7.0), 3.0);
	else if (lamp > 2.5) lamp = 0.62 + 0.38 * sin(uTime * 2.6 + vAlong * 2.0);
	lit = mix(lit, vColor * mix(0.1, 1.3, uPower), lamp);
	lit = mix(lit, mix(uFlame, vec3(1.0), 0.25 + 0.65 * uThrottle) * (0.35 + 1.4 * uThrottle), vLook.w);
	if (vFace.z < 0.0) {
		float r = length(vFace.xy);
		float core = 1.0 - smoothstep(0.05, 0.58, r);
		float ring = 1.0 - smoothstep(0.02, 0.11, abs(r - 0.77));
		float heat = 0.28 + 0.67 * core + 0.56 * ring;
		lit = (uFlame + vec3(core * core * 0.42 + ring * 0.13)) * heat * (0.84 + 2.2 * uThrottle);
	}
	vec3 shown = pow(min(lit, 1.0), vec3(1.0 / 2.2));
	if (uHaze.a > 0.0) {
		// Thicker toward the bottom of the ship, and in slow patches that drift across it.
		float patches = noise(vec3(vPoint.xy * uHazeAt.z + uHazeAt.xy, 3.0));
		float deep = 1.0 - smoothstep(-0.12, 0.2, vPoint.z);
		shown = mix(shown, uHaze.rgb, min(0.85, uHaze.a * (0.55 + 0.7 * patches + 0.35 * deep)));
	}
	color = vec4(shown, 1.0);
}`;

const GLOW_VERTEX = `#version 300 es
uniform vec3 uPlace;
uniform float uRadius;
uniform float uReach;
uniform vec2 uNudge;
uniform float uPerspective;
out vec2 vPoint;
void main() {
	vPoint = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
	float distance = max(0.25, 1.0 - uPlace.z * uPerspective);
	gl_Position = vec4((uPlace.xy + vPoint * uRadius) / uReach + uNudge * distance, -uPlace.z / 4.0, distance);
}`;

const GLOW_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPoint;
uniform vec3 uFlame;
uniform float uStrength;
out vec4 color;
void main() {
	float light = pow(max(1.0 - length(vPoint), 0.0), 2.5);
	vec3 shown = min(pow(uFlame * light * uStrength, vec3(0.8)), 1.0);
	color = vec4(shown, max(shown.r, max(shown.g, shown.b)) * 0.7);
}`;

type Uniforms = Record<string, WebGLUniformLocation | null>;

interface ExhaustStyles {
	exhaust: ShipExhaust;
	trail: TrailStyle;
	sparks: ParticleStyle;
}

/** A shape and mesh, and the look they were made for. */
interface BuiltShip {
	look: ShipLook;
	/** The outfits shown on it, joined. */
	fit: string;
	shape: ShipShape;
	/** One for each of `DETAIL_LEVELS`, made when it's first needed. */
	meshes: (ModelMesh | undefined)[];
	/** The finest of them until it's first drawn. */
	unsent: SortedMesh | null;
	/** The same for the parts that spin. */
	spinners: (ModelMesh | undefined)[];
	/** The same for the parts that turn on the deck: one mesh, and where each group ends in it. */
	turners: (GroupsMesh | undefined)[];
	rollers: (GroupsMesh | undefined)[];
	belts: (GroupsMesh | undefined)[];
	/** The same for its arms: one mesh, with what they carry off at the end of it. */
	arms: (ArmsMesh | undefined)[];
	/** The top of its cockpit on the model, found when it first raises a flag. */
	cockpit?: Hardpoint['at'];
	heights?: WebGLTexture;
	/** What other ships are shaded by, made when it's first drawn with shadows on. */
	outline?: WebGLTexture;
	/** Its main battery, once it has been drawn, for each kind it has carried and how finely. */
	batteries?: Record<string, WeaponMesh>;
	/** Half the square it fits in however it turns, in model units. */
	reach: number;
	/** Made when something first hits it. */
	shell: ShieldShell | null;
	/** The pieces it breaks into, made when it first starts to. */
	pieces?: BuiltPiece[];
}

/** Parts that each move by themselves, in one mesh, and where each ends in it. */
interface GroupsMesh {
	mesh: ModelMesh;
	ends: number[];
}

interface ArmsMesh {
	mesh: ModelMesh;
	/** Where each group of each arm is in the mesh, and how long it is. */
	spans: [number, number][][];
	/** How much of it is there while they're at rest. */
	resting: number;
}

/** Arms to draw this frame, in the units of the ship. */
interface PosedArms {
	mesh: ArmsMesh;
	poses: { pose: ArmPose; state: ArmState }[];
	at: Hardpoint['at'];
	scale: number;
}

interface BuiltPiece {
	mesh: ModelMesh;
	pivot: [number, number, number];
	radius: number;
}

/** A piece that has come off a ship, (`dx`, `dy`) pixels from the ship's middle and turned by `tumble`, a rotation matrix by column. */
export interface LoosePiece {
	dx: number;
	dy: number;
	tumble: number[];
}

/** How a damaged ship is shown, on top of its look. */
export interface WreckLook {
	/** Holes and burns, 0 to 1. The look's own damage shows if it's more. */
	damage: number;
	/** Its power is out: no lights, no engines. */
	dark: boolean;
	/** For a ship coming apart, the pieces that are loose, by their place in `piecesOf`. */
	loose?: Map<number, LoosePiece>;
	/** Whether the rest is still there. False once only the loose pieces are left. */
	whole?: boolean;
	/** The pieces that are gone altogether, by their place in `piecesOf`. */
	gone?: Set<number>;
	/** How much its edges still glow, 0 to 1. */
	burning?: number;
	/** How much of it shows, 0 to 1. */
	shown?: number;
}

/** Pieces a ship breaks into, for its length in pixels. */
const piecesFor = (length: number) => Math.round(Math.min(20, Math.max(6, 5 + length / 35)));
const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** The colors that say whose ship it is and who it flies for. */
export interface ShipPaint {
	accent: LinearColor;
	faction: LinearColor;
}

const weakest = (spots: HotSpot[]) =>
	spots.reduce((least, spot) => (spot.level < least.level ? spot : least));

interface Motion {
	at: number;
	heading: number;
	throttle: number;
	wingSweep: number;
	/** -1 is a full left turn, 1 a full right one. */
	lean: number;
	/** One per engine, for the shape they were made for. */
	trails: Trail[];
	trailsFor: ShipShape | null;
	/** When exhaust last came out, and the part of a spark that was left over. */
	exhaustAt: number;
	sparks: number;
	/** One for each retro thruster. */
	retros: Trail[];
	/** What recently hit its shield. */
	hits: ShieldHit[];
	/** Its arms, by where they are on it, and when they last moved. */
	arms: Map<string, ArmState>;
	armsAt: number;
	/** How far its gear has come on, 0 to 1, and how many seconds its rollers have turned. */
	gear: number;
	rolled: number;
	/** The places on its shield that glow from the fire they took, and when they last faded. */
	spots: HotSpot[];
	charged: number;
}

interface WeaponMesh {
	base: ModelMesh;
	barrels: ModelMesh;
	/** Barrels that turn around `axis`, where it crosses x and z. */
	spinner?: ModelMesh;
	axis?: [number, number];
}

const meshesOf = ({ base, barrels, spinner }: WeaponMesh) =>
	spinner ? [base, barrels, spinner] : [base, barrels];

/** A weapon gets its detailed model once one of its own units is this many pixels long. */
const FINE_WEAPON_PIXELS = 12;
/** Radians a second that rotary barrels turn while firing, and in a picture of the weapon alone. */
const BARREL_SPIN = { firing: 16, shown: 2.5 };

const lookOf = ({ mount, weapon }: ShownWeapon): WeaponLook =>
	weapon?.look ?? (mount === 'heavy' ? 'battery' : mount === 'secondary' ? 'launcher' : mount);
const isCutter = ({ weapon }: ShownWeapon) => weapon?.id === 'salvage-cutter';
/** How far barrels slide back, in the weapon's own units. */
const RECOIL = 0.3;

/** What a salvage arm works on, from the middle of its ship, and how far toward it its hull goes on. */
export interface Grip {
	x: number;
	y: number;
	slack: number;
}

/** A weapon to draw on a ship. */
export interface ShownWeapon extends Hardpoint {
	/** Radians from the ship's nose. */
	aim: number;
	/** 1 just after it fired, down to 0. */
	recoil?: number;
	/** For a salvage tool, what it's working on: pixels from the middle of its ship. */
	grip?: Grip | null;
	/** Which model it has, and the color its lit parts glow in. Without one, the plain one for its mount. */
	weapon?: Pick<Weapon, 'look'> & Partial<Pick<Weapon, 'id' | 'color'>>;
}

/** About half the length of a weapon in pixels. They grow with the ship, but less than it does, so capital ships look as big as they are. */
export const weaponSize = (length: number) =>
	3 +
	Math.min(length, 300) * 0.028 +
	Math.max(0, Math.min(length, 700) - 300) * 0.011 +
	Math.max(0, length - 700) * 0.003;

/** How large a weapon is on its ship's model. */
const scaleOf = ({ size }: ShownWeapon, length: number) =>
	size ?? weaponSize(length) / (length / 2);

const VINTAGE_STEP = Math.PI / 18;

/** How far a model turns to point along a heading on screen, as the lean of the view squashes it top to bottom. */
const modelHeading = (heading: number) =>
	Math.atan2(Math.sin(heading) * Math.cos(VIEW_TILT), Math.cos(heading));

/** How far a weapon turns on its ship's model to point `aim` from the ship's nose on screen. */
const modelAim = (heading: number, aim: number) =>
	aim && modelHeading(heading + aim) - modelHeading(heading);

/** Where a spot on a turned weapon is on its ship's model. */
function onWeapon(
	[x, y, z]: Hardpoint['at'],
	aim: number,
	[right, ahead, up]: Hardpoint['at'],
	scale: number
): Hardpoint['at'] {
	const [c, s] = [Math.cos(aim) * scale, Math.sin(aim) * scale];
	return [x + right * c + ahead * s, y - right * s + ahead * c, z + up * scale];
}

/** Hull panels for each unit of a ship's model. They get larger with the ship, but less than it does. */
const panelsFor = (length: number) => length / (10 + length * 0.024);

/** How wide a ship that isn't built yet counts as when it's shot at, against its length. */
const UNBUILT_WIDTH = 0.45;

/** Built-in retro thrusters get nozzles too, on models that don't have their own. */
const withRetros = ({ hasRetroThrusters }: ShipFlags, fitting: OutfitId[]): OutfitId[] =>
	hasRetroThrusters && !fitting.includes('retro-thrusters')
		? [...fitting, 'retro-thrusters']
		: fitting;

/** A square picture of a ship on the stage: its middle and half its side, and the part of it that shows. */
interface Placement {
	crop: Crop;
	x: number;
	y: number;
	size: number;
	/** From the picture's middle to the ship's, right and up, as a share of half the picture. */
	nudge: [number, number];
}

/**
 * Places a ship's picture exactly on the stage's pixels. Anywhere between them it's blended with its
 * neighbors, so a moving ship would keep going from sharp to blurry. Null if none of it shows.
 */
function placementFor(stage: Stage, x: number, y: number, size: number): Placement | null {
	const { scale, width, height } = stage;
	const [left, top] = stage.origin;
	if (!scale) return null;
	const across = Math.min(size * 2 * scale, Math.max(width, height));
	if (across > MOST_PIXELS) {
		const [w, h] = [width / scale, height / scale];
		const detail = (scale * MOST_PIXELS) / across;
		const crop = cropToView(left / scale + x, top / scale + y, size, w, h, detail);
		return crop && { crop, x, y, size, nudge: [0, 0] };
	}
	const [atX, atY] = [left + x * scale, top + y * scale];
	const half = (Math.ceil(size * 2 * scale) + 1) / 2;
	const middleX = Math.floor(atX - size * scale) + half;
	const middleY = Math.floor(atY - size * scale) + half;
	const crop = cropToView(middleX, middleY, half, width, height, 1);
	return (
		crop && {
			crop,
			x: (middleX - left) / scale,
			y: (middleY - top) / scale,
			size: half / scale,
			nudge: [(atX - middleX) / half, (middleY - atY) / half]
		}
	);
}

/** How much of a ship's speed is toward its nose, -1 for flying straight backward. */
function alongNose({ vx, vy, angle }: ShipState): number {
	const speed = Math.hypot(vx, vy);
	return speed ? (vx * Math.sin(angle) - vy * Math.cos(angle)) / speed : 0;
}

const glowsOnly = ({ jumping, enginesLit }: ShipState) => jumping && !!enginesLit;

/** Draws ships in 3D. */
export class ShipRenderer {
	private gl: WebGL2RenderingContext;
	private hull!: WebGLProgram;
	private glow!: WebGLProgram;
	private uniforms: Uniforms = {};
	/** By ship ID for those with a look of their own, and by class for the rest. */
	private built = new Map<string, BuiltShip>();
	/** What's being built in the background, by the same keys. */
	private building = new Map<string, Promise<void>>();
	private looks = new Map<string, ShipLook>();
	private worn = new Map<
		string,
		{ key: string; look: ShipLook; exhaust: FancyExhaust | undefined }
	>();
	private fancyStyles = new Map<FancyExhaust, Map<ShipExhaust, ExhaustStyles>>();
	private fits = new Map<string, OutfitId[]>();
	private fills = new Map<
		string,
		{ full: number; mix?: number; from?: ShipLook; look?: ShipLook }
	>();
	private empty!: WebGLVertexArrayObject;
	private shields!: Shields;
	/** By weapon, each with the color it was made in. */
	private weapons = new Map<string, { color?: LinearColor; mesh: WeaponMesh }>();
	private mountedArms: (ArmsMesh | undefined)[] = [];
	private rotation = new Float32Array(9);
	private motions = new Map<string, Motion>();
	private wrecks = new Map<string, WreckLook>();
	/** The ships with their gear on, besides those that are at work on something. */
	readonly geared = new Set<string>();
	private lamps = new Map<string, Hardpoint['at'][]>();
	private burning = new Map<string, { at: Hardpoint['at']; biting: boolean }[]>();
	private styles = new Map<ShipClassId, ExhaustStyles>();
	private state: 'loading' | 'ready' | 'failed' = 'loading';
	private disposed = false;
	private casts = new ShipShadows();
	/** How hot each zone of a ship's shield is, for those with a zone warm enough to show. */
	private strains = new Map<string, number[]>();

	constructor(
		private stage: Stage,
		private ships: Record<ShipClassId, ShipClass>
	) {
		this.gl = stage.gl;
	}

	/** Whether it has finished setting up, or failed to. */
	/** How far the camera leans from straight down. Pictures outside the game lean further, for a three-quarter view. */
	viewTilt = VIEW_TILT;
	/** Whether ships roll into turns. Off for pictures that only spin in place. */
	leaning = true;
	vintage = false;
	/** Whether ships get their full detail however small they are, for pictures rather than the game. */
	finest = false;
	/** Always draws ships with this one of `DETAIL_LEVELS`, to look at it up close. */
	level: number | null = null;
	/** Draws only the lines of each ship's mesh, without the light around its engines and lamps. */
	wireframe = false;
	/** Whether ships that aren't built yet are built in the background, and left out until then. */
	lazy = false;
	/** Whether ships cast shadows on each other, which only makes sense where they share a system. */
	shadows = false;

	get ready(): boolean {
		return this.state !== 'loading';
	}

	/** Compiles the shaders and builds the ships in `only`, or every ship. Others are built when they're first needed. */
	async start(only?: readonly ShipClassId[]): Promise<void> {
		await afterPaint();
		if (this.disposed) return;
		const { gl } = this;
		try {
			this.hull = compileProgram(gl, HULL_VERTEX, HULL_FRAGMENT);
			this.glow = compileProgram(gl, GLOW_VERTEX, GLOW_FRAGMENT);
		} catch (err) {
			this.state = 'failed';
			throw err;
		}
		for (const name of [
			'uRotation',
			'uReach',
			'uNudge',
			'uPerspective',
			'uPanels',
			'uFinish',
			'uTexture',
			'uFaction',
			'uMount',
			'uAim',
			'uSpin',
			'uTurn',
			'uRoll',
			'uFired',
			'uAccent',
			'uFlame',
			'uThrottle',
			'uPower',
			'uShine',
			'uPanelLines',
			'uWear',
			'uDamage',
			'uBurning',
			'uPivot',
			'uTumble',
			'uDrift',
			'uTime',
			'uDeckShade',
			'uBellyShade',
			'uFlatShade',
			'uScar',
			'uSun',
			'uSunColor',
			'uSky',
			'uStarFrom',
			'uStarLight',
			'uHaze',
			'uHazeAt',
			'uWire',
			...CAST_UNIFORMS
		])
			this.uniforms[`hull.${name}`] = gl.getUniformLocation(this.hull, name);
		gl.useProgram(this.hull);
		for (let i = 0; i < MOST_CASTERS; i++)
			gl.uniform1i(gl.getUniformLocation(this.hull, `uCastMap${i}`), i + 1);
		for (const name of [
			'uPlace',
			'uRadius',
			'uReach',
			'uNudge',
			'uPerspective',
			'uFlame',
			'uStrength'
		])
			this.uniforms[`glow.${name}`] = gl.getUniformLocation(this.glow, name);

		this.empty = gl.createVertexArray();
		this.shields = new Shields(gl);
		const ids = only ?? (Object.keys(this.ships) as ShipClassId[]);
		await Promise.all(ids.map((id) => this.prepare(id)));
		if (this.disposed) return;
		this.state = 'ready';
	}

	/** Whether a class is built, or the look of one ship that was given its own. */
	has(id: string): boolean {
		return this.built.has(id);
	}

	/** Builds a class in the background, unless it's built already. */
	async prepare(id: ShipClassId): Promise<void> {
		if (!this.has(id)) await this.buildLater(id, this.ships[id].look, this.ships[id], []);
	}

	/** Builds a class at once, for a picture that's only drawn one time. */
	ensure(id: ShipClassId): void {
		this.build(id, this.ships[id].look, this.ships[id], []);
	}

	/** Lets go of a class until it's needed again. */
	forget(id: ShipClassId): void {
		const built = this.built.get(id);
		if (built) this.discard(built);
		this.built.delete(id);
	}

	private buildLater(
		key: string,
		look: ShipLook,
		ship: ShipClass,
		fitting: OutfitId[]
	): Promise<void> {
		const known = this.building.get(key);
		if (known) return known;
		const { id, flags, stats } = ship;
		const outfits = withRetros(flags, fitting);
		const { details, colors } = look;
		const before = this.built.get(key);
		const work = buildShipInWorker({ ship: id, details, colors, outfits, stats }).then((made) => {
			this.building.delete(key);
			if (this.disposed || this.built.get(key) !== before) return;
			// It may have left in the meantime.
			if (key !== id && ![this.looks, this.fits, this.fills].some((own) => own.has(key))) return;
			if (!made) return void this.build(key, look, ship, fitting);
			const { shape, mesh, reach } = made;
			if (before) this.discard(before);
			this.store(key, look, outfits.join(), shape, mesh, reach);
		});
		this.building.set(key, work);
		return work;
	}

	private buildWeapon(look: WeaponLook, colors: ShipColors, fine: boolean): WeaponMesh {
		const mesh = (parts: ModelPart[]) =>
			uploadModel(
				this.gl,
				buildShipMesh({ parts, engines: [], hardpoints: { guns: [], turrets: [] } }, colors)
			);
		if (!fine) {
			const { base, barrels } = WEAPON_MODELS[look];
			return { base: mesh(base), barrels: mesh(barrels) };
		}
		const { base, barrels, spinning } = FINE_WEAPON_MODELS[look];
		return {
			base: mesh(base),
			barrels: mesh(barrels),
			spinner: spinning && mesh(spinning.parts),
			axis: spinning?.axis
		};
	}

	/**
	 * Main batteries are part of the ship, so they're painted in its colors. Other weapons look the
	 * same on every ship, with their lit parts in the color of what they fire.
	 */
	private weaponMesh(shown: ShownWeapon, built: BuiltShip, fine: boolean): WeaponMesh {
		const look = lookOf(shown);
		const detail = fine ? ' fine' : '';
		if (WEAPON_MODELS[look].painted)
			return ((built.batteries ??= {})[look + detail] ??= this.buildWeapon(
				look,
				built.look.colors,
				fine
			));
		const { id, color } = shown.weapon ?? {};
		const key = (id ?? look) + detail;
		const old = this.weapons.get(key);
		// A tuned color is a new list, so this follows it.
		if (old && old.color === color) return old.mesh;
		if (old) for (const mesh of meshesOf(old.mesh)) deleteModel(this.gl, mesh);
		const mesh = this.buildWeapon(look, color ? { ...COLORS, windows: color } : COLORS, fine);
		this.weapons.set(key, { color, mesh });
		return mesh;
	}

	/** Gives one ship a look of its own, until it leaves. */
	dress(id: string, look: ShipLook): void {
		this.looks.set(id, look);
	}

	wear(id: string, shipClass: ShipClassId, worn: CosmeticId[]): void {
		const { look } = this.ships[shipClass];
		const key = worn.join();
		const old = this.worn.get(id);
		if (old?.key === key && old.look === look) return;
		if (!old && !key) return;
		const painted = paintedLook(look, worn);
		if (painted) this.looks.set(id, painted);
		else this.undress(id);
		const exhaust = exhaustOf(worn);
		this.worn.set(id, { key, look, exhaust });
	}

	lookOf(id: string, shipClass: ShipClassId): ShipLook {
		return this.looks.get(id) ?? this.ships[shipClass].look;
	}

	/** Shows a ship's outfits on its hull, for ships whose fit is known. */
	fit(id: string, outfits: OutfitId[]): void {
		this.fits.set(id, outfits);
	}

	fill(id: string, full: number, mix?: number): void {
		const old = this.fills.get(id);
		if (old?.full !== full || old.mix !== mix) this.fills.set(id, { full, mix });
	}

	private filled(id: string, look: ShipLook, { model }: ShipClass): ShipLook | null {
		const fill = this.fills.get(id);
		if (!fill || !model.capacity) return null;
		if (fill.from !== look || !fill.look) {
			fill.from = look;
			fill.look = filledLook(look, model, fill.full, fill.mix);
		}
		return fill.look;
	}

	private builtFor(id: string, ship: ShipClass): BuiltShip {
		return this.build(...this.wanted(id, ship));
	}

	/** The same, or its class without what sets it apart while it's being built in the background, or null. */
	private builtYet(id: string, ship: ShipClass): BuiltShip | null {
		const wanted = this.wanted(id, ship);
		const [key, look, , outfits] = wanted;
		const old = this.built.get(key);
		const refilling =
			!!old &&
			this.fills.has(id) &&
			old.look !== look &&
			old.look.colors === look.colors &&
			old.fit === withRetros(ship.flags, outfits).join();
		if (!this.lazy || (old && !refilling)) return this.build(...wanted);
		void this.buildLater(...wanted);
		return old ?? this.built.get(ship.id) ?? null;
	}

	private wanted(id: string, ship: ShipClass): [string, ShipLook, ShipClass, OutfitId[]] {
		const worn = this.looks.get(id);
		const own = this.filled(id, worn ?? ship.look, ship) ?? worn;
		const outfits = this.fits.get(id) ?? [];
		return [own || outfits.length ? id : ship.id, own ?? ship.look, ship, outfits];
	}

	/** The shape and mesh for a look, made again when it's replaced. */
	private build(
		key: string,
		look: ShipLook,
		{ model, stats, flags }: ShipClass,
		fitting: OutfitId[]
	): BuiltShip {
		const outfits = withRetros(flags, fitting);
		const fit = outfits.join();
		const old = this.built.get(key);
		if (old?.look === look && old.fit === fit) return old;
		if (old) this.discard(old);
		const same =
			old && old.fit === fit && JSON.stringify(old.look.details) === JSON.stringify(look.details);
		const shape = same ? old.shape : fitted(model.build(look.details), outfits, stats);
		const vertices = buildShipMesh(shape, look.colors);
		const whole = hasMovingParts(shape) ? buildShipMesh(atRest(shape), look.colors) : vertices;
		return this.store(key, look, fit, shape, sortShip(vertices), reachOf(whole, shape));
	}

	/** Keeps a ship's mesh, which goes to the graphics card when it's first drawn. */
	private store(
		key: string,
		look: ShipLook,
		fit: string,
		shape: ShipShape,
		mesh: SortedMesh,
		reach: number
	): BuiltShip {
		const built = {
			look,
			fit,
			shape,
			reach,
			unsent: mesh,
			meshes: [],
			spinners: [],
			turners: [],
			rollers: [],
			belts: [],
			arms: [],
			shell: null
		};
		this.built.set(key, built);
		return built;
	}

	private discard({
		meshes,
		spinners,
		turners,
		rollers,
		belts,
		arms,
		shell,
		heights,
		outline,
		batteries = {},
		pieces = []
	}: BuiltShip): void {
		if (heights) this.gl.deleteTexture(heights);
		if (outline) {
			this.casts.drop(outline);
			this.gl.deleteTexture(outline);
		}
		if (shell) this.shields.discard(shell);
		const guns = Object.values(batteries).flatMap(meshesOf);
		const loose = pieces.map(({ mesh }) => mesh);
		const turning = [...turners, ...rollers, ...belts, ...arms].map((moving) => moving?.mesh);
		for (const mesh of [...meshes, ...spinners, ...turning, ...guns, ...loose])
			if (mesh) deleteModel(this.gl, mesh);
	}

	/** Shows a ship as damaged, without power or coming apart, or as itself again with null. */
	wreck(id: string, look: WreckLook | null): void {
		if (look) this.wrecks.set(id, look);
		else this.wrecks.delete(id);
	}

	private piecesOfBuilt(built: BuiltShip, ship: ShipClass): BuiltPiece[] {
		if (built.pieces) return built.pieces;
		const { shape } = built;
		const parts = [...shape.parts, ...armsAtRest(shape.arms)];
		const data = buildShipMesh({ ...shape, parts }, built.look.colors, DETAIL_LEVELS[1]);
		const { count, clearFrom = count } = this.meshFor(built, 1);
		const solid = data.length / SHIP_FLOATS - (count - clearFrom);
		const seed = built.look.seed * 31 + ship.stats.length;
		built.pieces = splitMesh(data, solid, piecesFor(ship.stats.length), seed).map(
			({ data, pivot, radius }) => ({ mesh: uploadModel(this.gl, data), pivot, radius })
		);
		return built.pieces;
	}

	/** Where the middle of each piece a ship breaks into is, in pixels from the ship's, and about how big it is. */
	piecesOf(id: string, ship: ShipState): { x: number; y: number; radius: number }[] {
		if (this.state !== 'ready') return [];
		const shipClass = this.ships[ship.shipClass];
		const half = shipClass.stats.length / 2;
		return this.piecesOfBuilt(this.builtFor(id, shipClass), shipClass).map(({ pivot, radius }) => {
			const [x, y] = this.spot(id, ship, pivot);
			return { x, y, radius: radius * half };
		});
	}

	private drawnHeading(heading: number): number {
		return this.vintage ? Math.round(heading / VINTAGE_STEP) * VINTAGE_STEP : heading;
	}

	private get rolls(): boolean {
		return this.leaning && !this.vintage;
	}

	/** Pixels on screen from a ship's middle, as a place in its model, level with its middle. */
	private toModel(heading: number, dx: number, dy: number, half: number): [number, number, number] {
		const angle = modelHeading(heading);
		const [c, s] = [Math.cos(angle), Math.sin(angle)];
		const [x, y] = [dx / half, -dy / half / Math.cos(this.viewTilt)];
		return [c * x - s * y, s * x + c * y, 0];
	}

	/** A place out in the system on a ship's model. In a view from behind the ship nothing is squashed. */
	private gripOn(
		heading: number,
		dx: number,
		dy: number,
		half: number,
		view?: ShipCameraView
	): Hardpoint['at'] {
		if (!view) return this.toModel(heading, dx, dy, half);
		const [c, s] = [Math.cos(heading) / half, Math.sin(heading) / half];
		return [dx * c + dy * s, dx * s - dy * c, 0];
	}

	private meshFor(built: BuiltShip, level: number): ModelMesh {
		const { look, shape, meshes, unsent } = built;
		if (!level && unsent) {
			meshes[0] = uploadSorted(this.gl, unsent);
			built.unsent = null;
		}
		return (meshes[level] ??= uploadShip(
			this.gl,
			buildShipMesh(shape, look.colors, DETAIL_LEVELS[level])
		));
	}

	private drawMesh(mesh: ModelMesh, from: number, count: number): void {
		const { gl } = this;
		if (this.wireframe) drawLines(gl, mesh, from, count);
		else gl.drawArrays(gl.TRIANGLES, from, count);
	}

	/** The parts of a ship that spin, if it has any. */
	private spinnerFor({ look, shape, spinners }: BuiltShip, level: number): ModelMesh | null {
		if (!shape.spinning) return null;
		const { parts } = shape.spinning;
		return (spinners[level] ??= uploadShip(
			this.gl,
			buildShipMesh({ ...shape, parts, engines: [] }, look.colors, DETAIL_LEVELS[level])
		));
	}

	/** The parts of a ship that turn on its deck, if it has any, all in one mesh. */
	private groupsFor(
		{ look, shape }: BuiltShip,
		made: (GroupsMesh | undefined)[],
		moving: { parts: ModelPart[] }[] | undefined,
		level: number
	): GroupsMesh | null {
		if (!moving?.length) return null;
		return (made[level] ??= (() => {
			const groups = moving.map(({ parts }) =>
				buildShipMesh({ ...shape, parts, engines: [] }, look.colors, DETAIL_LEVELS[level])
			);
			const data = new Float32Array(groups.reduce((sum, group) => sum + group.length, 0));
			let filled = 0;
			const ends = groups.map((group) => {
				data.set(group, filled);
				filled += group.length;
				return filled / SHIP_FLOATS;
			});
			return { mesh: uploadModel(this.gl, data), ends };
		})());
	}

	/** Draws a belt that has run for some seconds. Stretches shrink away at its back end and come up again at the front. */
	private drawBelt(
		{ mesh, ends }: GroupsMesh,
		{ span: [aft, fore], z, speed }: NonNullable<ShipShape['belt']>,
		seconds: number
	): void {
		const { gl } = this;
		const long = fore - aft;
		const each = long / ends.length;
		gl.uniform1i(this.uniforms['hull.uDeckShade'], 0);
		gl.bindVertexArray(mesh.vertices);
		ends.forEach((end, i) => {
			const from = ends[i - 1] ?? 0;
			const rests = (i + 0.5) * each;
			const gone = (rests + seconds * speed) % long;
			const size = Math.min(1, Math.min(gone, long - gone) / (each * 0.499));
			gl.uniform3f(this.uniforms['hull.uPivot'], 0, fore - rests, z);
			gl.uniform3f(this.uniforms['hull.uDrift'], 0, rests - gone, 0);
			gl.uniformMatrix3fv(this.uniforms['hull.uTumble'], false, [size, 0, 0, 0, size, 0, 0, 0, size]);
			this.drawMesh(mesh, from, end - from);
		});
		gl.uniform3f(this.uniforms['hull.uPivot'], 0, 0, 0);
		gl.uniform3f(this.uniforms['hull.uDrift'], 0, 0, 0);
		gl.uniformMatrix3fv(this.uniforms['hull.uTumble'], false, IDENTITY);
	}

	private uploadArms(arms: ShipArm[], colors: ShipColors, level: number): ArmsMesh {
		const plain = { engines: [], hardpoints: { guns: [], turrets: [] } };
		const spans = arms.map((): [number, number][] => []);
		const made: Float32Array[] = [];
		let filled = 0;
		const add = (arm: number, group: number) => {
			const { parts } = arms[arm];
			const data = buildShipMesh({ ...plain, parts: parts[group] }, colors, DETAIL_LEVELS[level]);
			spans[arm][group] = [filled / SHIP_FLOATS, data.length / SHIP_FLOATS];
			made.push(data);
			filled += data.length;
		};
		const load = ARM_GROUPS.indexOf('load');
		arms.forEach((_, arm) => ARM_GROUPS.forEach((_, group) => group !== load && add(arm, group)));
		const resting = filled / SHIP_FLOATS;
		arms.forEach((_, arm) => add(arm, load));
		const data = new Float32Array(filled);
		let at = 0;
		for (const one of made) {
			data.set(one, at);
			at += one.length;
		}
		return { mesh: uploadModel(this.gl, data), spans, resting };
	}

	/**
	 * Moves a ship's arms on. Those built into its model work wherever its salvage arms do, and any
	 * other ship has an arm on each mount that carries one.
	 */
	private armsFor(
		{ shape, look, arms }: BuiltShip,
		motion: Motion,
		geared: boolean,
		level: number,
		shown: ShownWeapon[],
		half: number,
		place: (grip: Grip) => Hardpoint['at'],
		sizeOf: (weapon: ShownWeapon) => number
	): PosedArms[] {
		const now = performance.now();
		const dt = Math.min(0.1, (now - motion.armsAt) / 1000);
		motion.armsAt = now;
		const on = geared || shown.some(({ grip }) => grip);
		motion.gear += ((on ? 1 : 0) - motion.gear) * (1 - Math.exp(-dt * 2.5));
		if (!on && motion.gear < 0.01) motion.gear = 0;
		if (!isCalm()) motion.rolled += dt * motion.gear;
		const pose = (
			key: string,
			arm: ShipArm,
			at: Hardpoint['at'] | null,
			slack: number,
			index: number
		) => {
			const state = motion.arms.get(key) ?? restingArm(arm);
			motion.arms.set(key, state);
			const near = at && nearer(arm, at, slack);
			stepArm(state, arm, near, index, now / 1000, dt, isCalm(), on);
			return { pose: poseArm(arm, state), state };
		};
		const grabbers = shown.filter((one) => lookOf(one) === 'grabber');
		const cutters = shown.filter((one) => isCutter(one) && one.grip);
		if (shape.arms?.length) {
			const grip = grabbers.find(({ grip }) => grip)?.grip;
			const at = grip ? place(grip) : null;
			const slack = (grip?.slack ?? 0) / half;
			const mesh = (arms[level] ??= this.uploadArms(shape.arms, look.colors, level));
			const poses = shape.arms.map((arm, i) => {
				if (!arm.torch) return pose(`own:${i}`, arm, at, slack, i);
				const cut = cutters.find((one) => one.at[0] * arm.joints[0][0] > 0)?.grip;
				return pose(`own:${i}`, arm, cut ? place(cut) : null, 0, i);
			});
			return [{ mesh, poses, at: [0, 0, 0], scale: 1 }];
		}
		return grabbers.map((weapon, i) => {
			const [x, y, z] = weapon.at;
			const scale = sizeOf(weapon);
			const held = weapon.grip && place(weapon.grip);
			const slack = (weapon.grip?.slack ?? 0) / half / scale;
			const at: Hardpoint['at'] | null = held
				? [(held[0] - x) / scale, (held[1] - y) / scale, (held[2] - z) / scale]
				: null;
			const mesh = (this.mountedArms[level] ??= this.uploadArms([MOUNTED_ARM], COLORS, level));
			const poses = [pose(`mount:${weapon.at.join()}`, MOUNTED_ARM, at, slack, i)];
			return { mesh, poses, at: weapon.at, scale };
		});
	}

	private drawArms({ mesh: { mesh, spans, resting }, poses, at, scale }: PosedArms): void {
		const { gl } = this;
		gl.uniform4f(this.uniforms['hull.uMount'], ...at, scale);
		gl.bindVertexArray(mesh.vertices);
		if (poses.every(({ state }) => !state.work)) {
			this.drawMesh(mesh, 0, resting);
		} else {
			const inShip = ([x, y, z]: Hardpoint['at']): Hardpoint['at'] => [
				at[0] + x * scale,
				at[1] + y * scale,
				at[2] + z * scale
			];
			poses.forEach(({ pose, state }, arm) =>
				ARM_GROUPS.forEach((group, i) => {
					const [from, count] = spans[arm][i];
					if (!count || (group === 'load' && !state.holding)) return;
					const { pivot, drift, tumble } = pose.moves[group];
					gl.uniform3f(this.uniforms['hull.uPivot'], ...inShip(pivot));
					gl.uniform3f(
						this.uniforms['hull.uDrift'],
						drift[0] * scale,
						drift[1] * scale,
						drift[2] * scale
					);
					gl.uniformMatrix3fv(this.uniforms['hull.uTumble'], false, tumble);
					this.drawMesh(mesh, from, count);
				})
			);
			gl.uniform3f(this.uniforms['hull.uPivot'], 0, 0, 0);
			gl.uniform3f(this.uniforms['hull.uDrift'], 0, 0, 0);
			gl.uniformMatrix3fv(this.uniforms['hull.uTumble'], false, IDENTITY);
		}
		gl.uniform4f(this.uniforms['hull.uMount'], 0, 0, 0, 1);
	}

	/** Where the claws are that a ship is cutting with, in pixels from its middle, as last drawn. */
	burns(
		id: string,
		ship: ShipState,
		view?: ShipCameraView
	): { at: [number, number]; biting: boolean }[] {
		const burning = this.burning.get(id) ?? [];
		return burning.map(({ at, biting }) => ({ at: this.spot(id, ship, at, view), biting }));
	}

	/** Where the lights are that go around while a ship's gear is on, in pixels from its middle. */
	beacons(id: string, ship: ShipState, view?: ShipCameraView): [number, number][] {
		return (this.lamps.get(id) ?? []).map((at) => this.spot(id, ship, at, view));
	}

	/** The end of the arm that a ship's cutter fires from, if it has one for it. */
	private torchOf(id: string, ship: ShipState, shown: ShownWeapon): Hardpoint['at'] | null {
		if (!isCutter(shown)) return null;
		const arms = this.builtYet(id, this.ships[ship.shipClass])?.shape.arms ?? [];
		const i = arms.findIndex(({ torch, joints }) => torch && joints[0][0] * shown.at[0] > 0);
		if (i < 0) return null;
		const state = this.motions.get(id)?.arms.get(`own:${i}`);
		return state ? poseArm(arms[i], state).tip : arms[i].joints[3];
	}

	/** Eases a ship's engines and roll. Both follow from its updates, so other players' ships get them too. */
	private move(id: string, ship: ShipState, { turnRate, maxSpeed }: ShipClass['stats']): Motion {
		const now = performance.now();
		const motion = this.motions.get(id) ?? {
			at: now,
			heading: ship.angle,
			throttle: 0,
			wingSweep: 0,
			lean: 0,
			hits: [],
			spots: [],
			arms: new Map(),
			armsAt: now,
			gear: 0,
			rolled: 0,
			charged: 0,
			trails: [],
			retros: [],
			trailsFor: null,
			exhaustAt: now,
			sparks: 0
		};
		const seconds = (now - motion.at) / 1000;
		if (seconds > 0) {
			const turning = shortestTurn(motion.heading, ship.angle) / seconds / turnRate;
			const ease = (time: number) => 1 - Math.exp(-seconds / time);
			const lit = glowsOnly(ship);
			const burning = lit || ship.thrust || (ship.retro && alongNose(ship) < -0.3);
			const time = lit ? LIGHT_TIME : THROTTLE_TIME;
			motion.throttle += ((burning ? 1 : 0) - motion.throttle) * ease(time);
			motion.lean += (Math.max(-1, Math.min(1, turning)) - motion.lean) * ease(LEAN_TIME);
			const speedShare = Math.hypot(ship.vx, ship.vy) / maxSpeed;
			const sweep = ship.landed ? 0 : Math.max(0, Math.min(1, (speedShare - 0.35) / 0.55));
			motion.wingSweep += (sweep - motion.wingSweep) * ease(0.65);
			motion.at = now;
			motion.heading = ship.angle;
		}
		this.motions.set(id, motion);
		return motion;
	}

	/** Forgets ships that have left. */
	keep(ids: Set<string>): void {
		for (const id of this.motions.keys()) if (!ids.has(id)) this.motions.delete(id);
		for (const id of this.wrecks.keys()) if (!ids.has(id)) this.wrecks.delete(id);
		for (const id of this.lamps.keys()) if (!ids.has(id)) this.lamps.delete(id);
		for (const id of this.burning.keys()) if (!ids.has(id)) this.burning.delete(id);
		for (const id of this.worn.keys()) if (!ids.has(id)) this.worn.delete(id);
		for (const looks of [this.looks, this.fills])
			for (const id of looks.keys()) if (!ids.has(id)) this.undress(id);
		for (const id of this.fills.keys()) if (!ids.has(id)) this.fills.delete(id);
	}

	private undress(id: string): void {
		this.looks.delete(id);
		const built = this.built.get(id);
		if (built) this.discard(built);
		this.built.delete(id);
	}

	private fancyFor({ exhaust }: ShipClass, fancy: FancyExhaust): ExhaustStyles {
		const styles = this.fancyStyles.get(fancy) ?? new Map<ShipExhaust, ExhaustStyles>();
		this.fancyStyles.set(fancy, styles);
		let style = styles.get(exhaust);
		if (!style) {
			const dressed = dressedExhaust(exhaust, fancy);
			style = {
				exhaust: dressed,
				trail: exhaustTrail(dressed),
				sparks: { ...exhaustSparks(dressed), ...(fancy.flakes && FLAKES) }
			};
			styles.set(exhaust, style);
		}
		return style;
	}

	/** The effect styles for a class, made again when its exhaust is replaced. */
	private stylesFor({ id, exhaust }: ShipClass): ExhaustStyles {
		let styles = this.styles.get(id);
		if (styles?.exhaust !== exhaust) {
			styles = { exhaust, trail: exhaustTrail(exhaust), sparks: exhaustSparks(exhaust) };
			this.styles.set(id, styles);
		}
		return styles;
	}

	/**
	 * Adds a ship's exhaust to this frame's effects. It drifts back from the ship rather than from where
	 * the ship was, so it looks the same at any speed and only bends when the ship turns. `size` is how
	 * much of the ship shows while it lands or takes off.
	 */
	exhaust(effects: Effects, id: string, ship: ShipState, size = 1): void {
		if (this.state !== 'ready' || !effects.sees(ship.x, ship.y)) return;
		if (this.wrecks.get(id)?.dark) return;
		const shipClass = this.ships[ship.shipClass];
		const { stats } = shipClass;
		const shape = this.builtYet(id, shipClass)?.shape;
		if (!shape) return;
		const fancy = this.worn.get(id)?.exhaust;
		const styles = fancy ? this.fancyFor(shipClass, fancy) : this.stylesFor(shipClass);
		const { exhaust } = styles;
		const motion = this.move(id, ship, stats);
		if (motion.trailsFor !== shape) {
			motion.trails = shape.engines.map(() => new Trail(styles.trail));
			motion.retros = (shape.retros ?? []).map(() => new Trail(RETRO_TRAIL));
			motion.trailsFor = shape;
		}
		this.setRotation(this.drawnHeading(ship.angle), this.rolls ? motion.lean * stats.lean : 0);
		const now = performance.now();
		const scale = stats.length / 2;
		const boost = ship.boost ? 1.7 : 1;
		const speed = (exhaust.length * scale * boost) / exhaust.life;
		const [backX, backY] = this.place([0, -speed, 0]);
		const strength =
			motion.throttle < 0.01 || glowsOnly(ship)
				? 0
				: motion.throttle * boost * (1 + (Math.random() * 2 - 1) * exhaust.flicker);

		const seconds = Math.min(0.1, (now - motion.exhaustAt) / 1000);
		motion.exhaustAt = now;
		motion.sparks += seconds * exhaust.sparks * motion.throttle * boost;
		const sparks = Math.floor(motion.sparks);
		motion.sparks -= sparks;
		// A jumping ship moves too fast for its sparks to be seen.
		const sparking =
			sparks > 0 && !glowsOnly(ship) && Math.hypot(ship.vx, ship.vy) <= stats.maxSpeed * 1.8;

		const sparkColor =
			fancy?.flakes?.[Math.floor(Math.random() * fancy.flakes.length)] ??
			fancy?.color(now) ??
			exhaust.sparkColor;
		shape.engines.forEach(({ at, radius }, i) => {
			// Starts a little inside the engine, so no gap shows while turning.
			const [x, y] = this.place([at[0], at[1] + radius * 0.8, at[2]]);
			const trail = motion.trails[i];
			trail.style = styles.trail;
			trail.push(now, x * scale, -y * scale, backX, -backY, strength);
			if (trail.lit)
				effects.trail(
					trail,
					ship.x,
					ship.y,
					radius * scale,
					fancy?.color ?? exhaust.color,
					size
				);
			if (!sparking) return;
			effects.burst(styles.sparks, {
				x: ship.x + x * scale * size,
				y: ship.y - y * scale * size,
				vx: ship.vx,
				vy: ship.vy,
				heading: Math.atan2(backX, backY),
				color: sparkColor,
				count: sparks,
				speed: Math.hypot(backX, backY) * size,
				size: Math.sqrt((radius * scale * size) / 2),
				over: seconds
			});
		});

		// Those that face the way the ship is going are the ones that slow it down. Those pointing to the
		// side also fire to turn the ship: at the nose on one side and at the stern on the other.
		const going = Math.atan2(ship.vx, -ship.vy) - ship.angle;
		shape.retros?.forEach(({ at, radius, heading }, i) => {
			const slowing = ship.retro ? Math.max(0, Math.cos(going - heading) - 0.15) : 0;
			const turning = Math.max(0, -Math.sin(heading) * Math.sign(at[1]) * motion.lean);
			const push = Math.max(slowing, Math.min(1, turning * 1.5));
			const trail = motion.retros[i];
			const [x, y] = this.place(at);
			const drift = (radius * scale * 16) / RETRO_TRAIL.life;
			const [outX, outY] = this.place([Math.sin(heading) * drift, Math.cos(heading) * drift, 0]);
			const flicker = 0.8 + Math.random() * 0.4;
			trail.push(now, x * scale, -y * scale, outX, -outY, push * flicker);
			if (trail.lit)
				effects.trail(trail, ship.x, ship.y, radius * scale * 1.6, exhaust.color, size);
		});

		if (isCalm() || !shape.sparks) return;
		for (const at of shape.sparks) {
			if (Math.random() > seconds * SPARK_BURSTS) continue;
			const [x, y] = this.place(at);
			effects.burst(WELDING_SPARKS, {
				x: ship.x + x * scale * size,
				y: ship.y - y * scale * size,
				vx: ship.vx,
				vy: ship.vy,
				heading: Math.random() * Math.PI * 2,
				color: WELDING_COLOR,
				count: 3 + Math.random() * 5
			});
		}
	}

	/**
	 * Keeps how hot each zone of a ship's shield is, to draw it, or forgets it with null. A shield that
	 * isn't `up` shows nothing at all.
	 */
	strainShield(id: string, heat: number[] | null, up = true): void {
		if (heat && up) this.strains.set(id, heat);
		else this.strains.delete(id);
		if (up) return;
		const motion = this.motions.get(id);
		if (!motion) return;
		motion.hits.length = 0;
		motion.spots = [];
	}

	/** Fades the places a shield glows at, and returns those that still show. */
	private spotsOf(motion: Motion): HotSpot[] {
		const now = performance.now();
		const keeps = Math.exp(-(now - motion.charged) / 1000 / SPOT_SECONDS);
		motion.charged = now;
		for (const spot of motion.spots) spot.level *= keeps;
		motion.spots = motion.spots.filter(({ level }) => level > 0.03);
		return motion.spots;
	}

	/**
	 * Lights up a ship's shield where something hit it, (`dx`, `dy`) pixels from its middle. `strength`
	 * is 0 to 1. With the weapon that did it, the light is the size and kind that the shot was.
	 */
	hitShield(
		id: string,
		ship: ShipState,
		dx: number,
		dy: number,
		strength: number,
		weapon?: Pick<Weapon, 'type' | 'color' | 'damage' | 'blast' | 'sting'>
	): void {
		const motion = this.motions.get(id);
		if (!motion) return;
		const half = this.ships[ship.shipClass].stats.length / 2;
		const [c, s] = [Math.cos(ship.angle), Math.sin(ship.angle)];
		const [x, y] = [(dx * c + dy * s) / half, (dx * s - dy * c) / half];
		// In pixels: a slug makes a mark the size of a coin, a torpedo lights up half a cruiser.
		const hurt = weapon ? weapon.damage.shield + weapon.damage.hull : 0;
		const across = weapon
			? 7 + Math.sqrt(hurt) * 3.2 + (weapon.blast ?? 0) * 0.4
			: 26 + strength * 40;
		const type = weapon?.type ?? 'energy';
		const size = Math.min(1.4, Math.max(0.03, across / half));
		const color = shieldTint(type, weapon?.color, weapon?.sting);
		motion.hits.push({
			x,
			y,
			strength,
			at: performance.now(),
			size,
			type,
			color,
			sting: weapon?.sting
		});
		// The place it landed keeps glowing, and builds if it's hit there again.
		const spots = this.spotsOf(motion);
		const adds = strength * (0.22 + size * 0.7);
		const near = spots.find((spot) => Math.hypot(spot.x - x, spot.y - y) < spot.radius * 0.8);
		if (near) {
			near.level = Math.min(MOST_SPOT, near.level + adds);
			near.x += (x - near.x) * 0.25;
			near.y += (y - near.y) * 0.25;
			near.color = near.color.map((part, i) => part + (color[i] - part) * 0.3) as LinearColor;
		} else {
			spots.push({ x, y, radius: Math.min(0.22, Math.max(0.07, size * 0.9)), level: adds, color });
			if (spots.length > MOST_SPOTS) spots.splice(spots.indexOf(weakest(spots)), 1);
		}
		if (motion.hits.length > MOST_HITS) motion.hits.shift();
	}

	/**
	 * Whether a place, from the middle of a ship in pixels, is inside its shield, or inside its hull
	 * when the shield is down.
	 */
	covers(ship: ShipState, dx: number, dy: number, shielded = true): boolean {
		const shipClass = this.ships[ship.shipClass];
		const { stats, look } = shipClass;
		const half = stats.length / 2;
		const [c, s] = [Math.cos(ship.angle), Math.sin(ship.angle)];
		const [x, y] = [(dx * c + dy * s) / half, (dx * s - dy * c) / half];
		if (Math.abs(y) > 1.05) return false;
		if (this.lazy && !this.has(ship.shipClass)) {
			void this.prepare(ship.shipClass);
			return Math.hypot(x / UNBUILT_WIDTH, y) < 1;
		}
		const { shell } = this.withShell(this.build(ship.shipClass, look, shipClass, []));
		const [tail, nose] = shell.ends;
		if (!shielded) return onHull(shell.hull, x, y);
		const { widths } = shell;
		const at = Math.round(((y - tail) / (nose - tail)) * (widths.length - 1));
		// The shell is rounded off at both ends, as it's drawn.
		const along = Math.min(1, Math.abs((y - (tail + nose) / 2) / ((nose - tail) / 2 + 0.06)));
		return Math.abs(x) <= (widths[at] ?? 0) * Math.sqrt(1 - along ** 7);
	}

	private withShell(built: BuiltShip): BuiltShip & { shell: ShieldShell } {
		built.shell ??= this.shields.build(
			buildShipMesh(atRest(built.shape), built.look.colors, DETAIL_LEVELS[2])
		);
		return built as BuiltShip & { shell: ShieldShell };
	}

	/** Where a place on a ship's model is on screen, in pixels from the middle of the ship. */
	spot(
		id: string,
		ship: ShipState,
		[x, y, z]: Hardpoint['at'],
		view?: ShipCameraView,
		heading = this.drawnHeading(ship.angle)
	): [number, number] {
		const { stats } = this.ships[ship.shipClass];
		const { lean } = this.move(id, ship, stats);
		this.setRotation(heading, this.rolls && !this.wrecks.has(id) ? lean * stats.lean : 0, view);
		const [px, py, pz] = this.place([x, y, z]);
		const half = stats.length / 2;
		const size = view ? half / Math.max(0.25, 1 - pz * half * view.inverseDepth) : half;
		return [px * size, -py * size];
	}

	/** Where the top of a ship's cockpit is on screen, in pixels from the middle of the ship. */
	cockpit(id: string, ship: ShipState, view?: ShipCameraView): [number, number] {
		if (this.state !== 'ready') return [0, 0];
		const shipClass = this.ships[ship.shipClass];
		const built = this.builtYet(id, shipClass);
		if (!built) return [0, 0];
		built.cockpit ??= cockpitOf(shipClass, built.shape, built.look.colors);
		return this.spot(id, ship, built.cockpit, view);
	}

	/** Where the end of a weapon's barrel is, in pixels from the middle of the ship. `shot` picks one if it has several. */
	muzzle(
		id: string,
		ship: ShipState,
		shown: ShownWeapon,
		shot: number,
		drawn = false,
		view?: ShipCameraView
	): [number, number] {
		const { at, aim, recoil = 0 } = shown;
		const { length } = this.ships[ship.shipClass].stats;
		const ends = WEAPON_MODELS[lookOf(shown)].muzzles;
		const scale = scaleOf(shown, length);
		const [x, y, z] = ends[shot % ends.length];
		const end: Hardpoint['at'] = [x, y - recoil * RECOIL, z];
		const heading = drawn ? this.drawnHeading(ship.angle) : ship.angle;
		const torch = this.torchOf(id, ship, shown);
		if (torch) return this.spot(id, ship, torch, view, heading);
		const turned = view ? aim : modelAim(heading, drawn ? this.drawnHeading(aim) : aim);
		return this.spot(id, ship, onWeapon(at, turned, end, scale), view, heading);
	}

	/** Draws a ship centred on (`x`, `y`). */
	draw(
		id: string,
		ship: ShipState,
		x: number,
		y: number,
		{ accent, faction }: ShipPaint,
		light: ShipLight = { sun: PLAIN_SUNLIGHT, star: null },
		/** Without any given, a ship still shows its main battery. */
		weapons?: ShownWeapon[],
		/** Draws only the weapons, at this size against the ship's, for a picture of them on their own. */
		weaponsAlone?: number,
		view?: ShipCameraView
	): void {
		const { gl, stage } = this;
		if (this.state !== 'ready') return;
		const shipClass = this.ships[ship.shipClass];
		const { stats, exhaust } = shipClass;
		const built = this.builtYet(id, shipClass);
		if (!built) return;
		const { look, shape } = built;
		const motion = this.move(id, ship, stats);
		const wreck = this.wrecks.get(id);
		if (wreck?.shown === 0) return;
		const pieces = wreck?.loose ? this.piecesOfBuilt(built, shipClass) : null;
		const whole = wreck?.whole ?? true;
		const intact = whole && !wreck?.gone;
		const powered = look.powered && !wreck?.dark;
		const half = stats.length / 2;
		const strain = this.strains.get(id) ?? null;
		const spots = this.spotsOf(motion);
		const shell =
			(motion.hits.length || strain || spots.length) && !wreck?.dark
				? this.withShell(built).shell
				: null;
		let reach = Math.max(built.reach, shell?.reach ?? 0);
		for (const [i, { dx, dy }] of pieces ? wreck!.loose! : [])
			reach = Math.max(reach, Math.hypot(dx, dy) / half + (pieces![i]?.radius ?? 0) + 0.05);
		// The simplest meshes that still look right for a ship this many pixels long.
		const pixels = stats.length * stage.scale * graphics.shipDetail;
		const level =
			this.level ?? (this.finest ? 0 : DETAIL_PIXELS.findIndex((least) => pixels >= least));
		const heading = this.drawnHeading(ship.angle);
		const arms =
			whole && !pieces && !wreck?.gone
				? this.armsFor(
						built,
						motion,
						powered && !wreck && this.geared.has(id),
						level,
						(weapons ?? []).map((one) => (powered && !wreck ? one : { ...one, grip: null })),
						half,
						({ x, y }) => this.gripOn(heading, x, y, half, view),
						(one) => weaponsAlone ?? scaleOf(one, stats.length)
					)
				: [];
		for (const { poses, at, scale } of arms)
			for (const { pose, state } of poses)
				if (state.work)
					reach = Math.max(
						reach,
						Math.hypot(...pose.tip.map((one, i) => at[i] + one * scale)) + 0.12
					);
		const perspective = view ? Math.min(half * view.inverseDepth, 0.45 / reach) : 0;
		const placement = placementFor(stage, x, y, (half * reach) / (1 - reach * perspective));
		if (!placement) return;
		const { crop, nudge } = placement;
		reach = placement.size / half;
		const mesh = this.meshFor(built, level);
		const { clearFrom = mesh.count } = mesh;
		startGpu(gl, 'ships');
		// Detailed drives mark models built for the capital ship shading pass.
		const capital = !!shape.engines[0]?.segments;
		const shade = capital && !shape.upright && mesh === built.meshes[0] && !weaponsAlone;
		if (shade) built.heights ??= deckHeights(gl, mesh);
		const shadows = this.shadows && graphics.shadows && !weaponsAlone;
		const casting = shadows && !pieces && (wreck?.shown ?? 1) > 0.5;
		if (casting) built.outline ??= bakeOutline(gl, mesh, built.reach, stats.length >= 400);
		startCrop(stage, crop, true);
		this.setRotation(heading, this.rolls && !wreck ? motion.lean * stats.lean : 0, view);
		const placed = ShipShadows.placed(stage, x, y, half, built.reach);
		if (casting) this.casts.keep(id, placed, this.rotation, built.outline!);
		else this.casts.forget(id);
		const throttle = wreck?.dark ? 0 : motion.throttle;
		const damage = Math.max(look.damage, wreck?.damage ?? 0);

		gl.useProgram(this.hull);
		gl.uniform1i(this.uniforms['hull.uWire'], this.wireframe ? 1 : 0);
		gl.uniform1i(this.uniforms['hull.uDeckShade'], shade ? 1 : 0);
		gl.uniform1i(this.uniforms['hull.uBellyShade'], shape.bellyShade ? 1 : 0);
		gl.uniform1i(this.uniforms['hull.uFlatShade'], shape.flatShade ? 1 : 0);
		gl.bindTexture(gl.TEXTURE_2D, shade ? built.heights! : null);
		const sun = view ? { ...light.sun, from: view.rotate(...light.sun.from) } : light.sun;
		if (shadows) this.casts.use(gl, this.uniforms, id, placed, sun);
		else gl.uniform1i(this.uniforms['hull.uCasters'], 0);
		gl.uniformMatrix3fv(this.uniforms['hull.uRotation'], false, this.rotation);
		gl.uniform1f(this.uniforms['hull.uReach'], reach);
		gl.uniform2fv(this.uniforms['hull.uNudge'], nudge);
		gl.uniform1f(this.uniforms['hull.uPerspective'], perspective);
		gl.uniform1f(this.uniforms['hull.uPanels'], panelsFor(stats.length) * (shape.panels ?? 1));
		gl.uniform3fv(this.uniforms['hull.uAccent'], accent);
		gl.uniform3fv(this.uniforms['hull.uFaction'], faction);
		const flame = this.worn.get(id)?.exhaust?.color(performance.now()) ?? exhaust.color;
		gl.uniform3fv(this.uniforms['hull.uFlame'], flame);
		gl.uniform1f(this.uniforms['hull.uThrottle'], throttle);
		gl.uniform1f(this.uniforms['hull.uPower'], powered ? 1 : 0);
		gl.uniform1f(this.uniforms['hull.uShine'], look.shine);
		gl.uniform1f(this.uniforms['hull.uPanelLines'], look.panelLines);
		gl.uniform1f(this.uniforms['hull.uFinish'], look.finish);
		gl.uniform1f(this.uniforms['hull.uTexture'], look.texture);
		gl.uniform1f(this.uniforms['hull.uWear'], look.wear);
		gl.uniform1f(this.uniforms['hull.uDamage'], damage);
		gl.uniform1f(this.uniforms['hull.uBurning'], wreck ? (wreck.burning ?? 1) : 0);
		gl.uniform3f(this.uniforms['hull.uPivot'], 0, 0, 0);
		gl.uniform3f(this.uniforms['hull.uDrift'], 0, 0, 0);
		gl.uniformMatrix3fv(this.uniforms['hull.uTumble'], false, IDENTITY);
		gl.uniform1f(this.uniforms['hull.uTime'], isCalm() ? 0 : (performance.now() / 1000) % 3600);
		gl.uniform3fv(this.uniforms['hull.uScar'], scarOffset(look.seed));
		gl.uniform3fv(this.uniforms['hull.uSun'], sun.from);
		gl.uniform3fv(this.uniforms['hull.uSunColor'], colorLeft(sun));
		gl.uniform3fv(this.uniforms['hull.uSky'], sun.sky);
		const starFrom = light.star?.from ?? [0, 0, 1];
		gl.uniform3fv(this.uniforms['hull.uStarFrom'], view ? view.rotate(...starFrom) : starFrom);
		gl.uniform3fv(this.uniforms['hull.uStarLight'], light.star?.color ?? [0, 0, 0]);
		const { haze } = light;
		gl.uniform4f(this.uniforms['hull.uHaze'], ...(haze?.color ?? [0, 0, 0]), haze?.strength ?? 0);
		if (haze) {
			const drift = isCalm() ? 0 : performance.now() / HAZE_DRIFT_MS;
			// Stays in place in the system while the ship moves through it. It repeats far enough apart not to show.
			const [atX, atY] = [ship.x / HAZE_PATCH, -ship.y / HAZE_PATCH];
			gl.uniform3f(this.uniforms['hull.uHazeAt'], atX + drift, atY, half / HAZE_PATCH);
		}
		gl.uniform4f(this.uniforms['hull.uMount'], 0, 0, 0, 1);
		gl.uniform1f(this.uniforms['hull.uAim'], 0);
		gl.uniform1f(this.uniforms['hull.uSpin'], 0);
		gl.uniform3f(this.uniforms['hull.uRoll'], 0, 0, 0);
		gl.uniform1f(this.uniforms['hull.uFired'], 0);
		gl.bindVertexArray(mesh.vertices);
		if (!weaponsAlone) {
			// A damaged hull needs its far faces visible through the holes.
			const cull = capital && !damage;
			if (cull) gl.enable(gl.CULL_FACE);
			if (pieces) this.drawPieces(pieces, wreck!, whole, heading, half);
			else this.drawMesh(mesh, 0, clearFrom);
			const spinner = intact && this.spinnerFor(built, level);
			if (spinner) {
				const still = isCalm() || !powered;
				const turned = still ? 0 : (performance.now() / 1000) * shape.spinning!.speed;
				gl.uniform1i(this.uniforms['hull.uDeckShade'], 0);
				gl.uniform1f(this.uniforms['hull.uSpin'], turned % (Math.PI * 2));
				gl.bindVertexArray(spinner.vertices);
				this.drawMesh(spinner, 0, spinner.count);
				gl.uniform1f(this.uniforms['hull.uSpin'], 0);
			}
			const turners = intact && this.groupsFor(built, built.turners, shape.turning, level);
			if (turners) {
				const seconds = isCalm() || !powered ? 0 : performance.now() / 1000;
				gl.uniform1i(this.uniforms['hull.uDeckShade'], 0);
				gl.bindVertexArray(turners.mesh.vertices);
				shape.turning!.forEach((turner, i) => {
					const { at, speed, sweep } = turner;
					const from = turners.ends[i - 1] ?? 0;
					const ran = speed !== undefined && turner.geared ? motion.rolled : seconds;
					const angle =
						speed === undefined ? motion.wingSweep * sweep : (ran * speed) % (Math.PI * 2);
					gl.uniform3f(this.uniforms['hull.uTurn'], ...at, angle);
					this.drawMesh(turners.mesh, from, turners.ends[i] - from);
				});
				gl.uniform3f(this.uniforms['hull.uTurn'], 0, 0, 0);
			}
			const rollers = intact && this.groupsFor(built, built.rollers, shape.rolling, level);
			if (rollers) {
				gl.uniform1i(this.uniforms['hull.uDeckShade'], 0);
				gl.bindVertexArray(rollers.mesh.vertices);
				shape.rolling!.forEach(({ at, speed }, i) => {
					const from = rollers.ends[i - 1] ?? 0;
					const [c, s] = [Math.cos(motion.rolled * speed), Math.sin(motion.rolled * speed)];
					gl.uniform3f(this.uniforms['hull.uPivot'], 0, ...at);
					gl.uniformMatrix3fv(this.uniforms['hull.uTumble'], false, [1, 0, 0, 0, c, s, 0, -s, c]);
					this.drawMesh(rollers.mesh, from, rollers.ends[i] - from);
				});
				gl.uniform3f(this.uniforms['hull.uPivot'], 0, 0, 0);
				gl.uniformMatrix3fv(this.uniforms['hull.uTumble'], false, IDENTITY);
			}
			const belt = intact && this.groupsFor(built, built.belts, shape.belt?.stretches, level);
			if (belt) this.drawBelt(belt, shape.belt!, motion.rolled);
			if (cull) gl.disable(gl.CULL_FACE);
		}
		if (shade) gl.uniform1i(this.uniforms['hull.uDeckShade'], 0);
		const burns: { at: Hardpoint['at']; biting: boolean }[] = [];
		for (const posed of arms) {
			this.drawArms(posed);
			for (const { pose, state } of posed.poses) {
				if (!state.burning || state.work < 0.6) continue;
				const [x, y, z] = pose.tip.map((one, i) => posed.at[i] + one * posed.scale);
				burns.push({ at: [x, y, z], biting: state.biting });
			}
		}
		if (burns.length || this.burning.has(id)) this.burning.set(id, burns);
		if (intact && motion.gear > 0.5) {
			const tools = (weapons ?? []).filter((one) => isCutter(one) || lookOf(one) === 'grabber');
			this.lamps.set(id, shape.beacons ?? tools.map(({ at }) => at));
		} else this.lamps.delete(id);
		const resting = () =>
			(shape.hardpoints.heavy ?? []).map((place): ShownWeapon => {
				const id = place.outfit && OUTFITS[place.outfit].weapon;
				return {
					mount: 'heavy',
					...place,
					aim: place.facing ?? 0,
					weapon: id ? WEAPONS[id] : undefined
				};
			});
		for (const shown of intact ? (weapons ?? resting()) : []) {
			if (shown.mount === 'secondary' || lookOf(shown) === 'grabber') continue;
			if (isCutter(shown) && shape.arms?.some(({ torch }) => torch)) continue;
			const scale = weaponsAlone ?? scaleOf(shown, stats.length);
			const { at, recoil = 0 } = shown;
			const wanted = this.drawnHeading(shown.aim);
			const fine =
				weaponsAlone !== undefined ||
				this.finest ||
				scale * half * stage.scale * graphics.shipDetail >= FINE_WEAPON_PIXELS;
			const { base, barrels, spinner, axis } = this.weaponMesh(shown, built, fine);
			const aim = view ? wanted : modelAim(heading, wanted);
			gl.uniform1f(this.uniforms['hull.uAim'], aim);
			gl.uniform1f(this.uniforms['hull.uFired'], powered ? recoil : 0);
			const slid = recoil * RECOIL;
			for (const [part, back] of [
				[base, 0],
				[barrels, slid],
				[spinner, slid]
			] as const) {
				if (!part) continue;
				if (part === spinner && axis && powered && !isCalm()) {
					const speed = weaponsAlone ? BARREL_SPIN.shown : recoil ? BARREL_SPIN.firing : 0;
					const turned = ((performance.now() / 1000) * speed) % (Math.PI * 2);
					gl.uniform3f(this.uniforms['hull.uRoll'], turned, axis[0], axis[1]);
				}
				const place = onWeapon(at, aim, [0, -back, 0], scale);
				gl.uniform4f(this.uniforms['hull.uMount'], ...place, scale);
				gl.bindVertexArray(part.vertices);
				this.drawMesh(part, 0, part.count);
			}
			if (spinner) gl.uniform3f(this.uniforms['hull.uRoll'], 0, 0, 0);
		}
		gl.uniform1f(this.uniforms['hull.uFired'], 0);

		if (!weaponsAlone && !pieces && clearFrom < mesh.count) {
			gl.uniform4f(this.uniforms['hull.uMount'], 0, 0, 0, 1);
			gl.uniform1f(this.uniforms['hull.uAim'], 0);
			gl.bindVertexArray(mesh.vertices);
			gl.enable(gl.BLEND);
			gl.depthMask(false);
			this.drawMesh(mesh, clearFrom, mesh.count - clearFrom);
			gl.depthMask(true);
			gl.disable(gl.BLEND);
		}

		if (!weaponsAlone && !wreck?.dark && !this.wireframe)
			this.drawGlow(shape, reach, nudge, exhaust, flame, throttle, powered, perspective);
		if (shell) {
			const seconds = isCalm() ? 0 : performance.now() / 1000;
			motion.hits = this.shields.draw(
				shell,
				motion.hits,
				this.rotation,
				reach,
				nudge,
				half,
				seconds,
				strain,
				spots,
				perspective
			);
		}
		const alpha = stage.alpha;
		stage.alpha *= wreck?.shown ?? 1;
		drawCrop(stage, crop, placement.x, placement.y, placement.size);
		stage.alpha = alpha;
		finishGpu(gl);
	}

	/** Draws a ship that is coming apart, each piece where it has got to and the rest in place while it's `whole`. */
	private drawPieces(
		pieces: BuiltPiece[],
		{ loose, gone }: WreckLook,
		whole: boolean,
		heading: number,
		half: number
	): void {
		const { gl } = this;
		pieces.forEach(({ mesh, pivot }, i) => {
			const piece = loose?.get(i);
			if (gone?.has(i) || (!piece && !whole)) return;
			gl.uniform3fv(this.uniforms['hull.uPivot'], pivot);
			gl.uniform3fv(
				this.uniforms['hull.uDrift'],
				piece ? this.toModel(heading, piece.dx, piece.dy, half) : [0, 0, 0]
			);
			gl.uniformMatrix3fv(this.uniforms['hull.uTumble'], false, piece?.tumble ?? IDENTITY);
			gl.bindVertexArray(mesh.vertices);
			this.drawMesh(mesh, 0, mesh.count);
		});
		gl.uniform3f(this.uniforms['hull.uPivot'], 0, 0, 0);
		gl.uniform3f(this.uniforms['hull.uDrift'], 0, 0, 0);
		gl.uniformMatrix3fv(this.uniforms['hull.uTumble'], false, IDENTITY);
	}

	/** Column-major: the roll (right side down when positive), the heading, then the camera's lean. */
	private setRotation(heading: number, roll: number, view?: ShipCameraView): void {
		const tilt = view?.tilt ?? this.viewTilt;
		const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
		// The lean squashes the view top to bottom. This keeps the nose on screen pointing exactly where the ship flies.
		const angle = view ? this.drawnHeading(view.heading) : modelHeading(heading);
		const [c, s] = [Math.cos(angle), Math.sin(angle)];
		const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
		const [right, up] = [
			[c, -s * ct, s * st],
			[0, st, ct]
		];
		this.rotation.set([
			...right.map((value, i) => value * cr - up[i] * sr),
			s,
			c * ct,
			-c * st,
			...right.map((value, i) => value * sr + up[i] * cr)
		]);
	}

	private place([x, y, z]: readonly number[]): [number, number, number] {
		const r = this.rotation;
		return [
			r[0] * x + r[3] * y + r[6] * z,
			r[1] * x + r[4] * y + r[7] * z,
			r[2] * x + r[5] * y + r[8] * z
		];
	}

	private drawGlow(
		{ engines, lamps = [] }: ShipShape,
		reach: number,
		nudge: [number, number],
		exhaust: ShipExhaust,
		flame: LinearColor,
		throttle: number,
		powered: boolean,
		perspective: number
	): void {
		const { gl } = this;
		const at = (name: string) => this.uniforms[`glow.${name}`];
		gl.useProgram(this.glow);
		gl.bindVertexArray(this.empty);
		gl.enable(gl.BLEND);
		gl.depthMask(false);
		gl.uniform3fv(at('uFlame'), flame);
		gl.uniform1f(at('uReach'), reach);
		gl.uniform2fv(at('uNudge'), nudge);
		gl.uniform1f(at('uPerspective'), perspective);
		const strength = IDLE_GLOW + (1 - IDLE_GLOW) * throttle;
		gl.disable(gl.DEPTH_TEST);
		for (const { at: engine, radius } of engines) {
			gl.uniform3fv(at('uPlace'), this.place(engine));
			gl.uniform1f(at('uRadius'), radius * (2.2 + 2.6 * throttle));
			gl.uniform1f(at('uStrength'), exhaust.glow * strength * 0.55 * (0.88 + Math.random() * 0.24));
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		}
		if (!powered || !lamps.length) return;
		gl.enable(gl.DEPTH_TEST);
		const seconds = isCalm() ? 0 : performance.now() / 1000;
		for (const { at: lamp, radius, color, strength = 1, turns } of lamps) {
			const swept = turns ? 0.15 + 0.85 * Math.max(0, Math.cos(seconds * turns)) ** 3 : 1;
			gl.uniform3fv(at('uFlame'), color);
			gl.uniform3fv(at('uPlace'), this.place(lamp));
			gl.uniform1f(at('uRadius'), radius);
			gl.uniform1f(at('uStrength'), strength * swept);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		}
		gl.disable(gl.DEPTH_TEST);
	}

	dispose(): void {
		this.disposed = true;
		for (const built of this.built.values()) this.discard(built);
		this.built.clear();
	}
}
