// Starlight Survey — the star system itself: home station, relay, and the
// eight sites worth reaching. Deeper sites are worth more, so the map pays
// for going further; the relay sits halfway out as the one lifeline.

import { VIEW_W, VIEW_H } from './config.js';

export const HOME = {
  id: 'home',
  name: 'Meridian Anchorage',
  short: 'HOME',
  x: 150,
  y: 360,
  radius: 26,
  color: '#8fb8e8',
  blurb: 'Home station. Dock here to refuel and to close the mission.',
};

export const RELAY = {
  id: 'relay',
  name: 'Halcyon Relay',
  short: 'RELAY',
  x: 640,
  y: 148,
  radius: 14,
  color: '#ffd27f',
  charges: 2,
  blurb: 'A lone refuelling buoy. Two charges, then it runs dry.',
};

/**
 * One site worth reaching. `kind` decides how it is drawn; `value` is what
 * its sample is worth in credits; `hazard` marks the asteroid field.
 * A site shows as "?" on the map until scanned, then its name and value.
 */
export function buildSites() {
  return [
    {
      id: 'tessell', name: 'Tessell', kind: 'rocky', x: 330, y: 246, radius: 30,
      color: '#b5764a', dark: '#6e4526', value: 40,
      find: 'Ferric dunes', flavor: 'Iron-rich dunes ripple under a thin amber sky.',
    },
    {
      id: 'brinehollow', name: 'Brinehollow', kind: 'ocean', x: 356, y: 512, radius: 24,
      color: '#4a90b5', dark: '#274e66', value: 55,
      find: 'Brine vents', flavor: 'Warm vents breathe beneath the ice shelf.',
    },
    {
      id: 'cindral', name: 'Cindral', kind: 'volcanic', x: 622, y: 428, radius: 34,
      color: '#c65a2e', dark: '#7a3016', value: 90,
      find: 'Magma glass', flavor: 'Obsidian glass fields, still warm from the last eruption.',
    },
    {
      id: 'veyl', name: 'Veyl', kind: 'ringed', x: 762, y: 252, radius: 46,
      color: '#d8a860', dark: '#8a6a34', value: 110,
      find: 'Storm spores', flavor: 'Spore clouds drift through the ringed giant’s upper storms.',
    },
    {
      id: 'shallows', name: 'The Shallows', kind: 'asteroids', x: 560, y: 624, radius: 56,
      color: '#9aa5b1', dark: '#5d6670', value: 70, hazard: true,
      find: 'Relic fragments', flavor: 'Shattered hull plates from a forgotten convoy.',
    },
    {
      id: 'nyxveil', name: 'Nyx Veil', kind: 'nebula', x: 950, y: 172, radius: 60,
      color: '#7a5fd0', dark: '#46337e', value: 150,
      find: 'Veil motes', flavor: 'Luminous motes that hum when the scanner passes.',
    },
    {
      id: 'aurelith', name: 'Aurelith', kind: 'crystal', x: 1084, y: 486, radius: 32,
      color: '#7fe0d0', dark: '#2e7d6e', value: 200,
      find: 'Xenocrystal veins', flavor: 'Crystal veins that sing at a frequency no chart records.',
    },
    {
      id: 'farwatch', name: 'Farwatch', kind: 'derelict', x: 1155, y: 355, radius: 20,
      color: '#c8d2dc', dark: '#6d7a86', value: 180, needsScan: true,
      find: 'Farwatch archive', flavor: 'A derelict station’s archive, intact after forty silent years.',
    },
  ].map((site) => ({ ...site, scanned: false, collected: false }));
}

/** The whole system, fresh for a new expedition. */
export function buildWorld(seed) {
  return {
    seed,
    width: VIEW_W,
    height: VIEW_H,
    home: { ...HOME },
    relay: { ...RELAY },
    sites: buildSites(),
    relayChargesLeft: RELAY.charges,
  };
}

/** Find the site nearest to a point, within a range, or null. */
export function nearestSite(world, x, y, maxRange) {
  let best = null;
  let bestDist = maxRange;
  for (const site of world.sites) {
    const d = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (d < bestDist) {
      bestDist = d;
      best = site;
    }
  }
  return best;
}

/** The site the ship is close enough to collect from, or null. */
export function collectableSite(world, x, y, pad) {
  for (const site of world.sites) {
    if (site.collected) continue;
    if (Math.hypot(site.x - x, site.y - y) <= site.radius + pad) return site;
  }
  return null;
}
