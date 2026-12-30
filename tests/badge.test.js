{
  // [address, blocklist match, blocklist loaded, expected badge]
  const CASES = [
    ["https://example.com/", null, true, ""],
    ["https://bit.ly/x", null, true, ""],
    ["https://paypa1.com/", null, true, "!"],
    ["http://a@192.168.0.1/", null, true, "!!"],
    ["https://bad.test/", "bad.test", true, "!!"],
    ["https://example.com/", null, false, "?"],
    ["https://paypa1.com/", null, false, "!"],
  ];

  const failures = CASES.flatMap(([address, match, complete, expected]) => {
    const got = badgeFor(address, match, complete).text;
    return got === expected
      ? []
      : [`FAIL ${address}\n  expected "${expected}" got "${got}"`];
  });

  document.getElementById("out").textContent += [
    `\nBadge: ${CASES.length - failures.length} of ${CASES.length} passed`,
    ...failures,
  ].join("\n");
}
