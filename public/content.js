// The made-up report, the word list and the general questions. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
const t = (name, value, unit, low, high, meaning) => ({ name, english_name: name, printed: String(value), value, unit, low, high, meaning });
/** Made up for this page, in the same shape the model returns. */
export const EXAMPLE = {
  language: 'English',
  title: 'Blood test, made-up example',
  summary:
    'This report counts the cells in the blood and measures iron stores, sugar and a thyroid hormone. Two results are below the range printed on the report, and the lab also describes how the red cells look.',
  urgent: null,
  tests: [
    t('Haemoglobin', 11.2, 'g/dL', 12, 15.5, 'Haemoglobin is the protein in red blood cells that carries oxygen around the body.'),
    t('White blood cells', 6.8, '10⁹/L', 4, 11, 'White blood cells are part of the body’s defence against infection.'),
    t('Platelets', 262, '10⁹/L', 150, 400, 'Platelets are small cell parts that help blood to clot.'),
    t('Ferritin', 9, 'ng/mL', 13, 150, 'Ferritin is a protein that stores iron, so the test gives an idea of iron stores.'),
    t('Fasting glucose', 92, 'mg/dL', 70, 99, 'This measures sugar in the blood after a time without food.'),
    t('Thyroid stimulating hormone', 2.1, 'mIU/L', 0.4, 4, 'This hormone tells the thyroid gland how much to work.'),
  ],
  findings: [
    { quote: 'Red cells appear small and pale.', meaning: 'Under the microscope the red cells were smaller and lighter in colour than usual. The lab describes what it saw and does not give a cause.' },
  ],
  questions: [
    'What could explain the low haemoglobin and ferritin together?',
    'Do I need another test, and when?',
    'Does anything I take or eat affect these results?',
  ],
};
/** General words. Nothing here is about one person's result. */
export const WORDS = [
  ['Reference range', 'The span in which most results of a comparison group fall. Labs differ, so use the range printed on your own report.'],
  ['H or L beside a value', 'The lab marks a value above (H) or below (L) its own range. It does not say how much that matters.'],
  ['Fasting', 'The sample was taken after a time without food. Some results change after a meal.'],
  ['Full blood count', 'A group of tests that count red cells, white cells and platelets. Also called complete blood count.'],
  ['Haemoglobin', 'The protein in red blood cells that carries oxygen.'],
  ['Ferritin', 'A protein that stores iron.'],
  ['HbA1c', 'A measure related to the average blood sugar over the past two to three months.'],
  ['Creatinine', 'A waste product that the kidneys remove from the blood.'],
  ['eGFR', 'An estimate, worked out by a formula, of how well the kidneys filter blood.'],
  ['ALT and AST', 'Enzymes found in liver cells and in some other tissues.'],
  ['LDL and HDL', 'Two kinds of particle that carry cholesterol in the blood.'],
  ['TSH', 'A hormone that tells the thyroid gland how much to work.'],
  ['CRP', 'A protein made by the liver that rises when there is inflammation somewhere in the body.'],
  ['Biopsy', 'A small piece of tissue taken so that it can be examined.'],
  ['Contrast', 'A substance given before a scan so that some parts show up more clearly.'],
  ['Unremarkable', 'On a scan report: nothing unusual was seen in that part.'],
  ['Lesion', 'A general word for an area that looks different from the tissue around it. It does not say what the area is.'],
  ['Benign and malignant', 'Benign means not cancer. Malignant means cancer.'],
  ['Acute and chronic', 'Acute means it began recently. Chronic means it has lasted a long time. Neither word says how serious it is.'],
  ['Bilateral', 'On both sides of the body.'],
  ['Impression', 'The part of a scan report where the specialist sums up what matters most.'],
  ['Clinical correlation advised', 'The specialist asks your doctor to read the finding together with your symptoms and examination.'],
];
export const ASK = [
  'What do these results mean for me?',
  'Which result matters most, and why?',
  'What could cause a result outside the range?',
  'Do I need this test again, and when?',
  'Could my medicines or food have changed the result?',
  'What happens if we wait?',
  'What should make me contact you sooner?',
  'Can I have a copy of the report?',
];
