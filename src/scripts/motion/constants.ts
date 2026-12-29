/*
 * The feel of the strip. Distances in frames, speeds in frames/s, stiffnesses (w) in rad/s.
 */

/** Horizontal gesture: share of what the hand travels, and the ceiling it is compressed to. */
export const GAIN = 0.6;
export const MAX_SPEED = 4.5;
/** Travel of one gesture: full up to FREE, then less and less, never past LIMIT. */
export const FREE_TRAVEL = 2;
export const TRAVEL_LIMIT = 3.05;
/** How much of the spent travel is recovered per second: a slow stroll has no ceiling. */
export const TRAVEL_LEAK = 0.6;
/** Below this the gesture changes its mind and goes back. */
export const INTENT = 0.12;

/** The film behind the target: while following the hand... */
export const FOLLOW_W = 18;
/** ...and while settling. */
export const SETTLE_MIN_W = 6;
export const SETTLE_MAX_W = 9;
/** It settles once the inertia is already below this speed. */
export const SETTLE_SPEED = 2;
/** Mouse wheel and vertical gesture. */
export const WHEEL_W = 10;

/** Rubber band at the ends (the iOS curve) and the most it stretches. */
export const RUBBER = 0.55;
export const RUBBER_REACH = 0.5;

/** Bounce: stiffness, speed from which there is a hit, and overshoots. */
export const BOUNCE_W = 9;
export const HIT_SPEED = 2;
export const HIT_OVERSHOOT = 0.1;
export const MAX_OVERSHOOT = 0.19;
/** Speed of the little jolt given when the strip has nothing further. */
export const NUDGE_SPEED = 0.05 * BOUNCE_W * Math.E;

/** Stiffness while the strip is being driven, and during the entrance. */
export const DRIVE_W = 10;
export const ENTRY_W = 5;
