import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  ArrowDownToLine,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Database,
  FileCheck2,
  FileDown,
  FileText,
  FilterX,
  LayoutDashboard,
  Menu,
  Moon,
  Search,
  ShieldAlert,
  Sun,
  TableProperties,
  Upload,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type ChangeEvent, type DragEvent } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import {
  DATASET_INFO,
  DATASET_KEYS,
  EMPTY_DATASETS,
  REVIEW_THRESHOLDS,
  canonicalCustomerId,
  cohortAnalysis,
  displayPeriod,
  filterRecords,
  generateSampleData,
  parseCsv,
  processDatasets,
  recordsToCsv,
  riskReviews,
  rowsToCsv,
  standardizeHeaders,
  summarize,
  validateDatasetRows,
  type AnalyticsFilters,
  type CustomerPeriodRecord,
  type DatasetCollection,
  type DatasetKey,
  type RawRow,
  type ReviewCategory,
} from "@/lib/churn-analytics";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Subscription Churn & Engagement Investigation | Analytics Workspace" },
      { name: "description", content: "An interactive customer-period analytics workspace for data quality, engagement, renewal, cohort retention, and transparent risk review." },
      { property: "og:title", content: "Subscription Churn & Engagement Investigation" },
      { property: "og:description", content: "Reconcile subscription records and investigate engagement, renewal cohorts, and customer-period review indicators." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type ViewKey = "overview" | "uploads" | "quality" | "engagement" | "churn" | "cohorts" | "risk" | "records" | "reports";
type PendingUpload = {
  key: DatasetKey;
  name: string;
  size: number;
  parsed: RawRow[];
  missingColumns: string[];
  preview: RawRow[];
};

const navigation: { key: ViewKey; label: string; icon: typeof LayoutDashboard; group: string }[] = [
  { key: "overview", label: "Overview dashboard", icon: LayoutDashboard, group: "Workspace" },
  { key: "uploads", label: "Data upload centre", icon: Upload, group: "Workspace" },
  { key: "quality", label: "Data quality & preprocessing", icon: FileCheck2, group: "Workspace" },
  { key: "engagement", label: "Customer engagement", icon: Activity, group: "Analysis" },
  { key: "churn", label: "Churn & renewal", icon: BarChart3, group: "Analysis" },
  { key: "cohorts", label: "Cohort analysis", icon: CalendarDays, group: "Analysis" },
  { key: "risk", label: "Risk review", icon: ShieldAlert, group: "Analysis" },
  { key: "records", label: "Detailed records", icon: TableProperties, group: "Explore" },
  { key: "reports", label: "Reports & export", icon: FileText, group: "Explore" },
];

const defaultFilters: AnalyticsFilters = { period: "all", plan: "all", segment: "all", region: "all", status: "all" };
const chartColors = ["var(--color-chart-1)", "var(--color-chart-2)", "var(--color-chart-3)", "var(--color-chart-4)", "var(--color-chart-5)"];
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const percentage = (value: number): string => `${value.toFixed(1)}%`;
const compactNumber = (value: number): string => integer.format(Math.round(value));

function downloadFile(filename: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function groupBy<T>(rows: T[], keyFor: (row: T) => string, amountFor: (row: T) => number = () => 1) {
  const groups = new Map<string, number>();
  for (const row of rows) {
    const key = keyFor(row) || "Unknown";
    groups.set(key, (groups.get(key) ?? 0) + amountFor(row));
  }
  return [...groups.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

function toSimpleRows(rows: RawRow[]): RawRow[] {
  return rows.slice(0, 6).map((row) => {
    const clean: RawRow = {};
    for (const [key, value] of Object.entries(row)) clean[key] = value;
    return clean;
  });
}

function Index() {
  const [datasets, setDatasets] = useState<DatasetCollection>(() => generateSampleData());
  const [sourceMode, setSourceMode] = useState<"sample" | "custom">("sample");
  const [view, setView] = useState<ViewKey>("overview");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [filters, setFilters] = useState<AnalyticsFilters>(defaultFilters);
  const [pendingUpload, setPendingUpload] = useState<PendingUpload | null>(null);
  const [uploadMessage, setUploadMessage] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [dropDataset, setDropDataset] = useState<DatasetKey>("subscriptions");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [recordPage, setRecordPage] = useState(0);
  const [sortColumn, setSortColumn] = useState<keyof CustomerPeriodRecord>("customerId");
  const [sortAscending, setSortAscending] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState<CustomerPeriodRecord | null>(null);
  const [riskCategory, setRiskCategory] = useState("all");
  const [storageReady, setStorageReady] = useState(false);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("subscription-analytics-workspace");
      if (saved) {
        const parsed = JSON.parse(saved) as { datasets?: DatasetCollection; sourceMode?: "sample" | "custom"; theme?: "light" | "dark" };
        if (parsed.datasets && DATASET_KEYS.every((key) => Array.isArray(parsed.datasets?.[key]))) {
          setDatasets(parsed.datasets);
          setSourceMode(parsed.sourceMode === "custom" ? "custom" : "sample");
        }
        if (parsed.theme === "dark" || parsed.theme === "light") setTheme(parsed.theme);
      }
    } catch {
      setStorageError(true);
    }
    setStorageReady(true);
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem("subscription-analytics-workspace", JSON.stringify({ datasets, sourceMode, theme }));
    } catch {
      setStorageError(true);
    }
  }, [datasets, sourceMode, theme, storageReady]);

  const processed = useMemo(() => processDatasets(datasets), [datasets]);
  const filteredRecords = useMemo(() => filterRecords(processed.records, filters), [processed.records, filters]);
  const summary = useMemo(() => summarize(filteredRecords), [filteredRecords]);
  const availablePeriods = useMemo(() => [...new Set(processed.records.map((record) => record.period))].sort(), [processed.records]);
  const availablePlans = useMemo(() => [...new Set(processed.records.map((record) => record.plan))].sort(), [processed.records]);
  const availableSegments = useMemo(() => [...new Set(processed.records.map((record) => record.segment))].sort(), [processed.records]);
  const availableRegions = useMemo(() => [...new Set(processed.records.map((record) => record.region))].sort(), [processed.records]);

  const trendData = useMemo(() => {
    const periods = [...new Set(filteredRecords.map((record) => record.period))].sort();
    return periods.map((period) => {
      const records = filteredRecords.filter((record) => record.period === period);
      return {
        period,
        label: displayPeriod(period),
        usage: records.reduce((total, record) => total + record.usageEvents, 0),
        tickets: records.reduce((total, record) => total + record.ticketCount, 0),
        renewed: records.filter((record) => record.outcome === "renewed").length,
        cancelled: records.filter((record) => record.outcome === "cancelled").length,
        mrr: records.reduce((total, record) => total + record.mrr, 0),
      };
    });
  }, [filteredRecords]);

  const planOutcomes = useMemo(() => {
    const plans = [...new Set(filteredRecords.map((record) => record.plan))].sort();
    return plans.map((plan) => {
      const rows = filteredRecords.filter((record) => record.plan === plan);
      const renewed = rows.filter((record) => record.outcome === "renewed").length;
      const cancelled = rows.filter((record) => record.outcome === "cancelled").length;
      return { name: plan, renewed, cancelled, rate: renewed + cancelled > 0 ? renewed / (renewed + cancelled) * 100 : 0 };
    });
  }, [filteredRecords]);

  const cancellationReasons = useMemo(() => groupBy(filteredRecords.filter((record) => record.outcome === "cancelled"), (record) => record.cancellationReason || "Not recorded"), [filteredRecords]);
  const eventTypeData = useMemo(() => {
    const totals = new Map<string, number>();
    for (const record of filteredRecords) {
      for (const [eventType, count] of Object.entries(record.usageByEventType)) totals.set(eventType, (totals.get(eventType) ?? 0) + count);
    }
    return [...totals.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [filteredRecords]);
  const issueData = useMemo(() => groupBy(filteredRecords.flatMap((record) => record.issueTypes), (issue) => issue), [filteredRecords]);
  const paymentOutcomes = useMemo(() => {
    const statuses = ["paid", "unpaid", "overdue", "not recorded"];
    return statuses.map((name) => {
      const rows = filteredRecords.filter((record) => record.paymentStatus === name);
      return {
        name,
        renewed: rows.filter((record) => record.outcome === "renewed").length,
        cancelled: rows.filter((record) => record.outcome === "cancelled").length,
      };
    }).filter((row) => row.renewed + row.cancelled > 0);
  }, [filteredRecords]);
  const cohorts = useMemo(() => cohortAnalysis(filteredRecords), [filteredRecords]);
  const reviews = useMemo(() => riskReviews(filteredRecords), [filteredRecords]);
  const riskGroups = useMemo(() => groupBy(reviews, (review) => review.category), [reviews]);

  const currentPage = navigation.find((item) => item.key === view);
  const currentTitle = currentPage?.label ?? "Overview dashboard";
  const currentNavGroup = currentPage?.group ?? "Workspace";

  const updateFilter = (key: keyof AnalyticsFilters, value: string) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  };

  const loadSample = () => {
    setDatasets(generateSampleData());
    setSourceMode("sample");
    setFilters(defaultFilters);
    setPendingUpload(null);
    setUploadMessage("Sample dataset loaded. The dashboard is ready to explore.");
  };

  const inspectFile = async (key: DatasetKey, file: File) => {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setPendingUpload(null);
      setUploadMessage("Choose a CSV file to continue.");
      return;
    }
    try {
      const parsed = parseCsv(await file.text());
      const validation = validateDatasetRows(key, parsed);
      setPendingUpload({ key, name: file.name, size: file.size, parsed, missingColumns: validation.missingColumns, preview: validation.preview });
      setUploadMessage(validation.missingColumns.length > 0 ? "Some required columns are missing. Check the names or choose another file." : "File checked. Review the preview before replacing this dataset.");
      setDropDataset(key);
    } catch {
      setPendingUpload(null);
      setUploadMessage("The file could not be read as CSV. Check its encoding and try again.");
    }
  };

  const onFileChange = (key: DatasetKey) => (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (file) void inspectFile(key, file);
    event.currentTarget.value = "";
  };

  const processUpload = () => {
    if (!pendingUpload || pendingUpload.missingColumns.length > 0) return;
    setDatasets((previous) => ({ ...previous, [pendingUpload.key]: pendingUpload.parsed }));
    setSourceMode("custom");
    setFilters(defaultFilters);
    setUploadMessage(`${DATASET_INFO[pendingUpload.key].label} replaced with ${pendingUpload.name}. Records are reconciled in the current workspace.`);
    setPendingUpload(null);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void inspectFile(dropDataset, file);
  };

  const loadTemplate = (key: DatasetKey) => {
    const headers = DATASET_INFO[key].required;
    const csv = `${headers.join(",")}\n`;
    downloadFile(`${key}_template.csv`, csv);
  };

  const handleSort = (column: keyof CustomerPeriodRecord) => {
    if (column === sortColumn) setSortAscending((previous) => !previous);
    else {
      setSortColumn(column);
      setSortAscending(true);
    }
    setRecordPage(0);
  };

  const openRecord = (record: CustomerPeriodRecord) => setSelectedRecord(record);

  const reportText = useMemo(() => {
    const cancelled = summary.cancelledSubscriptions;
    const highestReason = cancellationReasons[0];
    const topRegion = groupBy(filteredRecords, (record) => record.region)[0];
    return [
      "SUBSCRIPTION CHURN AND ENGAGEMENT INVESTIGATION",
      "Analytical summary",
      "",
      `Source: ${sourceMode === "sample" ? "Synthetic sample dataset" : "User-uploaded datasets"}`,
      `Customer-period records: ${integer.format(filteredRecords.length)}`,
      `Unique customers: ${integer.format(summary.totalCustomers)}`,
      `Renewal rate: ${percentage(summary.renewalRate)} (${summary.renewed} renewed / ${summary.eligible} eligible customer-periods)`,
      `Churn rate: ${percentage(summary.churnRate)} (${cancelled} explicit cancellations / ${summary.eligible} eligible customer-periods)`,
      `Average monthly recurring revenue: ${currency.format(summary.averageMrr)}`,
      `Usage intensity: ${summary.averageUsage.toFixed(1)} events per customer-period`,
      `Support ticket rate: ${summary.supportTickets / Math.max(filteredRecords.length, 1)}`,
      `Average resolution time: ${summary.averageResolutionHours.toFixed(1)} hours across resolved tickets with valid durations`,
      `Data quality: ${processed.quality.percentage.toFixed(1)}% valid distinct source rows; ${processed.quality.unmatchedRecords} related rows did not reconcile.`,
      `Largest cancellation reason group: ${highestReason ? `${highestReason.name} (${highestReason.value})` : "No cancellation reasons observed"}.`,
      `Most represented region: ${topRegion ? `${topRegion.name} (${topRegion.value} customer-periods)` : "No region available"}.`,
      `Risk review groups are transparent review cues, not predictions or probabilities. ${reviews.filter((review) => review.category !== "No immediate review indicator").length} records have at least one rule-based indicator.`,
      "",
      "Methodology and limitations",
      "Renewal is counted only when a consecutive next billing-period subscription record is observed. Churn is counted only for explicit cancellation records or a cancelled subscription status. The most recent period is normally not renewal-eligible because the next period is not yet observable.",
      "Cohort retention counts observed active subscription records divided by original observed cohort size. Missing periods are not treated as confirmed cancellations. Uploaded datasets are reconciled in this browser workspace; results depend on supplied fields and matchable customer-period keys.",
    ].join("\n");
  }, [cancellationReasons, filteredRecords, processed.quality, reviews, sourceMode, summary]);

  const renderFilters = () => (
    <div className="filter-bar" aria-label="Dashboard filters">
      <FilterField label="Billing period" value={filters.period} onChange={(value) => updateFilter("period", value)} options={availablePeriods.map((period) => [period, displayPeriod(period)])} />
      <FilterField label="Plan" value={filters.plan} onChange={(value) => updateFilter("plan", value)} options={availablePlans.map((plan) => [plan, plan])} />
      <FilterField label="Customer segment" value={filters.segment} onChange={(value) => updateFilter("segment", value)} options={availableSegments.map((segment) => [segment, segment])} />
      <FilterField label="Region" value={filters.region} onChange={(value) => updateFilter("region", value)} options={availableRegions.map((region) => [region, region])} />
      <FilterField label="Subscription status" value={filters.status} onChange={(value) => updateFilter("status", value)} options={[["active", "Active"], ["cancelled", "Cancelled"]]} />
      <Button variant="ghost" size="sm" className="h-9" onClick={() => setFilters(defaultFilters)} aria-label="Clear all filters"><FilterX /> Clear</Button>
    </div>
  );

  const renderMetricGrid = () => (
    <div className="metric-grid" aria-label="Key performance indicators">
      <Metric value={integer.format(summary.totalCustomers)} label="Total customers" />
      <Metric value={integer.format(summary.activeSubscriptions)} label="Active subscriptions" note="Customer-period records" />
      <Metric value={integer.format(summary.cancelledSubscriptions)} label="Explicit cancellations" note={`${summary.eligible} eligible outcomes`} />
      <Metric value={percentage(summary.renewalRate)} label="Renewal rate" note="Renewed ÷ eligible outcomes" />
      <Metric value={percentage(summary.churnRate)} label="Churn rate" note="Cancelled ÷ eligible outcomes" />
      <Metric value={currency.format(summary.averageMrr)} label="Average MRR" note="Per customer-period" />
      <Metric value={compactNumber(summary.usageEvents)} label="Total usage events" />
      <Metric value={summary.averageUsage.toFixed(1)} label="Average usage" note="Per customer-period" />
      <Metric value={compactNumber(summary.supportTickets)} label="Support tickets" />
      <Metric value={`${summary.averageResolutionHours.toFixed(1)}h`} label="Avg. resolution" note="Resolved tickets with valid hours" />
    </div>
  );

  const renderOverview = () => {
    const bestPlan = [...planOutcomes].filter((plan) => plan.rate > 0).sort((a, b) => b.rate - a.rate)[0];
    const topCancellation = cancellationReasons[0];
    return (
      <>
        <PageHeading kicker="Executive overview" title="Subscription Churn & Engagement Investigation" description="A reconciled customer-period view of recurring revenue, product activity, support, and observable renewal outcomes." />
        {renderFilters()}
        {renderMetricGrid()}
        <div className="chart-grid">
          <ChartPanel title="Engagement & support over time" note="Aggregated within the current filter selection" height="260px">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="usage" name="Usage events" stroke={chartColors[0]} fill={chartColors[0]} fillOpacity={0.12} strokeWidth={2} />
                <Area type="monotone" dataKey="tickets" name="Support tickets" stroke={chartColors[1]} fill={chartColors[1]} fillOpacity={0.05} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartPanel>
          <ChartPanel title="Renewal by subscription plan" note="Renewal rate among records with observable outcomes" height="260px">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={planOutcomes} layout="vertical" margin={{ top: 4, right: 14, bottom: 0, left: 10 }}>
                <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tickFormatter={(value: number) => `${value}%`} tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={88} tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="rate" name="Renewal rate" fill={chartColors[0]} barSize={15} />
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>
        </div>
        <div className="insight-band">
          <div className="insight-icon"><CircleHelp size={20} /></div>
          <div><div className="eyebrow">Selected data observations</div><p>{summary.eligible > 0 ? `${percentage(summary.renewalRate)} of ${summary.eligible} customer-period outcomes renewed where a next period or explicit cancellation was observable.` : "No eligible renewal outcomes are present in this filtered selection."} {bestPlan ? `${bestPlan.name} has the highest observed plan renewal rate at ${percentage(bestPlan.rate)}.` : "Plan renewal comparisons need observable outcomes."} {topCancellation ? `The most frequent recorded cancellation reason is ${topCancellation.name} (${topCancellation.value}).` : "No cancellation reasons are recorded in this selection."}</p></div>
        </div>
        <div className="chart-grid equal">
          <ChartPanel title="Renewal outcome distribution" note="Unknown outcomes are intentionally excluded from the denominator" height="220px">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={[{ name: "Renewed", value: summary.renewed }, { name: "Cancelled", value: summary.cancelledSubscriptions }]} dataKey="value" nameKey="name" innerRadius={58} outerRadius={84} paddingAngle={3}>
                  {[0, 1].map((index) => <Cell key={index} fill={chartColors[index]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <LegendRow items={[{ label: `Renewed ${summary.renewed}`, color: chartColors[0] }, { label: `Cancelled ${summary.cancelledSubscriptions}`, color: chartColors[1] }]} />
          </ChartPanel>
          <ChartPanel title="Monthly recurring revenue trend" note="Sum of MRR across visible customer-period records" height="220px">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 10, right: 10, bottom: 0, left: -12 }}>
                <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(value: number) => `$${Math.round(value / 1000)}k`} tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="mrr" name="MRR" stroke={chartColors[1]} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartPanel>
        </div>
      </>
    );
  };

  const renderUploads = () => (
    <>
      <PageHeading kicker="Data collection" title="Data upload centre" description="Load five related CSV sources. Each file is checked and previewed before replacing its current source." actions={<Button onClick={loadSample}><Database /> Load sample dataset</Button>} />
      <div className="source-chip" data-mode={sourceMode}><span>{sourceMode === "sample" ? "Synthetic sample data" : "Custom uploaded data"}</span><span>·</span><span>{integer.format(processed.records.length)} reconciled customer-period records</span></div>
      {uploadMessage && <div className="method-note" role="status">{uploadMessage}</div>}
      <div className="upload-grid">
        <div>
          <div className="section-title">Source files</div>
          <p className="section-note">Upload a CSV for any source. A new file replaces only that dataset.</p>
          {DATASET_KEYS.map((key) => {
            const info = DATASET_INFO[key];
            const rows = datasets[key].length;
            return <div className="upload-row" key={key}>
              <div><div className="table-primary">{info.label}</div><div className="upload-meta">{info.file} · {integer.format(rows)} source rows · {info.required.length} expected columns</div></div>
              <div className="upload-controls">
                <Button variant="ghost" size="sm" onClick={() => loadTemplate(key)} aria-label={`Download ${info.label} CSV template`}><ArrowDownToLine /> Template</Button>
                <label className="button-label">
                  <input type="file" accept=".csv,text/csv" onChange={onFileChange(key)} aria-label={`Choose ${info.label} CSV`} />
                  <span className="button-label-content"><Upload size={15} /> Browse</span>
                </label>
              </div>
            </div>;
          })}
        </div>
        <div>
          <div className="section-title">Drop a CSV file</div>
          <p className="section-note">Choose which source the file represents. Column variations are mapped automatically.</p>
          <div className="filter-field" style={{ margin: "14px 0" }}>
            <label htmlFor="drop-dataset">Dataset type</label>
            <select id="drop-dataset" className="upload-select" value={dropDataset} onChange={(event) => setDropDataset(event.currentTarget.value as DatasetKey)}>
              {DATASET_KEYS.map((key) => <option key={key} value={key}>{DATASET_INFO[key].label}</option>)}
            </select>
          </div>
          <div className="drop-zone" data-dragging={isDragging} onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={onDrop}>
            <Upload size={20} aria-hidden="true" />
            <div style={{ marginTop: 8 }}>Drop CSV here, or use Browse beside a source.</div>
            <div className="upload-meta">Files remain in this browser workspace.</div>
          </div>
        </div>
      </div>
      {pendingUpload && <div className="preview-box">
        <div className="chart-head"><div><div className="section-title">File preview</div><p className="section-note">{pendingUpload.name} · {(pendingUpload.size / 1024).toFixed(1)} KB · {integer.format(pendingUpload.parsed.length)} rows · {integer.format(Object.keys(pendingUpload.parsed[0] ?? {}).length)} columns</p></div><Button variant="ghost" size="icon" onClick={() => setPendingUpload(null)} aria-label="Dismiss file preview"><X /></Button></div>
        {pendingUpload.missingColumns.length > 0 && <p className="preview-alert">Missing required columns: {pendingUpload.missingColumns.join(", ")}</p>}
        {pendingUpload.parsed.length === 0 && <p className="preview-alert">The CSV has a header row but no data rows.</p>}
        <SimpleTable rows={toSimpleRows(pendingUpload.preview)} />
        <div className="upload-controls" style={{ marginTop: 14 }}>
          <Button onClick={processUpload} disabled={pendingUpload.missingColumns.length > 0 || pendingUpload.parsed.length === 0}><Check /> Process and replace source</Button>
          <Button variant="outline" onClick={() => setPendingUpload(null)}>Cancel</Button>
        </div>
      </div>}
      <div className="method-note">Sample rows include intentional customer-ID and period variations, a few duplicates, missing values, and unmatched related records. Review preprocessing exceptions before interpreting results.</div>
    </>
  );

  const renderQuality = () => (
    <>
      <PageHeading kicker="Data preparation" title="Data quality & preprocessing" description="Cleaning is explicit and traceable. Duplicate and invalid keys are logged; unmatched source rows are counted rather than silently merged." actions={<Button variant="outline" onClick={() => setView("uploads")}><Upload /> Manage source files</Button>} />
      {renderFilters()}
      <div className="stat-strip">
        <StatCell value={integer.format(processed.quality.recordsUploaded)} label="Source records uploaded" />
        <StatCell value={integer.format(processed.quality.validRecords)} label="Valid distinct source rows" />
        <StatCell value={integer.format(processed.quality.duplicates)} label="Duplicate records" />
        <StatCell value={`${processed.quality.percentage.toFixed(1)}%`} label="Distinct-row quality rate" />
        <StatCell value={integer.format(processed.quality.missingValues)} label="Missing source values" />
        <StatCell value={integer.format(processed.quality.invalidRecords)} label="Invalid integration keys" />
        <StatCell value={integer.format(processed.quality.unmatchedRecords)} label="Unmatched related rows" />
        <StatCell value={integer.format(processed.quality.reconciledRecords)} label="Reconciled customer-periods" />
      </div>
      <div className="chart-grid equal">
        <section>
          <h2 className="section-title">Source-level reconciliation</h2>
          <p className="section-note">Rows grouped by source before integration.</p>
          <div className="data-table-wrap" style={{ marginTop: 16 }}><table className="data-table"><thead><tr><th>Dataset</th><th>Uploaded</th><th>Valid</th><th>Duplicate</th><th>Invalid</th></tr></thead><tbody>{DATASET_KEYS.map((key) => <tr key={key}><td>{DATASET_INFO[key].label}</td><td>{processed.quality.byDataset[key].uploaded}</td><td>{processed.quality.byDataset[key].valid}</td><td>{processed.quality.byDataset[key].duplicates}</td><td>{processed.quality.byDataset[key].invalid}</td></tr>)}</tbody></table></div>
        </section>
        <section>
          <h2 className="section-title">Transformations performed</h2>
          <p className="section-note">The same rules run after every upload.</p>
          <div className="transform-list">{processed.quality.transformations.map((transformation) => <div className="transform-item" key={transformation}><CheckCircle2 size={16} /><span>{transformation}</span></div>)}</div>
        </section>
      </div>
      <section>
        <div className="chart-head"><div><h2 className="section-title">Exception log</h2><p className="section-note">First {Math.min(80, processed.quality.exceptions.length)} of {processed.quality.exceptions.length} recorded exceptions.</p></div><Button variant="outline" size="sm" onClick={() => downloadFile("data_quality_exceptions.csv", rowsToCsv(processed.quality.exceptions.map((exception, index) => ({ exception_number: index + 1, detail: exception }))))}><FileDown /> Export log</Button></div>
        {processed.quality.exceptions.length > 0 ? <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Reference</th><th>Exception detail</th></tr></thead><tbody>{processed.quality.exceptions.map((exception, index) => <tr key={`${index}-${exception}`}><td>{String(index + 1).padStart(3, "0")}</td><td>{exception}</td></tr>)}</tbody></table></div> : <div className="empty-state"><CheckCircle2 size={22} /><strong>No exceptions recorded</strong><p>Upload source data to review cleaning and reconciliation notes.</p></div>}
      </section>
      <section style={{ marginTop: 34 }}><h2 className="section-title">Before and after sample</h2><p className="section-note">Current standardized customer-period records after aggregating one-to-many sources.</p><div style={{ marginTop: 14 }}><IntegratedTable records={filteredRecords.slice(0, 8)} onSelect={openRecord} /></div></section>
    </>
  );

  const renderEngagement = () => {
    const engagementGroups = [
      { name: "Low", value: filteredRecords.filter((record) => record.usageEvents < 5).length },
      { name: "Medium", value: filteredRecords.filter((record) => record.usageEvents >= 5 && record.usageEvents < 20).length },
      { name: "High", value: filteredRecords.filter((record) => record.usageEvents >= 20).length },
    ];
    const usageByPlan = groupBy(filteredRecords, (record) => record.plan, (record) => record.usageEvents);
    const usageBySegment = groupBy(filteredRecords, (record) => record.segment, (record) => record.usageEvents);
    const supportByPlan = groupBy(filteredRecords, (record) => record.plan, (record) => record.ticketCount);
    return <>
      <PageHeading kicker="Customer behaviour" title="Customer engagement analysis" description="Explore product activity and support load across time, plans, segments, and customer-period records." />
      {renderFilters()}
      <div className="stat-strip"><StatCell value={compactNumber(summary.usageEvents)} label="Total usage events" /><StatCell value={summary.averageUsage.toFixed(1)} label="Usage intensity / customer-period" /><StatCell value={compactNumber(summary.supportTickets)} label="Total support tickets" /><StatCell value={`${summary.averageResolutionHours.toFixed(1)} h`} label="Avg. resolved ticket time" /></div>
      <div className="chart-grid equal">
        <ChartPanel title="Monthly product usage" note="Sum of event_count across matched customer-periods" height="255px"><ResponsiveContainer width="100%" height="100%"><LineChart data={trendData} margin={{ top: 10, right: 10, bottom: 0, left: -14 }}><CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="label" tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip /><Line type="monotone" dataKey="usage" name="Usage events" stroke={chartColors[0]} strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer><p className="chart-interpretation">{trendData.length > 1 ? `Usage is shown for ${trendData.length} observed billing periods; absent source periods are not interpolated.` : "Add more billing periods to compare usage trends."}</p></ChartPanel>
        <ChartPanel title="Usage by event type" note="Counted event activity from matched records" height="255px"><ResponsiveContainer width="100%" height="100%"><BarChart data={eventTypeData} margin={{ top: 10, right: 10, bottom: 20, left: -14 }}><CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="name" interval={0} angle={-15} textAnchor="end" height={52} tick={{ fill: "var(--color-muted-foreground)", fontSize: 9 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="value" name="Usage events" fill={chartColors[0]} barSize={28} /></BarChart></ResponsiveContainer><p className="chart-interpretation">{eventTypeData[0] ? `${eventTypeData[0].name} is the most common event type in this selection.` : "No matched event types in the current selection."}</p></ChartPanel>
      </div>
      <div className="chart-grid equal">
        <ChartPanel title="Usage by plan" note="Total event_count; compare customer mix before interpretation" height="235px"><ResponsiveContainer width="100%" height="100%"><BarChart data={usageByPlan} margin={{ top: 8, right: 10, bottom: 0, left: -10 }}><CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="name" tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="value" name="Usage events" fill={chartColors[1]} barSize={28} /></BarChart></ResponsiveContainer></ChartPanel>
        <ChartPanel title="Customer-period engagement groups" note="Low: under 5 events · Medium: 5–19 · High: 20+" height="235px"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={engagementGroups} dataKey="value" nameKey="name" innerRadius={52} outerRadius={78} paddingAngle={3}>{engagementGroups.map((row, index) => <Cell key={row.name} fill={chartColors[index]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer><LegendRow items={engagementGroups.map((row, index) => ({ label: `${row.name} · ${row.value}`, color: chartColors[index] ?? chartColors[0] }))} /></ChartPanel>
      </div>
      <div className="chart-grid equal">
        <ChartPanel title="Support issue categories" note="Ticket counts from matched records" height="220px"><ResponsiveContainer width="100%" height="100%"><BarChart data={issueData} layout="vertical" margin={{ top: 3, right: 18, bottom: 0, left: 0 }}><CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" horizontal={false} /><XAxis type="number" tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis type="category" dataKey="name" width={85} tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="value" name="Tickets" fill={chartColors[2]} barSize={14} /></BarChart></ResponsiveContainer></ChartPanel>
        <ChartPanel title="Support activity by plan" note="Total tickets per plan" height="220px"><ResponsiveContainer width="100%" height="100%"><BarChart data={supportByPlan} margin={{ top: 7, right: 8, bottom: 0, left: -12 }}><CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="name" tick={{ fill: "var(--color-muted-foreground)", fontSize: 9 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="value" name="Tickets" fill={chartColors[3]} barSize={26} /></BarChart></ResponsiveContainer></ChartPanel>
      </div>
      <div className="method-note">Usage intensity = summed event_count ÷ visible customer-period records. Support ticket rate = matched ticket count ÷ visible customer-period records. Resolution time uses resolved tickets only when a non-negative duration is present.</div>
      <section><h2 className="section-title">Usage by segment</h2><p className="section-note">Total event_count, not normalized for segment size.</p><SimpleTable rows={usageBySegment.map((row) => ({ segment: row.name, usage_events: row.value, customer_periods: filteredRecords.filter((record) => record.segment === row.name).length }))} /></section>
    </>;
  };

  const renderChurn = () => {
    const outcomes = [{ name: "Renewed", value: summary.renewed }, { name: "Cancelled", value: summary.cancelledSubscriptions }];
    const churnBySegment = groupBy(filteredRecords, (record) => record.segment, (record) => record.outcome === "cancelled" ? 1 : 0).filter((row) => row.value > 0);
    const churnByRegion = groupBy(filteredRecords, (record) => record.region, (record) => record.outcome === "cancelled" ? 1 : 0).filter((row) => row.value > 0);
    const usageOutcome = ["High engagement", "Low engagement"].map((name) => {
      const rows = filteredRecords.filter((record) => name === "High engagement" ? record.usageEvents >= 20 : record.usageEvents < 5);
      const eligible = rows.filter((record) => record.outcome !== "unknown");
      return { name, renewed: eligible.filter((record) => record.outcome === "renewed").length, cancelled: eligible.filter((record) => record.outcome === "cancelled").length };
    });
    const supportOutcome = ["With tickets", "No tickets"].map((name) => {
      const rows = filteredRecords.filter((record) => name === "With tickets" ? record.ticketCount > 0 : record.ticketCount === 0);
      const eligible = rows.filter((record) => record.outcome !== "unknown");
      return { name, renewed: eligible.filter((record) => record.outcome === "renewed").length, cancelled: eligible.filter((record) => record.outcome === "cancelled").length };
    });
    return <>
      <PageHeading kicker="Outcome investigation" title="Churn & renewal analysis" description="Compare only outcomes supported by observable next-period records or explicit cancellation evidence." />
      {renderFilters()}
      <div className="stat-strip"><StatCell value={summary.eligible.toLocaleString()} label="Eligible observed outcomes" /><StatCell value={summary.renewed.toLocaleString()} label="Observed renewals" /><StatCell value={summary.cancelledSubscriptions.toLocaleString()} label="Explicit cancellations" /><StatCell value={`${summary.renewalRate.toFixed(1)}% / ${summary.churnRate.toFixed(1)}%`} label="Renewal / churn rate" /></div>
      <div className="method-note"><strong>Eligibility:</strong> a record is eligible when its next consecutive billing-period subscription is present (renewed) or cancellation is explicitly recorded. Active status alone does not count as renewal. Records without an observable outcome are excluded; the latest period is commonly unknown.</div>
      <div className="chart-grid equal">
        <ChartPanel title="Monthly renewal and cancellation outcomes" note="Counts by observable outcome, not all active subscriptions" height="255px"><ResponsiveContainer width="100%" height="100%"><BarChart data={trendData} margin={{ top: 10, right: 12, bottom: 0, left: -12 }}><CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="label" tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="renewed" name="Renewed" fill={chartColors[0]} barSize={12} /><Bar dataKey="cancelled" name="Cancelled" fill={chartColors[3]} barSize={12} /></BarChart></ResponsiveContainer></ChartPanel>
        <ChartPanel title="Renewal rate by plan" note="Renewed ÷ (renewed + explicit cancellations)" height="255px"><ResponsiveContainer width="100%" height="100%"><BarChart data={planOutcomes} layout="vertical" margin={{ top: 3, right: 18, bottom: 0, left: 4 }}><CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" horizontal={false} /><XAxis type="number" domain={[0, 100]} tickFormatter={(value: number) => `${value}%`} tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis type="category" dataKey="name" width={90} tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="rate" name="Renewal rate" fill={chartColors[0]} barSize={15} /></BarChart></ResponsiveContainer></ChartPanel>
      </div>
      <div className="chart-grid equal">
        <ChartPanel title="Recorded cancellation reasons" note="Explicit cancellation rows only" height="235px"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={cancellationReasons} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={2}>{cancellationReasons.map((row, index) => <Cell key={row.name} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer><LegendRow items={cancellationReasons.slice(0, 5).map((row, index) => ({ label: `${row.name} · ${row.value}`, color: chartColors[index % chartColors.length] ?? chartColors[0] }))} /></ChartPanel>
        <ChartPanel title="Payment status vs. outcome" note="Renewal and cancellation counts in each payment group" height="235px"><ResponsiveContainer width="100%" height="100%"><BarChart data={paymentOutcomes} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}><CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="name" tick={{ fill: "var(--color-muted-foreground)", fontSize: 9 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="renewed" name="Renewed" fill={chartColors[0]} barSize={14} /><Bar dataKey="cancelled" name="Cancelled" fill={chartColors[3]} barSize={14} /></BarChart></ResponsiveContainer></ChartPanel>
      </div>
      <div className="chart-grid equal">
        <OutcomeComparison title="Usage level vs. renewal outcome" note="Low <5 events · high ≥20 events" items={usageOutcome} />
        <OutcomeComparison title="Support activity vs. renewal outcome" note="At least one ticket vs. none" items={supportOutcome} />
      </div>
      <div className="chart-grid equal">
        <ChartPanel title="Cancellations by segment" note="Counts; segment sizes differ" height="215px"><ResponsiveContainer width="100%" height="100%"><BarChart data={churnBySegment} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}><CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="name" tick={{ fill: "var(--color-muted-foreground)", fontSize: 9 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="value" name="Cancellations" fill={chartColors[3]} barSize={25} /></BarChart></ResponsiveContainer></ChartPanel>
        <ChartPanel title="Cancellations by region" note="Counts; region sizes differ" height="215px"><ResponsiveContainer width="100%" height="100%"><BarChart data={churnByRegion} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}><CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="name" tick={{ fill: "var(--color-muted-foreground)", fontSize: 9 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="value" name="Cancellations" fill={chartColors[1]} barSize={25} /></BarChart></ResponsiveContainer></ChartPanel>
      </div>
    </>;
  };

  const renderCohorts = () => {
    const cellMap = new Map(cohorts.cells.map((cell) => [`${cell.cohort}|${cell.month}`, cell]));
    return <>
      <PageHeading kicker="Longitudinal view" title="Cohort analysis" description="Customers are grouped by their first observed subscription month and followed across subsequent billing periods." />
      {renderFilters()}
      <div className="method-note">Each cell shows observed active customers in that cohort-period divided by the original observed cohort size. Missing observation periods are not treated as confirmed cancellations. Periods beyond the dataset’s latest observed month are not shown.</div>
      {cohorts.cohorts.length > 0 ? <div className="heatmap-wrap"><table className="heatmap"><thead><tr><th>Signup cohort</th>{Array.from({ length: cohorts.maxAge + 1 }, (_, index) => <th key={index}>Month {index}</th>)}</tr></thead><tbody>{cohorts.cohorts.map((cohort) => {
        const members = new Set(filteredRecords.filter((record) => (record.signupDate.slice(0, 7) || record.period) === cohort).map((record) => record.customerId)).size;
        return <tr key={cohort}><th>{displayPeriod(cohort)} <span className="table-secondary">({members})</span></th>{Array.from({ length: cohorts.maxAge + 1 }, (_, month) => {
          const cell = cellMap.get(`${cohort}|${month}`);
          if (!cell || cell.rate === null) return <td key={month} aria-label="No observation">—</td>;
          const heatClass = `heat-${Math.min(5, Math.max(0, Math.floor(cell.rate / 20)))}`;
          return <td key={month} className={heatClass} title={`${cell.retained} of ${cell.eligible} cohort customers observed active`}>{cell.rate.toFixed(0)}%</td>;
        })}</tr>;
      })}</tbody></table></div> : <div className="empty-state"><CalendarDays size={22} /><strong>No cohort periods available</strong><p>Upload subscription signup dates or observed customer-period records.</p></div>}
      <div className="chart-grid equal" style={{ marginTop: 30 }}>
        <ChartPanel title="Cohort size" note="Customers by first observed signup month" height="240px"><ResponsiveContainer width="100%" height="100%"><BarChart data={cohorts.cohorts.map((cohort) => ({ name: displayPeriod(cohort), size: new Set(filteredRecords.filter((record) => (record.signupDate.slice(0, 7) || record.period) === cohort).map((record) => record.customerId)).size }))} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}><CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="name" tick={{ fill: "var(--color-muted-foreground)", fontSize: 9 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="size" name="Customers" fill={chartColors[0]} barSize={18} /></BarChart></ResponsiveContainer></ChartPanel>
        <div><h2 className="section-title">Retention definition</h2><p className="section-note">Month 0 is the cohort’s first observed month. For each later billing period, the numerator counts customers with an observed active subscription; the denominator stays the original observed cohort size. This is observed retention, not a forecast.</p><div className="method-note">A blank cell means that the cohort had no available observation for that age within the selected data. It does not mean every customer in that cohort cancelled.</div></div>
      </div>
      <div className="chart-head"><div><h2 className="section-title">Cohort retention values</h2><p className="section-note">Long form, suitable for download and further analysis.</p></div><Button variant="outline" size="sm" onClick={() => downloadFile("cohort_retention.csv", rowsToCsv(cohorts.cells.map((cell) => ({ cohort: cell.cohort, month_number: cell.month, retained_customers: cell.retained, original_cohort_size: cell.eligible, retention_percent: cell.rate === null ? "" : Number(cell.rate.toFixed(1)) }))))}><FileDown /> Export table</Button></div>
      <SimpleTable rows={cohorts.cells.slice(0, 40).map((cell) => ({ cohort: cell.cohort, month_number: cell.month, retained_customers: cell.retained, original_cohort_size: cell.eligible, retention_percent: cell.rate === null ? "" : `${cell.rate.toFixed(1)}%` }))} />
    </>;
  };

  const renderRisk = () => {
    const categories: ReviewCategory[] = ["Low engagement", "Payment concerns", "High support activity", "Multiple review indicators", "No immediate review indicator"];
    const rows = reviews.filter((review) => riskCategory === "all" || review.category === riskCategory);
    return <>
      <PageHeading kicker="Transparent review rules" title="Risk review" description="Rule-based investigation groups highlight customer-periods for human review; they are not predictions of future cancellation." />
      {renderFilters()}
      <div className="method-note">Rules: low engagement is fewer than {REVIEW_THRESHOLDS.lowUsageBelow} usage events; payment concerns are at least {REVIEW_THRESHOLDS.repeatedPaymentIssuesAtLeast} unpaid or overdue invoices; high support activity is at least {REVIEW_THRESHOLDS.highTicketCountAtLeast} tickets or an average valid resolution time of {REVIEW_THRESHOLDS.longResolutionHoursAtLeast} hours or more. Two or more indicators are grouped as multiple review indicators.</div>
      <div className="stat-strip">{categories.map((category) => <StatCell key={category} value={String(reviews.filter((review) => review.category === category).length)} label={category} />)}</div>
      <div className="risk-filter-row"><label className="eyebrow" htmlFor="risk-category">Review group</label><select id="risk-category" className="upload-select" value={riskCategory} onChange={(event) => setRiskCategory(event.currentTarget.value)}><option value="all">All review groups</option>{categories.map((category) => <option value={category} key={category}>{category}</option>)}</select></div>
      <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Customer</th><th>Plan</th><th>Period</th><th>Usage</th><th>Payment</th><th>Tickets</th><th>Review category</th><th>Specific reasons</th></tr></thead><tbody>{rows.slice(0, 100).map((review) => <tr key={`${review.record.customerId}|${review.record.period}`}><td><Button variant="link" className="h-auto p-0" onClick={() => openRecord(review.record)}>{review.record.customerId}</Button><div className="table-secondary">{review.record.accountName}</div></td><td>{review.record.plan}</td><td>{displayPeriod(review.record.period)}</td><td>{review.record.usageEvents}</td><td><StatusBadge state={review.record.paymentStatus}>{review.record.paymentStatus}</StatusBadge></td><td>{review.record.ticketCount}</td><td>{review.category}</td><td className="risk-reason">{review.reasons.length ? review.reasons.join(" ") : "No configured rule was triggered."}</td></tr>)}</tbody></table></div>
      {rows.length === 0 && <div className="empty-state"><ShieldAlert size={22} /><strong>No records in this group</strong><p>Change the filters to review more customer-periods.</p></div>}
      {rows.length > 100 && <div className="method-note">Showing the first 100 of {rows.length} records. Use filters to narrow the investigation.</div>}
    </>;
  };

  const renderRecords = () => {
    const normalizedSearch = search.trim().toLowerCase();
    const searched = filteredRecords.filter((record) => `${record.customerId} ${record.accountName} ${record.email}`.toLowerCase().includes(normalizedSearch));
    const sorted = [...searched].sort((a, b) => {
      const first = a[sortColumn];
      const second = b[sortColumn];
      const comparison = typeof first === "number" && typeof second === "number" ? first - second : String(first).localeCompare(String(second));
      return sortAscending ? comparison : -comparison;
    });
    const pageSize = 12;
    const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
    const currentRows = sorted.slice(recordPage * pageSize, (recordPage + 1) * pageSize);
    return <>
      <PageHeading kicker="Integrated data" title="Detailed records" description="Search, sort, filter, and inspect customer-period records produced by the five-source integration." actions={<Button variant="outline" onClick={() => downloadFile("filtered_customer_periods.csv", recordsToCsv(filteredRecords))}><FileDown /> Export filtered</Button>} />
      {renderFilters()}
      <div className="table-toolbar"><div className="search-wrap"><Search size={16} /><input className="search-input" value={search} onChange={(event) => { setSearch(event.currentTarget.value); setRecordPage(0); }} placeholder="Search customer ID, account or email" aria-label="Search customer records" /></div><div className="pagination"><span>{integer.format(searched.length)} customer-periods</span><Button variant="ghost" size="icon" disabled={recordPage === 0} onClick={() => setRecordPage((page) => Math.max(0, page - 1))} aria-label="Previous page"><ChevronLeft /></Button><span>Page {Math.min(recordPage + 1, pageCount)} of {pageCount}</span><Button variant="ghost" size="icon" disabled={recordPage + 1 >= pageCount} onClick={() => setRecordPage((page) => Math.min(pageCount - 1, page + 1))} aria-label="Next page"><ChevronRight /></Button></div></div>
      <div className="data-table-wrap"><table className="data-table"><thead><tr>{(["customerId", "accountName", "period", "plan", "mrr", "status", "paymentStatus", "usageEvents", "ticketCount", "outcome"] as (keyof CustomerPeriodRecord)[]).map((column) => <th key={column}><Button variant="ghost" size="sm" className="h-auto px-1 py-0 text-xs" onClick={() => handleSort(column)}>{column === "customerId" ? "Customer ID" : column === "accountName" ? "Account" : column === "period" ? "Period" : column === "mrr" ? "MRR" : column === "paymentStatus" ? "Payment" : column === "usageEvents" ? "Usage" : column === "ticketCount" ? "Tickets" : column === "outcome" ? "Outcome" : column === "plan" ? "Plan" : "Status"}{sortColumn === column ? (sortAscending ? " ↑" : " ↓") : ""}</Button></th>)}</tr></thead><tbody>{currentRows.map((record) => <tr key={`${record.customerId}|${record.period}`}><td><Button variant="link" className="h-auto p-0" onClick={() => openRecord(record)}>{record.customerId}</Button></td><td>{record.accountName}</td><td>{displayPeriod(record.period)}</td><td>{record.plan}</td><td>{currency.format(record.mrr)}</td><td><StatusBadge state={record.status}>{record.status}</StatusBadge></td><td><StatusBadge state={record.paymentStatus}>{record.paymentStatus}</StatusBadge></td><td>{integer.format(record.usageEvents)}</td><td>{record.ticketCount}</td><td><StatusBadge state={record.outcome}>{record.outcome}</StatusBadge></td></tr>)}</tbody></table></div>
      {searched.length === 0 && <div className="empty-state"><Search size={22} /><strong>No matching customer-periods</strong><p>Try a different search term or clear one of the filters.</p></div>}
      <div className="method-note">Each row joins one subscription customer-period to pre-aggregated invoices, usage events, support tickets, and cancellation records. Related records without a matching subscription period are listed in Data Quality.</div>
    </>;
  };

  const renderReports = () => (
    <>
      <PageHeading kicker="Deliverables" title="Reports & export" description="Download the current integrated view, cleaned source records, quality exceptions, or a concise analytical summary." />
      {renderFilters()}
      <div className="upload-grid">
        <section><h2 className="section-title">Download datasets</h2><p className="section-note">Exports reflect the current filters where applicable.</p><div className="transform-list">
          <Button variant="outline" className="justify-start" onClick={() => downloadFile("customer_period_records.csv", recordsToCsv(filteredRecords))}><FileDown /> Integrated customer-period records ({filteredRecords.length})</Button>
          <Button variant="outline" className="justify-start" onClick={() => downloadFile("filtered_records.csv", recordsToCsv(filteredRecords))}><FileDown /> Filtered analytical records</Button>
          <Button variant="outline" className="justify-start" onClick={() => downloadFile("kpi_summary.csv", rowsToCsv(Object.entries(summary).map(([metric, value]) => ({ metric, value }))))}><FileDown /> KPI summary</Button>
          <Button variant="outline" className="justify-start" onClick={() => downloadFile("data_quality_exceptions.csv", rowsToCsv(processed.quality.exceptions.map((detail, index) => ({ exception_number: index + 1, detail }))))}><FileDown /> Data quality exception log</Button>
          {DATASET_KEYS.map((key) => <Button variant="ghost" className="justify-start" key={key} onClick={() => downloadFile(`cleaned_${key}.csv`, rowsToCsv(processed.cleaned[key]))}><ArrowDownToLine /> Cleaned {DATASET_INFO[key].label.toLowerCase()} ({processed.cleaned[key].length})</Button>)}
        </div></section>
        <section><h2 className="section-title">Analytical report</h2><p className="section-note">A concise report using the current filtered selection and explicit formula definitions.</p><div className="transform-list"><Button onClick={() => downloadFile("subscription_analytics_report.txt", reportText, "text/plain;charset=utf-8")}><FileText /> Download report</Button><Button variant="outline" onClick={() => navigator.clipboard?.writeText(reportText)}><FileCheck2 /> Copy report text</Button></div><div className="report-preview">{reportText}</div></section>
      </div>
    </>
  );

  const bodyByView: Record<ViewKey, () => React.ReactNode> = {
    overview: renderOverview,
    uploads: renderUploads,
    quality: renderQuality,
    engagement: renderEngagement,
    churn: renderChurn,
    cohorts: renderCohorts,
    risk: renderRisk,
    records: renderRecords,
    reports: renderReports,
  };

  return (
    <div className={`dashboard-root ${theme === "dark" ? "dark" : ""}`}>
      <div className="workspace-shell">
        <aside className="sidebar" data-open={mobileNavOpen} aria-label="Main navigation">
          <div className="flex items-center gap-3">
            <div className="brand-mark">CE</div>
            <div><div className="brand-title">Subscription analytics</div><div className="brand-subtitle">Investigation workspace</div></div>
          </div>
          <nav className="sidebar-nav">
            {(["Workspace", "Analysis", "Explore"] as const).map((group) => <div key={group}>
              <div className="nav-section-label">{group}</div>
              {navigation.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon;
                return <Button key={item.key} variant="ghost" className="nav-item" data-active={view === item.key} onClick={() => { setView(item.key); setMobileNavOpen(false); }}><Icon size={16} /><span>{item.label}</span></Button>;
              })}
            </div>)}
          </nav>
          <div className="sidebar-footer"><div className="flex items-center gap-2"><span className="status-badge" data-state={sourceMode === "sample" ? "renewed" : "active"}>{sourceMode === "sample" ? "Sample data" : "Custom data"}</span></div><div style={{ marginTop: 9 }}>{integer.format(processed.records.length)} customer-period records</div><div>{storageError ? "Browser storage unavailable" : "Workspace saved in this browser"}</div></div>
        </aside>
        <div className="main-column">
          <header className="topbar">
            <div className="flex items-center gap-3"><Button variant="ghost" size="icon" className="mobile-menu-button" onClick={() => setMobileNavOpen((open) => !open)} aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"}>{mobileNavOpen ? <X /> : <Menu />}</Button><div className="topbar-caption">{currentNavGroup} <span aria-hidden="true">/</span> {currentTitle}</div></div>
            <div className="topbar-actions"><div className="source-chip" data-mode={sourceMode}>{sourceMode === "sample" ? "Sample dataset" : "Uploaded dataset"}</div><Button variant="ghost" size="icon" onClick={() => setTheme((current) => current === "light" ? "dark" : "light")} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}>{theme === "light" ? <Moon /> : <Sun />}</Button></div>
          </header>
          <main className="content">
            {bodyByView[view]()}
            <footer className="topbar-caption" style={{ borderTop: "1px solid var(--color-border)", paddingTop: 15, marginTop: 38 }}>Analysis grain: customer-period · Outcomes require observable evidence · Review indicators are not predictions</footer>
          </main>
        </div>
      </div>
      {selectedRecord && <RecordDetail record={selectedRecord} onClose={() => setSelectedRecord(null)} datasets={processed.cleaned} />}
      {mobileNavOpen && <Button variant="ghost" className="mobile-dismiss" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation overlay" />}
    </div>
  );
}

function FilterField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: [string, string][] }) {
  return <div className="filter-field"><label>{label}</label><select value={value} onChange={(event) => onChange(event.currentTarget.value)}><option value="all">All</option>{options.map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}</select></div>;
}

function PageHeading({ kicker, title, description, actions }: { kicker: string; title: string; description: string; actions?: React.ReactNode }) {
  return <div className="page-heading"><div><div className="view-kicker">{kicker}</div><h1>{title}</h1><p>{description}</p></div>{actions && <div>{actions}</div>}</div>;
}

function Metric({ value, label, note }: { value: string; label: string; note?: string }) {
  return <div className="metric"><div className="metric-value">{value}</div><div className="metric-label">{label}</div>{note && <div className="metric-note">{note}</div>}</div>;
}

function StatCell({ value, label }: { value: string; label: string }) {
  return <div className="stat-cell"><div className="stat-number">{value}</div><div className="stat-caption">{label}</div></div>;
}

function ChartPanel({ title, note, height, children }: { title: string; note: string; height: string; children: React.ReactNode }) {
  return <section className="chart-panel"><div className="chart-head"><div><h2 className="section-title">{title}</h2><p className="section-note">{note}</p></div></div><div className="chart-wrap" style={{ height }}>{children}</div></section>;
}

function LegendRow({ items }: { items: { label: string; color: string }[] }) {
  return <div className="legend-row">{items.map((item) => <span key={item.label}><i className="legend-dot" style={{ "--legend-color": item.color } as React.CSSProperties} />{item.label}</span>)}</div>;
}

function OutcomeComparison({ title, note, items }: { title: string; note: string; items: { name: string; renewed: number; cancelled: number }[] }) {
  return <ChartPanel title={title} note={note} height="215px"><ResponsiveContainer width="100%" height="100%"><BarChart data={items} margin={{ top: 8, right: 8, bottom: 0, left: -10 }}><CartesianGrid stroke="var(--color-border)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="name" tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="renewed" name="Renewed" fill={chartColors[0]} barSize={17} /><Bar dataKey="cancelled" name="Cancelled" fill={chartColors[3]} barSize={17} /></BarChart></ResponsiveContainer></ChartPanel>;
}

function StatusBadge({ state, children }: { state: string; children: React.ReactNode }) {
  return <span className="status-badge" data-state={state.toLowerCase()}>{children}</span>;
}

function SimpleTable({ rows }: { rows: RawRow[] }) {
  if (rows.length === 0) return <div className="empty-state"><strong>No rows to preview</strong><p>Load a dataset or adjust the current filters.</p></div>;
  const headers = Object.keys(rows[0] ?? {});
  return <div className="data-table-wrap"><table className="data-table"><thead><tr>{headers.map((header) => <th key={header}>{header.replace(/_/g, " ")}</th>)}</tr></thead><tbody>{rows.map((row, rowIndex) => <tr key={rowIndex}>{headers.map((header) => <td key={`${rowIndex}-${header}`}>{String(row[header] ?? "")}</td>)}</tr>)}</tbody></table></div>;
}

function IntegratedTable({ records, onSelect }: { records: CustomerPeriodRecord[]; onSelect: (record: CustomerPeriodRecord) => void }) {
  if (records.length === 0) return <div className="empty-state"><strong>No reconciled records</strong><p>Load sample data or upload a valid subscriptions file.</p></div>;
  return <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Customer</th><th>Period</th><th>Plan</th><th>MRR</th><th>Invoices</th><th>Usage events</th><th>Tickets</th><th>Outcome</th></tr></thead><tbody>{records.map((record) => <tr key={`${record.customerId}|${record.period}`}><td><Button variant="link" className="h-auto p-0" onClick={() => onSelect(record)}>{record.customerId}</Button><div className="table-secondary">{record.accountName}</div></td><td>{displayPeriod(record.period)}</td><td>{record.plan}</td><td>{new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(record.mrr)}</td><td>{record.invoiceCount} · {record.paymentStatus}</td><td>{record.usageEvents}</td><td>{record.ticketCount}</td><td>{record.outcome}</td></tr>)}</tbody></table></div>;
}

function RecordDetail({ record, onClose, datasets }: { record: CustomerPeriodRecord; onClose: () => void; datasets: DatasetCollection }) {
  const invoices = datasets.invoices.filter((row) => canonicalCustomerId(row["customer_id"]) === record.customerId && String(row["period"]) === record.period);
  const usage = datasets.usage_events.filter((row) => canonicalCustomerId(row["customer_id"]) === record.customerId && String(row["period"]) === record.period);
  const tickets = datasets.support_tickets.filter((row) => canonicalCustomerId(row["customer_id"]) === record.customerId && String(row["period"]) === record.period);
  const cancellations = datasets.cancellations.filter((row) => canonicalCustomerId(row["customer_id"]) === record.customerId && String(row["period"]) === record.period);
  return <div className="detail-panel" role="dialog" aria-modal="true" aria-label={`Customer record ${record.customerId}`} onMouseDown={(event) => { if (event.currentTarget === event.target) onClose(); }}>
    <div className="detail-content"><div className="detail-header"><div><div className="view-kicker">Customer-period inspection</div><h2>{record.accountName}</h2><div className="section-note">{record.customerId} · {displayPeriod(record.period)}</div></div><Button variant="ghost" size="icon" onClick={onClose} aria-label="Close customer details"><X /></Button></div>
      <div className="detail-grid">{[
        ["Plan", record.plan], ["Status", record.status], ["MRR", new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(record.mrr)], ["Payment status", record.paymentStatus], ["Segment", record.segment], ["Region", record.region], ["Usage events", String(record.usageEvents)], ["Support tickets", String(record.ticketCount)], ["Average resolution", `${record.averageResolutionHours.toFixed(1)} hours`], ["Outcome", record.outcome], ["Cancellation reason", record.cancellationReason || "Not recorded"], ["Signup date", record.signupDate || "Not recorded"],
      ].map(([label, value]) => <div className="detail-field" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      <div style={{ marginTop: 24 }}><h3 className="section-title">Related source records</h3><div className="transform-list"><div className="transform-item"><Database size={15} /> {invoices.length} invoices · {usage.length} usage events · {tickets.length} tickets · {cancellations.length} cancellation rows</div><div className="transform-item"><Users size={15} /> {record.email || "No email recorded"} · {record.seats} seats</div></div></div>
      {record.cancellationFeedback && <div className="method-note">Cancellation feedback: {record.cancellationFeedback}</div>}
    </div>
  </div>;
}