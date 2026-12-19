# instagram-url-utils

A tiny, **zero-dependency** JavaScript/TypeScript library that parses, classifies and normalizes **public Instagram URLs**, and validates Instagram usernames.

- Pure string parsing: **no network requests**, no API calls, no scraping
- Works in Node.js 18+ (CommonJS) and ships TypeScript declarations
- Strips tracking parameters such as `igsh`, `igshid`, `utm_*` and `fbclid`

## Install

```bash
git clone https://github.com/insta-zoom/instagram-url-utils.git
cd instagram-url-utils
npm test
```

Then copy `index.js` and `index.d.ts` into your project.

## Quick example

```js
const { parseInstagramUrl, normalizeInstagramUrl, isValidInstagramUsername } = require('./index.js');

parseInstagramUrl('https://www.instagram.com/reel/C1a2B3c4D5e/?igsh=MXBhYmNkZWY%3D');
// {
//   input: 'https://www.instagram.com/reel/C1a2B3c4D5e/?igsh=MXBhYmNkZWY%3D',
//   valid: true,
//   type: 'reel',
//   username: null,
//   shortcode: 'C1a2B3c4D5e',
//   id: null,
//   canonicalUrl: 'https://www.instagram.com/reel/C1a2B3c4D5e/',
//   removedParams: ['igsh']
// }

normalizeInstagramUrl('instagram.com/Insta.Zoom/?hl=en');
// 'https://www.instagram.com/insta.zoom/'

isValidInstagramUsername('insta.zoom'); // true
isValidInstagramUsername('insta..zoom'); // false
```

## API

### `parseInstagramUrl(url)`

Returns an object:

| Field | Description |
| --- | --- |
| `input` | The original input |
| `valid` | `true` if the URL was recognized |
| `type` | `'profile'`, `'post'`, `'reel'`, `'story'`, `'highlight'` or `'unknown'` |
| `username` | Lower-cased username (profiles, stories, and `/<user>/p/<code>` style URLs), else `null` |
| `shortcode` | Post/reel shortcode (case-sensitive), else `null` |
| `id` | Story media id or highlight id, else `null` |
| `canonicalUrl` | Clean `https://www.instagram.com/...` URL, or `null` |
| `removedParams` | Names of query parameters that were dropped |

Accepted inputs: `https://` or `http://` URLs, protocol-relative `//www.instagram.com/...`, and bare `instagram.com/...` strings. Hosts: `instagram.com`, `www.`, `m.`, and `instagr.am`.

Recognized URL patterns:

| Type | Patterns | Canonical form |
| --- | --- | --- |
| `profile` | `/<user>`, `/<user>/reels`, `/<user>/tagged` | `https://www.instagram.com/<user>/` |
| `post` | `/p/<code>`, `/<user>/p/<code>`, `/tv/<code>` | `https://www.instagram.com/p/<code>/` |
| `reel` | `/reel/<code>`, `/reels/<code>`, `/<user>/reel/<code>` | `https://www.instagram.com/reel/<code>/` |
| `story` | `/stories/<user>`, `/stories/<user>/<id>` | `https://www.instagram.com/stories/<user>/<id>/` |
| `highlight` | `/stories/highlights/<id>` | `https://www.instagram.com/stories/highlights/<id>/` |

Typed share links (`/share/p/<code>`, `/share/reel/<code>`) are recognized too. Opaque share links (`/share/<token>`) can only be resolved by following a redirect, so they are reported as `unknown`.

### `normalizeInstagramUrl(url)`

Returns the canonical URL without tracking parameters, or `null` if the input is not a recognized public Instagram URL.

### `isValidInstagramUsername(username)`

Returns `true` if the value follows Instagram's public username rules:

- 1 to 30 characters
- letters, numbers, periods and underscores only
- no period at the start or end, and no two periods in a row

A single leading `@` is ignored.

## Use cases

- Deduplicating shared links before storing or comparing them
- Routing links to the right handler (profile vs. post vs. reel vs. story)
- Validating user input in forms
- Cleaning analytics or log data of tracking parameters

## License

[MIT](LICENSE)

---

Maintained by [InstaZoom](https://insta-zoom.de) — free German [Instagram Profile Picture Viewer](https://insta-zoom.de/) and [Instagram Story Viewer](https://insta-zoom.de/instagram-story-viewer/).

Not affiliated with or endorsed by Instagram or Meta.
