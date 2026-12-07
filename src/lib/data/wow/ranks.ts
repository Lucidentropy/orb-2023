export const wowRankNames: Record<number, string> = {
    0: 'Guild Leader',
    1: 'Guild Mistress',
    2: 'High Vanguard',
    3: 'Vanguard',
    4: 'Hall of Fame',
    5: 'Inactive',
    6: 'Guild Veteran',
    7: 'Orb Regular',
    8: 'New Crew'
};

// A new guild's ranks, as the game names them.
export const wowDefaultRankNames: Record<number, string> = {
    0: 'Guild Master',
    1: 'Officer',
    2: 'Veteran',
    3: 'Member',
    4: 'Initiate'
};

// Solid shapes on a 24 unit grid, so they stay readable at 14-16px.
export const wowRankIcons: Record<number, string> = {
    // Crown
    0: `<path d="M3 8l4.6 4.2L12 5l4.4 7.2L21 8l-1.7 9.5H4.7z" fill="#e2b84a"/><rect x="4.7" y="18.6" width="14.6" height="2.4" rx=".6" fill="#e2b84a"/><circle cx="12" cy="13.5" r="1.6" fill="#0b1a2b" opacity=".55"/>`,
    // Crown with a gem
    1: `<path d="M3 8l4.6 4.2L12 5l4.4 7.2L21 8l-1.7 9.5H4.7z" fill="#e889b8"/><rect x="4.7" y="18.6" width="14.6" height="2.4" rx=".6" fill="#e889b8"/><circle cx="12" cy="13.5" r="2" fill="#fff" opacity=".8"/>`,
    // Crossed swords
    2: `<g stroke="#66ccff" stroke-linecap="round"><path d="M5 4l12 12M19 4L7 16" stroke-width="2.6"/><path d="M14 19.5l5.5-5.5M4.5 14l5.5 5.5" stroke-width="2.2"/></g><circle cx="20" cy="20" r="1.6" fill="#66ccff"/><circle cx="4" cy="20" r="1.6" fill="#66ccff"/>`,
    // Sword
    3: `<path d="M12 2l2.2 3.2V15h-4.4V5.2z" fill="#66ccff"/><rect x="6.5" y="15" width="11" height="2.4" rx=".8" fill="#66ccff"/><rect x="10.9" y="17.4" width="2.2" height="3.4" fill="#66ccff"/><circle cx="12" cy="21.6" r="1.5" fill="#66ccff"/>`,
    // Star in a wreath
    4: `<path d="M12 3.5l2.3 4.7 5.2.8-3.8 3.6.9 5.1-4.6-2.4-4.6 2.4.9-5.1-3.8-3.6 5.2-.8z" fill="#c9a463"/><path d="M5 9c-1.6 4.2-.4 9 4.3 11.6M19 9c1.6 4.2.4 9-4.3 11.6" fill="none" stroke="#c9a463" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>`,
    // Shield with a V
    5: `<path d="M12 2l8.5 3.2v6.3c0 5.6-3.6 9.4-8.5 11-4.9-1.6-8.5-5.4-8.5-11V5.2z" fill="#4f7fae"/><path d="M8 8.5l4 8 4-8" fill="none" stroke="#cfe6f7" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    // Hourglass
    6: `<rect x="5" y="2.5" width="14" height="2.6" rx=".8" fill="#b9c6d3"/><rect x="5" y="18.9" width="14" height="2.6" rx=".8" fill="#b9c6d3"/><path d="M7 5.1h10c0 4-3 5.6-3.6 6.9.6 1.3 3.6 2.9 3.6 6.9H7c0-4 3-5.6 3.6-6.9C10 10.7 7 9.1 7 5.1z" fill="#b9c6d3" opacity=".75"/><path d="M9.5 16.5h5l-2.5-2.5z" fill="#0b1a2b" opacity=".5"/>`,
    // Sprout
    7: `<path d="M12 21.5V12" stroke="#6fcf72" stroke-width="2.2" stroke-linecap="round"/><path d="M12 13c0-4.6 3.2-7.8 8.5-7.8 0 4.6-3.2 7.8-8.5 7.8z" fill="#6fcf72"/><path d="M12 15.5c0-3.8-2.7-6.5-7.2-6.5 0 3.8 2.7 6.5 7.2 6.5z" fill="#6fcf72" opacity=".8"/>`,
    // Spark
    8: `<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z" fill="#8fd0e6"/>`
};
