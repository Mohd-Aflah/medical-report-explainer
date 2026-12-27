# Medical Report Explainer

Open a lab or scan report and get each result in plain words, in seven languages, with questions to take to your doctor. It explains a report. It does not diagnose.

![Medical Report Explainer screenshot](docs/screenshot.png)

## Features

- Each result drawn against the range printed on your own report
- Plain explanations of tests and medical wording
- Questions to ask your doctor
- English, Arabic, Hindi, Malayalam, Urdu, French and Spanish
- Links to look tests up on MedlinePlus
- Reads PDFs and photos, and prints cleanly

## Run it

You need [Node.js 20 or newer](https://nodejs.org) and access to the Claude API, which is paid.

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

The Claude API copies the values and ranges printed on the report and explains what each test measures. It is told never to supply a range of its own. `public/range.js` then compares each value with the printed range, so the AI does not decide what is high or low.

More detail is in [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md).

## Limits

- Not a medical device and not medical advice. Always go through results with a doctor
- The AI can misread or misexplain a report. Check values against the original
- It has not been clinically evaluated
- Reports are sent to Anthropic's API. The app itself stores nothing
- The default model, Claude Opus 5.6, needs 30-day data retention on the API account
- PDFs up to 20 MB, pictures up to 7 MB
- Buttons and labels are in English whatever language you choose
- Made for one person on one computer. It has no login, so do not put it on a public server
- The screenshot shows a made-up sample report

## Credits

- Language model: [Claude API](https://platform.claude.com/docs)
- [Anthropic TypeScript SDK](https://github.com/anthropics/anthropic-sdk-typescript), MIT Licence
- Test look-ups: [MedlinePlus](https://medlineplus.gov), US National Library of Medicine. This project is not affiliated with it

## Support

Questions or bugs: [support@aflah.xyz](mailto:support@aflah.xyz)

## Licence and copyright

Copyright © 2026 Mohammed Aflah ([aflah.xyz](https://aflah.xyz)). Released under the [MIT Licence](LICENSE). Third-party parts keep their own licences.
