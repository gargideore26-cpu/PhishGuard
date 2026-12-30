// Service worker. Does two things:
// 1. Gives Chrome a rule that sends blocklisted pages to the warning page.
// 2. Checks each page's address and marks the toolbar icon if it looks
//    risky. Addresses are checked here and never saved or sent anywhere.
importScripts(
  "detection/urlAnalyzer.js",
  "detection/domainChecker.js",
  "detection/riskScorer.js",
  "detection/badge.js"
);

const RULE_ID = 1;

function buildRules(domains, warningPage) {
  const requestDomains = domains.map(normalizeDomain).filter(Boolean);
  if (requestDomains.length === 0) return [];
  return [{
    id: RULE_ID,
    priority: 1,
    // \0 is the whole matched address. It goes after # so that its own
    // ? and & aren't read as part of the warning page's address.
    action: { type: "redirect", redirect: { regexSubstitution: `${warningPage}#\\0` } },
    condition: { regexFilter: "^https?://.*", requestDomains, resourceTypes: ["main_frame"] },
  }];
}

async function updateRules() {
  const domains = await loadBlocklist(chrome.runtime.getURL("data/blocklist.json"));
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [RULE_ID],
    addRules: buildRules(domains, chrome.runtime.getURL("warning/warning.html")),
  });
}

// onInstalled also fires when you reload the extension.
chrome.runtime.onInstalled.addListener(updateRules);
chrome.runtime.onStartup.addListener(updateRules);

async function updateBadge(tabId, address) {
  // Only web pages. Anything else gets no badge.
  const isWeb = /^https?:/i.test(address ?? "");
  let match = null;
  let complete = true;
  if (isWeb) {
    try {
      const domains = await loadBlocklist(chrome.runtime.getURL("data/blocklist.json"));
      match = findBlockedDomain(address, domains);
    } catch (error) {
      console.error(error);
      complete = false;
    }
  }
  const { text, title } = isWeb
    ? badgeFor(address, match, complete)
    : { text: "", title: "PhishGuard" };

  try {
    await chrome.action.setBadgeBackgroundColor({ tabId, color: "#c62828" });
    await chrome.action.setBadgeText({ tabId, text });
    await chrome.action.setTitle({ tabId, title });
  } catch {
    // The tab was closed while we were checking it.
  }
}

// The host permissions let us read tab.url for http and https pages.
chrome.tabs.onUpdated.addListener((tabId, changes, tab) => {
  if (changes.url || changes.status) updateBadge(tabId, tab.url);
});

// Mark tabs that were already open when the extension was loaded.
chrome.runtime.onInstalled.addListener(async () => {
  for (const tab of await chrome.tabs.query({})) updateBadge(tab.id, tab.url);
});
