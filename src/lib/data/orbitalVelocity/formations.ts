import type { FormationId } from '$lib/types/orbitalVelocity';

/** The shapes that ships flying together can keep. `layOut` works out the places in each. */
export const FORMATIONS: { id: FormationId; label: string; does: string }[] = [
	{ id: 'vee', label: 'Vee', does: 'Back and out to both sides, like geese' },
	{ id: 'vanguard', label: 'Vanguard', does: 'Out in front, with a gap to shoot through' },
	{ id: 'line', label: 'Line', does: 'Side by side with you' },
	{ id: 'column', label: 'Column', does: 'One behind the other' },
	{ id: 'echelon', label: 'Echelon', does: 'Staggered back on your right' },
	{ id: 'ring', label: 'Ring', does: 'All the way around you' },
	{ id: 'none', label: 'None', does: 'Anywhere near you, in no particular place' }
];

/**
 * How strictly escorts can be told to keep their places, on the same scale as `Fleet.discipline`.
 * `near` is what it does without a formation. In a fight they go for ships up to `chase` pixels from
 * the player, and at 0 they stay in their places and fire from there.
 */
export const DISCIPLINES: {
	id: number;
	label: string;
	does: string;
	near: string;
	fights: string;
	chase: number;
}[] = [
	{
		id: 1,
		label: 'Strict',
		does: 'They stick to their places and circle around with you as you turn',
		near: 'They stay close to you',
		fights: 'In a fight they stay there and shoot what comes in range',
		chase: 0
	},
	{
		id: 0.85,
		label: 'Steady',
		does: 'They drift a little, and get around to your sides after you turn',
		near: 'They stay fairly close to you',
		fights: 'In a fight they go for enemies that are close to you',
		chase: 1000
	},
	{
		id: 0.4,
		label: 'Loose',
		does: 'They wander about, more or less in formation',
		near: 'They spread out, but stay around',
		fights: 'In a fight they chase enemies a long way',
		chase: 2500
	}
];

export const chaseOf = (discipline: number): number =>
	DISCIPLINES.find(({ id }) => id === discipline)?.chase ?? 0;

export const isFormation = (value: unknown): value is FormationId =>
	FORMATIONS.some(({ id }) => id === value);
export const isDiscipline = (value: unknown) => DISCIPLINES.some(({ id }) => id === value);
