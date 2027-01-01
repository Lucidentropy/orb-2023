import type { ShipClassId, SizeClassId } from '$lib/types/orbitalVelocity';
import type { CodexTable } from './codexTypes';
import { SHIPS } from './ships';
import { classLabel, sightAcross, sightBetween, SIZE_CLASSES, sizeClassOf } from './sizeClasses';
import { rangeOf, WEAPONS } from './weapons';

/** A typical ship of each size, for its picture and to compare them at the same scale. */
export const SIZE_EXAMPLES: Record<SizeClassId, ShipClassId> = {
	small: 'fighter',
	light: 'corvette',
	medium: 'destroyer',
	heavy: 'battlecruiser',
	capital: 'dreadnought',
	supercapital: 'spearhead'
};

/** How much of a weapon's range ships of each size get to use on each other. */
export const sightTable = (): CodexTable => ({
	title: 'How much of the range is left',
	head: ['Your size', ...SIZE_CLASSES.map(({ letter }) => `Against ${letter}`)],
	rows: SIZE_CLASSES.map((size) => [
		classLabel(size),
		...SIZE_CLASSES.map((other) => `${Math.round(sightAcross(size, other) * 100)}%`)
	])
});

/** What a difference in size does to locking on, with two ships as an example. */
export function sightText(): string[] {
	const [small, big] = [SHIPS[SIZE_EXAMPLES.small], SHIPS[SIZE_EXAMPLES.capital]];
	const [turret, missile] = [WEAPONS['laser-turret'], WEAPONS.missile].map(rangeOf);
	const meters = (range: number) => `${Math.round(range).toLocaleString('en-US')} m`;
	const near = (range: number) => meters(range * sightBetween(small, big));
	const named = (ship: typeof small) => `${ship.name} (size ${sizeClassOf(ship).letter})`;
	return [
		'Turrets and missiles can only lock onto a ship that’s in range. If it’s a lot smaller or bigger than yours, you have to get closer first. The same goes for ships nobody is playing: they also have to be closer before they come after you.',
		`Say you fly a ${named(small)} at a ${named(big)}. Its laser turrets reach ${meters(turret)}, but they can’t lock onto you until you’re within ${near(turret)}. Your missiles reach ${meters(missile)}, and you have to be within ${near(missile)} before they follow it.`,
		'It’s the same in both directions, so neither ship gets better range out of it. Mostly it helps small ships sneak up on huge ones. Guns you aim yourself ignore all this and reach as far as they always do. Shooting gives you away, though: for a few seconds after you fire, everyone can lock onto you from their full range.'
	];
}
