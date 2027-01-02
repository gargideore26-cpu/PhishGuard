// Turns the analyzer's signs and the blocklist result into a score from
// 0 to 100. The points are a judgment call, not measured on real data.
// Needs urlAnalyzer.js loaded first.

const POINTS = {
  "at-sign": 40,
  "lookalike": 40,
  "typo": 40,
  "ip-address": 35,
  "punycode": 25,
  "subdomains": 20,
  "shortener": 20,
  "long-url": 10,
};

// blockedMatch is the matching blocklist entry, or null.
function assessRisk(address, blockedMatch) {
  const reasons = analyzeUrl(address).map(({ id, message }) => ({
    message,
    points: POINTS[id],
  }));
  if (blockedMatch) {
    reasons.unshift({ message: `${blockedMatch} is on the blocklist.`, points: 100 });
  }

  const total = reasons.reduce((sum, reason) => sum + reason.points, 0);
  const score = Math.min(total, 100);

  let level = "No threats detected";
  if (score >= 70) level = "Dangerous";
  else if (score >= 30) level = "Suspicious";
  else if (score > 0) level = "Low risk";

  return { score, level, reasons };
}
