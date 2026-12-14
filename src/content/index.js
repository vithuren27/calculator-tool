// The list of calculators. To add one:
//   1. write src/web/calculators/<module>.js  (fields, compute, render, summary)
//   2. write src/content/<module>.js          (slug, titles, sections, faq)
//   3. import it below
import freelanceTax from './freelance-tax.js';
import mealPrep from './meal-prep.js';
import rentVsBuy from './rent-vs-buy.js';

export const calculators = [rentVsBuy, freelanceTax, mealPrep];
