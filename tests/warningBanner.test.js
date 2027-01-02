// Runs the banner against this test page, then cleans up.
{
  const results = [];
  const check = (name, got, expected) => results.push([name, got === expected, got]);
  const banners = () => document.querySelectorAll("#phishguard-warning").length;

  check("says it is new", showWarningBanner("test warning"), true);
  check("warning screen appears on its own", banners(), 1);

  check("says it was already shown", showWarningBanner("test warning"), false);
  check("never shows twice", banners(), 1);

  const root = document.getElementById("phishguard-warning")?.shadowRoot;
  [...(root?.querySelectorAll("button") ?? [])].find((b) => b.textContent === "Continue anyway")?.click();
  check("continue anyway removes it", banners(), 0);

  showWarningBanner("test warning");
  check("stays dismissed", banners(), 0);

  showWarningBanner("first answer", { asked: true });
  showWarningBanner("second answer", { asked: true });
  check("an asked-for answer shows after dismissing", banners(), 1);
  check("and replaces the one before it",
    document.getElementById("phishguard-warning").shadowRoot.querySelector("span").textContent,
    "second answer");
  document.getElementById("phishguard-warning").remove();

  delete window.phishGuardWarned;

  const failures = results
    .filter(([, passed]) => !passed)
    .map(([name, , got]) => `FAIL ${name}: got ${got}`);
  document.getElementById("out").textContent += [
    `\nWarning banner: ${results.length - failures.length} of ${results.length} passed`,
    ...failures,
  ].join("\n");
}
