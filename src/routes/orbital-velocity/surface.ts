/** How the surface of a hull catches the light. It needs the noise from `DAMAGE_GLSL` before it. */
export const SURFACE_GLSL = `
/** One of the finishes. */
uniform float uFinish;
/** How strongly the material shows, 0 to 1. */
uniform float uTexture;

struct Surface {
	/** How much of a gap between plates is here, 0 to 1. */
	float seam;
	/** Multiplies the color. */
	float tone;
	/** Multiplies how shiny it is. */
	float shine;
	/** How steeply it rises along the two directions it's laid out in. */
	vec2 slope;
};

float rise(float from, float to, float soft, float value) {
	return smoothstep(from - soft, to + soft, value);
}

/** Streaks along y, like on rolled or polished metal. */
float streaks(vec2 p, float soft) {
	float fine = noise(vec3(p.x * 26.0, p.y * 1.1, 3.0)) - 0.5;
	float broad = noise(vec3(p.x * 7.0, p.y * 0.5, 9.0)) - 0.5;
	return (broad + fine * (1.0 - smoothstep(0.02, 0.05, soft))) * 0.5;
}

/** Continuous shell coatings and blankets used by Ship Creator. */
Surface shellMaterial(vec2 p, int finish) {
	vec2 soft = fwidth(p);
	float grain = (noise(vec3(p * 7.4, 27.0)) - 0.5) *
		(1.0 - smoothstep(0.075, 0.21, max(soft.x, soft.y)));
	float cloud = noise(vec3(p * vec2(0.58, 0.29), 8.0)) - 0.5;
	float roll = streaks(p * 0.8, soft.x * 0.8);
	Surface s = Surface(0.0, 1.0, 1.0, vec2(0.0));
	if (finish == 8) {
		s.tone = 1.0 + cloud * 0.12 + grain * 0.065;
		s.slope = vec2(grain, cloud) * 0.026;
		s.shine = 1.65;
	} else if (finish == 9) {
		s.tone = 0.94 + roll * 0.48 + grain * 0.09;
		s.slope = vec2(roll * 0.13, grain * 0.024);
		s.shine = 1.19 + roll * 0.44;
	} else if (finish == 10) {
		s.tone = 0.97 + cloud * 0.2 + grain * 0.21;
		s.slope = vec2(grain * 0.075, cloud * 0.026);
		s.shine = 0.25;
	} else if (finish == 11) {
		float oxide = noise(vec3(p * vec2(0.76, 0.19), 43.0));
		s.tone = 0.74 + 0.32 * smoothstep(0.28, 0.69, oxide) + roll * 0.22 + grain * 0.11;
		s.slope = vec2(roll * 0.072, cloud * 0.06);
		s.shine = 0.42 + oxide * 0.63;
	} else {
		vec2 padding = vec2(p.x * 0.37, p.y * 0.62);
		float fold = fract(padding.y + 0.13 * sin(padding.x * 1.46));
		float sharpness = 1.0 - smoothstep(0.1, 0.42, fwidth(padding.y));
		float stitch = 1.0 - smoothstep(0.01, 0.04 + fwidth(fold), min(fold, 1.0 - fold));
		s.seam = stitch * sharpness * 0.65;
		s.tone = 0.89 + (sin(fold * 3.14159) * 0.125 + grain * 0.17) * sharpness + cloud * 0.17;
		s.slope = vec2(roll * 0.034, (fold - 0.5) * sharpness * 0.24);
		s.shine = 0.36;
	}
	return s;
}

/** Finishes that aren't plating: chrome, carbon fiber, gold foil and ceramic tiles. */
Surface material(vec2 p, int finish) {
	if (finish >= 8) return shellMaterial(p, finish);
	vec2 soft = fwidth(p);
	float clear = 1.0 - smoothstep(0.2, 0.6, max(soft.x, soft.y));
	Surface s = Surface(0.0, 1.0, 1.0, vec2(0.0));
	if (finish == 4) {
		// Polished so well that only the faintest marks are left.
		vec2 at = p * 0.4;
		s.tone = 1.0 + streaks(at, fwidth(at).x) * 0.06;
		s.shine = 2.4;
	} else if (finish == 5) {
		// A twill weave: threads cross over two and under two.
		vec2 at = p * 2.6;
		vec2 cell = floor(at);
		vec2 f = fract(at);
		bool across = mod(cell.x + cell.y, 2.0) > 0.5;
		float thread = across ? f.x : f.y;
		float weave = 0.78 + 0.22 * sin(thread * 3.14159);
		float fine = 1.0 - smoothstep(0.05, 0.15, max(fwidth(at).x, fwidth(at).y));
		// Dark whatever color it is, as the resin over it is clear and the fibers are black.
		s.tone = 0.3 * mix(1.0, (across ? 1.25 : 0.7) * weave, fine * clear);
		s.slope = (across ? vec2(cos(f.x * 3.14159), 0.0) : vec2(0.0, cos(f.y * 3.14159))) * 0.2 * fine;
		s.shine = 1.8;
	} else if (finish == 6) {
		vec2 at = p * 0.5;
		vec2 cell = floor(at);
		vec2 f = fract(at) - 0.5;
		vec2 edge = 0.5 - abs(f);
		vec2 wide = fwidth(at);
		float fine = 1.0 - smoothstep(0.15, 0.5, max(wide.x, wide.y));
		s.seam = (1.0 - smoothstep(0.008, 0.016 + max(wide.x, wide.y), min(edge.x, edge.y))) * fine;
		s.slope = (vec2(hash(cell + 3.0), hash(cell + 7.0)) - 0.5) * 0.16 * fine - f * 0.1 * fine;
		s.tone = 1.0 + streaks(p * 0.6, fwidth(p.x) * 0.6) * 0.09;
		s.shine = 2.2;
	} else {
		// Small matte tiles, each fired a little differently.
		vec2 at = p * 2.2;
		vec2 f = fract(at) - 0.5;
		vec2 edge = 0.5 - abs(f);
		vec2 tile = fwidth(at);
		float line = 1.0 - smoothstep(0.03, 0.05 + max(tile.x, tile.y), min(edge.x, edge.y));
		s.seam = line * clear;
		s.tone = 0.88 + hash(floor(at)) * 0.24;
		s.slope = -sign(f) * (1.0 - smoothstep(0.0, 0.1, edge)) * 0.3 * clear;
		s.shine = 0.25;
	}
	return s;
}

/** How much a finish mirrors what's around it, and the tint it gives that. */
vec4 mirrorOf(int finish) {
	if (finish == 4) return vec4(1.0, 1.0, 1.0, 0.8);
	if (finish == 6) return vec4(1.0, 0.72, 0.28, 0.9);
	return vec4(0.0);
}

/** Plates of all sizes in staggered strips along y, about a unit wide. */
Surface plates(vec2 p) {
	int finish = int(uFinish + 0.5);
	if (finish >= 4) return material(p, finish);
	vec2 at = p * (finish == 1 ? 0.55 : finish == 2 ? 0.4 : finish == 3 ? 0.6 : 1.0);
	vec2 soft = fwidth(at);
	float blur = max(soft.x, soft.y);
	float clear = 1.0 - smoothstep(0.2, 0.6, blur);
	float strip = floor(at.x);
	vec2 whole = vec2(1.0, 1.3 + 2.6 * hash(vec2(strip, 9.0)));
	float along = at.y / whole.y + hash(vec2(strip, 3.0));
	vec2 id = vec2(strip, floor(along));
	vec2 inside = vec2(at.x - strip, fract(along));
	float split = hash(id + 11.0);
	vec2 parts = vec2(1.0);
	if (finish != 2) {
		if (split < 0.28) parts = vec2(2.0, 1.0);
		else if (split < 0.5) parts = vec2(1.0, 2.0);
		else if (split < 0.62) parts = vec2(2.0, 3.0);
	}
	inside *= parts;
	id = id * 5.0 + floor(inside);
	inside = fract(inside);
	whole /= parts;

	float gap = finish == 1 ? 0.035 : finish == 2 ? 0.012 : 0.02;
	float bevel = finish == 1 ? 0.1 : finish == 2 ? 0.03 : 0.05;
	vec2 middle = inside - 0.5;
	vec2 edge = (0.5 - abs(middle)) * whole;
	vec2 near = 1.0 - smoothstep(vec2(gap), gap + bevel + soft, edge);
	vec2 line = 1.0 - smoothstep(vec2(gap * 0.5), gap + soft, edge);
	float closest = min(edge.x, edge.y);

	Surface s;
	s.seam = max(line.x, line.y) * clear;
	s.slope = -sign(middle) * near * (finish == 1 ? 0.7 : 0.45) * clear;
	s.tone = 1.0 + (hash(id + 7.0) - 0.5) * (finish == 2 ? 0.07 : finish == 3 ? 0.16 : 0.3);
	s.shine = 0.5 + hash(id + 23.0);
	// No two plates lie quite level, so each catches the light its own way.
	if (finish != 2) s.slope += (vec2(hash(id + 31.0), hash(id + 37.0)) - 0.5) * 0.12;

	float kind = hash(id + 41.0);
	float small = min(whole.x, whole.y);
	if (finish < 2 && kind < 0.1) {
		// Slats across it.
		float field = step(small * 0.18, closest) * (1.0 - smoothstep(0.03, 0.09, soft.y));
		float slat = abs(fract(inside.y * whole.y * 5.0) - 0.5) * 2.0;
		s.tone *= 1.0 - 0.5 * field * smoothstep(0.35, 0.65, slat);
	} else if (finish < 2 && kind < 0.24) {
		// A hatch set into it.
		float groove = 1.0 - smoothstep(gap * 0.6, gap + blur, abs(closest - small * 0.22));
		s.seam = max(s.seam, groove * clear * 0.7);
	} else if (finish == 0 && kind > 0.93) s.tone *= 0.68;
	if (finish == 1) {
		float bolt = 1.0 - smoothstep(0.02, 0.04 + blur, length(edge - 0.13));
		s.tone += bolt * 0.35 * (1.0 - smoothstep(0.05, 0.12, blur));
	}
	s.tone += streaks(at, soft.x) * (finish == 3 ? 0.75 : finish == 2 ? 0.04 : 0.22);
	s.tone += (noise(vec3(at * 0.45, 2.0)) - 0.5) * (finish == 2 ? 0.1 : 0.26);
	// Dirt gathers along the gaps.
	s.tone *= 1.0 - 0.14 * (1.0 - smoothstep(0.0, 0.22, closest)) * clear;
	if (finish == 2) s.shine = 1.5;
	if (finish == 3) s.shine *= 1.5;
	return s;
}

/** A side of a cargo container: folded sheet metal in a frame with castings on its corners. */
Surface container(vec2 at, vec2 size) {
	bool turned = size.x < size.y;
	if (turned) {
		at = at.yx;
		size = size.yx;
	}
	vec2 edge = (size - abs(at)) / size.y;
	float soft = max(fwidth(at.x), fwidth(at.y)) / size.y;
	float rim = min(edge.x, edge.y);
	float frame = 1.0 - smoothstep(0.13, 0.15 + soft, rim);
	float corner = 1.0 - smoothstep(0.24, 0.26 + soft, max(edge.x, edge.y));
	// Folds take up about a third of its height each.
	float folds = max(3.0, floor(size.x / size.y * 3.0 + 0.5));
	float fold = fract(at.x / size.x * folds);
	float blur = min(0.5, soft * size.y / size.x * folds);
	float clear = 1.0 - smoothstep(0.2, 0.45, blur);
	float up = rise(0.08, 0.14, blur, fold) - rise(0.24, 0.3, blur, fold);
	float down = rise(0.58, 0.64, blur, fold) - rise(0.74, 0.8, blur, fold);
	float top = rise(0.1, 0.28, blur, fold) - rise(0.6, 0.78, blur, fold);

	Surface s;
	s.slope = vec2((up - down) * 0.9 * (1.0 - frame) * clear, 0.0);
	if (turned) s.slope = s.slope.yx;
	s.tone = mix(0.84, mix(0.68, 1.0, top), clear);
	s.tone = mix(mix(s.tone, 0.72, frame), 1.5, corner * frame);
	s.tone *= 1.0 + (noise(vec3(at / size.y * 2.0, 4.0)) - 0.5) * 0.25;
	s.seam = (1.0 - smoothstep(0.0, 0.03 + soft, rim)) * 0.8;
	s.shine = 0.5;
	return s;
}

/** Tilts a surface by a slope along the two directions that \`at\` goes in. */
vec3 tilted(vec3 normal, vec3 point, vec2 at, vec2 slope) {
	vec3 pointX = dFdx(point);
	vec3 pointY = dFdy(point);
	vec2 atX = dFdx(at);
	vec2 atY = dFdy(at);
	float area = atX.x * atY.y - atY.x * atX.y;
	if (abs(area) < 1e-14) return normal;
	vec3 u = (pointX * atY.y - pointY * atX.y) / area;
	vec3 v = (pointY * atX.x - pointX * atY.x) / area;
	return normalize(normal - normalize(u) * slope.x - normalize(v) * slope.y);
}`;
