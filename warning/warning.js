// Any website can open this page with any text after the #, so treat it
// as untrusted: check it against the blocklist and only use textContent.
async function showWarning() {
  const address = location.hash.slice(1);
  const set = (id, text) => (document.getElementById(id).textContent = text);

  let match;
  try {
    match = findBlockedDomain(address, await loadBlocklist("../data/blocklist.json"));
  } catch (error) {
    console.error(error);
    set("title", "Warning");
    set("advice", "PhishGuard couldn't read its blocklist. Don't enter any details on the site you were opening.");
    return;
  }

  if (!match) {
    set("title", "Nothing to block");
    set("advice", "This address isn't on the blocklist.");
    return;
  }

  set("title", "Dangerous site blocked");
  set("host", normalizeDomain(address));
  set("advice", "Don't enter passwords or payment details on this site.");
  const { score, reasons } = assessRisk(address, match);
  showMeter(score);
  document.getElementById("reasons").replaceChildren(
    ...reasons.map(({ message }) => {
      const item = document.createElement("li");
      item.textContent = message;
      return item;
    })
  );
  await recordCheck(address, "Blocked", 100);
}

// There is deliberately no "continue anyway" button.
document.getElementById("back").addEventListener("click", () => {
  if (history.length > 1) history.back();
  else chrome.tabs.update({ url: "chrome://newtab" });
});

showWarning();
