/**
 * Financial Ratios calculations with interpretations
 */

export interface RatioResult {
  value: number;
  formula: string;
  inputs: Record<string, number>;
  category: string;
  interpretation: string;
  benchmark?: string;
}

// ================== Liquidity Ratios ==================

export function currentRatio(currentAssets: number, currentLiabilities: number): RatioResult {
  const value = currentAssets / currentLiabilities;

  let interpretation: string;
  if (value >= 2) {
    interpretation = "Strong liquidity position. May have excess idle assets.";
  } else if (value >= 1.5) {
    interpretation = "Healthy liquidity. Good ability to meet short-term obligations.";
  } else if (value >= 1) {
    interpretation = "Adequate liquidity but limited cushion for unexpected needs.";
  } else {
    interpretation = "Liquidity concern - current liabilities exceed current assets.";
  }

  return {
    value: Math.round(value * 100) / 100,
    formula: "Current Ratio = Current Assets / Current Liabilities",
    inputs: { currentAssets, currentLiabilities },
    category: "Liquidity",
    interpretation,
    benchmark: "Generally 1.5-2.0 is considered healthy, varies by industry",
  };
}

export function quickRatio(
  currentAssets: number,
  inventory: number,
  currentLiabilities: number
): RatioResult {
  const value = (currentAssets - inventory) / currentLiabilities;

  let interpretation: string;
  if (value >= 1) {
    interpretation = "Can meet short-term obligations without selling inventory.";
  } else if (value >= 0.5) {
    interpretation = "Moderate acid-test coverage. May need to liquidate some inventory.";
  } else {
    interpretation = "Weak quick ratio - heavily dependent on inventory sales for liquidity.";
  }

  return {
    value: Math.round(value * 100) / 100,
    formula: "Quick Ratio = (Current Assets - Inventory) / Current Liabilities",
    inputs: { currentAssets, inventory, currentLiabilities },
    category: "Liquidity",
    interpretation,
    benchmark: "Generally 1.0 or higher indicates good short-term liquidity",
  };
}

export function cashRatio(cash: number, currentLiabilities: number): RatioResult {
  const value = cash / currentLiabilities;

  return {
    value: Math.round(value * 100) / 100,
    formula: "Cash Ratio = Cash & Cash Equivalents / Current Liabilities",
    inputs: { cash, currentLiabilities },
    category: "Liquidity",
    interpretation: `${(value * 100).toFixed(0)}% of current liabilities can be covered by cash on hand. ${value >= 0.2 ? "Adequate cash buffer." : "Limited cash reserves relative to obligations."}`,
    benchmark: "0.2-0.5 is typical; higher may indicate inefficient cash management",
  };
}

// ================== Solvency Ratios ==================

export function debtToEquity(totalDebt: number, totalEquity: number): RatioResult {
  const value = totalDebt / totalEquity;

  let interpretation: string;
  if (value <= 0.5) {
    interpretation = "Conservative capital structure with low leverage.";
  } else if (value <= 1.0) {
    interpretation = "Moderate leverage. Balanced debt and equity financing.";
  } else if (value <= 2.0) {
    interpretation = "High leverage. Significant debt relative to equity.";
  } else {
    interpretation = "Very high leverage. High financial risk.";
  }

  return {
    value: Math.round(value * 100) / 100,
    formula: "Debt-to-Equity = Total Debt / Total Equity",
    inputs: { totalDebt, totalEquity },
    category: "Solvency",
    interpretation,
    benchmark: "Varies significantly by industry; capital-intensive industries typically higher",
  };
}

export function debtToAssets(totalDebt: number, totalAssets: number): RatioResult {
  const value = totalDebt / totalAssets;

  return {
    value: Math.round(value * 100) / 100,
    formula: "Debt-to-Assets = Total Debt / Total Assets",
    inputs: { totalDebt, totalAssets },
    category: "Solvency",
    interpretation: `${(value * 100).toFixed(0)}% of assets are financed by debt. ${value <= 0.5 ? "Conservative leverage." : value <= 0.7 ? "Moderate leverage." : "High leverage - significant creditor claims on assets."}`,
    benchmark: "Below 50% generally considered conservative",
  };
}

export function interestCoverage(ebit: number, interestExpense: number): RatioResult {
  const value = ebit / interestExpense;

  let interpretation: string;
  if (value >= 5) {
    interpretation = "Strong interest coverage. Easily meets interest obligations.";
  } else if (value >= 3) {
    interpretation = "Adequate coverage. Comfortable margin for interest payments.";
  } else if (value >= 1.5) {
    interpretation = "Thin coverage. Limited margin for earnings decline.";
  } else {
    interpretation = "Weak coverage. Risk of missing interest payments if earnings decline.";
  }

  return {
    value: Math.round(value * 100) / 100,
    formula: "Interest Coverage = EBIT / Interest Expense",
    inputs: { ebit, interestExpense },
    category: "Solvency",
    interpretation,
    benchmark: "3x or higher generally considered adequate",
  };
}

// ================== Profitability Ratios ==================

export function grossMargin(grossProfit: number, revenue: number): RatioResult {
  const value = grossProfit / revenue;

  return {
    value: Math.round(value * 10000) / 10000,
    formula: "Gross Margin = Gross Profit / Revenue",
    inputs: { grossProfit, revenue },
    category: "Profitability",
    interpretation: `${(value * 100).toFixed(2)}% of revenue remains after cost of goods sold. ${value >= 0.4 ? "Strong pricing power or cost efficiency." : value >= 0.2 ? "Moderate gross margins." : "Thin margins - high COGS relative to revenue."}`,
    benchmark: "Varies widely by industry; software often >70%, retail often <30%",
  };
}

export function operatingMargin(operatingIncome: number, revenue: number): RatioResult {
  const value = operatingIncome / revenue;

  return {
    value: Math.round(value * 10000) / 10000,
    formula: "Operating Margin = Operating Income / Revenue",
    inputs: { operatingIncome, revenue },
    category: "Profitability",
    interpretation: `${(value * 100).toFixed(2)}% operating margin. ${value >= 0.2 ? "Excellent operational efficiency." : value >= 0.1 ? "Good operating profitability." : value >= 0.05 ? "Modest operating margins." : "Weak operating performance."}`,
    benchmark: "10-20% is typical for many industries",
  };
}

export function netMargin(netIncome: number, revenue: number): RatioResult {
  const value = netIncome / revenue;

  return {
    value: Math.round(value * 10000) / 10000,
    formula: "Net Margin = Net Income / Revenue",
    inputs: { netIncome, revenue },
    category: "Profitability",
    interpretation: `${(value * 100).toFixed(2)}% of revenue converts to net profit. ${value >= 0.15 ? "Excellent profitability." : value >= 0.05 ? "Healthy net margins." : value >= 0 ? "Thin but positive margins." : "Net loss - spending exceeds revenue."}`,
    benchmark: "5-10% is typical; tech often higher, retail often lower",
  };
}

export function returnOnAssets(netIncome: number, totalAssets: number): RatioResult {
  const value = netIncome / totalAssets;

  return {
    value: Math.round(value * 10000) / 10000,
    formula: "ROA = Net Income / Total Assets",
    inputs: { netIncome, totalAssets },
    category: "Profitability",
    interpretation: `${(value * 100).toFixed(2)}% return on assets. ${value >= 0.1 ? "Excellent asset efficiency." : value >= 0.05 ? "Good asset utilization." : "Low returns on deployed assets."}`,
    benchmark: "5% is average; asset-light businesses often higher",
  };
}

export function returnOnEquity(netIncome: number, shareholdersEquity: number): RatioResult {
  const value = netIncome / shareholdersEquity;

  return {
    value: Math.round(value * 10000) / 10000,
    formula: "ROE = Net Income / Shareholders' Equity",
    inputs: { netIncome, shareholdersEquity },
    category: "Profitability",
    interpretation: `${(value * 100).toFixed(2)}% return on equity. ${value >= 0.2 ? "Excellent returns for shareholders." : value >= 0.15 ? "Strong ROE." : value >= 0.1 ? "Adequate returns." : "Below-average returns on equity."}`,
    benchmark: "15-20% is generally considered strong",
  };
}

export function returnOnInvestedCapital(
  nopat: number,
  investedCapital: number
): RatioResult {
  const value = nopat / investedCapital;

  return {
    value: Math.round(value * 10000) / 10000,
    formula: "ROIC = NOPAT / Invested Capital",
    inputs: { nopat, investedCapital },
    category: "Profitability",
    interpretation: `${(value * 100).toFixed(2)}% return on invested capital. ${value >= 0.15 ? "Creating significant value above cost of capital." : value >= 0.1 ? "Solid returns on capital." : "Compare to WACC to assess value creation."}`,
    benchmark: "Should exceed WACC for value creation",
  };
}

// ================== Efficiency/Turnover Ratios ==================

export function assetTurnover(revenue: number, totalAssets: number): RatioResult {
  const value = revenue / totalAssets;

  return {
    value: Math.round(value * 100) / 100,
    formula: "Asset Turnover = Revenue / Total Assets",
    inputs: { revenue, totalAssets },
    category: "Efficiency",
    interpretation: `Each $1 of assets generates $${value.toFixed(2)} in revenue. ${value >= 2 ? "Highly efficient asset utilization." : value >= 1 ? "Good asset productivity." : "Low asset turnover - may have excess capacity."}`,
    benchmark: "1-2x typical for manufacturing; higher for retail",
  };
}

export function inventoryTurnover(cogs: number, averageInventory: number): RatioResult {
  const value = cogs / averageInventory;
  const daysInInventory = 365 / value;

  return {
    value: Math.round(value * 100) / 100,
    formula: "Inventory Turnover = COGS / Average Inventory",
    inputs: { cogs, averageInventory },
    category: "Efficiency",
    interpretation: `Inventory turns over ${value.toFixed(1)} times per year (${daysInInventory.toFixed(0)} days average holding period). ${value >= 8 ? "Excellent inventory management." : value >= 4 ? "Good turnover." : "Slow-moving inventory."}`,
    benchmark: "4-8x typical; grocery >15x, jewelry <1x",
  };
}

export function receivablesTurnover(
  creditSales: number,
  averageReceivables: number
): RatioResult {
  const value = creditSales / averageReceivables;
  const dso = 365 / value;

  return {
    value: Math.round(value * 100) / 100,
    formula: "Receivables Turnover = Credit Sales / Average Receivables",
    inputs: { creditSales, averageReceivables },
    category: "Efficiency",
    interpretation: `Receivables turn over ${value.toFixed(1)} times per year. Days Sales Outstanding: ${dso.toFixed(0)} days. ${dso <= 30 ? "Excellent collections." : dso <= 45 ? "Good collections." : "Slow collections - review credit policies."}`,
    benchmark: "DSO of 30-45 days typical for B2B",
  };
}

export function payablesTurnover(
  purchases: number,
  averagePayables: number
): RatioResult {
  const value = purchases / averagePayables;
  const dpo = 365 / value;

  return {
    value: Math.round(value * 100) / 100,
    formula: "Payables Turnover = Purchases / Average Payables",
    inputs: { purchases, averagePayables },
    category: "Efficiency",
    interpretation: `Payables turn over ${value.toFixed(1)} times per year. Days Payables Outstanding: ${dpo.toFixed(0)} days. ${dpo >= 45 ? "Effectively using supplier financing." : "Paying suppliers relatively quickly."}`,
    benchmark: "Higher DPO improves working capital but watch supplier relationships",
  };
}

export function cashConversionCycle(
  daysInventory: number,
  daysReceivables: number,
  daysPayables: number
): RatioResult {
  const value = daysInventory + daysReceivables - daysPayables;

  return {
    value: Math.round(value * 10) / 10,
    formula: "CCC = Days Inventory + Days Receivables - Days Payables",
    inputs: { daysInventory, daysReceivables, daysPayables },
    category: "Efficiency",
    interpretation: `Cash cycle is ${value.toFixed(0)} days. ${value < 0 ? "Negative cycle - collecting before paying (excellent working capital efficiency)." : value <= 30 ? "Short cycle - efficient cash management." : value <= 60 ? "Moderate cycle length." : "Long cycle - significant working capital tied up."}`,
    benchmark: "Varies by business model; negative CCC ideal",
  };
}

// ================== Market Ratios ==================

export function priceToEarnings(stockPrice: number, eps: number): RatioResult {
  const value = stockPrice / eps;

  return {
    value: Math.round(value * 100) / 100,
    formula: "P/E = Stock Price / Earnings Per Share",
    inputs: { stockPrice, eps },
    category: "Market",
    interpretation: `Investors pay $${value.toFixed(2)} for each $1 of earnings. ${value > 30 ? "High valuation - growth expectations priced in." : value > 15 ? "Moderate valuation." : value > 0 ? "Low valuation - may be undervalued or facing challenges." : "Negative P/E indicates losses."}`,
    benchmark: "S&P 500 historical average around 15-17x",
  };
}

export function priceToBook(stockPrice: number, bookValuePerShare: number): RatioResult {
  const value = stockPrice / bookValuePerShare;

  return {
    value: Math.round(value * 100) / 100,
    formula: "P/B = Stock Price / Book Value Per Share",
    inputs: { stockPrice, bookValuePerShare },
    category: "Market",
    interpretation: `Trading at ${value.toFixed(2)}x book value. ${value < 1 ? "Below book value - may be undervalued." : value <= 3 ? "Moderate premium to book." : "High premium - significant intangible value or growth expectations."}`,
    benchmark: "1.0-3.0 typical; tech often much higher",
  };
}

export function dividendYield(annualDividend: number, stockPrice: number): RatioResult {
  const value = annualDividend / stockPrice;

  return {
    value: Math.round(value * 10000) / 10000,
    formula: "Dividend Yield = Annual Dividend / Stock Price",
    inputs: { annualDividend, stockPrice },
    category: "Market",
    interpretation: `${(value * 100).toFixed(2)}% dividend yield. ${value >= 0.04 ? "High yield - attractive for income investors but verify sustainability." : value >= 0.02 ? "Moderate yield." : "Low/no yield - company retaining earnings for growth."}`,
    benchmark: "S&P 500 average around 1.5-2%",
  };
}

export function payoutRatio(dividends: number, netIncome: number): RatioResult {
  const value = dividends / netIncome;

  return {
    value: Math.round(value * 10000) / 10000,
    formula: "Payout Ratio = Dividends / Net Income",
    inputs: { dividends, netIncome },
    category: "Market",
    interpretation: `${(value * 100).toFixed(0)}% of earnings paid as dividends. ${value <= 0.3 ? "Conservative payout - room for increases." : value <= 0.6 ? "Moderate payout ratio." : value <= 1 ? "High payout - limited room for increases." : "Paying more than earnings - unsustainable."}`,
    benchmark: "30-50% is typical for mature companies",
  };
}
