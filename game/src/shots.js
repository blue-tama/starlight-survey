// Starlight Survey — deterministic demo states for screenshots. A `?shot=`
// query picks a moment of the game and stages it: the ship, the fuel, and
// the log are set so the frame shows the game at its best. The states are
// built from the same world, ship and log the game itself uses, so every
// screenshot is a real render of the game running.

import { addLog } from './log.js';

/**
 * Stage one of the named shots. Returns the screen the game should open on
 * ('title' | 'playing'), after arranging the game state for the shot.
 */
export function applyShot(game, shot) {
  const { ship, world, log } = game;
  if (shot === 'start') {
    return 'title';
  }
  if (shot === 'play') {
    // Mid-flight: thrusting past Veyl toward the deep field, a couple of
    // finds already in the log, fuel half spent — the cover frame.
    const veyl = world.sites.find((s) => s.id === 'veyl');
    veyl.scanned = true;
    ship.x = veyl.x - 150;
    ship.y = veyl.y + 90;
    ship.vx = 190;
    ship.vy = -55;
    ship.angle = Math.atan2(-55, 190);
    ship.thrusting = true;
    ship.fuel = 61;
    ship.hull = 88;
    ship.credits = 145;
    ship.samples = 2;
    ship.docked = false;
    ship.autopilot = { x: world.sites.find((s) => s.id === 'aurelith').x, y: world.sites.find((s) => s.id === 'aurelith').y };
    world.sites.find((s) => s.id === 'tessell').scanned = true;
    world.sites.find((s) => s.id === 'tessell').collected = true;
    world.sites.find((s) => s.id === 'brinehollow').scanned = true;
    world.sites.find((s) => s.id === 'brinehollow').collected = true;
    addLog(log, 142, 'Ferric dunes on Tessell · +40 cr', 'find');
    addLog(log, 96, 'Brine vents on Brinehollow · +55 cr', 'find');
    addLog(log, 61, 'Scanned Veyl — Storm spores · 110 cr', 'info');
    addLog(log, 12, 'Launched from Meridian Anchorage', 'info');
    game.elapsed = 187;
    return 'playing';
  }
  if (shot === 'scan') {
    // The scan answers: a pulse ring reaches out from the ship beside
    // Aurelith, whose secret has just been revealed.
    const aurelith = world.sites.find((s) => s.id === 'aurelith');
    aurelith.scanned = true;
    ship.x = aurelith.x - 190;
    ship.y = aurelith.y + 40;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = 0;
    ship.fuel = 44;
    ship.hull = 76;
    ship.credits = 255;
    ship.samples = 3;
    ship.docked = false;
    game.scanner.pulse = { x: ship.x, y: ship.y, age: 0.15 };
    game.banner = { title: 'DISCOVERY — Xenocrystal veins', sub: 'Aurelith · worth 200 cr · press E to collect', color: '#ffb454', at: game.time };
    addLog(log, 301, 'Xenocrystal veins on Aurelith · 200 cr', 'find');
    addLog(log, 244, 'Storm spores on Veyl · +110 cr', 'find');
    addLog(log, 96, 'Brine vents on Brinehollow · +55 cr', 'find');
    game.elapsed = 320;
    return 'playing';
  }
  if (shot === 'home') {
    // Back at Meridian Anchorage with the hold full: the mission closes.
    ship.x = world.home.x + 40;
    ship.y = world.home.y + 8;
    ship.vx = 0;
    ship.vy = 0;
    ship.fuel = 18;
    ship.hull = 71;
    ship.credits = 545;
    ship.samples = 5;
    ship.docked = true;
    for (const site of world.sites) site.scanned = true;
    for (const id of ['tessell', 'brinehollow', 'cindral', 'veyl', 'aurelith']) {
      world.sites.find((s) => s.id === id).collected = true;
    }
    addLog(log, 512, 'Xenocrystal veins on Aurelith · +200 cr', 'find');
    addLog(log, 430, 'Storm spores on Veyl · +110 cr', 'find');
    addLog(log, 388, 'Magma glass on Cindral · +90 cr', 'find');
    addLog(log, 96, 'Brine vents on Brinehollow · +55 cr', 'find');
    addLog(log, 12, 'Launched from Meridian Anchorage', 'info');
    game.elapsed = 528;
    return 'playing';
  }
  return 'title';
}
