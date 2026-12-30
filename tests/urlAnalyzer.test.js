// Each case: [address, ids of the warning signs we expect]
const CASES = [
  ["https://www.google.com/search?q=" + "a".repeat(200), []],
  ["https://mail.google.com/", []],
  ["https://www.amazon.in/", []],
  ["https://pineapple.com/", []],
  ["https://example.co.in/", []],
  ["https://example.com/?email=a@b.com", []],
  ["chrome://extensions", []],
  ["not a url", []],
  ["https://google.com@evil.example/", ["at-sign"]],
  ["http://192.168.0.1/login", ["ip-address"]],
  ["http://3232235521/", ["ip-address"]],
  ["http://[2001:db8::1]/", ["ip-address"]],
  ["https://a.b.c.example.com/", ["subdomains"]],
  ["https://bit.ly/abc123", ["shortener"]],
  ["https://paypa1.com/", ["lookalike"]],
  ["https://g00gle.com/", ["lookalike"]],
  ["https://rnicrosoft.com/", ["lookalike"]],
  ["https://paypal.com.secure-check.example/", ["lookalike"]],
  ["https://xn--pypal-4ve.com/", ["punycode"]],
  ["https://example.com/" + "a".repeat(120), ["long-url"]],
];

const failures = CASES.flatMap(([address, expected]) => {
  const got = analyzeUrl(address).map((sign) => sign.id);
  return got.join() === expected.join()
    ? []
    : [`FAIL ${address}\n  expected [${expected}] got [${got}]`];
});

document.getElementById("out").textContent = [
  `${CASES.length - failures.length} of ${CASES.length} passed`,
  ...failures,
].join("\n");
