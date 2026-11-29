export const WOW_CLASSES: Record<number, {
    name: string;
    color: string;
    specs: { name: string; abbrev: string; role: 'Tank' | 'Healer' | 'DPS' }[];
}> = {
    1: {
        name: 'Warrior', color: '#C79C6E',
        specs: [
            { name: 'Arms', abbrev: 'Arms', role: 'DPS' },
            { name: 'Fury', abbrev: 'Fury', role: 'DPS' },
            { name: 'Protection', abbrev: 'Prot', role: 'Tank' },
        ],
    },
    2: {
        name: 'Paladin', color: '#F58CBA',
        specs: [
            { name: 'Holy', abbrev: 'Holy', role: 'Healer' },
            { name: 'Protection', abbrev: 'Prot', role: 'Tank' },
            { name: 'Retribution', abbrev: 'Ret', role: 'DPS' },
        ],
    },
    3: {
        name: 'Hunter', color: '#ABD473',
        specs: [
            { name: 'Beast Mastery', abbrev: 'BM', role: 'DPS' },
            { name: 'Marksmanship', abbrev: 'MM', role: 'DPS' },
            { name: 'Survival', abbrev: 'Surv', role: 'DPS' },
        ],
    },
    4: {
        name: 'Rogue', color: '#FFF569',
        specs: [
            { name: 'Assassination', abbrev: 'Assn', role: 'DPS' },
            { name: 'Outlaw', abbrev: 'Outlaw', role: 'DPS' },
            { name: 'Subtlety', abbrev: 'Sub', role: 'DPS' },
        ],
    },
    5: {
        name: 'Priest', color: '#FFFFFF',
        specs: [
            { name: 'Discipline', abbrev: 'Disc', role: 'Healer' },
            { name: 'Holy', abbrev: 'Holy', role: 'Healer' },
            { name: 'Shadow', abbrev: 'Shadow', role: 'DPS' },
        ],
    },
    6: {
        name: 'Death Knight', color: '#C41F3B',
        specs: [
            { name: 'Blood', abbrev: 'Blood', role: 'Tank' },
            { name: 'Frost', abbrev: 'Frost', role: 'DPS' },
            { name: 'Unholy', abbrev: 'Unholy', role: 'DPS' },
        ],
    },
    7: {
        name: 'Shaman', color: '#0070DE',
        specs: [
            { name: 'Elemental', abbrev: 'Ele', role: 'DPS' },
            { name: 'Enhancement', abbrev: 'Enhance', role: 'DPS' },
            { name: 'Restoration', abbrev: 'Resto', role: 'Healer' },
        ],
    },
    8: {
        name: 'Mage', color: '#69CCF0',
        specs: [
            { name: 'Arcane', abbrev: 'Arcane', role: 'DPS' },
            { name: 'Fire', abbrev: 'Fire', role: 'DPS' },
            { name: 'Frost', abbrev: 'Frost', role: 'DPS' },
        ],
    },
    9: {
        name: 'Warlock', color: '#9482C9',
        specs: [
            { name: 'Affliction', abbrev: 'Afflict', role: 'DPS' },
            { name: 'Demonology', abbrev: 'Demo', role: 'DPS' },
            { name: 'Destruction', abbrev: 'Destro', role: 'DPS' },
        ],
    },
    10: {
        name: 'Monk', color: '#00FF96',
        specs: [
            { name: 'Brewmaster', abbrev: 'Brew', role: 'Tank' },
            { name: 'Mistweaver', abbrev: 'Mist', role: 'Healer' },
            { name: 'Windwalker', abbrev: 'WW', role: 'DPS' },
        ],
    },
    11: {
        name: 'Druid', color: '#FF7D0A',
        specs: [
            { name: 'Balance', abbrev: 'BoomKin', role: 'DPS' },
            { name: 'Feral', abbrev: 'Feral', role: 'DPS' },
            { name: 'Guardian', abbrev: 'Guardian', role: 'Tank' },
            { name: 'Restoration', abbrev: 'Resto', role: 'Healer' },
        ],
    },
    12: {
        name: 'Demon Hunter', color: '#A330C9',
        specs: [
            { name: 'Havoc', abbrev: 'Havoc', role: 'DPS' },
            { name: 'Vengeance', abbrev: 'Veng', role: 'Tank' },
            { name: 'Devourer', abbrev: 'Devour', role: 'DPS' },
        ],
    },
    13: {
        name: 'Evoker', color: '#33937F',
        specs: [
            { name: 'Devastation', abbrev: 'Dev', role: 'DPS' },
            { name: 'Preservation', abbrev: 'Pres', role: 'Healer' },
            { name: 'Augmentation', abbrev: 'Aug', role: 'DPS' },
        ],
    },
};

export const FOREVER_SPECS: { name: string; abbrev: string; role: 'Tank' | 'Healer' | 'DPS' }[] = [
    { name: 'Elemental Combat', abbrev: 'Ele', role: 'DPS' },
    { name: 'Feral Combat', abbrev: 'Feral', role: 'DPS' }
];

export const wowRaceNames: Record<number, string> = {
    1: 'Human',
    2: 'Orc',
    3: 'Dwarf',
    4: 'Night Elf',
    5: 'Undead',
    6: 'Tauren',
    7: 'Gnome',
    8: 'Troll',
    9: 'Goblin',
    10: 'Blood Elf',
    11: 'Draenei',
    21: 'Ice Troll',
    22: 'Worgen',
    23: 'Gilnean',
    24: 'Pandaren',
    25: 'Pandaren',
    26: 'Pandaren',
    27: 'Nightborne',
    28: 'Highmountain Tauren',
    29: 'Void Elf',
    30: 'Lightforged Draenei',
    31: 'Zandalari Troll',
    32: 'Kul Tiran',
    34: 'Dark Iron Dwarf',
    35: 'Vulpera',
    36: "Mag'har Orc",
    37: 'Mechagnome',
    52: 'Dracthyr',
    70: 'Dracthyr',
    84: 'Earthen',
    85: 'Earthen',
    91: 'Haranir',
    95: 'High Order Skyborne',
    96: 'Windshaper Skyborne'
};

export const ROLE_COLOR: Record<string, string> = {
    Tank: '#0070DE',
    Healer: '#00FF96',
    DPS: '#cb4848',
};

export const wowChannelColors = {
    lfg: '#FEC1C0',
    system: '#FFFF00',
    guild: '#3CE13F',
    officer: '#40BC40',
    party: '#AAABFE',
    leader: '#77C8FF',
    spells: '#67BCFF',
    quest: '#CC9933'
};
