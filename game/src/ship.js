// Starlight Survey — the survey ship: thrust, drift, fuel, hull, and the
// little autopilot that flies toward a clicked point on the map.

import {
  THRUST_ACCEL, MAX_SPEED, DRAG, FUEL_BURN_PER_SECOND, FUEL_MAX, HULL_MAX,
  SHIP_RADIUS, DOCK_RANGE, ASTEROID_HULL_PER_SECOND, BUMP_HULL_DAMAGE,
  BUMP_COOLDOWN,
} from './config.js';
import { clamp, distance } from './rng.js';

/** A fresh ship, docked at home with a full tank. */
export function buildShip(home) {
  return {
    x: home.x + home.radius + 26,
    y: home.y,
    vx: 0,
    vy: 0,
    angle: 0, // facing, radians
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    credits: 0,
    samples: 0,
    thrusting: false,
    autopilot: null, // {x, y} or null
    docked: true,
    bumpCooldown: 0,
    hazardInside: false,
  };
}

/** Thrust in a direction (unit vector), burning fuel and building speed. */
export function applyThrust(ship, dx, dy, dt) {
  if (ship.fuel <= 0) return;
  const len = Math.hypot(dx, dy) || 1;
  ship.vx += (dx / len) * THRUST_ACCEL * dt;
  ship.vy += (dy / len) * THRUST_ACCEL * dt;
  ship.angle = Math.atan2(dy, dx);
  ship.fuel = Math.max(0, ship.fuel - FUEL_BURN_PER_SECOND * dt);
  ship.thrusting = true;
}

/**
 * Steer toward the autopilot target: thrust at it, brake as it nears, and
 * clear the target on arrival. Returns true while the autopilot is working.
 */
export function autopilotStep(ship, dt) {
  const target = ship.autopilot;
  if (!target) return false;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (dist < 26 && speed < 40) {
    // Arrived: kill the leftover drift so the ship holds station, then
    // hand control back.
    ship.vx *= 0.15;
    ship.vy *= 0.15;
    ship.autopilot = null;
    return false;
  }
  if (dist < 90) {
    // Close in: brake while fast, creep while slow and off-target, settle
    // while slow and nearly there — so the ship always converges instead
    // of drifting through the arrival zone untouched.
    if (speed > 45) {
      applyThrust(ship, -ship.vx, -ship.vy, dt);
    } else if (dist > 30) {
      applyThrust(ship, dx, dy, dt);
    } else if (speed > 8) {
      applyThrust(ship, -ship.vx, -ship.vy, dt);
    }
    return true;
  }
  applyThrust(ship, dx, dy, dt);
  return true;
}

/** Move the ship one step: drag, speed cap, and staying inside the map. */
export function integrateShip(ship, dt, world) {
  const dragFactor = Math.exp(-DRAG * dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft walls: the survey zone ends at the map edge.
  const m = SHIP_RADIUS + 4;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > world.width - m) { ship.x = world.width - m; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > world.height - m) { ship.y = world.height - m; ship.vy = -Math.abs(ship.vy) * 0.4; }
  if (ship.bumpCooldown > 0) ship.bumpCooldown -= dt;
}

/**
 * Bounce off planets and chew the hull inside the asteroid field.
 * Returns a list of event keys for the frame: 'bump' | 'hazard' | 'hazard-exit'.
 */
export function hazardStep(ship, world, dt) {
  const events = [];
  for (const site of world.sites) {
    const d = distance(ship.x, ship.y, site.x, site.y);
    if (d < site.radius + SHIP_RADIUS - 2) {
      if (ship.bumpCooldown <= 0 && site.kind !== 'asteroids') {
        // Push out along the normal and reflect the velocity.
        const nx = (ship.x - site.x) / (d || 1);
        const ny = (ship.y - site.y) / (d || 1);
        ship.x = site.x + nx * (site.radius + SHIP_RADIUS);
        ship.y = site.y + ny * (site.radius + SHIP_RADIUS);
        const into = ship.vx * nx + ship.vy * ny;
        if (into < 0) {
          ship.vx -= 2 * into * nx;
          ship.vy -= 2 * into * ny;
          ship.vx *= 0.5;
          ship.vy *= 0.5;
        }
        ship.hull = Math.max(0, ship.hull - BUMP_HULL_DAMAGE);
        ship.bumpCooldown = BUMP_COOLDOWN;
        events.push('bump');
      }
    }
    if (site.hazard) {
      const inside = d < site.radius;
      if (inside && !ship.hazardInside) events.push('hazard');
      if (!inside && ship.hazardInside) events.push('hazard-exit');
      ship.hazardInside = inside;
      if (inside) ship.hull = Math.max(0, ship.hull - ASTEROID_HULL_PER_SECOND * dt);
    }
  }
  return events;
}

/** True when the ship is slow and close enough to dock at home. */
export function nearHome(ship, world) {
  const speed = Math.hypot(ship.vx, ship.vy);
  return distance(ship.x, ship.y, world.home.x, world.home.y) <= world.home.radius + DOCK_RANGE && speed < 60;
}

/** True when the ship is slow and close enough to use the relay. */
export function nearRelay(ship, world) {
  const speed = Math.hypot(ship.vx, ship.vy);
  return distance(ship.x, ship.y, world.relay.x, world.relay.y) <= world.relay.radius + DOCK_RANGE && speed < 60;
}

/** Refill the tank; returns the fuel restored. */
export function refuel(ship, amount) {
  const before = ship.fuel;
  ship.fuel = clamp(ship.fuel + amount, 0, FUEL_MAX);
  return ship.fuel - before;
}
