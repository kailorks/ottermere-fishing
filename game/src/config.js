// Ottermere: fixed layout of the 1280x800 play field. The canvas is drawn at this size and scaled to the window.
export const VIEW_W = 1280;
export const VIEW_H = 800;

// The lake scene sits left of the ledger panel, so the interface never covers the water.
export const SCENE = { x: 0, y: 0, w: 930, h: 800 };
export const PANEL = { x: 930, y: 0, w: 350, h: 800 };
export const TOP_BAR_H = 46;

// The water line and the skiff the otter fishes from.
export const SURFACE_Y = 352;
export const SKIFF_X = 150;
export const PX_PER_METRE = 52; // nominal depth scale
/** Pixels per metre at a spot: every spot's full depth fills the water column down to the lake bed. */
export const pxPerMetre = (spot) => (800 - 34 - 352) / spot.depth;

// Day clock: the lake opens at 05:00 and the day ends at 23:30 (minutes since midnight).
export const DAY_START = 5 * 60;
export const DAY_END = 23 * 60 + 30;
export const SECONDS_PER_GAME_MINUTE = 0.22;

export const COIN = 'c';
