// Starlight Survey — the game itself: state machine, frame loop, and the
// rules that turn flying, scanning and collecting into one expedition.

import { VIEW_W, VIEW_H, FUEL_MAX, HULL_MAX, MISSION_TARGET_CREDITS, COLLECT_RANGE_PAD, RELAY_REFUEL } from './config.js';
import { buildWorld, collectableSite, nearestSite } from './world.js';
import { hashSeed } from './rng.js';
import { buildShip, applyThrust, autopilotStep, integrateShip, hazardStep, nearHome, nearRelay, refuel } from './ship.js';
import { buildScanner, tickScanner, fireScan } from './scan.js';
import { buildLog, addLog, formatTime } from './log.js';
import { buildInput, thrustDirection, consumePress, consumeClick, clearPresses } from './input.js';
import { buildAudio, blipLaunch, blipScan, blipFound, blipCollect, blipWarn, blipDock, blipEmpty, toggleMute } from './audio.js';
import { buildBackdrop, drawGame, drawTitleScreen, drawEndScreen } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seedText = params.get('seed') || '1';
const seed = /^-?\d+$/.test(seedText) ? Number(seedText) : hashSeed(seedText);
const shot = params.get('shot');

// Input and audio are bound once for the page's lifetime: restarting the
// expedition reuses them instead of piling up duplicate listeners.
const input = buildInput(canvas);
const audio = buildAudio();

/** Build a whole fresh game: world, ship, scanner, log and backdrop. */
function newGame() {
  const world = buildWorld(seed);
  const ship = buildShip(world.home);
  return {
    world,
    ship,
    scanner: buildScanner(),
    log: buildLog(),
    input,
    audio,
    backdrop: buildBackdrop(seed),
    screen: 'title', // 'title' | 'playing' | 'over'
    elapsed: 0,
    time: 0,
    banner: null,
    hint: '',
    hintDanger: false,
    hintUntil: 0,
    result: null,
    hoverSite: null,
  };
}

const game = newGame();

/** Show a short hint line at the bottom of the screen. */
function showHint(text, seconds, danger = false) {
  game.hint = text;
  game.hintDanger = danger;
  game.hintUntil = game.time + seconds;
}

/** Announce a line for screen readers. */
function announce(text) {
  statusEl.textContent = text;
}

function rankFor(credits, samples) {
  if (credits >= 800) return 'Rank: Deep-Field Legend';
  if (credits >= 500) return 'Rank: Master Surveyor';
  if (credits >= 300) return 'Rank: Seasoned Pathfinder';
  if (samples >= 3) return 'Rank: Junior Surveyor';
  return 'Rank: Rookie Drifter';
}

function endMission(win, title, sub) {
  game.screen = 'over';
  game.result = { win, title, sub, rank: rankFor(game.ship.credits, game.ship.samples) };
  announce(`${title}. ${sub}`);
  clearPresses(game.input);
}

function tryScan() {
  const { scanner, ship, world } = game;
  const result = fireScan(scanner, ship, world);
  if (result.kind === 'nofuel') {
    addLog(game.log, game.elapsed, 'Scanner needs 2 fuel — tank is dry', 'warn');
    showHint('Not enough fuel to scan.', 2, true);
    blipEmpty(game.audio);
    return;
  }
  if (result.kind === 'cooldown') return;
  if (result.kind === 'empty') {
    addLog(game.log, game.elapsed, 'Scan: no uncharted world in range', 'info');
    blipScan(game.audio);
    return;
  }
  const site = result.site;
  addLog(game.log, game.elapsed, `${site.find} on ${site.name} · ${site.value} cr`, 'find');
  game.banner = { title: `DISCOVERY — ${site.find}`, sub: `${site.name} · worth ${site.value} cr · fly close and press E to collect`, color: '#ffb454', at: game.time };
  announce(`Discovery: ${site.find} on ${site.name}, worth ${site.value} credits.`);
  blipFound(game.audio);
}

function tryCollect() {
  const { ship, world } = game;
  const site = collectableSite(world, ship.x, ship.y, COLLECT_RANGE_PAD);
  if (!site) {
    if (nearHome(ship, world)) {
      if (ship.credits >= MISSION_TARGET_CREDITS) {
        endMission(true, 'MISSION COMPLETE', `Survey closed with ${ship.credits} credits of samples. Meridian Anchorage welcomes you home.`);
        blipDock(game.audio);
      } else {
        const restored = refuel(ship, FUEL_MAX);
        if (restored > 0) {
          addLog(game.log, game.elapsed, `Docked — refuelled +${Math.round(restored)} fuel`, 'good');
          blipDock(game.audio);
        } else {
          addLog(game.log, game.elapsed, `Docked at Meridian Anchorage — tank already full`, 'info');
        }
        showHint(`Need ${MISSION_TARGET_CREDITS - ship.credits} more credits before the mission closes.`, 3);
      }
      return;
    }
    if (nearRelay(ship, world)) {
      if (world.relayChargesLeft > 0) {
        world.relayChargesLeft -= 1;
        const restored = refuel(ship, RELAY_REFUEL);
        addLog(game.log, game.elapsed, `Halcyon Relay — refuelled +${Math.round(restored)} fuel (${world.relayChargesLeft} charge${world.relayChargesLeft === 1 ? '' : 's'} left)`, 'good');
        blipDock(game.audio);
      } else {
        showHint('The Halcyon Relay is dry — no charges left.', 2.5, true);
      }
      return;
    }
    showHint('Nothing to collect here — fly to a scanned world and press E.', 2);
    return;
  }
  if (site.needsScan && !site.scanned) {
    addLog(game.log, game.elapsed, `${site.name} is sealed — scan it first (Space)`, 'warn');
    showHint('Farwatch is sealed. Scan it first.', 2.5, true);
    blipWarn(game.audio);
    return;
  }
  site.collected = true;
  ship.credits += site.value;
  ship.samples += 1;
  addLog(game.log, game.elapsed, `${site.find} on ${site.name} · +${site.value} cr`, 'find');
  game.banner = { title: `COLLECTED — ${site.find}`, sub: `${site.name} · +${site.value} credits`, color: '#7fe0d0', at: game.time };
  announce(`Collected ${site.find} on ${site.name}, ${site.value} credits.`);
  blipCollect(game.audio);
  if (ship.credits >= MISSION_TARGET_CREDITS) {
    showHint(`Target reached — ${MISSION_TARGET_CREDITS} cr! Return to Meridian Anchorage and dock (E).`, 4);
  }
}

function updatePlaying(dt) {
  const { ship, world, scanner, input } = game;
  game.elapsed += dt;

  // Keyboard thrust, else the autopilot flies toward the clicked point.
  const dir = thrustDirection(input);
  ship.thrusting = false;
  if (dir) {
    ship.autopilot = null; // manual thrust cancels the autopilot
    applyThrust(ship, dir.x, dir.y, dt);
  } else {
    autopilotStep(ship, dt);
  }

  integrateShip(ship, dt, world);
  tickScanner(scanner, dt);

  // Hazards: bumps and the asteroid field.
  for (const event of hazardStep(ship, world, dt)) {
    if (event === 'bump') {
      addLog(game.log, game.elapsed, 'Hull scrape — bumped a world (−8 hull)', 'warn');
      blipWarn(game.audio);
    } else if (event === 'hazard') {
      addLog(game.log, game.elapsed, 'Warning: inside The Shallows — hull taking damage', 'warn');
      showHint('Asteroid field! Hull is taking damage — get out!', 3, true);
      blipWarn(game.audio);
    }
  }

  // Mouse: hover a site to highlight it; click to set the autopilot.
  const click = consumeClick(input);
  if (click) {
    const site = nearestSite(world, click.x, click.y, 90);
    if (site) {
      // Aim for a standoff point on the near side of the world: close
      // enough to scan and collect, far enough not to scrape the surface.
      const dx = ship.x - site.x;
      const dy = ship.y - site.y;
      const d = Math.hypot(dx, dy) || 1;
      const standoff = site.radius + 32;
      ship.autopilot = { x: site.x + (dx / d) * standoff, y: site.y + (dy / d) * standoff };
      showHint(`Autopilot set — ${site.scanned ? site.name : 'uncharted world'}`, 2);
    } else {
      ship.autopilot = { x: click.x, y: click.y };
    }
  }
  game.hoverSite = nearestSite(world, input.mouse.x, input.mouse.y, 70);

  // Actions.
  if (consumePress(input, 'Space')) tryScan();
  if (consumePress(input, 'KeyE')) tryCollect();
  if (consumePress(input, 'KeyM')) {
    const muted = toggleMute(game.audio);
    showHint(muted ? 'Sound off.' : 'Sound on.', 1.5);
  }

  // Contextual hints near home and the relay.
  if (game.hintUntil < game.time) {
    if (nearHome(ship, world) && ship.fuel < FUEL_MAX) game.hint = 'Docked at home — press E to refuel.';
    else if (nearRelay(ship, world) && world.relayChargesLeft > 0) game.hint = 'Halcyon Relay in range — press E to refuel.';
    else game.hint = '';
  }

  // Endings.
  if (ship.hull <= 0) {
    endMission(false, 'SHIP LOST', 'The hull gave out among the stars. The survey ends here.');
    blipWarn(game.audio);
  } else if (ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 12 && !nearHome(ship, world) && !nearRelay(ship, world)) {
    endMission(false, 'OUT OF FUEL', 'Adrift, far from any dock. The stars keep their secrets this time.');
    blipWarn(game.audio);
  }
}

function updateTitle() {
  const { input } = game;
  if (consumePress(input, 'Enter') || consumeClick(input)) {
    game.screen = 'playing';
    addLog(game.log, 0, 'Launched from Meridian Anchorage', 'info');
    addLog(game.log, 0, 'Scan uncharted worlds — deeper ones pay more', 'info');
    announce('Expedition launched. Scan worlds, collect samples, bring home 500 credits.');
    blipLaunch(game.audio);
    clearPresses(input);
  }
}

function updateOver() {
  if (consumePress(game.input, 'KeyR')) {
    const fresh = newGame();
    Object.assign(game, fresh);
    game.screen = 'title';
  }
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  // Update first, then draw for the screen the update landed on: a restart
  // inside updateOver must never draw the end screen of a fresh game.
  if (game.screen === 'title') updateTitle();
  else if (game.screen === 'playing') updatePlaying(dt);
  else updateOver();
  if (game.screen === 'title') drawTitleScreen(ctx, game.backdrop, game.time);
  else if (game.screen === 'playing') drawGame(ctx, game);
  else drawEndScreen(ctx, game.backdrop, game.time, game.result, game.ship, game.elapsed, game.scanner, game.log);
  requestAnimationFrame(frame);
}

// A screenshot shot stages a moment and opens on it; otherwise the title.
if (shot) {
  game.screen = applyShot(game, shot);
}
requestAnimationFrame(frame);

// Test hook: the play-test reads state and drives the game through it.
window.__survey = {
  game,
  screen: () => game.screen,
  ship: () => ({ x: game.ship.x, y: game.ship.y, vx: game.ship.vx, vy: game.ship.vy, fuel: game.ship.fuel, hull: game.ship.hull, credits: game.ship.credits, samples: game.ship.samples }),
  log: () => game.log.entries.map((e) => e.text),
  launch: () => { game.screen = 'playing'; },
};
