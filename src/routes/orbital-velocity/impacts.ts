import { BLAST_SMOKE, IMPACTS } from '$lib/data/orbitalVelocity/weaponEffects';
import type { LinearColor } from '$lib/types/orbitalVelocity';
import type { Effects } from './effects/effects';
import type { Lights } from './lights';
import { shieldTint } from './shield';
import type { ShotHit } from './shots';

/** Seconds a hit's flare shows, and the most that show at once. */
const FLARE_SECONDS = 0.28;
const MOST_FLARES = 70;
const WHITE: LinearColor = [1, 0.97, 0.9];

interface Flare {
	x: number;
	y: number;
	/** The way the shot was going. */
	angle: number;
	color: LinearColor;
	size: number;
	on: 'shield' | 'hull';
	/** Shield breakers tear at a shield, with more and longer spikes. */
	violent: boolean;
	/** When it starts to show, which is later for what bursts behind a shield. */
	from: number;
	seed: number;
}

/**
 * The flash of each hit, which lights what's around it. On a shield it's a bright edge across the
 * shot's way with spikes thrown back off it, on a hull a white-hot spot and streaks of sparks, and
 * a shot that goes through a shield bursts a second time behind it.
 */
export class ImpactFlares {
	private flares: Flare[] = [];

	add(hit: ShotHit, on: 'shield' | 'hull'): void {
		const { x, y, weapon, angle, share } = hit;
		const hurt = weapon.damage.shield + weapon.damage.hull;
		if (!hurt) return;
		// Beams land many times a second, so only some of their hits flare.
		if (weapon.guidance === 'beam' && Math.random() > 0.25) return;
		const size = (5 + Math.sqrt(hurt) * 2.2 + (weapon.blast ?? 0) * 0.25) * Math.max(0.4, share);
		const now = performance.now();
		const color =
			on === 'shield' ? shieldTint(weapon.type, weapon.color, weapon.sting) : weapon.color;
		const flare = {
			x,
			y,
			angle,
			size,
			seed: Math.random() * 6.28,
			violent: weapon.sting === 'breaker'
		};
		this.flares.push({ ...flare, color, on, from: now });
		if (on === 'shield' && weapon.bypass) {
			const deep = size * 1.4 + 10;
			this.flares.push({
				...flare,
				x: x + Math.sin(angle) * deep,
				y: y - Math.cos(angle) * deep,
				color: weapon.color,
				on: 'hull',
				from: now + 70
			});
		}
		if (this.flares.length > MOST_FLARES) this.flares.splice(0, this.flares.length - MOST_FLARES);
	}

	/** Adds the flares that still show, where the middle of the system is at (`cx`, `cy`). */
	draw(lights: Lights, cx: number, cy: number): void {
		const now = performance.now();
		this.flares = this.flares.filter(({ from }) => now - from < FLARE_SECONDS * 1000);
		for (const { x, y, angle, color, size, on, violent, from, seed } of this.flares) {
			const age = (now - from) / 1000 / FLARE_SECONDS;
			if (age < 0) continue;
			const fade = (1 - age) * (1 - age);
			const [px, py] = [cx + x, cy + y];
			const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
			// What it throws on everything near it.
			lights.glow(px, py, size * 6, color, 0.14 * fade);
			if (on === 'shield') {
				// A bright edge along the shield, across the way the shot came.
				const wide = size * (0.9 + age * 1.6);
				lights.add(
					'soft',
					px - cos * wide,
					py - sin * wide,
					px + cos * wide,
					py + sin * wide,
					size * 0.22,
					color,
					fade
				);
				lights.glow(px, py, size * (0.4 + age * 0.5), WHITE, 0.6 * fade);
				const spikes = violent ? 7 : 3;
				for (let spike = 0; spike < spikes; spike++) {
					const off =
						angle +
						Math.PI +
						(spike - (spikes - 1) / 2) * (violent ? 0.42 : 0.55) +
						Math.sin(seed + spike) * 0.2;
					const long =
						size *
						(violent ? 2.6 : 1.5) *
						(0.5 + age) *
						(0.55 + 0.45 * Math.sin(seed * 3 + spike * 2));
					lights.add(
						'haze',
						px,
						py,
						px + Math.sin(off) * long,
						py - Math.cos(off) * long,
						size * (0.2 + 0.08 * Math.sin(seed * 7 + spike * 3)),
						violent ? WHITE : color,
						0.9 * fade
					);
				}
				if (violent) lights.ring(px, py, size * (1 + age * 2.5), color, 0.8 * fade);
				continue;
			}
			lights.glow(px, py, size * (0.5 + age * 0.6), WHITE, fade);
			lights.glow(px, py, size * (1.2 + age), color, 0.7 * fade);
			// Sparks thrown off at uneven angles and speeds, each with a streak fading behind it.
			for (let streak = 0; streak < 7; streak++) {
				const off = seed * 7 + streak * 2.4 + Math.sin(seed * 5 + streak) * 0.5;
				const quick = 0.5 + 0.5 * Math.sin(seed * 11 + streak * 4.7);
				const far = size * (0.5 + (1.2 + 2 * quick) * (1 - (1 - age) ** 2));
				const near = Math.max(0, far - size * (0.5 + 0.9 * quick) * (1 - age));
				const [fx, fy] = [px + Math.sin(off) * far, py - Math.cos(off) * far];
				const wide = Math.max(1.5, size * 0.1);
				const glow = (0.5 + 0.5 * quick) * fade;
				lights.add(
					'haze',
					fx,
					fy,
					px + Math.sin(off) * near,
					py - Math.cos(off) * near,
					wide,
					color,
					glow
				);
				lights.glow(fx, fy, wide * 1.5, WHITE, glow * 0.8);
			}
		}
	}
}

/**
 * Throws up what a hit knocks loose, which depends on the kind of damage and on whether it landed
 * on a shield, a bare hull or a rock. Blasts make their own fire, so their hits add little.
 */
export function showImpact(effects: Effects, hit: ShotHit, on: 'shield' | 'hull' | 'rock'): void {
	const { x, y, weapon, angle, share } = hit;
	const { shield, hull, count, speed, tint } = IMPACTS[weapon.type];
	const color = tint
		? (weapon.color.map((part, i) => (part + tint[i]) / 2) as LinearColor)
		: weapon.color;
	// Bigger weapons throw more, though not in step with their damage.
	const weight = Math.min(4, 0.6 + Math.sqrt(weapon.damage.hull + weapon.damage.shield) / 5);
	const amount = (weapon.blast ? 0.3 : 1) * Math.max(0.3, share) * weight;
	effects.burst(on === 'shield' ? shield : hull, {
		x,
		y,
		// Off a shield it scatters back the way it came. A hull throws it wider.
		heading: angle + Math.PI,
		color,
		count: count * amount,
		speed: speed * (on === 'shield' ? 0.8 : 1) * (0.8 + weight / 4),
		size: 0.8 + weight / 4
	});
	if (on === 'hull' && (weapon.type === 'kinetic' || weapon.type === 'explosive'))
		effects.burst(BLAST_SMOKE, {
			x,
			y,
			heading: angle + Math.PI,
			color: [0.22, 0.21, 0.2],
			count: 2 * amount,
			speed: 40,
			size: 0.4 + weight / 5
		});
}
