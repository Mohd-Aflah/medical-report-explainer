# Medical Report Explainer

Understand a lab or scan report: each result in plain words, beside the range printed on the report, with questions to take to your doctor. With AI it reads the report itself, in seven languages. It explains a report. It does not diagnose.

**Live:** https://reports.aflah.xyz/ · **Documentation:** https://reports.aflah.xyz/documentation/ · **Paper:** [docs/PAPER.md](docs/PAPER.md)

![A made-up report explained](docs/pictures/explain.png)

| Values compared with the printed range | A list for the doctor | Common words, dark theme | Documentation in the site |
|---|---|---|---|
| ![Values compared with the printed range](docs/pictures/compare.png) | ![A list for the doctor](docs/pictures/visit.png) | ![Common words, dark theme](docs/pictures/words-dark.png) | ![Documentation in the site](docs/pictures/documentation.png) |

## Features

- Each result drawn against the range printed on your own report
- Compare your own values by typing them in, without AI
- A list of questions for your visit, to print or copy
- 22 common words on reports, explained
- AI from a free model on your own computer, or from Claude, which is paid
- With AI: plain explanations of the tests and wording on your report, from a PDF or photo
- With AI: English, Arabic, Hindi, Malayalam, Urdu, French and Spanish
- Links to look tests up on MedlinePlus

## Run it

The [public page](https://reports.aflah.xyz/) compares values, explains common words and prepares your visit. It cannot read a file. To have a report read by AI, run it on your computer.

The free way reads the report with a language model on your own computer. It needs no account and no payment. Install [Node.js 20 or newer](https://nodejs.org) and [Ollama](https://ollama.com), then:

```bash
ollama pull ministral-3:3b
npm install
npm start
```

Then open http://localhost:3000. The page says which AI answers.

[Ministral 3 3B](https://ollama.com/library/ministral-3:3b) is a 3.0 GB download under the Apache 2.0 licence and needs Ollama 0.13.1 or newer. It was chosen as small enough for a laptop with 8 GB of memory, but that has not been tried. Small models are weaker than Claude. How good this one is here has not been measured.

Its makers list English, Arabic, French and Spanish among its languages, but not Hindi, Malayalam or Urdu. Expect poor text in those three, or choose another model with `LOCAL_MODEL`.

### With Claude, which is paid

You need access to the Claude API.

```bash
npm install
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm start
```

Once a key or sign-in is found, Claude answers and your account is billed. Start the app with `AI=local` to keep to the free model.

## Test it

```bash
npm test
```

The tests run the real server against stand-ins for Ollama and for the Claude API, so they need no model and no key, and cost nothing. They do not measure how accurate the explanations are.

## How it works

![Architecture of Medical Report Explainer](docs/architecture.svg)

`public/range.js` compares a value with the range you type or the report prints. No AI is involved. When a report is read on your computer, the local model or Claude copies the values and ranges printed on the report and explains what each test measures. It is told never to supply a range of its own. The same comparison then runs on those values, so the AI does not decide what is high or low. A reply of the local model is also compared with the text of the report. What is not printed there is left out, and a result whose place is not certain is shown without high or low.

## Limits

- Not a medical device and not medical advice. Always go through results with a doctor
- The AI can misread or misexplain a report. Check values against the original
- It has not been clinically evaluated
- Small local models are weaker than Claude and make more mistakes. The free way was tested only against a stand-in for Ollama, not with a real model, and its quality has not been measured
- A local model needs a few GB of memory and can take minutes for one answer
- A result of the local model is called high, low or within the range only when the program is sure which number and range belong to the test. Reports with a column of earlier results, or with ranges for men and women, are therefore shown without a comparison
- Sentences of the local model that judge, diagnose or advise a treatment are filtered in English only, and some get through. In the last test with new made-up sentences the filter removed 22 of 30
- The local model reads photos too, but the program cannot compare a photo with the reply, so nothing in it is called high or low. Check every value yourself, and use a PDF with text when you have one
- With Claude, the file is sent to Anthropic's API. With the local model it stays on your computer. The app itself stores nothing
- The word list was written for this project and has not been reviewed by a doctor
- The default Claude model, Claude Opus 5.6, needs 30-day data retention on the API account
- PDFs up to 20 MB, pictures up to 7 MB. The local model reads no WebP pictures, and scanned PDFs only as a picture of each page
- Buttons and labels are in English whatever language you choose
- Made for one person on one computer. It has no login, so do not put it on a public server
- The example report and its values are made up

## Documentation

| Page | What it answers |
|---|---|
| [Overview](https://reports.aflah.xyz/documentation/overview/) | What it does, and who decides what is high or low. |
| [Run it](https://reports.aflah.xyz/documentation/run/) | Use the public page, or run it with AI on your computer. |
| [Safety choices](https://reports.aflah.xyz/documentation/safety/) | What the program decides, and what the model is told not to do. |
| [Code and tests](https://reports.aflah.xyz/documentation/code/) | Where everything is, and what the tests cover. |
| [Limits](https://reports.aflah.xyz/documentation/limits/) | What it cannot do, and the parts it is built on. |
| [Research paper](https://reports.aflah.xyz/documentation/paper/) | Question, method, data, results, failures and references. |

The pages are built from this file and [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md) by `node site/build.mjs`, and the tests fail when they are out of date.

## Credits

- Typeface [Public Sans](https://github.com/uswds/public-sans), SIL Open Font Licence, and icons from [Phosphor](https://phosphoricons.com), MIT
- Free local model: [Ollama](https://github.com/ollama/ollama), MIT Licence, with [Ministral 3 3B](https://ollama.com/library/ministral-3:3b) by Mistral AI, Apache 2.0. Neither is included here
- [PDF.js](https://github.com/mozilla/pdf.js), Apache 2.0, takes the text out of a PDF for the local model
- Paid language model: [Claude API](https://platform.claude.com/docs)
- [Anthropic TypeScript SDK](https://github.com/anthropics/anthropic-sdk-typescript), MIT Licence
- Test look-ups: [MedlinePlus](https://medlineplus.gov), US National Library of Medicine. This project is not affiliated with it

## Support

Questions or bugs: [support@aflah.xyz](mailto:support@aflah.xyz)

## Licence and copyright

Copyright © 2026 Mohammed Aflah ([aflah.xyz](https://aflah.xyz)). Released under the [MIT Licence](LICENSE). Third-party parts keep their own licences.
