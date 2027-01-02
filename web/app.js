// The link checker page. It uses the same detection files as the extension.

const NOTES = {
  "Dangerous": "Don't open this link.",
  "Suspicious": "Check the address carefully before you open it.",
  "Low risk": "A minor sign was found in the address.",
  "No threats detected": "Nothing was found. That doesn't prove the site is safe.",
};

// Turns what was pasted into a full web address, or null if it isn't one.
// People often leave out https://, so it is added when missing.
function toAddress(input) {
  const text = input.trim();
  if (!text || /\s/.test(text)) return null;
  // Other kinds of link. "mailto:a@b.com" would otherwise read as a user
  // name and password in front of a web address.
  if (/^(mailto|tel|sms|javascript|data|file):/i.test(text)) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    // A single word such as "hello" is not a website.
    const looksReal = /[.:]/.test(url.hostname) || url.hostname === "localhost";
    return looksReal ? url.href : null;
  } catch {
    return null;
  }
}

function show(verdict, { style = "", host = "", score = null, reasons = [], note = "" } = {}) {
  const heading = document.getElementById("verdict");
  heading.textContent = verdict;
  heading.className = style;
  // textContent, not innerHTML: pasted links are untrusted input.
  document.getElementById("host").textContent = host;
  document.getElementById("note").textContent = note;
  showMeter(score);
  document.getElementById("checks").replaceChildren(...reasons.map(({ message, points }) => {
    const item = document.createElement("li");
    item.textContent = `${message} (+${points})`;
    return item;
  }));
}

async function checkLink(input) {
  const address = toAddress(input);
  if (!address) {
    show("That isn't a web link", { note: "Paste an address such as example.com or https://example.com/page." });
    return;
  }

  let match = null;
  let complete = true;
  try {
    match = findBlockedDomain(address, await loadBlocklist("../data/blocklist.json"));
  } catch (error) {
    console.error(error);
    complete = false;
  }

  const { score, level, reasons } = assessRisk(address, match);
  const host = new URL(address).hostname;
  // A failed check must not produce a clean-looking result.
  if (!complete && score === 0) {
    show("Check incomplete", { style: "warn", host, note: "The blocklist failed to load." });
    return;
  }
  show(level, {
    style: score >= 70 ? "danger" : score >= 30 ? "warn" : "",
    host,
    score,
    reasons,
    note: complete ? NOTES[level] : "The blocklist failed to load, so this result is incomplete.",
  });
}

document.getElementById("form").addEventListener("submit", (event) => {
  event.preventDefault();
  checkLink(document.getElementById("address").value);
});
