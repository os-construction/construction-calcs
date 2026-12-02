// construction-calcs: small, dependency-free formulas contractors use every month.
// Conventions: money in dollars; rates and percentages as fractions (0.1 = 10%).
// Every function is pure. Nothing here is accounting, tax, legal or surety advice.

const num = (n, name) => {
  if (typeof n !== 'number' || !Number.isFinite(n)) throw new TypeError(`${name} must be a finite number`);
  return n;
};
const div = (a, b) => (b === 0 ? null : a / b);

// ---------------------------------------------------------------- markup and margin

/** Markup (on cost) to margin (on price). 0.25 markup → 0.2 margin. */
export function markupToMargin(markup) {
  num(markup, 'markup');
  return markup / (1 + markup);
}

/** Margin (on price) to markup (on cost). 0.2 margin → 0.25 markup. Margin must be below 1. */
export function marginToMarkup(margin) {
  num(margin, 'margin');
  if (margin >= 1) throw new RangeError('margin must be below 1 (100%)');
  return margin / (1 - margin);
}

/** Price from cost and markup on cost. */
export function priceFromMarkup(cost, markup) {
  return num(cost, 'cost') * (1 + num(markup, 'markup'));
}

/** Price from cost and target margin on price. */
export function priceFromMargin(cost, margin) {
  num(cost, 'cost'); num(margin, 'margin');
  if (margin >= 1) throw new RangeError('margin must be below 1 (100%)');
  return cost / (1 - margin);
}

// ---------------------------------------------------------------- retainage and pay applications

/**
 * One pay application period, G702-style.
 * @param {object} p
 * @param {number} p.completedToDate  work completed to date (all periods)
 * @param {number} [p.storedToDate=0] materials presently stored, not yet installed
 * @param {number} p.workRate         retainage rate on completed work (e.g. 0.1)
 * @param {number} [p.storedRate]     retainage rate on stored materials (defaults to workRate)
 * @param {number} [p.previousCertificates=0] total earned less retainage on prior pay applications
 */
export function payApplication({ completedToDate, storedToDate = 0, workRate, storedRate = workRate, previousCertificates = 0 }) {
  num(completedToDate, 'completedToDate'); num(storedToDate, 'storedToDate');
  num(workRate, 'workRate'); num(storedRate, 'storedRate'); num(previousCertificates, 'previousCertificates');
  const totalCompletedAndStored = completedToDate + storedToDate;
  const retainage = completedToDate * workRate + storedToDate * storedRate;
  const earnedLessRetainage = totalCompletedAndStored - retainage;
  return {
    totalCompletedAndStored,
    retainage,
    earnedLessRetainage,
    currentPaymentDue: earnedLessRetainage - previousCertificates,
  };
}

/** Retainage withheld on an amount at a rate. */
export function retainage(amount, rate) {
  return num(amount, 'amount') * num(rate, 'rate');
}

// ---------------------------------------------------------------- percentage of completion (WIP)

/** Cost-to-cost percent complete, clamped to 0..1. Returns null when estimated total cost is 0. */
export function percentCompleteCostToCost(costToDate, estimatedTotalCost) {
  num(costToDate, 'costToDate'); num(estimatedTotalCost, 'estimatedTotalCost');
  const p = div(costToDate, estimatedTotalCost);
  return p === null ? null : Math.min(1, Math.max(0, p));
}

/**
 * One job on a WIP schedule (cost-to-cost).
 * Over/(under) billing is positive when billed ahead of the work (a contract liability, "billings in excess
 * of costs and estimated earnings") and negative when the work is ahead of billing (a contract asset).
 * Billed to date is gross, including retainage withheld. A loss job recognizes the full projected loss now:
 * the part not yet booked through percent complete is returned as lossProvision.
 * @param {object} j
 * @param {number} j.contract            current contract value (original + approved changes)
 * @param {number} j.estimatedTotalCost  current estimate of total cost at completion
 * @param {number} j.costToDate
 * @param {number} j.billedToDate        gross, including retainage
 */
export function wipJob({ contract, estimatedTotalCost, costToDate, billedToDate }) {
  num(contract, 'contract'); num(estimatedTotalCost, 'estimatedTotalCost');
  num(costToDate, 'costToDate'); num(billedToDate, 'billedToDate');
  const pct = percentCompleteCostToCost(costToDate, estimatedTotalCost) ?? 0;
  const earnedRevenue = pct * contract;
  const projectedGrossProfit = contract - estimatedTotalCost;
  const grossProfitToDate = earnedRevenue - costToDate;
  const lossProvision = projectedGrossProfit < 0 ? (1 - pct) * -projectedGrossProfit : 0;
  return {
    percentComplete: pct,
    earnedRevenue,
    grossProfitToDate,
    projectedGrossProfit,
    projectedMargin: div(projectedGrossProfit, contract),
    overUnderBilling: billedToDate - earnedRevenue,
    costToComplete: Math.max(0, estimatedTotalCost - costToDate),
    backlog: contract - earnedRevenue,
    lossProvision,
  };
}

// ---------------------------------------------------------------- earned value and estimate at completion

/**
 * Earned value indices and the common estimate-at-completion methods.
 * @param {object} e
 * @param {number} e.bac  budget at completion
 * @param {number} e.ev   earned value (budgeted cost of work performed)
 * @param {number} e.ac   actual cost to date
 * @param {number} [e.pv] planned value (needed for SPI and the CPI×SPI method)
 * @param {number} [e.etc] a bottom-up estimate to complete, if you have one
 */
export function earnedValue({ bac, ev, ac, pv, etc }) {
  num(bac, 'bac'); num(ev, 'ev'); num(ac, 'ac');
  const cpi = div(ev, ac);
  const spi = pv === undefined ? null : div(ev, num(pv, 'pv'));
  return {
    cv: ev - ac,
    sv: pv === undefined ? null : ev - pv,
    cpi,
    spi,
    eac: {
      atCpi: cpi ? bac / cpi : null,                                   // current cost performance continues
      atBudgetRate: ac + (bac - ev),                                   // remaining work goes to budget
      cpiTimesSpi: cpi && spi ? ac + (bac - ev) / (cpi * spi) : null,  // cost and schedule both weigh on the rest
      bottomUp: etc === undefined ? null : ac + num(etc, 'etc'),
    },
    tcpi: div(bac - ev, bac - ac), // efficiency needed on remaining work to finish at budget
  };
}

// ---------------------------------------------------------------- surety

/**
 * Tiered bond premium, applied band by band like tax brackets. The schedule must be YOUR surety's:
 * this library ships no default rates.
 * @param {number} contractPrice
 * @param {{upTo: number|null, ratePerThousand: number}[]} tiers ascending; the last tier's upTo may be null
 * @param {number} [minimumPremium=0]
 */
export function bondPremium(contractPrice, tiers, minimumPremium = 0) {
  num(contractPrice, 'contractPrice');
  if (!Array.isArray(tiers) || tiers.length === 0) throw new TypeError('tiers: pass your surety\'s rate schedule');
  let remaining = contractPrice, floor = 0, premium = 0;
  const bands = [];
  for (const t of tiers) {
    if (remaining <= 0) break;
    const cap = t.upTo == null ? Infinity : num(t.upTo, 'upTo') - floor;
    const inBand = Math.min(remaining, cap);
    const p = (inBand / 1000) * num(t.ratePerThousand, 'ratePerThousand');
    bands.push({ from: floor, amount: inBand, ratePerThousand: t.ratePerThousand, premium: p });
    premium += p; remaining -= inBand; floor += inBand;
  }
  if (remaining > 0) throw new RangeError('contract price is above the last tier; leave the last upTo null');
  const total = Math.max(premium, minimumPremium);
  return { premium: total, effectiveRate: div(total, contractPrice), bands };
}

/**
 * Back-of-envelope aggregate bonding capacity: the lesser of adjusted working capital × a multiple and
 * adjusted net worth × a multiple. Sureties underwrite much more than this; multiples are yours to set
 * (published guidance commonly cites 10 to 20).
 */
export function bondingCapacity({ currentAssets, disallowedAssets = 0, currentLiabilities, netWorth, netWorthAdjustments = 0, wcMultiple, nwMultiple = wcMultiple, backlog = 0 }) {
  [currentAssets, disallowedAssets, currentLiabilities, netWorth, netWorthAdjustments, wcMultiple, nwMultiple, backlog]
    .forEach((v, i) => num(v, ['currentAssets', 'disallowedAssets', 'currentLiabilities', 'netWorth', 'netWorthAdjustments', 'wcMultiple', 'nwMultiple', 'backlog'][i]));
  const adjustedWorkingCapital = currentAssets - disallowedAssets - currentLiabilities;
  const adjustedNetWorth = netWorth - disallowedAssets + netWorthAdjustments;
  const aggregate = Math.max(0, Math.min(adjustedWorkingCapital * wcMultiple, adjustedNetWorth * nwMultiple));
  return { adjustedWorkingCapital, adjustedNetWorth, aggregate, roomForNewWork: Math.max(0, aggregate - backlog) };
}

// ---------------------------------------------------------------- labor burden

/** Employer tax on wages up to an annual wage base (e.g. FUTA, SUTA, Social Security). */
export function cappedTax(annualWages, rate, wageBase = Infinity) {
  return Math.min(num(annualWages, 'annualWages'), wageBase) * num(rate, 'rate');
}

/**
 * Fully burdened hourly rate: total annual employer cost divided by hours actually productive on jobs
 * (not hours paid). burdenPercent = burdenedRate / baseWage − 1.
 */
export function burdenedRate({ totalAnnualCost, productiveHours, baseWage }) {
  num(totalAnnualCost, 'totalAnnualCost'); num(productiveHours, 'productiveHours');
  const rate = div(totalAnnualCost, productiveHours);
  return { burdenedRate: rate, burdenPercent: rate !== null && baseWage ? rate / num(baseWage, 'baseWage') - 1 : null };
}
