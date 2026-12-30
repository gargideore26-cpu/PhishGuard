{
  // [address, blocklist match, expected score, expected level]
  const CASES = [
    ["https://example.com/", null, 0, "No threats detected"],
    ["https://bit.ly/x", null, 20, "Low risk"],
    ["https://paypa1.com/", null, 40, "Suspicious"],
    ["http://a@192.168.0.1/", null, 75, "Dangerous"],
    ["https://bad.test/", "bad.test", 100, "Dangerous"],
    ["http://a@192.168.0.1/", "192.168.0.1", 100, "Dangerous"],
  ];

  const failures = CASES.flatMap(([address, match, score, level]) => {
    const got = assessRisk(address, match);
    return got.score === score && got.level === level
      ? []
      : [`FAIL ${address}\n  expected ${score} ${level} got ${got.score} ${got.level}`];
  });

  document.getElementById("out").textContent += [
    `\nRisk score: ${CASES.length - failures.length} of ${CASES.length} passed`,
    ...failures,
  ].join("\n");
}
