/**
 * Time Value of Money calculations
 */

export interface TVMResult {
  value: number;
  formula: string;
  inputs: Record<string, number>;
  explanation: string;
}

/**
 * Present Value of a single future amount
 * PV = FV / (1 + r)^n
 */
export function presentValue(fv: number, rate: number, periods: number): TVMResult {
  const value = fv / Math.pow(1 + rate, periods);
  return {
    value: Math.round(value * 100) / 100,
    formula: "PV = FV / (1 + r)^n",
    inputs: { fv, rate, periods },
    explanation: `The present value of $${fv.toFixed(2)} received in ${periods} periods at ${(rate * 100).toFixed(2)}% per period is $${value.toFixed(2)}`,
  };
}

/**
 * Future Value of a present amount
 * FV = PV × (1 + r)^n
 */
export function futureValue(pv: number, rate: number, periods: number): TVMResult {
  const value = pv * Math.pow(1 + rate, periods);
  return {
    value: Math.round(value * 100) / 100,
    formula: "FV = PV × (1 + r)^n",
    inputs: { pv, rate, periods },
    explanation: `$${pv.toFixed(2)} invested today at ${(rate * 100).toFixed(2)}% per period will grow to $${value.toFixed(2)} in ${periods} periods`,
  };
}

/**
 * Present Value of an ordinary annuity
 * PV = PMT × [(1 - (1 + r)^-n) / r]
 */
export function pvAnnuity(pmt: number, rate: number, periods: number): TVMResult {
  if (rate === 0) {
    return {
      value: pmt * periods,
      formula: "PV = PMT × n (when r = 0)",
      inputs: { pmt, rate, periods },
      explanation: `With 0% interest, the PV of ${periods} payments of $${pmt.toFixed(2)} is simply $${(pmt * periods).toFixed(2)}`,
    };
  }
  const value = pmt * ((1 - Math.pow(1 + rate, -periods)) / rate);
  return {
    value: Math.round(value * 100) / 100,
    formula: "PV = PMT × [(1 - (1 + r)^-n) / r]",
    inputs: { pmt, rate, periods },
    explanation: `The present value of ${periods} payments of $${pmt.toFixed(2)} at ${(rate * 100).toFixed(2)}% per period is $${value.toFixed(2)}`,
  };
}

/**
 * Future Value of an ordinary annuity
 * FV = PMT × [((1 + r)^n - 1) / r]
 */
export function fvAnnuity(pmt: number, rate: number, periods: number): TVMResult {
  if (rate === 0) {
    return {
      value: pmt * periods,
      formula: "FV = PMT × n (when r = 0)",
      inputs: { pmt, rate, periods },
      explanation: `With 0% interest, the FV of ${periods} payments of $${pmt.toFixed(2)} is simply $${(pmt * periods).toFixed(2)}`,
    };
  }
  const value = pmt * ((Math.pow(1 + rate, periods) - 1) / rate);
  return {
    value: Math.round(value * 100) / 100,
    formula: "FV = PMT × [((1 + r)^n - 1) / r]",
    inputs: { pmt, rate, periods },
    explanation: `${periods} payments of $${pmt.toFixed(2)} at ${(rate * 100).toFixed(2)}% per period will accumulate to $${value.toFixed(2)}`,
  };
}

/**
 * Present Value of a perpetuity
 * PV = PMT / r
 */
export function perpetuity(pmt: number, rate: number): TVMResult {
  if (rate === 0) {
    throw new Error("Cannot calculate perpetuity with 0% interest rate");
  }
  const value = pmt / rate;
  return {
    value: Math.round(value * 100) / 100,
    formula: "PV = PMT / r",
    inputs: { pmt, rate },
    explanation: `A perpetual payment of $${pmt.toFixed(2)} per period at ${(rate * 100).toFixed(2)}% has a present value of $${value.toFixed(2)}`,
  };
}

/**
 * Present Value of a growing perpetuity
 * PV = PMT / (r - g)
 */
export function growingPerpetuity(pmt: number, rate: number, growthRate: number): TVMResult {
  if (growthRate >= rate) {
    throw new Error("Growth rate must be less than discount rate for growing perpetuity");
  }
  const value = pmt / (rate - growthRate);
  return {
    value: Math.round(value * 100) / 100,
    formula: "PV = PMT / (r - g)",
    inputs: { pmt, rate, growthRate },
    explanation: `A payment of $${pmt.toFixed(2)} growing at ${(growthRate * 100).toFixed(2)}% perpetually, discounted at ${(rate * 100).toFixed(2)}%, has a PV of $${value.toFixed(2)}`,
  };
}

/**
 * Calculate periodic payment for an annuity (loan payment)
 * PMT = PV × [r / (1 - (1 + r)^-n)]
 */
export function annuityPayment(pv: number, rate: number, periods: number): TVMResult {
  if (rate === 0) {
    const value = pv / periods;
    return {
      value: Math.round(value * 100) / 100,
      formula: "PMT = PV / n (when r = 0)",
      inputs: { pv, rate, periods },
      explanation: `With 0% interest, a loan of $${pv.toFixed(2)} requires ${periods} payments of $${value.toFixed(2)}`,
    };
  }
  const value = pv * (rate / (1 - Math.pow(1 + rate, -periods)));
  return {
    value: Math.round(value * 100) / 100,
    formula: "PMT = PV × [r / (1 - (1 + r)^-n)]",
    inputs: { pv, rate, periods },
    explanation: `A loan of $${pv.toFixed(2)} at ${(rate * 100).toFixed(2)}% for ${periods} periods requires payments of $${value.toFixed(2)}`,
  };
}

/**
 * Effective Annual Rate from nominal rate
 * EAR = (1 + r/m)^m - 1
 */
export function effectiveAnnualRate(nominalRate: number, compoundingPeriods: number): TVMResult {
  const value = Math.pow(1 + nominalRate / compoundingPeriods, compoundingPeriods) - 1;
  return {
    value: Math.round(value * 10000) / 10000,
    formula: "EAR = (1 + r/m)^m - 1",
    inputs: { nominalRate, compoundingPeriods },
    explanation: `A nominal rate of ${(nominalRate * 100).toFixed(2)}% compounded ${compoundingPeriods} times per year equals an EAR of ${(value * 100).toFixed(2)}%`,
  };
}
