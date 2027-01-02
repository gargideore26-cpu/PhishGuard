// Looks for warning signs in a web address. It never visits the site.
// analyzeUrl() returns a list of { id, message }. An empty list means
// none of these checks matched, not that the site is safe.

const SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly",
  "is.gd", "buff.ly", "rebrand.ly", "cutt.ly", "shorturl.at",
]);

// Brand name -> domains that really belong to it. Deliberately small.
const BRANDS = {
  paypal: ["paypal.com", "paypal.me"],
  google: [
    "google.com", "google.co.in", "google.co.uk", "google.com.au",
    "google.ca", "google.de", "google.fr", "google.co.jp",
  ],
  amazon: [
    "amazon.com", "amazon.in", "amazon.co.uk", "amazon.com.au",
    "amazon.ca", "amazon.de", "amazon.fr", "amazon.co.jp",
  ],
  apple: ["apple.com"],
  microsoft: ["microsoft.com"],
  netflix: ["netflix.com"],
  facebook: ["facebook.com"],
  instagram: ["instagram.com"],
};

// Endings where the domain you register is three labels long, such as
// example.co.in. A full version would use the Public Suffix List.
const TWO_PART_SUFFIXES = new Set([
  "co.in", "ac.in", "gov.in", "org.in", "net.in", "co.uk", "ac.uk",
  "org.uk", "gov.uk", "com.au", "co.jp", "com.br", "co.nz", "co.za",
]);

const MAX_SUBDOMAINS = 2;
const MAX_LENGTH = 100;

function splitHostname(hostname) {
  const labels = hostname.split(".");
  const size = TWO_PART_SUFFIXES.has(labels.slice(-2).join(".")) ? 3 : 2;
  return {
    domain: labels.slice(-size).join("."),
    subdomains: labels.slice(0, -size).filter((label) => label !== "www"),
  };
}

// The URL parser has already turned forms like http://3232235521/
// into dotted IPv4, and wraps IPv6 in square brackets.
function isIpAddress(hostname) {
  return hostname.startsWith("[") || /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname);
}

// Undo common character swaps: paypa1 -> paypal, g00gle -> google.
// A "1" can stand for "l" or "i", so both readings are returned.
function unswap(word) {
  const base = word
    .replace(/0/g, "o")
    .replace(/3/g, "e")
    .replace(/5/g, "s")
    .replace(/rn/g, "m");
  return [base.replace(/1/g, "l"), base.replace(/1/g, "i")];
}

// True if the words differ by one slip: a letter added, missing or
// wrong, or two neighbours swapped.
function isOneTypoAway(word, brand) {
  if (word === brand || Math.abs(word.length - brand.length) > 1) return false;
  let i = 0;
  while (word[i] === brand[i]) i++;
  const rest = (text, skip) => text.slice(i + skip);
  if (word.length > brand.length) return rest(word, 1) === rest(brand, 0);
  if (word.length < brand.length) return rest(word, 0) === rest(brand, 1);
  const swapped = word[i] === brand[i + 1] && word[i + 1] === brand[i];
  return rest(word, 1) === rest(brand, 1) || (swapped && rest(word, 2) === rest(brand, 2));
}

// Short names are skipped: too many real words sit one letter from
// "apple" (apply, ample).
const MIN_TYPO_LENGTH = 6;

function findMisspelledBrand(hostname, domain) {
  // Encoded non-English labels (xn--) aren't real words, so skip them.
  const words = hostname
    .split(".")
    .filter((label) => !label.startsWith("xn--"))
    .flatMap((label) => label.split("-"));
  for (const brand of Object.keys(BRANDS)) {
    if (brand.length < MIN_TYPO_LENGTH || BRANDS[brand].includes(domain)) continue;
    const word = words.find((candidate) => isOneTypoAway(candidate, brand));
    if (word) return { word, brand };
  }
  return null;
}

// Addresses that point back to your own computer.
function isLoopback(hostname) {
  return hostname === "[::1]" || /^127\.\d+\.\d+\.\d+$/.test(hostname);
}

function findImitatedBrand(hostname, domain) {
  // Whole words only, so pineapple.com doesn't match "apple".
  const words = hostname.split(/[.-]/);
  return Object.keys(BRANDS).find(
    (brand) =>
      !BRANDS[brand].includes(domain) &&
      words.some((word) => word === brand || unswap(word).includes(brand))
  );
}

function analyzeUrl(address) {
  let url;
  try {
    url = new URL(address);
  } catch {
    return [];
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return [];

  const found = [];
  const flag = (id, message) => found.push({ id, message });
  const hostname = url.hostname.replace(/\.$/, "");

  if (url.username || url.password) {
    flag("at-sign", "Text before an @ in the address can disguise the real site.");
  }

  if (isIpAddress(hostname)) {
    if (!isLoopback(hostname)) {
      flag("ip-address", "Uses a raw IP address instead of a domain name.");
    }
  } else {
    const { domain, subdomains } = splitHostname(hostname);

    if (subdomains.length > MAX_SUBDOMAINS) {
      flag("subdomains", `Unusually many subdomains. The real domain is ${domain}.`);
    }
    if (SHORTENERS.has(domain)) {
      flag("shortener", "Link shortener, so the destination is hidden.");
    }
    if (hostname.split(".").some((label) => label.startsWith("xn--"))) {
      flag("punycode", "Domain uses non-English characters that can imitate other letters.");
    }
    const brand = findImitatedBrand(hostname, domain);
    if (brand) {
      flag("lookalike", `Mentions "${brand}", but the domain is ${domain}.`);
    } else {
      const typo = findMisspelledBrand(hostname, domain);
      if (typo) {
        flag("typo", `"${typo.word}" is one typo away from "${typo.brand}".`);
      }
    }
  }

  // The query string is left out: real sites often have very long ones.
  if ((url.origin + url.pathname).length > MAX_LENGTH) {
    flag("long-url", "Unusually long address.");
  }

  return found;
}
