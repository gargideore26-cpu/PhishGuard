// Harder cases: false positives, missed tricks, bad input and failures.
(async () => {
  const results = [];
  const check = (name, got, expected) =>
    results.push([name, JSON.stringify(got) === JSON.stringify(expected), got]);
  const ids = (address) => analyzeUrl(address).map((sign) => sign.id);

  // Real addresses that should raise nothing
  for (const address of [
    "https://www.google.de/",
    "https://www.google.com.au/",
    "https://www.google.ca/",
    "https://www.amazon.de/",
    "https://www.amazon.co.jp/",
    "https://s3.amazonaws.com/bucket/file",
    "http://localhost:3000/",
    "http://127.0.0.1:8000/",
    "http://[::1]/",
  ]) check(`no signs for ${address}`, ids(address), []);

  // Tricks that should be caught
  for (const address of [
    "https://netfl1x.com/",
    "https://1nstagram.com/",
    "https://app1e.com/",
    "https://amaz0n-offers.example/",
    "HTTPS://PAYPAL-LOGIN.EXAMPLE./",
  ]) check(`lookalike in ${address}`, ids(address), ["lookalike"]);

  // One slip away from a brand name
  for (const address of [
    "https://paypall.com/",
    "https://gooogle.com/",
    "https://amazn.example/",
    "https://faecbook.com/",
    "https://netflux.com/",
  ]) check(`typo in ${address}`, ids(address), ["typo"]);

  for (const address of [
    "https://apply.com/",
    "https://ample.com/",
    "https://www.paypal.com/",
    "https://maps.google.de/",
  ]) check(`no typo in ${address}`, ids(address), []);

  // Invalid or non-web addresses
  for (const address of [
    "", "http://", "http://exa mple.com", "javascript:alert(1)",
    "data:text/html,hi", "file:///etc/hosts", "about:blank", undefined,
  ]) check(`ignores ${address}`, ids(address), []);

  // A broken blocklist must throw, never look like an empty one
  const realFetch = window.fetch;
  const broken = {
    "missing file": async () => ({ ok: false, status: 404 }),
    "damaged JSON": async () => ({ ok: true, json: async () => JSON.parse("{") }),
    "no domains list": async () => ({ ok: true, json: async () => ({}) }),
    "network error": async () => { throw new TypeError("offline"); },
  };
  for (const [name, fake] of Object.entries(broken)) {
    window.fetch = fake;
    let threw = false;
    try { await loadBlocklist("x"); } catch { threw = true; }
    check(`blocklist ${name} is reported`, threw, true);
  }
  window.fetch = realFetch;

  const failures = results
    .filter(([, passed]) => !passed)
    .map(([name, , got]) => `FAIL ${name}: got ${JSON.stringify(got)}`);
  document.getElementById("out").textContent += [
    `\nEdge cases: ${results.length - failures.length} of ${results.length} passed`,
    ...failures,
  ].join("\n");
})();
