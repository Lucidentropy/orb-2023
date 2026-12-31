/** Who a tool is for, when it isn't for every player. */
export type Tone = 'tester' | 'creator' | 'admin';

export const toneClass = (tone: Tone | undefined) => tone && `game-tone-${tone}`;
