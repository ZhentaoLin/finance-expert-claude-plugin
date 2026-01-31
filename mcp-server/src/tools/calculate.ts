/**
 * Financial calculation tool - routes to appropriate formula modules
 */

import * as tvm from "../formulas/tvm.js";
import * as valuation from "../formulas/valuation.js";
import * as portfolio from "../formulas/portfolio.js";

export interface CalculationResult {
  formula: string;
  result: unknown;
  error?: string;
}

type FormulaParams = Record<string, unknown>;

/**
 * Main calculation router
 */
export function calculateFormula(formula: string, params: FormulaParams): CalculationResult {
  try {
    switch (formula.toLowerCase()) {
      // Time Value of Money
      case "pv":
        return {
          formula: "Present Value",
          result: tvm.presentValue(
            params.fv as number,
            params.rate as number,
            params.periods as number
          ),
        };

      case "fv":
        return {
          formula: "Future Value",
          result: tvm.futureValue(
            params.pv as number,
            params.rate as number,
            params.periods as number
          ),
        };

      case "pv_annuity":
        return {
          formula: "Present Value of Annuity",
          result: tvm.pvAnnuity(
            params.pmt as number,
            params.rate as number,
            params.periods as number
          ),
        };

      case "fv_annuity":
        return {
          formula: "Future Value of Annuity",
          result: tvm.fvAnnuity(
            params.pmt as number,
            params.rate as number,
            params.periods as number
          ),
        };

      case "perpetuity":
        return {
          formula: "Perpetuity",
          result: tvm.perpetuity(params.pmt as number, params.rate as number),
        };

      case "growing_perpetuity":
        return {
          formula: "Growing Perpetuity",
          result: tvm.growingPerpetuity(
            params.pmt as number,
            params.rate as number,
            params.growthRate as number
          ),
        };

      // Valuation
      case "npv":
        return {
          formula: "Net Present Value",
          result: valuation.npv(
            params.cashFlows as number[],
            params.discountRate as number,
            (params.initialInvestment as number) || 0
          ),
        };

      case "irr":
        return {
          formula: "Internal Rate of Return",
          result: valuation.irr(
            params.cashFlows as number[],
            (params.initialInvestment as number) || 0
          ),
        };

      case "payback_period":
        return {
          formula: "Payback Period",
          result: valuation.paybackPeriod(
            params.cashFlows as number[],
            params.initialInvestment as number
          ),
        };

      case "discounted_payback":
        return {
          formula: "Discounted Payback Period",
          result: valuation.discountedPayback(
            params.cashFlows as number[],
            params.initialInvestment as number,
            params.discountRate as number
          ),
        };

      case "profitability_index":
        return {
          formula: "Profitability Index",
          result: valuation.profitabilityIndex(
            params.cashFlows as number[],
            params.initialInvestment as number,
            params.discountRate as number
          ),
        };

      case "ev":
        return {
          formula: "Enterprise Value",
          result: valuation.enterpriseValue(
            params.marketCap as number,
            params.totalDebt as number,
            params.cash as number,
            (params.minorityInterest as number) || 0,
            (params.preferredStock as number) || 0
          ),
        };

      case "fcf":
      case "fcff":
        return {
          formula: "Free Cash Flow to Firm",
          result: valuation.fcff(
            params.ebit as number,
            params.taxRate as number,
            params.depreciation as number,
            params.capex as number,
            params.changeInNWC as number
          ),
        };

      case "fcfe":
        return {
          formula: "Free Cash Flow to Equity",
          result: valuation.fcfe(
            params.netIncome as number,
            params.depreciation as number,
            params.capex as number,
            params.changeInNWC as number,
            params.netBorrowing as number
          ),
        };

      case "gordon_growth":
      case "ddm":
        return {
          formula: "Gordon Growth Model",
          result: valuation.gordonGrowth(
            params.nextDividend as number,
            params.requiredReturn as number,
            params.growthRate as number
          ),
        };

      // Portfolio/Investment Analysis
      case "capm":
        return {
          formula: "CAPM Expected Return",
          result: portfolio.capm(
            params.riskFreeRate as number,
            params.beta as number,
            params.marketReturn as number
          ),
        };

      case "beta":
        return {
          formula: "Beta Calculation",
          result: portfolio.calculateBeta(
            params.assetReturns as number[],
            params.marketReturns as number[]
          ),
        };

      case "sharpe_ratio":
        return {
          formula: "Sharpe Ratio",
          result: portfolio.sharpeRatio(
            params.portfolioReturn as number,
            params.riskFreeRate as number,
            params.standardDeviation as number
          ),
        };

      case "treynor_ratio":
        return {
          formula: "Treynor Ratio",
          result: portfolio.treynorRatio(
            params.portfolioReturn as number,
            params.riskFreeRate as number,
            params.beta as number
          ),
        };

      case "jensens_alpha":
        return {
          formula: "Jensen's Alpha",
          result: portfolio.jensensAlpha(
            params.portfolioReturn as number,
            params.riskFreeRate as number,
            params.beta as number,
            params.marketReturn as number
          ),
        };

      case "wacc":
        return {
          formula: "Weighted Average Cost of Capital",
          result: portfolio.wacc(
            params.equityValue as number,
            params.debtValue as number,
            params.costOfEquity as number,
            params.costOfDebt as number,
            params.taxRate as number
          ),
        };

      case "dupont_roe":
        return {
          formula: "DuPont ROE Analysis",
          result: portfolio.dupontROE(
            params.netIncome as number,
            params.sales as number,
            params.totalAssets as number,
            params.totalEquity as number
          ),
        };

      case "portfolio_return":
        return {
          formula: "Portfolio Expected Return",
          result: portfolio.portfolioExpectedReturn(
            params.weights as number[],
            params.returns as number[]
          ),
        };

      case "portfolio_std":
        return {
          formula: "Portfolio Standard Deviation (2 Assets)",
          result: portfolio.portfolioStdDev2Assets(
            params.weight1 as number,
            params.weight2 as number,
            params.stdDev1 as number,
            params.stdDev2 as number,
            params.correlation as number
          ),
        };

      case "information_ratio":
        return {
          formula: "Information Ratio",
          result: portfolio.informationRatio(
            params.portfolioReturn as number,
            params.benchmarkReturn as number,
            params.trackingError as number
          ),
        };

      default:
        return {
          formula: formula,
          result: null,
          error: `Unknown formula: ${formula}. Available formulas: pv, fv, pv_annuity, fv_annuity, perpetuity, growing_perpetuity, npv, irr, payback_period, discounted_payback, profitability_index, ev, fcf, fcfe, gordon_growth, capm, beta, sharpe_ratio, treynor_ratio, jensens_alpha, wacc, dupont_roe, portfolio_return, portfolio_std, information_ratio`,
        };
    }
  } catch (error) {
    return {
      formula,
      result: null,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Get information about a formula
 */
export function getFormulaInfo(formula: string): {
  name: string;
  formula: string;
  description: string;
  parameters: { name: string; description: string; type: string }[];
} | null {
  const formulas: Record<
    string,
    {
      name: string;
      formula: string;
      description: string;
      parameters: { name: string; description: string; type: string }[];
    }
  > = {
    npv: {
      name: "Net Present Value",
      formula: "NPV = Σ [CFt / (1 + r)^t] - I₀",
      description: "Calculates the present value of all future cash flows minus the initial investment",
      parameters: [
        { name: "cashFlows", description: "Array of future cash flows", type: "number[]" },
        { name: "discountRate", description: "Discount rate (as decimal, e.g., 0.10 for 10%)", type: "number" },
        { name: "initialInvestment", description: "Initial investment (optional, default: 0)", type: "number" },
      ],
    },
    capm: {
      name: "Capital Asset Pricing Model",
      formula: "E(Ri) = Rf + β × (E(Rm) - Rf)",
      description: "Calculates expected return based on systematic risk",
      parameters: [
        { name: "riskFreeRate", description: "Risk-free rate (as decimal)", type: "number" },
        { name: "beta", description: "Asset beta (systematic risk)", type: "number" },
        { name: "marketReturn", description: "Expected market return (as decimal)", type: "number" },
      ],
    },
    wacc: {
      name: "Weighted Average Cost of Capital",
      formula: "WACC = (E/V) × Re + (D/V) × Rd × (1 - Tc)",
      description: "Calculates the weighted average cost of debt and equity financing",
      parameters: [
        { name: "equityValue", description: "Market value of equity", type: "number" },
        { name: "debtValue", description: "Market value of debt", type: "number" },
        { name: "costOfEquity", description: "Cost of equity (as decimal)", type: "number" },
        { name: "costOfDebt", description: "Cost of debt (as decimal)", type: "number" },
        { name: "taxRate", description: "Corporate tax rate (as decimal)", type: "number" },
      ],
    },
    irr: {
      name: "Internal Rate of Return",
      formula: "NPV = 0 = Σ [CFt / (1 + IRR)^t]",
      description: "Finds the discount rate that makes NPV equal to zero",
      parameters: [
        { name: "cashFlows", description: "Array of future cash flows", type: "number[]" },
        { name: "initialInvestment", description: "Initial investment (optional, default: 0)", type: "number" },
      ],
    },
    sharpe_ratio: {
      name: "Sharpe Ratio",
      formula: "Sharpe = (Rp - Rf) / σp",
      description: "Measures risk-adjusted return using total risk",
      parameters: [
        { name: "portfolioReturn", description: "Portfolio return (as decimal)", type: "number" },
        { name: "riskFreeRate", description: "Risk-free rate (as decimal)", type: "number" },
        { name: "standardDeviation", description: "Portfolio standard deviation (as decimal)", type: "number" },
      ],
    },
  };

  return formulas[formula.toLowerCase()] || null;
}

/**
 * List all available formulas
 */
export function listFormulas(): string[] {
  return [
    // Time Value of Money
    "pv",
    "fv",
    "pv_annuity",
    "fv_annuity",
    "perpetuity",
    "growing_perpetuity",
    // Valuation
    "npv",
    "irr",
    "payback_period",
    "discounted_payback",
    "profitability_index",
    "ev",
    "fcf",
    "fcfe",
    "gordon_growth",
    // Portfolio Analysis
    "capm",
    "beta",
    "sharpe_ratio",
    "treynor_ratio",
    "jensens_alpha",
    "wacc",
    "dupont_roe",
    "portfolio_return",
    "portfolio_std",
    "information_ratio",
  ];
}
