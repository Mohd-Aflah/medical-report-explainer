# Medical Report Explainer: documentation

## Files

| File | Purpose |
|---|---|
| `src/server.js` | Local web server |
| `src/report.js` | Fields, prompt, model call, error messages |
| `public/range.js` | High, low and normal, and the range bars |
| `public/app.js` | The page |
| `test/report.test.js` | Tests |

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

## Adding a language

Add it to `LANGUAGES` in `src/report.js`, the menu in `public/index.html` and `CODE` in `public/app.js`.

## Support

support@aflah.xyz

Copyright © 2026 Mohammed Aflah
