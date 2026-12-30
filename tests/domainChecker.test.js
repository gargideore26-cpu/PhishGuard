// Braces keep these names from clashing with the other test file.
{
  const LIST = ["bad.test", "WWW.Upper.Test", "bücher.test"];
  // [address, the entry we expect to match]
  const CASES = [
    ["https://bad.test/", "bad.test"],
    ["https://BAD.TEST./login?x=1", "bad.test"],
    ["https://www.bad.test/", "bad.test"],
    ["http://login.bad.test:8080/", "bad.test"],
    ["https://upper.test/", "upper.test"],
    ["https://xn--bcher-kva.test/", "xn--bcher-kva.test"],
    ["https://notbad.test/", null],
    ["https://bad.test.example/", null],
    ["https://bad.test@example.com/", null],
    ["https://example.com/?next=bad.test", null],
    ["not a url", null],
  ];

  const failures = CASES.flatMap(([address, expected]) => {
    const got = findBlockedDomain(address, LIST);
    return got === expected
      ? []
      : [`FAIL ${address}\n  expected ${expected} got ${got}`];
  });

  document.getElementById("out").textContent += [
    `\nBlocklist: ${CASES.length - failures.length} of ${CASES.length} passed`,
    ...failures,
  ].join("\n");
}
