// Poses offered under the character model. Each lists the viewer's animation names
// to try in order, since not every race and body has every animation.
export interface WowPose {
	id: string;
	label: string;
	animations: string[];
}

export const WOW_POSES: WowPose[] = [
	{ id: 'stand', label: 'Stand', animations: ['Stand'] },
	{ id: 'select', label: 'Char Select', animations: ['StandCharacterCreate', 'Stand'] },
	{ id: 'ready', label: 'Ready', animations: [] },
	{ id: 'cast', label: 'Cast', animations: ['ReadySpellOmni', 'ReadySpellDirected'] },
	{ id: 'sit', label: 'Sit', animations: ['SitGround', 'SitGroundDown'] },
	{ id: 'kneel', label: 'Kneel', animations: ['KneelLoop'] },
	{ id: 'read', label: 'Read', animations: ['EmoteReadLoop'] },
	{ id: 'dance', label: 'Dance', animations: ['EmoteDance'] },
	{ id: 'wave', label: 'Wave', animations: ['EmoteWave'] },
	{ id: 'cheer', label: 'Cheer', animations: ['EmoteCheer'] },
	{ id: 'salute', label: 'Salute', animations: ['EmoteSalute'] },
	{ id: 'flex', label: 'Flex', animations: ['EmoteFlex'] },
	{ id: 'laugh', label: 'Laugh', animations: ['EmoteLaugh'] },
	{ id: 'roar', label: 'Roar', animations: ['EmoteRoar', 'BattleRoar'] },
	{ id: 'sleep', label: 'Sleep', animations: ['Sleep'] },
	{ id: 'dead', label: 'Dead', animations: ['WADead01', 'Drowned'] }
];

/** The combat-ready stance that suits what the character is holding. */
export function readyAnimations(mainHandType?: string): string[] {
	switch (mainHandType) {
		case 'TWOHWEAPON':
			return ['Ready2H', 'Ready1H'];
		case 'RANGED':
			return ['ReadyBow', 'Ready1H'];
		case undefined:
			return ['ReadyUnarmed'];
		default:
			return ['Ready1H'];
	}
}
