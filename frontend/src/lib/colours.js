// One colour per page or block, the same on every screen. White text is readable on all of them.
export const COLOURS = ['#475569', '#1f6fb2', '#b4470f', '#6b46c1', '#0f766e', '#b3256e', '#4d7c0f', '#8a5a00', '#3f51b5', '#a32a2a'];

export const pageColour = (page) => COLOURS[page % COLOURS.length];
