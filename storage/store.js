// Check history, kept in chrome.storage.local on this computer.
// Needs domainChecker.js loaded first.

const MAX_HISTORY = 50;

async function getHistory() {
  const { history = [] } = await chrome.storage.local.get("history");
  return history;
}

// Saves the domain only, never the path or query string, which can
// contain private details. Each domain appears once, newest first.
async function recordCheck(address, level, score) {
  const host = normalizeDomain(address);
  if (!host) return;
  const others = (await getHistory()).filter((entry) => entry.host !== host);
  const entry = { host, level, score, time: Date.now() };
  await chrome.storage.local.set({ history: [entry, ...others].slice(0, MAX_HISTORY) });
}

const clearHistory = () => chrome.storage.local.remove("history");
