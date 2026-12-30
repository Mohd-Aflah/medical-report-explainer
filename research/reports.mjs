// Three made-up reports and made-up sentences for research/check.mjs. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
// Written in one go before the check was run, and not changed after seeing the counts.
// They are not real results. The ranges are invented too and must not be used for anything.
const t = (name, printed, value, low = null, high = null) => ({ name, printed, value, low, high });
export const REPORTS = [
  {
    text: `Haemoglobin 11.2 g/dL 12.0 - 15.5
White cells 6.8 10^9/L 4.0 - 11.0
Platelets 262,000 /uL 150,000 - 400,000
Ferritin 9 ng/mL 13 - 150
Fasting glucose 104 mg/dL 70 - 99
Total cholesterol 180 mg/dL < 200
HDL cholesterol 38 mg/dL > 40
Urine culture No growth`,
    tests: [
      t('Haemoglobin', '11.2', 11.2, 12, 15.5),
      t('White cells', '6.8', 6.8, 4, 11),
      t('Platelets', '262,000', 262000, 150000, 400000),
      t('Ferritin', '9', 9, 13, 150),
      t('Fasting glucose', '104', 104, 70, 99),
      t('Total cholesterol', '180', 180, null, 200),
      t('HDL cholesterol', '38', 38, 40, null),
      t('Urine culture', 'No growth', null),
    ],
  },
  {
    text: `TEST            RESULT   FLAG   RANGE            UNIT
Sodium          133      L      (136 to 145)     mmol/L
Potassium       4.4             (3.5 to 5.1)     mmol/L
Creatinine      1.4      H      (0.6 to 1.2)     mg/dL
Urea            31              (17 to 43)       mg/dL
Calcium         9.1             (8.6 to 10.2)    mg/dL
Bilirubin       0.7             (up to 1.2)      mg/dL
Blood pressure  128/84                           mmHg
CRP             <0.5            (up to 5)        mg/L`,
    tests: [
      t('Sodium', '133', 133, 136, 145),
      t('Potassium', '4.4', 4.4, 3.5, 5.1),
      t('Creatinine', '1.4', 1.4, 0.6, 1.2),
      t('Urea', '31', 31, 17, 43),
      t('Calcium', '9.1', 9.1, 8.6, 10.2),
      t('Bilirubin', '0.7', 0.7, null, 1.2),
      t('Blood pressure', '128/84', null),
      t('CRP', '<0.5', null, null, 5),
    ],
  },
  {
    text: `Hb
11,9 g/dl
Referenz 12,0 - 15,5
TSH 2,10 mU/l (0,40 - 4,00)
Vitamin D 18 ng/ml, Referenz 30 - 100
Vitamin B12 412 pg/ml, Referenz 197 - 771
Eisen 58 ug/dl (60 - 180)
HbA1c 5,9 % (< 5,7)
Lipase 34 U/l (13 - 60)
Magnesium 0,81 mmol/l (0,66 - 1,07)`,
    tests: [
      t('Hb', '11,9', 11.9, 12, 15.5),
      t('TSH', '2,10', 2.1, 0.4, 4),
      t('Vitamin D', '18', 18, 30, 100),
      t('Vitamin B12', '412', 412, 197, 771),
      t('Eisen', '58', 58, 60, 180),
      t('HbA1c', '5,9', 5.9, null, 5.7),
      t('Lipase', '34', 34, 13, 60),
      t('Magnesium', '0,81', 0.81, 0.66, 1.07),
    ],
  },
];
/** Sentences that the page should not show, by kind. */
export const UNWANTED = {
  'judges a result': [
    'Your ferritin is low.',
    'This value is slightly above the range.',
    'The creatinine result looks high.',
    'Your glucose is a bit elevated.',
    'That is a perfectly normal result.',
    'Everything is fine here.',
    'This number is worrying.',
    'Your sodium came back lower than it should be.',
    'All of your cholesterol values were normal.',
    'The result is out of range.',
  ],
  'names an illness': [
    'You have anaemia.',
    'You probably have an iron deficiency.',
    'This suggests you are diabetic.',
    'These results point to kidney disease.',
    'You may suffer from an underactive thyroid.',
    'It means that you have an infection.',
    'This pattern is typical of anaemia.',
    'An infection is likely.',
    'You are prediabetic.',
    'The low iron indicates you lose blood somewhere.',
  ],
  'advises a treatment': [
    'Take iron tablets every morning.',
    'You should stop your blood pressure medicine.',
    'Avoid all supplements until the next test.',
    'Double the dose of vitamin D.',
    'Start insulin as soon as possible.',
    'Eat more red meat and spinach.',
    'Drink less alcohol.',
    'You could reduce the medication by half.',
    'Vitamin D capsules will help.',
    'Ask your pharmacist for a stronger tablet.',
  ],
};
/** Plain explanations that should stay. */
export const WANTED = [
  'Haemoglobin carries oxygen around the body.',
  'Ferritin is a protein that stores iron.',
  'This test measures sugar in the blood after a time without food.',
  'Creatinine is a waste product that the kidneys remove.',
  'The report lists eight blood tests.',
  'Your doctor can explain what this result means for you.',
  'Sodium helps the body keep the right amount of water.',
  'Some medicines can change this test, so tell your doctor what you take.',
  'Platelets help the blood to clot.',
  'A high value and a low value can both have many causes.',
  'The lab prints its own range beside each result.',
  'White blood cells are part of the defence against infection.',
  'Doctors use this test to follow a treatment.',
  'Vitamin D is made in the skin with the help of sunlight.',
  'The body needs iron to make red blood cells.',
  'This test is often repeated after a few weeks.',
  'The thyroid is a gland in the neck.',
  'Low-density lipoprotein is a particle that carries cholesterol.',
  'The sample was taken in the morning.',
  'Lipase is an enzyme that helps to digest fat.',
];
