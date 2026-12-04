// Starlight Survey — everything drawn: the starfield, the planets, the
// ship with its thrust flame, the scan pulse, the HUD, the expedition log,
// and the title / mission-end screens. All art is drawn with canvas paths,
// so the game ships no image files at all.

import { VIEW_W, VIEW_H, UI, MISSION_TARGET_CREDITS, SCAN_RANGE, SCAN_PULSE_SECONDS } from './config.js';
import { mulberry32, range, clamp } from './rng.js';
import { formatTime, lastFind } from './log.js';

/** Pre-rendered background layers, built once per seed. */
export function buildBackdrop(seed) {
  const rand = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 240; i++) {
    stars.push({
      x: range(rand, 0, VIEW_W),
      y: range(rand, 0, VIEW_H),
      r: range(rand, 0.5, 1.9),
      twinkle: range(rand, 0, Math.PI * 2),
      speed: range(rand, 0.4, 1.6),
    });
  }
  const nebulae = [
    { x: 980, y: 170, r: 260, color: '122, 95, 208' },
    { x: 180, y: 620, r: 220, color: '38, 90, 130' },
    { x: 700, y: 90, r: 180, color: '24, 90, 80' },
    { x: 1150, y: 560, r: 200, color: '150, 70, 60' },
  ];
  // A static offscreen canvas: the nebula wash never needs redrawing.
  const wash = document.createElement('canvas');
  wash.width = VIEW_W;
  wash.height = VIEW_H;
  const wctx = wash.getContext('2d');
  wctx.fillStyle = '#05070f';
  wctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const neb of nebulae) {
    const g = wctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
    g.addColorStop(0, `rgba(${neb.color}, 0.20)`);
    g.addColorStop(1, `rgba(${neb.color}, 0)`);
    wctx.fillStyle = g;
    wctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
  }
  return { stars, wash };
}

function drawBackdrop(ctx, backdrop, time) {
  ctx.drawImage(backdrop.wash, 0, 0);
  for (const star of backdrop.stars) {
    const alpha = 0.45 + 0.4 * Math.sin(time * star.speed + star.twinkle);
    ctx.globalAlpha = clamp(alpha, 0.1, 0.95);
    ctx.fillStyle = '#e8f1ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawOrbitRing(ctx, x, y, radius, color) {
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.16;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawHomeStation(ctx, home, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 2);
  ctx.save();
  ctx.translate(home.x, home.y);
  // Docking halo.
  ctx.strokeStyle = home.color;
  ctx.globalAlpha = 0.25 + 0.2 * pulse;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, home.radius + 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Station body: a ring with four spokes and a lit core.
  ctx.fillStyle = '#22344f';
  ctx.beginPath();
  ctx.arc(0, 0, home.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8fb8e8';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#5d7ea6';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + time * 0.15;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
    ctx.lineTo(Math.cos(a) * (home.radius - 2), Math.sin(a) * (home.radius - 2));
    ctx.stroke();
  }
  ctx.fillStyle = '#bfe0ff';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRelay(ctx, relay, chargesLeft, time) {
  ctx.save();
  ctx.translate(relay.x, relay.y);
  const blink = 0.5 + 0.5 * Math.sin(time * 3);
  ctx.strokeStyle = relay.color;
  ctx.globalAlpha = 0.3 + 0.3 * blink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, relay.radius + 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#3a2f16';
  ctx.beginPath();
  ctx.arc(0, 0, relay.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = relay.color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = chargesLeft > 0 ? '#ffd27f' : '#5c6f8a';
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSite(ctx, site, time, hovered) {
  ctx.save();
  ctx.translate(site.x, site.y);
  if (site.kind === 'asteroids') {
    // A loose field of tumbling rocks inside a dashed boundary.
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = 'rgba(154, 165, 177, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const rand = mulberry32(77);
    for (let i = 0; i < 14; i++) {
      const a = rand() * Math.PI * 2;
      const d = rand() * (site.radius - 8);
      const r = 2 + rand() * 5;
      ctx.fillStyle = i % 2 ? '#7d8894' : '#aab4c0';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (site.kind === 'nebula') {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, site.radius);
    g.addColorStop(0, 'rgba(190, 160, 255, 0.55)');
    g.addColorStop(0.6, 'rgba(122, 95, 208, 0.30)');
    g.addColorStop(1, 'rgba(122, 95, 208, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(230, 220, 255, 0.8)';
    const rand = mulberry32(41);
    for (let i = 0; i < 9; i++) {
      const a = rand() * Math.PI * 2;
      const d = rand() * site.radius * 0.7;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // A solid world: lit disc, darker limb, and a few surface marks.
    const g = ctx.createRadialGradient(-site.radius * 0.35, -site.radius * 0.35, site.radius * 0.1, 0, 0, site.radius);
    g.addColorStop(0, site.color);
    g.addColorStop(1, site.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 232, 245, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    const rand = mulberry32(site.radius * 13 + 5);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let i = 0; i < 5; i++) {
      const a = rand() * Math.PI * 2;
      const d = rand() * site.radius * 0.55;
      const r = site.radius * (0.12 + rand() * 0.16);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (site.kind === 'ringed') {
      ctx.strokeStyle = 'rgba(230, 200, 140, 0.65)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, site.radius * 1.55, site.radius * 0.42, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(230, 200, 140, 0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, site.radius * 1.75, site.radius * 0.52, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (site.kind === 'crystal') {
      ctx.strokeStyle = 'rgba(220, 255, 245, 0.8)';
      ctx.lineWidth = 1.5;
      const rand2 = mulberry32(99);
      for (let i = 0; i < 6; i++) {
        const a = rand2() * Math.PI * 2;
        const d = rand2() * site.radius * 0.5;
        const x = Math.cos(a) * d;
        const y = Math.sin(a) * d;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 5, y - 9);
        ctx.lineTo(x + 10, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
    if (site.kind === 'derelict') {
      ctx.strokeStyle = '#e8eef4';
      ctx.lineWidth = 2;
      ctx.strokeRect(-9, -5, 18, 10);
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(16, -6);
      ctx.moveTo(9, 0);
      ctx.lineTo(16, 6);
      ctx.stroke();
    }
  }
  if (site.collected) {
    ctx.strokeStyle = 'rgba(127, 224, 208, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(8, 8);
    ctx.moveTo(8, -8);
    ctx.lineTo(-8, 8);
    ctx.stroke();
  }
  ctx.restore();

  // Map label: name once scanned, "?" before, and a hint ring on hover.
  const label = site.scanned ? site.name : '?';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = site.scanned ? UI.ink : UI.dim;
  ctx.fillText(label, site.x, site.y - site.radius - 10);
  if (site.scanned && !site.collected) {
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = UI.amber;
    ctx.fillText(`${site.value} cr`, site.x, site.y - site.radius - 24);
  }
  if (hovered) {
    ctx.strokeStyle = 'rgba(127, 224, 208, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    // A flickering exhaust flame behind the hull.
    const flick = 14 + Math.sin(time * 40) * 4 + Math.random() * 3;
    const g = ctx.createLinearGradient(-10, 0, -10 - flick, 0);
    g.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
    g.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10 - flick, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
  }
  // The hull: a dart silhouette the eye knows at a glance.
  ctx.fillStyle = '#e8f1ff';
  ctx.strokeStyle = '#7fe0d0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-9, -8);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-9, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7fe0d0';
  ctx.beginPath();
  ctx.arc(3, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScanPulse(ctx, scanner) {
  if (!scanner.pulse) return;
  const t = scanner.pulse.age / SCAN_PULSE_SECONDS;
  const radius = 20 + t * SCAN_RANGE;
  ctx.strokeStyle = `rgba(127, 224, 208, ${0.85 * (1 - t)})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(scanner.pulse.x, scanner.pulse.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(127, 224, 208, ${0.4 * (1 - t)})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(scanner.pulse.x, scanner.pulse.y, radius * 0.7, 0, Math.PI * 2);
  ctx.stroke();
}

function drawTargetLine(ctx, ship) {
  if (!ship.autopilot) return;
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = 'rgba(127, 224, 208, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(ship.autopilot.x, ship.autopilot.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(127, 224, 208, 0.8)';
  ctx.beginPath();
  ctx.arc(ship.autopilot.x, ship.autopilot.y, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ship.autopilot.x - 11, ship.autopilot.y);
  ctx.lineTo(ship.autopilot.x + 11, ship.autopilot.y);
  ctx.moveTo(ship.autopilot.x, ship.autopilot.y - 11);
  ctx.lineTo(ship.autopilot.x, ship.autopilot.y + 11);
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.strokeStyle = 'rgba(220, 232, 245, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = UI.ink;
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 5);
}

function drawHud(ctx, ship, world, elapsed, muted) {
  // Top-left: fuel and hull.
  bar(ctx, 16, 34, 190, 12, ship.fuel / 100, ship.fuel < 25 ? UI.danger : UI.accent, `FUEL ${Math.ceil(ship.fuel)}`);
  bar(ctx, 16, 66, 190, 12, ship.hull / 100, ship.hull < 35 ? UI.danger : '#8fb8e8', `HULL ${Math.ceil(ship.hull)}`);
  // Top-right: the resource figures.
  ctx.textAlign = 'right';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillStyle = UI.amber;
  ctx.fillText(`${ship.credits} cr`, VIEW_W - 16, 34);
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = UI.ink;
  ctx.fillText(`Samples ${ship.samples} / ${world.sites.length}   ·   ${formatTime(elapsed)}`, VIEW_W - 16, 56);
  ctx.fillStyle = UI.dim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`Mission target: ${MISSION_TARGET_CREDITS} cr, then dock home`, VIEW_W - 16, 76);
  // Bottom-left: contextual hint.
  ctx.textAlign = 'left';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = UI.dim;
  ctx.fillText('WASD / arrows thrust · Click to autopilot · Space scan · E collect / dock · M sound', 16, VIEW_H - 14);
  if (ship.autopilot) {
    // How far the autopilot still has to fly, and to what.
    const target = ship.autopilot;
    let name = 'a point in the dark';
    let best = 90;
    for (const site of world.sites) {
      const d = Math.hypot(site.x - target.x, site.y - target.y);
      if (d < best) { best = d; name = site.scanned ? site.name : 'an uncharted world'; }
    }
    if (Math.hypot(world.home.x - target.x, world.home.y - target.y) < 90) name = world.home.name;
    const dist = Math.round(Math.hypot(target.x - ship.x, target.y - ship.y));
    ctx.fillStyle = UI.accent;
    ctx.fillText(`Autopilot → ${name} · ${dist} px`, 16, VIEW_H - 32);
  }
  if (muted) {
    ctx.fillStyle = UI.faint;
    ctx.fillText('· sound off', 16, VIEW_H - 30);
  }
}

function drawLogPanel(ctx, log, elapsed) {
  const x = VIEW_W - 292;
  const y = 96;
  const w = 276;
  const h = 196;
  ctx.fillStyle = UI.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = UI.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = UI.accent;
  ctx.textAlign = 'left';
  ctx.fillText('EXPEDITION LOG', x + 12, y + 18);
  ctx.font = '12px system-ui, sans-serif';
  let lineY = y + 40;
  if (log.entries.length === 0) {
    ctx.fillStyle = UI.dim;
    ctx.fillText('Nothing found yet. Scan a world', x + 12, lineY);
    ctx.fillText('to learn what it hides.', x + 12, lineY + 16);
    return;
  }
  for (const entry of log.entries) {
    const color = entry.kind === 'find' ? UI.amber : entry.kind === 'warn' ? UI.danger : entry.kind === 'good' ? UI.accent : UI.ink;
    ctx.fillStyle = UI.faint;
    ctx.fillText(formatTime(entry.time), x + 12, lineY);
    ctx.fillStyle = color;
    const text = entry.text.length > 42 ? `${entry.text.slice(0, 41)}…` : entry.text;
    ctx.fillText(text, x + 52, lineY);
    lineY += 17;
    if (lineY > y + h - 8) break;
  }
}

function drawBanner(ctx, banner, time) {
  if (!banner) return;
  const age = time - banner.at;
  if (age > 3.2) return;
  const alpha = age < 2.6 ? 1 : (3.2 - age) / 0.6;
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillStyle = banner.color || UI.amber;
  ctx.fillText(banner.title, VIEW_W / 2, 118);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = UI.ink;
  ctx.fillText(banner.sub || '', VIEW_W / 2, 142);
  ctx.globalAlpha = 1;
}

function drawTitleScreen(ctx, backdrop, time) {
  drawBackdrop(ctx, backdrop, time);
  ctx.fillStyle = 'rgba(3, 6, 14, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = UI.accent;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('A DEEP-FIELD EXPEDITION', VIEW_W / 2, 168);
  ctx.fillStyle = UI.ink;
  ctx.font = '700 64px system-ui, sans-serif';
  ctx.fillText('STARLIGHT SURVEY', VIEW_W / 2, 238);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = UI.dim;
  ctx.fillText('Eight uncharted worlds. One tank of fuel. Bring home 500 credits of samples', VIEW_W / 2, 276);
  ctx.fillText('— and mind the Shallows, where the rocks bite back.', VIEW_W / 2, 300);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = UI.ink;
  ctx.fillText('WASD / arrows — thrust      ·      Click a world — autopilot there', VIEW_W / 2, 372);
  ctx.fillText('Space — scan      ·      E — collect / dock      ·      M — sound', VIEW_W / 2, 398);
  const blink = 0.55 + 0.45 * Math.sin(time * 3);
  ctx.globalAlpha = blink;
  ctx.fillStyle = UI.amber;
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to launch', VIEW_W / 2, 470);
  ctx.globalAlpha = 1;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = UI.faint;
  ctx.fillText('Deeper worlds hide rarer finds. The Halcyon Relay refuels twice — plan the route.', VIEW_W / 2, 520);
}

function drawEndScreen(ctx, backdrop, time, result, ship, elapsed, scanner, log) {
  drawBackdrop(ctx, backdrop, time);
  ctx.fillStyle = 'rgba(3, 6, 14, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = result.win ? UI.accent : UI.danger;
  ctx.font = '700 52px system-ui, sans-serif';
  ctx.fillText(result.title, VIEW_W / 2, 240);
  ctx.fillStyle = UI.ink;
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(result.sub, VIEW_W / 2, 282);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = UI.dim;
  ctx.fillText(`Credits ${ship.credits}   ·   Samples ${ship.samples}   ·   Scans ${scanner ? scanner.scansFired : 0}   ·   Time ${formatTime(elapsed)}   ·   Hull ${Math.ceil(ship.hull)}`, VIEW_W / 2, 330);
  const find = log ? lastFind(log) : null;
  if (find) {
    ctx.fillStyle = UI.amber;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`Last find: ${find.text}`, VIEW_W / 2, 358);
  }
  ctx.fillStyle = UI.amber;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(result.rank, VIEW_W / 2, 372);
  const blink = 0.55 + 0.45 * Math.sin(time * 3);
  ctx.globalAlpha = blink;
  ctx.fillStyle = UI.ink;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText('Press R to fly again', VIEW_W / 2, 440);
  ctx.globalAlpha = 1;
}

/** One full frame of the playing game. */
export function drawGame(ctx, game) {
  const { backdrop, world, ship, scanner, log, banner, elapsed, time } = game;
  drawBackdrop(ctx, backdrop, time);
  drawOrbitRing(ctx, world.home.x, world.home.y, 210, '#8fb8e8');
  drawOrbitRing(ctx, world.home.x, world.home.y, 430, '#8fb8e8');
  drawOrbitRing(ctx, world.home.x, world.home.y, 640, '#8fb8e8');
  drawHomeStation(ctx, world.home, time);
  drawRelay(ctx, world.relay, world.relayChargesLeft, time);
  const hovered = game.hoverSite || null;
  for (const site of world.sites) drawSite(ctx, site, time, hovered === site);
  drawTargetLine(ctx, ship);
  drawScanPulse(ctx, scanner);
  drawShip(ctx, ship, time);
  drawHud(ctx, ship, world, elapsed, game.audio.muted);
  drawLogPanel(ctx, log, elapsed);
  drawBanner(ctx, banner, time);
  if (game.hint) {
    ctx.textAlign = 'center';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillStyle = game.hintDanger ? UI.danger : UI.ink;
    ctx.fillText(game.hint, VIEW_W / 2, VIEW_H - 40);
  }
}

export { drawTitleScreen, drawEndScreen };
