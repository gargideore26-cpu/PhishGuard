# Testing

## Automated tests

Open `tests/index.html` in Chrome.

| Group | What it covers | Result on 30 December 2026 |
|---|---|---|
| URL analyzer | Normal and suspicious addresses | 20 of 20 |
| Blocklist | Matching and normalizing domains | 11 of 11 |
| Risk score | Points and levels | 6 of 6 |
| Badge | Which mark appears on the icon | 7 of 7 |
| Warning banner | Warning appears once and stays closed | 8 of 8 |
| Storage | History, with a stand-in for Chrome storage | 4 of 4 |
| Edge cases | False positives, missed tricks, bad input, failures | 35 of 35 |

## Bugs the edge cases found

The first run of the edge cases passed 19 of 32. These are fixed (the allowlist has since been removed, along with its tests):

- Google and Amazon country sites such as `google.de` were flagged as lookalikes.
- `127.0.0.1` and `[::1]`, which are your own computer, were flagged as raw IP addresses.
- `netfl1x.com` and `1nstagram.com` were missed, because `1` was only read as `l`.

Also fixed: if the blocklist failed to load, the popup headline could still say "No threats detected". It now says "Check incomplete".

## Known limits

Missed:

- Two or more typos, or a typo in a short name such as `aple.com`
- A brand joined to another word: `paypallogin.com`
- Brands that aren't on the list, such as Flipkart
- Real phishing domains, because the blocklist holds only test entries

Flagged although probably fine:

- Real words one letter from a brand, such as `goggle.com`
- A brand's name on someone else's domain: `google.github.io`, `apple.stackexchange.com`
- Country sites that aren't listed: `google.it`
- Home routers and other private IP addresses: `192.168.1.1`

Accuracy, precision and recall haven't been measured. These test cases were written by hand to check behaviour, so their pass rate says nothing about how well PhishGuard detects real phishing.

## Still to check by hand in Chrome

- [ ] The demo page on `paypa1.localhost:8000` shows the warning screen, and both buttons work
- [ ] A normal site shows "No threats detected" and no badge
- [ ] `http://paypa1.localhost:8000` (see the demo script) shows a red `!` without clicking
- [ ] `https://example.net` shows the warning page, and **Back to safety** works
- [ ] `https://example.net.` (with a final dot) is also blocked
- [ ] Right-click a link, choose **Check this link with PhishGuard**, and a banner gives its score
- [ ] History survives closing and reopening Chrome
- [ ] Nothing is added to history from a private window
