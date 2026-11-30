export const DATASET_KEYS = [
  "subscriptions",
  "invoices",
  "usage_events",
  "support_tickets",
  "cancellations",
] as const;

export type DatasetKey = (typeof DATASET_KEYS)[number];
export type RawValue = string | number | null;
export type RawRow = Record<string, RawValue>;
export type DatasetCollection = Record<DatasetKey, RawRow[]>;

export const DATASET_INFO: Record<DatasetKey, { label: string; required: string[]; file: string }> = {
  subscriptions: {
    label: "Subscriptions & plans",
    file: "subscriptions.csv",
    required: [
      "customer_id", "account_name", "email", "plan", "seats", "mrr", "period", "status",
      "signup_date", "segment", "region",
    ],
  },
  invoices: {
    label: "Invoices",
    file: "invoices.csv",
    required: ["invoice_id", "customer_id", "period", "invoice_date", "amount", "status", "paid_date"],
  },
  usage_events: {
    label: "Product usage events",
    file: "usage_events.csv",
    required: ["event_id", "customer_id", "period", "event_type", "event_date", "event_count"],
  },
  support_tickets: {
    label: "Support tickets",
    file: "support_tickets.csv",
    required: [
      "ticket_id", "customer_id", "period", "issue_type", "priority", "status", "resolution_hours",
    ],
  },
  cancellations: {
    label: "Cancellations",
    file: "cancellations.csv",
    required: ["cancellation_id", "customer_id", "period", "cancellation_date", "reason", "feedback"],
  },
};

export const EMPTY_DATASETS = (): DatasetCollection => ({
  subscriptions: [],
  invoices: [],
  usage_events: [],
  support_tickets: [],
  cancellations: [],
});

export interface CustomerPeriodRecord {
  customerId: string;
  accountName: string;
  email: string;
  plan: string;
  seats: number;
  mrr: number;
  period: string;
  status: string;
  signupDate: string;
  segment: string;
  region: string;
  invoiceCount: number;
  invoiceAmount: number;
  paymentStatus: string;
  unpaidInvoices: number;
  overdueInvoices: number;
  usageEvents: number;
  usageByEventType: Record<string, number>;
  ticketCount: number;
  openTickets: number;
  resolvedTicketCount: number;
  resolutionHoursTotal: number;
  averageResolutionHours: number;
  issueTypes: string[];
  cancellationId: string;
  cancellationDate: string;
  cancellationReason: string;
  cancellationFeedback: string;
  outcome: "renewed" | "cancelled" | "unknown";
}

export interface DataQuality {
  recordsUploaded: number;
  validRecords: number;
  duplicates: number;
  missingValues: number;
  invalidRecords: number;
  unmatchedRecords: number;
  reconciledRecords: number;
  percentage: number;
  transformations: string[];
  exceptions: string[];
  byDataset: Record<DatasetKey, { uploaded: number; valid: number; duplicates: number; invalid: number }>;
}

export interface ProcessedData {
  cleaned: DatasetCollection;
  records: CustomerPeriodRecord[];
  quality: DataQuality;
}

export interface AnalyticsFilters {
  period: string;
  plan: string;
  segment: string;
  region: string;
  status: string;
}

const HEADER_ALIASES: Record<string, string[]> = {
  customer_id: ["customerid", "customer", "clientid", "accountid", "subscriberid", "user_id", "userid"],
  account_name: ["accountname", "company", "companyname", "customername", "organization"],
  email: ["emailaddress", "mail"],
  plan: ["subscriptionplan", "plantype", "tier", "productplan"],
  seats: ["seatcount", "users", "licenses"],
  mrr: ["monthlyrecurringrevenue", "monthlyrevenue", "revenue", "amountmrr"],
  period: ["billingperiod", "month", "billingmonth", "subscriptionperiod", "invoiceperiod"],
  status: ["subscriptionstatus", "invoicestatus", "ticketstatus", "state"],
  signup_date: ["signupdate", "createdat", "startdate", "customerstartdate"],
  segment: ["customersegment", "marketsegment", "industrysegment"],
  region: ["geography", "countryregion", "location"],
  invoice_id: ["invoiceid", "billid"],
  invoice_date: ["invoicedate", "billeddate", "issueddate"],
  amount: ["invoiceamount", "totalamount", "paidamount"],
  paid_date: ["paiddate", "paymentdate"],
  event_id: ["eventid", "usageeventid"],
  event_type: ["eventtype", "activity", "action", "usage_type"],
  event_date: ["eventdate", "activitydate", "occurredat"],
  event_count: ["eventcount", "count", "usagecount", "quantity"],
  ticket_id: ["ticketid", "caseid", "supportcaseid"],
  issue_type: ["issuetype", "category", "ticketcategory"],
  priority: ["severity", "ticketpriority"],
  resolution_hours: ["resolutionhours", "hours_to_resolve", "resolutiontimehours"],
  cancellation_id: ["cancellationid", "churnid"],
  cancellation_date: ["cancellationdate", "canceldate", "endedat"],
  reason: ["cancellationreason", "cancelreason"],
  feedback: ["cancellationfeedback", "comments", "exitfeedback"],
};

const canonicalHeader = (header: string): string => header.toLowerCase().trim().replace(/[^a-z0-9]/g, "");

export function standardizeHeaders(headers: string[]): string[] {
  return headers.map((header) => {
    const compact = canonicalHeader(header);
    for (const [canonical, aliases] of Object.entries(HEADER_ALIASES)) {
      if (compact === canonicalHeader(canonical) || aliases.includes(compact)) return canonical;
    }
    return header.toLowerCase().trim().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  });
}

export function parseCsv(text: string): RawRow[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const input = text.replace(/^\uFEFF/, "");

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (character === '"') {
      if (quoted && input[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && input[index + 1] === "\n") index += 1;
      row.push(cell.trim());
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }
  row.push(cell.trim());
  if (row.some((value) => value !== "")) rows.push(row);
  const headers = rows.shift() ?? [];
  const normalizedHeaders = standardizeHeaders(headers);
  return rows.map((cells) => {
    const record: RawRow = {};
    normalizedHeaders.forEach((header, index) => {
      record[header] = cells[index] ?? "";
    });
    return record;
  });
}

export function validateDatasetRows(key: DatasetKey, rows: RawRow[]): { missingColumns: string[]; preview: RawRow[] } {
  const columns = rows[0] ? Object.keys(rows[0]) : [];
  const required = DATASET_INFO[key].required;
  return { missingColumns: required.filter((column) => !columns.includes(column)), preview: rows.slice(0, 6) };
}

export function rowsToCsv(rows: RawRow[]): string {
  const headers = rows.length > 0 ? Object.keys(rows[0] ?? {}) : [];
  const escape = (value: RawValue): string => {
    const text = value === null ? "" : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [headers.map(escape).join(","), ...rows.map((entry) => headers.map((header) => escape(entry[header] ?? "")).join(","))].join("\n");
}

export function recordsToCsv(records: CustomerPeriodRecord[]): string {
  const rows = records.map((record) => ({
    customer_id: record.customerId,
    account_name: record.accountName,
    email: record.email,
    plan: record.plan,
    seats: record.seats,
    mrr: record.mrr,
    period: record.period,
    status: record.status,
    signup_date: record.signupDate,
    segment: record.segment,
    region: record.region,
    invoice_count: record.invoiceCount,
    invoice_amount: Number(record.invoiceAmount.toFixed(2)),
    payment_status: record.paymentStatus,
    unpaid_invoices: record.unpaidInvoices,
    overdue_invoices: record.overdueInvoices,
    usage_events: record.usageEvents,
    usage_by_event_type: Object.entries(record.usageByEventType).map(([type, count]) => `${type}:${count}`).join("; "),
    support_ticket_count: record.ticketCount,
    open_tickets: record.openTickets,
    resolved_ticket_count: record.resolvedTicketCount,
    average_resolution_hours: Number(record.averageResolutionHours.toFixed(1)),
    cancellation_reason: record.cancellationReason,
    renewal_outcome: record.outcome,
  }));
  return rowsToCsv(rows);
}

export function canonicalCustomerId(value: RawValue): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const digits = raw.match(/\d+/g)?.join("");
  if (digits) return `CUST-${digits.padStart(4, "0")}`;
  const normalized = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return normalized ? `CUST-${normalized}` : "";
}

export function normalizePeriod(value: RawValue): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const yearFirst = raw.match(/^(\d{4})[-/. ](\d{1,2})/);
  if (yearFirst) return `${yearFirst[1]}-${String(Number(yearFirst[2])).padStart(2, "0")}`;
  const monthFirst = raw.match(/^(\d{1,2})[-/.](\d{4})$/);
  if (monthFirst) return `${monthFirst[2]}-${String(Number(monthFirst[1])).padStart(2, "0")}`;
  const monthNames = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const named = raw.match(/^([a-zA-Z]{3,})\s+(\d{4})$/);
  if (named) {
    const monthIndex = monthNames.findIndex((month) => named[1]?.toLowerCase().startsWith(month));
    if (monthIndex >= 0) return `${named[2]}-${String(monthIndex + 1).padStart(2, "0")}`;
  }
  const quarter = raw.match(/^(\d{4})[- ]?Q([1-4])$/i);
  if (quarter) return `${quarter[1]}-${String((Number(quarter[2]) - 1) * 3 + 1).padStart(2, "0")}`;
  return "";
}

const normalizeDate = (value: RawValue): string => {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const timestamp = Date.parse(raw);
  if (Number.isNaN(timestamp)) return "";
  return new Date(timestamp).toISOString().slice(0, 10);
};

const numberFrom = (value: RawValue): number | null => {
  if (value === null || String(value).trim() === "") return null;
  const number = Number(String(value).replace(/[$,]/g, ""));
  return Number.isFinite(number) ? number : null;
};

const textFrom = (row: RawRow, key: string, fallback = ""): string => {
  const value = row[key];
  return value === null || value === undefined ? fallback : String(value).trim();
};

const standardizeCategory = (value: string): string => {
  const trimmed = value.trim().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
  if (!trimmed) return "Unknown";
  return trimmed.replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const standardizeStatus = (value: string, key: DatasetKey): string => {
  const normalized = value.toLowerCase().trim().replace(/[_-]+/g, " ");
  if (key === "invoices") {
    if (["paid", "settled", "complete", "completed"].includes(normalized)) return "paid";
    if (["overdue", "past due", "late"].includes(normalized)) return "overdue";
    if (["unpaid", "pending", "open", "due"].includes(normalized)) return "unpaid";
  }
  if (key === "subscriptions") {
    if (["cancelled", "canceled", "terminated", "churned"].includes(normalized)) return "cancelled";
    if (["active", "current", "live"].includes(normalized)) return "active";
  }
  if (key === "support_tickets") {
    if (["resolved", "closed", "complete", "completed"].includes(normalized)) return "resolved";
    if (["open", "pending", "in progress", "new"].includes(normalized)) return "open";
  }
  return standardizeCategory(normalized).toLowerCase();
};

const naturalKey = (key: DatasetKey, row: RawRow): string => {
  if (key === "subscriptions") return `${row["customer_id"]}|${row["period"]}`;
  if (key === "invoices") return String(row["invoice_id"] ?? `${row["customer_id"]}|${row["period"]}`);
  if (key === "usage_events") return String(row["event_id"] ?? `${row["customer_id"]}|${row["period"]}|${row["event_type"]}`);
  if (key === "support_tickets") return String(row["ticket_id"] ?? `${row["customer_id"]}|${row["period"]}|${row["issue_type"]}`);
  return String(row["cancellation_id"] ?? `${row["customer_id"]}|${row["period"]}`);
};

const monthIndex = (period: string): number => {
  const [yearText, monthText] = period.split("-");
  return Number(yearText) * 12 + Number(monthText) - 1;
};

const monthFromIndex = (index: number): string => `${Math.floor(index / 12)}-${String(index % 12 + 1).padStart(2, "0")}`;

export function processDatasets(datasets: DatasetCollection): ProcessedData {
  const cleaned = EMPTY_DATASETS();
  const quality: DataQuality = {
    recordsUploaded: 0,
    validRecords: 0,
    duplicates: 0,
    missingValues: 0,
    invalidRecords: 0,
    unmatchedRecords: 0,
    reconciledRecords: 0,
    percentage: 0,
    transformations: [
      "Column names standardized and common header variations mapped.",
      "Customer IDs and billing periods normalized to a consistent format.",
      "Date, status, and categorical values standardized; duplicates and invalid keys logged.",
      "One-to-many sources aggregated before joining at customer-period grain.",
    ],
    exceptions: [],
    byDataset: {
      subscriptions: { uploaded: 0, valid: 0, duplicates: 0, invalid: 0 },
      invoices: { uploaded: 0, valid: 0, duplicates: 0, invalid: 0 },
      usage_events: { uploaded: 0, valid: 0, duplicates: 0, invalid: 0 },
      support_tickets: { uploaded: 0, valid: 0, duplicates: 0, invalid: 0 },
      cancellations: { uploaded: 0, valid: 0, duplicates: 0, invalid: 0 },
    },
  };

  for (const key of DATASET_KEYS) {
    const rawRows = datasets[key];
    quality.recordsUploaded += rawRows.length;
    quality.byDataset[key].uploaded = rawRows.length;
    const seen = new Set<string>();
    for (const raw of rawRows) {
      quality.missingValues += Object.values(raw).filter((value) => value === null || String(value).trim() === "").length;
      const row: RawRow = {};
      for (const [header, value] of Object.entries(raw)) {
        const canonical = standardizeHeaders([header])[0];
        if (canonical) row[canonical] = value;
      }
      const originalId = row["customer_id"];
      row["customer_id"] = canonicalCustomerId(originalId);
      row["period"] = normalizePeriod(row["period"]);
      if (key === "subscriptions") {
        row["status"] = standardizeStatus(textFrom(row, "status"), key);
        row["plan"] = standardizeCategory(textFrom(row, "plan"));
        row["segment"] = standardizeCategory(textFrom(row, "segment"));
        row["region"] = standardizeCategory(textFrom(row, "region"));
        row["signup_date"] = normalizeDate(row["signup_date"]);
        const mrr = numberFrom(row["mrr"]);
        const seats = numberFrom(row["seats"]);
        row["mrr"] = mrr !== null && mrr >= 0 ? mrr : 0;
        row["seats"] = seats !== null && seats >= 0 ? seats : 0;
      } else if (key === "invoices") {
        row["status"] = standardizeStatus(textFrom(row, "status"), key);
        row["invoice_date"] = normalizeDate(row["invoice_date"]);
        row["paid_date"] = normalizeDate(row["paid_date"]);
        const amount = numberFrom(row["amount"]);
        row["amount"] = amount !== null && amount >= 0 ? amount : 0;
      } else if (key === "usage_events") {
        row["event_type"] = standardizeCategory(textFrom(row, "event_type"));
        row["event_date"] = normalizeDate(row["event_date"]);
        const count = numberFrom(row["event_count"]);
        row["event_count"] = count !== null && count >= 0 ? count : 0;
      } else if (key === "support_tickets") {
        row["status"] = standardizeStatus(textFrom(row, "status"), key);
        row["issue_type"] = standardizeCategory(textFrom(row, "issue_type"));
        row["priority"] = standardizeCategory(textFrom(row, "priority"));
        const hours = numberFrom(row["resolution_hours"]);
        row["resolution_hours"] = hours !== null && hours >= 0 ? hours : null;
      } else {
        row["cancellation_date"] = normalizeDate(row["cancellation_date"]);
        row["reason"] = standardizeCategory(textFrom(row, "reason"));
      }

      const rowNumber = quality.byDataset[key].uploaded - rawRows.length + cleaned[key].length + 1;
      if (!row["customer_id"] || !row["period"]) {
        quality.invalidRecords += 1;
        quality.byDataset[key].invalid += 1;
        if (quality.exceptions.length < 80) quality.exceptions.push(`${DATASET_INFO[key].label}, row ${rowNumber}: missing or invalid customer ID / billing period; excluded from integration.`);
        continue;
      }
      const keyValue = naturalKey(key, row);
      if (seen.has(keyValue)) {
        quality.duplicates += 1;
        quality.byDataset[key].duplicates += 1;
        if (quality.exceptions.length < 80) quality.exceptions.push(`${DATASET_INFO[key].label}, row ${rowNumber}: duplicate key ${keyValue}; duplicate excluded from integration.`);
        continue;
      }
      seen.add(keyValue);
      cleaned[key].push(row);
      quality.validRecords += 1;
      quality.byDataset[key].valid += 1;
    }
  }

  const subscriptionKeys = new Set(cleaned.subscriptions.map((row) => `${row["customer_id"]}|${row["period"]}`));
  const customerIds = new Set(cleaned.subscriptions.map((row) => String(row["customer_id"])));
  const unmatchedRows = DATASET_KEYS.filter((key) => key !== "subscriptions").flatMap((key) =>
    cleaned[key].filter((row) => !customerIds.has(String(row["customer_id"])) || !subscriptionKeys.has(`${row["customer_id"]}|${row["period"]}`)),
  );
  quality.unmatchedRecords = unmatchedRows.length;
  if (unmatchedRows.length > 0 && quality.exceptions.length < 80) {
    quality.exceptions.push(`${unmatchedRows.length} records from related datasets did not match a subscription customer-period and were not merged.`);
  }

  const invoices = aggregateRows(cleaned.invoices);
  const usage = aggregateRows(cleaned.usage_events);
  const tickets = aggregateRows(cleaned.support_tickets);
  const cancellations = aggregateRows(cleaned.cancellations);
  const baseRows = cleaned.subscriptions;
  const baseKeySet = new Set(baseRows.map((row) => `${row["customer_id"]}|${row["period"]}`));
  const records = baseRows.map((subscription): CustomerPeriodRecord => {
    const customerId = String(subscription["customer_id"]);
    const period = String(subscription["period"]);
    const key = `${customerId}|${period}`;
    const invoiceRows = invoices.get(key) ?? [];
    const usageRows = usage.get(key) ?? [];
    const ticketRows = tickets.get(key) ?? [];
    const cancellationRows = cancellations.get(key) ?? [];
    const statuses = invoiceRows.map((row) => String(row["status"]));
    const usageByEventType: Record<string, number> = {};
    for (const row of usageRows) {
      const eventType = String(row["event_type"] ?? "Unknown");
      usageByEventType[eventType] = (usageByEventType[eventType] ?? 0) + Number(row["event_count"] ?? 0);
    }
    const resolved = ticketRows.filter((row) => row["status"] === "resolved" && typeof row["resolution_hours"] === "number");
    const latestCancellation = cancellationRows[0];
    const explicitCancellation = subscription["status"] === "cancelled" || Boolean(latestCancellation);
    const nextPeriod = monthFromIndex(monthIndex(period) + 1);
    const nextObserved = baseKeySet.has(`${customerId}|${nextPeriod}`);
    const outcome: CustomerPeriodRecord["outcome"] = explicitCancellation ? "cancelled" : nextObserved ? "renewed" : "unknown";
    const resolutionHoursTotal = resolved.reduce((total, row) => total + Number(row["resolution_hours"] ?? 0), 0);
    const usageEvents = usageRows.reduce((total, row) => total + Number(row["event_count"] ?? 0), 0);
    return {
      customerId,
      accountName: textFrom(subscription, "account_name", `Account ${customerId.slice(-4)}`),
      email: textFrom(subscription, "email"),
      plan: textFrom(subscription, "plan", "Unknown"),
      seats: Number(subscription["seats"] ?? 0),
      mrr: Number(subscription["mrr"] ?? 0),
      period,
      status: String(subscription["status"] ?? "active"),
      signupDate: String(subscription["signup_date"] ?? ""),
      segment: textFrom(subscription, "segment", "Unknown"),
      region: textFrom(subscription, "region", "Unknown"),
      invoiceCount: invoiceRows.length,
      invoiceAmount: invoiceRows.reduce((total, row) => total + Number(row["amount"] ?? 0), 0),
      paymentStatus: statuses.includes("overdue") ? "overdue" : statuses.includes("unpaid") ? "unpaid" : statuses.includes("paid") ? "paid" : "not recorded",
      unpaidInvoices: statuses.filter((status) => status === "unpaid").length,
      overdueInvoices: statuses.filter((status) => status === "overdue").length,
      usageEvents,
      usageByEventType,
      ticketCount: ticketRows.length,
      openTickets: ticketRows.filter((row) => row["status"] === "open").length,
      resolvedTicketCount: resolved.length,
      resolutionHoursTotal,
      averageResolutionHours: resolved.length > 0 ? resolutionHoursTotal / resolved.length : 0,
      issueTypes: [...new Set(ticketRows.map((row) => String(row["issue_type"] ?? "Unknown")))],
      cancellationId: String(latestCancellation?.["cancellation_id"] ?? ""),
      cancellationDate: String(latestCancellation?.["cancellation_date"] ?? ""),
      cancellationReason: String(latestCancellation?.["reason"] ?? ""),
      cancellationFeedback: String(latestCancellation?.["feedback"] ?? ""),
      outcome,
    };
  });
  quality.reconciledRecords = records.length;
  quality.percentage = quality.recordsUploaded > 0 ? Math.round((quality.validRecords / quality.recordsUploaded) * 1000) / 10 : 0;
  return { cleaned, records, quality };
}

function aggregateRows(rows: RawRow[]): Map<string, RawRow[]> {
  const groups = new Map<string, RawRow[]>();
  for (const row of rows) {
    const key = `${row["customer_id"]}|${row["period"]}`;
    const existing = groups.get(key) ?? [];
    existing.push(row);
    groups.set(key, existing);
  }
  return groups;
}

export function filterRecords(records: CustomerPeriodRecord[], filters: AnalyticsFilters): CustomerPeriodRecord[] {
  return records.filter((record) =>
    (filters.period === "all" || record.period === filters.period) &&
    (filters.plan === "all" || record.plan === filters.plan) &&
    (filters.segment === "all" || record.segment === filters.segment) &&
    (filters.region === "all" || record.region === filters.region) &&
    (filters.status === "all" || record.status === filters.status),
  );
}

export interface KpiSummary {
  totalCustomers: number;
  activeSubscriptions: number;
  cancelledSubscriptions: number;
  renewed: number;
  eligible: number;
  renewalRate: number;
  churnRate: number;
  averageMrr: number;
  usageEvents: number;
  averageUsage: number;
  supportTickets: number;
  averageResolutionHours: number;
}

export function summarize(records: CustomerPeriodRecord[]): KpiSummary {
  const renewed = records.filter((record) => record.outcome === "renewed").length;
  const cancelledSubscriptions = records.filter((record) => record.outcome === "cancelled").length;
  const eligible = renewed + cancelledSubscriptions;
  const usageEvents = records.reduce((total, record) => total + record.usageEvents, 0);
  const supportTickets = records.reduce((total, record) => total + record.ticketCount, 0);
  const resolutionHours = records.reduce((total, record) => total + record.resolutionHoursTotal, 0);
  const resolvedTickets = records.reduce((total, record) => total + record.resolvedTicketCount, 0);
  return {
    totalCustomers: new Set(records.map((record) => record.customerId)).size,
    activeSubscriptions: records.filter((record) => record.status === "active").length,
    cancelledSubscriptions,
    renewed,
    eligible,
    renewalRate: eligible > 0 ? renewed / eligible * 100 : 0,
    churnRate: eligible > 0 ? cancelledSubscriptions / eligible * 100 : 0,
    averageMrr: records.length > 0 ? records.reduce((total, record) => total + record.mrr, 0) / records.length : 0,
    usageEvents,
    averageUsage: records.length > 0 ? usageEvents / records.length : 0,
    supportTickets,
    averageResolutionHours: resolvedTickets > 0 ? resolutionHours / resolvedTickets : 0,
  };
}

export interface CohortCell {
  cohort: string;
  month: number;
  retained: number;
  eligible: number;
  rate: number | null;
}

export function cohortAnalysis(records: CustomerPeriodRecord[]): { cohorts: string[]; cells: CohortCell[]; maxAge: number } {
  const firstPeriods = new Map<string, string>();
  for (const record of records) {
    const signupPeriod = normalizePeriod(record.signupDate) || record.period;
    const currentFirst = firstPeriods.get(record.customerId);
    if (!currentFirst || signupPeriod < currentFirst) firstPeriods.set(record.customerId, signupPeriod);
  }
  const latestPeriod = records.reduce((latest, record) => record.period > latest ? record.period : latest, "");
  const maxAge = records.length > 0 ? Math.min(11, Math.max(0, monthIndex(latestPeriod) - Math.min(...[...firstPeriods.values()].map(monthIndex)))) : 0;
  const cohortMembers = new Map<string, Set<string>>();
  for (const [customerId, cohort] of firstPeriods) {
    const members = cohortMembers.get(cohort) ?? new Set<string>();
    members.add(customerId);
    cohortMembers.set(cohort, members);
  }
  const recordsByCustomerMonth = new Map(records.map((record) => [`${record.customerId}|${record.period}`, record]));
  const cohorts = [...cohortMembers.keys()].sort();
  const cells: CohortCell[] = [];
  for (const cohort of cohorts) {
    const members = cohortMembers.get(cohort) ?? new Set<string>();
    const cohortIndex = monthIndex(cohort);
    const availableAge = Math.min(maxAge, monthIndex(latestPeriod) - cohortIndex);
    for (let month = 0; month <= availableAge; month += 1) {
      const period = monthFromIndex(cohortIndex + month);
      const retained = [...members].filter((customerId) => {
        const observed = recordsByCustomerMonth.get(`${customerId}|${period}`);
        return observed?.status === "active";
      }).length;
      cells.push({ cohort, month, retained, eligible: members.size, rate: members.size > 0 ? retained / members.size * 100 : null });
    }
  }
  return { cohorts, cells, maxAge };
}

export type ReviewCategory = "Multiple review indicators" | "Low engagement" | "Payment concerns" | "High support activity" | "No immediate review indicator";

export interface RiskReview {
  record: CustomerPeriodRecord;
  category: ReviewCategory;
  reasons: string[];
}

export const REVIEW_THRESHOLDS = { lowUsageBelow: 5, repeatedPaymentIssuesAtLeast: 2, highTicketCountAtLeast: 3, longResolutionHoursAtLeast: 24 };

export function riskReviews(records: CustomerPeriodRecord[]): RiskReview[] {
  return records.map((record) => {
    const reasons: string[] = [];
    if (record.usageEvents < REVIEW_THRESHOLDS.lowUsageBelow) reasons.push(`Low engagement: ${record.usageEvents} usage events, below ${REVIEW_THRESHOLDS.lowUsageBelow}.`);
    const paymentIssues = record.unpaidInvoices + record.overdueInvoices;
    if (paymentIssues >= REVIEW_THRESHOLDS.repeatedPaymentIssuesAtLeast) reasons.push(`Payment concerns: ${paymentIssues} unpaid or overdue invoices.`);
    if (record.ticketCount >= REVIEW_THRESHOLDS.highTicketCountAtLeast) reasons.push(`High support activity: ${record.ticketCount} tickets in this period.`);
    else if (record.averageResolutionHours >= REVIEW_THRESHOLDS.longResolutionHoursAtLeast) reasons.push(`Long resolution time: ${record.averageResolutionHours.toFixed(1)} hours on average.`);
    const category: ReviewCategory = reasons.length > 1
      ? "Multiple review indicators"
      : reasons.length === 1 && reasons[0]?.startsWith("Low engagement")
        ? "Low engagement"
        : reasons.length === 1 && reasons[0]?.startsWith("Payment concerns")
          ? "Payment concerns"
          : reasons.length === 1
            ? "High support activity"
            : "No immediate review indicator";
    return { record, category, reasons };
  });
}

const seededRandom = (seed: number): (() => number) => {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
};

export function generateSampleData(): DatasetCollection {
  const data = EMPTY_DATASETS();
  const random = seededRandom(20251130);
  const plans = ["Essential", "Growth", "Scale", "Enterprise"];
  const segments = ["Small business", "Mid-market", "Enterprise", "Education"];
  const regions = ["North America", "Europe", "Asia Pacific", "Latin America"];
  const reasons = ["Budget constraints", "Missing features", "Low adoption", "Service change", "Other provider"];
  const issueTypes = ["Access", "Billing", "Integration", "Performance", "How-to"];
  const events = ["Report viewed", "Workflow run", "Team invite", "Integration used", "Export created"];
  const periods = Array.from({ length: 12 }, (_, index) => monthFromIndex(monthIndex("2025-01") + index));
  const accountIds = Array.from({ length: 300 }, (_, index) => index + 1);
  const variedId = (id: number, style: number): string => {
    const digits = String(id).padStart(4, "0");
    if (style % 4 === 0) return `CUST-${digits}`;
    if (style % 4 === 1) return `cust_${id}`;
    if (style % 4 === 2) return ` Customer ${id} `;
    return `customer-${digits}`;
  };
  for (const id of accountIds) {
    const signupOffset = Math.floor(random() * 6);
    const cancellationOffset = random() < 0.31 ? signupOffset + 1 + Math.floor(random() * (11 - signupOffset)) : 12;
    const plan = plans[Math.floor(random() * plans.length)] ?? "Growth";
    const segment = segments[Math.floor(random() * segments.length)] ?? "Mid-market";
    const region = regions[Math.floor(random() * regions.length)] ?? "North America";
    const baseMrr = plan === "Essential" ? 79 : plan === "Growth" ? 249 : plan === "Scale" ? 699 : 1800;
    const signupDate = `${periods[signupOffset] ?? "2025-01"}-${String(3 + id % 26).padStart(2, "0")}`;
    const accountName = ["Northstar", "Cedar", "Meridian", "Juniper", "Keystone", "Atlas", "Harbor", "Summit"][id % 8] + ` ${["Labs", "Group", "Studio", "Works", "Systems"][id % 5]}`;
    const lastPeriod = Math.min(cancellationOffset, 11);
    for (let month = signupOffset; month <= lastPeriod; month += 1) {
      const period = periods[month] ?? "2025-01";
      const cancelled = cancellationOffset <= 11 && month === cancellationOffset;
      const idValue = variedId(id, id + month);
      const noisePeriod = month % 4 === 0 ? `${Number(period.slice(5, 7))}/${period.slice(0, 4)}` : month % 4 === 1 ? `${period.slice(0, 4)}-${Number(period.slice(5, 7))}` : period;
      const mrr = Math.round(baseMrr * (0.9 + random() * 0.2) * 100) / 100;
      data.subscriptions.push({
        customer_id: idValue,
        account_name: accountName,
        email: `contact${id}@example.test`,
        plan: month % 19 === 0 ? plan.toLowerCase() : plan,
        seats: Math.max(1, Math.round(2 + random() * (plan === "Enterprise" ? 65 : 24))),
        mrr,
        period: noisePeriod,
        status: cancelled ? (id % 2 === 0 ? "Cancelled" : "canceled") : "Active",
        signup_date: signupDate,
        segment,
        region,
      });
      const invoiceStatus = random() < 0.08 ? "overdue" : random() < 0.09 ? "unpaid" : "paid";
      data.invoices.push({
        invoice_id: `INV-${id}-${month}`,
        customer_id: variedId(id, id + month + 1),
        period: month % 3 === 0 ? `${period.slice(5, 7)}/${period.slice(0, 4)}` : period,
        invoice_date: `${period}-02`,
        amount: mrr,
        status: invoiceStatus,
        paid_date: invoiceStatus === "paid" ? `${period}-06` : "",
      });
      const usageBase = random() < 0.16 ? Math.floor(random() * 4) : Math.floor(7 + random() * 38);
      const eventKinds = 1 + Math.floor(random() * 3);
      for (let eventIndex = 0; eventIndex < eventKinds; eventIndex += 1) {
        data.usage_events.push({
          event_id: `EV-${id}-${month}-${eventIndex}`,
          customer_id: variedId(id, id + month + eventIndex + 2),
          period: month % 2 === 0 ? `${period.slice(0, 4)}-${Number(period.slice(5, 7))}` : period,
          event_type: events[Math.floor(random() * events.length)] ?? "Report viewed",
          event_date: `${period}-${String(3 + Math.floor(random() * 25)).padStart(2, "0")}`,
          event_count: eventIndex === eventKinds - 1 ? Math.max(0, usageBase - 3 * (eventKinds - 1)) : 3,
        });
      }
      const ticketCount = random() < 0.58 ? 0 : random() < 0.72 ? 1 : 2 + Math.floor(random() * 3);
      for (let ticket = 0; ticket < ticketCount; ticket += 1) {
        const isResolved = random() < 0.78;
        data.support_tickets.push({
          ticket_id: `T-${id}-${month}-${ticket}`,
          customer_id: variedId(id, id + month + ticket + 3),
          period,
          issue_type: issueTypes[Math.floor(random() * issueTypes.length)] ?? "How-to",
          priority: ["Low", "Medium", "High"][Math.floor(random() * 3)] ?? "Medium",
          status: isResolved ? "Resolved" : "Open",
          resolution_hours: isResolved ? Math.round((1 + random() * (id % 9 === 0 ? 70 : 30)) * 10) / 10 : "",
        });
      }
      if (cancelled) {
        data.cancellations.push({
          cancellation_id: `CAN-${id}-${month}`,
          customer_id: variedId(id, id + month + 4),
          period,
          cancellation_date: `${period}-${String(10 + Math.floor(random() * 18)).padStart(2, "0")}`,
          reason: reasons[Math.floor(random() * reasons.length)] ?? "Other provider",
          feedback: ["Team priorities changed", "Needed a different workflow", "Adoption was limited", "We consolidated vendors"][id % 4],
        });
      }
    }
  }

  const subscriptionDuplicate = data.subscriptions[28];
  if (subscriptionDuplicate) data.subscriptions.push({ ...subscriptionDuplicate });
  const invoiceDuplicate = data.invoices[50];
  if (invoiceDuplicate) data.invoices.push({ ...invoiceDuplicate });
  const usageMissing = data.usage_events[19];
  if (usageMissing) data.usage_events.push({ ...usageMissing, event_count: "" });
  data.invoices.push({ invoice_id: "INV-UNMATCHED-1", customer_id: "CUST-9999", period: "2025/10", invoice_date: "not-a-date", amount: 65, status: "paid", paid_date: "" });
  data.usage_events.push({ event_id: "EV-UNMATCHED-1", customer_id: "CUST-9999", period: "Oct 2025", event_type: "Export created", event_date: "2025-10-10", event_count: 2 });
  data.support_tickets.push({ ticket_id: "T-UNMATCHED-1", customer_id: "CUST-9999", period: "2025-10", issue_type: "Access", priority: "High", status: "Open", resolution_hours: "" });
  return data;
}

export function displayPeriod(period: string): string {
  const [year, month] = period.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return Number.isNaN(date.getTime()) ? period : date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}