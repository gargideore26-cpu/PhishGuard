// The score meter used by the popup and the warning page. Pass null to
// hide it, for pages that weren't scored.
function showMeter(score) {
  const meter = document.getElementById("meter");
  meter.hidden = score === null;
  if (score === null) return;

  // Same cut-offs as riskScorer.js.
  meter.dataset.level = score >= 70 ? "high" : score >= 30 ? "medium" : "low";
  meter.setAttribute("aria-valuenow", score);
  document.getElementById("meter-value").textContent = `${score}/100`;
  document.getElementById("meter-fill").style.width = `${score}%`;
}
