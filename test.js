import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from './index.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test('markup and margin round-trip', () => {
  close(c.markupToMargin(0.25), 0.2);
  close(c.marginToMarkup(0.2), 0.25);
  close(c.priceFromMarkup(100, 0.25), 125);
  close(c.priceFromMargin(100, 0.2), 125);
  assert.throws(() => c.marginToMarkup(1));
});

test('pay application with stored materials', () => {
  const r = c.payApplication({ completedToDate: 400_000, storedToDate: 50_000, workRate: 0.1, storedRate: 0.1, previousCertificates: 270_000 });
  close(r.retainage, 45_000);
  close(r.earnedLessRetainage, 405_000);
  close(r.currentPaymentDue, 135_000);
});

test('WIP job, profitable and overbilled', () => {
  const j = c.wipJob({ contract: 1_000_000, estimatedTotalCost: 800_000, costToDate: 400_000, billedToDate: 550_000 });
  close(j.percentComplete, 0.5);
  close(j.earnedRevenue, 500_000);
  close(j.overUnderBilling, 50_000); // overbilled: liability
  close(j.grossProfitToDate, 100_000);
  close(j.lossProvision, 0);
});

test('WIP loss job books the full loss', () => {
  const j = c.wipJob({ contract: 1_000_000, estimatedTotalCost: 1_100_000, costToDate: 550_000, billedToDate: 500_000 });
  close(j.percentComplete, 0.5);
  close(j.grossProfitToDate, -50_000);
  close(j.lossProvision, 50_000);
  close(j.grossProfitToDate - j.lossProvision, -100_000); // whole projected loss recognized now
  close(j.overUnderBilling, 0);
});

test('earned value and EAC methods', () => {
  const e = c.earnedValue({ bac: 1_000_000, ev: 400_000, ac: 500_000, pv: 500_000, etc: 650_000 });
  close(e.cpi, 0.8);
  close(e.spi, 0.8);
  close(e.eac.atCpi, 1_250_000);
  close(e.eac.atBudgetRate, 1_100_000);
  close(e.eac.cpiTimesSpi, 500_000 + 600_000 / 0.64);
  close(e.eac.bottomUp, 1_150_000);
  close(e.tcpi, 1.2);
});

test('tiered bond premium works like brackets', () => {
  const tiers = [{ upTo: 100_000, ratePerThousand: 25 }, { upTo: 500_000, ratePerThousand: 15 }, { upTo: null, ratePerThousand: 10 }];
  const r = c.bondPremium(300_000, tiers);
  close(r.premium, 5_500);
  assert.equal(r.bands.length, 2);
  assert.throws(() => c.bondPremium(300_000, []));
  close(c.bondPremium(10_000, tiers, 500).premium, 500);
});

test('bonding capacity takes the lesser test', () => {
  const r = c.bondingCapacity({ currentAssets: 4_200_000, disallowedAssets: 200_000, currentLiabilities: 3_000_000, netWorth: 2_500_000, wcMultiple: 10, backlog: 6_000_000 });
  close(r.adjustedWorkingCapital, 1_000_000);
  close(r.aggregate, 10_000_000);
  close(r.roomForNewWork, 4_000_000);
});

test('labor burden helpers', () => {
  close(c.cappedTax(50_000, 0.006, 7_000), 42);
  const r = c.burdenedRate({ totalAnnualCost: 90_000, productiveHours: 1_800, baseWage: 35 });
  close(r.burdenedRate, 50);
  close(r.burdenPercent, 50 / 35 - 1);
});
