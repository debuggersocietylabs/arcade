// City layout constants (kept free of imports so any module can use them without import cycles).
export const BLOCKS = 8; // BLOCKS x BLOCKS city blocks
export const BLOCK = 40; // block edge length
export const ROAD = 12; // road width
export const PITCH = BLOCK + ROAD; // distance between parallel road centre lines
export const HALF = (BLOCKS * PITCH) / 2; // outermost road centre line is at +/- HALF
export const WORLD_LIMIT = HALF + ROAD / 2 - 1; // entities are clamped to +/- this (east, west, north)
/** The harbor district lies south of the street grid: a quay of this depth before the water. */
export const HARBOR_DEPTH = 100;
export const Z_MIN = -(WORLD_LIMIT + HARBOR_DEPTH);

