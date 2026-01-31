---
description: Financial calculations - NPV, IRR, WACC, time value of money, and more
arguments:
  - name: calculation
    description: The calculation to perform with values
    required: true
    type: string
---

# Financial Calculator

Perform financial calculations with clear explanations.

## Your Task

Calculate: **{{calculation}}**

## Available Formulas

### Time Value of Money
| Formula | Parameters |
|---------|------------|
| `pv` | fv, rate, periods |
| `fv` | pv, rate, periods |
| `pv_annuity` | pmt, rate, periods |
| `fv_annuity` | pmt, rate, periods |
| `perpetuity` | pmt, rate |
| `growing_perpetuity` | pmt, rate, growthRate |

### Capital Budgeting
| Formula | Parameters |
|---------|------------|
| `npv` | cashFlows[], discountRate, initialInvestment |
| `irr` | cashFlows[], initialInvestment |
| `payback_period` | cashFlows[], initialInvestment |
| `discounted_payback` | cashFlows[], initialInvestment, discountRate |
| `profitability_index` | cashFlows[], initialInvestment, discountRate |

### Valuation
| Formula | Parameters |
|---------|------------|
| `ev` | marketCap, totalDebt, cash |
| `fcf` | ebit, taxRate, depreciation, capex, changeInNWC |
| `fcfe` | netIncome, depreciation, capex, changeInNWC, netBorrowing |
| `gordon_growth` | nextDividend, requiredReturn, growthRate |

### Portfolio Analysis
| Formula | Parameters |
|---------|------------|
| `capm` | riskFreeRate, beta, marketReturn |
| `wacc` | equityValue, debtValue, costOfEquity, costOfDebt, taxRate |
| `sharpe_ratio` | portfolioReturn, riskFreeRate, standardDeviation |
| `treynor_ratio` | portfolioReturn, riskFreeRate, beta |
| `jensens_alpha` | portfolioReturn, riskFreeRate, beta, marketReturn |
| `dupont_roe` | netIncome, sales, totalAssets, totalEquity |

## Instructions

1. Parse the user's calculation request
2. Identify the appropriate formula and parameters
3. Use `calculate_formula` tool with correct parameters
4. Present results with:
   - The formula used
   - All inputs clearly stated
   - The calculated result
   - Interpretation of what the result means
   - Any relevant decision rules (e.g., "NPV > 0 means accept")

## Example Calculations

**NPV Example:**
```
calculate_formula("npv", {
  cashFlows: [100, 200, 300],
  discountRate: 0.10,
  initialInvestment: 400
})
```

**WACC Example:**
```
calculate_formula("wacc", {
  equityValue: 600,
  debtValue: 400,
  costOfEquity: 0.12,
  costOfDebt: 0.06,
  taxRate: 0.25
})
```

**CAPM Example:**
```
calculate_formula("capm", {
  riskFreeRate: 0.03,
  beta: 1.2,
  marketReturn: 0.10
})
```
