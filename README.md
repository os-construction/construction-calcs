# construction-calcs

Small, dependency-free JavaScript formulas that contractors, controllers and construction software builders use every month. Each one has tests. Rates are fractions (`0.1` = 10%), money is in dollars.

Each function matches a free calculator on [os.construction](https://os.construction/resources/calculators), where you can try it with your own numbers first.

| Function | What it does | Try it |
| --- | --- | --- |
| `markupToMargin`, `marginToMarkup`, `priceFromMarkup`, `priceFromMargin` | Markup on cost vs margin on price | [Markup vs margin](https://os.construction/resources/calculators/markup-margin) |
| `payApplication`, `retainage` | G702-style period: retainage on work and stored materials, current payment due | [Retainage](https://os.construction/resources/calculators/retainage), [Pay app builder](https://os.construction/resources/pay-app) |
| `percentCompleteCostToCost`, `wipJob` | Percentage of completion, earned revenue, over/under billing, loss provision | [WIP calculator](https://os.construction/resources/calculators/wip), [WIP schedule](https://os.construction/resources/wip-report) |
| `earnedValue` | CV, SV, CPI, SPI, TCPI and four EAC methods | [Earned value](https://os.construction/resources/calculators/earned-value), [EAC](https://os.construction/resources/calculators/eac) |
| `bondPremium` | Tiered premium from **your surety's** rate schedule (no default rates) | [Bond premium](https://os.construction/resources/calculators/bond-premium) |
| `bondingCapacity` | Lesser of adjusted working capital and net worth × your multiples | [Bonding capacity](https://os.construction/resources/calculators/bonding-capacity) |
| `cappedTax`, `burdenedRate` | Payroll tax with a wage base; fully burdened rate per productive hour | [Labor burden](https://os.construction/resources/calculators/labor-burden) |

## Use

```js
import { wipJob, bondPremium } from 'construction-calcs';

wipJob({ contract: 1_000_000, estimatedTotalCost: 800_000, costToDate: 400_000, billedToDate: 550_000 });
// { percentComplete: 0.5, earnedRevenue: 500000, overUnderBilling: 50000 (overbilled), ... }

bondPremium(300_000, [
  { upTo: 100_000, ratePerThousand: 25 },
  { upTo: 500_000, ratePerThousand: 15 },
  { upTo: null, ratePerThousand: 10 },
]); // premium 5500. The rates above are an example only. Use your surety's schedule.
```

Install: `npm install construction-calcs` (Node 18+, ES modules, TypeScript types included). Run the tests from a clone: `npm test`.

## Conventions

- **Over/(under) billing** is positive when billed ahead of the work (a contract liability) and negative when the work is ahead of billing (a contract asset). Billed to date is gross, including retainage.
- **Loss jobs** recognize the whole projected loss now; the part not yet booked through percent complete is `lossProvision`.
- **Bond premium and bonding capacity** take your inputs. Sureties set rates and underwrite far more than a formula; nothing here represents any surety's rule.

General information, not accounting, tax, legal or surety advice.

## Related open data

[Lien deadlines](https://github.com/os-construction/construction-lien-deadlines) · [Retainage rules](https://github.com/os-construction/construction-retainage-rules) · [Construction glossary](https://github.com/os-construction/construction-glossary)

Found a mistake? Open an issue. Maintained by [os.construction](https://os.construction). MIT licensed.
