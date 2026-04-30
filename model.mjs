const FORECAST_HORIZON = 5;

const DEFAULT_TEMPLATE = {
  meta: {
    companyName: "Atlas Infrastructure",
    currency: "USD",
    baseYear: 2025,
  },
  profile: {
    revenue: 420,
    cash: 32,
    debt: 140,
    shares: 82,
    ppne: 165,
  },
  current: {
    operatingMargin: 16,
    capexPercent: 6,
    nwcPercent: 9,
  },
  drivers: {
    growth: [14, 12, 10, 8, 6],
    operatingMargin: [17, 18, 19, 20, 20.5],
    capexPercent: [6.2, 5.8, 5.5, 5.1, 4.8],
    nwcPercent: [9.3, 9.5, 9.7, 9.8, 10],
  },
  assumptions: {
    taxRate: 25,
    depreciationLife: 8,
    interestRate: 5.5,
    wacc: 9,
    terminalGrowth: 3,
    forecastYears: FORECAST_HORIZON,
  },
};

export const PRESETS = {
  infrastructure: {
    meta: {
      companyName: "Atlas Infrastructure",
      currency: "USD",
      baseYear: 2025,
    },
    profile: {
      revenue: 420,
      cash: 32,
      debt: 140,
      shares: 82,
      ppne: 165,
    },
    current: {
      operatingMargin: 16,
      capexPercent: 6,
      nwcPercent: 9,
    },
    drivers: {
      growth: [14, 12, 10, 8, 6],
      operatingMargin: [17, 18, 19, 20, 20.5],
      capexPercent: [6.2, 5.8, 5.5, 5.1, 4.8],
      nwcPercent: [9.3, 9.5, 9.7, 9.8, 10],
    },
    assumptions: {
      taxRate: 25,
      depreciationLife: 8,
      interestRate: 5.5,
      wacc: 9,
      terminalGrowth: 3,
      forecastYears: FORECAST_HORIZON,
    },
  },
  software: {
    meta: {
      companyName: "Nimbus Software",
      currency: "USD",
      baseYear: 2025,
    },
    profile: {
      revenue: 260,
      cash: 58,
      debt: 18,
      shares: 115,
      ppne: 26,
    },
    current: {
      operatingMargin: 18,
      capexPercent: 2.8,
      nwcPercent: 1.5,
    },
    drivers: {
      growth: [24, 20, 16, 13, 11],
      operatingMargin: [20, 23, 26, 28, 30],
      capexPercent: [2.8, 2.7, 2.6, 2.5, 2.4],
      nwcPercent: [1.8, 2, 2.1, 2.2, 2.2],
    },
    assumptions: {
      taxRate: 24,
      depreciationLife: 5,
      interestRate: 4.5,
      wacc: 10,
      terminalGrowth: 3.5,
      forecastYears: FORECAST_HORIZON,
    },
  },
  industrial: {
    meta: {
      companyName: "Summit Industrial",
      currency: "USD",
      baseYear: 2025,
    },
    profile: {
      revenue: 780,
      cash: 40,
      debt: 210,
      shares: 70,
      ppne: 250,
    },
    current: {
      operatingMargin: 13,
      capexPercent: 4.2,
      nwcPercent: 12,
    },
    drivers: {
      growth: [9, 8, 7, 6, 5],
      operatingMargin: [13.5, 14.2, 14.8, 15.2, 15.5],
      capexPercent: [4.4, 4.2, 4.1, 4, 3.9],
      nwcPercent: [12.2, 12.3, 12.4, 12.5, 12.5],
    },
    assumptions: {
      taxRate: 26,
      depreciationLife: 9,
      interestRate: 5.8,
      wacc: 9.3,
      terminalGrowth: 2.5,
      forecastYears: FORECAST_HORIZON,
    },
  },
  consumer: {
    meta: {
      companyName: "Harbor Consumer",
      currency: "USD",
      baseYear: 2025,
    },
    profile: {
      revenue: 560,
      cash: 28,
      debt: 96,
      shares: 64,
      ppne: 88,
    },
    current: {
      operatingMargin: 11,
      capexPercent: 3.5,
      nwcPercent: 7.8,
    },
    drivers: {
      growth: [8, 7, 6, 5, 4],
      operatingMargin: [11.4, 11.8, 12.1, 12.4, 12.6],
      capexPercent: [3.6, 3.5, 3.4, 3.3, 3.2],
      nwcPercent: [8, 8.1, 8.2, 8.2, 8.3],
    },
    assumptions: {
      taxRate: 25,
      depreciationLife: 7,
      interestRate: 5.2,
      wacc: 8.8,
      terminalGrowth: 2.5,
      forecastYears: FORECAST_HORIZON,
    },
  },
};

export const DEFAULT_STATE = normalizeState(PRESETS.infrastructure);

export function createStateFromPreset(key = "infrastructure") {
  return normalizeState(clone(PRESETS[key] || PRESETS.infrastructure));
}

export function getForecastYears(state) {
  const normalized = normalizeState(state);
  return Array.from(
    { length: normalized.assumptions.forecastYears },
    (_, index) => normalized.meta.baseYear + index + 1
  );
}

export function normalizeState(inputState = {}) {
  const merged = deepMerge(clone(DEFAULT_TEMPLATE), clone(inputState));
  const forecastYears = FORECAST_HORIZON;

  return {
    meta: {
      companyName: sanitizeString(
        merged.meta?.companyName,
        DEFAULT_TEMPLATE.meta.companyName
      ),
      currency: sanitizeCurrency(
        merged.meta?.currency,
        DEFAULT_TEMPLATE.meta.currency
      ),
      baseYear: Math.round(
        sanitizeNumber(merged.meta?.baseYear, DEFAULT_TEMPLATE.meta.baseYear, 2000, 2100)
      ),
    },
    profile: {
      revenue: sanitizeNumber(merged.profile?.revenue, DEFAULT_TEMPLATE.profile.revenue, 0),
      cash: sanitizeNumber(merged.profile?.cash, DEFAULT_TEMPLATE.profile.cash, -10000),
      debt: sanitizeNumber(merged.profile?.debt, DEFAULT_TEMPLATE.profile.debt, 0),
      shares: sanitizeNumber(merged.profile?.shares, DEFAULT_TEMPLATE.profile.shares, 0.1),
      ppne: sanitizeNumber(merged.profile?.ppne, DEFAULT_TEMPLATE.profile.ppne, 0),
    },
    current: {
      operatingMargin: sanitizeNumber(
        merged.current?.operatingMargin,
        DEFAULT_TEMPLATE.current.operatingMargin,
        -50,
        80
      ),
      capexPercent: sanitizeNumber(
        merged.current?.capexPercent,
        DEFAULT_TEMPLATE.current.capexPercent,
        0,
        40
      ),
      nwcPercent: sanitizeNumber(
        merged.current?.nwcPercent,
        DEFAULT_TEMPLATE.current.nwcPercent,
        -20,
        40
      ),
    },
    drivers: {
      growth: sanitizeArray(
        merged.drivers?.growth,
        DEFAULT_TEMPLATE.drivers.growth,
        forecastYears,
        -50,
        80
      ),
      operatingMargin: sanitizeArray(
        merged.drivers?.operatingMargin,
        DEFAULT_TEMPLATE.drivers.operatingMargin,
        forecastYears,
        -50,
        80
      ),
      capexPercent: sanitizeArray(
        merged.drivers?.capexPercent,
        DEFAULT_TEMPLATE.drivers.capexPercent,
        forecastYears,
        0,
        40
      ),
      nwcPercent: sanitizeArray(
        merged.drivers?.nwcPercent,
        DEFAULT_TEMPLATE.drivers.nwcPercent,
        forecastYears,
        -20,
        40
      ),
    },
    assumptions: {
      taxRate: sanitizeNumber(
        merged.assumptions?.taxRate,
        DEFAULT_TEMPLATE.assumptions.taxRate,
        0,
        50
      ),
      depreciationLife: Math.round(
        sanitizeNumber(
          merged.assumptions?.depreciationLife,
          DEFAULT_TEMPLATE.assumptions.depreciationLife,
          2,
          25
        )
      ),
      interestRate: sanitizeNumber(
        merged.assumptions?.interestRate,
        DEFAULT_TEMPLATE.assumptions.interestRate,
        0,
        25
      ),
      wacc: sanitizeNumber(
        merged.assumptions?.wacc,
        DEFAULT_TEMPLATE.assumptions.wacc,
        1,
        25
      ),
      terminalGrowth: sanitizeNumber(
        merged.assumptions?.terminalGrowth,
        DEFAULT_TEMPLATE.assumptions.terminalGrowth,
        -2,
        8
      ),
      forecastYears,
    },
  };
}

export function buildModel(inputState) {
  const state = normalizeState(inputState);
  const taxRate = toPercent(state.assumptions.taxRate);
  const interestRate = toPercent(state.assumptions.interestRate);
  const depreciationLife = state.assumptions.depreciationLife;
  const forecastYears = getForecastYears(state);

  const openingNwc = state.profile.revenue * toPercent(state.current.nwcPercent);
  const openingDepreciation = state.profile.ppne / depreciationLife;
  const openingEbit = state.profile.revenue * toPercent(state.current.operatingMargin);
  const openingEbitda = openingEbit + openingDepreciation;
  const openingInterest = state.profile.debt * interestRate;
  const openingEbt = openingEbit - openingInterest;
  const openingTaxes = calculateTaxes(openingEbt, taxRate);
  const openingNetIncome = openingEbt - openingTaxes;
  const openingCapex = state.profile.revenue * toPercent(state.current.capexPercent);
  const openingCash = state.profile.cash;
  const openingDebt = state.profile.debt;
  const openingEquity = openingCash + openingNwc + state.profile.ppne - openingDebt;
  const openingUfcf =
    openingEbit * (1 - taxRate) + openingDepreciation - openingCapex;

  const opening = {
    year: state.meta.baseYear,
    label: `FY${state.meta.baseYear}`,
    revenue: state.profile.revenue,
    growth: null,
    operatingMargin: toPercent(state.current.operatingMargin),
    capexPercent: toPercent(state.current.capexPercent),
    nwcPercent: toPercent(state.current.nwcPercent),
    ebitda: openingEbitda,
    ebitdaMargin: openingEbitda / safeDivisor(state.profile.revenue),
    depreciation: openingDepreciation,
    ebit: openingEbit,
    interest: openingInterest,
    ebt: openingEbt,
    taxes: openingTaxes,
    netIncome: openingNetIncome,
    nwc: openingNwc,
    changeNwc: 0,
    cashFlowNwc: 0,
    cfo: openingNetIncome + openingDepreciation,
    capex: openingCapex,
    ufcf: openingUfcf,
    changeInCash: 0,
    cash: openingCash,
    ppne: state.profile.ppne,
    debt: openingDebt,
    equity: openingEquity,
    totalAssets: openingCash + openingNwc + state.profile.ppne,
    liabilitiesPlusEquity: openingDebt + openingEquity,
    balanceDelta: 0,
    interestCoverage:
      openingInterest === 0 ? null : openingEbit / safeDivisor(openingInterest),
  };

  const depreciationSchedule = [
    {
      annualDep: openingDepreciation,
      remainingYears: depreciationLife,
    },
  ];

  let previous = {
    revenue: opening.revenue,
    cash: opening.cash,
    debt: opening.debt,
    equity: opening.equity,
    ppne: opening.ppne,
    nwc: opening.nwc,
  };

  const forecast = forecastYears.map((year, index) => {
    const growth = toPercent(state.drivers.growth[index]);
    const operatingMargin = toPercent(state.drivers.operatingMargin[index]);
    const capexPercent = toPercent(state.drivers.capexPercent[index]);
    const nwcPercent = toPercent(state.drivers.nwcPercent[index]);

    const revenue = previous.revenue * (1 + growth);
    const capex = revenue * capexPercent;

    depreciationSchedule.push({
      annualDep: capex / depreciationLife,
      remainingYears: depreciationLife,
    });

    const depreciation = depreciationSchedule.reduce((sum, tranche) => {
      if (tranche.remainingYears > 0) {
        return sum + tranche.annualDep;
      }
      return sum;
    }, 0);

    depreciationSchedule.forEach((tranche) => {
      if (tranche.remainingYears > 0) {
        tranche.remainingYears -= 1;
      }
    });

    const ebit = revenue * operatingMargin;
    const ebitda = ebit + depreciation;
    const interest = previous.debt * interestRate;
    const ebt = ebit - interest;
    const taxes = calculateTaxes(ebt, taxRate);
    const netIncome = ebt - taxes;
    const nwc = revenue * nwcPercent;
    const changeNwc = nwc - previous.nwc;
    const cashFlowNwc = -changeNwc;
    const cfo = netIncome + depreciation + cashFlowNwc;
    const ufcf = ebit * (1 - taxRate) + depreciation - capex - changeNwc;
    const changeInCash = cfo - capex;
    const cash = previous.cash + changeInCash;
    const ppne = previous.ppne + capex - depreciation;
    const equity = previous.equity + netIncome;
    const totalAssets = cash + nwc + ppne;
    const liabilitiesPlusEquity = previous.debt + equity;
    const balanceDelta = totalAssets - liabilitiesPlusEquity;

    const row = {
      year,
      label: `FY${year}`,
      revenue,
      growth,
      operatingMargin,
      capexPercent,
      nwcPercent,
      ebitda,
      ebitdaMargin: ebitda / safeDivisor(revenue),
      depreciation,
      ebit,
      interest,
      ebt,
      taxes,
      netIncome,
      nwc,
      changeNwc,
      cashFlowNwc,
      cfo,
      capex,
      ufcf,
      changeInCash,
      cash,
      ppne,
      debt: previous.debt,
      equity,
      totalAssets,
      liabilitiesPlusEquity,
      balanceDelta,
      interestCoverage:
        interest === 0 ? null : ebit / safeDivisor(interest),
    };

    previous = {
      revenue,
      cash,
      debt: previous.debt,
      equity,
      ppne,
      nwc,
    };

    return row;
  });

  const dcf = calculateDcf(forecast, state);

  return {
    state,
    opening,
    forecast,
    allPeriods: [opening, ...forecast],
    dcf,
    summary: buildSummary(opening, forecast, dcf, state),
    notes: buildNotes(opening, forecast, dcf),
    diagnostics: buildDiagnostics(forecast, dcf),
  };
}

export function buildScenarioSet(inputState) {
  const baseState = normalizeState(inputState);
  const scenarios = [
    {
      key: "downside",
      label: "Downside",
      adjustments: {
        growth: -2,
        operatingMargin: -1.5,
        capexPercent: 0.75,
        nwcPercent: 0.5,
        wacc: 1,
        terminalGrowth: -0.5,
      },
    },
    {
      key: "base",
      label: "Base",
      adjustments: {},
    },
    {
      key: "upside",
      label: "Upside",
      adjustments: {
        growth: 2,
        operatingMargin: 1.5,
        capexPercent: -0.5,
        nwcPercent: -0.25,
        wacc: -0.75,
        terminalGrowth: 0.25,
      },
    },
  ];

  return scenarios.map((scenario) => {
    const variantState =
      scenario.key === "base"
        ? baseState
        : applyScenarioAdjustments(baseState, scenario.adjustments);
    return {
      key: scenario.key,
      label: scenario.label,
      model: buildModel(variantState),
    };
  });
}

export function buildSensitivityMatrix(model) {
  const waccBase = model.state.assumptions.wacc;
  const terminalBase = model.state.assumptions.terminalGrowth;
  const waccValues = [-1, -0.5, 0, 0.5, 1].map((delta) =>
    roundValue(clamp(waccBase + delta, 1, 25), 2)
  );
  const terminalValues = [-1, -0.5, 0, 0.5, 1].map((delta) =>
    roundValue(clamp(terminalBase + delta, -2, 8), 2)
  );

  const grid = waccValues.map((wacc) =>
    terminalValues.map((terminalGrowth) => {
      if (terminalGrowth >= wacc) {
        return null;
      }
      const valuation = calculateDcf(model.forecast, model.state, {
        wacc,
        terminalGrowth,
      });
      return valuation.impliedSharePrice;
    })
  );

  return {
    waccValues,
    terminalValues,
    grid,
  };
}

function calculateDcf(forecast, state, overrides = {}) {
  const wacc = toPercent(overrides.wacc ?? state.assumptions.wacc);
  const terminalGrowth = toPercent(
    overrides.terminalGrowth ?? state.assumptions.terminalGrowth
  );

  const rows = forecast.map((period, index) => {
    const discountFactor = 1 / Math.pow(1 + wacc, index + 1);
    const pvUfcf = period.ufcf * discountFactor;
    return {
      year: period.year,
      label: period.label,
      period: index + 1,
      revenue: period.revenue,
      ufcf: period.ufcf,
      discountFactor,
      pvUfcf,
    };
  });

  const lastPeriod = forecast[forecast.length - 1];
  const terminalFcf = lastPeriod ? lastPeriod.ufcf * (1 + terminalGrowth) : null;
  const terminalValue =
    lastPeriod && terminalGrowth < wacc
      ? terminalFcf / (wacc - terminalGrowth)
      : null;
  const terminalDiscountFactor = rows.length
    ? rows[rows.length - 1].discountFactor
    : null;
  const pvTerminalValue =
    terminalValue !== null && terminalDiscountFactor !== null
      ? terminalValue * terminalDiscountFactor
      : null;
  const presentValueOfForecast = rows.reduce((sum, row) => sum + row.pvUfcf, 0);
  const enterpriseValue =
    pvTerminalValue === null ? null : presentValueOfForecast + pvTerminalValue;
  const equityValue =
    enterpriseValue === null
      ? null
      : enterpriseValue + state.profile.cash - state.profile.debt;
  const impliedSharePrice =
    equityValue === null ? null : equityValue / safeDivisor(state.profile.shares);
  const nextYear = forecast[0];
  const terminalWeight =
    enterpriseValue && pvTerminalValue !== null
      ? pvTerminalValue / safeDivisor(enterpriseValue)
      : null;

  return {
    wacc,
    terminalGrowth,
    rows,
    terminalFcf,
    terminalValue,
    pvTerminalValue,
    presentValueOfForecast,
    enterpriseValue,
    equityValue,
    impliedSharePrice,
    terminalWeight,
    evToNtmRevenue:
      enterpriseValue && nextYear ? enterpriseValue / safeDivisor(nextYear.revenue) : null,
    evToNtmEbitda:
      enterpriseValue && nextYear ? enterpriseValue / safeDivisor(nextYear.ebitda) : null,
  };
}

function buildSummary(opening, forecast, dcf, state) {
  const last = forecast[forecast.length - 1];
  const revenueCagr =
    last && opening.revenue > 0
      ? Math.pow(last.revenue / opening.revenue, 1 / forecast.length) - 1
      : null;
  const marginDeltaBps =
    last !== undefined
      ? (last.operatingMargin - opening.operatingMargin) * 10000
      : null;
  const cashPositive = forecast.every((period) => period.cash >= 0);

  return {
    revenueCagr,
    endingRevenue: last?.revenue ?? null,
    endingCash: last?.cash ?? null,
    endingEbitMargin: last?.operatingMargin ?? null,
    endingUfcfMargin: last ? last.ufcf / safeDivisor(last.revenue) : null,
    marginDeltaBps,
    cashPositive,
    enterpriseValue: dcf.enterpriseValue,
    equityValue: dcf.equityValue,
    impliedSharePrice: dcf.impliedSharePrice,
    evToNtmRevenue: dcf.evToNtmRevenue,
    evToNtmEbitda: dcf.evToNtmEbitda,
    terminalWeight: dcf.terminalWeight,
    currentNetDebt: state.profile.debt - state.profile.cash,
  };
}

function buildNotes(opening, forecast, dcf) {
  const last = forecast[forecast.length - 1];
  const revenueCagr =
    last && opening.revenue > 0
      ? Math.pow(last.revenue / opening.revenue, 1 / forecast.length) - 1
      : 0;
  const marginDeltaBps = last
    ? (last.operatingMargin - opening.operatingMargin) * 10000
    : 0;
  const cashPositive = forecast.every((period) => period.cash >= 0);
  const endingUfcfMargin = last ? last.ufcf / safeDivisor(last.revenue) : 0;
  const terminalWeight = dcf.terminalWeight ?? 0;

  const marginDirection =
    marginDeltaBps >= 0
      ? `expands by ${Math.round(marginDeltaBps)} bps`
      : `compresses by ${Math.abs(Math.round(marginDeltaBps))} bps`;

  return [
    `Revenue compounds at ${formatPercentValue(
      revenueCagr
    )} across the forecast while EBIT margin ${marginDirection}.`,
    `Unlevered free cash flow lands at ${formatPercentValue(
      endingUfcfMargin
    )} of revenue in the terminal year, and cash ${
      cashPositive ? "stays positive" : "dips negative"
    } through the projection.`,
    `Terminal value accounts for ${formatPercentValue(
      terminalWeight
    )} of enterprise value, which is a useful check on how much of the valuation is driven by the long tail.`,
  ];
}

function buildDiagnostics(forecast, dcf) {
  const diagnostics = [];
  const cashTurnsNegative = forecast.some((period) => period.cash < 0);
  const weakCoverage = forecast.some(
    (period) =>
      period.interestCoverage !== null && period.interestCoverage < 2
  );
  const balanceDrift = forecast.some(
    (period) => Math.abs(period.balanceDelta) > 0.25
  );
  const negativeTerminalCashFlow = forecast[forecast.length - 1]?.ufcf < 0;

  if (dcf.enterpriseValue === null || dcf.terminalValue === null) {
    diagnostics.push({
      tone: "alert",
      message:
        "Terminal growth must remain below WACC for a valid perpetuity-based DCF.",
    });
  }

  if (cashTurnsNegative) {
    diagnostics.push({
      tone: "warning",
      message:
        "At least one forecast year runs negative cash. Add financing, reduce reinvestment, or soften the ramp.",
    });
  }

  if (weakCoverage) {
    diagnostics.push({
      tone: "warning",
      message:
        "Interest coverage falls below 2.0x in part of the forecast, which is worth flagging before sharing the case.",
    });
  }

  if (negativeTerminalCashFlow) {
    diagnostics.push({
      tone: "warning",
      message:
        "Free cash flow is still negative in the terminal year, so the DCF is leaning on an unfinished operating ramp.",
    });
  }

  if (balanceDrift) {
    diagnostics.push({
      tone: "alert",
      message:
        "Balance sheet drift is above tolerance in at least one forecast year. Review linked assumptions before exporting.",
    });
  }

  if (!diagnostics.length) {
    diagnostics.push({
      tone: "good",
      message:
        "The model stays in balance, keeps cash positive, and maintains a valid DCF setup under the current assumptions.",
    });
  }

  return diagnostics;
}

function applyScenarioAdjustments(baseState, adjustments) {
  const nextState = clone(baseState);
  nextState.drivers.growth = nextState.drivers.growth.map((value) =>
    roundValue(clamp(value + (adjustments.growth || 0), -50, 80), 2)
  );
  nextState.drivers.operatingMargin = nextState.drivers.operatingMargin.map((value) =>
    roundValue(clamp(value + (adjustments.operatingMargin || 0), -50, 80), 2)
  );
  nextState.drivers.capexPercent = nextState.drivers.capexPercent.map((value) =>
    roundValue(clamp(value + (adjustments.capexPercent || 0), 0, 40), 2)
  );
  nextState.drivers.nwcPercent = nextState.drivers.nwcPercent.map((value) =>
    roundValue(clamp(value + (adjustments.nwcPercent || 0), -20, 40), 2)
  );
  nextState.assumptions.wacc = roundValue(
    clamp(nextState.assumptions.wacc + (adjustments.wacc || 0), 1, 25),
    2
  );
  nextState.assumptions.terminalGrowth = roundValue(
    clamp(
      nextState.assumptions.terminalGrowth + (adjustments.terminalGrowth || 0),
      -2,
      8
    ),
    2
  );
  return nextState;
}

function calculateTaxes(ebt, taxRate) {
  return Math.max(ebt, 0) * taxRate;
}

function sanitizeArray(values, fallback, length, min, max) {
  const base = Array.isArray(values) ? values : fallback;
  return Array.from({ length }, (_, index) =>
    sanitizeNumber(base[index], fallback[index], min, max)
  );
}

function sanitizeCurrency(value, fallback) {
  const allowed = new Set(["USD", "EUR", "GBP"]);
  return allowed.has(value) ? value : fallback;
}

function sanitizeString(value, fallback) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function sanitizeNumber(value, fallback, min = -Infinity, max = Infinity) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return clamp(numeric, min, max);
}

function deepMerge(base, override) {
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return override ?? base;
  }

  const merged = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (Array.isArray(value)) {
      merged[key] = [...value];
    } else if (isPlainObject(value) && isPlainObject(base[key])) {
      merged[key] = deepMerge(base[key], value);
    } else if (value !== undefined) {
      merged[key] = value;
    }
  }
  return merged;
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function safeDivisor(value) {
  return Math.abs(value) < 1e-9 ? 1e-9 : value;
}

function toPercent(value) {
  return value / 100;
}

function roundValue(value, decimals = 1) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function formatPercentValue(value) {
  return `${roundValue(value * 100, 1)}%`;
}
