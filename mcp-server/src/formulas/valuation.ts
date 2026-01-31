/**
 * Valuation and Capital Budgeting calculations
 */

export interface ValuationResult {
  value: number;
  formula: string;
  inputs: Record<string, unknown>;
  explanation: string;
  breakdown?: Record<string, number>;
}

/**
 * Net Present Value (NPV)
 * NPV = Σ [CFt / (1 + r)^t] - Initial Investment
 */
export function npv(
  cashFlows: number[],
  discountRate: number,
  initialInvestment: number = 0
): ValuationResult {
  let total = -initialInvestment;
  const pvBreakdown: Record<string, number> = {};

  if (initialInvestment > 0) {
    pvBreakdown["Year 0 (Investment)"] = -initialInvestment;
  }

  cashFlows.forEach((cf, index) => {
    const pv = cf / Math.pow(1 + discountRate, index + 1);
    total += pv;
    pvBreakdown[`Year ${index + 1}`] = Math.round(pv * 100) / 100;
  });

  const roundedTotal = Math.round(total * 100) / 100;

  return {
    value: roundedTotal,
    formula: "NPV = Σ [CFt / (1 + r)^t] - I₀",
    inputs: { cashFlows, discountRate, initialInvestment },
    explanation:
      roundedTotal >= 0
        ? `NPV is $${roundedTotal.toFixed(2)} (positive). The project adds value and should be accepted.`
        : `NPV is $${roundedTotal.toFixed(2)} (negative). The project destroys value and should be rejected.`,
    breakdown: pvBreakdown,
  };
}

/**
 * Internal Rate of Return (IRR) using Newton-Raphson method
 */
export function irr(cashFlows: number[], initialInvestment: number = 0): ValuationResult {
  const allCashFlows = [-initialInvestment, ...cashFlows];

  // Newton-Raphson to find IRR
  let rate = 0.1; // Initial guess
  const maxIterations = 100;
  const tolerance = 0.0000001;

  for (let i = 0; i < maxIterations; i++) {
    let npvValue = 0;
    let derivative = 0;

    for (let t = 0; t < allCashFlows.length; t++) {
      npvValue += allCashFlows[t] / Math.pow(1 + rate, t);
      if (t > 0) {
        derivative -= (t * allCashFlows[t]) / Math.pow(1 + rate, t + 1);
      }
    }

    if (Math.abs(npvValue) < tolerance) {
      break;
    }

    if (derivative === 0) {
      throw new Error("IRR calculation did not converge - derivative is zero");
    }

    rate = rate - npvValue / derivative;

    if (rate < -1) {
      throw new Error("IRR calculation did not converge - rate became invalid");
    }
  }

  const roundedRate = Math.round(rate * 10000) / 10000;

  return {
    value: roundedRate,
    formula: "IRR: NPV = 0 = Σ [CFt / (1 + IRR)^t]",
    inputs: { cashFlows, initialInvestment },
    explanation: `The IRR is ${(roundedRate * 100).toFixed(2)}%. This is the discount rate at which NPV equals zero. Compare to the required return/WACC to decide.`,
  };
}

/**
 * Payback Period
 */
export function paybackPeriod(cashFlows: number[], initialInvestment: number): ValuationResult {
  let cumulative = -initialInvestment;
  const cumulativeByYear: Record<string, number> = { "Year 0": cumulative };

  for (let i = 0; i < cashFlows.length; i++) {
    const prevCumulative = cumulative;
    cumulative += cashFlows[i];
    cumulativeByYear[`Year ${i + 1}`] = Math.round(cumulative * 100) / 100;

    if (cumulative >= 0 && prevCumulative < 0) {
      // Interpolate exact payback period
      const fraction = Math.abs(prevCumulative) / cashFlows[i];
      const payback = i + fraction;
      return {
        value: Math.round(payback * 100) / 100,
        formula: "Payback = Years before recovery + (Unrecovered cost / Cash flow in recovery year)",
        inputs: { cashFlows, initialInvestment },
        explanation: `The investment pays back in ${payback.toFixed(2)} years.`,
        breakdown: cumulativeByYear,
      };
    }
  }

  return {
    value: Infinity,
    formula: "Payback Period",
    inputs: { cashFlows, initialInvestment },
    explanation: `The investment does not pay back within the ${cashFlows.length} year projection period.`,
    breakdown: cumulativeByYear,
  };
}

/**
 * Discounted Payback Period
 */
export function discountedPayback(
  cashFlows: number[],
  initialInvestment: number,
  discountRate: number
): ValuationResult {
  let cumulative = -initialInvestment;
  const breakdown: Record<string, number> = { "Year 0 (PV)": cumulative };

  for (let i = 0; i < cashFlows.length; i++) {
    const prevCumulative = cumulative;
    const pv = cashFlows[i] / Math.pow(1 + discountRate, i + 1);
    cumulative += pv;
    breakdown[`Year ${i + 1} (PV)`] = Math.round(cumulative * 100) / 100;

    if (cumulative >= 0 && prevCumulative < 0) {
      const fraction = Math.abs(prevCumulative) / pv;
      const payback = i + fraction;
      return {
        value: Math.round(payback * 100) / 100,
        formula:
          "Discounted Payback = Years before recovery + (Unrecovered PV / PV of cash flow in recovery year)",
        inputs: { cashFlows, initialInvestment, discountRate },
        explanation: `The investment pays back in ${payback.toFixed(2)} years on a discounted basis at ${(discountRate * 100).toFixed(2)}%.`,
        breakdown,
      };
    }
  }

  return {
    value: Infinity,
    formula: "Discounted Payback Period",
    inputs: { cashFlows, initialInvestment, discountRate },
    explanation: `The investment does not achieve discounted payback within ${cashFlows.length} years.`,
    breakdown,
  };
}

/**
 * Profitability Index (PI)
 * PI = PV of future cash flows / Initial Investment
 */
export function profitabilityIndex(
  cashFlows: number[],
  initialInvestment: number,
  discountRate: number
): ValuationResult {
  let pvTotal = 0;
  cashFlows.forEach((cf, index) => {
    pvTotal += cf / Math.pow(1 + discountRate, index + 1);
  });

  const pi = pvTotal / initialInvestment;
  const roundedPI = Math.round(pi * 1000) / 1000;

  return {
    value: roundedPI,
    formula: "PI = PV(Future Cash Flows) / Initial Investment",
    inputs: { cashFlows, initialInvestment, discountRate },
    explanation:
      roundedPI >= 1
        ? `PI is ${roundedPI.toFixed(3)} (> 1). For every $1 invested, the project returns $${roundedPI.toFixed(2)} in present value. Accept.`
        : `PI is ${roundedPI.toFixed(3)} (< 1). The project returns less than $1 in PV for every $1 invested. Reject.`,
  };
}

/**
 * Enterprise Value (EV)
 * EV = Market Cap + Debt - Cash
 */
export function enterpriseValue(
  marketCap: number,
  totalDebt: number,
  cash: number,
  minorityInterest: number = 0,
  preferredStock: number = 0
): ValuationResult {
  const ev = marketCap + totalDebt + minorityInterest + preferredStock - cash;

  return {
    value: Math.round(ev * 100) / 100,
    formula: "EV = Market Cap + Total Debt + Minority Interest + Preferred Stock - Cash",
    inputs: { marketCap, totalDebt, cash, minorityInterest, preferredStock },
    explanation: `Enterprise Value is $${ev.toFixed(2)}. This represents the total value of the company's operations.`,
    breakdown: {
      "Market Cap": marketCap,
      "Total Debt": totalDebt,
      "Minority Interest": minorityInterest,
      "Preferred Stock": preferredStock,
      "Less: Cash": -cash,
      "Enterprise Value": ev,
    },
  };
}

/**
 * Free Cash Flow to Firm (FCFF)
 */
export function fcff(
  ebit: number,
  taxRate: number,
  depreciation: number,
  capex: number,
  changeInNWC: number
): ValuationResult {
  const nopat = ebit * (1 - taxRate);
  const fcf = nopat + depreciation - capex - changeInNWC;

  return {
    value: Math.round(fcf * 100) / 100,
    formula: "FCFF = EBIT(1-T) + D&A - CapEx - ΔNWC",
    inputs: { ebit, taxRate, depreciation, capex, changeInNWC },
    explanation: `Free Cash Flow to Firm is $${fcf.toFixed(2)}. This represents cash available to all capital providers.`,
    breakdown: {
      "EBIT": ebit,
      "Tax Rate": taxRate,
      "NOPAT": Math.round(nopat * 100) / 100,
      "Add: D&A": depreciation,
      "Less: CapEx": -capex,
      "Less: ΔNWC": -changeInNWC,
      "FCFF": Math.round(fcf * 100) / 100,
    },
  };
}

/**
 * Free Cash Flow to Equity (FCFE)
 */
export function fcfe(
  netIncome: number,
  depreciation: number,
  capex: number,
  changeInNWC: number,
  netBorrowing: number
): ValuationResult {
  const fcf = netIncome + depreciation - capex - changeInNWC + netBorrowing;

  return {
    value: Math.round(fcf * 100) / 100,
    formula: "FCFE = Net Income + D&A - CapEx - ΔNWC + Net Borrowing",
    inputs: { netIncome, depreciation, capex, changeInNWC, netBorrowing },
    explanation: `Free Cash Flow to Equity is $${fcf.toFixed(2)}. This represents cash available to equity shareholders.`,
    breakdown: {
      "Net Income": netIncome,
      "Add: D&A": depreciation,
      "Less: CapEx": -capex,
      "Less: ΔNWC": -changeInNWC,
      "Net Borrowing": netBorrowing,
      "FCFE": Math.round(fcf * 100) / 100,
    },
  };
}

/**
 * Gordon Growth Model (Dividend Discount Model)
 * P₀ = D₁ / (r - g)
 */
export function gordonGrowth(
  nextDividend: number,
  requiredReturn: number,
  growthRate: number
): ValuationResult {
  if (growthRate >= requiredReturn) {
    throw new Error("Growth rate must be less than required return for Gordon Growth Model");
  }

  const value = nextDividend / (requiredReturn - growthRate);

  return {
    value: Math.round(value * 100) / 100,
    formula: "P₀ = D₁ / (r - g)",
    inputs: { nextDividend, requiredReturn, growthRate },
    explanation: `The intrinsic value is $${value.toFixed(2)} per share based on a ${(growthRate * 100).toFixed(2)}% growth rate and ${(requiredReturn * 100).toFixed(2)}% required return.`,
  };
}
