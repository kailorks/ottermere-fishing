// Keeps a run between visits in localStorage: the day, the purse, the tackle, the journal, the days behind and
// tomorrow's weather. A resumed run starts on the morning of its saved day.
const KEY = 'ottermere-run-v1';

export function saveRun(g) {
  const run = {
    day: g.day, coins: g.coins, rodId: g.rodId, lureId: g.lureId, owned: g.owned, spotId: g.spotId,
    journal: g.journal, history: g.history, weatherId: g.weatherId, forecast: g.forecast, depth: g.depth,
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(run));
  } catch {
    // Private windows may refuse storage; the run simply is not kept.
  }
}

export function loadRun() {
  try {
    const run = JSON.parse(localStorage.getItem(KEY) || 'null');
    return run && run.day > 0 && run.owned ? run : null;
  } catch {
    return null;
  }
}

export function clearRun() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing kept, nothing to clear.
  }
}

/** A cheap fingerprint of what a save holds, so the loop saves only when something changed. */
export function runSignature(g) {
  return `${g.day}|${g.coins}|${g.rodId}|${g.lureId}|${g.owned.rods.length}|${g.owned.lures.length}|${Object.keys(g.journal).length}|${g.spotId}`;
}
