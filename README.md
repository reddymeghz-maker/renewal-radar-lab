# Renewal Radar Lab

COMPLETE PROJECT DEVELOPMENT PROMPT

Subscription Churn and Engagement Investigation

Premium Interactive Data Analytics Web Application

1. PROJECT OBJECTIVE

Develop a complete, professional, interactive, and fully functional web-based Data Analytics application titled:

Subscription Churn and Engagement Investigation

The application must address the following problem statement:

A digital service maintains synthetic subscription plans, invoices, product usage events, support tickets, and cancellation records. However, customer IDs and billing periods are inconsistent across datasets.

Develop an analytics application that cleans and reconciles these records, combines relevant information, calculates meaningful analytical measures, investigates customer engagement patterns, compares renewal cohorts, and identifies transparent risk-review groups.

The primary objective is to transform raw, inconsistent datasets into meaningful analytical insights through data preprocessing, integration, exploratory data analysis, statistical calculations, and interactive visualisation.

This is an academic Data Analytics project. Therefore, prioritise genuine analytical functionality, correct calculations, meaningful interpretations, and data transparency over unnecessary technical complexity.

Do not build a static dashboard or a generic business website. Build a working end-to-end analytics application.

2. TECHNOLOGY STACK – KEEP IT SIMPLE

Use only a beginner-friendly and lightweight technology stack.

LayerTechnologyFrontendHTML5StylingCSS3Frontend interactionsVanilla JavaScriptUI frameworkBootstrap 5 (optional)BackendPython FlaskData processingPandasNumerical calculationsNumPyDatabaseSQLiteData visualisationPlotly.jsData formatCSV

Mandatory technical instructions

Do not use React, Angular, Vue, Node.js, or complex frontend frameworks.

Do not introduce unnecessary microservices or complicated infrastructure.

Keep the frontend and backend separate.

Use Flask routes and APIs for application functionality.

Use Pandas for data cleaning, merging, grouping, and analysis.

Use Plotly.js for interactive charts.

Use SQLite for storing processed analytical records.

Ensure the application runs locally without paid APIs or cloud dependencies.

Write clean, modular, maintainable, and understandable code.

3. PREMIUM UI/UX DESIGN – VERY IMPORTANT

Create an exceptionally polished, premium, sophisticated, and professional analytics dashboard.

The visual identity should resemble an enterprise-level Business Intelligence platform rather than a typical student project or generic dashboard template.

A. Typography

Use Times New Roman as the primary font throughout the entire application.

Apply it consistently to:

Main headings.

Section headings.

Navigation.

KPI values.

Table content.

Chart titles and labels.

Buttons.

Forms.

Filters.

Descriptions.

Tooltips.

All other interface elements.

Use appropriate font sizes, weights, and spacing to establish a refined visual hierarchy.

Do not randomly mix different font families.

B. Colour Palette

Use a sophisticated palette of solid, premium colours.

Preferred colours:

Deep Navy: #14243A

Midnight Blue: #1B2D45

Charcoal: #252A34

Warm Ivory: #F7F5F0

Pure White: #FFFFFF

Muted Gold: #B69A62

Slate Grey: #667085

Deep Teal: #176B68

Muted Red: #A94442

Use these colours thoughtfully to maintain contrast, readability, and visual consistency.

Avoid excessive colours, neon shades, bright gradients, and random colour combinations.

C. Layout and Design Language

The dashboard must be premium and minimal.

Avoid too many boxes, cards, and bordered containers.

Avoid excessive shaded backgrounds and coloured sections.

Avoid making every dashboard element look like a separate card.

Use clean alignment, generous whitespace, and subtle separators.

Prefer flat, solid-colour surfaces.

Use thin, understated borders only where necessary.

Use solid backgrounds rather than gradient-heavy designs.

Maintain a clear visual hierarchy.

Use understated icons only where useful.

Keep navigation elegant and compact.

Present analytical information in a structured, readable format.

D. Dashboard Presentation

KPI metrics should be displayed elegantly without surrounding every value with a large coloured box.

Use clean typography, prominent numerical values, and small descriptive labels.

Charts should have:

Professional colour combinations.

Clean backgrounds.

Minimal gridlines.

Readable labels.

Proper legends.

Appropriate spacing.

Consistent styling.

Tables should have clean headers, subtle row separators, and clear typography.

E. Themes

Provide a light and dark theme.

The light theme should use warm ivory, white, navy, and charcoal.

The dark theme should use midnight blue, charcoal, and carefully selected contrasting text colours.

Maintain the same premium visual identity in both themes.

F. Responsive Design

Ensure the application works on:

Desktop.

Laptop.

Tablet.

Mobile.

Overall design objective: The website should look elegant, premium, mature, minimal, and professionally designed. Avoid the typical AI-generated dashboard appearance with excessive cards, rounded boxes, colourful gradients, and decorative elements.

4. APPLICATION NAVIGATION

Create the following navigation sections:

Overview Dashboard

Data Upload Centre

Data Quality & Preprocessing

Customer Engagement Analysis

Churn & Renewal Analysis

Cohort Analysis

Risk Review

Detailed Records

Reports & Export

Every navigation item must open a properly implemented section.

5. DATA UPLOAD CENTRE

This is one of the most important features of the application.

Create a dedicated CSV upload interface that accepts the five datasets required by the problem statement.

Dataset 1: Subscriptions & Plans

Required columns:

customer_id

account_name

email

plan

seats

mrr

period

status

signup_date

segment

region

Dataset 2: Invoices

Required columns:

invoice_id

customer_id

period

invoice_date

amount

status

paid_date

Dataset 3: Product Usage Events

Required columns:

event_id

customer_id

period

event_type

event_date

event_count

Dataset 4: Support Tickets

Required columns:

ticket_id

customer_id

period

issue_type

priority

status

resolution_hours

Dataset 5: Cancellations

Required columns:

cancellation_id

customer_id

period

cancellation_date

reason

feedback

Upload functionality

Implement:

Five individual CSV upload controls.

Drag-and-drop upload.

Browse files functionality.

Uploaded filename display.

File size, row count, and column count.

Upload success and failure indicators.

CSV preview before processing.

Required-column validation.

Automatic column-name standardisation.

Column mapping for reasonable variations in column names.

Clear error messages.

Replace uploaded dataset functionality.

Downloadable sample CSV templates.

Important: These must be actual working upload controls. Uploaded files must be read, validated, processed, and connected to the analytical pipeline.

The application must also provide a Load Sample Dataset button for users who want to explore the dashboard without uploading files.

6. SYNTHETIC DATASET GENERATION

Generate a realistic synthetic dataset for testing the complete application.

Create five CSV files:

subscriptions.csv

invoices.csv

usage_events.csv

support_tickets.csv

cancellations.csv

Dataset characteristics

Include:

Approximately 300 unique customers.

Multiple subscription plans.

Different billing periods.

Active and cancelled subscriptions.

Paid, unpaid, and overdue invoices.

Different product usage patterns.

Different support ticket categories and priorities.

Different cancellation reasons.

Multiple geographical regions.

Different customer segments.

Introduce controlled data-quality problems, including:

Inconsistent customer ID formats.

Different billing period formats.

Duplicate records.

Missing values.

Invalid dates.

Inconsistent categorical labels.

Unmatched customer IDs.

Ensure the synthetic data has logical relationships across the five datasets.

For example, customers with cancellation records should have appropriate cancellation statuses, and invoice and usage records should be associated with valid customer-period combinations wherever intended.

The sample data must produce meaningful variations in dashboard charts and analytical results.

Provide the synthetic CSV files inside the project directory.

7. DATA QUALITY AND PREPROCESSING

Implement a complete data cleaning module using Pandas.

Identify and handle:

Inconsistent customer IDs.

Inconsistent billing periods.

Duplicate records.

Missing values.

Invalid dates.

Incorrect numerical values.

Inconsistent categorical values.

Unmatched customer records.

Invalid invoice statuses.

Data cleaning operations

Standardise customer IDs.

Convert billing periods into YYYY-MM format.

Standardise date formats.

Remove or flag duplicate records using appropriate keys.

Handle missing values using suitable methods.

Standardise categorical labels.

Validate numerical columns.

Identify unmatched records.

Maintain an exception log.

Do not silently discard problematic data.

Data Quality Dashboard

Display:

Total records uploaded.

Valid records.

Duplicate records detected.

Missing values.

Invalid records.

Unmatched customer IDs.

Successfully reconciled records.

Data quality percentage.

Include before-and-after data previews and a summary of transformations performed.

8. DATA INTEGRATION AND CUSTOMER-PERIOD ANALYSIS

Integrate all five datasets using standardised customer IDs and billing periods.

The central analytical unit must be:

Customer-Period Record

Each record represents one customer during one billing period.

Create a unified analytical dataset containing:

Customer details.

Subscription plan.

Subscription status.

MRR.

Invoice information.

Payment status.

Total usage events.

Usage by event type.

Support ticket count.

Average resolution time.

Cancellation information.

Renewal or cancellation outcome, where observable.

Integration requirements

Use appropriate Pandas merge and aggregation operations.

Handle one-to-many relationships correctly.

Aggregate invoices, usage events, and support tickets before joining them to avoid duplicate inflation.

Avoid incorrect many-to-many joins.

Identify unmatched records.

Preserve source information wherever practical.

Display reconciliation statistics.

Store the processed customer-period records in SQLite.

Allow users to inspect and search the integrated dataset.

9. OVERVIEW DASHBOARD

Create an informative main dashboard with dynamically calculated KPI metrics.

Key Performance Indicators

Total Customers

Active Subscriptions

Cancelled Subscriptions

Renewal Rate

Churn Rate

Average Monthly Recurring Revenue

Total Usage Events

Average Usage per Customer-Period

Total Support Tickets

Average Ticket Resolution Time

Dashboard presentation

Present KPIs using a clean, premium typographic layout.

Do not put every metric inside a separate colourful card. Use whitespace, subtle separators, and carefully aligned numerical values.

Include:

Billing-period filters.

Subscription-plan filters.

Customer-segment filters.

Region filters.

Subscription-status filters.

All relevant KPI values, charts, and tables must update dynamically when filters change.

Display a concise analytical summary highlighting important observations from the currently selected data.

10. CUSTOMER ENGAGEMENT ANALYSIS

Develop a dedicated section for understanding customer product usage and engagement.

Usage Analytics

Include:

Monthly product usage trends.

Usage by subscription plan.

Usage by customer segment.

Usage by event type.

Customer usage distribution.

High, medium, and low engagement groups.

Average usage per customer-period.

Support Analytics

Include:

Total support tickets.

Tickets by issue type.

Tickets by priority.

Open versus resolved tickets.

Average resolution time.

Support ticket trends over time.

Support activity by subscription plan.

Visualisations

Use:

Line charts.

Bar charts.

Donut charts.

Histograms.

Scatter plots.

Add short, data-driven interpretations below important charts.

Keep all chart styling consistent with the premium design language.

11. CHURN AND RENEWAL ANALYSIS

Create a dedicated module to investigate renewal and cancellation behaviour.

Include:

Renewal versus cancellation distribution.

Monthly cancellation trends.

Renewal rates by subscription plan.

Churn rates by customer segment.

Churn rates by region.

Cancellation reasons distribution.

Revenue associated with cancelled subscriptions.

Invoice payment status versus renewal behaviour.

Usage levels versus renewal outcomes.

Support ticket frequency versus cancellation outcomes.

Analytical comparisons

Compare:

High-engagement and low-engagement customers.

Customers with and without support tickets.

Paid and unpaid invoice groups.

Different subscription plans.

Different customer segments.

Use suitable interactive charts.

Ensure that all churn and renewal calculations have clearly defined eligibility criteria and denominators.

Do not assume that an active subscription automatically means a customer renewed during the current period.

12. COHORT ANALYSIS

Implement a proper cohort analysis module.

Group customers according to their signup month or first observed subscription period.

Analyse how customers behave over subsequent billing periods.

Include:

Cohort retention table.

Cohort-wise renewal rates.

Monthly retention trends.

Retention heatmap.

Comparison of signup cohorts.

Use a clearly labelled heatmap to display retention percentages across subsequent periods.

Explain the meaning of cohort retention values.

Do not treat missing observation periods as confirmed cancellations.

13. TRANSPARENT RISK REVIEW

Develop a dedicated risk-review module.

Identify customer-period records that may deserve further investigation based on observable indicators.

Create transparent rule-based groups:

Low Engagement.

Payment Concerns.

High Support Activity.

Multiple Review Indicators.

No Immediate Review Indicator.

Example indicators

Product usage below a defined baseline.

Repeated unpaid or overdue invoices.

High support ticket frequency.

Long ticket resolution times.

Multiple concerning indicators occurring together.

Display for each flagged customer:

Customer ID.

Account name.

Subscription plan.

Billing period.

Usage activity.

Invoice status.

Support ticket count.

Review category.

Specific reason for inclusion.

Allow filtering and individual customer inspection.

Critical requirement: These are transparent, rule-based investigation groups, not predictions of future cancellation. Do not present risk scores as probabilities or claim that customers will definitely churn.

Explain the criteria used to classify each group.

14. DETAILED RECORDS AND EXPLORATION

Create an interactive data exploration section.

Include:

Searchable customer table.

Sortable columns.

Pagination.

Customer ID search.

Billing-period filters.

Subscription-plan filters.

Region filters.

Status filters.

Individual customer details.

Allow users to inspect:

Subscription history.

Related invoices.

Product usage events.

Support tickets.

Cancellation information.

Implement drill-down functionality from relevant dashboard charts into supporting records.

Every analytical result should be traceable to its underlying processed records.

15. REPORTS AND EXPORT

Implement functional export features.

Allow users to:

Download cleaned CSV datasets.

Download the integrated customer-period dataset.

Export filtered records.

Export KPI summaries.

Generate a concise analytical report.

The report should include:

Project overview.

Dataset description.

Data quality summary.

Data preprocessing operations.

Data integration results.

Analytical measures.

Important visualisations.

Renewal and churn findings.

Cohort analysis.

Risk-review summary.

Limitations.

Conclusion.

16. ANALYTICAL MEASURES AND FORMULAS

Implement the following measures correctly.

A. Renewal Rate

[
\text{Renewal Rate} =
\frac{\text{Customers Renewed}}
{\text{Customers Due for Renewal}}
\times 100
]

B. Churn Rate

[
\text{Churn Rate} =
\frac{\text{Customers Cancelled}}
{\text{Customers Eligible for Renewal}}
\times 100
]

C. Usage Intensity

[
\text{Usage Intensity} =
\frac{\text{Total Usage Events}}
{\text{Customer-Period Records}}
]

D. Support Ticket Rate

[
\text{Support Ticket Rate} =
\frac{\text{Total Support Tickets}}
{\text{Customer-Period Records}}
]

E. Average Resolution Time

[
\text{Average Resolution Time} =
\frac{\text{Total Resolution Hours}}
{\text{Resolved Tickets with Valid Resolution Times}}
]

F. Customer Retention Rate

[
\text{Retention Rate} =
\frac{\text{Customers Retained from Original Cohort}}
{\text{Original Eligible Cohort Customers}}
\times 100
]

Handle zero denominators, missing values, and insufficient observations appropriately.

Provide access to calculation definitions through tooltips or a methodology section.

17. DATABASE AND BACKEND FUNCTIONALITY

Use SQLite for persistent storage.

Implement appropriate tables for:

Uploaded datasets or dataset metadata.

Cleaned subscriptions.

Invoices.

Usage events.

Support tickets.

Cancellations.

Integrated customer-period records.

Processing logs.

Use Flask routes to handle:

CSV uploads.

Dataset validation.

Data cleaning.

Data integration.

Dashboard KPI requests.

Chart data requests.

Filters.

Customer record searches.

Risk-review results.

CSV exports.

Sample dataset loading.

Use appropriate exception handling and input validation.

Ensure that the application does not lose processed data whenever a dashboard page is refreshed.

18. EXPECTED PROJECT STRUCTURE

Maintain a simple and organised folder structure.

Subscription-Churn-Analytics/

├── app.py

├── requirements.txt

├── database/
│ └── analytics.db

├── data/
│ ├── subscriptions.csv
│ ├── invoices.csv
│ ├── usage_events.csv
│ ├── support_tickets.csv
│ └── cancellations.csv

├── modules/
│ ├── data_generation.py
│ ├── data_cleaning.py
│ ├── data_integration.py
│ ├── analytics.py
│ └── risk_analysis.py

├── templates/
│ └── index.html

└── static/
├── css/
│ └── style.css
└── js/
└── dashboard.js

You may introduce additional files if genuinely necessary, but keep the overall architecture simple.

19. FIRST-TIME USER EXPERIENCE

The application must work immediately after installation.

A user should not need to upload datasets just to see the dashboard.

Provide:

A Load Sample Dataset button.

A clear empty-state screen.

Sample CSV download options.

Upload instructions.

A processing status indicator.

A dashboard populated with sample analytical results.

When the user uploads custom CSV files, the application must process those files and update the analytics accordingly.

Clearly distinguish sample data from user-uploaded data.

20. FINAL TESTING REQUIREMENTS

Before declaring development complete, verify:

Application starts without errors.

All five CSV upload controls work.

Sample datasets load correctly.

CSV validation works.

Column mapping works.

Data cleaning works.

Customer ID standardisation works.

Billing-period reconciliation works.

Data integration avoids duplicate inflation.

SQLite storage works.

Analytical formulas are correct.

KPI metrics update dynamically.

Charts update dynamically.

Filters work correctly.

Cohort analysis works.

Risk-review groups work.

Customer drill-down works.

CSV exports work.

Light/dark themes work.

No major runtime errors remain.

21. FINAL DELIVERABLES

Provide:

Complete working application.

All frontend source files.

All backend source files.

Synthetic datasets in CSV format.

SQLite database implementation.

requirements.txt.

Proper folder structure.

Installation instructions.

Exact commands to run the application.

A brief explanation of the architecture.

The application must run locally using:

python app.py

The user should be able to open the application in a browser and immediately interact with the dashboard.

Do not provide only code snippets, design previews, or a project plan. Build the complete working project and verify its functionality.

FINAL DEVELOPMENT PRIORITY

The application must demonstrate the complete Data Analytics lifecycle:

Data Collection → Data Cleaning → Data Preprocessing → Data Integration → Data Storage → Exploratory Data Analysis → Statistical Measures → Data Visualisation → Analytical Interpretation → Reporting.

The final website must be:

Premium and sophisticated.

Minimal and uncluttered.

Built using Times New Roman throughout.

Styled with solid, elegant, professional colours.

Free from excessive boxes, shaded sections, and gradients.

Technically reliable.

Analytically meaningful.

Suitable for a university-level Data Analytics project demonstration and viva.

Most importantly: Functionality and analytical correctness come first, followed by premium UI/UX design.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c7a7fd9f-0ac9-41ab-97ed-5c3152f85ebf).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
