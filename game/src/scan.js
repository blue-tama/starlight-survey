// Starlight Survey — the scanner. A scan spends fuel, reaches out in a
// ring, and answers: the nearest unscanned site inside range gives up its
// discovery, which changes what the next move should be.

import { SCAN_RANGE, SCAN_COST, SCAN_COOLDOWN, SCAN_PULSE_SECONDS } from './config.js';
import { nearestSite } from './world.js';

/** Fresh scanner state. */
export function buildScanner() {
  return {
    cooldown: 0,
    pulse: null, // {x, y, age} while a scan ring is expanding
    lastResult: null, // 'found' | 'empty' | 'nofuel' | null
    scansFired: 0, // scans that actually went out, for the end screen
  };
}

/** Tick the cooldown and the expanding pulse ring. */
export function tickScanner(scanner, dt) {
  if (scanner.cooldown > 0) scanner.cooldown -= dt;
  if (scanner.pulse) {
    scanner.pulse.age += dt;
    if (scanner.pulse.age >= SCAN_PULSE_SECONDS) scanner.pulse = null;
  }
}

/**
 * Fire a scan from the ship. Returns { kind, site? }:
 * - 'nofuel' when the tank cannot pay for it
 * - 'cooldown' when the scanner is still recharging
 * - 'empty' when nothing unscanned lies in range
 * - 'found' with the site that just gave up its discovery
 */
export function fireScan(scanner, ship, world) {
  if (ship.fuel < SCAN_COST) {
    scanner.lastResult = 'nofuel';
    return { kind: 'nofuel' };
  }
  if (scanner.cooldown > 0) {
    return { kind: 'cooldown' };
  }
  ship.fuel -= SCAN_COST;
  scanner.cooldown = SCAN_COOLDOWN;
  scanner.scansFired += 1;
  scanner.pulse = { x: ship.x, y: ship.y, age: 0 };
  const site = nearestSite(world, ship.x, ship.y, SCAN_RANGE);
  if (!site) {
    scanner.lastResult = 'empty';
    return { kind: 'empty' };
  }
  site.scanned = true;
  scanner.lastResult = 'found';
  return { kind: 'found', site };
}
