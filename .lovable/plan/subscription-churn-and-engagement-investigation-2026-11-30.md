# Subscription Churn and Engagement Investigation

## Goal
Build a polished, interactive analytics workspace at `/` for reconciling subscription, invoice, usage, support, and cancellation CSVs and exploring the resulting customer-period records.

## Implementation
- Preserve the existing TanStack Start app runtime; implement the analytics experience in the existing React application rather than introducing an unsupported Flask server.
- Build a reusable client-side analytics/data module for sample generation, CSV parsing and validation, column-name normalization, customer/period reconciliation, aggregation, cohort calculations, rule-based review groups, and CSV/report exports.
- Persist the active datasets and theme in browser storage so refreshes retain the current workspace. Clearly label sample data versus uploaded data and provide CSV templates.
- Create a premium, responsive dashboard with the requested navigation, filters, charts, records, upload/preprocessing views, churn and cohort analysis, risk review, and report/export controls.
- Use the requested Times New Roman typography and navy/ivory/teal/gold palette through semantic design tokens; include light and dark themes.
- Add focused tests for reconciliation, analytical denominators, and rule-based review criteria; verify the sample and upload flows in the running preview.

## Runtime limitation
The hosted project runtime does not support replacing TanStack Start with Flask or running a Python/SQLite process. CSV processing and persistence will therefore run locally in the browser; this keeps the preview immediately usable without paid services, but is not a Flask/SQLite deliverable.
