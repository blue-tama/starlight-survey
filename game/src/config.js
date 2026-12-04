// Starlight Survey — tuning constants. One place for every number that
// decides how the game feels, so balancing never means hunting through files.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Ship
export const SHIP_RADIUS = 11;
export const THRUST_ACCEL = 170; // px per second squared
export const MAX_SPEED = 265; // px per second
export const DRAG = 0.35; // velocity kept per second is exp(-DRAG * dt)
export const FUEL_BURN_PER_SECOND = 3.4; // while thrusting
export const FUEL_MAX = 100;
export const HULL_MAX = 100;

// Scanner
export const SCAN_RANGE = 250;
export const SCAN_COST = 2; // fuel per scan
export const SCAN_COOLDOWN = 1.0; // seconds
export const SCAN_PULSE_SECONDS = 0.9;

// Interaction
export const COLLECT_RANGE_PAD = 56; // beyond a site's radius
export const DOCK_RANGE = 64; // distance from home station to dock
export const RELAY_REFUEL = 40; // fuel a relay charge restores
export const RELAY_CHARGES = 2;

// Hazards
export const ASTEROID_HULL_PER_SECOND = 6;
export const BUMP_HULL_DAMAGE = 8;
export const BUMP_COOLDOWN = 1.0;

// Mission
export const MISSION_TARGET_CREDITS = 500; // collect this much, then dock home
export const LOG_MAX_ENTRIES = 9;

// Colours of the interface chrome.
export const UI = {
  ink: '#dce8f5',
  dim: '#8fa3bd',
  faint: '#5c6f8a',
  accent: '#7fe0d0',
  amber: '#ffb454',
  danger: '#ff6b5e',
  panel: 'rgba(8, 14, 28, 0.78)',
  panelEdge: 'rgba(127, 224, 208, 0.28)',
};
