// Put into a page when its address already looks risky, where it covers
// the page with a warning screen. Also put there when you ask about a link,
// where it shows a bar at the top. It doesn't read anything on the page.
//
// Chrome copies this one function into the page, so it can't use
// anything defined outside itself.
function showWarningBanner(message, { asked = false, color = "#8e1b14", score } = {}) {
  if (asked) {
    // You asked, so always answer. The new bar replaces the old one.
    document.getElementById("phishguard-warning")?.remove();
  } else {
    // Only once per page, so a closed warning stays closed.
    if (window.phishGuardWarned) return false;
    window.phishGuardWarned = true;
    document.getElementById("phishguard-warning")?.remove();
  }

  // A shadow root keeps the page's styles from changing the warning.
  const host = document.createElement("div");
  host.id = "phishguard-warning";
  const root = host.attachShadow({ mode: "open" });

  const element = (tag, style, content = "") => {
    const node = document.createElement(tag);
    node.style.cssText = style;
    node.textContent = content;
    return node;
  };
  const button = (label, style, action) => {
    const node = element("button",
      "flex-shrink:0;border-radius:999px;cursor:pointer;font:600 14px system-ui,sans-serif;" + style, label);
    node.type = "button";
    node.addEventListener("click", action);
    return node;
  };

  if (asked) {
    const bar = element("div",
      "position:fixed;top:0;left:0;right:0;z-index:2147483647;display:flex;" +
      "gap:16px;align-items:center;justify-content:center;padding:14px 20px;" +
      `background:${color};color:#fff;font:600 14px system-ui,sans-serif`);
    bar.setAttribute("role", "alert");
    bar.append(
      element("span", "", message),
      button("Dismiss", `border:0;padding:6px 14px;background:#fff;color:${color}`, () => host.remove()));
    root.append(bar);
    document.documentElement.append(host);
    return true;
  }

  const screen = element("div",
    "position:fixed;inset:0;z-index:2147483647;display:flex;overflow:auto;" +
    "padding:20px;background:rgba(251,232,229,0.96);font:14px/1.45 system-ui,sans-serif");
  screen.setAttribute("role", "alertdialog");
  screen.setAttribute("aria-label", "PhishGuard warning");

  const card = element("div",
    "margin:auto;box-sizing:border-box;width:100%;max-width:320px;padding:22px 24px 26px;" +
    "outline:none;border:3px solid #1d1d1f;border-radius:44px;background:#fff;color:#1d1d1f;text-align:center");

  // The red circle and its rings are only a picture. Nothing happens on it.
  const mark = element("div",
    "width:112px;height:112px;margin:44px auto 40px;border-radius:50%;" +
    "background:#d32f34;color:#fff;font:800 60px/112px system-ui,sans-serif;" +
    "box-shadow:0 0 0 14px #f3a9ac,0 0 0 28px #fbdcde", "!");
  mark.setAttribute("aria-hidden", "true");
  const back = button("Back to safety",
    "display:block;margin:0 auto 14px;border:0;padding:12px 24px;background:#d32f34;color:#fff",
    () => {
      // A tab opened straight onto this page has nowhere to go back to.
      if (window.history.length > 1) window.history.back();
      else window.location.replace("about:blank");
    });

  // The same risk bar as the popup, with marks where "Suspicious" (30) and
  // "Dangerous" (70) begin.
  const meter = element("div", "margin:0 0 14px;text-align:left");
  if (typeof score === "number") {
    const label = element("div",
      "display:flex;justify-content:space-between;font:600 12px system-ui,sans-serif;color:#1d1d1f");
    label.append(element("span", "", "Risk score"), element("span", "", `${score}/100`));
    const track = element("div",
      "position:relative;height:10px;margin-top:6px;border-radius:999px;overflow:hidden;background:#f0e1df");
    const level = score >= 70 ? "#c62828" : score >= 30 ? "#e08600" : "#2e7d32";
    const mark = (at) => element("div", `position:absolute;top:0;bottom:0;left:${at}%;width:2px;background:#fff`);
    track.append(
      element("div", `height:100%;width:${score}%;min-width:10px;border-radius:999px;background:${level}`),
      mark(30), mark(70));
    meter.setAttribute("role", "meter");
    meter.setAttribute("aria-label", "Risk score");
    meter.setAttribute("aria-valuenow", String(score));
    meter.append(label, track);
  }

  card.append(
    element("div", "font:700 18px system-ui,sans-serif;color:#8e1b14", "PhishGuard"),
    mark,
    back,
    meter,
    element("span", "display:block;font-size:12px;color:#6e6e73;overflow-wrap:anywhere", message),
    button("Continue anyway",
      "display:block;margin:14px auto 0;border:0;padding:4px 8px;background:none;" +
      "color:#6e6e73;font-size:12px;text-decoration:underline",
      () => host.remove()));
  screen.append(card);
  root.append(screen);
  document.documentElement.append(host);
  // Focus the card, not the button, so there is no focus ring until
  // someone uses the keyboard.
  card.tabIndex = -1;
  card.focus();
  return true;
}
