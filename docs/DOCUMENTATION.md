# Medical Report Explainer: documentation

## Files

| File | Purpose |
|---|---|
| `src/server.js` | Local web server |
| `src/report.js` | Fields, prompt, model call, error messages |
| `src/local.js` | Talks to the local model, checks its replies, and chooses between it and Claude |
| `src/report-local.js` | Reads a report with the local model and checks the reply against the report |
| `src/files.js` | Hands out the files in `public/` and nothing else |
| `public/range.js` | High, low and normal, the range bars, and how typed numbers are read |
| `public/app.js` | The page |
| `public/pdf.js` | Takes the text out of a PDF, for the local model |
| `public/content.js` | The made-up report, the word list and the general questions |
| `public/kit/` | Shared frame, typeface and icons |
| `site/` | Menu, address and chapters of the site, and `build.mjs`, which writes the documentation pages |
| `docs/PAPER.md` | The research paper: question, method, data, results, limits and references |
| `standin/` | A stand-in for Ollama, used by the tests |
| `test/` | Tests |
| `src/place.js` | Finds the place of a test in the text of a report, and the range that belongs to it |
| `research/` | Made-up reports with planted mistakes, to test the checks (`check.mjs`), and the results |

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `AI` | none | `local` or `claude`. Without it, the local model answers when Claude has no key or sign-in and Ollama is running |
| `LOCAL_MODEL` | `ministral-3:3b` | Local model to use, by its name in the [Ollama library](https://ollama.com/library) |
| `LOCAL_CONTEXT` | `8192` | How much text the local model can hold, in tokens (parts of words). More needs more memory |
| `ANTHROPIC_API_KEY` | none | Your API key, not needed after `ant auth login` |
| `PORT` | `3000` | Port for the local server |
| `MODEL` | `claude-opus-5-6` | Claude model to use |

In Bash, write a setting before the command: `AI=local npm start`. In PowerShell, use `$env:AI = 'local'; npm start`.

## The local model

`src/local.js` talks to [Ollama](https://docs.ollama.com/api) at `http://127.0.0.1:11434`, on the same computer. The report is sent nowhere else. For a PDF, the browser fetches the program PDF.js from jsDelivr, takes the text out on your computer and gives the model that text.

- Ollama is given the form that the reply must have. The program checks each reply against that form again, asks once more when it does not fit, and then gives up with a message
- A reply that was cut off, or that stopped before its last line, is not shown as complete
- Text that is too long is refused, not shortened without a word. An older Ollama may not know this setting
- Models that run on Ollama's own servers are refused, because your text would leave the computer
- Stopping or closing the page ends the request to Ollama

These paths were tested only against `standin/ollama.js`, a small stand-in that holds no model. The app has not yet been run with a real Ollama, and the quality of the replies has not been measured.

## Server address

`POST /api/explain?language=English` with the file as the body returns the explanation as JSON. Add `&as=text` when the body is the text of a report, for the local model. `GET /api/ai` says who answers: `kind` (`local` or `claude`), `model`, and `problem` when something is missing. Failures return `{ error }`.

## Safety choices

- Results are compared only with the range printed on the report. If there is none, the page says so
- The prompt forbids diagnosis and treatment advice, and asks for names and ID numbers to be left out
- An urgent note appears only when the report itself marks something as urgent
- Text in a report is treated as material to explain, not as instructions
- The server listens only on your own computer and refuses requests from other websites

## Checks on a local reply

A small model makes more mistakes, so the program compares its reply with the text of the report. `src/place.js` finds the place of each test:

- The result must be the first number after the name of the test. A later number, a limit or the result of another line is not accepted, and the test is left out
- The line below counts only when the line with the name holds no number, the line below starts with the result, and no second number follows under it. Otherwise it could belong to another test
- The range must stand on the same line as the result, or directly below it
- A result is shown without high or low when more than one number or range could be meant: a column of earlier results, steps such as "deficient" and "enough", ranges for men and women, a name that is longer in the report, a comma or a point that can be read in two ways, or a mark of the lab that says the opposite
- The limits of the model must be the same as the printed ones. The number that is compared comes from the print
- Findings and urgent notes are kept only when their words are in the report

The text of the model is checked too, in English only:

- The overview at the top is written by the program from the names of the tests
- An explanation of a test must have the form of one, such as "is a protein" or "measures sugar". Sentences about "your" values, verdicts, guesses, names of illnesses and advice are taken out
- Findings must explain wording, so there only illnesses, guesses and advice are taken out

These rules miss some sentences and remove some harmless ones. In other languages they do nothing.

The page says how many things were left out, and how many are shown without a comparison. A photo has no text to compare with, so its results are shown as the model read them and never called high or low.

## How a value is compared

| Printed on the report | Result |
|---|---|
| Lower and upper limit | Below, within or above the range, with a bar |
| Only an upper limit | Within the range up to that limit, above it otherwise |
| Only a lower limit | Within the range from that limit, below it otherwise |
| No range, or the lower limit is above the upper one | No range to compare with |
| It is not certain which range belongs to the value | Not compared |
| The value is words, a ratio or has a sign such as `<` | No range to compare with |

A value equal to a limit counts as within the range. The bar shows the printed range as a band, and the value as a dot.

## What happens to a report

On the public page nothing is sent: the values you type stay in the page and are gone when you close it. On your own computer the file goes from the browser to the local server. With the local model it goes on to Ollama on the same computer and no further. With Claude, the server sends it to Anthropic's API and passes the answer back. The app writes neither the file nor the answer to disk. Anthropic keeps data as described in its own terms. Ollama's own [answers about privacy](https://docs.ollama.com/faq) say that it does not see what you ask a local model.

## Adding a language

Add it to `LANGUAGES` in `src/report.js`, the menu in `public/index.html` and `CODE` in `public/app.js`.

## Support

support@aflah.xyz

Copyright © 2026 Mohammed Aflah
