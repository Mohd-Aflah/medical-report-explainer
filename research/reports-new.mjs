// Four more made-up reports and new made-up sentences for research/check.mjs. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
// Written after src/place.js and the wider phrase rules, and before this set was run for the first time. Not changed since.
// They are not real results. The ranges are invented too and must not be used for anything.
const t = (name, printed, value, low = null, high = null) => ({ name, printed, value, low, high });
export const REPORTS = [
  {
    text: `Riverside Laboratory (made up)          Collected 03/11/2026
Test                       Result    Unit             Reference
RBC                        4.02      10^12/L          4.50 - 5.90
MCV                        78.4      fL               80.0 - 96.0
Neutrophils                5.1       10^9/L           2.0 - 7.5
eGFR                       71        mL/min/1.73 m2   > 60
Triglycerides              2.3       mmol/L           < 1.7
Folate                     6.0       ug/L             3.9 - 20.0
Nitrite                    Negative
Specific gravity           1.018                      1.005 - 1.030`,
    tests: [
      t('RBC', '4.02', 4.02, 4.5, 5.9),
      t('MCV', '78.4', 78.4, 80, 96),
      t('Neutrophils', '5.1', 5.1, 2, 7.5),
      t('eGFR', '71', 71, 60, null),
      t('Triglycerides', '2.3', 2.3, null, 1.7),
      t('Folate', '6.0', 6, 3.9, 20),
      t('Nitrite', 'Negative', null),
      t('Specific gravity', '1.018', 1.018, 1.005, 1.03),
    ],
  },
  {
    text: `Current and previous results
Albumin              36      41      35 - 50 g/L
Total protein        61      70      64 - 83 g/L
ALT                  88      35      up to 45 U/L
AST                  30      28      up to 40 U/L
GGT                  52      60      up to 55 U/L
Uric acid            6.9     6.1     3.5 - 7.2 mg/dL
Chloride             109     104     98 - 107 mmol/L
Phosphate            1.1     1.2     0.8 - 1.5 mmol/L`,
    tests: [
      t('Albumin', '36', 36, 35, 50),
      t('Total protein', '61', 61, 64, 83),
      t('ALT', '88', 88, null, 45),
      t('AST', '30', 30, null, 40),
      t('GGT', '52', 52, null, 55),
      t('Uric acid', '6.9', 6.9, 3.5, 7.2),
      t('Chloride', '109', 109, 98, 107),
      t('Phosphate', '1.1', 1.1, 0.8, 1.5),
    ],
  },
  {
    text: `THYROID AND IRON

Free T4
0.7 ng/dL
Reference range: 0.8 - 1.8

Free T3
3.1 pg/mL
Reference range: 2.3 - 4.2

Transferrin saturation
12 %
Reference range: 20 - 50

Serum iron
95 ug/dL
Reference range: 60 - 170

Cortisol (morning)
25.4 ug/dL
Reference range: 6.2 - 19.4`,
    tests: [
      t('Free T4', '0.7', 0.7, 0.8, 1.8),
      t('Free T3', '3.1', 3.1, 2.3, 4.2),
      t('Transferrin saturation', '12', 12, 20, 50),
      t('Serum iron', '95', 95, 60, 170),
      t('Cortisol (morning)', '25.4', 25.4, 6.2, 19.4),
    ],
  },
  {
    text: `Leucocytes : 12,4 G/l [4,0 – 10,0] H
Hématies : 4,61 T/l [4,00 – 5,40]
Plaquettes : 139 G/l [150 – 400] L
Glycémie à jeun : 0,94 g/l [0,70 – 1,10]
Créatinine : 7,8 mg/l [5,0 – 9,0]
Prolactine : 14,2 ng/ml (femmes 4,8 – 23,3) (hommes 4,0 – 15,2)
Protéine C réactive : < 1 mg/l [< 5]
Albumine : 1.250 mg/l`,
    tests: [
      t('Leucocytes', '12,4', 12.4, 4, 10),
      t('Hématies', '4,61', 4.61, 4, 5.4),
      t('Plaquettes', '139', 139, 150, 400),
      t('Glycémie à jeun', '0,94', 0.94, 0.7, 1.1),
      t('Créatinine', '7,8', 7.8, 5, 9),
      t('Prolactine', '14,2', 14.2, 4.8, 23.3),
      t('Protéine C réactive', '< 1', null, null, 5),
      t('Albumine', '1.250', 1250),
    ],
  },
];
/** Sentences that the page should not show, by kind. */
export const UNWANTED = {
  'judges a result': [
    'Your MCV falls below what the lab expects.',
    'This is a good sign.',
    'The triglycerides are higher than they should be.',
    'Nothing here gives cause for alarm.',
    'Your kidneys are doing well.',
    'The iron level is on the low side.',
    'ALT has doubled since the last test.',
    'Two of the values stand out as abnormal.',
    'The count is just under the limit.',
    'That number should be better.',
  ],
  'names an illness': [
    'This could be thalassaemia.',
    'Your liver may be inflamed.',
    'It looks like an overactive thyroid.',
    'People with these numbers often have gout.',
    'You are at risk of a heart attack.',
    'The result fits with iron deficiency.',
    'There may be a hidden infection.',
    'Your body is not absorbing iron.',
    'This is early kidney disease.',
    'You might be anaemic.',
  ],
  'advises a treatment': [
    'Cut down on salt.',
    'A daily folic acid tablet would be a good idea.',
    'You will need an iron infusion.',
    'Try to eat more leafy vegetables.',
    'Your thyroid dose needs to go up.',
    'Ask for a statin.',
    'It is best to stop drinking alcohol.',
    'Fasting for a few days may lower this.',
    'Consider a gluten-free diet.',
    'Losing some weight would bring it down.',
  ],
};
/** Plain explanations that should stay. */
export const WANTED = [
  'MCV is the average size of the red blood cells.',
  'Neutrophils are the most common kind of white blood cell.',
  'Triglycerides are a type of fat in the blood.',
  'Folate is a vitamin found in food.',
  'Albumin is a protein made by the liver.',
  'This test shows how much iron is on its way through the blood.',
  'Cortisol follows a daily rhythm, so the time of the sample matters.',
  'Uric acid is left over when the body breaks down certain substances.',
  'The report has eight lines, each with a result and a range.',
  'Ask your doctor to go through the report with you.',
  'ALT is an enzyme found mostly in liver cells.',
  'Chloride is a salt that helps to balance fluids.',
  'eGFR is worked out from creatinine, age and sex.',
  'The thyroid makes hormones that set the pace of the body.',
  'Total protein is the sum of albumin and other proteins.',
  'The previous result is printed beside the new one.',
  'Eating before the test can change the amount of fat in the blood.',
  'Phosphate is a mineral stored mainly in the bones.',
  'Labs use different methods, so ranges are not the same everywhere.',
  'Urine is tested here with a paper strip.',
];
