/**
 * Financial ratios tool - routes to appropriate ratio calculations
 */

import * as ratios from "../formulas/ratios.js";

export interface RatioCalculationResult {
  ratio: string;
  result: ratios.RatioResult | null;
  error?: string;
}

type RatioValues = Record<string, number>;

/**
 * Calculate a financial ratio with interpretation
 */
export function calculateRatio(
  ratio: string,
  values: RatioValues,
  interpret: boolean = true
): RatioCalculationResult {
  try {
    let result: ratios.RatioResult;

    switch (ratio.toLowerCase().replace(/[_\s-]/g, "")) {
      // Liquidity Ratios
      case "currentratio":
        result = ratios.currentRatio(values.currentAssets, values.currentLiabilities);
        break;

      case "quickratio":
      case "acidtest":
        result = ratios.quickRatio(
          values.currentAssets,
          values.inventory,
          values.currentLiabilities
        );
        break;

      case "cashratio":
        result = ratios.cashRatio(values.cash, values.currentLiabilities);
        break;

      // Solvency Ratios
      case "debttoequity":
      case "debtequity":
        result = ratios.debtToEquity(values.totalDebt, values.totalEquity);
        break;

      case "debttoassets":
      case "debtassets":
        result = ratios.debtToAssets(values.totalDebt, values.totalAssets);
        break;

      case "interestcoverage":
      case "timesinterestearned":
        result = ratios.interestCoverage(values.ebit, values.interestExpense);
        break;

      // Profitability Ratios
      case "grossmargin":
      case "grossprofit":
        result = ratios.grossMargin(values.grossProfit, values.revenue);
        break;

      case "operatingmargin":
      case "operatingprofit":
        result = ratios.operatingMargin(values.operatingIncome, values.revenue);
        break;

      case "netmargin":
      case "netprofit":
      case "profitmargin":
        result = ratios.netMargin(values.netIncome, values.revenue);
        break;

      case "roa":
      case "returnonassets":
        result = ratios.returnOnAssets(values.netIncome, values.totalAssets);
        break;

      case "roe":
      case "returnonequity":
        result = ratios.returnOnEquity(values.netIncome, values.shareholdersEquity || values.totalEquity);
        break;

      case "roic":
      case "returnoninvestedcapital":
        result = ratios.returnOnInvestedCapital(values.nopat, values.investedCapital);
        break;

      // Efficiency Ratios
      case "assetturnover":
        result = ratios.assetTurnover(values.revenue, values.totalAssets);
        break;

      case "inventoryturnover":
        result = ratios.inventoryTurnover(values.cogs, values.averageInventory);
        break;

      case "receivablesturnover":
      case "arturnover":
        result = ratios.receivablesTurnover(values.creditSales || values.revenue, values.averageReceivables);
        break;

      case "payablesturnover":
      case "apturnover":
        result = ratios.payablesTurnover(values.purchases || values.cogs, values.averagePayables);
        break;

      case "dayssalesoutstanding":
      case "dso":
        // Calculate DSO from receivables turnover
        const recTurnover = (values.creditSales || values.revenue) / values.averageReceivables;
        result = {
          value: Math.round((365 / recTurnover) * 10) / 10,
          formula: "DSO = 365 / Receivables Turnover",
          inputs: values,
          category: "Efficiency",
          interpretation: `Average collection period is ${Math.round(365 / recTurnover)} days.`,
        };
        break;

      case "daysinventory":
      case "dio":
        // Calculate DIO from inventory turnover
        const invTurnover = values.cogs / values.averageInventory;
        result = {
          value: Math.round((365 / invTurnover) * 10) / 10,
          formula: "DIO = 365 / Inventory Turnover",
          inputs: values,
          category: "Efficiency",
          interpretation: `Inventory is held for an average of ${Math.round(365 / invTurnover)} days.`,
        };
        break;

      case "dayspayables":
      case "dpo":
        // Calculate DPO from payables turnover
        const payTurnover = (values.purchases || values.cogs) / values.averagePayables;
        result = {
          value: Math.round((365 / payTurnover) * 10) / 10,
          formula: "DPO = 365 / Payables Turnover",
          inputs: values,
          category: "Efficiency",
          interpretation: `Payables are outstanding for an average of ${Math.round(365 / payTurnover)} days.`,
        };
        break;

      case "cashconversioncycle":
      case "ccc":
        result = ratios.cashConversionCycle(
          values.daysInventory,
          values.daysReceivables,
          values.daysPayables
        );
        break;

      // Market Ratios
      case "pe":
      case "pricetoearnings":
      case "priceearnings":
        result = ratios.priceToEarnings(values.stockPrice, values.eps);
        break;

      case "pb":
      case "pricetobook":
      case "pricebook":
        result = ratios.priceToBook(values.stockPrice, values.bookValuePerShare);
        break;

      case "dividendyield":
        result = ratios.dividendYield(values.annualDividend, values.stockPrice);
        break;

      case "payoutratio":
        result = ratios.payoutRatio(values.dividends, values.netIncome);
        break;

      default:
        return {
          ratio,
          result: null,
          error: `Unknown ratio: ${ratio}. Available ratios: current_ratio, quick_ratio, cash_ratio, debt_to_equity, debt_to_assets, interest_coverage, gross_margin, operating_margin, net_margin, roa, roe, roic, asset_turnover, inventory_turnover, receivables_turnover, payables_turnover, dso, dio, dpo, cash_conversion_cycle, pe, pb, dividend_yield, payout_ratio`,
        };
    }

    // Remove interpretation if not requested
    if (!interpret) {
      const { interpretation, benchmark, ...rest } = result;
      return {
        ratio,
        result: rest as ratios.RatioResult,
      };
    }

    return {
      ratio,
      result,
    };
  } catch (error) {
    return {
      ratio,
      result: null,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Calculate multiple ratios at once
 */
export function calculateMultipleRatios(
  ratioList: string[],
  values: RatioValues,
  interpret: boolean = true
): RatioCalculationResult[] {
  return ratioList.map((ratio) => calculateRatio(ratio, values, interpret));
}

/**
 * Get all available liquidity ratios
 */
export function calculateLiquidityRatios(values: RatioValues): RatioCalculationResult[] {
  return calculateMultipleRatios(["current_ratio", "quick_ratio", "cash_ratio"], values);
}

/**
 * Get all available solvency ratios
 */
export function calculateSolvencyRatios(values: RatioValues): RatioCalculationResult[] {
  return calculateMultipleRatios(["debt_to_equity", "debt_to_assets", "interest_coverage"], values);
}

/**
 * Get all available profitability ratios
 */
export function calculateProfitabilityRatios(values: RatioValues): RatioCalculationResult[] {
  return calculateMultipleRatios(
    ["gross_margin", "operating_margin", "net_margin", "roa", "roe"],
    values
  );
}

/**
 * Get all available efficiency ratios
 */
export function calculateEfficiencyRatios(values: RatioValues): RatioCalculationResult[] {
  return calculateMultipleRatios(
    ["asset_turnover", "inventory_turnover", "receivables_turnover"],
    values
  );
}

/**
 * List all available ratios
 */
export function listRatios(): {
  category: string;
  ratios: { name: string; description: string }[];
}[] {
  return [
    {
      category: "Liquidity",
      ratios: [
        { name: "current_ratio", description: "Current Assets / Current Liabilities" },
        { name: "quick_ratio", description: "(Current Assets - Inventory) / Current Liabilities" },
        { name: "cash_ratio", description: "Cash / Current Liabilities" },
      ],
    },
    {
      category: "Solvency",
      ratios: [
        { name: "debt_to_equity", description: "Total Debt / Total Equity" },
        { name: "debt_to_assets", description: "Total Debt / Total Assets" },
        { name: "interest_coverage", description: "EBIT / Interest Expense" },
      ],
    },
    {
      category: "Profitability",
      ratios: [
        { name: "gross_margin", description: "Gross Profit / Revenue" },
        { name: "operating_margin", description: "Operating Income / Revenue" },
        { name: "net_margin", description: "Net Income / Revenue" },
        { name: "roa", description: "Net Income / Total Assets" },
        { name: "roe", description: "Net Income / Shareholders' Equity" },
        { name: "roic", description: "NOPAT / Invested Capital" },
      ],
    },
    {
      category: "Efficiency",
      ratios: [
        { name: "asset_turnover", description: "Revenue / Total Assets" },
        { name: "inventory_turnover", description: "COGS / Average Inventory" },
        { name: "receivables_turnover", description: "Credit Sales / Average Receivables" },
        { name: "payables_turnover", description: "Purchases / Average Payables" },
        { name: "cash_conversion_cycle", description: "DIO + DSO - DPO" },
      ],
    },
    {
      category: "Market",
      ratios: [
        { name: "pe", description: "Stock Price / EPS" },
        { name: "pb", description: "Stock Price / Book Value Per Share" },
        { name: "dividend_yield", description: "Annual Dividend / Stock Price" },
        { name: "payout_ratio", description: "Dividends / Net Income" },
      ],
    },
  ];
}
