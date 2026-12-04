// Starlight Survey — the expedition log. Every discovery, refuel and
// warning lands here in plain words, newest first, so the player can always
// see what was found and what it was worth.

import { LOG_MAX_ENTRIES } from './config.js';

/** Fresh log. */
export function buildLog() {
  return { entries: [] };
}

/** Format mission time as M:SS. */
export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

/**
 * Add one entry. `kind` is 'find' | 'info' | 'warn' | 'good' and decides the
 * colour the renderer gives it.
 */
export function addLog(log, time, text, kind = 'info') {
  log.entries.unshift({ time, text, kind });
  if (log.entries.length > LOG_MAX_ENTRIES) log.entries.length = LOG_MAX_ENTRIES;
}

/** The latest discovery ('find') entry, or null when nothing was found yet. */
export function lastFind(log) {
  return log.entries.find((entry) => entry.kind === 'find') ?? null;
}
