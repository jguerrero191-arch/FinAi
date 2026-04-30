# ModelPilot

ModelPilot is a web-based, AI-assisted financial modeling tool for finance professionals who need a structured first-pass model before building a full manual workbook.

The app takes a compact set of company inputs and forecast drivers, then automatically builds:

- a projected income statement
- a projected balance sheet
- a projected cash flow statement
- a DCF valuation with enterprise value, equity value, and implied value per share
- a WACC / terminal growth sensitivity table
- quick upside / base / downside valuation brackets

## What is in the app

- editable company snapshot inputs for revenue, cash, debt, shares, PP&E, and current operating assumptions
- five-year driver table for revenue growth, operating margin, capex, and working capital
- live-updating 3-statement output and DCF valuation
- autopilot commentary and diagnostics for negative cash, weak coverage, and DCF validity
- preset starting templates for infrastructure, software, industrial, and consumer businesses
- Excel export as a multi-sheet workbook file that opens in Excel
- PDF export via a print-ready report flow
- local autosave in the browser

## Modeling approach

- monetary inputs are entered in millions
- operating margin is treated as EBIT margin
- depreciation is modeled using a simple straight-line schedule based on opening PP&E and forecast capex
- debt is held constant in the first-pass case, with cash rolling from the modeled cash flow
- DCF uses unlevered free cash flow and a perpetuity terminal value

This is intentionally designed as a banker-style starting point, not a fully bespoke debt schedule or audit-grade model.

## Run locally

Open [index.html](/Users/joseguerrero/Documents/New%20project/index.html) directly in a browser, or serve the directory locally:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Repo note

The separate Python backend in [backend/README.md](/Users/joseguerrero/Documents/New%20project/backend/README.md) is still present for unrelated cognition-system work and is not used by this frontend app.
