// Service worker. Does four things:
// 1. Gives Chrome a rule that sends blocklisted pages to the warning page.
// 2. Checks each page's address and marks the toolbar icon if it looks
//    risky. Addresses are checked here and never saved or sent anywhere.
// 3. On a risky page, covers it with a warning screen.
// 4. Checks a link you right-click, without opening it.
importScripts(
  "detection/urlAnalyzer.js",
  "detection/domainChecker.js",
  "detection/riskScorer.js",
  "detection/badge.js",
  "content/warningBanner.js"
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

// Same cut-off as "Suspicious" in riskScorer.js. Other pages are left
// alone: nothing is put into them.
async function warnIfRisky(tabId, address, match) {
  const { score, reasons } = assessRisk(address, match);
  if (score < 30) return;
  const why = reasons.map(({ message }) => message).join(" ");
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: showWarningBanner,
      args: [`${new URL(address).hostname}: ${why} Don't type anything here until you have checked the address.`, { score }],
    });
  } catch (error) {
    // Chrome's own error pages don't allow scripts.
    console.warn(error);
  }
}

const LINK_MENU_ID = "check-link";

chrome.runtime.onInstalled.addListener(async () => {
  // The menu item survives a reload, so clear it before adding it again.
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({
    id: LINK_MENU_ID,
    title: "Check this link with PhishGuard",
    contexts: ["link"],
  });
});

// The sentence and colour for a link. Only the address is looked at.
async function describeLink(address) {
  if (!/^https?:/i.test(address)) {
    return { text: "PhishGuard only checks http and https links.", color: "#4a4a4a" };
  }
  let match = null;
  let complete = true;
  try {
    const domains = await loadBlocklist(chrome.runtime.getURL("data/blocklist.json"));
    match = findBlockedDomain(address, domains);
  } catch (error) {
    console.error(error);
    complete = false;
  }
  const { score, level, reasons } = assessRisk(address, match);
  const link = `PhishGuard: link to ${new URL(address).hostname}`;
  // A failed check must not produce a clean-looking result.
  if (!complete && score === 0) {
    return { text: `${link}: check incomplete, the blocklist failed to load.`, color: "#4a4a4a" };
  }
  const detail = score === 0
    ? "That doesn't prove the site is safe."
    : reasons.map(({ message }) => message).join(" ");
  const color = score >= 30 ? "#8e1b14" : score > 0 ? "#7a5200" : "#1f5c33";
  return { text: `${link}: ${level} (${score}/100). ${detail}`, color };
}

async function checkLink({ menuItemId, linkUrl }, tab) {
  if (menuItemId !== LINK_MENU_ID) return;
  const { text, color } = await describeLink(linkUrl);
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: showWarningBanner,
      args: [text, { asked: true, color }],
    });
  } catch (error) {
    // Chrome's own pages don't allow scripts.
    console.warn(error);
  }
}

chrome.contextMenus.onClicked.addListener(checkLink);

async function updateBadge(tabId, address, loaded = false) {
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

  if (isWeb && loaded) await warnIfRisky(tabId, address, match);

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
  if (changes.url || changes.status) {
    updateBadge(tabId, tab.url, changes.status === "complete");
  }
});

// Mark tabs that were already open when the extension was loaded.
chrome.runtime.onInstalled.addListener(async () => {
  for (const tab of await chrome.tabs.query({})) updateBadge(tab.id, tab.url, tab.status === "complete");
});
