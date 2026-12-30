# Medical Report Explainer

Understand a lab or scan report: each result in plain words, beside the range printed on the report, with questions to take to your doctor. With AI it reads the report itself, in seven languages. It explains a report. It does not diagnose.

**Live:** https://reports.aflah.xyz/ · **Documentation:** https://reports.aflah.xyz/documentation/

![A made-up report explained](docs/pictures/explain.png)

| Values compared with the printed range | A list for the doctor | Common words, dark theme | Documentation in the site |
|---|---|---|---|
| ![Values compared with the printed range](docs/pictures/compare.png) | ![A list for the doctor](docs/pictures/visit.png) | ![Common words, dark theme](docs/pictures/words-dark.png) | ![Documentation in the site](docs/pictures/documentation.png) |

## Features

- Each result drawn against the range printed on your own report
- Compare your own values by typing them in, without AI
- A list of questions for your visit, to print or copy
- 22 common words on reports, explained
- With AI: plain explanations of the tests and wording on your report, from a PDF or photo
- With AI: English, Arabic, Hindi, Malayalam, Urdu, French and Spanish
- Links to look tests up on MedlinePlus

## Run it

The [public page](https://reports.aflah.xyz/) compares values, explains common words and prepares your visit. It cannot read a file.

To have a report read by AI, run it on your computer. You need [Node.js 20 or newer](https://nodejs.org) and access to the Claude API, which is paid.

```bash
npm install
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm start
```

Then open http://localhost:3000. Set `PORT` or `MODEL` to change the port or the model.

## Test it

```bash
npm test
```

The tests run the real server and SDK against a stand-in for the model service, so they need no key and cost nothing. They do not measure how accurate the explanations are.

## How it works

![Architecture of Medical Report Explainer](docs/architecture.svg)

`public/range.js` compares a value with the range you type or the report prints. No AI is involved. When a report is read on your computer, the Claude API copies the values and ranges printed on the report and explains what each test measures. It is told never to supply a range of its own. The same comparison then runs on those values, so the AI does not decide what is high or low.

## Limits

- Not a medical device and not medical advice. Always go through results with a doctor
- The AI can misread or misexplain a report. Check values against the original
- It has not been clinically evaluated
- When AI reads a report, the file is sent to Anthropic's API. The app itself stores nothing
- The word list was written for this project and has not been reviewed by a doctor
- The default model, Claude Opus 5.6, needs 30-day data retention on the API account
- PDFs up to 20 MB, pictures up to 7 MB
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

The pages are built from this file and [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md) by `node site/build.mjs`, and the tests fail when they are out of date.

## Credits

- Typeface [Public Sans](https://github.com/uswds/public-sans), SIL Open Font Licence, and icons from [Phosphor](https://phosphoricons.com), MIT
- Language model: [Claude API](https://platform.claude.com/docs)
- [Anthropic TypeScript SDK](https://github.com/anthropics/anthropic-sdk-typescript), MIT Licence
- Test look-ups: [MedlinePlus](https://medlineplus.gov), US National Library of Medicine. This project is not affiliated with it

## Support

Questions or bugs: [support@aflah.xyz](mailto:support@aflah.xyz)

## Licence and copyright

Copyright © 2026 Mohammed Aflah ([aflah.xyz](https://aflah.xyz)). Released under the [MIT Licence](LICENSE). Third-party parts keep their own licences.
