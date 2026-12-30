# Medical Report Explainer: documentation

## Files

| File | Purpose |
|---|---|
| `src/server.js` | Local web server |
| `src/report.js` | Fields, prompt, model call, error messages |
| `src/files.js` | Hands out the files in `public/` and nothing else |
| `public/range.js` | High, low and normal, and the range bars |
| `public/app.js` | The page |
| `public/content.js` | The made-up report, the word list and the general questions |
| `public/kit/` | Shared frame, typeface and icons |
| `site/` | Menu, address and chapters of the site, and `build.mjs`, which writes the documentation pages |
| `test/` | Tests |

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `ANTHROPIC_API_KEY` | none | Your API key, not needed after `ant auth login` |
| `PORT` | `3000` | Port for the local server |
| `MODEL` | `claude-opus-5-6` | Model to use |

## Server address

`POST /api/explain?language=English` with the file as the body returns the explanation as JSON. Failures return `{ error }`.

## Safety choices

- Results are compared only with the range printed on the report. If there is none, the page says so
- The prompt forbids diagnosis and treatment advice, and asks for names and ID numbers to be left out
- An urgent note appears only when the report itself marks something as urgent
- Text in a report is treated as material to explain, not as instructions
- The server listens only on your own computer and refuses requests from other websites

## How a value is compared

| Printed on the report | Result |
|---|---|
| Lower and upper limit | Below, within or above the range, with a bar |
| Only an upper limit | Within the range up to that limit, above it otherwise |
| Only a lower limit | Within the range from that limit, below it otherwise |
| No range, or the lower limit is above the upper one | No range to compare with |
| The value is words, a ratio or has a sign such as `<` | No range to compare with |

A value equal to a limit counts as within the range. The bar shows the printed range as a band, and the value as a dot.

## What happens to a report

On the public page nothing is sent: the values you type stay in the page and are gone when you close it. On your own computer the file goes from the browser to the local server, which sends it to Anthropic's API and passes the answer back. The app writes neither the file nor the answer to disk. Anthropic keeps data as described in its own terms.

## Adding a language

Add it to `LANGUAGES` in `src/report.js`, the menu in `public/index.html` and `CODE` in `public/app.js`.

## Support

support@aflah.xyz

Copyright © 2026 Mohammed Aflah
