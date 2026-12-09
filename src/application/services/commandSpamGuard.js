const DEFAULTS = {
  maxCommands: 3,
  windowMs: 10 * 1000,
  baseBlockMs: 3 * 60 * 1000,
  maxBlockMs: 24 * 60 * 60 * 1000,
  forgetAfterMs: 10 * 60 * 1000,
};

function formatDuration(ms) {
  const totalSeconds = Math.round(ms / 1000);
  if (totalSeconds < 60) return `${totalSeconds} seconds`;
  const minutes = Math.round(totalSeconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  const hours = Math.round(minutes / 60);
  return `${hours} hour${hours === 1 ? '' : 's'}`;
}

/**
 * Tracks command usage per user. More than `maxCommands` commands inside `windowMs`
 * triggers a silent block; repeat offenders get exponentially longer blocks.
 * Tracking only exists for users that are active or recently blocked.
 */
function createCommandSpamGuard(options = {}, now = () => Date.now()) {
  const cfg = { ...DEFAULTS, ...options };
  const users = new Map();

  function sweep(t) {
    for (const [id, s] of users) {
      const idleSince = Math.max(s.blockedUntil, s.timestamps[s.timestamps.length - 1] || 0);
      if (t - idleSince > cfg.forgetAfterMs) users.delete(id);
    }
  }

  /** Returns { allowed, notify?, blockMs?, blockLabel? }. `notify` is true once per block. */
  function check(userId) {
    const t = now();
    if (users.size > 500) sweep(t);
    const s = users.get(userId) || { timestamps: [], blockedUntil: 0, level: 0 };
    users.set(userId, s);

    if (t < s.blockedUntil) {
      return { allowed: false, notify: false };
    }

    if (s.blockedUntil && t - s.blockedUntil > cfg.forgetAfterMs) {
      s.level = 0;
    }

    s.timestamps = s.timestamps.filter((ts) => t - ts < cfg.windowMs);
    s.timestamps.push(t);

    if (s.timestamps.length <= cfg.maxCommands) {
      return { allowed: true };
    }

    const blockMs = Math.min(cfg.baseBlockMs * 2 ** s.level, cfg.maxBlockMs);
    s.level += 1;
    s.blockedUntil = t + blockMs;
    s.timestamps = [];
    return { allowed: false, notify: true, blockMs, blockLabel: formatDuration(blockMs) };
  }

  return { check, formatDuration };
}

module.exports = { createCommandSpamGuard, formatDuration };
