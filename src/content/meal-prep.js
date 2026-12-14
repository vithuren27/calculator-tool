import { UNITS } from '../web/calculators/meal-prep.js';
import { money } from '../web/lib/format.js';

export default {
  slug: 'meal-prep-cost-calculator',
  module: 'meal-prep',
  nav: 'Meal prep',
  category: 'Food and budget',
  appCategory: 'LifestyleApplication',
  h1: 'Meal Prep Cost Calculator',
  metaTitle: 'Meal Prep Cost Calculator: Cost per Serving and Savings',
  description: 'Work out the cost per serving of any meal-prep recipe from grocery prices, with automatic unit conversion, a weekly shopping list, and your savings versus eating out.',
  card: 'Cost per serving from your grocery prices, and what you save.',
  teaser: ({ result: r }) => `Example: ${money(r.perServing, { cents: true })} a serving, ${money(r.savingsMonthly)} saved a month`,
  intro: 'List what goes into one batch, the price and size of each package, and how much you use. Mix pounds and ounces, cups and tablespoons: the calculator converts them and shows the true cost per serving.',
  updated: '2026-12-14',
  related: ['freelance-tax-calculator', 'rent-vs-buy-calculator'],

  sections: ({ values: v, result: r }) => {
    const rice = v.ingredients.find((i) => i.name === 'Jasmine rice');
    const riceOz = Math.round(((rice.packSize * UNITS[rice.packUnit].f) / UNITS.oz.f) * 100) / 100;
    return [
      {
        id: 'how-to-use',
        heading: 'How to use this calculator',
        html: `<ol>
<li><strong>Add each ingredient</strong> in one batch of your recipe: what you paid for the package, how big the package is, and how much the recipe uses.</li>
<li><strong>Pick units for both.</strong> They can differ (a 2 lb bag and 14 oz used) as long as both are weights, both are volumes, or both are counts.</li>
<li><strong>Enter servings and batches.</strong> How many portions a batch makes and how many batches you cook each week.</li>
<li><strong>Enter the meal you’re replacing</strong>, such as a ${money(v.eatOut)} lunch near work, to see what you save.</li>
</ol>`,
      },
      {
        id: 'cost-per-serving',
        heading: 'How cost per serving is calculated',
        html: `<p>For each ingredient, the calculator works out what fraction of the package you use and charges that share of the price:</p>
<p class="formula">ingredient cost = package price × (amount used ÷ package size)</p>
<p>For example, the recipe above uses ${rice.used} oz of rice from a ${rice.packSize} lb bag. A ${rice.packSize} lb bag is ${riceOz} oz, so the rice costs ${money(rice.price, { cents: true })} × ${rice.used} ÷ ${riceOz} = <strong>${money((rice.price * rice.used) / riceOz, { cents: true })}</strong>.</p>
<p>Add up every ingredient to get the batch cost (${money(r.batchCost, { cents: true })} here), then divide by servings: ${money(r.batchCost, { cents: true })} ÷ ${v.servings} = <strong>${money(r.perServing, { cents: true })} per serving</strong>.</p>`,
      },
      {
        id: 'savings',
        heading: 'How much does meal prep save?',
        html: `<p>With the example recipe, ${r.servingsPerWeek} lunches cost ${money(r.weekly, { cents: true })} a week. Buying those same ${r.servingsPerWeek} lunches at ${money(v.eatOut)} each costs ${money(r.eatOutWeekly)}. That’s <strong>${money(r.savingsMonthly)} a month</strong>, or about ${money(r.savingsYearly)} a year.</p>
<p>The savings grow with every meal you replace. Prepping dinners as well as lunches, or cooking for two, can double them.</p>`,
      },
      {
        id: 'cut-costs',
        heading: 'Ways to lower your cost per serving',
        html: `<ul>
<li><strong>Look at the breakdown.</strong> Protein is usually the most expensive line. Swapping half the meat for beans, lentils or eggs cuts the cost sharply.</li>
<li><strong>Buy staples in bulk.</strong> Rice, oats, dried beans and pasta are much cheaper per ounce in larger bags, and they keep.</li>
<li><strong>Use frozen vegetables.</strong> They’re picked ripe, cost less than many fresh ones, and don’t spoil before you use them.</li>
<li><strong>Plan around sales.</strong> Build the week’s recipe around whatever protein is discounted.</li>
<li><strong>Cook recipes that share ingredients</strong>, so the rest of a package goes into next week’s batch instead of the bin.</li>
</ul>`,
      },
      {
        id: 'units',
        heading: 'Kitchen unit conversions',
        html: `<p>The calculator converts these automatically. Weight and volume can’t be mixed, because a cup of flour and a cup of rice weigh different amounts; weigh the ingredient or check the package for its weight per cup.</p>
<div class="scroll"><table class="data"><thead><tr><th>Unit</th><th>Equals</th></tr></thead><tbody>
<tr><td>1 pound (lb)</td><td>16 oz, or 453.6 g</td></tr>
<tr><td>1 ounce (oz)</td><td>28.35 g</td></tr>
<tr><td>1 kilogram (kg)</td><td>1,000 g, or 2.2 lb</td></tr>
<tr><td>1 cup</td><td>8 fl oz, 16 tbsp, or 236.6 ml</td></tr>
<tr><td>1 tablespoon (tbsp)</td><td>3 tsp, or 14.8 ml</td></tr>
<tr><td>1 liter</td><td>1,000 ml, or 33.8 fl oz</td></tr>
<tr><td>1 dozen</td><td>12 items</td></tr>
</tbody></table></div>`,
      },
    ];
  },

  faq: [
    {
      q: 'Is meal prepping actually cheaper than eating out?',
      a: 'Almost always. Home-cooked portions of simple meals often cost $3–6, while a lunch out commonly costs two to four times that. Use the calculator with your own recipe and local prices to see the real gap.',
    },
    {
      q: 'Why is my shopping list total higher than the batch cost?',
      a: 'Stores sell whole packages. If a recipe uses 2 tablespoons of a bottle of oil, the batch cost counts only those 2 tablespoons, but you pay for the whole bottle on your first trip. The rest carries over to future batches.',
    },
    {
      q: 'How long does meal prep last in the fridge?',
      a: 'Food-safety guidance for cooked leftovers is 3–4 days in the refrigerator. If you prep five days of meals, freeze the last two portions and move them to the fridge the night before.',
    },
    {
      q: 'Can I convert cups to ounces?',
      a: 'Cups convert to fluid ounces (1 cup = 8 fl oz), which measure volume. Converting cups to ounces of weight depends on the food, so the calculator keeps weight and volume separate. Many packages list a weight per cup in the nutrition panel.',
    },
    {
      q: 'Should I include spices and cooking oil?',
      a: 'Yes, if you want an exact figure. They add a few cents to a serving. Add a row for each and enter the amount used, such as 1 tsp from a 2 oz jar.',
    },
  ],
};
