// US federal figures used by the freelance tax calculator.
// Update this file once a year when the IRS publishes the next inflation adjustments
// (usually October or November) and the SSA announces the next wage base (October).
//
// 2026: Rev. Proc. 2025-32 (includes One Big Beautiful Bill Act changes); SSA wage base $184,500.
// 2027: Rev. Proc. 2026-35 (released November 2026); SSA wage base $192,300.

export const RATES = [0.1, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37];

// Additional Medicare Tax thresholds are set by statute and not indexed for inflation.
export const ADDITIONAL_MEDICARE_THRESHOLD = { single: 200000, mfj: 250000, mfs: 125000, hoh: 200000 };

export const FILING_STATUSES = [
  { value: 'single', label: 'Single' },
  { value: 'mfj', label: 'Married filing jointly' },
  { value: 'mfs', label: 'Married filing separately' },
  { value: 'hoh', label: 'Head of household' },
];

/**
 * brackets: the top of each bracket for 10%, 12%, 22%, 24%, 32%, 35% (37% has no top).
 * qbi: section 199A threshold, phase-in range, and the minimum deduction for at least
 *      `minQbi` of qualified business income from an active business.
 */
export const TAX_YEARS = {
  2026: {
    standardDeduction: { single: 16100, mfj: 32200, mfs: 16100, hoh: 24150 },
    brackets: {
      single: [12400, 50400, 105700, 201775, 256225, 640600],
      mfj: [24800, 100800, 211400, 403550, 512450, 768700],
      mfs: [12400, 50400, 105700, 201775, 256225, 384350],
      hoh: [17700, 67450, 105700, 201750, 256200, 640600],
    },
    ssWageBase: 184500,
    qbi: {
      threshold: { single: 201750, mfj: 403500, mfs: 201775, hoh: 201750 },
      range: { single: 75000, mfj: 150000, mfs: 75000, hoh: 75000 },
      minDeduction: 400,
      minQbi: 1000,
    },
    dueDates: ['April 15, 2026', 'June 15, 2026', 'September 15, 2026', 'January 15, 2027'],
  },
  2027: {
    standardDeduction: { single: 16600, mfj: 33200, mfs: 16600, hoh: 24925 },
    brackets: {
      single: [12800, 52025, 109125, 208325, 264550, 661375],
      mfj: [25600, 104050, 218250, 416650, 529100, 793650],
      mfs: [12800, 52025, 109125, 208325, 264550, 396825],
      // Secondary sources disagree on the HoH 35% top ($661,350 vs $661,375); $661,350 follows the
      // pattern of HoH amounts rounding down to $50 (2026: 201,750 vs single 201,775). Confirm in Rev. Proc. 2026-35.
      hoh: [18250, 69650, 109100, 208300, 264550, 661350],
    },
    ssWageBase: 192300,
    qbi: {
      threshold: { single: 208300, mfj: 416600, mfs: 208325, hoh: 208300 },
      range: { single: 75000, mfj: 150000, mfs: 75000, hoh: 75000 },
      minDeduction: 415,
      minQbi: 1030,
    },
    // January 15, 2028 is a Saturday and January 17 is Martin Luther King Jr. Day.
    dueDates: ['April 15, 2027', 'June 15, 2027', 'September 15, 2027', 'January 18, 2028'],
  },
};

export const YEARS = Object.keys(TAX_YEARS).map(Number).sort();
export const LATEST_YEAR = YEARS[YEARS.length - 1];
