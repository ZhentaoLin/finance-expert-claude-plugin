/**
 * Portfolio and Investment Analysis calculations
 */

export interface PortfolioResult {
  value: number;
  formula: string;
  inputs: Record<string, unknown>;
  explanation: string;
  breakdown?: Record<string, number>;
}

/**
 * Capital Asset Pricing Model (CAPM)
 * E(Ri) = Rf + βi × (E(Rm) - Rf)
 */
export function capm(
  riskFreeRate: number,
  beta: number,
  marketReturn: number
): PortfolioResult {
  const marketPremium = marketReturn - riskFreeRate;
  const expectedReturn = riskFreeRate + beta * marketPremium;

  return {
    value: Math.round(expectedReturn * 10000) / 10000,
    formula: "E(Ri) = Rf + β × (E(Rm) - Rf)",
    inputs: { riskFreeRate, beta, marketReturn },
    explanation: `Expected return is ${(expectedReturn * 100).toFixed(2)}% based on a beta of ${beta.toFixed(2)} and a market risk premium of ${(marketPremium * 100).toFixed(2)}%.`,
    breakdown: {
      "Risk-Free Rate": riskFreeRate,
      "Beta": beta,
      "Market Return": marketReturn,
      "Market Risk Premium": marketPremium,
      "Expected Return": expectedReturn,
    },
  };
}

/**
 * Calculate Beta from returns data
 * β = Cov(Ri, Rm) / Var(Rm)
 */
export function calculateBeta(
  assetReturns: number[],
  marketReturns: number[]
): PortfolioResult {
  if (assetReturns.length !== marketReturns.length) {
    throw new Error("Asset and market returns arrays must have the same length");
  }

  const n = assetReturns.length;
  const meanAsset = assetReturns.reduce((a, b) => a + b, 0) / n;
  const meanMarket = marketReturns.reduce((a, b) => a + b, 0) / n;

  let covariance = 0;
  let marketVariance = 0;

  for (let i = 0; i < n; i++) {
    covariance += (assetReturns[i] - meanAsset) * (marketReturns[i] - meanMarket);
    marketVariance += Math.pow(marketReturns[i] - meanMarket, 2);
  }

  covariance /= n - 1;
  marketVariance /= n - 1;

  const beta = covariance / marketVariance;

  return {
    value: Math.round(beta * 1000) / 1000,
    formula: "β = Cov(Ri, Rm) / Var(Rm)",
    inputs: { assetReturns, marketReturns },
    explanation:
      beta > 1
        ? `Beta is ${beta.toFixed(3)}. The asset is more volatile than the market (aggressive).`
        : beta < 1
          ? `Beta is ${beta.toFixed(3)}. The asset is less volatile than the market (defensive).`
          : `Beta is ${beta.toFixed(3)}. The asset moves with the market.`,
    breakdown: {
      "Covariance": Math.round(covariance * 10000) / 10000,
      "Market Variance": Math.round(marketVariance * 10000) / 10000,
      "Beta": Math.round(beta * 1000) / 1000,
    },
  };
}

/**
 * Sharpe Ratio
 * Sharpe = (Rp - Rf) / σp
 */
export function sharpeRatio(
  portfolioReturn: number,
  riskFreeRate: number,
  standardDeviation: number
): PortfolioResult {
  const sharpe = (portfolioReturn - riskFreeRate) / standardDeviation;

  let interpretation: string;
  if (sharpe >= 1) {
    interpretation = "Excellent risk-adjusted return.";
  } else if (sharpe >= 0.5) {
    interpretation = "Good risk-adjusted return.";
  } else if (sharpe >= 0) {
    interpretation = "Positive but modest risk-adjusted return.";
  } else {
    interpretation = "Negative risk-adjusted return - risk-free asset would perform better.";
  }

  return {
    value: Math.round(sharpe * 1000) / 1000,
    formula: "Sharpe = (Rp - Rf) / σp",
    inputs: { portfolioReturn, riskFreeRate, standardDeviation },
    explanation: `Sharpe Ratio is ${sharpe.toFixed(3)}. ${interpretation}`,
    breakdown: {
      "Portfolio Return": portfolioReturn,
      "Risk-Free Rate": riskFreeRate,
      "Excess Return": portfolioReturn - riskFreeRate,
      "Standard Deviation": standardDeviation,
      "Sharpe Ratio": Math.round(sharpe * 1000) / 1000,
    },
  };
}

/**
 * Treynor Ratio
 * Treynor = (Rp - Rf) / βp
 */
export function treynorRatio(
  portfolioReturn: number,
  riskFreeRate: number,
  beta: number
): PortfolioResult {
  const treynor = (portfolioReturn - riskFreeRate) / beta;

  return {
    value: Math.round(treynor * 10000) / 10000,
    formula: "Treynor = (Rp - Rf) / β",
    inputs: { portfolioReturn, riskFreeRate, beta },
    explanation: `Treynor Ratio is ${treynor.toFixed(4)}. This measures excess return per unit of systematic risk. Higher is better when comparing diversified portfolios.`,
    breakdown: {
      "Portfolio Return": portfolioReturn,
      "Risk-Free Rate": riskFreeRate,
      "Excess Return": portfolioReturn - riskFreeRate,
      "Beta": beta,
      "Treynor Ratio": Math.round(treynor * 10000) / 10000,
    },
  };
}

/**
 * Jensen's Alpha
 * α = Rp - [Rf + βp × (Rm - Rf)]
 */
export function jensensAlpha(
  portfolioReturn: number,
  riskFreeRate: number,
  beta: number,
  marketReturn: number
): PortfolioResult {
  const expectedReturn = riskFreeRate + beta * (marketReturn - riskFreeRate);
  const alpha = portfolioReturn - expectedReturn;

  let interpretation: string;
  if (alpha > 0) {
    interpretation = `The portfolio outperformed its expected return by ${(alpha * 100).toFixed(2)}% (positive alpha).`;
  } else if (alpha < 0) {
    interpretation = `The portfolio underperformed its expected return by ${(Math.abs(alpha) * 100).toFixed(2)}% (negative alpha).`;
  } else {
    interpretation = "The portfolio performed exactly as expected by CAPM (zero alpha).";
  }

  return {
    value: Math.round(alpha * 10000) / 10000,
    formula: "α = Rp - [Rf + β × (Rm - Rf)]",
    inputs: { portfolioReturn, riskFreeRate, beta, marketReturn },
    explanation: `Jensen's Alpha is ${(alpha * 100).toFixed(2)}%. ${interpretation}`,
    breakdown: {
      "Actual Return": portfolioReturn,
      "CAPM Expected Return": Math.round(expectedReturn * 10000) / 10000,
      "Alpha": Math.round(alpha * 10000) / 10000,
    },
  };
}

/**
 * Weighted Average Cost of Capital (WACC)
 * WACC = (E/V) × Re + (D/V) × Rd × (1 - Tc)
 */
export function wacc(
  equityValue: number,
  debtValue: number,
  costOfEquity: number,
  costOfDebt: number,
  taxRate: number
): PortfolioResult {
  const totalValue = equityValue + debtValue;
  const equityWeight = equityValue / totalValue;
  const debtWeight = debtValue / totalValue;
  const afterTaxCostOfDebt = costOfDebt * (1 - taxRate);

  const waccValue = equityWeight * costOfEquity + debtWeight * afterTaxCostOfDebt;

  return {
    value: Math.round(waccValue * 10000) / 10000,
    formula: "WACC = (E/V) × Re + (D/V) × Rd × (1 - Tc)",
    inputs: { equityValue, debtValue, costOfEquity, costOfDebt, taxRate },
    explanation: `WACC is ${(waccValue * 100).toFixed(2)}%. This is the minimum return the company must earn on existing assets to satisfy creditors and shareholders.`,
    breakdown: {
      "Equity Weight (E/V)": Math.round(equityWeight * 1000) / 1000,
      "Debt Weight (D/V)": Math.round(debtWeight * 1000) / 1000,
      "Cost of Equity": costOfEquity,
      "Cost of Debt (pre-tax)": costOfDebt,
      "Tax Rate": taxRate,
      "After-Tax Cost of Debt": Math.round(afterTaxCostOfDebt * 10000) / 10000,
      "WACC": Math.round(waccValue * 10000) / 10000,
    },
  };
}

/**
 * DuPont ROE Decomposition (3-factor)
 * ROE = (Net Income/Sales) × (Sales/Assets) × (Assets/Equity)
 * ROE = Profit Margin × Asset Turnover × Equity Multiplier
 */
export function dupontROE(
  netIncome: number,
  sales: number,
  totalAssets: number,
  totalEquity: number
): PortfolioResult {
  const profitMargin = netIncome / sales;
  const assetTurnover = sales / totalAssets;
  const equityMultiplier = totalAssets / totalEquity;
  const roe = profitMargin * assetTurnover * equityMultiplier;

  return {
    value: Math.round(roe * 10000) / 10000,
    formula: "ROE = Profit Margin × Asset Turnover × Equity Multiplier",
    inputs: { netIncome, sales, totalAssets, totalEquity },
    explanation: `ROE is ${(roe * 100).toFixed(2)}%. This breaks down into: profitability (${(profitMargin * 100).toFixed(2)}% margin), efficiency (${assetTurnover.toFixed(2)}x turnover), and leverage (${equityMultiplier.toFixed(2)}x multiplier).`,
    breakdown: {
      "Profit Margin (NI/Sales)": Math.round(profitMargin * 10000) / 10000,
      "Asset Turnover (Sales/Assets)": Math.round(assetTurnover * 1000) / 1000,
      "Equity Multiplier (Assets/Equity)": Math.round(equityMultiplier * 1000) / 1000,
      "ROE": Math.round(roe * 10000) / 10000,
    },
  };
}

/**
 * Portfolio Expected Return
 * E(Rp) = Σ wi × E(Ri)
 */
export function portfolioExpectedReturn(
  weights: number[],
  returns: number[]
): PortfolioResult {
  if (weights.length !== returns.length) {
    throw new Error("Weights and returns arrays must have the same length");
  }

  const weightSum = weights.reduce((a, b) => a + b, 0);
  if (Math.abs(weightSum - 1) > 0.001) {
    throw new Error(`Weights must sum to 1.0 (current sum: ${weightSum})`);
  }

  let expectedReturn = 0;
  const breakdown: Record<string, number> = {};

  for (let i = 0; i < weights.length; i++) {
    const contribution = weights[i] * returns[i];
    expectedReturn += contribution;
    breakdown[`Asset ${i + 1} (${(weights[i] * 100).toFixed(1)}% × ${(returns[i] * 100).toFixed(2)}%)`] =
      Math.round(contribution * 10000) / 10000;
  }

  return {
    value: Math.round(expectedReturn * 10000) / 10000,
    formula: "E(Rp) = Σ wi × E(Ri)",
    inputs: { weights, returns },
    explanation: `Portfolio expected return is ${(expectedReturn * 100).toFixed(2)}% based on the weighted average of individual asset returns.`,
    breakdown: {
      ...breakdown,
      "Portfolio Expected Return": Math.round(expectedReturn * 10000) / 10000,
    },
  };
}

/**
 * Portfolio Standard Deviation (2 assets)
 * σp = √[w1²σ1² + w2²σ2² + 2×w1×w2×σ1×σ2×ρ12]
 */
export function portfolioStdDev2Assets(
  weight1: number,
  weight2: number,
  stdDev1: number,
  stdDev2: number,
  correlation: number
): PortfolioResult {
  const variance =
    Math.pow(weight1, 2) * Math.pow(stdDev1, 2) +
    Math.pow(weight2, 2) * Math.pow(stdDev2, 2) +
    2 * weight1 * weight2 * stdDev1 * stdDev2 * correlation;

  const stdDev = Math.sqrt(variance);

  return {
    value: Math.round(stdDev * 10000) / 10000,
    formula: "σp = √[w1²σ1² + w2²σ2² + 2×w1×w2×σ1×σ2×ρ12]",
    inputs: { weight1, weight2, stdDev1, stdDev2, correlation },
    explanation: `Portfolio standard deviation is ${(stdDev * 100).toFixed(2)}%. ${correlation < 1 ? "Diversification benefit reduces risk below the weighted average." : "No diversification benefit with perfect correlation."}`,
    breakdown: {
      "Asset 1 Variance Component": Math.pow(weight1, 2) * Math.pow(stdDev1, 2),
      "Asset 2 Variance Component": Math.pow(weight2, 2) * Math.pow(stdDev2, 2),
      "Covariance Component": 2 * weight1 * weight2 * stdDev1 * stdDev2 * correlation,
      "Portfolio Variance": variance,
      "Portfolio Std Dev": Math.round(stdDev * 10000) / 10000,
    },
  };
}

/**
 * Information Ratio
 * IR = (Rp - Rb) / Tracking Error
 */
export function informationRatio(
  portfolioReturn: number,
  benchmarkReturn: number,
  trackingError: number
): PortfolioResult {
  const activeReturn = portfolioReturn - benchmarkReturn;
  const ir = activeReturn / trackingError;

  let interpretation: string;
  if (ir > 0.5) {
    interpretation = "Strong active management performance.";
  } else if (ir > 0) {
    interpretation = "Positive but modest active management value.";
  } else {
    interpretation = "Negative value from active management - consider passive alternatives.";
  }

  return {
    value: Math.round(ir * 1000) / 1000,
    formula: "IR = (Rp - Rb) / Tracking Error",
    inputs: { portfolioReturn, benchmarkReturn, trackingError },
    explanation: `Information Ratio is ${ir.toFixed(3)}. ${interpretation}`,
    breakdown: {
      "Portfolio Return": portfolioReturn,
      "Benchmark Return": benchmarkReturn,
      "Active Return": activeReturn,
      "Tracking Error": trackingError,
      "Information Ratio": Math.round(ir * 1000) / 1000,
    },
  };
}
