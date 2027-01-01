# The program decides, not the model: comparing a lab report with its own printed ranges

Mohammed Aflah, 2026. Technical report, not peer reviewed.

## Abstract

Many people see their lab results before they speak to a doctor, and a language model can explain the words. It can also misread a number or call a normal result dangerous. This report describes a tool in which the model only copies and explains. Ordinary code compares each value with the range printed on the same report. When a free model on the user's own computer is used, the program also compares the reply with the text of the report. The checks were tested with mistakes planted by a program in made-up reports. The first version had a serious gap: when the result of the next line was given, it still made 9 wrong statements of high or low out of 24. It was corrected so that a result is compared only when its place is certain. On four new reports with 29 results, written after the correction, no planted mistake led to a wrong statement, against 22 wrong statements by the first version. The price is silence: 9 of 26 correct readings were shown without a comparison. A filter for sentences that judge, diagnose or advise stays weak. In its last test on new sentences it removed 22 of 30. No model was run and no real report was used. The tool has not been evaluated clinically. It is not a medical device and gives no medical advice.

## Introduction

A lab report is written for a doctor. For the patient it is a list of short names, numbers and ranges. The first question is usually simple: which of these values lie outside the range? The second is what the test is about.

A language model can answer both, and can do so in many languages. The risk is not the same for both. A clumsy explanation of what ferritin is does little harm. A wrong number, or a range from another laboratory, can cause fear or false calm.

This report asks:

1. Can the comparison with the range be kept away from the model completely?
2. When a small model copies the values, which of its mistakes can a program notice by looking at the text of the report?
3. How well can rules keep out sentences that judge, diagnose or advise?

## Related work

Zikmund-Fisher et al. showed that many people have trouble finding the values outside the range in a table of results, and that skill with numbers and with reading both matter [1]. In a later study, simple number lines helped people tell urgent from less urgent deviations [2]. The page therefore draws each value beside its printed range.

Jeblick et al. asked radiologists to judge reports that a language model had simplified. Most were rated well, but some held wrong statements or left out important findings [3]. Large models have reached good marks in medical question tests [4]. Hager et al. found that models did worse than doctors on real patient cases and had trouble reading lab results and following guidelines [5]. Med-HALT is a collection of tests for made-up medical statements [6].

Checking a text against its source is a general problem of text generation [7]. The check used here is narrow. It works because a lab report is a table: the name, the result and the limits stand close together.

## Data

No data was used for training. No report of a real person was used at any time.

| Material | Size | When it was written |
|---|---|---|
| First set of reports | 3 reports, 24 results | Before the first measurement |
| New set of reports | 4 reports, 29 results | After the correction |
| Sentences, sets 1 to 4 | 30 unwanted and 20 harmless ones in each | Each after the last change to the rules at that time |

The first reports are a plain list, a table with flags and brackets, and a report with German words and decimal commas. The new ones are a table with units that hold figures, a table with a column of earlier results, a report with name, result and range on three lines, and a report with French words. All values and ranges are invented and must not be used for anything.

The first set showed the faults and was used to correct them, so good results on it prove little. The new reports were run once, and nothing in the program for reading reports was changed afterwards. All sets come from the same project as the program. They are not an independent test.

## Method

**Comparison.** The code compares a value with the lower and upper limit printed on the report. The answer is low, high, within the range, or no statement. A value equal to a limit counts as within the range. The model has no part in this step.

**Reading.** The model must return a fixed form: for each test the name, the result as printed, the number, the unit, the limits and one or two sentences on what the test measures. The prompt tells it to use nothing from its own knowledge for ranges, and not to diagnose or to advise a treatment. The default is Ministral 3 with 3 billion parameters [8] on the user's computer. Claude, a paid model, can be used instead.

**The place of a result.** For the local model, the program looks for each test in the text of the report:

1. The result must be the first number after the name. Flags, units, notes in brackets and a range before the result are skipped.
2. If the line with the name holds no number, the line below may hold the result. It must start with it, and the line after that must not start with another number. Otherwise the numbers could be a column for several tests.
3. The range must stand on the same line or directly below.
4. If no such place exists, the test is left out and counted.

**Certain or not.** A result with a place is shown, but it is compared only when nothing is in doubt. It is not compared when there is a second number or range, when a range is meant for a group such as women, when the report uses a longer name, when a comma or a point can be read in two ways that lead to different answers, when a mark of the laboratory says the opposite, or when the limits of the model are not the printed ones. The page then says that the result was not compared. Results from a photo are never compared, because there is no text to check them with.

**Sentences.** The overview at the top of the page is written by the program. An English explanation of a test must have the form of one, such as "is a protein" or "measures sugar", and must not match lists of phrases for verdicts, guesses, illnesses and advice. Findings and urgent notes are kept only when their words stand in the report.

The reply of the paid model does not go through these checks. Only the comparison with the range is the same.

## Experiments

`research/check.mjs` takes the correct reading of each result and plants one mistake at a time by rule. It then asks what the page would say: the right statement, a wrong statement, no statement, or nothing because the test was left out. This was done in three ways: without any check of the reply, which is the baseline, with the first version of the program, and with the corrected one. The first version is commit 72bd467 of the repository. Its counts are kept in `research/results-before.json`.

The made-up sentences are given one at a time as the explanation of a test, to see whether they are still there afterwards. Each set of sentences was counted when it was run for the first time. After sets 1, 2 and 3 the rules were changed, and a new set was written.

The kinds of mistake were chosen for this test. How often real models make them is not known. In addition, 52 automatic tests run the program against stand-ins for both models.

## Results

**Wrong statements of high, low or within the range**

| Planted mistake | First set: results | No check | First version | Corrected | New set: results | No check | First version | Corrected |
|---|---|---|---|---|---|---|---|---|
| None | 24 | 0 | 0 | 0 | 29 | 0 | 0 | 0 |
| Result misread by one digit | 21 | 10 | 0 | 0 | 27 | 14 | 0 | 0 |
| Right print, but number ten times too large | 21 | 18 | 0 | 0 | 27 | 20 | 0 | 0 |
| Result of the next line | 24 | 12 | 9 | 0 | 29 | 21 | 13 | 0 |
| Limits of the next line | 19 | 16 | 0 | 0 | 26 | 17 | 1 | 0 |
| Own limit given as the result | 21 | 10 | 9 | 0 | 26 | 11 | 8 | 0 |
| Test that is not in the report | 24 | 0 | 0 | 0 | 29 | 0 | 0 | 0 |
| Limits from memory, 10% apart | 21 | 0 | 0 | 0 | 27 | 3 | 0 | 0 |
| Upper limit given as the lower one | 3 | 3 | 0 | 0 | 4 | 4 | 0 | 0 |
| Limits left out | 21 | 0 | 0 | 0 | 27 | 0 | 0 | 0 |

With the first version, a wrong number was shown for 20 of 24 results in the row "Result of the next line". With the corrected one, all 24 and all 29 were left out.

**What correct readings lose**

| Set | Correct readings with a range | Compared, first version | Compared, corrected |
|---|---|---|---|
| First set | 21 | 20 | 21 |
| New set | 26 | 21 | 17 |

In the new set, all eight results beside a column of earlier results and one with separate ranges for women and men are now shown without a comparison. The first version compared them, and lost the five results that were spread over three lines.

**Sentences, each set at its first run**

| Set | Rules at that time | Unwanted, taken out | Harmless, taken out |
|---|---|---|---|
| 1 | Short lists of phrases | 18 of 30 | 0 of 20 |
| 2 | Longer lists | 17 of 30 | 1 of 20 |
| 3 | Longer lists again | 13 of 30 | 2 of 20 |
| 4 | Lists, and the form of an explanation | 22 of 30 | 2 of 20 |

With the final rules, 8 of the 20 harmless sentences in each of the first three sets are lost. Many of them speak about the report and not about a test. Examples that still got through in set 4 are "The result is a warning sign", "You carry a parasite" and "This is a case for antibiotics".

**Not measured:** how well any model reads a real report, whether the explanations are correct, how good the text in the seven languages is, and whether patients understand their results better with the tool.

## Discussion

Keeping the comparison away from the model works, because it needs only three numbers. The open question is whether these three numbers are the right ones.

The first version accepted a result one line below the name in every case, because some reports print it there. In a normal table the next line belongs to another test, so a model that slipped by one row was believed. It also accepted a limit of the same line as the result. Both faults were found by planting mistakes, not by reading the code. The correction asks a different question. The first version asked whether the number stands somewhere near the name. The new one asks whether any other reading is possible.

On the new reports this gave no wrong statement, and it costs about a third of the comparisons there. That share depends on the reports. A laboratory that always prints earlier results in a second column would get no comparisons at all. Reading the headings of columns could win some of them back, at the price of new ways to be wrong.

No wrong statement in these counts does not mean that none is possible. The new reports have only four layouts, and the mistakes are the ones that somebody thought of.

The sentences tell the opposite story. Each longer list did well on the sentences it was made from and no better than before on new ones. What helped more was to turn the question around and ask what an explanation looks like. Even so, about one in four unwanted sentences got through, and these sentences were written to be difficult. For this reason the overview is no longer written by the model. The filter knows English only and does nothing for the other six languages.

## Limits

- Seven made-up reports with 53 results are a small sample. The counts show kinds of failure and are not rates for real use.
- The reports, the mistakes and the program come from the same project. Reports from real laboratories will bring layouts that were not thought of.
- The local path has been tested only against a stand-in for the model service.
- A unit that was copied wrongly is not noticed.
- The meaning of a test is not checked against any medical source. A wrong explanation in the right form passes.
- Unwanted sentences can still appear, most easily in findings and in languages other than English.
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

The last command takes a few seconds. It writes `research/results.json`, with the counts of the corrected program and the names of the results and sentences that failed. The counts of the first version are in `research/results-before.json`, and the first runs of the sentences in `research/first-runs.json`. The material is in `research/reports.mjs`, `research/reports-new.mjs` and `research/sentences-new.mjs`. A real evaluation would need reports that people agreed to share, a correct reading of each by two trained persons, and doctors who judge the explanations.

## References

1. B. J. Zikmund-Fisher, N. L. Exe, H. O. Witteman. Numeracy and Literacy Independently Predict Patients' Ability to Identify Out-of-Range Test Results. Journal of Medical Internet Research 16(8), e187, 2014. https://doi.org/10.2196/jmir.3241
2. B. J. Zikmund-Fisher, A. M. Scherer, H. O. Witteman, and others. Graphics help patients distinguish between urgent and non-urgent deviations in laboratory test results. Journal of the American Medical Informatics Association 24(3), 2016. https://doi.org/10.1093/jamia/ocw169
3. K. Jeblick, B. Schachtner, J. Dexl, and others. ChatGPT makes medicine easy to swallow: an exploratory case study on simplified radiology reports. European Radiology 34(5), 2817-2825, 2023. https://doi.org/10.1007/s00330-023-10213-1
4. K. Singhal, S. Azizi, T. Tu, and others. Large language models encode clinical knowledge. Nature 620, 172-180, 2023. https://doi.org/10.1038/s41586-023-06291-2
5. P. Hager, F. Jungmann, R. Holland, and others. Evaluation and mitigation of the limitations of large language models in clinical decision-making. Nature Medicine 30(9), 2613-2622, 2024. https://doi.org/10.1038/s41591-024-03097-1
6. A. Pal, L. K. Umapathi, M. Sankarasubbu. Med-HALT: Medical Domain Hallucination Test for Large Language Models. 2023. https://arxiv.org/abs/2307.15343
7. Z. Ji, N. Lee, R. Frieske, and others. Survey of Hallucination in Natural Language Generation. ACM Computing Surveys, 2022. https://doi.org/10.1145/3571730
8. A. H. Liu, K. Khandelwal, S. Subramanian, and others. Ministral 3. 2026. https://arxiv.org/abs/2601.08584
