import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, page } from './game.mjs';

const { DICE_FACES, GAMBLING, newsAt, settleDice, throwDice } = await data('barLife');
const { findSystem } = await data('systems/index');
const { restingDice, rollDice, TABLE } = await page('diceRoll.ts');

const FACES = [1, 2, 3, 4, 5, 6];
const throws = FACES.flatMap((a) => FACES.flatMap((b) => FACES.map((c) => [a, b, c])));
/** Which of a die's own directions each face is on, from 1 to 6. */
const SIDES = [
	[2, 1],
	[0, 1],
	[1, 1],
	[1, -1],
	[0, -1],
	[2, -1]
];
const faceUp = (value, { turn }) => turn[SIDES[value - 1][0]][2] * SIDES[value - 1][1] > 0.99;

describe('Dice in the bar', () => {
	test('the house keeps a little of what is staked, and never more than 5%', () => {
		assert.equal(DICE_FACES.length, FACES.length);
		const back = throws.reduce((sum, faces) => sum + settleDice(faces).pays, 0) / throws.length;
		assert.ok(back < 1 && back > 0.95, `${back} of a stake comes back`);
	});
	test('the score decides what a throw pays', () => {
		const { pays } = GAMBLING;
		assert.equal(settleDice([1, 1, 1]).pays, pays.triple);
		assert.equal(settleDice([6, 5, 1]).pays, pays.win);
		assert.equal(settleDice([6, 4, 1]).pays, pays.tie);
		assert.equal(settleDice([5, 4, 1]).pays, 0);
		const { faces, won } = throwDice(500);
		assert.equal(won, settleDice(faces).pays * 500);
	});
	test('the dice stop flat on the table with the thrown faces up', () => {
		for (const faces of throws.filter((_, index) => index % 9 === 0)) {
			const frames = rollDice(faces);
			assert.ok(frames.length > 1);
			for (const [index, die] of frames.at(-1).entries()) {
				assert.ok(faceUp(faces[index], die), `${faces} shows the wrong face`);
				assert.ok(Math.abs(die.at[0]) < TABLE.width / 2 && Math.abs(die.at[1]) < TABLE.depth / 2);
			}
			restingDice(faces).forEach((die, index) => assert.ok(faceUp(faces[index], die)));
		}
	});
});

test('nobody in a bar says the same thing twice', () => {
	const star = findSystem('home');
	const port = star.objects.find(({ id }) => id === 'orb-station');
	for (let hour = 0; hour < 48; hour++) {
		const news = newsAt(star, port, hour * 3_600_000);
		assert.equal(new Set(news).size, news.length);
	}
});
