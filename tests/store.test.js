// Uses a stand-in for chrome.storage, so real saved data isn't touched.
(async () => {
  const data = {};
  window.chrome = {
    storage: {
      local: {
        get: async (key) => ({ [key]: data[key] }),
        set: async (values) => Object.assign(data, values),
        remove: async (key) => delete data[key],
      },
    },
  };

  const results = [];
  const check = (name, got, expected) =>
    results.push([name, JSON.stringify(got) === JSON.stringify(expected), got]);

  await recordCheck("https://a.test/reset?token=secret", "Low risk", 10);
  check("saves no path or query", JSON.stringify(data.history).includes("secret"), false);
  await recordCheck("https://b.test/", "Suspicious", 40);
  await recordCheck("https://a.test/", "Low risk", 10);
  check("one entry per domain, newest first", (await getHistory()).map((e) => e.host), ["a.test", "b.test"]);
  for (let i = 0; i < 60; i++) await recordCheck(`https://s${i}.test/`, "Low risk", 10);
  check("keeps at most 50", (await getHistory()).length, 50);
  await clearHistory();
  check("clears history", await getHistory(), []);

  const failures = results
    .filter(([, passed]) => !passed)
    .map(([name, , got]) => `FAIL ${name}: got ${JSON.stringify(got)}`);
  document.getElementById("out").textContent += [
    `\nStorage: ${results.length - failures.length} of ${results.length} passed`,
    ...failures,
  ].join("\n");
})();
