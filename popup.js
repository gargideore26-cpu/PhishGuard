const SHOWN_HISTORY = 10;

const ADVICE = {
  "Dangerous": "Don't enter passwords or payment details here.",
  "Suspicious": "Check the address carefully before you type anything.",
  "Low risk": "A minor sign was found in the address.",
  "No threats detected": "5 checks run, nothing found. That doesn't prove the site is safe.",
};

// Returns the hostname of a web page, or null for anything that
// isn't http/https (chrome:// pages, local files, empty tabs).
function getHostname(address) {
  try {
    const url = new URL(address);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return url.hostname;
  } catch {
    return null;
  }
}

// textContent, not innerHTML: page addresses are untrusted input.
function setText(id, text) {
  document.getElementById(id).textContent = text;
}

function listItem(text) {
  const item = document.createElement("li");
  item.textContent = text;
  return item;
}

function showVerdict(text, style = "") {
  const verdict = document.getElementById("verdict");
  verdict.textContent = text;
  verdict.className = style;
}

async function showCurrentSite() {
  // activeTab lets us read this tab's URL only after the user
  // clicks the extension icon.
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const hostname = getHostname(tab?.url);

  setText("host", hostname ?? "Not a website");
  setText("note", "");
  showMeter(null);
  showVerdict("");
  document.getElementById("checks").replaceChildren();
  if (!hostname) {
    showVerdict("Nothing to check");
    setText("note", "PhishGuard only checks http and https pages.");
    return;
  }

  // Nothing is saved for private windows.
  const save = (level, score) =>
    tab.incognito ? null : recordCheck(tab.url, level, score);

  let match = null;
  let complete = true;
  try {
    match = findBlockedDomain(tab.url, await loadBlocklist("../data/blocklist.json"));
  } catch (error) {
    console.error(error);
    complete = false;
    setText("note", "Blocklist check failed to run, so this result is incomplete.");
  }

  const { score, level, reasons } = assessRisk(tab.url, match);
  // A failed check must not produce a clean-looking result.
  const verdict = !complete && score === 0 ? "Check incomplete" : level;
  // No meter for a failed check with nothing found: 0 would look clean.
  showMeter(!complete && score === 0 ? null : score);
  if (complete) setText("note", ADVICE[level]);
  showVerdict(verdict, score >= 70 ? "danger" : score >= 30 || !complete ? "warn" : "");
  // Only the problems are listed.
  document.getElementById("checks").replaceChildren(
    ...reasons.map(({ message, points }) => listItem(`${message} (+${points})`))
  );
  if (complete) await save(level, score);
}

async function showHistory() {
  const history = await getHistory();
  const rows = history.slice(0, SHOWN_HISTORY).map(({ host, level, time }) => {
    const when = new Date(time).toLocaleString([], { dateStyle: "short", timeStyle: "short" });
    return listItem(`${host}: ${level}, ${when}`);
  });
  document.getElementById("history").replaceChildren(...rows);
  document.getElementById("clear").hidden = history.length === 0;
  document.getElementById("no-history").hidden = history.length > 0;
}

async function refresh() {
  await showCurrentSite();
  await showHistory();
}

// Opens and closes the history panel.
const historyButton = document.getElementById("show-history");
historyButton.addEventListener("click", () => {
  const panel = document.getElementById("history-panel");
  panel.hidden = !panel.hidden;
  historyButton.setAttribute("aria-expanded", String(!panel.hidden));
});

document.getElementById("clear").addEventListener("click", async () => {
  await clearHistory();
  await showHistory();
});

refresh();
