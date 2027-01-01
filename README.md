# PhishGuard

A Chrome extension that looks for signs of phishing in a site's address and blocks domains on a local blocklist. Built with plain JavaScript on Manifest V3, with no backend and no libraries.

The blocklist currently holds made-up test entries, so this is a learning project and not protection you should rely on.

## What it does

- Marks the toolbar icon with a red `!` on suspicious sites and `!!` on dangerous ones.
- Scores the current site's address out of 100 and lists the reason for each point.
- Redirects blocklisted domains to a warning page before they load.
- Keeps a short history of checks and blocks.

## Install

1. Download or clone this folder.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the folder.
4. Pin PhishGuard, open any website and click its icon.

To see a block, visit `https://example.net`, a harmless reserved domain that is on the test blocklist.

## How it works

```mermaid
flowchart LR
  A[You open a page] --> B{Chrome rule:<br>blocklisted?}
  B -- yes --> C[Warning page]
  B -- no --> D[Page loads]
  D --> E[Address checks]
  E --> F[Badge on the icon]
  F --> G[Click for score<br>and reasons]
```

`background.js` hands Chrome a redirect rule built from the blocklist. It also checks the address of each page you open and sets the badge. A `?` badge means the blocklist couldn't be loaded.

| Sign | Points |
|---|---|
| Domain is on the blocklist | 100 |
| Text before an `@` | 40 |
| Lookalike of a well-known brand | 40 |
| Raw IP address | 35 |
| Punycode (non-English characters) in the domain | 25 |
| More than two subdomains | 20 |
| Link shortener | 20 |
| Over 100 characters, not counting the query string | 10 |

A score of 0 shows "No threats detected", 1 to 29 "Low risk", 30 to 69 "Suspicious" and 70 or more "Dangerous". I chose these points by judgment and haven't tuned them on data. PhishGuard never calls a site safe.

## Privacy

- PhishGuard looks at the address of every web page you open, to set the badge. It doesn't read page contents.
- No address is sent anywhere. All checks run on your computer, and the badge check saves nothing.
- History stores the domain, result and time, never the path or query string. It holds up to 50 entries.
- The popup saves nothing in private windows.

| Permission | Why |
|---|---|
| `activeTab` | Read the current tab's address when you click the icon |
| `storage` | Save the history |
| `declarativeNetRequestWithHostAccess` | Give Chrome the redirect rule |
| All `http` and `https` sites | Redirect listed domains and check addresses for the badge |

Chrome describes the last one as reading and changing your data on all websites. PhishGuard uses it only for the redirect and to read page addresses.

## Project layout

```
manifest.json     extension settings and permissions
background.js     redirect rule and toolbar badge
detection/        address checks, blocklist matching, scoring
storage/          check history
popup/            window behind the toolbar icon
ui/               score meter shared by popup and warning page
warning/          blocked-site page
icons/            toolbar icon
data/             blocklist
tests/            open index.html in Chrome
```

## Testing and limits

74 hand-written test cases cover the detection and storage code. They check behaviour and don't measure how often PhishGuard catches real phishing. It misses typos such as `paypall.com` and brands that aren't on its short list. [TESTING.md](TESTING.md) has the full results and known limits.

## Next steps

- Load a public malicious-domain feed and match it locally.
- Use the Public Suffix List to find the real domain.
- Measure precision and recall on a labelled dataset.
