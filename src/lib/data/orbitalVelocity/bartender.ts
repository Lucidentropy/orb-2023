import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { SystemObject } from '$lib/types/orbitalVelocity';
import type { BarDrink } from '$lib/types/ovBars';

/** What bars pour. Each has four of them. */
export const DRINKS: Record<string, BarDrink> = {
	blue: {
		name: 'The Blue One',
		glass: 'tumbler',
		color: '#4cc4ff',
		pour: 'The Blue One. Nobody knows what’s in it, and I mixed it.',
		gone: 'Your teeth are blue now. It wears off in a jump or two.'
	},
	green: {
		name: 'The Brave One',
		glass: 'tumbler',
		color: '#7dff6a',
		pour: 'The green one. If it moves, let it finish.',
		gone: 'You kept it down. I owe the cook ten credits.'
	},
	coolant: {
		name: 'Coolant Sour',
		glass: 'cocktail',
		color: '#6affd8',
		pour: 'Coolant Sour. There’s no real coolant in it. Not since the inspection.',
		gone: 'Your lips should stop buzzing by the time you’re back in your ship.'
	},
	horizon: {
		name: 'Event Horizon',
		glass: 'cocktail',
		color: '#a06aff',
		pour: 'Event Horizon. The first sip is the hard one. After that you can’t stop anyway.',
		gone: 'How long do you think you’ve been sitting there? Ha. No, much longer.'
	},
	docker: {
		name: 'Docker’s Lager',
		glass: 'mug',
		color: '#ffb048',
		pour: 'Docker’s Lager. It’s cold, it’s wet, and that’s the whole review.',
		gone: 'That went down fast. Long haul?'
	},
	stout: {
		name: 'Dark Matter Stout',
		glass: 'mug',
		color: '#6a3f34',
		pour: 'Dark Matter Stout. It weighs more than it should.',
		gone: 'Careful getting off the stool. You’re heavier than when you sat down.'
	},
	coffee: {
		name: 'Pilot’s Coffee',
		glass: 'cup',
		color: '#8a5a3c',
		pour: 'Coffee. Brewed this morning. I won’t say which morning.',
		gone: 'You blinked twice that whole time. That’s how you know it works.'
	},
	soup: {
		name: 'Hot Noodle Water',
		glass: 'cup',
		color: '#ffd98a',
		pour: 'Noodle water. The noodles are extra, and we’re out of noodles.',
		gone: 'You drank it. Most people use it to warm their hands.'
	}
};

/** What's on the menu in a port's bar: always the same four. */
export function menuAt(port: SystemObject): string[] {
	const random = seededRandom(hashText(`menu:${port.id}`));
	const left = Object.keys(DRINKS);
	return Array.from({ length: 4 }, () => left.splice(Math.floor(random() * left.length), 1)[0]);
}

/** What the robot behind the bar says when someone sits down. */
export const GREETINGS = [
	'What can I get you? The first one’s free. So are the others. I don’t have pockets.',
	'Sit down, take your helmet off. Or don’t. Nobody here does.',
	'You look like you’ve been in that suit for nine jumps. Drink?',
	'New face. Same helmet as three other people. What’ll it be?'
];

/** What it says when asked how it's going. */
export const SMALL_TALK = [
	'I’ve wiped this spot 40,000 times. It’s never coming off.',
	'I don’t drink. I was built without the throat for it.',
	'Somebody left a helmet here last week. With a tip in it.',
	'I remember every order. I pretend not to. People like that.',
	'Dock’s full, bar’s full, tanks are empty. Normal day.',
	'If they’re whispering in the booth, it’s about prices. It’s always prices.',
	'They wanted to replace me with a vending machine. We’re friends now. It’s complicated.',
	'I used to fly freight. Well, I was freight.'
];

export const SIPS = ['Easy. That’s not fuel.', 'Good, isn’t it? Don’t answer that.'];

export const NOBODY = 'Nobody here is looking for a pilot today. Try the mission board.';
export const NO_TIPS =
	'It’s quiet out here. Go and listen at the booth. They forget how far sound carries.';
export const NO_MORE_TIPS =
	'That’s all I’ve got. Go and listen at the booth. They forget how far sound carries.';
