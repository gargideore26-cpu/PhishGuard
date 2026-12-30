// Decides what the toolbar badge says for a page.
// Needs urlAnalyzer.js and riskScorer.js loaded first.

// blockedMatch is the matching blocklist entry, or null. complete is
// false if the blocklist couldn't be loaded.
function badgeFor(address, blockedMatch, complete = true) {
  const { score, level } = assessRisk(address, blockedMatch);
  const title = `PhishGuard: ${level} (score ${score}/100)`;

  if (score >= 70) return { text: "!!", title };
  if (score >= 30) return { text: "!", title };
  // A failed check must not look the same as a clean result.
  if (!complete) return { text: "?", title: "PhishGuard: check incomplete" };
  return { text: "", title: "PhishGuard" };
}
