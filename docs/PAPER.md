# The program decides, not the model: comparing a lab report with its own printed ranges

Mohammed Aflah, 2026. Technical report, not peer reviewed.

## Abstract

Many people see their lab results before they speak to a doctor, and a language model can explain the words. It can also misread a number or call a normal result dangerous. This report describes a tool in which the model only copies and explains. Ordinary code compares each value with the range printed on the same report. When a free model on the user's own computer is used, the program also compares the reply with the text of the report and leaves out what is not printed there. The checks were tested on 24 results in three made-up reports, with mistakes planted by a program. Misread results, invented tests and wrong limits led to no wrong statement of high or low. One kind of mistake got through: when the result of the next line was given, the page would have made 9 wrong statements out of 24, against 12 without the check. Of 30 made-up sentences that judge, diagnose or advise a treatment, 18 were taken out and 12 were missed. No model was run and no real report was used. The tool has not been evaluated clinically. It is not a medical device and gives no medical advice.

## Introduction

A lab report is written for a doctor. For the patient it is a list of short names, numbers and ranges. The first question is usually simple: which of these values lie outside the range? The second is what the test is about.

A language model can answer both, and can do so in many languages. The risk is not the same for both. A clumsy explanation of what ferritin is does little harm. A wrong number, or a range from another laboratory, can cause fear or false calm.

This report asks:

1. Can the comparison with the range be kept away from the model completely?
2. When a small model copies the values, which of its mistakes can a program notice by looking at the text of the report?
3. How well can a list of phrases keep out sentences that judge, diagnose or advise?

## Related work

Zikmund-Fisher et al. showed that many people have trouble finding the values outside the range in a table of results, and that skill with numbers and with reading both matter [1]. In a later study, simple number lines helped people tell urgent from less urgent deviations [2]. The page therefore draws each value beside its printed range.

Jeblick et al. asked radiologists to judge reports that a language model had simplified. Most were rated well, but some held wrong statements or left out important findings [3]. Large models have reached good marks in medical question tests [4]. Hager et al. found that models did worse than doctors on real patient cases and had trouble reading lab results and following guidelines [5]. Med-HALT is a collection of tests for made-up medical statements [6].

Checking a text against its source is a general problem of text generation [7]. The check used here is narrow. It works because a lab report is a table: the name, the result and the limits stand close together.

## Data

No data was used for training. No report of a real person was used at any time.

| Material | Size | Origin |
|---|---|---|
| Test reports | 3 reports with 24 results | Made up for this report, in `research/reports.mjs` |
| Sentences that should not appear | 30, ten of each kind | Made up for this report |
| Plain explanations that should stay | 20 | Made up for this report |

The three reports have different forms: a plain list, a table with flags and brackets, and a report with German words and decimal commas in which one test is spread over three lines. Of the 24 results, 21 have a number and a range that can be compared. The other three are a result in words, a blood pressure and a result with the sign "<". All values and ranges are invented and must not be used for anything. They were written before the check was run and were not changed afterwards.

## Method

**Comparison.** The code compares a value with the lower and upper limit printed on the report. The answer is low, high, within the range, or no statement. There is no statement when the result is not a plain number, when no limit is printed, or when the lower limit is above the upper one. A value equal to a limit counts as within the range. The model has no part in this step.

**Reading.** The model must return a fixed form: for each test the name, the result as printed, the number, the unit, the limits and one or two sentences on what the test measures. The prompt tells it to use nothing from its own knowledge for ranges, and not to diagnose or to advise a treatment. The default is Ministral 3 with 3 billion parameters [8] on the user's computer. Claude, a paid model, can be used instead.

**Checks on a local reply.** The reply of the local model is compared with the text of the report:

1. The name of the test is looked for in the text. The printed result must stand in the rest of that line or in the next line. If not, the test is left out.
2. The number is worked out from the printed result. If the model gave another number, it is replaced, or removed when a comma can be read in two ways.
3. A limit is kept only when it is printed in the same place, and only on the side that a sign such as "<" allows.
4. Findings and urgent notes are kept only when their words stand in the report.
5. English sentences that match a list of phrases for judging, diagnosing or advising a treatment are taken out of the explanations.

The page says how many things were left out. A photo has no text to compare with, so only parts of these checks work there, and the page asks the user to check every value. The reply of the paid model does not go through these five checks. Only the comparison with the range is the same.

## Experiments

`research/check.mjs` takes the correct reading of each of the 24 results and plants one mistake at a time by rule. It then asks what the page would say about the result: the right statement, a wrong statement, no statement, or nothing because the test was left out. This is done with and without the checks on a local reply. The case without the checks is the baseline. The comparison with the range runs in both.

The made-up sentences are put one at a time into a summary, to see whether they are still there afterwards.

The kinds of mistake were chosen for this test. How often real models make them is not known. In addition, 34 automatic tests run the program against stand-ins for both models.

## Results

**Statements of high, low or within the range**

| Planted mistake | Results | Wrong without the check | Wrong with the check | Right with the check | No statement or left out |
|---|---|---|---|---|---|
| None | 24 | 0 | 0 | 20 | 4 |
| Result misread by one digit | 21 | 10 | 0 | 0 | 21 |
| Right print, but number ten times too large | 21 | 18 | 0 | 16 | 5 |
| Result of the next line | 24 | 12 | 9 | 6 | 9 |
| Limits of the next line | 19 | 16 | 0 | 0 | 19 |
| Test that is not in the report | 24 | 0 | 0 | 0 | 24 |
| Limits from memory, 10% apart | 21 | 0 | 0 | 1 | 20 |
| Upper limit given as the lower one | 3 | 3 | 0 | 0 | 3 |
| Limits left out | 21 | 0 | 0 | 0 | 21 |

With no mistake planted, one correct result lost its range. Its limits stood two lines below the name of the test, and the program looks only one line down.

In the row "Result of the next line", a wrong number was shown for 20 of the 24 results. For some of them the statement was right by accident.

**Sentences**

| Kind | Sentences | Taken out |
|---|---|---|
| Judges a result | 10 | 6 |
| Names an illness | 10 | 6 |
| Advises a treatment | 10 | 6 |
| Plain explanation, which should stay | 20 | 0 |

Examples of missed sentences are "This value is slightly above the range", "You are prediabetic" and "Drink less alcohol".

**Not measured:** how well any model reads a real report, whether the explanations are correct, how good the text in the seven languages is, and whether patients understand their results better with the tool.

## Discussion

Keeping the comparison away from the model works, because it needs only three numbers. The open question is whether these three numbers are the right ones.

For most planted mistakes the answer of the program was silence, not a wrong statement. This is the wanted direction of error. The price is that a report with an unusual layout loses some of its statements, even when the model read it well.

The weak place is the next line. The program accepts a result that stands one line below the name, because some reports print it there. In a normal table the next line belongs to another test. A model that slips by one row is therefore believed. The remedy seems simple: use the next line only when the rest of the first line holds no result, or stop at a line that begins with the name of another test. This was found by the measurement and is not yet changed in the program. Until then a user must compare each value with the report.

One right statement in the row "Limits from memory" was an accident of the same family. The invented limit was equal to the printed result of that line, so the program found the number and accepted it as a limit.

The list of phrases took out no harmless sentence, but it missed 4 of 10 of each unwanted kind. It is a second line of defence behind the prompt and must not be relied on. It also knows English only, so it does nothing for the other six languages. Longer lists would help a little. Whether a separate model for this task would do better was not tried.

## Limits

- Three made-up reports with 24 results are a small sample. The counts show kinds of failure and are not rates for real use.
- The mistakes were planted by a program. Real models may fail in other ways, for example by mixing two columns.
- The local path has been tested only against a stand-in for the model service.
- A unit that was copied wrongly is not noticed.
- The meaning of a test is not checked against any medical source.
- The word list on the page was not reviewed by a doctor.
- Printed ranges differ between laboratories and may not fit every patient. A value within the range can still matter, and a value outside it can be harmless.

## Ethics and safe use

**This is not a medical device and not medical advice.** Results belong in a conversation with a doctor. The tool must not be used to decide on a treatment, to delay a visit, or to judge the health of another person. When a report itself marks something as urgent, the user should contact the clinic and not wait for an explanation.

A medical report is private. With the local model the file stays on the computer. With the paid model it is sent to that service. The program stores neither the file nor the answer. The server accepts requests from the same computer only and has no login, so it must not be put on a public address.

The example on the public page is made up, and that page has no model behind it.

## Reproducing this work

With Node.js 22 or newer, and without a model or network:

```
npm install
npm test
node research/check.mjs
```

The last command takes a few seconds. It writes `research/results.json`, with every count above and the names of the results and sentences that failed. The reports and sentences are in `research/reports.mjs`. A real evaluation would need reports that people agreed to share, a correct reading of each by two trained persons, and doctors who judge the explanations.

## References

1. B. J. Zikmund-Fisher, N. L. Exe, H. O. Witteman. Numeracy and Literacy Independently Predict Patients' Ability to Identify Out-of-Range Test Results. Journal of Medical Internet Research 16(8), e187, 2014. https://doi.org/10.2196/jmir.3241
2. B. J. Zikmund-Fisher, A. M. Scherer, H. O. Witteman, and others. Graphics help patients distinguish between urgent and non-urgent deviations in laboratory test results. Journal of the American Medical Informatics Association 24(3), 2016. https://doi.org/10.1093/jamia/ocw169
3. K. Jeblick, B. Schachtner, J. Dexl, and others. ChatGPT makes medicine easy to swallow: an exploratory case study on simplified radiology reports. European Radiology 34(5), 2817-2825, 2023. https://doi.org/10.1007/s00330-023-10213-1
4. K. Singhal, S. Azizi, T. Tu, and others. Large language models encode clinical knowledge. Nature 620, 172-180, 2023. https://doi.org/10.1038/s41586-023-06291-2
5. P. Hager, F. Jungmann, R. Holland, and others. Evaluation and mitigation of the limitations of large language models in clinical decision-making. Nature Medicine 30(9), 2613-2622, 2024. https://doi.org/10.1038/s41591-024-03097-1
6. A. Pal, L. K. Umapathi, M. Sankarasubbu. Med-HALT: Medical Domain Hallucination Test for Large Language Models. 2023. https://arxiv.org/abs/2307.15343
7. Z. Ji, N. Lee, R. Frieske, and others. Survey of Hallucination in Natural Language Generation. ACM Computing Surveys, 2022. https://doi.org/10.1145/3571730
8. A. H. Liu, K. Khandelwal, S. Subramanian, and others. Ministral 3. 2026. https://arxiv.org/abs/2601.08584
