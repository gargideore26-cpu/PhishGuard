// Matches a web address against a list of known bad domains.
// The check runs on your computer, so no address is sent anywhere.

// Put a hostname into one standard form. The URL parser lowercases it
// and converts non-English characters to punycode.
function normalizeDomain(value) {
  try {
    const address = value.includes("://") ? value : `http://${value}`;
    return new URL(address).hostname.replace(/\.$/, "").replace(/^www\./, "");
  } catch {
    return null;
  }
}

// Returns the blocklist entry that matches, or null. An entry also
// covers its subdomains: bad.test matches login.bad.test, but not
// notbad.test.
function findBlockedDomain(address, domains) {
  const hostname = normalizeDomain(address);
  if (!hostname) return null;

  const blocked = new Set(domains.map(normalizeDomain));
  const labels = hostname.split(".");
  for (let i = 0; i < labels.length; i++) {
    const candidate = labels.slice(i).join(".");
    if (blocked.has(candidate)) return candidate;
  }
  return null;
}

// Throws if the file is missing or damaged, so the caller can say the
// check didn't run instead of reporting nothing found.
async function loadBlocklist(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Blocklist request failed: ${response.status}`);
  const { domains } = await response.json();
  if (!Array.isArray(domains)) throw new Error("Blocklist has no domains list");
  return domains;
}
