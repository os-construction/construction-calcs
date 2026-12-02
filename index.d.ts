// Type declarations for construction-calcs.
// Conventions: money in dollars; rates and percentages as fractions (0.1 = 10%).
// Every function throws a TypeError when a numeric input is not a finite number.

// ---------------------------------------------------------------- markup and margin

/** Markup (on cost) to margin (on price). 0.25 markup -> 0.2 margin. */
export function markupToMargin(markup: number): number;

/**
 * Margin (on price) to markup (on cost). 0.2 margin -> 0.25 markup.
 * @throws {RangeError} when margin is 1 (100%) or more.
 */
export function marginToMarkup(margin: number): number;

/** Price from cost and markup on cost. */
export function priceFromMarkup(cost: number, markup: number): number;

/**
 * Price from cost and target margin on price.
 * @throws {RangeError} when margin is 1 (100%) or more.
 */
export function priceFromMargin(cost: number, margin: number): number;

// ---------------------------------------------------------------- retainage and pay applications

export interface PayApplicationInput {
  /** Work completed to date (all periods). */
  completedToDate: number;
  /** Materials presently stored, not yet installed. Default 0. */
  storedToDate?: number;
  /** Retainage rate on completed work, e.g. 0.1. */
  workRate: number;
  /** Retainage rate on stored materials. Defaults to workRate. */
  storedRate?: number;
  /** Total earned less retainage on prior pay applications. Default 0. */
  previousCertificates?: number;
}

export interface PayApplicationResult {
  totalCompletedAndStored: number;
  retainage: number;
  earnedLessRetainage: number;
  currentPaymentDue: number;
}

/** One pay application period, G702-style. */
export function payApplication(p: PayApplicationInput): PayApplicationResult;

/** Retainage withheld on an amount at a rate. */
export function retainage(amount: number, rate: number): number;

// ---------------------------------------------------------------- percentage of completion (WIP)

/** Cost-to-cost percent complete, clamped to 0..1. Returns null when estimated total cost is 0. */
export function percentCompleteCostToCost(costToDate: number, estimatedTotalCost: number): number | null;

export interface WipJobInput {
  /** Current contract value (original + approved changes). */
  contract: number;
  /** Current estimate of total cost at completion. */
  estimatedTotalCost: number;
  costToDate: number;
  /** Gross, including retainage. */
  billedToDate: number;
}

export interface WipJobResult {
  /** 0..1; 0 when estimated total cost is 0. */
  percentComplete: number;
  earnedRevenue: number;
  grossProfitToDate: number;
  projectedGrossProfit: number;
  /** null when contract is 0. */
  projectedMargin: number | null;
  /** Positive = overbilled (contract liability); negative = underbilled (contract asset). */
  overUnderBilling: number;
  costToComplete: number;
  backlog: number;
  /** Part of a projected loss not yet booked through percent complete; 0 on profitable jobs. */
  lossProvision: number;
}

/** One job on a WIP schedule (cost-to-cost). */
export function wipJob(j: WipJobInput): WipJobResult;

// ---------------------------------------------------------------- earned value and estimate at completion

export interface EarnedValueInput {
  /** Budget at completion. */
  bac: number;
  /** Earned value (budgeted cost of work performed). */
  ev: number;
  /** Actual cost to date. */
  ac: number;
  /** Planned value (needed for SV, SPI and the CPI x SPI method). */
  pv?: number;
  /** A bottom-up estimate to complete, if you have one. */
  etc?: number;
}

export interface EarnedValueResult {
  /** Cost variance, ev - ac. */
  cv: number;
  /** Schedule variance, ev - pv; null without pv. */
  sv: number | null;
  /** Cost performance index; null when ac is 0. */
  cpi: number | null;
  /** Schedule performance index; null without pv or when pv is 0. */
  spi: number | null;
  eac: {
    /** bac / cpi; null when cpi is null or 0. */
    atCpi: number | null;
    /** ac + (bac - ev). */
    atBudgetRate: number;
    /** ac + (bac - ev) / (cpi x spi); null when either index is null or 0. */
    cpiTimesSpi: number | null;
    /** ac + etc; null without etc. */
    bottomUp: number | null;
  };
  /** To-complete performance index, (bac - ev) / (bac - ac); null when bac equals ac. */
  tcpi: number | null;
}

/** Earned value indices and the common estimate-at-completion methods. */
export function earnedValue(e: EarnedValueInput): EarnedValueResult;

// ---------------------------------------------------------------- surety

export interface BondTier {
  /** Upper bound of the band in dollars; null (or omitted) on the last tier means no limit. */
  upTo?: number | null;
  ratePerThousand: number;
}

export interface BondBand {
  from: number;
  amount: number;
  ratePerThousand: number;
  premium: number;
}

export interface BondPremiumResult {
  /** Total premium, at least minimumPremium. */
  premium: number;
  /** premium / contractPrice; null when contractPrice is 0. */
  effectiveRate: number | null;
  bands: BondBand[];
}

/**
 * Tiered bond premium, applied band by band like tax brackets. The schedule must be your surety's:
 * this library ships no default rates.
 * @param tiers ascending; the last tier's upTo may be null.
 * @throws {TypeError} when tiers is not a non-empty array.
 * @throws {RangeError} when contractPrice is above the last tier.
 */
export function bondPremium(contractPrice: number, tiers: BondTier[], minimumPremium?: number): BondPremiumResult;

export interface BondingCapacityInput {
  currentAssets: number;
  /** Default 0. */
  disallowedAssets?: number;
  currentLiabilities: number;
  netWorth: number;
  /** Default 0. */
  netWorthAdjustments?: number;
  /** Working capital multiple (published guidance commonly cites 10 to 20). */
  wcMultiple: number;
  /** Net worth multiple. Defaults to wcMultiple. */
  nwMultiple?: number;
  /** Default 0. */
  backlog?: number;
}

export interface BondingCapacityResult {
  adjustedWorkingCapital: number;
  adjustedNetWorth: number;
  aggregate: number;
  roomForNewWork: number;
}

/**
 * Back-of-envelope aggregate bonding capacity: the lesser of adjusted working capital x a multiple and
 * adjusted net worth x a multiple.
 */
export function bondingCapacity(input: BondingCapacityInput): BondingCapacityResult;

// ---------------------------------------------------------------- labor burden

/** Employer tax on wages up to an annual wage base (e.g. FUTA, SUTA, Social Security). wageBase defaults to Infinity. */
export function cappedTax(annualWages: number, rate: number, wageBase?: number): number;

export interface BurdenedRateInput {
  totalAnnualCost: number;
  /** Hours actually productive on jobs (not hours paid). */
  productiveHours: number;
  /** Needed for burdenPercent. */
  baseWage?: number;
}

export interface BurdenedRateResult {
  /** totalAnnualCost / productiveHours; null when productiveHours is 0. */
  burdenedRate: number | null;
  /** burdenedRate / baseWage - 1; null without a non-zero baseWage. */
  burdenPercent: number | null;
}

/** Fully burdened hourly rate: total annual employer cost divided by productive hours. */
export function burdenedRate(input: BurdenedRateInput): BurdenedRateResult;
