import {
  DEFAULT_STATE,
  PRESETS,
  buildModel,
  buildScenarioSet,
  buildSensitivityMatrix,
  createStateFromPreset,
  getForecastYears,
  normalizeState,
} from "./model.mjs";

const STORAGE_KEY = "modelpilot-financial-model-v1";
const TABS = [
  { key: "income", label: "Income Statement" },
  { key: "balance", label: "Balance Sheet" },
  { key: "cashflow", label: "Cash Flow" },
  { key: "dcf", label: "DCF Output" },
];
const PRESET_LABELS = {
  infrastructure: "Infrastructure",
  software: "Software",
  industrial: "Industrial",
  consumer: "Consumer",
};
const CURRENCY_OPTIONS = ["USD", "EUR", "GBP"];

const uiState = loadUiState();

const elements = {
  heroMetrics: document.getElementById("heroMetrics"),
  presetButtons: document.getElementById("presetButtons"),
  saveStatus: document.getElementById("saveStatus"),
  exportFeedback: document.getElementById("exportFeedback"),
  companyInputs: document.getElementById("companyInputs"),
  driverTableMount: document.getElementById("driverTableMount"),
  assumptionInputs: document.getElementById("assumptionInputs"),
  statementTabs: document.getElementById("statementTabs"),
  summaryStrip: document.getElementById("summaryStrip"),
  chartMount: document.getElementById("chartMount"),
  notesMount: document.getElementById("notesMount"),
  scenarioMount: document.getElementById("scenarioMount"),
  sensitivityMount: document.getElementById("sensitivityMount"),
  statementMount: document.getElementById("statementMount"),
};

init();

function init() {
  bindEvents();
  render();
}

function bindEvents() {
  document.body.addEventListener("input", handleFieldUpdate);
  document.body.addEventListener("change", handleFieldUpdate);
  document.body.addEventListener("click", handleClick);
}

function handleFieldUpdate(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement) || !target.dataset.target) {
    return;
  }

  updateStateValue(target.dataset.target, target.dataset.index, target.value);
  uiState.modelState = normalizeState(uiState.modelState);
  persistState();
  render();
}

function handleClick(event) {
  const trigger = event.target.closest("button");
  if (!trigger) {
    return;
  }

  if (trigger.dataset.preset) {
    uiState.activePreset = trigger.dataset.preset;
    uiState.modelState = createStateFromPreset(uiState.activePreset);
    setSaveStatus("Loaded preset and saved locally.");
    hideFeedback();
    persistState();
    render();
    return;
  }

  if (trigger.dataset.tab) {
    uiState.activeTab = trigger.dataset.tab;
    render();
    return;
  }

  if (trigger.id === "resetModelBtn") {
    const confirmed = window.confirm(
      "Reset the model back to the default infrastructure template?"
    );
    if (!confirmed) {
      return;
    }
    uiState.activePreset = "infrastructure";
    uiState.modelState = normalizeState(DEFAULT_STATE);
    setSaveStatus("Model reset and saved locally.");
    hideFeedback();
    persistState();
    render();
    return;
  }

  if (trigger.id === "exportExcelBtn") {
    const payload = buildRenderPayload();
    exportExcel(payload);
    return;
  }

  if (trigger.id === "exportPdfBtn") {
    const payload = buildRenderPayload();
    exportPdf(payload);
  }
}

function render() {
  const payload = buildRenderPayload();
  renderHeroMetrics(payload);
  renderPresetButtons();
  renderInputs(payload.model);
  renderTabs();
  renderSummaryStrip(payload);
  renderChart(payload.model);
  renderNotes(payload.model);
  renderScenarioRange(payload.scenarios, payload.model.state.meta.currency);
  renderSensitivity(payload);
  renderStatement(payload);
}

function buildRenderPayload() {
  const model = buildModel(uiState.modelState);
  const scenarios = buildScenarioSet(uiState.modelState);
  const sensitivity = buildSensitivityMatrix(model);
  return { model, scenarios, sensitivity };
}

function renderHeroMetrics({ model }) {
  const currency = model.state.meta.currency;
  const cards = [
    {
      caption: "Enterprise value",
      value: formatMoney(model.summary.enterpriseValue, currency),
      footnote: `${currency} mm, perpetuity DCF`,
      className: "metric-card accent",
    },
    {
      caption: "Implied value / share",
      value: formatMoney(model.summary.impliedSharePrice, currency, 2),
      footnote: "Equity value divided by diluted shares",
      className: "metric-card",
    },
    {
      caption: "5Y revenue CAGR",
      value: formatPercent(model.summary.revenueCagr),
      footnote: `${model.opening.label} to ${model.forecast[model.forecast.length - 1].label}`,
      className: "metric-card warm",
    },
    {
      caption: "Terminal value weight",
      value: formatPercent(model.summary.terminalWeight),
      footnote: "Share of enterprise value",
      className: "metric-card",
    },
  ];

  elements.heroMetrics.innerHTML = cards
    .map(
      (card) => `
        <div class="${card.className}">
          <p class="metric-caption">${card.caption}</p>
          <p class="metric-value">${card.value}</p>
          <p class="metric-caption">${card.footnote}</p>
        </div>
      `
    )
    .join("");
}

function renderPresetButtons() {
  elements.presetButtons.innerHTML = Object.keys(PRESETS)
    .map((key) => {
      const activeClass = uiState.activePreset === key ? "active" : "";
      return `
        <button class="preset-chip ${activeClass}" type="button" data-preset="${key}">
          ${PRESET_LABELS[key]}
        </button>
      `;
    })
    .join("");
}

function renderInputs(model) {
  const years = getForecastYears(model.state);
  elements.companyInputs.innerHTML = [
    renderTextField("Company name", "meta.companyName", model.state.meta.companyName, {
      span: true,
    }),
    renderCurrencyField(model.state.meta.currency),
    renderNumberField("Base year", "meta.baseYear", model.state.meta.baseYear, {
      step: 1,
      min: 2000,
      max: 2100,
    }),
    renderNumberField("Current revenue", "profile.revenue", model.state.profile.revenue, {
      unit: `${model.state.meta.currency} mm`,
      step: 1,
      min: 0,
    }),
    renderNumberField("Cash", "profile.cash", model.state.profile.cash, {
      unit: `${model.state.meta.currency} mm`,
      step: 0.5,
    }),
    renderNumberField("Debt", "profile.debt", model.state.profile.debt, {
      unit: `${model.state.meta.currency} mm`,
      step: 0.5,
      min: 0,
    }),
    renderNumberField("Shares outstanding", "profile.shares", model.state.profile.shares, {
      unit: "mm",
      step: 0.1,
      min: 0,
    }),
    renderNumberField("Opening net PP&E", "profile.ppne", model.state.profile.ppne, {
      unit: `${model.state.meta.currency} mm`,
      step: 0.5,
      min: 0,
    }),
    renderNumberField(
      "Current operating margin",
      "current.operatingMargin",
      model.state.current.operatingMargin,
      { unit: "%", step: 0.1 }
    ),
    renderNumberField(
      "Current capex / revenue",
      "current.capexPercent",
      model.state.current.capexPercent,
      { unit: "%", step: 0.1, min: 0 }
    ),
    renderNumberField(
      "Current working capital / revenue",
      "current.nwcPercent",
      model.state.current.nwcPercent,
      { unit: "%", step: 0.1 }
    ),
  ].join("");

  elements.driverTableMount.innerHTML = `
    <div class="driver-table-wrap">
      <table class="driver-table">
        <thead>
          <tr>
            <th>Driver</th>
            ${years.map((year) => `<th>FY${year}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${renderDriverRow("Revenue growth", "drivers.growth", model.state.drivers.growth, "%")}
          ${renderDriverRow(
            "Operating margin",
            "drivers.operatingMargin",
            model.state.drivers.operatingMargin,
            "%"
          )}
          ${renderDriverRow(
            "Capex / revenue",
            "drivers.capexPercent",
            model.state.drivers.capexPercent,
            "%"
          )}
          ${renderDriverRow(
            "Working capital / revenue",
            "drivers.nwcPercent",
            model.state.drivers.nwcPercent,
            "%"
          )}
        </tbody>
      </table>
    </div>
    <p class="table-unit">${model.state.meta.currency} values are shown in millions.</p>
  `;

  elements.assumptionInputs.innerHTML = [
    renderNumberField("Tax rate", "assumptions.taxRate", model.state.assumptions.taxRate, {
      unit: "%",
      step: 0.1,
      min: 0,
      max: 50,
    }),
    renderNumberField(
      "Depreciation life",
      "assumptions.depreciationLife",
      model.state.assumptions.depreciationLife,
      {
        unit: "years",
        step: 1,
        min: 2,
        max: 25,
      }
    ),
    renderNumberField(
      "Interest rate on debt",
      "assumptions.interestRate",
      model.state.assumptions.interestRate,
      { unit: "%", step: 0.1, min: 0, max: 25 }
    ),
    renderNumberField("WACC", "assumptions.wacc", model.state.assumptions.wacc, {
      unit: "%",
      step: 0.1,
      min: 1,
      max: 25,
    }),
    renderNumberField(
      "Terminal growth",
      "assumptions.terminalGrowth",
      model.state.assumptions.terminalGrowth,
      {
        unit: "%",
        step: 0.1,
        min: -2,
        max: 8,
      }
    ),
  ].join("");
}

function renderTabs() {
  elements.statementTabs.innerHTML = TABS.map(
    (tab) => `
      <button
        class="tab-btn ${uiState.activeTab === tab.key ? "active" : ""}"
        type="button"
        data-tab="${tab.key}"
      >
        ${tab.label}
      </button>
    `
  ).join("");
}

function renderSummaryStrip({ model }) {
  const currency = model.state.meta.currency;
  const last = model.forecast[model.forecast.length - 1];
  const cards = [
    {
      title: "Revenue build",
      value: `${formatMoney(model.opening.revenue, currency)} to ${formatMoney(last.revenue, currency)}`,
      subtext: `${model.opening.label} through ${last.label}`,
      className: "summary-card",
    },
    {
      title: "Terminal EBIT margin",
      value: formatPercent(model.summary.endingEbitMargin),
      subtext: `${formatBps(model.summary.marginDeltaBps)} vs. base year`,
      className: "summary-card accent",
    },
    {
      title: "Ending cash balance",
      value: formatMoney(model.summary.endingCash, currency),
      subtext: model.summary.cashPositive
        ? "Cash stays positive across forecast years"
        : "Cash dips negative under the current case",
      className: "summary-card warm",
    },
    {
      title: "EV / NTM EBITDA",
      value: formatMultiple(model.summary.evToNtmEbitda),
      subtext: `Current net debt: ${formatMoney(model.summary.currentNetDebt, currency)}`,
      className: "summary-card",
    },
  ];

  elements.summaryStrip.innerHTML = cards
    .map(
      (card) => `
        <div class="${card.className}">
          <p class="card-caption">${card.title}</p>
          <h3 class="summary-value">${card.value}</h3>
          <p class="summary-subtext">${card.subtext}</p>
        </div>
      `
    )
    .join("");
}

function renderChart(model) {
  const periods = model.allPeriods;
  const revenueMax = Math.max(...periods.map((period) => period.revenue), 1);
  const fcfValues = periods.map((period) => period.ufcf ?? 0);
  const fcfMin = Math.min(0, ...fcfValues);
  const fcfMax = Math.max(...fcfValues, 0.01);
  const fcfRange = Math.max(fcfMax - fcfMin, 1);

  const width = 720;
  const height = 320;
  const padding = { top: 24, right: 28, bottom: 42, left: 42 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const slot = plotWidth / periods.length;

  const barMarkup = periods
    .map((period, index) => {
      const barWidth = slot * 0.42;
      const x = padding.left + index * slot + slot * 0.18;
      const barHeight = (period.revenue / revenueMax) * plotHeight;
      const y = padding.top + plotHeight - barHeight;
      return `
        <rect class="bar" x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" rx="8"></rect>
        <text class="axis-label" x="${x + barWidth / 2}" y="${height - 16}" text-anchor="middle">
          ${String(period.year).slice(2)}
        </text>
      `;
    })
    .join("");

  const linePoints = periods
    .map((period, index) => {
      const x = padding.left + index * slot + slot * 0.65;
      const y =
        padding.top +
        plotHeight -
        ((period.ufcf - fcfMin) / fcfRange) * plotHeight;
      return { x, y, value: period.ufcf };
    })
    .filter((point) => Number.isFinite(point.y));

  const linePath = linePoints
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  const zeroLineY =
    padding.top + plotHeight - ((0 - fcfMin) / fcfRange) * plotHeight;

  elements.chartMount.innerHTML = `
    <div class="chart-wrap">
      <div class="chart-legend">
        <span class="legend-item">
          <span class="legend-swatch revenue"></span>
          Revenue
        </span>
        <span class="legend-item">
          <span class="legend-swatch fcf"></span>
          Unlevered free cash flow
        </span>
      </div>
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Revenue and free cash flow trajectory">
        <line class="axis-line" x1="${padding.left}" y1="${padding.top + plotHeight}" x2="${width - padding.right}" y2="${padding.top + plotHeight}"></line>
        <line class="grid-line" x1="${padding.left}" y1="${zeroLineY}" x2="${width - padding.right}" y2="${zeroLineY}"></line>
        ${barMarkup}
        <path class="line" d="${linePath}"></path>
        ${linePoints
          .map(
            (point) => `
              <circle class="line-point" cx="${point.x}" cy="${point.y}" r="4.5"></circle>
            `
          )
          .join("")}
        <text class="data-label" x="${padding.left}" y="${padding.top - 2}">
          Revenue scale
        </text>
        <text class="data-label" x="${width - padding.right}" y="${padding.top - 2}" text-anchor="end">
          FCF line
        </text>
      </svg>
    </div>
  `;
}

function renderNotes(model) {
  const noteItems = model.notes
    .map((note) => `<li class="note-item">${escapeHtml(note)}</li>`)
    .join("");
  const diagnostics = model.diagnostics
    .map(
      (diagnostic) => `
        <li class="diagnostic-list-item">
          <span class="diag-pill ${diagnostic.tone}">${diagnosticLabel(diagnostic.tone)}</span>
          <p class="diag-copy">${escapeHtml(diagnostic.message)}</p>
        </li>
      `
    )
    .join("");

  elements.notesMount.innerHTML = `
    <ul class="note-list">${noteItems}</ul>
    <div class="diagnostic-section">
      <p class="section-label">Diagnostics</p>
      <ul class="diagnostic-list">${diagnostics}</ul>
    </div>
  `;
}

function renderScenarioRange(scenarios, currency) {
  elements.scenarioMount.innerHTML = `
    <div class="scenario-grid">
      ${scenarios
        .map((scenario) => {
          const summary = scenario.model.summary;
          return `
            <article class="scenario-panel ${scenario.key}">
              <p class="scenario-tag">${scenario.label}</p>
              <h4 class="scenario-value">${formatMoney(summary.enterpriseValue, currency)}</h4>
              <p class="scenario-subtext">
                ${formatMoney(summary.impliedSharePrice, currency, 2)} per share
              </p>
              <p class="scenario-subtext">
                Terminal value: ${formatPercent(summary.terminalWeight)}
              </p>
            </article>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderSensitivity({ model, sensitivity }) {
  const baseWacc = round(model.state.assumptions.wacc, 2);
  const baseTerminal = round(model.state.assumptions.terminalGrowth, 2);

  elements.sensitivityMount.innerHTML = `
    <div class="sensitivity-wrap">
      <table class="sensitivity-table">
        <thead>
          <tr>
            <th>WACC \\ TGR</th>
            ${sensitivity.terminalValues
              .map((value) => {
                const baseClass = value === baseTerminal ? "base" : "";
                return `<th class="${baseClass}">${value.toFixed(1)}%</th>`;
              })
              .join("")}
          </tr>
        </thead>
        <tbody>
          ${sensitivity.waccValues
            .map((wacc, rowIndex) => {
              const row = sensitivity.grid[rowIndex];
              const rowClass = wacc === baseWacc ? "base" : "";
              return `
                <tr>
                  <th class="${rowClass}">${wacc.toFixed(1)}%</th>
                  ${row
                    .map((cell, cellIndex) => {
                      const terminal = sensitivity.terminalValues[cellIndex];
                      const isBaseCell = wacc === baseWacc && terminal === baseTerminal;
                      const comparison = compareSensitivityCell(
                        cell,
                        row[rowIndexToBaseIndex(sensitivity.terminalValues, baseTerminal)]
                      );
                      const classes = [
                        isBaseCell ? "base" : "",
                        cell === null ? "invalid" : comparison,
                      ]
                        .filter(Boolean)
                        .join(" ");
                      return `<td class="${classes}">${
                        cell === null
                          ? "N/A"
                          : formatMoney(cell, model.state.meta.currency, 2)
                      }</td>`;
                    })
                    .join("")}
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    </div>
    <p class="sensitivity-note">
      Cells show implied equity value per share as WACC and terminal growth move.
    </p>
  `;
}

function renderStatement({ model }) {
  const currency = model.state.meta.currency;
  const summaryPills = `
    <div class="statement-summary">
      <span class="statement-pill">WACC: ${formatPercent(model.dcf.wacc)}</span>
      <span class="statement-pill">Terminal growth: ${formatPercent(model.dcf.terminalGrowth)}</span>
      <span class="statement-pill">Units: ${currency} mm</span>
    </div>
  `;

  if (uiState.activeTab === "dcf") {
    elements.statementMount.innerHTML = `
      ${summaryPills}
      ${renderDcfSection(model)}
    `;
    return;
  }

  const rows = getStatementRows(uiState.activeTab, model);
  elements.statementMount.innerHTML = `
    ${summaryPills}
    <div class="statement-table-wrap">
      <table class="statement-table">
        <thead>
          <tr>
            <th>${tabLabel(uiState.activeTab)}</th>
            ${model.allPeriods.map((period) => `<th>${period.label}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (row) => `
                <tr>
                  <td class="${row.strong ? "label-strong" : ""}">${row.label}</td>
                  ${model.allPeriods
                    .map((period) => `<td>${formatStatementValue(row.type, row.accessor(period), currency)}</td>`)
                    .join("")}
                </tr>
              `
            )
            .join("")}
        </tbody>
      </table>
    </div>
    <p class="statement-note">${currency} values are shown in millions. Percentages are point-in-time assumptions or margins.</p>
  `;
}

function renderDcfSection(model) {
  const currency = model.state.meta.currency;
  const rows = [
    {
      label: "Revenue",
      type: "money",
      accessor: (period) => period.revenue,
    },
    {
      label: "UFCF",
      type: "money",
      accessor: (period) => period.ufcf,
    },
    {
      label: "Discount factor",
      type: "ratio",
      accessor: (period) => period.discountFactor,
    },
    {
      label: "PV of UFCF",
      type: "money",
      accessor: (period) => period.pvUfcf,
    },
  ];

  return `
    <div class="dcf-grid">
      <div class="statement-table-wrap">
        <table class="statement-table">
          <thead>
            <tr>
              <th>DCF Schedule</th>
              ${model.dcf.rows.map((period) => `<th>${period.label}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (row) => `
                  <tr>
                    <td>${row.label}</td>
                    ${model.dcf.rows
                      .map(
                        (period) =>
                          `<td>${formatStatementValue(row.type, row.accessor(period), currency)}</td>`
                      )
                      .join("")}
                  </tr>
                `
              )
              .join("")}
          </tbody>
        </table>
      </div>

      <div class="valuation-bridge">
        ${renderBridgeCard("PV of forecast cash flow", formatMoney(model.dcf.presentValueOfForecast, currency))}
        ${renderBridgeCard("PV of terminal value", formatMoney(model.dcf.pvTerminalValue, currency))}
        ${renderBridgeCard("Enterprise value", formatMoney(model.dcf.enterpriseValue, currency))}
        ${renderBridgeCard("Add cash", formatMoney(model.state.profile.cash, currency))}
        ${renderBridgeCard("Less debt", formatMoney(model.state.profile.debt, currency))}
        ${renderBridgeCard("Equity value", formatMoney(model.dcf.equityValue, currency))}
        ${renderBridgeCard("Implied value / share", formatMoney(model.dcf.impliedSharePrice, currency, 2))}
        ${renderBridgeCard("EV / NTM revenue", formatMultiple(model.dcf.evToNtmRevenue))}
        ${renderBridgeCard("EV / NTM EBITDA", formatMultiple(model.dcf.evToNtmEbitda))}
      </div>
    </div>
  `;
}

function getStatementRows(tabKey, model) {
  if (tabKey === "income") {
    return [
      { label: "Revenue", type: "money", accessor: (period) => period.revenue, strong: true },
      { label: "Revenue growth", type: "percent", accessor: (period) => period.growth },
      { label: "EBITDA", type: "money", accessor: (period) => period.ebitda },
      { label: "EBITDA margin", type: "percent", accessor: (period) => period.ebitdaMargin },
      { label: "Depreciation", type: "money", accessor: (period) => period.depreciation },
      { label: "EBIT", type: "money", accessor: (period) => period.ebit },
      { label: "EBIT margin", type: "percent", accessor: (period) => period.operatingMargin },
      { label: "Interest expense", type: "money", accessor: (period) => period.interest },
      { label: "Pre-tax income", type: "money", accessor: (period) => period.ebt },
      { label: "Taxes", type: "money", accessor: (period) => period.taxes },
      { label: "Net income", type: "money", accessor: (period) => period.netIncome, strong: true },
    ];
  }

  if (tabKey === "balance") {
    return [
      { label: "Cash", type: "money", accessor: (period) => period.cash, strong: true },
      { label: "Net working capital", type: "money", accessor: (period) => period.nwc },
      { label: "Net PP&E", type: "money", accessor: (period) => period.ppne },
      { label: "Total assets", type: "money", accessor: (period) => period.totalAssets, strong: true },
      { label: "Debt", type: "money", accessor: (period) => period.debt },
      { label: "Shareholders' equity", type: "money", accessor: (period) => period.equity },
      {
        label: "Liabilities + equity",
        type: "money",
        accessor: (period) => period.liabilitiesPlusEquity,
        strong: true,
      },
      { label: "Balance delta", type: "money", accessor: (period) => period.balanceDelta },
    ];
  }

  return [
    { label: "Net income", type: "money", accessor: (period) => period.netIncome },
    { label: "Depreciation", type: "money", accessor: (period) => period.depreciation },
    { label: "Change in working capital", type: "money", accessor: (period) => period.cashFlowNwc },
    { label: "Cash from operations", type: "money", accessor: (period) => period.cfo, strong: true },
    { label: "Capex", type: "money", accessor: (period) => -period.capex },
    { label: "Free cash flow to firm", type: "money", accessor: (period) => period.ufcf, strong: true },
    { label: "Change in cash", type: "money", accessor: (period) => period.changeInCash },
    { label: "Ending cash", type: "money", accessor: (period) => period.cash, strong: true },
  ];
}

function renderTextField(label, target, value, options = {}) {
  return `
    <label class="field ${options.span ? "field-span" : ""}">
      <span class="field-label">${label}</span>
      <input type="text" data-target="${target}" value="${escapeAttribute(value)}" />
    </label>
  `;
}

function renderCurrencyField(value) {
  return `
    <label class="field">
      <span class="field-label">Currency</span>
      <select data-target="meta.currency">
        ${CURRENCY_OPTIONS.map(
          (currency) =>
            `<option value="${currency}" ${currency === value ? "selected" : ""}>${currency}</option>`
        ).join("")}
      </select>
    </label>
  `;
}

function renderNumberField(label, target, value, options = {}) {
  const unitMarkup = options.unit
    ? `<span class="field-unit">${escapeHtml(options.unit)}</span>`
    : "";
  return `
    <label class="field ${options.span ? "field-span" : ""}">
      <span class="field-label">${label}</span>
      <span class="field-inline">
        <input
          type="number"
          inputmode="decimal"
          data-target="${target}"
          value="${Number(value)}"
          step="${options.step ?? 0.1}"
          ${options.min !== undefined ? `min="${options.min}"` : ""}
          ${options.max !== undefined ? `max="${options.max}"` : ""}
        />
        ${unitMarkup}
      </span>
    </label>
  `;
}

function renderDriverRow(label, target, values, unit) {
  return `
    <tr>
      <td>${label}</td>
      ${values
        .map(
          (value, index) => `
            <td>
              <span class="field-inline">
                <input
                  type="number"
                  inputmode="decimal"
                  data-target="${target}"
                  data-index="${index}"
                  value="${Number(value)}"
                  step="0.1"
                />
                <span class="field-unit">${unit}</span>
              </span>
            </td>
          `
        )
        .join("")}
    </tr>
  `;
}

function renderBridgeCard(label, value) {
  return `
    <div class="bridge-card">
      <p class="bridge-label">${label}</p>
      <p class="bridge-value">${value}</p>
    </div>
  `;
}

function updateStateValue(path, indexValue, rawValue) {
  const index = indexValue === undefined ? null : Number(indexValue);
  const segments = path.split(".");
  let pointer = uiState.modelState;

  for (let i = 0; i < segments.length - 1; i += 1) {
    pointer = pointer[segments[i]];
  }

  const finalKey = segments[segments.length - 1];
  if (index !== null && Number.isFinite(index)) {
    const currentValue = pointer[finalKey][index];
    pointer[finalKey][index] = coerceValue(rawValue, currentValue);
    return;
  }

  pointer[finalKey] = coerceValue(rawValue, pointer[finalKey]);
}

function coerceValue(rawValue, currentValue) {
  if (typeof currentValue === "number") {
    const numeric = Number(rawValue);
    return Number.isFinite(numeric) ? numeric : currentValue;
  }
  return rawValue;
}

function exportExcel(payload) {
  const workbook = buildExcelWorkbook(payload);
  const filename = `${slugify(payload.model.state.meta.companyName)}-financial-model.xls`;
  downloadBlob(
    workbook,
    filename,
    "application/vnd.ms-excel"
  );
  setFeedback("Excel workbook downloaded.");
}

function exportPdf(payload) {
  const popup = window.open("", "_blank", "noopener,noreferrer");
  if (!popup) {
    setFeedback("The browser blocked the PDF window. Allow popups and try again.");
    return;
  }

  popup.document.write(buildPrintHtml(payload));
  popup.document.close();
  popup.focus();
  window.setTimeout(() => {
    popup.print();
  }, 300);

  setFeedback("Print dialog opened. Choose Save as PDF to capture the model.");
}

function buildExcelWorkbook(payload) {
  const currency = payload.model.state.meta.currency;
  const summaryRows = [
    ["ModelPilot Summary"],
    ["Company", payload.model.state.meta.companyName],
    ["Base year", payload.model.state.meta.baseYear],
    ["Currency", currency],
    [""],
    ["Enterprise value", payload.model.summary.enterpriseValue],
    ["Equity value", payload.model.summary.equityValue],
    ["Implied value / share", payload.model.summary.impliedSharePrice],
    ["Revenue CAGR", payload.model.summary.revenueCagr],
    ["Terminal value weight", payload.model.summary.terminalWeight],
    [""],
    ["Scenario", "Enterprise value", "Implied value / share"],
    ...payload.scenarios.map((scenario) => [
      scenario.label,
      scenario.model.summary.enterpriseValue,
      scenario.model.summary.impliedSharePrice,
    ]),
  ];

  const sheets = [
    { name: "Summary", rows: summaryRows },
    buildStatementSheet("Income Statement", payload.model, "income"),
    buildStatementSheet("Balance Sheet", payload.model, "balance"),
    buildStatementSheet("Cash Flow", payload.model, "cashflow"),
    buildDcfSheet(payload.model),
    buildSensitivitySheet(payload),
  ];

  return `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Alignment ss:Vertical="Center" />
      <Borders />
      <Font ss:FontName="Calibri" ss:Size="11" />
      <Interior />
      <NumberFormat />
      <Protection />
    </Style>
    <Style ss:ID="Header">
      <Font ss:Bold="1" ss:Size="12" />
      <Interior ss:Color="#DDEBE7" ss:Pattern="Solid" />
    </Style>
    <Style ss:ID="Label">
      <Font ss:Bold="1" />
    </Style>
  </Styles>
  ${sheets.map((sheet) => buildWorksheet(sheet.name, sheet.rows)).join("")}
</Workbook>`;
}

function buildStatementSheet(name, model, tabKey) {
  const rows = getStatementRows(tabKey, model);
  const periods = model.allPeriods;
  return {
    name,
    rows: [
      [name, ...periods.map((period) => period.label)],
      ...rows.map((row) => [row.label, ...periods.map((period) => row.accessor(period))]),
    ],
  };
}

function buildDcfSheet(model) {
  return {
    name: "DCF",
    rows: [
      ["DCF Output", ...model.dcf.rows.map((row) => row.label)],
      ["Revenue", ...model.dcf.rows.map((row) => row.revenue)],
      ["UFCF", ...model.dcf.rows.map((row) => row.ufcf)],
      ["Discount factor", ...model.dcf.rows.map((row) => row.discountFactor)],
      ["PV of UFCF", ...model.dcf.rows.map((row) => row.pvUfcf)],
      [""],
      ["PV of forecast cash flow", model.dcf.presentValueOfForecast],
      ["PV of terminal value", model.dcf.pvTerminalValue],
      ["Enterprise value", model.dcf.enterpriseValue],
      ["Equity value", model.dcf.equityValue],
      ["Implied value / share", model.dcf.impliedSharePrice],
      ["EV / NTM revenue", model.dcf.evToNtmRevenue],
      ["EV / NTM EBITDA", model.dcf.evToNtmEbitda],
    ],
  };
}

function buildSensitivitySheet(payload) {
  return {
    name: "Sensitivity",
    rows: [
      ["WACC / TGR", ...payload.sensitivity.terminalValues.map((value) => `${value.toFixed(1)}%`)],
      ...payload.sensitivity.waccValues.map((wacc, rowIndex) => [
        `${wacc.toFixed(1)}%`,
        ...payload.sensitivity.grid[rowIndex],
      ]),
    ],
  };
}

function buildWorksheet(name, rows) {
  return `
    <Worksheet ss:Name="${escapeXml(name)}">
      <Table>
        ${rows.map((row, rowIndex) => buildRow(row, rowIndex === 0)).join("")}
      </Table>
    </Worksheet>
  `;
}

function buildRow(cells, isHeader = false) {
  return `
    <Row>
      ${cells.map((cell, cellIndex) => buildCell(cell, isHeader, cellIndex === 0)).join("")}
    </Row>
  `;
}

function buildCell(value, isHeader, isLabel) {
  const style = isHeader ? ' ss:StyleID="Header"' : isLabel ? ' ss:StyleID="Label"' : "";
  if (value === "" || value === null || value === undefined) {
    return `<Cell${style}><Data ss:Type="String"></Data></Cell>`;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return `<Cell${style}><Data ss:Type="Number">${value}</Data></Cell>`;
  }
  return `<Cell${style}><Data ss:Type="String">${escapeXml(String(value))}</Data></Cell>`;
}

function buildPrintHtml(payload) {
  const { model, sensitivity } = payload;
  const currency = model.state.meta.currency;
  const statementBlocks = [
    { title: "Income Statement", key: "income" },
    { title: "Balance Sheet", key: "balance" },
    { title: "Cash Flow", key: "cashflow" },
  ]
    .map(
      (block) => `
        <section>
          <h2>${block.title}</h2>
          ${buildPrintStatementTable(getStatementRows(block.key, model), model.allPeriods, currency, block.title)}
        </section>
      `
    )
    .join("");

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <title>${escapeHtml(model.state.meta.companyName)} Financial Model</title>
        <style>
          body { font-family: Arial, sans-serif; color: #10263a; margin: 32px; }
          h1, h2 { margin-bottom: 8px; }
          p { margin: 4px 0 12px; color: #566778; }
          .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 20px 0 24px; }
          .summary-card { border: 1px solid #d5dfe6; border-radius: 12px; padding: 12px; }
          .summary-label { color: #566778; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; }
          .summary-value { font-size: 20px; margin-top: 6px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 12px; }
          th, td { border: 1px solid #dde6ec; padding: 8px 10px; text-align: right; }
          th:first-child, td:first-child { text-align: left; }
          thead th { background: #eff4f6; }
          .note-list { margin: 0 0 20px; padding-left: 18px; }
          .note-list li { margin-bottom: 6px; }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(model.state.meta.companyName)} Financial Model</h1>
        <p>
          Generated from ModelPilot. Monetary values are shown in ${currency} millions.
        </p>
        <div class="summary">
          <div class="summary-card">
            <div class="summary-label">Enterprise value</div>
            <div class="summary-value">${formatMoney(model.summary.enterpriseValue, currency)}</div>
          </div>
          <div class="summary-card">
            <div class="summary-label">Implied value / share</div>
            <div class="summary-value">${formatMoney(model.summary.impliedSharePrice, currency, 2)}</div>
          </div>
          <div class="summary-card">
            <div class="summary-label">Revenue CAGR</div>
            <div class="summary-value">${formatPercent(model.summary.revenueCagr)}</div>
          </div>
        </div>
        <h2>Autopilot Readout</h2>
        <ul class="note-list">
          ${model.notes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")}
        </ul>
        ${statementBlocks}
        <section>
          <h2>DCF Output</h2>
          ${buildPrintDcfTable(model, currency)}
        </section>
        <section>
          <h2>Sensitivity</h2>
          ${buildPrintSensitivityTable(sensitivity, currency)}
        </section>
      </body>
    </html>
  `;
}

function buildPrintStatementTable(rows, periods, currency, title) {
  return `
    <table aria-label="${escapeHtml(title)}">
      <thead>
        <tr>
          <th>${escapeHtml(title)}</th>
          ${periods.map((period) => `<th>${period.label}</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        ${rows
          .map(
            (row) => `
              <tr>
                <td>${row.label}</td>
                ${periods
                  .map((period) => `<td>${formatStatementValue(row.type, row.accessor(period), currency)}</td>`)
                  .join("")}
              </tr>
            `
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function buildPrintDcfTable(model, currency) {
  return `
    <table aria-label="DCF Output">
      <thead>
        <tr>
          <th>DCF Output</th>
          ${model.dcf.rows.map((row) => `<th>${row.label}</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Revenue</td>
          ${model.dcf.rows.map((row) => `<td>${formatMoney(row.revenue, currency)}</td>`).join("")}
        </tr>
        <tr>
          <td>UFCF</td>
          ${model.dcf.rows.map((row) => `<td>${formatMoney(row.ufcf, currency)}</td>`).join("")}
        </tr>
        <tr>
          <td>Discount factor</td>
          ${model.dcf.rows.map((row) => `<td>${round(row.discountFactor, 3)}</td>`).join("")}
        </tr>
        <tr>
          <td>PV of UFCF</td>
          ${model.dcf.rows.map((row) => `<td>${formatMoney(row.pvUfcf, currency)}</td>`).join("")}
        </tr>
      </tbody>
    </table>
    <table aria-label="Valuation Bridge">
      <tbody>
        <tr><td>PV of forecast cash flow</td><td>${formatMoney(model.dcf.presentValueOfForecast, currency)}</td></tr>
        <tr><td>PV of terminal value</td><td>${formatMoney(model.dcf.pvTerminalValue, currency)}</td></tr>
        <tr><td>Enterprise value</td><td>${formatMoney(model.dcf.enterpriseValue, currency)}</td></tr>
        <tr><td>Equity value</td><td>${formatMoney(model.dcf.equityValue, currency)}</td></tr>
        <tr><td>Implied value / share</td><td>${formatMoney(model.dcf.impliedSharePrice, currency, 2)}</td></tr>
      </tbody>
    </table>
  `;
}

function buildPrintSensitivityTable(sensitivity, currency) {
  return `
    <table aria-label="Sensitivity Table">
      <thead>
        <tr>
          <th>WACC \\ TGR</th>
          ${sensitivity.terminalValues.map((value) => `<th>${value.toFixed(1)}%</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        ${sensitivity.waccValues
          .map(
            (wacc, rowIndex) => `
              <tr>
                <td>${wacc.toFixed(1)}%</td>
                ${sensitivity.grid[rowIndex]
                  .map(
                    (cell) =>
                      `<td>${cell === null ? "N/A" : formatMoney(cell, currency, 2)}</td>`
                  )
                  .join("")}
              </tr>
            `
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function tabLabel(tabKey) {
  return TABS.find((tab) => tab.key === tabKey)?.label ?? "Statement";
}

function formatStatementValue(type, value, currency) {
  if (type === "money") {
    return formatMoney(value, currency);
  }
  if (type === "percent") {
    return formatPercent(value);
  }
  if (type === "ratio") {
    return value === null || value === undefined || !Number.isFinite(value)
      ? "N/A"
      : round(value, 3);
  }
  return String(value ?? "");
}

function formatMoney(value, currency, decimals = 1) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "N/A";
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

function formatPercent(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "N/A";
  }
  return `${round(value * 100, 1)}%`;
}

function formatMultiple(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "N/A";
  }
  return `${round(value, 1)}x`;
}

function formatBps(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "N/A";
  }
  const rounded = Math.round(value);
  return `${rounded > 0 ? "+" : ""}${rounded} bps`;
}

function diagnosticLabel(tone) {
  if (tone === "good") {
    return "On track";
  }
  if (tone === "warning") {
    return "Watch item";
  }
  return "Needs review";
}

function compareSensitivityCell(value, baseValue) {
  if (value === null || baseValue === null || baseValue === undefined) {
    return "";
  }
  return value >= baseValue ? "positive" : "negative";
}

function rowIndexToBaseIndex(values, targetValue) {
  const found = values.findIndex((value) => value === targetValue);
  return found === -1 ? Math.floor(values.length / 2) : found;
}

function downloadBlob(contents, filename, mimeType) {
  const blob = new Blob([contents], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function loadUiState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        modelState: normalizeState(DEFAULT_STATE),
        activePreset: "infrastructure",
        activeTab: "income",
      };
    }

    const parsed = JSON.parse(raw);
    return {
      modelState: normalizeState(parsed.modelState || DEFAULT_STATE),
      activePreset: parsed.activePreset || "infrastructure",
      activeTab: parsed.activeTab || "income",
    };
  } catch (_error) {
    return {
      modelState: normalizeState(DEFAULT_STATE),
      activePreset: "infrastructure",
      activeTab: "income",
    };
  }
}

function persistState() {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        modelState: uiState.modelState,
        activePreset: uiState.activePreset,
        activeTab: uiState.activeTab,
      })
    );
    setSaveStatus(`Saved locally at ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`);
  } catch (_error) {
    setSaveStatus("Local save unavailable in this browser session.");
  }
}

function setSaveStatus(message) {
  elements.saveStatus.textContent = message;
}

function setFeedback(message) {
  elements.exportFeedback.textContent = message;
  elements.exportFeedback.classList.remove("hidden");
}

function hideFeedback() {
  elements.exportFeedback.textContent = "";
  elements.exportFeedback.classList.add("hidden");
}

function escapeAttribute(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeXml(value) {
  return escapeHtml(value).replace(/'/g, "&apos;");
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "financial-model";
}

function round(value, decimals = 1) {
  if (!Number.isFinite(value)) {
    return value;
  }
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
