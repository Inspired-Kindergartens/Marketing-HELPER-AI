import { REFRESH_ICON, renderPrintAction, renderRefreshAction, SPINNER_CLASS } from "./action-buttons.js";
import type {
  CentreSnapshotHistoryEntry,
  LatestSnapshotSet,
} from "../storage/analytics-store.js";
import { getWindowOption, resolveWindowKey, type WindowKey, WINDOW_OPTIONS } from "../analytics/windows.js";
import type { WaitlistDiscoveryReport } from "../infocare/waitlist-report.js";
import type { ServiceAnalyticsSnapshot } from "../infocare/models.js";
import type { MetaConfigStatus } from "../meta/config.js";
import { describeMetaResponse, type MetaResponseSummary } from "../analytics/meta-advert-review.js";
import type { GoogleAnalyticsConfigStatus } from "../google-analytics/config.js";
import type {
  GoogleAnalyticsDailySnapshotView,
  GoogleAnalyticsPageSnapshotView,
} from "../storage/google-analytics-store.js";
import type { MetaAdsDashboardData } from "../storage/meta-store.js";
import { renderChatSourcesFunction } from "./chat-sources-script.js";
import type {
  MetaNotificationHistoryPage,
  MetaNotificationHistoryRow,
  MetaRecommendationNotificationView,
} from "../storage/meta-recommendation-notifications-store.js";
import type { MetaRecommendationNoteView } from "../storage/meta-recommendation-notes-store.js";
import { matchCentreContact, type CentreContact } from "../storage/centre-contact-store.js";
import {
  estimateActionableWaitlistCount,
  estimateShortPlusTypicalWaitlistCount,
} from "../analytics/waitlist-profile.js";
import { calculateUrgencyScore, determineUrgencyBand } from "../analytics/compute.js";
import { filterBySlt, listSltNames, resolveSlt } from "../analytics/slt-filter.js";
import { renderLayout } from "./layout.js";
import { THEME_HEAD_SCRIPT } from "./theme.js";
import { renderPromptToolsScript } from "./prompt-tools.js";
import { formatAnalyticsServiceDisplayName } from "./centre-name.js";
import {
  renderEnrolmentQualityBody,
  renderEnrolmentQualityHeaderActions,
  renderEnrolmentQualityScript,
  type EnrolmentQualityView,
} from "./enrolment-quality-panel.js";
import {
  formatMonthLabel,
  rollBand,
  STEADY_POINTS as ROLL_STEADY_POINTS,
  WATCH_PERCENT as ROLL_WATCH_PERCENT,
  type EnrolmentQualityRow,
} from "../analytics/enrolment-quality.js";

export type AnalyticsRow = NonNullable<LatestSnapshotSet>["snapshots"][number];
export type ServiceSort = "critical" | "asc" | "desc";
type WaitlistSection = "threshold" | "hierarchy" | null;
type GoogleAnalyticsSection = "pages" | null;
type GoogleAnalyticsRangeSelection = {
  mode: "currentMonth" | "months";
  fromMonth: number;
  fromYear: number;
  toMonth: number;
  toYear: number;
};

const PANEL_DEFINITIONS = [
  { id: "analytics", title: "Infocare Analytics", className: "panel--system" },
  { id: "enrolment-quality", title: "Enrolment Quality", className: "panel--enrolment-quality" },
  { id: "waitlist", title: "Waitlist Quality", className: "panel--waitlist" },
  { id: "meta-ads", title: "META Ads", className: "panel--meta-ads" },
  { id: "google-analytics", title: "Google Analytics", className: "panel--google-analytics" },
  { id: "notes", title: "Notes", className: "panel--notes" },
  { id: "chat", title: "AI Chat with Beep Beep", className: "panel--chat" },
] as const;

const PRIORITY_LEAVING_WAITLIST_GAP_WEIGHT = 0.65;
const PRIORITY_LEAVING_COUNT_WEIGHT = 0.2;
const PRIORITY_ESTIMATED_OPEN_PLACES_WEIGHT = 0.1;
const PRIORITY_LOW_WAITLIST_WEIGHT = 0.05;
const PRIORITY_LEAVING_CAP = 10;
const PRIORITY_ESTIMATED_OPEN_PLACES_CAP = 20;
const PRIORITY_LOW_WAITLIST_CAP = 10;
const META_CAMPAIGN_EMAIL_TEMPLATE = [
  "Kia ora <greeting_names>,",
  "",
  "I will be running Facebook adverts for tamariki enrolments for <kindergarten_name> Kindergarten and I would like to open a korero of how this may look for your centre. This advert focuses on enrolling tamariki but it can't hurt if we also have a top-up of our waitlists for our services. If you want to participate and have an input then read on otherwise let me know and I will publish this as is.",
  "",
  "The next step is to approve your advert campaign before going live and I have designed an advert that I think would work well for <kindergarten_name> - 3 images for different placements but one advert campaign (see attached and text below):",
  "",
  "𝐇𝐞𝐚𝐝𝐢𝐧𝐠:",
  "<heading_text>",
  "",
  "𝐏𝐫𝐢𝐦𝐚𝐫𝐲 𝐓𝐞𝐱𝐭:",
  "30 Hours Free ECE!",
  "Welcome to <kindergarten_name>. <primary_text>",
].join("\n");
const META_FOLLOW_UP_EMAIL_TEMPLATE = [
  "Kia ora <greeting_names>,",
  "",
  "Just a reminder that I would like to run a Facebook advert for tamariki enrolments for you kindergarten and if I don't hear back from you by <add_three_business_days_from_today> I will begin running your advert. If at anytime you are not comfortable with the advert then let me know and I can stop your advert at anytime.",
  "",
  "A reminder of what your advert will look like is (see attached and text below):",
  "",
  "𝐇𝐞𝐚𝐝𝐢𝐧𝐠:",
  "<heading_text>",
  "",
  "𝐏𝐫𝐢𝐦𝐚𝐫𝐲 𝐓𝐞𝐱𝐭:",
  "30 Hours Free ECE!",
  "Welcome to <kindergarten_name>. <primary_text>",
].join("\n");

type AppShellOptions = {
  enrolmentQuality?: EnrolmentQualityView | null;
  selectedCentreKey?: number | null;
  selectedWindowKey?: string | null;
  serviceSort?: string | null;
  // Infocare Analytics' SLT filter (a name from the contact list).
  slt?: string | null;
  focusPanelId?: string | null;
  centreHistory?: CentreSnapshotHistoryEntry[];
  annualHistory?: CentreSnapshotHistoryEntry[];
  waitlistSnapshotSet?: LatestSnapshotSet | null;
  waitlistReport?: WaitlistDiscoveryReport | null;
  waitlistSection?: string | null;
  googleAnalyticsSection?: string | null;
  metaConfigStatus?: MetaConfigStatus | null;
  metaAdsDashboardData?: MetaAdsDashboardData | null;
  googleAnalyticsConfigStatus?: GoogleAnalyticsConfigStatus | null;
  googleAnalyticsSnapshot?: GoogleAnalyticsDailySnapshotView | null;
  googleAnalyticsRangeMode?: string | null;
  googleAnalyticsFromMonth?: string | null;
  googleAnalyticsFromYear?: string | null;
  googleAnalyticsToMonth?: string | null;
  googleAnalyticsToYear?: string | null;
  metaRecommendationNotifications?: MetaRecommendationNotificationView[];
  metaRecommendationNotificationCount?: number;
  metaRecommendationNotes?: MetaRecommendationNoteView[];
  latestMetaRecommendationNotesForCentre?: MetaNotificationHistoryRow[];
  metaResponseSummary?: MetaResponseSummary | null;
  centreContacts?: CentreContact[];
  snapshotRefreshStatus?: "idle" | "in-progress" | "ready" | "error";
  snapshotRefreshOutcome?: {
    centresAttempted: number | null;
    centresProcessed: number | null;
    centresFailed: number | null;
    failedCentres: { centreName: string; message: string }[];
    errorMessage: string | null;
  } | null;
  integrationError?: {
    source: "google-analytics" | "meta-ads";
    message: string;
  } | null;
};

function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderInfoTooltip(content: string, label = "More information", placement: "start" | "end" = "end") {
  return `
    <span class="ui-info-tooltip inline-flex items-center justify-center text-muted ui-info-tooltip--${placement}" tabindex="0" aria-label="${escapeHtml(label)}">
      <i class="bi bi-info-circle ui-info-tooltip__icon" aria-hidden="true"></i>
      <span class="ui-info-tooltip__content text-body" role="tooltip">${escapeHtml(content)}</span>
    </span>
  `;
}

function serializeJsonForScript(value: unknown) {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}

export function formatEnrolmentCapacity(row: AnalyticsRow) {
  const bookedPercent =
    row.bookedUtilisationRatio > 0 ? ` ${formatPercent(row.bookedUtilisationRatio)}` : "";

  return `${row.enrolledCount}/${row.licensedCapacity}${bookedPercent}`;
}

export function formatEstimatedPlaces(row: AnalyticsRow) {
  if (row.bookedAverageDailyCount <= 0 || row.licensedCapacity <= 0) {
    return "-";
  }

  return String(getEstimatedOpenPlaces(row));
}

export function formatAgeBandCapacity(enrolledCount: number, licensedCapacity?: number | null) {
  if ((licensedCapacity == null || licensedCapacity <= 0) && enrolledCount <= 0) {
    return "-";
  }

  if (licensedCapacity == null || licensedCapacity <= 0) {
    return `${enrolledCount}/-`;
  }

  return `${enrolledCount}/${licensedCapacity}`;
}

export function formatWaitlistCoverage(row: AnalyticsRow) {
  return `${getActionableWaitlistCount(row)}/${row.waitlistCount}`;
}

export function getActionableWaitlistCount(row: AnalyticsRow) {
  return estimateActionableWaitlistCount(row);
}

export function getScopedKnownLeavingCount(row: ServiceAnalyticsSnapshot, windowKey: WindowKey) {
  return row.knownLeavingCountsByWindow[windowKey];
}

export function getScopedApproachingFiveCount(row: ServiceAnalyticsSnapshot, windowKey: WindowKey) {
  return row.approachingFiveCountsByWindow[windowKey];
}

function getScopedReplacementPressure(row: ServiceAnalyticsSnapshot, windowKey: WindowKey) {
  return row.replacementPressureCountsByWindow?.[windowKey] ?? (
    row.agedOutCount +
    getScopedKnownLeavingCount(row, windowKey) +
    getScopedApproachingFiveCount(row, windowKey)
  );
}

export function resolveServiceSort(input?: string | null): ServiceSort {
  if (input === "asc" || input === "desc") {
    return input;
  }

  return "critical";
}

function resolveWaitlistSection(input?: string | null): WaitlistSection {
  if (input === "threshold" || input === "hierarchy") {
    return input;
  }

  return null;
}

function resolveGoogleAnalyticsSection(input?: string | null): GoogleAnalyticsSection {
  if (input === "pages") {
    return input;
  }

  return null;
}

function getGoogleAnalyticsBounds(referenceDate = new Date()) {
  const start = new Date(Date.UTC(2025, 4, 1));
  const today = new Date(referenceDate);

  return {
    minYear: start.getUTCFullYear(),
    minMonth: start.getUTCMonth() + 1,
    maxYear: today.getUTCFullYear(),
    maxMonth: today.getUTCMonth() + 1,
  };
}

function getGoogleAnalyticsDefaultMonthSelection(referenceDate = new Date()) {
  const endDate = new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate()));
  const startDate = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), 1));

  return {
    fromMonth: startDate.getUTCMonth() + 1,
    fromYear: startDate.getUTCFullYear(),
    toMonth: endDate.getUTCMonth() + 1,
    toYear: endDate.getUTCFullYear(),
  };
}

function parseGoogleAnalyticsMonth(input?: string | null) {
  const value = Number.parseInt(String(input ?? ""), 10);

  return Number.isInteger(value) && value >= 1 && value <= 12 ? value : null;
}

function parseGoogleAnalyticsYear(input?: string | null) {
  const value = Number.parseInt(String(input ?? ""), 10);

  return Number.isInteger(value) ? value : null;
}

function formatGoogleAnalyticsMonthKey(year: number, month: number) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

function isGoogleAnalyticsMonthAllowed(year: number, month: number, referenceDate = new Date()) {
  const bounds = getGoogleAnalyticsBounds(referenceDate);

  if (year < bounds.minYear || year > bounds.maxYear) {
    return false;
  }

  if (year === bounds.minYear && month < bounds.minMonth) {
    return false;
  }

  return !(year === bounds.maxYear && month > bounds.maxMonth);
}

function resolveGoogleAnalyticsRangeSelection(
  input: {
    mode?: string | null;
    fromMonth?: string | null;
    fromYear?: string | null;
    toMonth?: string | null;
    toYear?: string | null;
  } = {},
): GoogleAnalyticsRangeSelection {
  const defaults = getGoogleAnalyticsDefaultMonthSelection();
  const fromMonth = parseGoogleAnalyticsMonth(input.fromMonth) ?? defaults.fromMonth;
  const fromYear = parseGoogleAnalyticsYear(input.fromYear) ?? defaults.fromYear;
  const toMonth = parseGoogleAnalyticsMonth(input.toMonth) ?? defaults.toMonth;
  const toYear = parseGoogleAnalyticsYear(input.toYear) ?? defaults.toYear;
  const boundedFrom = isGoogleAnalyticsMonthAllowed(fromYear, fromMonth)
    ? { month: fromMonth, year: fromYear }
    : { month: defaults.fromMonth, year: defaults.fromYear };
  const boundedTo = isGoogleAnalyticsMonthAllowed(toYear, toMonth)
    ? { month: toMonth, year: toYear }
    : { month: defaults.toMonth, year: defaults.toYear };

  if (
    formatGoogleAnalyticsMonthKey(boundedFrom.year, boundedFrom.month) >
    formatGoogleAnalyticsMonthKey(boundedTo.year, boundedTo.month)
  ) {
    return {
      mode: input.mode === "months" ? "months" : "currentMonth",
      fromMonth: boundedTo.month,
      fromYear: boundedTo.year,
      toMonth: boundedTo.month,
      toYear: boundedTo.year,
    };
  }

  return {
    mode: input.mode === "months" ? "months" : "currentMonth",
    fromMonth: boundedFrom.month,
    fromYear: boundedFrom.year,
    toMonth: boundedTo.month,
    toYear: boundedTo.year,
  };
}

function formatGoogleAnalyticsRangeLabel(snapshot: GoogleAnalyticsDailySnapshotView) {
  return `${formatDateOnly(snapshot.rangeStartDate)} to ${formatDateOnly(snapshot.rangeEndDate)}`;
}

function normalizePriorityValue(value: number, cap: number) {
  if (!Number.isFinite(value) || value <= 0 || cap <= 0) {
    return 0;
  }

  return Math.min(value, cap) / cap;
}

export function getEstimatedOpenPlaces(row: AnalyticsRow) {
  if (row.bookedAverageDailyCount <= 0 || row.licensedCapacity <= 0) {
    return 0;
  }

  return Math.max(0, Math.round(row.licensedCapacity - row.bookedAverageDailyCount));
}

// Urgency is derived from the row's facts and the window on screen, never read
// from storage. Changing the time filter re-ranks the table because the score
// itself is recomputed for that window.
function getUrgencyScore(row: AnalyticsRow, windowKey: WindowKey) {
  return calculateUrgencyScore({
    licensedCapacity: row.licensedCapacity,
    availablePlaces: Math.max(row.licensedCapacity - row.enrolledCount, 0),
    scopedLeavingCount: getScopedKnownLeavingCount(row, windowKey),
    actionableWaitlist: getActionableWaitlistCount(row),
    rollPercent: row.rollPercent,
    rollYearAgoPercent: row.rollYearAgoPercent,
  });
}

function getUrgencyBand(row: AnalyticsRow, windowKey: WindowKey) {
  return determineUrgencyBand(getUrgencyScore(row, windowKey));
}

function getPriorityWaitlistGap(row: AnalyticsRow, windowKey: WindowKey) {
  const scopedLeavingCount = getScopedKnownLeavingCount(row, windowKey);
  const actionableWaitlistCount = getActionableWaitlistCount(row);

  return Math.max(scopedLeavingCount - actionableWaitlistCount, 0);
}

function getLowWaitlistPriorityScore(row: AnalyticsRow) {
  const actionableWaitlistCount = getActionableWaitlistCount(row);
  const actionableScore =
    1 - normalizePriorityValue(actionableWaitlistCount, PRIORITY_LOW_WAITLIST_CAP);
  const totalScore =
    1 - normalizePriorityValue(row.waitlistCount, PRIORITY_LOW_WAITLIST_CAP);

  return actionableScore * 0.7 + totalScore * 0.3;
}

function getPriorityListingScore(row: AnalyticsRow, windowKey: WindowKey) {
  const scopedLeavingCount = getScopedKnownLeavingCount(row, windowKey);

  return (
    normalizePriorityValue(getPriorityWaitlistGap(row, windowKey), PRIORITY_LEAVING_CAP) *
      PRIORITY_LEAVING_WAITLIST_GAP_WEIGHT +
    normalizePriorityValue(scopedLeavingCount, PRIORITY_LEAVING_CAP) *
      PRIORITY_LEAVING_COUNT_WEIGHT +
    normalizePriorityValue(getEstimatedOpenPlaces(row), PRIORITY_ESTIMATED_OPEN_PLACES_CAP) *
      PRIORITY_ESTIMATED_OPEN_PLACES_WEIGHT +
    getLowWaitlistPriorityScore(row) * PRIORITY_LOW_WAITLIST_WEIGHT
  );
}

export function sortAnalyticsRows(rows: readonly AnalyticsRow[], serviceSort: ServiceSort, windowKey: WindowKey) {
  const sorted = [...rows];

  if (serviceSort === "asc") {
    return sorted.sort((left, right) => left.serviceName.localeCompare(right.serviceName));
  }

  if (serviceSort === "desc") {
    return sorted.sort((left, right) => right.serviceName.localeCompare(left.serviceName));
  }

  // Order by the same urgency score the bands are derived from, so a centre's
  // position and its Critical/High/Moderate/Stable label always agree. The
  // remaining comparisons only break ties between equal scores.
  return sorted.sort((left, right) => {
    const leftLeavingCount = getScopedKnownLeavingCount(left, windowKey);
    const rightLeavingCount = getScopedKnownLeavingCount(right, windowKey);

    return (
      getUrgencyScore(right, windowKey) - getUrgencyScore(left, windowKey) ||
      getPriorityWaitlistGap(right, windowKey) - getPriorityWaitlistGap(left, windowKey) ||
      rightLeavingCount - leftLeavingCount ||
      getEstimatedOpenPlaces(right) - getEstimatedOpenPlaces(left) ||
      left.serviceName.localeCompare(right.serviceName)
    );
  });
}

function buildRankingReasons(row: AnalyticsRow, windowKey: WindowKey) {
  const reasons: string[] = [];
  const actionableWaitlistCount = getActionableWaitlistCount(row);
  const scopedLeavingCount = getScopedKnownLeavingCount(row, windowKey);
  const scopedApproachingFiveCount = getScopedApproachingFiveCount(row, windowKey);
  const under2Gap =
    row.licensedUnder2Capacity != null ? row.licensedUnder2Capacity - row.enrolledUnder2Count : 0;
  const over2Gap =
    row.licensedOver2Capacity != null ? row.licensedOver2Capacity - row.enrolledOver2Count : 0;

  if (actionableWaitlistCount <= 3) {
    reasons.push("low waitlist cover");
  }

  if (scopedLeavingCount >= 3 || scopedApproachingFiveCount >= 3 || row.agedOutCount >= 3) {
    reasons.push("high leaving pressure");
  }

  // Enrolment Quality signals, the same ones the urgency score uses.
  if (row.rollPercent != null && Math.round(row.rollPercent) < ROLL_WATCH_PERCENT) {
    reasons.push("low roll");
  }

  if (
    row.rollPercent != null &&
    row.rollYearAgoPercent != null &&
    Math.round(row.rollYearAgoPercent - row.rollPercent) >= ROLL_STEADY_POINTS
  ) {
    reasons.push("falling roll");
  }

  if (under2Gap > 0) {
    reasons.push(`under-2 below capacity by ${under2Gap}`);
  }

  // Enrolled over-2s against the licence; the roll reasons above replace it
  // where Enrolment Quality has data (part-week children, operating capacity).
  if (over2Gap > 0 && row.rollPercent == null) {
    reasons.push(`over-2 below capacity by ${over2Gap}`);
  }

  if (reasons.length === 0 && row.waitlistCount >= 10) {
    reasons.push("strong waitlist pressure");
  }

  return reasons.slice(0, 3);
}

function buildOverviewStatement(row: AnalyticsRow, windowKey: WindowKey) {
  const actionableWaitlistCount = getActionableWaitlistCount(row);
  const scopedReplacementPressure = getScopedReplacementPressure(row, windowKey);
  const availablePlaces = row.licensedCapacity - row.enrolledCount;

  // Band first: a Stable or Moderate centre never gets escalating language,
  // however its individual numbers read. The specific concern is still named
  // below, just without an urgency claim the band does not support.
  if (getUrgencyBand(row, windowKey) === "Stable") {
    return actionableWaitlistCount === 0 && scopedReplacementPressure >= 3
      ? "This centre looks steady overall, though upcoming enrolment changes currently have no actionable waitlist cover. Worth keeping an eye on, but it is not urgent."
      : "This centre looks steady at the moment. Keep it on the watchlist, but it does not need to be treated as urgent.";
  }

  if (getUrgencyBand(row, windowKey) === "Moderate") {
    return actionableWaitlistCount === 0 && scopedReplacementPressure >= 3
      ? "Worth a closer look: upcoming enrolment changes have no actionable waitlist cover, though the centre is not in the urgent range."
      : "This centre is worth a light watch, but nothing looks especially concerning right now.";
  }

  if (actionableWaitlistCount === 0 && scopedReplacementPressure >= 3) {
    return "The main watch-out is upcoming enrolment changes with no actionable waitlist cover. This centre should be prioritised for campaign planning and early enquiry generation.";
  }

  if (actionableWaitlistCount >= 60) {
    return "Strong demand is the standout issue. Any realistic opening should be planned early and followed up quickly.";
  }

  if (actionableWaitlistCount <= 3 && scopedReplacementPressure >= 3) {
    return "The main watch-out is upcoming enrolment changes with only light waitlist cover. This centre may need early follow-up to keep future spaces filled.";
  }

  if (availablePlaces >= 5) {
    return "There may be enrolment opportunities here. The best fit will be families whose preferred days, times, and age group line up with current availability.";
  }

  if (actionableWaitlistCount >= 20) {
    return "Nothing looks immediately concerning. Demand looks healthy, so the next step is steady follow-up with suitable waitlist families.";
  }

  return "Nothing urgent stands out right now. Keep this centre on the watchlist and respond to suitable enquiries as availability changes.";
}

function buildStatusLead(row: AnalyticsRow, reasonText: string | null, windowKey: WindowKey) {
  const band = getUrgencyBand(row, windowKey);

  if (band === "Critical") {
    return reasonText
      ? `${row.serviceName} needs priority attention mainly because ${reasonText}.`
      : `${row.serviceName} needs priority attention.`;
  }

  if (band === "High") {
    return reasonText
      ? `${row.serviceName} needs a closer look because ${reasonText}.`
      : `${row.serviceName} needs a closer look.`;
  }

  if (band === "Moderate") {
    return reasonText
      ? `${row.serviceName} is in a moderate watch range because ${reasonText}.`
      : `${row.serviceName} is in a moderate watch range.`;
  }

  return reasonText
    ? `${row.serviceName} is in a stable range. The main signals to keep an eye on are: ${reasonText}.`
    : `${row.serviceName} is in a stable range.`;
}

function buildOpeningNarrative(row: AnalyticsRow, windowKey: WindowKey) {
  const reasons = buildRankingReasons(row, windowKey);
  const scopedReplacementPressure = getScopedReplacementPressure(row, windowKey);
  const actionableWaitlistCount = getActionableWaitlistCount(row);
  const overview = buildOverviewStatement(row, windowKey).replace(/\.$/, "");

  const phrases = reasons.map((reason) => {
    if (reason === "low waitlist cover") {
      return actionableWaitlistCount === 0
        ? "there is no actionable waitlist cover"
        : `there ${actionableWaitlistCount === 1 ? "is" : "are"} only ${formatChildCount(actionableWaitlistCount)} in the actionable waitlist`;
    }

    if (reason === "high leaving pressure") {
      return `several enrolment changes are coming up (${scopedReplacementPressure} across Leaving, Near 5, and Age 5+)`;
    }

    if (reason === "low roll" && row.rollPercent != null && row.rollMonth) {
      return `the roll was only ${Math.round(row.rollPercent)}% full in ${formatMonthLabel(row.rollMonth)}`;
    }

    if (reason === "falling roll" && row.rollPercent != null && row.rollYearAgoPercent != null) {
      return `the roll is down ${Math.round(row.rollYearAgoPercent - row.rollPercent)}% on a year ago`;
    }

    if (reason === "strong waitlist pressure") {
      return "the waitlist is still doing a lot of the work";
    }

    if (reason.startsWith("under-2 below capacity by ")) {
      const gap = Number(reason.replace("under-2 below capacity by ", ""));
      return `the under-2 area is still ${gap} place${gap === 1 ? "" : "s"} under capacity`;
    }

    if (reason.startsWith("over-2 below capacity by ")) {
      const gap = Number(reason.replace("over-2 below capacity by ", ""));
      return `the over-2 area is still ${gap} place${gap === 1 ? "" : "s"} under capacity`;
    }

    return reason;
  });

  const reasonText =
    phrases.length === 0
      ? null
      : phrases.length === 1
        ? phrases[0]
        : phrases.length === 2
          ? `${phrases[0]} and ${phrases[1]}`
          : `${phrases[0]}, ${phrases[1]}, and ${phrases[2]}`;

  // The band is the only thing that may claim urgency. A centre's raw numbers
  // must never promote its wording above its band, or a bottom-ranked centre
  // ends up described as a priority.
  const statusLead = buildStatusLead(row, reasonText, windowKey);

  return `${statusLead} ${overview}:`;
}

function normaliseGuidanceLead(value: string) {
  return value.replace(/:$/, ".");
}

function isGuidanceCoveredByLead(guidance: string, lead: string) {
  const leadText = lead.toLowerCase();
  const guidanceText = guidance.toLowerCase();

  if (
    guidanceText.includes("waitlist") &&
    (leadText.includes("waitlist") || leadText.includes("demand"))
  ) {
    return true;
  }

  if (
    (guidanceText.includes("room for new enrolments") ||
      guidanceText.includes("enrolment opportunities") ||
      guidanceText.includes("new places")) &&
    (leadText.includes("enrolment opportunities") ||
      leadText.includes("new places") ||
      leadText.includes("under-2") ||
      leadText.includes("over-2"))
  ) {
    return true;
  }

  return false;
}

function formatTimestamp(value: string) {
  return new Date(value).toLocaleString("en-NZ", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDelta(value: number, suffix = "") {
  if (value === 0) {
    return `steady at 0${suffix}`;
  }

  const prefix = value > 0 ? "+" : "";

  return `${prefix}${value}${suffix}`;
}

function formatMonthName(monthIndex: number) {
  return new Date(Date.UTC(2026, monthIndex, 1)).toLocaleString("en-NZ", {
    month: "long",
  });
}

function calculateDayDifference(startDate: string, endDate: string) {
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 0;
  }

  return Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

function formatWindowLabel(windowKey: WindowKey) {
  const labels: Record<WindowKey, string> = {
    "1W": "one week",
    "2W": "two weeks",
    "3W": "three weeks",
    "1M": "one month",
    "2M": "two months",
    "3M": "three months",
    "6M": "six months",
    "12M": "twelve months",
  };

  return labels[windowKey] ?? getWindowOption(windowKey).label;
}

function formatWindowPeriodLabel(windowKey: WindowKey) {
  const labels: Record<WindowKey, string> = {
    "1W": "1-week period",
    "2W": "2-week period",
    "3W": "3-week period",
    "1M": "1-month period",
    "2M": "2-month period",
    "3M": "3-month period",
    "6M": "6-month period",
    "12M": "12-month period",
  };

  return labels[windowKey] ?? `${getWindowOption(windowKey).label} period`;
}

function formatCountWord(value: number) {
  const words = [
    "zero",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
    "eleven",
    "twelve",
  ];

  return words[value] ?? String(value);
}

function formatChildCount(value: number) {
  return `${formatCountWord(value)} ${value === 1 ? "child" : "children"}`;
}

function isLargeHeadcountGap(row: AnalyticsRow) {
  return row.licensedCapacity - row.enrolledCount >= 5;
}

function getKnownWaitlistAgeCount(row: AnalyticsRow) {
  return row.waitlistUnder5Count + row.waitlistTurning5ThisYearCount + row.waitlistAged5PlusCount;
}

function formatDaysSince(value?: string | null) {
  if (!value) {
    return "pending";
  }

  const timestamp = new Date(value).getTime();

  if (!Number.isFinite(timestamp)) {
    return "pending";
  }

  const elapsedDays = Math.max(0, Math.floor((Date.now() - timestamp) / 86_400_000));

  return elapsedDays === 1 ? "1 day" : `${elapsedDays} days`;
}

export function formatAverageDays(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) {
    return "-";
  }

  return `${Math.round(value)}d`;
}

function formatMoney(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) {
    return "-";
  }

  return new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: "NZD",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatMetaMetric(value: number | null | undefined, suffix = "") {
  if (value == null || !Number.isFinite(value)) {
    return "-";
  }

  return `${Number(value.toFixed(2))}${suffix}`;
}

function formatInteger(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) {
    return "-";
  }

  return new Intl.NumberFormat("en-NZ", {
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDateOnly(value: string | null | undefined) {
  if (!value) {
    return "-";
  }

  return new Date(value).toLocaleDateString("en-NZ", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function isBeforeToday(value: string | null | undefined) {
  if (!value) {
    return false;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  const today = new Date();
  const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  return dateOnly < todayOnly;
}

function createMetaNotificationId(row: AnalyticsRow, selectedWindowKey: WindowKey, recommendation: string) {
  return [
    "meta-ads",
    selectedWindowKey,
    row.centreKey,
    recommendation.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
  ].join(":");
}

function groupMetaRecommendationNotes(notes: MetaRecommendationNoteView[]) {
  const grouped = new Map<string, MetaRecommendationNoteView[]>();

  for (const note of notes) {
    const existing = grouped.get(note.notificationId) ?? [];
    existing.push(note);
    grouped.set(note.notificationId, existing);
  }

  return grouped;
}

function getDismissedMetaNotificationIds(notifications: MetaRecommendationNotificationView[]) {
  return new Set(
    notifications
      .filter((notification) => notification.dismissedAt)
      .map((notification) => notification.notificationId),
  );
}

function renderMetaRecommendationNote(note: MetaRecommendationNoteView) {
  const isDeleted = Boolean(note.deletedAt);

  return `
    <li class="meta-ads-note${isDeleted ? " meta-ads-note--deleted" : ""}" data-meta-note-id="${note.id}">
      <span>${escapeHtml(note.text)}</span>
      <button type="button" data-meta-note-delete title="Delete note" aria-label="Delete note"${isDeleted ? " hidden" : ""}>
        <i class="bi bi-trash ui-icon" aria-hidden="true"></i>
      </button>
      <button type="button" data-meta-note-restore title="Undo delete" aria-label="Undo delete"${isDeleted ? "" : " hidden"}>
        <i class="bi bi-arrow-counterclockwise ui-icon" aria-hidden="true"></i>
      </button>
    </li>
  `;
}

// With nobody to name, the greeting is the service's own name.
function joinGreetingNames(names: string[], serviceName = "") {
  const filteredNames = [
    ...new Set(
      names
        .map((name) => name.trim().split(/\s+/)[0] ?? "")
        .filter(Boolean),
    ),
  ];

  if (filteredNames.length === 0) {
    return serviceName.replace(/\s+/g, " ").trim() || "there";
  }

  if (filteredNames.length === 1) {
    return filteredNames[0];
  }

  return `${filteredNames.slice(0, -1).join(", ")} and ${filteredNames[filteredNames.length - 1]}`;
}

function buildKindergartenName(serviceName: string) {
  return serviceName.replace(/\s*Kindergarten[\s\S]*$/i, "").trim() || serviceName;
}

function buildMailtoHref(email: string, subject: string, body: string) {
  return `mailto:${email.replace(/[\r\n]/g, "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function buildMetaInitiateEmailHref(contact: CentreContact, serviceName: string) {
  const greetingNames = joinGreetingNames([contact.headTeacher, contact.administrator], serviceName);
  const subject = `Facebook advert for enrolments`;
  const body = [
    `Kia ora ${greetingNames},`,
    "",
    "I hope your day is going well.",
    "",
    "I wanted to start a conversation with you about the possibility of running a Facebook advert for enrolments over the next month. I thought it could be a good opportunity to help raise awareness of your kindergarten and encourage enquiries from local whānau.",
    "",
    "Please let me know your thoughts, and whether this is something you would be interested in exploring further.",
  ].join("\n");

  return buildMailtoHref(contact.email, subject, body);
}

function renderMetaEmailActionAttributes(contact: CentreContact, row: AnalyticsRow, notificationId: string) {
  return [
    "data-email-confirm",
    `data-notification-id="${escapeHtml(notificationId)}"`,
    `data-centre-key="${row.centreKey}"`,
    `data-centre-name="${escapeHtml(row.serviceName)}"`,
    `data-kindergarten-name="${escapeHtml(buildKindergartenName(row.serviceName))}"`,
    `data-contact-email="${escapeHtml(contact.email)}"`,
    `data-head-teacher="${escapeHtml(contact.headTeacher)}"`,
    `data-administrator="${escapeHtml(contact.administrator)}"`,
    `data-initiate-href="${escapeHtml(buildMetaInitiateEmailHref(contact, row.serviceName))}"`,
  ].join(" ");
}

type WaitlistChartRow = {
  label: string;
  value: number;
  meta?: string;
};

type WaitlistChartDataset = {
  label: string;
  values: number[];
  color: "short" | "typical" | "longRunning" | "veryLongRunning" | "green" | "blue" | "orange" | "red";
};

type WaitlistChartConfig = {
  kind: "bar" | "doughnut" | "stackedBar";
  labels: string[];
  values?: number[];
  meta?: string[];
  colors?: string[];
  datasets?: WaitlistChartDataset[];
};

type WaitlistHierarchyRow = {
  centre: string;
  waitlist: number;
  longRunningWaitCount?: number;
  veryLongRunningWaitCount?: number;
  oldestDays?: number;
};

function renderWaitlistChart(chartId: string, config: WaitlistChartConfig | null, emptyText: string) {
  if (!config || config.labels.length === 0) {
    return `<p class="waitlist-chart__empty text-ghost">${escapeHtml(emptyText)}</p>`;
  }

  const chartClass = chartId.startsWith("waitlist-recent-") ? " waitlist-chart--recent-demand" : "";

  return `
    <div class="waitlist-chart flex flex-col gap-8${chartClass}">
      <div class="waitlist-chart__canvas-wrap" data-chart-rows="${config.labels.length}">
        <canvas id="${escapeHtml(chartId)}"></canvas>
      </div>
      <script type="application/json" data-waitlist-chart="${escapeHtml(chartId)}">${serializeJsonForScript(config)}</script>
    </div>
  `;
}

function buildSimpleChartConfig(kind: "bar" | "doughnut", rows: WaitlistChartRow[]): WaitlistChartConfig | null {
  if (rows.length === 0) {
    return null;
  }

  return {
    kind,
    labels: rows.map((row) => row.label),
    values: rows.map((row) => row.value),
    meta: rows.map((row) => row.meta ?? String(row.value)),
  };
}

function buildWaitlistAgeDistributionChartConfig(rows: WaitlistChartRow[]): WaitlistChartConfig | null {
  const config = buildSimpleChartConfig("doughnut", rows);

  if (!config) {
    return null;
  }

  return {
    ...config,
    colors: ["#7fbe6f", "#4bc2c3", "#eeaf38", "#fb3640"],
  };
}

export function hasThresholdCounts(row: { shortWaitCount?: number; typicalWaitCount?: number; longRunningWaitCount?: number; veryLongRunningWaitCount?: number }) {
  return (
    row.shortWaitCount != null ||
    row.typicalWaitCount != null ||
    row.longRunningWaitCount != null ||
    row.veryLongRunningWaitCount != null
  );
}

export function getLongAndVeryLongCount(row: { longRunningWaitCount?: number; veryLongRunningWaitCount?: number }) {
  return (row.longRunningWaitCount ?? 0) + (row.veryLongRunningWaitCount ?? 0);
}

function buildFallbackThresholdChartConfig(rows: readonly AnalyticsRow[], showAllRows: boolean): WaitlistChartConfig | null {
  const sortedRows = [...rows]
    .filter((row) => row.waitlistCount > 0)
    .sort(
      (left, right) =>
        Math.max(right.waitlistCount - getActionableWaitlistCount(right), 0) -
          Math.max(left.waitlistCount - getActionableWaitlistCount(left), 0) ||
        right.waitlistCount - left.waitlistCount,
    );
  const visibleRows = showAllRows ? sortedRows : sortedRows.slice(0, 8);

  if (visibleRows.length === 0) {
    return null;
  }

  return {
    kind: "stackedBar",
    labels: visibleRows.map((row) => row.serviceName),
    datasets: [
      {
        label: "<163",
        values: visibleRows.map((row) => getActionableWaitlistCount(row)),
        color: "short",
      },
      {
        label: "163+",
        values: visibleRows.map((row) => Math.max(row.waitlistCount - getActionableWaitlistCount(row), 0)),
        color: "veryLongRunning",
      },
    ],
  };
}

export function mergeWaitlistReportRows(report: WaitlistDiscoveryReport) {
  const byCentre = new Map<string, WaitlistDiscoveryReport["largestWaitlists"][number]>();

  for (const row of [...report.largestWaitlists, ...report.longTailWaitlists]) {
    const existing = byCentre.get(row.centre);

    byCentre.set(row.centre, {
      ...existing,
      ...row,
      waitlist: Math.max(existing?.waitlist ?? 0, row.waitlist),
      oldestDays: Math.max(existing?.oldestDays ?? 0, row.oldestDays ?? 0) || undefined,
      shortWaitCount: existing?.shortWaitCount ?? row.shortWaitCount,
      typicalWaitCount: existing?.typicalWaitCount ?? row.typicalWaitCount,
      longRunningWaitCount: existing?.longRunningWaitCount ?? row.longRunningWaitCount,
      veryLongRunningWaitCount: existing?.veryLongRunningWaitCount ?? row.veryLongRunningWaitCount,
    });
  }

  return [...byCentre.values()];
}

function formatDistributionLegendLabel(label: string, range: string) {
  return `${label}: ${range}`;
}

function formatShare(count: number, total: number) {
  return total > 0 ? `${((count / total) * 100).toFixed(1)}%` : "0.0%";
}

function buildWaitlistAgeCategoryRows(report: WaitlistDiscoveryReport): WaitlistChartRow[] {
  const rows = mergeWaitlistReportRows(report).filter(hasThresholdCounts);

  if (rows.length === 0) {
    return [];
  }

  const shortWaitCount = rows.reduce((sum, row) => sum + (row.shortWaitCount ?? 0), 0);
  const typicalWaitCount = rows.reduce((sum, row) => sum + (row.typicalWaitCount ?? 0), 0);
  const longRunningWaitCount = rows.reduce((sum, row) => sum + (row.longRunningWaitCount ?? 0), 0);
  const veryLongRunningWaitCount = rows.reduce((sum, row) => sum + (row.veryLongRunningWaitCount ?? 0), 0);
  const total = shortWaitCount + typicalWaitCount + longRunningWaitCount + veryLongRunningWaitCount;

  return [
    {
      label: formatDistributionLegendLabel("Short wait", "0-76 days"),
      value: shortWaitCount,
      meta: `${shortWaitCount} ${formatShare(shortWaitCount, total)}`,
    },
    {
      label: formatDistributionLegendLabel("Typical wait", "77-370 days"),
      value: typicalWaitCount,
      meta: `${typicalWaitCount} ${formatShare(typicalWaitCount, total)}`,
    },
    {
      label: formatDistributionLegendLabel("Long-running wait", "371-537 days"),
      value: longRunningWaitCount,
      meta: `${longRunningWaitCount} ${formatShare(longRunningWaitCount, total)}`,
    },
    {
      label: formatDistributionLegendLabel("Very long-running wait", "538+ days"),
      value: veryLongRunningWaitCount,
      meta: `${veryLongRunningWaitCount} ${formatShare(veryLongRunningWaitCount, total)}`,
    },
  ];
}

function renderWaitlistAgeProfileTable(report: WaitlistDiscoveryReport) {
  const rows = report.ageProfileByThreshold;

  if (rows.length === 0) {
    return `<p class="waitlist-chart__empty text-ghost">Refresh the waitlist report to show DOB profile by wait category.</p>`;
  }

  return `
    <div class="waitlist-table-wrap table-frame table-frame--scroll waitlist-age-profile-table-wrap">
      <table class="waitlist-table data-table waitlist-age-profile-table">
        <thead>
          <tr>
            <th>Wait category</th>
            <th>Under 5</th>
            <th>of which Aged 2</th>
            <th>Turning 5</th>
            <th>Aged 5+</th>
            <th>Unknown DOB</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (row) => `
                <tr>
                  <td>${escapeHtml(row.category)}</td>
                  <td>${row.under5}</td>
                  <td>${row.aged2 ?? "-"}</td>
                  <td>${row.turning5}</td>
                  <td>${row.aged5Plus}</td>
                  <td>${row.unknownDob}</td>
                  <td>${row.total}</td>
                </tr>
              `,
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function buildThresholdChartConfig(report: WaitlistDiscoveryReport, showAllRows: boolean): WaitlistChartConfig | null {
  const rows = mergeWaitlistReportRows(report)
    .filter(hasThresholdCounts)
    .sort((left, right) => getLongAndVeryLongCount(right) - getLongAndVeryLongCount(left) || right.waitlist - left.waitlist);
  const visibleRows = showAllRows ? rows : rows.slice(0, 8);

  if (visibleRows.length === 0) {
    return null;
  }

  const shortLabel = formatDistributionLegendLabel("Short wait", "0-76 days");
  const typicalLabel = formatDistributionLegendLabel("Typical wait", "77-370 days");
  const longLabel = formatDistributionLegendLabel("Long-running wait", "371-537 days");
  const veryLongLabel = formatDistributionLegendLabel("Very long-running wait", "538+ days");

  return {
    kind: "stackedBar",
    labels: visibleRows.map((row) => row.centre),
    datasets: [
      {
        label: shortLabel,
        values: visibleRows.map((row) => row.shortWaitCount ?? 0),
        color: "short",
      },
      {
        label: typicalLabel,
        values: visibleRows.map((row) => row.typicalWaitCount ?? 0),
        color: "typical",
      },
      {
        label: longLabel,
        values: visibleRows.map((row) => row.longRunningWaitCount ?? 0),
        color: "longRunning",
      },
      {
        label: veryLongLabel,
        values: visibleRows.map((row) => row.veryLongRunningWaitCount ?? 0),
        color: "veryLongRunning",
      },
    ],
  };
}

function renderThresholdRefreshHref(
  selectedCentreKey: number | null | undefined,
  selectedWindowKey: WindowKey,
  serviceSort: ServiceSort,
) {
  return `/actions/refresh-snapshot?${buildQueryString(selectedCentreKey, selectedWindowKey, serviceSort)}`;
}

function renderThresholdChart(
  report: WaitlistDiscoveryReport,
  showAllRows: boolean,
  selectedCentreKey: number | null | undefined,
  selectedWindowKey: WindowKey,
  serviceSort: ServiceSort,
) {
  const chartConfig = buildThresholdChartConfig(report, showAllRows);

  if (chartConfig) {
    return renderWaitlistChart("waitlist-threshold-chart", chartConfig, "");
  }

  const total = report.totalWaitlistCount ?? report.shortPlusTypicalTotal ?? 0;
  const good = report.shortPlusTypicalCount ?? 0;
  const longRunning = report.longRunningCount ?? Math.max(total - good, 0);
  const goodPercent = total > 0 ? Math.round((good / total) * 100) : 0;
  const longPercent = total > 0 ? Math.max(0, 100 - goodPercent) : 0;

  return `
    <div class="waitlist-threshold-state grid gap-12">
      <div class="waitlist-threshold-state__bars grid gap-8" aria-label="Current aggregate waitlist split">
        <div class="waitlist-threshold-state__track flex">
          <span class="waitlist-threshold-state__bar min-w-0 waitlist-threshold-state__bar--good" data-percent="${goodPercent}"></span>
          <span class="waitlist-threshold-state__bar min-w-0 waitlist-threshold-state__bar--long" data-percent="${longPercent}"></span>
        </div>
        <div class="waitlist-threshold-state__legend flex flex-wrap text-ghost text-small">
          <span><i class="waitlist-threshold-state__swatch waitlist-threshold-state__swatch--good"></i>&lt;163 ${good}/${total}</span>
          <span><i class="waitlist-threshold-state__swatch waitlist-threshold-state__swatch--long"></i>163+ ${longRunning}/${total}</span>
        </div>
      </div>
      <div class="waitlist-threshold-state__body grid gap-10">
        <p>Per-centre distribution bars need the threshold columns from the waitlist pull.</p>
        <div class="waitlist-threshold-state__required grid gap-6">
          <span>Short wait: 0-76 days</span>
          <span>Typical wait: 77-370 days</span>
          <span>Long-running wait: 371-537 days</span>
          <span>Very long-running wait: 538+ days</span>
        </div>
      </div>
      ${renderRefreshAction({ label: "Refresh analytics and waitlist report", href: renderThresholdRefreshHref(selectedCentreKey, selectedWindowKey, serviceSort), className: "waitlist-threshold-state__action" })}
    </div>
  `;
}

function renderWaitlistHierarchyTable(rows: WaitlistHierarchyRow[], showAllRows: boolean) {
  const sortedRows = rows
    .filter((row) => row.waitlist > 0)
    .sort(
      (left, right) =>
        getLongAndVeryLongCount(right) - getLongAndVeryLongCount(left) ||
        (right.veryLongRunningWaitCount ?? 0) - (left.veryLongRunningWaitCount ?? 0) ||
        right.waitlist - left.waitlist ||
        (right.oldestDays ?? 0) - (left.oldestDays ?? 0),
    );
  const visibleRows = showAllRows ? sortedRows : sortedRows.slice(0, 8);

  if (visibleRows.length === 0) {
    return `<p class="waitlist-chart__empty text-ghost">No waitlist hierarchy rows stored.</p>`;
  }

  return `
    <div class="waitlist-table-wrap table-frame table-frame--scroll">
      <table class="waitlist-table data-table">
        <thead>
          <tr>
            <th>Centre</th>
            <th>Long-running wait</th>
            <th>Very long-running wait</th>
            <th>Longest wait</th>
          </tr>
        </thead>
        <tbody>
          ${visibleRows
            .map(
              (row) => `
                <tr>
                  <td>${escapeHtml(row.centre)}</td>
                  <td>${row.longRunningWaitCount ?? "-"}</td>
                  <td>${row.veryLongRunningWaitCount ?? "-"}</td>
                  <td>${row.oldestDays ?? "-"}</td>
                </tr>
              `,
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderLongRunningTable(report: WaitlistDiscoveryReport, showAllRows: boolean) {
  return renderWaitlistHierarchyTable(mergeWaitlistReportRows(report), showAllRows);
}

export function formatRecentDemandCentreLabel(centre: string) {
  const trimmed = centre.trim();
  const kindergartenIndex = trimmed.search(/\bkindergart?en\b/i);

  if (kindergartenIndex >= 0) {
    return trimmed.slice(0, kindergartenIndex).trim() || trimmed;
  }

  return trimmed;
}

function buildRecentDemandChartConfig(rows: { centre: string; newEnrolments: number; newWaitlistEntries: number }[]): WaitlistChartConfig | null {
  if (rows.length === 0) {
    return null;
  }

  return {
    kind: "stackedBar",
    labels: rows.map((row) => formatRecentDemandCentreLabel(row.centre)),
    datasets: [
      {
        label: "New enrolments",
        values: rows.map((row) => row.newEnrolments),
        color: "green",
      },
      {
        label: "New waitlist entries",
        values: rows.map((row) => row.newWaitlistEntries),
        color: "blue",
      },
    ],
  };
}

function renderRecentDemandPanel(
  report: Pick<WaitlistDiscoveryReport, "recentDemand"> | null,
  showAllRows: boolean,
) {
  const limitRows = <T,>(rows: T[]) => (showAllRows ? rows : rows.slice(0, 8));
  const recentDemand = report?.recentDemand ?? {
    lastMonth: [],
    lastTwoMonths: [],
    lastThreeMonths: [],
  };

  return `
    <section class="waitlist-quality__section flex flex-col gap-8 card waitlist-quality__section--wide waitlist-quality__section--recent">
      <h3 class="section-title">Recent Demand Activity</h3>
      <div class="recent-demand-grid grid gap-10">
        <section>
          <h4>Last Month</h4>
          ${renderWaitlistChart("waitlist-recent-month-chart", buildRecentDemandChartConfig(limitRows(recentDemand.lastMonth)), "No last-month recent demand rows stored.")}
        </section>
        <section>
          <h4>Last Two Months</h4>
          ${renderWaitlistChart("waitlist-recent-two-month-chart", buildRecentDemandChartConfig(limitRows(recentDemand.lastTwoMonths)), "No two-month recent demand rows stored.")}
        </section>
        <section>
          <h4>Last Three Months</h4>
          ${renderWaitlistChart("waitlist-recent-three-month-chart", buildRecentDemandChartConfig(limitRows(recentDemand.lastThreeMonths)), "No three-month recent demand rows stored.")}
        </section>
      </div>
    </section>
  `;
}

function buildWaitlistSectionQuery(
  selectedCentreKey: number | null | undefined,
  selectedWindowKey: WindowKey,
  serviceSort: ServiceSort,
  waitlistSection: Exclude<WaitlistSection, null>,
) {
  const params = new URLSearchParams(buildQueryString(selectedCentreKey, selectedWindowKey, serviceSort, "waitlist"));

  params.set("waitlistSection", waitlistSection);

  return params.toString();
}

function buildGoogleAnalyticsSectionQuery(
  selectedCentreKey: number | null | undefined,
  selectedWindowKey: WindowKey,
  serviceSort: ServiceSort,
  googleAnalyticsSection: Exclude<GoogleAnalyticsSection, null>,
  googleAnalyticsRange?: GoogleAnalyticsRangeSelection,
) {
  const params = new URLSearchParams(buildQueryString(selectedCentreKey, selectedWindowKey, serviceSort, "google-analytics", googleAnalyticsRange));

  params.set("googleAnalyticsSection", googleAnalyticsSection);

  return params.toString();
}

function renderWaitlistSectionHeader(
  title: string,
  selectedCentreKey: number | null | undefined,
  selectedWindowKey: WindowKey,
  serviceSort: ServiceSort,
  waitlistSection: Exclude<WaitlistSection, null>,
  showBreakoutButton: boolean,
) {
  const button = showBreakoutButton
    ? `<button class="panel-action-button waitlist-section-open" type="button" data-open-panel="waitlist" data-panel-query="${escapeHtml(buildWaitlistSectionQuery(selectedCentreKey, selectedWindowKey, serviceSort, waitlistSection))}" aria-label="Open ${escapeHtml(title)} window" title="Open window"><i class="bi bi-box-arrow-up-right ui-icon" aria-hidden="true"></i></button>`
    : "";

  return `
    <div class="waitlist-quality__section-header flex items-center justify-between gap-8">
      <h3 class="section-title">${escapeHtml(title)}</h3>
      ${button}
    </div>
  `;
}

const waitlistQualityStatInfo = {
  under163:
    "Estimated or reported waitlist entries under 163 days old, shown against total waitlist. These are treated as more likely to be current and actionable.",
  over163:
    "Estimated or reported waitlist entries 163 days or older, shown against total waitlist. A high share can mean the raw waitlist is stale or needs cleaning.",
  startingDate:
    "The indicated starting date for a child entering kindergarten. The value shows how many waitlist records include a usable starting date.",
  oldest:
    "Oldest waitlist entry age in days. Very high values can indicate stale records or families that may no longer be active prospects.",
  median:
    "Median waitlist age in days when a full waitlist report is available. A lower median means the waitlist is generally fresher.",
} as const;

function renderCompactStat(
  label: string,
  value: string,
  info: string,
  placement: "start" | "end" = "end",
) {
  return `
    <div class="compact-stats__item grid gap-6 card">
      <span class="compact-stats__label inline-flex items-center min-w-0 text-small text-ghost label-case">
        <span>${escapeHtml(label)}</span>
        ${renderInfoTooltip(info, `${label} information`, placement)}
      </span>
      <span class="compact-stats__value text-strong">${escapeHtml(value)}</span>
    </div>
  `;
}

function renderWaitlistReportPanel(
  report: WaitlistDiscoveryReport,
  showAllRows: boolean,
  selectedCentreKey: number | null | undefined,
  selectedWindowKey: WindowKey,
  serviceSort: ServiceSort,
  waitlistSection: WaitlistSection,
) {
  const totalWaitlistCount = report.totalWaitlistCount ?? report.shortPlusTypicalTotal ?? 0;
  const under163Count = estimateShortPlusTypicalWaitlistCount(totalWaitlistCount);
  const over163Count = Math.max(totalWaitlistCount - under163Count, 0);
  const distributionRows = buildWaitlistAgeCategoryRows(report);
  const thresholdSection = `
    <section class="waitlist-quality__section flex flex-col gap-8 card">
      ${renderWaitlistSectionHeader("Waitlist by Distribution Days", selectedCentreKey, selectedWindowKey, serviceSort, "threshold", false)}
      ${renderThresholdChart(report, showAllRows, selectedCentreKey, selectedWindowKey, serviceSort)}
    </section>
  `;
  const hierarchySection = `
    <section class="waitlist-quality__section flex flex-col gap-8 card">
      ${renderWaitlistSectionHeader("Waitlist Quality Hierarchy", selectedCentreKey, selectedWindowKey, serviceSort, "hierarchy", false)}
      ${renderLongRunningTable(report, showAllRows)}
    </section>
  `;
  const waitlistBody =
    waitlistSection === "threshold"
      ? thresholdSection
      : waitlistSection === "hierarchy"
        ? hierarchySection
        : `
          ${thresholdSection}
          ${hierarchySection}
          <section class="waitlist-quality__section flex flex-col gap-8 card">
            <h3 class="section-title">Waitlist Age Distribution</h3>
            ${renderWaitlistChart("waitlist-distribution-chart", buildWaitlistAgeDistributionChartConfig(distributionRows), "No distribution rows stored.")}
          </section>
          <section class="waitlist-quality__section flex flex-col gap-8 card">
            <h3 class="section-title">DOB Profile By Wait Category</h3>
            ${renderWaitlistAgeProfileTable(report)}
          </section>
          ${renderRecentDemandPanel(report, showAllRows)}
        `;

  return `
    <div class="waitlist-quality grid gap-10${waitlistSection ? " waitlist-quality--section-focus" : ""}">
      <div class="waitlist-quality__stats grid gap-8">
        ${renderCompactStat("<163d/Total", `${under163Count}/${totalWaitlistCount}`, waitlistQualityStatInfo.under163, "start")}
        ${renderCompactStat("163+d/Total", `${over163Count}/${totalWaitlistCount}`, waitlistQualityStatInfo.over163, "start")}
        ${
          report.waitlistStartingDateCount != null
            ? renderCompactStat(
                "Starting date",
                `${report.waitlistStartingDateCount}/${totalWaitlistCount}`,
                waitlistQualityStatInfo.startingDate,
                "start",
              )
            : ""
        }
        ${renderCompactStat("Oldest", `${report.oldestDays ?? 0}d`, waitlistQualityStatInfo.oldest)}
        ${renderCompactStat("Median", formatAverageDays(report.medianDays), waitlistQualityStatInfo.median)}
      </div>
      <div class="waitlist-quality__grid grid gap-10">
        ${waitlistBody}
      </div>
    </div>
  `;
}

function renderWaitlistQualityPanel(
  snapshotSet: LatestSnapshotSet | null,
  report?: WaitlistDiscoveryReport | null,
  showAllRows = false,
  selectedCentreKey?: number | null,
  selectedWindowKey: WindowKey = "3M",
  serviceSort: ServiceSort = "critical",
  waitlistSection: WaitlistSection = null,
) {
  if (report) {
    return renderWaitlistReportPanel(
      report,
      showAllRows,
      selectedCentreKey,
      selectedWindowKey,
      serviceSort,
      waitlistSection,
    );
  }

  const rows = snapshotSet?.snapshots ?? [];
  const totalWaitlistCount = rows.reduce((sum, row) => sum + row.waitlistCount, 0);
  const under163Count = rows.reduce((sum, row) => sum + getActionableWaitlistCount(row), 0);
  const over163Count = Math.max(totalWaitlistCount - under163Count, 0);
  const oldestEntryDays = Math.max(0, ...rows.map((row) => row.waitlistOldestEntryDays ?? 0));
  const olderChildRows = [...rows]
    .map((row) => ({
      label: row.serviceName,
      value: row.waitlistTurning5ThisYearCount + row.waitlistAged5PlusCount,
      meta: `${row.waitlistTurning5ThisYearCount + row.waitlistAged5PlusCount}/${Math.max(getKnownWaitlistAgeCount(row), row.waitlistCount)}`,
    }))
    .filter((row) => row.value > 0)
    .sort((left, right) => right.value - left.value)
    .slice(0, 8);
  const thresholdSection = `
    <section class="waitlist-quality__section flex flex-col gap-8 card">
      ${renderWaitlistSectionHeader("Waitlist by Distribution Days", selectedCentreKey, selectedWindowKey, serviceSort, "threshold", false)}
      ${renderWaitlistChart("waitlist-threshold-chart", buildFallbackThresholdChartConfig(rows, showAllRows), "No waitlist rows stored.")}
    </section>
  `;
  const hierarchySection = `
    <section class="waitlist-quality__section flex flex-col gap-8 card">
      ${renderWaitlistSectionHeader("Waitlist Quality Hierarchy", selectedCentreKey, selectedWindowKey, serviceSort, "hierarchy", false)}
      ${renderWaitlistHierarchyTable(
        rows.map((row) => ({
          centre: row.serviceName,
          waitlist: row.waitlistCount,
          longRunningWaitCount: Math.max(row.waitlistCount - getActionableWaitlistCount(row), 0),
          oldestDays: row.waitlistOldestEntryDays ?? undefined,
        })),
        showAllRows,
      )}
    </section>
  `;
  const waitlistBody =
    waitlistSection === "threshold"
      ? thresholdSection
      : waitlistSection === "hierarchy"
        ? hierarchySection
        : `
          ${thresholdSection}
          ${hierarchySection}
          <section class="waitlist-quality__section flex flex-col gap-8 card">
            <h3 class="section-title">Waitlist Age Distribution</h3>
            ${renderWaitlistChart("waitlist-older-children-chart", buildSimpleChartConfig("doughnut", olderChildRows), "No older-child waitlist rows stored.")}
          </section>
          ${renderRecentDemandPanel(null, showAllRows)}
        `;

  if (rows.length === 0) {
    return `
      <div class="waitlist-quality grid gap-10 waitlist-quality--empty">
        <p>No stored waitlist analytics are available yet.</p>
      </div>
    `;
  }

  return `
    <div class="waitlist-quality grid gap-10${waitlistSection ? " waitlist-quality--section-focus" : ""}">
      <div class="waitlist-quality__stats grid gap-8">
        ${renderCompactStat("<163d/Total", `${under163Count}/${totalWaitlistCount}`, waitlistQualityStatInfo.under163, "start")}
        ${renderCompactStat("163+d/Total", `${over163Count}/${totalWaitlistCount}`, waitlistQualityStatInfo.over163, "start")}
        ${renderCompactStat("Starting date", "snapshot", waitlistQualityStatInfo.startingDate, "start")}
        ${renderCompactStat("Oldest", `${oldestEntryDays}d`, waitlistQualityStatInfo.oldest)}
        ${renderCompactStat("Median", "-", waitlistQualityStatInfo.median)}
      </div>
      <div class="waitlist-quality__grid grid gap-10">
        ${waitlistBody}
      </div>
    </div>
  `;
}

function resolveSelectedRow(
  snapshotSet: LatestSnapshotSet | null,
  selectedCentreKey: number | null | undefined,
  serviceSort: ServiceSort,
  selectedWindowKey: WindowKey,
) {
  if (!snapshotSet?.snapshots.length) {
    return null;
  }

  const sortedRows = sortAnalyticsRows(snapshotSet.snapshots, serviceSort, selectedWindowKey);

  if (selectedCentreKey == null) {
    return sortedRows[0];
  }

  return (
    sortedRows.find((row) => row.centreKey === selectedCentreKey) ??
    sortedRows[0]
  );
}

export function resolveDefaultAnalyticsCentreKey(
  snapshotSet: LatestSnapshotSet | null,
  selectedWindowKey: WindowKey,
  serviceSort?: string | null,
): number | null {
  if (!snapshotSet?.snapshots.length) {
    return null;
  }
  const sortedRows = sortAnalyticsRows(
    snapshotSet.snapshots,
    resolveServiceSort(serviceSort),
    selectedWindowKey,
  );
  return sortedRows[0]?.centreKey ?? null;
}

function buildQueryString(
  selectedCentreKey: number | null | undefined,
  selectedWindowKey: WindowKey,
  serviceSort: ServiceSort,
  focusPanelId?: string | null,
  googleAnalyticsRange?: GoogleAnalyticsRangeSelection,
  // Infocare Analytics' SLT filter.
  slt?: string | null,
) {
  const params = new URLSearchParams();

  if (selectedCentreKey != null) {
    params.set("centre", String(selectedCentreKey));
  }

  params.set("window", selectedWindowKey);

  if (serviceSort !== "critical") {
    params.set("sort", serviceSort);
  }

  if (slt) {
    params.set("slt", slt);
  }

  if (focusPanelId) {
    params.set("panel", focusPanelId);
  }

  if (googleAnalyticsRange) {
    if (googleAnalyticsRange.mode === "months") {
      params.set("gaRange", "months");
      params.set("gaFromMonth", String(googleAnalyticsRange.fromMonth));
      params.set("gaFromYear", String(googleAnalyticsRange.fromYear));
      params.set("gaToMonth", String(googleAnalyticsRange.toMonth));
      params.set("gaToYear", String(googleAnalyticsRange.toYear));
    }
  }

  return params.toString();
}

// The filter row at the top of the Infocare Analytics body (below the panel
// title, as in Enrolment Quality): window, sort, then the SLT filter.
function renderAnalyticsToolbar(
  selectedCentreKey: number | null | undefined,
  selectedWindowKey: WindowKey,
  serviceSort: ServiceSort,
  slt: string | null,
  sltOptions: readonly string[],
) {
  const selectedCentreValue = selectedCentreKey == null ? null : selectedCentreKey;
  const href = (windowKey: WindowKey, sort: ServiceSort) =>
    `/app?${escapeHtml(buildQueryString(selectedCentreValue, windowKey, sort, null, undefined, slt))}`;
  // Choosing an SLT drops the selected centre, so the first of that SLT's
  // centres is selected instead of one that is no longer listed.
  const sltLink = (name: string | null, label: string) =>
    `<a class="analytics-toolbar__window${(name ?? null) === slt ? " analytics-toolbar__window--active" : ""}" href="/app?${escapeHtml(buildQueryString(name ? null : selectedCentreValue, selectedWindowKey, serviceSort, null, undefined, name))}"${(name ?? null) === slt ? ' aria-current="true"' : ""}>${escapeHtml(label)}</a>`;
  const sltFilter = sltOptions.length
    ? `
    <div class="analytics-toolbar__actions flex flex-wrap gap-4 items-center" data-slt-filter>
      ${sltLink(null, "All SLT")}
      ${sltOptions.map((name) => sltLink(name, name)).join("")}
    </div>`
    : "";

  return `
    <div class="analytics-toolbar">
    <div class="analytics-toolbar__actions flex flex-wrap gap-4 items-center">
      <a
        class="analytics-toolbar__icon-action"
        href="/app?${buildQueryString(selectedCentreValue, "3M", "critical")}"
        aria-label="Reset analytics view"
        title="Reset analytics view"
      ><i class="bi bi-arrow-counterclockwise ui-icon" aria-hidden="true"></i></a>
      ${WINDOW_OPTIONS.map((option) => {
        const className =
          option.key === selectedWindowKey
            ? "analytics-toolbar__window analytics-toolbar__window--active"
            : "analytics-toolbar__window";

        return `<a class="${className}" href="${href(option.key, serviceSort)}">${option.label}</a>`;
      }).join("")}
      <a class="analytics-toolbar__window${serviceSort === "asc" ? " analytics-toolbar__window--active" : ""}" href="${href(selectedWindowKey, "asc")}" aria-label="Sort service A to Z">&uarr;</a>
      <a class="analytics-toolbar__window${serviceSort === "desc" ? " analytics-toolbar__window--active" : ""}" href="${href(selectedWindowKey, "desc")}" aria-label="Sort service Z to A">&darr;</a>
    </div>${sltFilter}
    </div>
  `;
}

function renderAnalyticsRefreshButton(
  selectedCentreKey: number | null | undefined,
  snapshotRefreshStatus: "idle" | "in-progress" | "ready" | "error",
) {
  const href = `/actions/refresh-snapshot?${buildQueryString(selectedCentreKey, "3M", "critical")}`;

  if (snapshotRefreshStatus === "in-progress") {
    return renderRefreshAction({ label: "Refreshing the Infocare analytics snapshot", attributes: `data-snapshot-refresh-button data-snapshot-refresh-status="in-progress" data-refresh-href="${escapeHtml(href)}"`, running: true });
  }

  const label =
    snapshotRefreshStatus === "ready"
      ? "Refresh dashboard with latest Infocare snapshot"
      : "Refresh the Infocare analytics snapshot";

  return renderRefreshAction({
    label,
    href,
    attributes: `data-snapshot-refresh-button data-snapshot-refresh-status="${snapshotRefreshStatus}"`,
    className: snapshotRefreshStatus === "ready" ? "panel-action-button--pulsate" : undefined,
  });
}

// The print icon that downloads a panel's PDF report (see report-pdf.ts).
function renderPdfPrintAction(href: string, label: string) {
  return renderPrintAction({ href, label });
}

function buildPanelActions(
  panelId: string,
  selectedCentreKey: number | null | undefined,
  selectedWindowKey: WindowKey,
  serviceSort: ServiceSort,
  focusPanelId?: string | null,
  googleAnalyticsRange?: GoogleAnalyticsRangeSelection,
  snapshotRefreshStatus: "idle" | "in-progress" | "ready" | "error" = "idle",
  // Panel-specific icon buttons rendered by the panel's own module.
  panelOwnActions = "",
  // Infocare Analytics' SLT filter, kept when its window is opened or closed.
  slt: string | null = null,
) {
  if (panelId === "chat") {
    return renderPrintAction({ label: "Print AI Chat", attributes: `data-print-mode="chat"` });
  }

  // A panel with its own PDF print button (Enrolment Quality, Infocare
  // Analytics, Waitlist Quality) shows that instead of the browser print.
  const hasPdfPrint = panelOwnActions.includes("action-print");
  const dashboardPrintAction =
    !focusPanelId && panelId === "analytics" && !hasPdfPrint
      ? renderPrintAction({ label: "Print console", attributes: `data-print-mode="dashboard"` })
      : "";
  const analyticsRefreshAction =
    panelId === "analytics"
      ? renderAnalyticsRefreshButton(selectedCentreKey, snapshotRefreshStatus)
      : "";
  const metaRefreshAction =
    panelId === "meta-ads"
      ? renderRefreshAction({ label: "Refresh Meta Ads data", href: `/actions/refresh-meta-ads?${buildQueryString(selectedCentreKey, selectedWindowKey, serviceSort)}` })
      : "";
  const googleAnalyticsRefreshAction =
    panelId === "google-analytics"
      ? renderRefreshAction({ label: "Refresh Google Analytics data", href: `/actions/refresh-google-analytics?${buildQueryString(selectedCentreKey, selectedWindowKey, serviceSort, null, googleAnalyticsRange)}` })
      : "";
  const fullscreenAction = `<button class="panel-action-button" type="button" data-fullscreen-toggle aria-label="Enter fullscreen" title="Enter fullscreen"><i class="bi bi-fullscreen ui-icon" aria-hidden="true"></i></button>`;
  const printAction = renderPrintAction({ label: "Print window", attributes: "data-print-page" });

  if (focusPanelId === panelId) {
    const windowPrintAction = hasPdfPrint ? "" : printAction;
    return `${analyticsRefreshAction}${metaRefreshAction}${googleAnalyticsRefreshAction}${panelOwnActions}${windowPrintAction}${fullscreenAction}<a class="panel-action-link" href="/app?${escapeHtml(buildQueryString(selectedCentreKey, selectedWindowKey, serviceSort, null, googleAnalyticsRange, slt))}"><i class="bi bi-arrow-left-short ui-icon" aria-hidden="true"></i><span>Return to dashboard</span></a>`;
  }

  const popupQuery = escapeHtml(buildQueryString(selectedCentreKey, selectedWindowKey, serviceSort, panelId, googleAnalyticsRange, slt));

  return `${dashboardPrintAction}${analyticsRefreshAction}${metaRefreshAction}${googleAnalyticsRefreshAction}${panelOwnActions}${fullscreenAction}<button class="panel-action-button" type="button" data-open-panel="${panelId}" data-panel-query="${popupQuery}" aria-label="Open window" title="Open window"><i class="bi bi-box-arrow-up-right ui-icon" aria-hidden="true"></i></button>`;
}

function formatDocumentTitleTimestamp(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, "0");

  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("-") + ` ${pad(date.getHours())}-${pad(date.getMinutes())}`;
}

function buildDocumentTitle(focusPanelId?: string | null) {
  const panelTitle = focusPanelId
    ? PANEL_DEFINITIONS.find((panel) => panel.id === focusPanelId)?.title
    : null;

  return panelTitle
    ? `Marketing Helper - ${panelTitle} - ${formatDocumentTitleTimestamp()}`
    : "Marketing Helper AI";
}

function buildWindowInsights(row: AnalyticsRow, history: CentreSnapshotHistoryEntry[], windowKey: WindowKey) {
  const label = formatWindowLabel(windowKey);
  const uniqueRunDates = [...new Set(history.map((entry) => entry.runDate.slice(0, 10)))];
  const observedSpanDays =
    uniqueRunDates.length >= 2
      ? calculateDayDifference(uniqueRunDates[0]!, uniqueRunDates[uniqueRunDates.length - 1]!)
      : 0;

  if (uniqueRunDates.length < 2 || observedSpanDays < 7) {
    return null;
  }

  const first = history[0].snapshot;
  const last = history[history.length - 1].snapshot;
  const waitlistDelta = last.waitlistCount - first.waitlistCount;
  const enrolmentDelta = last.enrolledCount - first.enrolledCount;
  const leavingDelta =
    getScopedReplacementPressure(last, windowKey) -
    getScopedReplacementPressure(first, windowKey);

  if (waitlistDelta > 0) {
    return `Across the last ${label}, demand has picked up, so this centre is worth watching more closely than it was earlier in the period.`;
  }

  if (waitlistDelta < 0) {
    return `Across the last ${label}, demand has eased back a little, which suggests recent pressure may be softening.`;
  }

  if (enrolmentDelta > 0 || leavingDelta > 0) {
    return `Across the last ${label}, the pattern looks fairly steady, although upcoming enrolment changes mean new openings should still be handled promptly.`;
  }

  return `Across the last ${label}, the centre has been fairly steady, which means the waitlist, enrolment level, and upcoming enrolment changes have not shifted enough to suggest demand is either building sharply or easing off.`;
}

function buildSeasonalityNarrative(history: CentreSnapshotHistoryEntry[]) {
  if (history.length < 6) {
    return null;
  }

  const monthMap = new Map<number, { totalPressure: number; count: number }>();

  for (const entry of history) {
    const runDate = new Date(entry.runDate);
    const month = runDate.getUTCMonth();
    const totalPressure =
      entry.snapshot.waitlistCount +
      entry.snapshot.replacementPressure +
      Math.max(entry.snapshot.licensedCapacity - entry.snapshot.enrolledCount, 0);
    const current = monthMap.get(month) ?? { totalPressure: 0, count: 0 };

    current.totalPressure += totalPressure;
    current.count += 1;
    monthMap.set(month, current);
  }

  if (monthMap.size < 3) {
    return null;
  }

  const topMonths = [...monthMap.entries()]
    .map(([month, value]) => ({
      month,
      averagePressure: value.totalPressure / value.count,
    }))
    .sort((left, right) => right.averagePressure - left.averagePressure)
    .slice(0, 3);

  const monthLabels = topMonths.map((entry) => formatMonthName(entry.month));

  return `Looking forward over the next 12 months, ${monthLabels.join(", ")} look like the strongest pressure months to watch based on the highest average historical mix of waitlist, turnover, and unfilled places. Treat that as directional rather than predictive.`;
}

function buildWaitlistGuidance(row: AnalyticsRow, windowKey: WindowKey) {
  const actionableWaitlistCount = getActionableWaitlistCount(row);
  const scopedReplacementPressure = getScopedReplacementPressure(row, windowKey);

  if (actionableWaitlistCount >= 60) {
    if ((row.waitlistOldestEntryDays ?? 0) >= 180) {
      return `The waitlist is unusually high, and some entries appear to have been sitting there for a long time, so the list may need a quality check as well as normal follow-up.`;
    }

    return `There is overwhelming demand here, so any realistic opening should be planned and followed up quickly.`;
  }

  if (actionableWaitlistCount >= 30) {
    return `This centre has strong waitlist demand, so upcoming spaces should be planned and followed up early.`;
  }

  if (actionableWaitlistCount >= 20) {
    return `This centre has a healthy waitlist and should stay in contact with those families.`;
  }

  if (actionableWaitlistCount >= 10) {
    if (isLargeHeadcountGap(row)) {
      return `There is meaningful interest here, but the queue is not especially deep yet and the centre may still have room for the right enrolments.`;
    }

    return `There is some real demand here, although it is not yet in the strongest waitlist range.`;
  }

  if (actionableWaitlistCount >= 4) {
    return `There is some waitlist activity here, but it is still modest rather than strong.`;
  }

  if (actionableWaitlistCount >= 1) {
    return `There is only light waitlist interest here at the moment.`;
  }

  if (scopedReplacementPressure > 0) {
    return `There are upcoming enrolment changes, but without a visible waitlist the focus should be on filling future spaces early.`;
  }

  return `There is no strong immediate demand signal here yet, so this centre is better treated as one to monitor than one to push urgently.`;
}

function buildWaitlistAgeQualityGuidance(row: AnalyticsRow) {
  const knownAgeCount = getKnownWaitlistAgeCount(row);
  const olderCount = row.waitlistTurning5ThisYearCount + row.waitlistAged5PlusCount;

  if (row.waitlistCount === 0) {
    return null;
  }

  if (knownAgeCount === 0) {
    return null;
  }

  const olderShare = olderCount / knownAgeCount;

  if (row.waitlistAged5PlusCount >= 5 || olderShare >= 0.5) {
    return `A large share of the visible waitlist is already 5 or turning 5 this year, so the raw queue may overstate true younger-child demand.`;
  }

  if (olderShare >= 0.3) {
    return `Part of this waitlist is made up of older children, so the queue should be read with some caution rather than treated as pure younger-family demand.`;
  }

  if (row.waitlistUnder5Count >= Math.max(5, olderCount + 3)) {
    return `The visible waitlist is weighted more toward younger children, which makes the demand signal more useful for future enrolment planning.`;
  }

  if (row.waitlistUnknownAgeCount > knownAgeCount) {
    return `There is some younger-child demand visible here, but a large part of the queue has no usable age data so the signal is incomplete.`;
  }

  return `The visible waitlist has a mixed age profile, so it should not be treated as a clean younger-child demand signal on its own.`;
}

const analyticsColumnInfo = {
  service: "Centre name from Infocare. Click a row to select that centre and update the AI summary panel.",
  enrolMax: "Enrolled headcount / licence capacity. Percentage is calculated as average booked children per day / licensed capacity, not FTE.",
  est: "Estimated open places based on bookings: licensed capacity minus average booked children per day. Treat as a planning signal, not guaranteed daily availability.",
  u2: "Under-2 enrolment against under-2 capacity. Capacity comes from Infocare licence data or a manual capacity override.",
  o2: "Over-2 enrolment against over-2 capacity. Format and interpretation match U2, but for children aged two or older.",
  waitlist: "Estimated actionable waitlist / total waitlist. The first number estimates entries in the short-to-typical wait range.",
  age5:
    "Currently enrolled children who are already five or older at the snapshot date. This is independent of Leaving, so the same child can also appear in Leaving. The AI summary uses deduplicated replacement pressure.",
  near5:
    "Enrolled children who will turn five inside the selected time window, such as the next 90 days when 3M is selected. This is independent of Leaving, so the same child can also appear in Leaving. The AI summary uses deduplicated replacement pressure.",
  leaving:
    "Enrolled children with a known future leaving date inside the selected time window. Past leaving dates are ignored. This is independent of Age 5+ and Near 5, so the same child can appear in both. The AI summary uses deduplicated replacement pressure.",
  note: "Opens the matching Meta Ads recommendation note field for this centre and window.",
  email: "Email action shown when the centre has an email address on its Info Sheet.",
} as const;

function renderAnalyticsHeaderLabel(label: string, info: string, placement: "start" | "end" = "end") {
  return `<span class="analytics-table__heading-label inline-flex items-center"><span>${escapeHtml(label)}</span>${renderInfoTooltip(info, `${label} column information`, placement)}</span>`;
}

function renderAnalyticsTable(
  snapshotSet: LatestSnapshotSet | null,
  selectedCentreKey: number | null | undefined,
  selectedWindowKey: WindowKey,
  serviceSort: ServiceSort,
  centreContacts: CentreContact[] = [],
  metaAdsDashboardData?: MetaAdsDashboardData | null,
  // The chosen SLT: only that SLT's centres are listed.
  slt: string | null = null,
) {
  const analyticsRows = filterBySlt(
    sortAnalyticsRows(snapshotSet?.snapshots ?? [], serviceSort, selectedWindowKey),
    (row) => row.serviceName,
    slt,
    centreContacts,
  );
  const selectedCentreValue = selectedCentreKey == null ? null : selectedCentreKey;
  const sortHref = (sort: ServiceSort) =>
    `/app?${escapeHtml(buildQueryString(selectedCentreValue, selectedWindowKey, sort, null, undefined, slt))}`;
  const criticalSortHref = sortHref("critical");
  const ascSortHref = sortHref("asc");
  const descSortHref = sortHref("desc");
  const coverage = getMetaCoverageByCentre(metaAdsDashboardData);
  const rows = analyticsRows
    .map(
      (row) => {
        const contact = matchCentreContact(row.serviceName, centreContacts);
        const recommendation = getMetaRecommendation(row, selectedWindowKey, coverage);
        const notificationId = createMetaNotificationId(row, selectedWindowKey, recommendation);
        const openPlaces = Math.max(row.licensedCapacity - row.enrolledCount, 0);
        const actionableWaitlist = getActionableWaitlistCount(row);
        const replacementPressure = getScopedReplacementPressure(row, selectedWindowKey);
        const centreCoverage = coverage.get(row.centreKey);
        const metaMessage = `${row.serviceName}: ${openPlaces} open, ${actionableWaitlist}/${row.waitlistCount} actionable waitlist, ${replacementPressure} pressure, ${centreCoverage?.activeCampaignCount ?? 0} active campaigns, ${formatMoney(centreCoverage?.spend30d ?? 0)} spend.`;
        const emailAction = contact?.email
          ? `<a class="analytics-table__email-action inline-flex items-center justify-center" ${renderMetaEmailActionAttributes(contact, row, notificationId)} href="${escapeHtml(buildMetaInitiateEmailHref(contact, row.serviceName))}" title="Email centre about a Facebook advert" aria-label="Email ${escapeHtml(row.serviceName)} about a Facebook advert"><i class="bi bi-envelope ui-icon" aria-hidden="true"></i></a>`
          : "";
        const noteAction = `<button type="button" class="analytics-table__note-action inline-flex items-center justify-center" data-analytics-meta-note data-notification-id="${escapeHtml(notificationId)}" data-centre-key="${row.centreKey}" data-window-key="${escapeHtml(selectedWindowKey)}" data-meta-history-heading="${escapeHtml(recommendation)}" data-meta-history-message="${escapeHtml(metaMessage)}" data-centre-name="${escapeHtml(row.serviceName)}" data-open-places="${openPlaces}" data-actionable-waitlist="${actionableWaitlist}" data-waitlist-count="${row.waitlistCount}" data-replacement-pressure="${replacementPressure}" data-active-campaign-count="${centreCoverage?.activeCampaignCount ?? 0}" data-spend-30d="${centreCoverage?.spend30d ?? 0}" title="Add Meta Ads note" aria-label="Add Meta Ads note for ${escapeHtml(row.serviceName)}"><i class="bi bi-journal-plus ui-icon" aria-hidden="true"></i></button>`;

        return `
        <tr class="${row.centreKey === selectedCentreKey ? "analytics-table__row--selected analytics-table__row--clickable" : "analytics-table__row--clickable"}" data-row-href="/app?${escapeHtml(buildQueryString(row.centreKey, selectedWindowKey, serviceSort, null, undefined, slt))}">
          <td class="analytics-table__service text-strong nowrap">
            <span title="${escapeHtml(row.serviceName)}">${escapeHtml(formatAnalyticsServiceDisplayName(row.serviceName))}</span>
          </td>
          <td class="analytics-table__numeric data-table__numeric">${formatEnrolmentCapacity(row)}</td>
          <td class="analytics-table__numeric data-table__numeric">${formatEstimatedPlaces(row)}</td>
          <td class="analytics-table__numeric data-table__numeric">${formatAgeBandCapacity(row.enrolledUnder2Count, row.licensedUnder2Capacity)}</td>
          <td class="analytics-table__numeric data-table__numeric">${formatAgeBandCapacity(row.enrolledOver2Count, row.licensedOver2Capacity)}</td>
          <td class="analytics-table__numeric data-table__numeric">${formatWaitlistCoverage(row)}</td>
          <td class="analytics-table__numeric data-table__numeric">${row.agedOutCount}</td>
          <td class="analytics-table__numeric data-table__numeric">${getScopedApproachingFiveCount(row, selectedWindowKey)}</td>
          <td class="analytics-table__numeric data-table__numeric">${getScopedKnownLeavingCount(row, selectedWindowKey)}</td>
          <td class="analytics-table__action">${noteAction}</td>
          <td class="analytics-table__action">${emailAction}</td>
        </tr>
      `;
      },
    )
    .join("");
  const body =
    rows ||
    `
      <tr>
        <td colspan="11" class="analytics-table__empty text-empty">No analytics snapshot rows are available yet.</td>
      </tr>
    `;

  return `
    <div class="analytics-table-shell grid gap-10">
      ${renderAnalyticsToolbar(selectedCentreKey, selectedWindowKey, serviceSort, slt, listSltNames(centreContacts))}
      <div class="analytics-table-wrap table-frame table-frame--scroll">
        <table class="analytics-table data-table">
          <thead>
            <tr>
              <th>
                <div class="analytics-table__service-header">
                  <span class="analytics-table__service-heading inline-flex items-center">
                    <a class="analytics-table__sort-link${serviceSort === "critical" ? " analytics-table__sort-link--active" : ""}" href="${criticalSortHref}">Service</a>
                    ${renderInfoTooltip(analyticsColumnInfo.service, "Service column information", "start")}
                  </span>
                  <span class="analytics-table__sort-arrows">
                    <a class="analytics-table__sort-link${serviceSort === "asc" ? " analytics-table__sort-link--active" : ""}" href="${ascSortHref}" aria-label="Sort service A to Z">↑</a>
                    <a class="analytics-table__sort-link${serviceSort === "desc" ? " analytics-table__sort-link--active" : ""}" href="${descSortHref}" aria-label="Sort service Z to A">↓</a>
                  </span>
                </div>
              </th>
              <th class="analytics-table__numeric data-table__numeric">${renderAnalyticsHeaderLabel("ENROL/MAX", analyticsColumnInfo.enrolMax, "start")}</th>
              <th class="analytics-table__numeric data-table__numeric">${renderAnalyticsHeaderLabel("EST", analyticsColumnInfo.est, "start")}</th>
              <th class="analytics-table__numeric data-table__numeric">${renderAnalyticsHeaderLabel("U2", analyticsColumnInfo.u2, "start")}</th>
              <th class="analytics-table__numeric data-table__numeric">${renderAnalyticsHeaderLabel("O2", analyticsColumnInfo.o2, "start")}</th>
              <th class="analytics-table__numeric data-table__numeric">${renderAnalyticsHeaderLabel("Waitlist", analyticsColumnInfo.waitlist)}</th>
              <th class="analytics-table__numeric data-table__numeric">${renderAnalyticsHeaderLabel("Age 5+", analyticsColumnInfo.age5)}</th>
              <th class="analytics-table__numeric data-table__numeric">${renderAnalyticsHeaderLabel("Near 5", analyticsColumnInfo.near5)}</th>
              <th class="analytics-table__numeric data-table__numeric">${renderAnalyticsHeaderLabel("Leaving", analyticsColumnInfo.leaving)}</th>
              <th class="analytics-table__action">${renderAnalyticsHeaderLabel("Note", analyticsColumnInfo.note)}</th>
              <th class="analytics-table__action">${renderAnalyticsHeaderLabel("Email", analyticsColumnInfo.email)}</th>
            </tr>
          </thead>
          <tbody>${body}</tbody>
        </table>
      </div>
    </div>
  `;
}

function renderCompactStats(snapshotSet: LatestSnapshotSet | null, selectedWindowKey: WindowKey) {
  const rowCount = snapshotSet?.snapshots.length ?? 0;
  const dualPathCount =
    snapshotSet?.snapshots.filter((snapshot) => snapshot.waitlistCount > 0 && snapshot.enrolledCount < snapshot.licensedCapacity).length ??
    0;

  return `
    <div class="compact-stats grid gap-8">
      <div class="compact-stats__item grid gap-6 card">
        <span class="compact-stats__label inline-flex items-center min-w-0 text-small text-ghost label-case">Rows</span>
        <span class="compact-stats__value text-strong">${rowCount}</span>
      </div>
      <div class="compact-stats__item grid gap-6 card">
        <span class="compact-stats__label inline-flex items-center min-w-0 text-small text-ghost label-case">Selected Window</span>
        <span class="compact-stats__value text-strong">${getWindowOption(selectedWindowKey).label}</span>
      </div>
      <div class="compact-stats__item grid gap-6 card">
        <span class="compact-stats__label inline-flex items-center min-w-0 text-small text-ghost label-case">Waitlist + Space</span>
        <span class="compact-stats__value text-strong">${dualPathCount}</span>
      </div>
    </div>
  `;
}

// One sentence from the Enrolment Quality panel, using the same figures and
// period as that panel: latest % full roll, its band, capacity and change.
const ROLL_BAND_WORDS = { good: "good", watch: "watch", low: "low" } as const;

export function buildRollGuidance(row: EnrolmentQualityRow | undefined, view: EnrolmentQualityView | null | undefined) {
  if (!row || !view || row.latestPercent == null || !row.latest) {
    return null;
  }

  const pct = (value: number) => `${Math.round(value)}%`;
  const band = rollBand(row.latestPercent);
  const capacity = row.currentCapacity
    ? `, of ${Math.round(row.currentCapacity.capacity)} ${row.currentCapacity.source === "operating" ? "operating" : "licensed"} places`
    : "";
  const shownChange = row.change == null ? null : Math.round(row.change);
  const change =
    shownChange == null || row.startPercent == null
      ? ""
      : row.direction === "steady"
        ? `; steady over ${view.windowKey} (${pct(row.startPercent)} at the start)`
        : `; ${shownChange > 0 ? "up" : "down"} ${Math.abs(shownChange)}% over ${view.windowKey} from ${pct(row.startPercent)}`;

  return `Roll: <strong>${pct(row.latestPercent)} full</strong> in ${formatMonthLabel(row.latest.month)}${row.latest.monthToDate ? " so far" : ""}${band ? ` (${ROLL_BAND_WORDS[band]})` : ""}${capacity}${change}.`;
}

// The chat's opening messages for one centre: the same as on /app, swapped in
// by /fragments/ai-chat when a centre is opened in another panel.
export function renderAiChatMessages(...args: Parameters<typeof renderSelectedCentreNarrative>) {
  return renderSelectedCentreNarrative(...args);
}

function renderSelectedCentreNarrative(
  snapshotSet: LatestSnapshotSet | null,
  selectedCentreKey: number | null | undefined,
  selectedWindowKey: WindowKey,
  centreHistory: CentreSnapshotHistoryEntry[],
  annualHistory: CentreSnapshotHistoryEntry[],
  latestMetaRecommendationNotesForCentre: MetaNotificationHistoryRow[] = [],
  serviceSort: ServiceSort = "critical",
  enrolmentQuality: EnrolmentQualityView | null = null,
  metaResponseSummary: MetaResponseSummary | null = null,
) {
  const selectedRow = resolveSelectedRow(snapshotSet, selectedCentreKey, serviceSort, selectedWindowKey);

  if (!selectedRow) {
    return `
      <div class="chat-message text-body">
        <span class="chat-message__role text-small text-ghost label-case">Beep Beep</span>
        <p>No snapshot row selected yet. Choose a centre from the analytics table to see a plain-language summary here.</p>
      </div>
    `;
  }

  const openingNarrative = normaliseGuidanceLead(buildOpeningNarrative(selectedRow, selectedWindowKey));
  const primaryGuidanceItems = [
    buildRollGuidance(
      enrolmentQuality?.rows.find((row) => row.centreKey === selectedRow.centreKey),
      enrolmentQuality,
    ),
    buildWaitlistGuidance(selectedRow, selectedWindowKey),
    buildWaitlistAgeQualityGuidance(selectedRow),
    buildWindowInsights(selectedRow, centreHistory, selectedWindowKey),
    buildSeasonalityNarrative(annualHistory),
    metaResponseSummary && metaResponseSummary.centreKey === selectedRow.centreKey
      ? escapeHtml(describeMetaResponse(metaResponseSummary, (text) => `\u0000${text}\u0001`))
          .replace("\u0000", "<strong>")
          .replace("\u0001", "</strong>")
      : null,
  ]
    .filter((item): item is string => Boolean(item))
    .filter((item) => !isGuidanceCoveredByLead(item, openingNarrative));
  const supportingGuidance = `Latest stored snapshot: <strong>${snapshotSet ? formatTimestamp(snapshotSet.createdAt) : "Pending"}</strong>`;

  return `
    <div class="chat-message text-body">
      <p class="chat-message__guidance-summary">${[openingNarrative, ...primaryGuidanceItems].join(" ")}</p>
      <p class="chat-message__guidance-support text-ghost text-small">${supportingGuidance}</p>
      ${renderLatestMetaRecommendationNotesForChat(latestMetaRecommendationNotesForCentre)}
    </div>
  `;
}

function renderLatestMetaRecommendationNotesForChat(notes: MetaNotificationHistoryRow[]) {
  if (notes.length === 0) {
    return "";
  }

  return `
    <div class="chat-message__meta-notes">
      <strong>Latest META Ads notes</strong>
      <ol>
        ${notes
          .slice(0, 3)
          .map(
            (note) => `
              <li>
                <span>${formatDateOnly(note.occurredAt)}</span>
                <p>${escapeHtml(note.message)}</p>
              </li>
            `,
          )
          .join("")}
      </ol>
    </div>
  `;
}

function renderAiChatPanel(
  snapshotSet: LatestSnapshotSet | null,
  selectedCentreKey: number | null | undefined,
  selectedWindowKey: WindowKey,
  centreHistory: CentreSnapshotHistoryEntry[],
  annualHistory: CentreSnapshotHistoryEntry[],
  latestMetaRecommendationNotesForCentre: MetaNotificationHistoryRow[] = [],
  serviceSort: ServiceSort = "critical",
  enrolmentQuality: EnrolmentQualityView | null = null,
  metaResponseSummary: MetaResponseSummary | null = null,
) {
  const resolvedSelectedCentreKey =
    selectedCentreKey ??
    resolveSelectedRow(snapshotSet, selectedCentreKey, serviceSort, selectedWindowKey)?.centreKey ??
    "";

  return `
    <div class="chat-shell grid gap-8" data-ai-chat data-centre-key="${escapeHtml(String(resolvedSelectedCentreKey))}" data-window-key="${escapeHtml(selectedWindowKey)}">
      <div class="chat-shell__messages">
        ${renderSelectedCentreNarrative(
          snapshotSet,
          selectedCentreKey,
          selectedWindowKey,
          centreHistory,
          annualHistory,
          latestMetaRecommendationNotesForCentre,
          serviceSort,
          enrolmentQuality,
          metaResponseSummary,
        )}
      </div>
      <div class="chat-shell__composer">
        <label class="chat-shell__prompt-label text-small text-ghost label-case" for="chat-prompt">Prompt</label>
        <textarea id="chat-prompt" class="chat-shell__prompt-input" data-prompt-tools="marketing" placeholder="Ask about centre demand, adverts, waitlist quality, or next actions."></textarea>
        <button class="chat-shell__send inline-flex items-center justify-center gap-6" type="button" data-ai-chat-send><i class="bi bi-send ui-icon" aria-hidden="true"></i><span>Send</span></button>
      </div>
    </div>
  `;
}

function renderAiChatScript() {
  return `
    <script>
      (() => {
        const shell = document.querySelector("[data-ai-chat]");

        if (!(shell instanceof HTMLElement)) {
          return;
        }

        ${renderChatSourcesFunction()}
        const messages = shell.querySelector(".chat-shell__messages");
        const promptInput = shell.querySelector("#chat-prompt");
        const sendButton = shell.querySelector("[data-ai-chat-send]");
        const chatHistory = [];
        const maxHistoryMessages = 8;
        const compactedHistory = [];
        const maxCompactedLines = 10;

        if (!(messages instanceof HTMLElement) || !(promptInput instanceof HTMLTextAreaElement) || !(sendButton instanceof HTMLButtonElement)) {
          return;
        }

        function appendMessage(role, text, state) {
          const message = document.createElement("div");
          const roleKey = role === "Beep Beep" ? "assistant" : role.toLowerCase();
          message.className = "chat-message text-body chat-message--" + roleKey;
          message.dataset.messageRole = roleKey;

          if (state) {
            message.dataset.messageState = state;
          }

          const roleLabel = document.createElement("span");
          roleLabel.className = "chat-message__role text-small text-ghost label-case";
          roleLabel.textContent = role;

          const body = document.createElement("p");
          body.className = "chat-message__body";
          body.textContent = text;

          message.append(roleLabel, body);
          messages.append(message);
          messages.scrollTop = messages.scrollHeight;

          return body;
        }

        function rememberTurn(prompt, answer) {
          chatHistory.push({ role: "user", content: prompt });
          chatHistory.push({ role: "assistant", content: answer });

          if (chatHistory.length > maxHistoryMessages) {
            const removed = chatHistory.splice(0, chatHistory.length - maxHistoryMessages);
            for (const message of removed) {
              const content = String(message.content || "").replace(/\\s+/g, " ").trim();
              if (content) {
                compactedHistory.push((message.role === "user" ? "User" : "Assistant") + ": " + (content.length > 260 ? content.slice(0, 257).trim() + "..." : content));
              }
            }

            if (compactedHistory.length > maxCompactedLines) {
              compactedHistory.splice(0, compactedHistory.length - maxCompactedLines);
            }
          }
        }

        function buildSubmittedHistory() {
          if (compactedHistory.length === 0) {
            return chatHistory;
          }

          return [
            {
              role: "user",
              content: "Earlier compact conversation memory:\\n" + compactedHistory.join("\\n"),
            },
            ...chatHistory,
          ];
        }

        function parseStreamEvent(rawEvent) {
          const lines = rawEvent.split("\\n");
          let event = "message";
          const dataLines = [];

          for (const line of lines) {
            if (line.startsWith("event:")) {
              event = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
              dataLines.push(line.slice(5).trimStart());
            }
          }

          return {
            event,
            data: dataLines.join("\\n"),
          };
        }

        async function readStreamingAnswer(response, bodyElement) {
          if (!response.body) {
            throw new Error("AI response stream was empty.");
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let answer = "";
          let hasStarted = false;
          let sources = [];

          while (true) {
            const result = await reader.read();

            if (result.done) {
              break;
            }

            buffer += decoder.decode(result.value, { stream: true });
            const events = buffer.split("\\n\\n");
            buffer = events.pop() || "";

            for (const rawEvent of events) {
              const parsed = parseStreamEvent(rawEvent);

              if (!parsed.data) {
                continue;
              }

              const payload = JSON.parse(parsed.data);

              if (parsed.event === "error") {
                throw new Error(payload.error || "AI request failed.");
              }

              if (parsed.event === "status" && !hasStarted) {
                bodyElement.textContent = payload.message;
              }

              if (parsed.event === "sources") {
                sources = payload.sources || [];
              }

              if (parsed.event === "chunk") {
                answer += payload.chunk || "";
                bodyElement.textContent = answer;
                bodyElement.closest(".chat-message")?.removeAttribute("data-message-state");
                messages.scrollTop = messages.scrollHeight;
                hasStarted = true;
              }
            }
          }

          if (hasStarted) renderChatSources(bodyElement, sources);
          return hasStarted ? answer.trim() : "";
        }

        async function sendPrompt() {
          const prompt = promptInput.value.trim();

          if (!prompt || sendButton.disabled) {
            return;
          }

          appendMessage("You", prompt);
          promptInput.value = "";
          promptInput.disabled = true;
          sendButton.disabled = true;
          const pendingBody = appendMessage("Beep Beep", "Thinking...", "pending");

          try {
            const response = await fetch("/api/ai/chat/stream", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                prompt,
                messages: buildSubmittedHistory(),
                centreKey: shell.dataset.centreKey || null,
                windowKey: shell.dataset.windowKey || null,
              }),
            });

            if (!response.ok) {
              const payload = await response.json().catch(() => ({}));
              throw new Error(payload.error || "AI request failed.");
            }

            const answer = await readStreamingAnswer(response, pendingBody) || "No answer returned.";
            pendingBody.textContent = answer;
            pendingBody.closest(".chat-message")?.removeAttribute("data-message-state");
            rememberTurn(prompt, answer);
          } catch (error) {
            pendingBody.textContent = error instanceof Error ? error.message : "AI request failed.";
            pendingBody.closest(".chat-message")?.setAttribute("data-message-state", "error");
          } finally {
            promptInput.disabled = false;
            sendButton.disabled = false;
            promptInput.focus();
          }
        }

        sendButton.addEventListener("click", () => {
          void sendPrompt();
        });

        promptInput.addEventListener("keydown", (event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            void sendPrompt();
          }
        });

        // Opening a centre in another panel (Enrolment Quality) switches the
        // chat to that kindergarten: its summary and notes, and a fresh chat.
        document.addEventListener("centre-selected", async (event) => {
          const centreKey = String(event.detail?.centreKey ?? "");

          if (!centreKey || centreKey === shell.dataset.centreKey) {
            return;
          }

          const params = new URLSearchParams({ centre: centreKey, window: shell.dataset.windowKey || "" });
          const sort = new URL(window.location.href).searchParams.get("sort");

          if (sort) {
            params.set("sort", sort);
          }

          try {
            const response = await fetch("/fragments/ai-chat?" + params.toString(), { headers: { accept: "text/html" } });

            if (!response.ok) {
              throw new Error("Could not load the chat for this centre.");
            }

            messages.innerHTML = await response.text();
            shell.dataset.centreKey = centreKey;
            chatHistory.length = 0;
            compactedHistory.length = 0;
            messages.scrollTop = 0;

            const url = new URL(window.location.href);
            url.searchParams.set("centre", centreKey);
            window.history.replaceState(null, "", url.toString());

            for (const row of document.querySelectorAll("tr[data-row-href]")) {
              const rowCentre = new URL(row.getAttribute("data-row-href") || "", window.location.origin).searchParams.get("centre");
              row.classList.toggle("analytics-table__row--selected", rowCentre === centreKey);
            }
          } catch (error) {
            appendMessage("Beep Beep", error instanceof Error ? error.message : "Could not load the chat for this centre.", "error");
          }
        });
      })();
    </script>
  `;
}

function getMetaCoverageByCentre(metaAdsDashboardData?: MetaAdsDashboardData | null) {
  return new Map((metaAdsDashboardData?.centreCoverage ?? []).map((row) => [row.centreKey, row]));
}

function getMetaRecommendation(
  row: AnalyticsRow,
  selectedWindowKey: WindowKey,
  coverage: ReturnType<typeof getMetaCoverageByCentre>,
) {
  const centreCoverage = coverage.get(row.centreKey);
  const openPlaces = Math.max(row.licensedCapacity - row.enrolledCount, 0);
  const actionableWaitlist = getActionableWaitlistCount(row);
  const replacementPressure = getScopedReplacementPressure(row, selectedWindowKey);
  const activeCampaignCount = centreCoverage?.activeCampaignCount ?? 0;
  const spend30d = centreCoverage?.spend30d ?? 0;

  if (openPlaces >= 5 && actionableWaitlist <= 3 && activeCampaignCount === 0) {
    return "Needs ads";
  }

  if (openPlaces >= 5 && activeCampaignCount > 0 && spend30d > 0) {
    return "Ads active, monitor";
  }

  if (row.waitlistCount >= openPlaces + replacementPressure && activeCampaignCount > 0 && spend30d > 0) {
    return "Review spend";
  }

  if (replacementPressure >= 3 && activeCampaignCount === 0) {
    return "Prepare campaign";
  }

  return activeCampaignCount > 0 ? "Covered by ads" : "Watch";
}

function renderMetaCoverageRows(
  snapshotSet: LatestSnapshotSet | null,
  metaAdsDashboardData?: MetaAdsDashboardData | null,
) {
  const deliverySortRank = new Map([
    ["Active", 0],
    ["Learning", 1],
    ["Learning Limited", 2],
    ["Completed", 3],
    ["Not Delivering", 4],
  ]);
  const centreNames = new Map((snapshotSet?.snapshots ?? []).map((row) => [row.centreKey, row.serviceName]));
  const getDisplayCentreName = (row: MetaAdsDashboardData["currentAds"][number]) =>
    row.centreKey == null
      ? row.adSetName !== "-"
        ? row.adSetName
        : row.campaignName !== "-"
          ? row.campaignName
          : row.adName
      : (centreNames.get(row.centreKey) ?? `Centre ${row.centreKey}`);
  const rows = (metaAdsDashboardData?.currentAds ?? [])
    .filter((row) => deliverySortRank.has(row.status))
    .sort((left, right) => {
      const deliverySort = (deliverySortRank.get(left.status) ?? 999) - (deliverySortRank.get(right.status) ?? 999);

      if (deliverySort !== 0) {
        return deliverySort;
      }

      const leftCentre = getDisplayCentreName(left);
      const rightCentre = getDisplayCentreName(right);
      const centreSort = leftCentre.localeCompare(rightCentre);

      if (centreSort !== 0) {
        return centreSort;
      }

      return left.adName.localeCompare(right.adName);
    });

  if ((snapshotSet?.snapshots ?? []).length === 0) {
    return `
      <tr>
        <td colspan="9" class="meta-ads-table__empty text-ghost">Refresh Infocare analytics before comparing centre demand with Meta advertising coverage.</td>
      </tr>
    `;
  }

  if (rows.length === 0) {
    return `
      <tr>
        <td colspan="9" class="meta-ads-table__empty text-ghost">No matched adverts found for the selected period and Meta delivery states.</td>
      </tr>
    `;
  }

  return rows
    .map(
      (row) => {
        const rowClass =
          isBeforeToday(row.endsAt) || row.status === "Rejected" ? ` class="meta-ads-table__ended-row"` : "";

        return `
        <tr${rowClass}>
          <td>${escapeHtml(getDisplayCentreName(row))}</td>
          <td>${escapeHtml(`${row.adName}${row.advertType ? ` - ${row.advertType}` : ""}`)}</td>
          <td>${escapeHtml(row.status)}</td>
          <td>${row.resultCount == null ? "-" : `${formatInteger(row.resultCount)} ${escapeHtml(row.resultLabel)}`}</td>
          <td class="meta-ads-table__numeric data-table__numeric">${formatInteger(row.impressions)}</td>
          <td class="meta-ads-table__numeric data-table__numeric">${formatMoney(row.spend)}</td>
          <td class="meta-ads-table__numeric data-table__numeric">${formatMoney(row.cpr)}</td>
          <td class="meta-ads-table__numeric data-table__numeric">${formatMoney(row.budget)}</td>
          <td>${formatDateOnly(row.endsAt)}</td>
        </tr>
      `;
      },
    )
    .join("");
}

function renderMetaConfigEmptyState(metaConfigStatus?: MetaConfigStatus | null) {
  if (!metaConfigStatus || metaConfigStatus.isConfigured) {
    return "";
  }

  return `
    <div class="meta-ads-config-state flex items-center justify-between gap-12 card card--inset">
      <strong>Meta Ads refresh is not configured.</strong>
      <span>Server-side Meta Ads credentials are required before data can be pulled.</span>
    </div>
  `;
}

function renderMetaDeliveryNotices(metaAdsDashboardData?: MetaAdsDashboardData | null) {
  const notDeliveringCount = metaAdsDashboardData?.notDeliveringCampaignCount ?? 0;
  const rejectedCount = metaAdsDashboardData?.rejectedCampaignCount ?? 0;

  if (notDeliveringCount === 0 && rejectedCount === 0) {
    return "";
  }

  const notices = [
    notDeliveringCount > 0
      ? `<li><strong>${notDeliveringCount} Not Delivering</strong><span>Something is blocking spend.</span></li>`
      : "",
    rejectedCount > 0 ? `<li><strong>${rejectedCount} Rejected</strong><span>Policy issue.</span></li>` : "",
  ].join("");

  return `<ul class="meta-ads-delivery-notices grid gap-8">${notices}</ul>`;
}

function renderMetaRecommendations(
  snapshotSet: LatestSnapshotSet | null,
  selectedWindowKey: WindowKey,
  metaAdsDashboardData?: MetaAdsDashboardData | null,
  metaRecommendationNotifications: MetaRecommendationNotificationView[] = [],
  metaRecommendationNotes: MetaRecommendationNoteView[] = [],
  centreContacts: CentreContact[] = [],
) {
  const rows = snapshotSet?.snapshots ?? [];
  const coverage = getMetaCoverageByCentre(metaAdsDashboardData);
  const notesByNotificationId = groupMetaRecommendationNotes(metaRecommendationNotes);
  const dismissedNotificationIds = getDismissedMetaNotificationIds(metaRecommendationNotifications);
  const recommendations = rows
    .map((row) => {
      const centreCoverage = coverage.get(row.centreKey);
      const openPlaces = Math.max(row.licensedCapacity - row.enrolledCount, 0);
      const actionableWaitlist = getActionableWaitlistCount(row);
      const replacementPressure = getScopedReplacementPressure(row, selectedWindowKey);
      const recommendation = getMetaRecommendation(row, selectedWindowKey, coverage);
      const priority =
        recommendation === "Needs ads" || recommendation === "Prepare campaign"
          ? 3
          : recommendation === "Ads active, monitor" || recommendation === "Review spend"
            ? 2
            : 1;

      return {
        row,
        centreCoverage,
        openPlaces,
        actionableWaitlist,
        replacementPressure,
        recommendation,
        priority,
        notificationId: createMetaNotificationId(row, selectedWindowKey, recommendation),
      };
    })
    .filter((entry) => entry.priority > 1)
    .filter((entry) => !dismissedNotificationIds.has(entry.notificationId))
    .sort((left, right) => {
      if (right.priority !== left.priority) {
        return right.priority - left.priority;
      }

      return right.openPlaces + right.replacementPressure - (left.openPlaces + left.replacementPressure);
    });

  if (recommendations.length === 0) {
    return `
      <p class="meta-ads-empty text-ghost" data-meta-recommendations-empty>No urgent campaign changes found from the current Infocare demand and matched Meta coverage.</p>
      <ul class="meta-ads-recommendations grid gap-8" data-meta-recommendations-list></ul>
    `;
  }

  return `
    <p class="meta-ads-empty text-ghost" data-meta-recommendations-empty hidden>No urgent campaign changes found from the current Infocare demand and matched Meta coverage.</p>
    <ul class="meta-ads-recommendations grid gap-8" data-meta-recommendations-list>
      ${recommendations
        .map((entry) => {
          const notes = notesByNotificationId.get(entry.notificationId) ?? [];
          const contact = matchCentreContact(entry.row.serviceName, centreContacts);

          return `
            <li class="meta-ads-notification" data-meta-notification-id="${escapeHtml(entry.notificationId)}">
              <div class="meta-ads-notification__content grid gap-4 min-w-0">
                <div class="meta-ads-notification__title flex items-center justify-between gap-8">
                  <strong>${escapeHtml(entry.recommendation)}</strong>
                  <div class="meta-ads-notification__title-actions inline-flex items-center gap-6">
                    ${
                      contact?.email
                        ? `<a class="meta-ads-notification__email inline-flex items-center justify-center" ${renderMetaEmailActionAttributes(contact, entry.row, entry.notificationId)} href="${escapeHtml(buildMetaInitiateEmailHref(contact, entry.row.serviceName))}" title="Email centre about a Facebook advert" aria-label="Email ${escapeHtml(entry.row.serviceName)} about a Facebook advert"><i class="bi bi-envelope ui-icon" aria-hidden="true"></i></a>`
                        : ""
                    }
                    <button type="button" data-meta-notification-dismiss title="Dismiss notification" aria-label="Dismiss notification">
                      <i class="bi bi-x-lg ui-icon" aria-hidden="true"></i>
                    </button>
                  </div>
                </div>
                <span>${escapeHtml(entry.row.serviceName)}: ${entry.openPlaces} open, ${entry.actionableWaitlist}/${entry.row.waitlistCount} actionable waitlist, ${entry.replacementPressure} pressure, ${entry.centreCoverage?.activeCampaignCount ?? 0} active campaigns, ${formatMoney(entry.centreCoverage?.spend30d ?? 0)} spend.</span>
              </div>
              <div class="meta-ads-notification__actions grid gap-8 min-w-0">
                <div class="meta-ads-notification__controls grid gap-8 min-w-0">
                  <textarea data-meta-note-text placeholder="Add a note" aria-label="Add a note" rows="1"></textarea>
                  <button type="button" data-meta-note-add title="Add note" aria-label="Add note">
                    <i class="bi bi-plus-lg ui-icon" aria-hidden="true"></i>
                  </button>
                </div>
                <ol class="meta-ads-notification__notes grid gap-4" data-meta-notes>${notes.map(renderMetaRecommendationNote).join("")}</ol>
              </div>
            </li>
          `;
        })
        .join("")}
    </ul>
  `;
}

function renderNotesPanel(notes: MetaRecommendationNoteView[]) {
  return `
    <div class="notes-panel">
      <div class="meta-ads-table-wrap table-frame">
        <table class="meta-ads-table data-table meta-ads-table--latest-notes">
        <thead>
          <tr>
            <th>Timestamp</th>
            <th>Centre</th>
            <th>Recommendation</th>
            <th>Note</th>
            <th class="meta-ads-table__actions nowrap">Edit</th>
          </tr>
        </thead>
        <tbody data-latest-meta-notes-body>
          ${
            notes.length === 0
              ? `<tr><td colspan="5" class="meta-ads-table__empty text-ghost">No notes have been recorded yet.</td></tr>`
              : notes
                .map(
                  (note) => `
                <tr data-latest-meta-note-row data-meta-note-id="${note.id}">
                  <td data-latest-meta-note-timestamp>${formatTimestamp(note.submittedAt)}</td>
                  <td>${escapeHtml(note.centreName || "-")}</td>
                  <td>${escapeHtml(note.heading || "-")}</td>
                  <td class="meta-ads-latest-notes__text">
                    <p data-latest-meta-note-text>${escapeHtml(note.text)}</p>
                    <textarea data-latest-meta-note-input rows="3" hidden>${escapeHtml(note.text)}</textarea>
                    <span data-latest-meta-note-status role="status"></span>
                  </td>
                  <td class="meta-ads-table__actions nowrap">
                    <button type="button" data-latest-meta-note-edit title="Edit note" aria-label="Edit note">
                      <i class="bi bi-pencil ui-icon" aria-hidden="true"></i>
                    </button>
                    <button type="button" data-latest-meta-note-save title="Save note" aria-label="Save note" hidden>
                      <i class="bi bi-check-lg ui-icon" aria-hidden="true"></i>
                    </button>
                    <button type="button" data-latest-meta-note-cancel title="Cancel edit" aria-label="Cancel edit" hidden>
                      <i class="bi bi-x-lg ui-icon" aria-hidden="true"></i>
                    </button>
                  </td>
                </tr>
              `,
                )
                .join("")
          }
        </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderMetaNotificationHistory(
  notificationCount: number,
) {
  return `
    <div class="meta-ads-history grid gap-8" data-meta-history data-page-size="25">
      <div class="meta-ads-history__toolbar flex justify-end gap-8">
        <select data-meta-history-centre-filter aria-label="Filter notification history by centre">
          <option value="">All centres</option>
        </select>
        <select data-meta-history-kind-filter aria-label="Filter notification history by type">
          <option value="">All types</option>
          <option value="Notification">Notification</option>
          <option value="Note">Note</option>
        </select>
      </div>
      <div class="meta-ads-table-wrap table-frame">
        <table class="meta-ads-table data-table meta-ads-table--history">
          <thead>
            <tr>
              <th>Centre</th>
              <th>Type</th>
              <th>Heading</th>
              <th>Message</th>
              <th>Status</th>
              <th class="meta-ads-table__numeric data-table__numeric">Open</th>
              <th class="meta-ads-table__numeric data-table__numeric">Waitlist</th>
              <th class="meta-ads-table__numeric data-table__numeric">Pressure</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody data-meta-history-body>
            <tr>
              <td colspan="9" class="meta-ads-table__empty text-ghost" data-meta-history-loading>Loading notification history...</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="meta-ads-history__pagination flex items-center justify-end gap-8 text-ghost" data-meta-history-pagination></div>
      <p class="meta-ads-empty text-ghost" data-meta-history-empty${notificationCount > 0 ? " hidden" : ""}>No recommendation notifications have been recorded yet.</p>
    </div>
  `;
}

export function renderMetaNotificationHistoryRows(rows: MetaNotificationHistoryRow[]) {
  if (rows.length === 0) {
    return `<tr><td colspan="9" class="meta-ads-table__empty text-ghost">No history rows found.</td></tr>`;
  }

  return rows
    .map(
      (row) => `
        <tr data-meta-history-row data-centre-key="${row.centreKey}" data-notification-id="${escapeHtml(row.notificationId)}" data-meta-history-kind="${escapeHtml(row.kind)}" data-meta-history-heading="${escapeHtml(row.heading)}" data-meta-history-message="${escapeHtml(row.message)}">
          <td>${escapeHtml(row.centreName)}</td>
          <td>${row.kind}</td>
          <td>${escapeHtml(row.heading)}</td>
          <td class="meta-ads-history__message">${escapeHtml(row.message)}</td>
          <td data-meta-history-status>${row.status}</td>
          <td class="meta-ads-table__numeric data-table__numeric">${row.openPlaces}</td>
          <td class="meta-ads-table__numeric data-table__numeric">${row.waitlist}</td>
          <td class="meta-ads-table__numeric data-table__numeric">${row.pressure}</td>
          <td>${formatTimestamp(row.occurredAt)}</td>
        </tr>
      `,
    )
    .join("");
}

export function renderMetaNotificationHistoryPagination(pageData: MetaNotificationHistoryPage) {
  if (pageData.totalRows === 0) {
    return "";
  }

  const previousDisabled = pageData.page <= 1 ? " disabled" : "";
  const nextDisabled = pageData.page >= pageData.totalPages ? " disabled" : "";
  const firstRow = (pageData.page - 1) * pageData.pageSize + 1;
  const lastRow = Math.min(pageData.page * pageData.pageSize, pageData.totalRows);

  return `
    <span>${firstRow}-${lastRow} of ${pageData.totalRows}</span>
    <button type="button" data-meta-history-page="${pageData.page - 1}" aria-label="Previous notification history page" title="Previous page"${previousDisabled}>
      <i class="bi bi-chevron-left ui-icon" aria-hidden="true"></i>
    </button>
    <button type="button" data-meta-history-page="${pageData.page + 1}" aria-label="Next notification history page" title="Next page"${nextDisabled}>
      <i class="bi bi-chevron-right ui-icon" aria-hidden="true"></i>
    </button>
  `;
}

export function renderMetaRecommendationNotePopup(input: {
  notificationId: string;
  centreName: string;
  heading: string;
  message: string;
  notes: MetaRecommendationNoteView[];
  notification?: {
    notificationId: string;
    centreKey: number;
    centreName: string;
    windowKey: string;
    recommendation: string;
    message: string;
    priority: number;
    openPlaces: number;
    actionableWaitlist: number;
    waitlistCount: number;
    replacementPressure: number;
    activeCampaignCount: number;
    spend30d: number;
  } | null;
}) {
  const context = {
    notificationId: input.notificationId,
    notification: input.notification ?? null,
  };
  const noteItems =
    input.notes.length === 0
      ? `<li class="meta-note-popup__empty text-empty" data-popup-empty>No notes recorded for this recommendation yet.</li>`
      : input.notes
          .map(
            (note) => `
              <li data-popup-note-id="${note.id}">
                <span>${formatTimestamp(note.submittedAt)}</span>
                <p>${escapeHtml(note.text)}</p>
              </li>
            `,
          )
          .join("");

  return `<!doctype html>
  <html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(input.centreName ? `Add Note - ${input.centreName}` : "Add Meta Ads Note")}</title>
    <link rel="stylesheet" href="/vendor/bootstrap-icons.css" />
    <link rel="stylesheet" href="/app.css" />
    <link rel="stylesheet" href="/themes.css" />
    ${THEME_HEAD_SCRIPT}
  </head>
  <body class="meta-note-popup-page">
    <main class="meta-note-popup" data-notification-id="${escapeHtml(input.notificationId)}">
      <header class="meta-note-popup__header grid gap-10">
        <h1>${escapeHtml(input.centreName || input.heading || "Recommendation")}</h1>
      </header>
      <form class="meta-note-popup__form grid gap-10" data-popup-note-form>
        <label for="meta-note-popup-text">Add note</label>
        <textarea id="meta-note-popup-text" data-popup-note-text rows="5" autofocus></textarea>
        <div class="meta-note-popup__actions flex justify-end gap-8">
          <button type="button" data-popup-close>Close</button>
          <button type="submit">Save note</button>
        </div>
        <p class="meta-note-popup__status" data-popup-status role="status"></p>
      </form>
      <section class="meta-note-popup__reference grid gap-10" aria-labelledby="meta-note-popup-reference-title">
        <h2 id="meta-note-popup-reference-title">Latest notes</h2>
        <ol data-popup-notes>${noteItems}</ol>
      </section>
    </main>
    <script>
      (() => {
        const context = ${serializeJsonForScript(context)};
        const form = document.querySelector("[data-popup-note-form]");
        const textarea = document.querySelector("[data-popup-note-text]");
        const status = document.querySelector("[data-popup-status]");
        const notes = document.querySelector("[data-popup-notes]");
        const closeButton = document.querySelector("[data-popup-close]");

        function setStatus(message) {
          if (status instanceof HTMLElement) {
            status.textContent = message;
          }
        }

        function formatNoteDate(value) {
          const date = new Date(value);

          if (Number.isNaN(date.getTime())) {
            return "";
          }

          return date.toLocaleString("en-NZ", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
          });
        }

        function prependNote(note) {
          if (!(notes instanceof HTMLOListElement)) {
            return;
          }

          notes.querySelector("[data-popup-empty]")?.remove();

          const item = document.createElement("li");
          const timestamp = document.createElement("span");
          const text = document.createElement("p");

          item.setAttribute("data-popup-note-id", String(note.id));
          timestamp.textContent = formatNoteDate(note.submittedAt);
          text.textContent = String(note.text || "");
          item.append(timestamp, text);
          notes.prepend(item);

          while (notes.querySelectorAll("[data-popup-note-id]").length > 3) {
            notes.querySelector("[data-popup-note-id]:last-child")?.remove();
          }
        }

        closeButton?.addEventListener("click", () => {
          window.close();
        });

        form?.addEventListener("submit", async (event) => {
          event.preventDefault();

          if (!(textarea instanceof HTMLTextAreaElement)) {
            return;
          }

          const text = textarea.value.trim();

          if (!text) {
            textarea.focus();
            return;
          }

          setStatus("Saving...");

          const response = await fetch("/api/meta-recommendation-notes", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ notificationId: context.notificationId, text, notification: context.notification }),
          });

          if (!response.ok) {
            setStatus("Note could not be saved.");
            return;
          }

          const payload = await response.json();

          if (payload.note) {
            prependNote(payload.note);
            localStorage.setItem(
              "marketing-helper-ai.meta-note-saved",
              JSON.stringify({ note: payload.note, savedAt: Date.now() }),
            );
          }

          textarea.value = "";
          setStatus("Saved.");
          textarea.focus();
        });
      })();
    </script>
  </body>
  </html>`;
}

function renderMetaAdsPanel(
  snapshotSet: LatestSnapshotSet | null,
  selectedWindowKey: WindowKey,
  metaConfigStatus?: MetaConfigStatus | null,
  metaAdsDashboardData?: MetaAdsDashboardData | null,
  metaRecommendationNotifications: MetaRecommendationNotificationView[] = [],
  metaRecommendationNotificationCount = metaRecommendationNotifications.length,
  metaRecommendationNotes: MetaRecommendationNoteView[] = [],
  centreContacts: CentreContact[] = [],
) {
  return `
    <div class="meta-ads-panel grid gap-10 text-small">
      <div class="meta-ads-summary grid gap-8">
        <div class="meta-ads-summary__item card stat-tile">
          <span>Active</span>
          <strong>${metaAdsDashboardData?.activeHealthyCampaignCount ?? 0}</strong>
          <small>Healthy</small>
        </div>
        <div class="meta-ads-summary__item card stat-tile">
          <span>Learning</span>
          <strong>${metaAdsDashboardData?.learningCampaignCount ?? 0}</strong>
          <small>Normal optimisation period</small>
        </div>
        <div class="meta-ads-summary__item card stat-tile">
          <span>Learning Limited</span>
          <strong>${metaAdsDashboardData?.learningLimitedCampaignCount ?? 0}</strong>
          <small>Usually a problem</small>
        </div>
        <div class="meta-ads-summary__item card stat-tile">
          <span>Completed</span>
          <strong>${metaAdsDashboardData?.completedCampaignCount ?? 0}</strong>
          <small>Ended adverts</small>
        </div>
        <div class="meta-ads-summary__item card stat-tile">
          <span>Not Delivering</span>
          <strong>${metaAdsDashboardData?.notDeliveringCampaignCount ?? 0}</strong>
          <small>Something is blocking spend</small>
        </div>
        <div class="meta-ads-summary__item card stat-tile">
          <span>Rejected</span>
          <strong>${metaAdsDashboardData?.rejectedCampaignCount ?? 0}</strong>
          <small>Policy issue</small>
        </div>
        <div class="meta-ads-summary__item card stat-tile">
          <span>Amount spent</span>
          <strong>${formatMoney(metaAdsDashboardData?.totalSpend30d ?? 0)}</strong>
          <small>${escapeHtml(formatWindowPeriodLabel(selectedWindowKey))}</small>
        </div>
      </div>

      ${renderMetaConfigEmptyState(metaConfigStatus)}

      <section class="meta-ads-section flex flex-col gap-8 card meta-ads-section--wide meta-ads-section--recent">
        <div class="meta-ads-section__header section-header">
          <h3 class="section-title">Ads In Period</h3>
          <span>${metaAdsDashboardData?.latestPullAt ? `last Meta pull ${formatTimestamp(metaAdsDashboardData.latestPullAt)}` : "no pull yet"}</span>
        </div>
        <div class="meta-ads-table-wrap table-frame">
          <table class="meta-ads-table data-table">
            <thead>
              <tr>
                <th>Centre</th>
                <th>Advert</th>
                <th>Delivery</th>
                <th>Results</th>
                <th class="meta-ads-table__numeric data-table__numeric">Impressions</th>
                <th class="meta-ads-table__numeric data-table__numeric">Amount spent</th>
                <th class="meta-ads-table__numeric data-table__numeric" title="Cost per result">CPR</th>
                <th class="meta-ads-table__numeric data-table__numeric">Budget</th>
                <th>Ends</th>
              </tr>
            </thead>
            <tbody>${renderMetaCoverageRows(snapshotSet, metaAdsDashboardData)}</tbody>
          </table>
        </div>
      </section>

      <section class="meta-ads-section flex flex-col gap-8 card meta-ads-section--wide meta-ads-section--recommendations">
        <div class="meta-ads-section__header section-header">
          <h3 class="section-title">Recommendations</h3>
          <span>${metaAdsDashboardData?.unmatchedCampaignCount ?? 0} unmatched campaigns</span>
        </div>
        ${renderMetaRecommendations(snapshotSet, selectedWindowKey, metaAdsDashboardData, metaRecommendationNotifications, metaRecommendationNotes, centreContacts)}
      </section>

      <section class="meta-ads-section flex flex-col gap-8 card meta-ads-section--wide">
        <div class="meta-ads-section__header section-header">
          <h3 class="section-title">Notification History</h3>
          <span>${metaRecommendationNotificationCount} stored</span>
        </div>
        ${renderMetaNotificationHistory(metaRecommendationNotificationCount)}
      </section>
    </div>
  `;
}

function formatDecimalPercent(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) {
    return "-";
  }

  return `${Number((value * 100).toFixed(1))}%`;
}

function formatDurationSeconds(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) {
    return "-";
  }

  const minutes = Math.floor(value / 60);
  const seconds = Math.round(value % 60);

  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

function normalizePageMatchText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/kindergarten|centre|center|early|childhood|learning|the|and/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getCentrePageMatchTokens(serviceName: string) {
  return normalizePageMatchText(serviceName)
    .split(" ")
    .filter((token) => token.length >= 4);
}

function getMetaAdPageMatchTokens(ad: MetaAdsDashboardData["currentAds"][number]) {
  return normalizePageMatchText(`${ad.adSetName} ${ad.adName} ${ad.campaignName}`)
    .split(" ")
    .filter((token) => token.length >= 4)
    .filter((token) => !["advert", "campaign", "kindergarten", "enrolment", "enrolments", "april"].includes(token));
}

function getMetaAdDisplayName(ad: MetaAdsDashboardData["currentAds"][number]) {
  return ad.adSetName !== "-"
    ? ad.adSetName
    : ad.campaignName !== "-"
      ? ad.campaignName
      : ad.adName;
}

function renderGoogleAnalyticsPageRows(pages: GoogleAnalyticsPageSnapshotView[], limit = 12) {
  const visiblePages = pages.slice(0, limit);
  const maxViews = Math.max(...visiblePages.map((page) => page.screenPageViews ?? 0), 1);

  if (visiblePages.length === 0) {
    return `<tr><td colspan="5" class="google-analytics-table__empty text-ghost">No page data stored yet.</td></tr>`;
  }

  return visiblePages
    .map((page) => {
      const views = page.screenPageViews ?? 0;
      const width = Math.max(4, Math.round((views / maxViews) * 100));

      return `
        <tr>
          <td>
            <strong>${escapeHtml(page.pageTitle || page.pagePath)}</strong>
            <span>${escapeHtml(page.pagePath)}</span>
          </td>
          <td class="google-analytics-table__numeric data-table__numeric">${formatInteger(views)}</td>
          <td class="google-analytics-table__numeric data-table__numeric">${formatInteger(page.activeUsers)}</td>
          <td class="google-analytics-table__numeric data-table__numeric">${formatInteger(page.sessions)}</td>
          <td class="google-analytics-table__volume"><span class="google-analytics-bar" data-percent="${width}"></span></td>
        </tr>
      `;
    })
    .join("");
}

function buildMetaRelatedGoogleAnalyticsPages(
  snapshotSet: LatestSnapshotSet | null,
  metaAdsDashboardData: MetaAdsDashboardData | null | undefined,
  googleAnalyticsSnapshot: GoogleAnalyticsDailySnapshotView,
) {
  const deliverySortRank = new Map([
    ["Active", 0],
    ["Learning", 1],
    ["Learning Limited", 2],
    ["Completed", 3],
    ["Not Delivering", 4],
  ]);
  const adsByCentre = new Map<number, MetaAdsDashboardData["currentAds"]>();
  const advertisedCentreKeys = new Set(
    (metaAdsDashboardData?.currentAds ?? [])
      .filter((ad) => ad.centreKey != null)
      .map((ad) => ad.centreKey as number),
  );

  for (const ad of metaAdsDashboardData?.currentAds ?? []) {
    if (ad.centreKey == null) {
      continue;
    }

    const ads = adsByCentre.get(ad.centreKey) ?? [];

    ads.push(ad);
    adsByCentre.set(ad.centreKey, ads);
  }

  for (const coverage of metaAdsDashboardData?.centreCoverage ?? []) {
    if (coverage.activeCampaignCount > 0) {
      advertisedCentreKeys.add(coverage.centreKey);
    }
  }

  const centreRows = (snapshotSet?.snapshots ?? []).filter((row) => advertisedCentreKeys.has(row.centreKey));
  const rows = centreRows
    .map((centre) => {
      const ads = adsByCentre.get(centre.centreKey) ?? [];
      const tokens = getCentrePageMatchTokens(centre.serviceName);
      const matchedPages = googleAnalyticsSnapshot.pages.filter((page) => {
        const pageText = normalizePageMatchText(`${page.pagePath} ${page.pageTitle ?? ""}`);

        return tokens.some((token) => pageText.includes(token));
      });
      const topPage = matchedPages.sort(
        (left, right) => (right.screenPageViews ?? 0) - (left.screenPageViews ?? 0),
      )[0];
      const coverage = metaAdsDashboardData?.centreCoverage.find((row) => row.centreKey === centre.centreKey);
      const deliveryStatuses = [...new Set(ads.map((ad) => ad.status))]
        .sort((left, right) => (deliverySortRank.get(left) ?? 999) - (deliverySortRank.get(right) ?? 999));

      return {
        name: centre.serviceName,
        page: topPage ?? null,
        adCount: ads.length || coverage?.activeCampaignCount || 0,
        delivery: deliveryStatuses.length > 0 ? deliveryStatuses.join(", ") : "-",
      };
    })
    .filter((row) => row.page != null || row.adCount > 0);
  const unkeyedAdGroups = new Map<string, MetaAdsDashboardData["currentAds"]>();

  for (const ad of metaAdsDashboardData?.currentAds ?? []) {
    if (ad.centreKey != null) {
      continue;
    }

    const displayName = getMetaAdDisplayName(ad);
    const ads = unkeyedAdGroups.get(displayName) ?? [];

    ads.push(ad);
    unkeyedAdGroups.set(displayName, ads);
  }

  for (const [displayName, ads] of unkeyedAdGroups) {
    const tokens = [...new Set(ads.flatMap(getMetaAdPageMatchTokens))];

    if (tokens.length === 0) {
      continue;
    }

    const matchedPages = googleAnalyticsSnapshot.pages.filter((page) => {
      const pageText = normalizePageMatchText(`${page.pagePath} ${page.pageTitle ?? ""}`);

      return tokens.some((token) => pageText.includes(token));
    });
    const topPage = matchedPages.sort(
      (left, right) => (right.screenPageViews ?? 0) - (left.screenPageViews ?? 0),
    )[0];
    const deliveryStatuses = [...new Set(ads.map((ad) => ad.status))]
      .sort((left, right) => (deliverySortRank.get(left) ?? 999) - (deliverySortRank.get(right) ?? 999));

    if (!topPage) {
      continue;
    }

    rows.push({
      name: displayName,
      page: topPage,
      adCount: ads.length,
      delivery: deliveryStatuses.length > 0 ? deliveryStatuses.join(", ") : "-",
    });
  }

  return rows
    .sort((left, right) => (right.page?.screenPageViews ?? 0) - (left.page?.screenPageViews ?? 0));
}

function renderMetaRelatedGoogleAnalyticsRows(
  snapshotSet: LatestSnapshotSet | null,
  metaAdsDashboardData: MetaAdsDashboardData | null | undefined,
  googleAnalyticsSnapshot: GoogleAnalyticsDailySnapshotView,
) {
  const rows = buildMetaRelatedGoogleAnalyticsPages(snapshotSet, metaAdsDashboardData, googleAnalyticsSnapshot);

  if (rows.length === 0) {
    return `<tr><td colspan="7" class="google-analytics-table__empty text-ghost">No Meta ad centre pages matched for the selected period yet.</td></tr>`;
  }

  return rows
    .map((row) => `
      <tr>
        <td><strong>${escapeHtml(row.name)}</strong></td>
        <td>${row.adCount}</td>
        <td>${escapeHtml(row.delivery)}</td>
        <td>
          ${
            row.page
              ? `<strong>${escapeHtml(row.page.pageTitle || row.page.pagePath)}</strong><span>${escapeHtml(row.page.pagePath)}</span>`
              : `<span>No matching page in top 100</span>`
          }
        </td>
        <td class="google-analytics-table__numeric data-table__numeric">${formatInteger(row.page?.screenPageViews)}</td>
        <td class="google-analytics-table__numeric data-table__numeric">${formatInteger(row.page?.activeUsers)}</td>
        <td class="google-analytics-table__numeric data-table__numeric">${formatDecimalPercent(row.page?.engagementRate)}</td>
      </tr>
    `)
    .join("");
}

function renderGoogleAnalyticsConfigEmptyState(configStatus?: GoogleAnalyticsConfigStatus | null) {
  if (!configStatus || configStatus.isConfigured) {
    return "";
  }

  return `
    <div class="google-analytics-config-state flex items-center justify-between gap-12 card card--inset">
      <strong>Google Analytics is not ready.</strong>
      <span>Missing ${configStatus.missingKeys.map(escapeHtml).join(", ")}.</span>
    </div>
  `;
}

function renderGoogleAnalyticsRangeFilter(
  selectedCentreKey: number | null | undefined,
  selectedWindowKey: WindowKey,
  serviceSort: ServiceSort,
  googleAnalyticsRange: GoogleAnalyticsRangeSelection,
  googleAnalyticsSection: GoogleAnalyticsSection,
) {
  const bounds = getGoogleAnalyticsBounds();
  const months = Array.from({ length: 12 }, (_, index) => ({
    value: index + 1,
    label: new Date(Date.UTC(2026, index, 1)).toLocaleDateString("en-NZ", { month: "short", timeZone: "UTC" }),
  }));
  const years = Array.from(
    { length: bounds.maxYear - bounds.minYear + 1 },
    (_, index) => bounds.minYear + index,
  );
  const renderMonthOptions = (selectedMonth: number) =>
    months
      .map((option) => `<option value="${option.value}"${option.value === selectedMonth ? " selected" : ""}>${escapeHtml(option.label)}</option>`)
      .join("");
  const renderYearOptions = (selectedYear: number) =>
    years
      .map((year) => `<option value="${year}"${year === selectedYear ? " selected" : ""}>${year}</option>`)
      .join("");

  return `
    <form class="google-analytics-filter flex flex-wrap gap-8" method="get" action="/app" autocomplete="off">
      ${selectedCentreKey != null ? `<input type="hidden" name="centre" value="${selectedCentreKey}">` : ""}
      <input type="hidden" name="window" value="${selectedWindowKey}">
      ${serviceSort !== "critical" ? `<input type="hidden" name="sort" value="${serviceSort}">` : ""}
      <input type="hidden" name="panel" value="google-analytics">
      ${googleAnalyticsSection ? `<input type="hidden" name="googleAnalyticsSection" value="${googleAnalyticsSection}">` : ""}
      <input type="hidden" name="gaRange" value="months">
      <fieldset data-ga-month-bound data-min-year="${bounds.minYear}" data-min-month="${bounds.minMonth}" data-max-year="${bounds.maxYear}" data-max-month="${bounds.maxMonth}">
        <legend>From</legend>
        <label>
          <span>Month</span>
          <select name="gaFromMonth" data-ga-month-select data-selected-value="${googleAnalyticsRange.fromMonth}" autocomplete="off">${renderMonthOptions(googleAnalyticsRange.fromMonth)}</select>
        </label>
        <label>
          <span>Year</span>
          <select name="gaFromYear" data-ga-year-select data-selected-value="${googleAnalyticsRange.fromYear}" autocomplete="off">${renderYearOptions(googleAnalyticsRange.fromYear)}</select>
        </label>
      </fieldset>
      <fieldset data-ga-month-bound data-min-year="${bounds.minYear}" data-min-month="${bounds.minMonth}" data-max-year="${bounds.maxYear}" data-max-month="${bounds.maxMonth}">
        <legend>To</legend>
        <label>
          <span>Month</span>
          <select name="gaToMonth" data-ga-month-select data-selected-value="${googleAnalyticsRange.toMonth}" autocomplete="off">${renderMonthOptions(googleAnalyticsRange.toMonth)}</select>
        </label>
        <label>
          <span>Year</span>
          <select name="gaToYear" data-ga-year-select data-selected-value="${googleAnalyticsRange.toYear}" autocomplete="off">${renderYearOptions(googleAnalyticsRange.toYear)}</select>
        </label>
      </fieldset>
      <button type="submit" aria-label="Apply Google Analytics date range" title="Apply date range"><i class="bi bi-funnel ui-icon" aria-hidden="true"></i></button>
      <script>
        (() => {
          for (const group of document.querySelectorAll("[data-ga-month-bound]")) {
            const yearSelect = group.querySelector("[data-ga-year-select]");
            const monthSelect = group.querySelector("[data-ga-month-select]");

            if (!(yearSelect instanceof HTMLSelectElement) || !(monthSelect instanceof HTMLSelectElement)) {
              continue;
            }

            yearSelect.value = yearSelect.getAttribute("data-selected-value") || yearSelect.value;
            monthSelect.value = monthSelect.getAttribute("data-selected-value") || monthSelect.value;

            const minYear = Number(group.getAttribute("data-min-year"));
            const minMonth = Number(group.getAttribute("data-min-month"));
            const maxYear = Number(group.getAttribute("data-max-year"));
            const maxMonth = Number(group.getAttribute("data-max-month"));
            const syncMonths = () => {
              const year = Number(yearSelect.value);
              let firstEnabled = null;

              for (const option of monthSelect.options) {
                const month = Number(option.value);
                const disabled = (year === minYear && month < minMonth) || (year === maxYear && month > maxMonth);

                option.disabled = disabled;

                if (!disabled && firstEnabled == null) {
                  firstEnabled = option.value;
                }
              }

              if (monthSelect.selectedOptions[0]?.disabled && firstEnabled != null) {
                monthSelect.value = firstEnabled;
              }
            };

            yearSelect.addEventListener("change", syncMonths);
            syncMonths();
          }
        })();
      </script>
    </form>
  `;
}

function renderGoogleAnalyticsPanel(
  snapshot?: GoogleAnalyticsDailySnapshotView | null,
  configStatus?: GoogleAnalyticsConfigStatus | null,
  snapshotSet?: LatestSnapshotSet | null,
  metaAdsDashboardData?: MetaAdsDashboardData | null,
  selectedCentreKey?: number | null,
  selectedWindowKey: WindowKey = "3M",
  serviceSort: ServiceSort = "critical",
  googleAnalyticsSection: GoogleAnalyticsSection = null,
  googleAnalyticsRange: GoogleAnalyticsRangeSelection = resolveGoogleAnalyticsRangeSelection(),
) {
  const hasSnapshot = Boolean(snapshot);
  const rangeLabel = snapshot ? formatGoogleAnalyticsRangeLabel(snapshot) : "No stored range";
  const pagesSection = snapshot
    ? `
      <section class="google-analytics-section grid gap-8 card">
        <div class="google-analytics-section__header section-header">
          <div class="google-analytics-section__title flex items-center gap-8 min-w-0">
            <h3 class="section-title">Most Visited Pages</h3>
            ${
              googleAnalyticsSection
                ? ""
                : `<button class="panel-action-button google-analytics-section-open nowrap" type="button" data-open-panel="google-analytics" data-panel-query="${escapeHtml(buildGoogleAnalyticsSectionQuery(selectedCentreKey, selectedWindowKey, serviceSort, "pages", googleAnalyticsRange))}" aria-label="Open Most Visited Pages window" title="Open window"><i class="bi bi-box-arrow-up-right ui-icon" aria-hidden="true"></i><span>Open</span></button>`
            }
          </div>
          <div class="google-analytics-section__actions flex items-center gap-8">
            <span>${escapeHtml(rangeLabel)}</span>
          </div>
        </div>
        <div class="google-analytics-table-wrap table-frame table-frame--scroll">
          <table class="google-analytics-table data-table">
            <thead>
              <tr>
                <th>Page</th>
                <th class="google-analytics-table__numeric data-table__numeric">Views</th>
                <th class="google-analytics-table__numeric data-table__numeric">Users</th>
                <th class="google-analytics-table__numeric data-table__numeric">Sessions</th>
                <th class="google-analytics-table__volume">Volume</th>
              </tr>
            </thead>
            <tbody>${renderGoogleAnalyticsPageRows(snapshot.pages)}</tbody>
          </table>
        </div>
      </section>
    `
    : "";
  const metaCentrePagesSection = snapshot
    ? `
      <section class="google-analytics-section grid gap-8 card">
        <div class="google-analytics-section__header section-header">
          <h3 class="section-title">Meta Ad Centre Pages</h3>
          <span>Matched from active Meta ad centres</span>
        </div>
        <div class="google-analytics-table-wrap table-frame table-frame--scroll">
          <table class="google-analytics-table data-table">
            <thead>
              <tr>
                <th>Centre</th>
                <th>Ads</th>
                <th>Delivery</th>
                <th>Matched page</th>
                <th class="google-analytics-table__numeric data-table__numeric">Views</th>
                <th class="google-analytics-table__numeric data-table__numeric">Users</th>
                <th class="google-analytics-table__numeric data-table__numeric">Engagement</th>
              </tr>
            </thead>
            <tbody>${renderMetaRelatedGoogleAnalyticsRows(snapshotSet ?? null, metaAdsDashboardData, snapshot)}</tbody>
          </table>
        </div>
      </section>
    `
    : "";

  return `
    <div class="google-analytics-panel grid gap-10 text-small${googleAnalyticsSection ? " google-analytics-panel--section-focus" : ""}">
      ${renderGoogleAnalyticsConfigEmptyState(configStatus)}
      ${renderGoogleAnalyticsRangeFilter(selectedCentreKey, selectedWindowKey, serviceSort, googleAnalyticsRange, googleAnalyticsSection)}
      ${
        hasSnapshot && snapshot
          ? googleAnalyticsSection === "pages"
            ? pagesSection
            : `
            <div class="google-analytics-summary grid gap-8">
              <div class="google-analytics-summary__item card stat-tile">
                <span>Active users</span>
                <strong>${formatInteger(snapshot.activeUsers)}</strong>
              </div>
              <div class="google-analytics-summary__item card stat-tile">
                <span>Sessions</span>
                <strong>${formatInteger(snapshot.sessions)}</strong>
              </div>
              <div class="google-analytics-summary__item card stat-tile">
                <span>Engaged sessions</span>
                <strong>${formatInteger(snapshot.engagedSessions)}</strong>
              </div>
              <div class="google-analytics-summary__item card stat-tile">
                <span>Views</span>
                <strong>${formatInteger(snapshot.screenPageViews)}</strong>
              </div>
              <div class="google-analytics-summary__item card stat-tile">
                <span>Conversions</span>
                <strong>${formatMetaMetric(snapshot.conversions)}</strong>
              </div>
              <div class="google-analytics-summary__item card stat-tile">
                <span>Revenue</span>
                <strong>${formatMoney(snapshot.totalRevenue)}</strong>
              </div>
              <div class="google-analytics-summary__item card stat-tile">
                <span>Engagement rate</span>
                <strong>${formatDecimalPercent(snapshot.engagementRate)}</strong>
              </div>
              <div class="google-analytics-summary__item card stat-tile">
                <span>Avg session</span>
                <strong>${formatDurationSeconds(snapshot.averageSessionDuration)}</strong>
              </div>
            </div>
            <div class="google-analytics-panel__meta flex flex-wrap gap-10">
              <span>Property ${escapeHtml(snapshot.propertyId)}</span>
              <span>Range ${escapeHtml(formatGoogleAnalyticsRangeLabel(snapshot))}</span>
              <span>Pulled ${formatTimestamp(snapshot.pulledAt)}</span>
            </div>
            ${pagesSection}
            ${metaCentrePagesSection}
          `
          : `<p class="google-analytics-panel__empty">Open this panel to take the first daily Google Analytics snapshot.</p>`
      }
    </div>
  `;
}

function renderIntegrationErrorBanner(
  integrationError: AppShellOptions["integrationError"],
) {
  if (!integrationError) {
    return "";
  }

  const sourceLabel =
    integrationError.source === "meta-ads" ? "Meta Ads refresh" : "Google Analytics refresh";

  return `
    <div class="snapshot-outcome-banner flex items-start justify-between snapshot-outcome-banner--error" role="alert" data-integration-error-banner>
      <div class="snapshot-outcome-banner__body">
        <p class="snapshot-outcome-banner__heading text-strong">${escapeHtml(sourceLabel)} couldn't complete</p>
        <p class="snapshot-outcome-banner__error">${escapeHtml(integrationError.message)}</p>
      </div>
      <button class="snapshot-outcome-banner__dismiss" type="button" data-integration-error-dismiss aria-label="Dismiss refresh error">Dismiss</button>
    </div>
    <script>
      (function() {
        var banner = document.querySelector('[data-integration-error-banner]');
        if (!banner) return;
        var dismiss = banner.querySelector('[data-integration-error-dismiss]');
        if (!dismiss) return;
        dismiss.addEventListener('click', function() {
          banner.remove();
          try {
            var url = new URL(window.location.href);
            url.searchParams.delete('integrationError');
            window.history.replaceState({}, '', url.toString());
          } catch (e) {}
        });
      })();
    </script>
  `;
}

function renderSnapshotOutcomeBanner(
  outcome: AppShellOptions["snapshotRefreshOutcome"],
) {
  if (!outcome) {
    return "";
  }

  const hasFailures = (outcome.centresFailed ?? 0) > 0;
  const hasError = Boolean(outcome.errorMessage);

  if (!hasFailures && !hasError) {
    return "";
  }

  const processed = outcome.centresProcessed ?? 0;
  const attempted = outcome.centresAttempted ?? 0;
  const variant = processed > 0 ? "warning" : "error";
  const heading = hasError && processed === 0
    ? "Snapshot refresh failed"
    : `Snapshot refresh partially completed: ${processed} of ${attempted} centres`;
  const failureList = outcome.failedCentres
    .slice(0, 10)
    .map(
      (failure) =>
        `<li><strong>${escapeHtml(failure.centreName)}:</strong> ${escapeHtml(failure.message)}</li>`,
    )
    .join("");
  const failureDetail = outcome.failedCentres.length > 0
    ? `<details class="snapshot-outcome-banner__details"><summary>Show failed centres (${outcome.failedCentres.length})</summary><ul>${failureList}</ul></details>`
    : "";
  const errorDetail = outcome.errorMessage
    ? `<p class="snapshot-outcome-banner__error">${escapeHtml(outcome.errorMessage)}</p>`
    : "";

  return `
    <div class="snapshot-outcome-banner flex items-start justify-between snapshot-outcome-banner--${variant}" role="alert">
      <div class="snapshot-outcome-banner__body">
        <p class="snapshot-outcome-banner__heading text-strong">${escapeHtml(heading)}</p>
        ${errorDetail}
        ${failureDetail}
      </div>
      <a class="snapshot-outcome-banner__dismiss" href="/actions/dismiss-snapshot-outcome" aria-label="Dismiss snapshot refresh message">Dismiss</a>
    </div>
  `;
}

function renderSnapshotRefreshScript() {
  return `
    <script>
      (() => {
        const POLL_MS = 10000;
        let pollTimer = null;

        function findButton() {
          return document.querySelector("[data-snapshot-refresh-button]");
        }

        function applyStatus(status) {
          const button = findButton();
          if (!button) return;

          const current = button.getAttribute("data-snapshot-refresh-status");
          if (current === status) return;

          // The same markup as renderRefreshAction (action-buttons.ts).
          const href = button.getAttribute("href")
            || (button.dataset && button.dataset.refreshHref)
            || "/actions/refresh-snapshot";
          const running = status === "in-progress";
          const next = document.createElement(running ? "button" : "a");
          next.className = "panel-action-button action-refresh"
            + (running ? " panel-action-button--disabled" : "")
            + (status === "ready" ? " panel-action-button--pulsate" : "");
          next.setAttribute("data-snapshot-refresh-button", "");
          next.setAttribute("data-snapshot-refresh-status", status);
          if (running) {
            next.setAttribute("type", "button");
            next.setAttribute("disabled", "");
            next.dataset.refreshHref = href;
          } else {
            next.setAttribute("href", href);
          }
          const label = running
            ? "Refreshing the Infocare analytics snapshot"
            : status === "ready"
              ? "Refresh dashboard with latest Infocare snapshot"
              : "Refresh the Infocare analytics snapshot";
          next.setAttribute("aria-label", label);
          next.setAttribute("title", label);
          next.innerHTML = '<i class="bi ${REFRESH_ICON} ui-icon' + (running ? " ${SPINNER_CLASS}" : "") + '" aria-hidden="true"></i>';
          button.replaceWith(next);
        }

        async function poll() {
          try {
            const response = await fetch("/actions/snapshot-status", { headers: { accept: "application/json" } });
            if (!response.ok) return;
            const body = await response.json();
            if (typeof body?.status === "string") {
              applyStatus(body.status);
            }
            const button = findButton();
            const current = button?.getAttribute("data-snapshot-refresh-status");
            if (current !== "in-progress" && current !== "ready") {
              if (pollTimer) {
                clearInterval(pollTimer);
                pollTimer = null;
              }
            }
          } catch (error) {
            // network blip — keep polling
          }
        }

        function ensurePolling() {
          const button = findButton();
          const current = button?.getAttribute("data-snapshot-refresh-status");
          if ((current === "in-progress" || current === "ready") && !pollTimer) {
            pollTimer = setInterval(poll, POLL_MS);
          }
        }

        if (document.readyState === "loading") {
          document.addEventListener("DOMContentLoaded", ensurePolling);
        } else {
          ensurePolling();
        }
      })();
    </script>
  `;
}

function renderBreakoutScript() {
  return `
    <script>
      (() => {
        const storageKey = "marketing-helper-ai.last-output-screen-index";
        const analyticsScrollKey = "marketing-helper-ai.analytics-table-scroll-top";
        const campaignEmailTemplate = ${serializeJsonForScript(META_CAMPAIGN_EMAIL_TEMPLATE)};
        const followUpEmailTemplate = ${serializeJsonForScript(META_FOLLOW_UP_EMAIL_TEMPLATE)};

        function getAnalyticsScrollContainer() {
          const container = document.querySelector(".analytics-table-wrap");

          return container instanceof HTMLElement ? container : null;
        }

        // Selecting a centre reloads /app, so the table would otherwise come
        // back scrolled to the top. Remember where the user was and put them
        // straight back there rather than moving the row under their cursor.
        function rememberAnalyticsScrollTop() {
          const scrollContainer = getAnalyticsScrollContainer();

          if (!scrollContainer) {
            return;
          }

          try {
            sessionStorage.setItem(analyticsScrollKey, String(scrollContainer.scrollTop));
          } catch (error) {}
        }

        function restoreAnalyticsScrollTop() {
          const scrollContainer = getAnalyticsScrollContainer();

          if (!scrollContainer) {
            return;
          }

          let stored = null;

          try {
            stored = sessionStorage.getItem(analyticsScrollKey);
          } catch (error) {}

          if (stored === null) {
            return;
          }

          const scrollTop = Number.parseFloat(stored);

          if (Number.isFinite(scrollTop)) {
            scrollContainer.scrollTop = scrollTop;
          }
        }

        function selectAnalyticsRow(row) {
          for (const selectedRow of document.querySelectorAll(".analytics-table__row--selected")) {
            selectedRow.classList.remove("analytics-table__row--selected");
          }

          row.classList.add("analytics-table__row--selected");
        }

        function isSameScreen(left, right) {
          return (
            left.availLeft === right.availLeft &&
            left.availTop === right.availTop &&
            left.availWidth === right.availWidth &&
            left.availHeight === right.availHeight
          );
        }

        function resolveTargetScreenIndex(details) {
          const lastUsedIndex = Number.parseInt(localStorage.getItem(storageKey) ?? "-1", 10);
          const currentIndex = details.screens.findIndex((screen) => isSameScreen(screen, details.currentScreen));
          const candidates = details.screens.map((screen, index) => ({ screen, index }));
          const preferred =
            candidates.find(({ index }) => index !== currentIndex && index !== lastUsedIndex) ??
            candidates.find(({ index }) => index !== currentIndex) ??
            candidates.find(({ index }) => index !== lastUsedIndex) ??
            candidates[0];

          return preferred?.index ?? 0;
        }

        async function openPanel(button) {
          const query = button.getAttribute("data-panel-query");

          if (!query) {
            return;
          }

          let targetBounds = {
            left: window.screen?.availLeft || 0,
            top: window.screen?.availTop || 0,
            width: window.screen?.availWidth || window.screen?.width || 1600,
            height: window.screen?.availHeight || window.screen?.height || 900,
          };
          let featureString = [
            "popup=yes",
            "resizable=yes",
            "scrollbars=yes",
            "fullscreen=yes",
            "left=" + targetBounds.left,
            "top=" + targetBounds.top,
            "screenX=" + targetBounds.left,
            "screenY=" + targetBounds.top,
            "width=" + targetBounds.width,
            "height=" + targetBounds.height,
          ].join(",");

          if ("getScreenDetails" in window) {
            try {
              const details = await window.getScreenDetails();
              const targetIndex = resolveTargetScreenIndex(details);
              const screen = details.screens[targetIndex] ?? details.currentScreen;
              targetBounds = {
                left: screen.availLeft,
                top: screen.availTop,
                width: screen.availWidth,
                height: screen.availHeight,
              };

              featureString = [
                "popup=yes",
                "resizable=yes",
                "scrollbars=yes",
                "fullscreen=yes",
                "left=" + targetBounds.left,
                "top=" + targetBounds.top,
                "screenX=" + targetBounds.left,
                "screenY=" + targetBounds.top,
                "width=" + targetBounds.width,
                "height=" + targetBounds.height,
              ].join(",");
              localStorage.setItem(storageKey, String(targetIndex));
            } catch (error) {
            }
          }

          const popup = window.open("/app?" + query, "_blank", featureString);

          if (popup) {
            try {
              popup.moveTo(targetBounds.left, targetBounds.top);
              popup.resizeTo(targetBounds.width, targetBounds.height);
              setTimeout(() => {
                try {
                  popup.moveTo(targetBounds.left, targetBounds.top);
                  popup.resizeTo(targetBounds.width, targetBounds.height);
                } catch (error) {
                }
              }, 250);
              popup.focus();
            } catch (error) {
            }
          }
        }

        function setFullscreenButtonState() {
          const isFullscreen = Boolean(document.fullscreenElement);

          for (const button of document.querySelectorAll("[data-fullscreen-toggle]")) {
            const icon = button.querySelector(".ui-icon");
            const label = isFullscreen ? "Exit fullscreen" : "Enter fullscreen";

            button.setAttribute("aria-label", label);
            button.setAttribute("title", label);

            if (icon instanceof HTMLElement) {
              icon.className = isFullscreen ? "bi bi-fullscreen-exit ui-icon" : "bi bi-fullscreen ui-icon";
            }
          }
        }

        async function toggleFullscreen() {
          if (document.fullscreenElement) {
            await document.exitFullscreen();
            return;
          }

          await document.documentElement.requestFullscreen();
        }

        function getMetaHistoryElements() {
          const history = document.querySelector("[data-meta-history]");
          const body = history?.querySelector("[data-meta-history-body]");
          const pagination = history?.querySelector("[data-meta-history-pagination]");
          const centreFilter = history?.querySelector("[data-meta-history-centre-filter]");
          const kindFilter = history?.querySelector("[data-meta-history-kind-filter]");

          if (!(history instanceof HTMLElement) || !(body instanceof HTMLTableSectionElement) || !(pagination instanceof HTMLElement)) {
            return null;
          }

          return {
            history,
            body,
            pagination,
            centreFilter: centreFilter instanceof HTMLSelectElement ? centreFilter : null,
            kindFilter: kindFilter instanceof HTMLSelectElement ? kindFilter : null,
          };
        }

        function syncMetaHistoryCentreOptions(select, options) {
          const selectedValue = select.value;
          const knownOptions = new Set(Array.from(select.options).map((option) => option.value));

          for (const option of options || []) {
            const value = String(option.centreKey || "");

            if (!value || knownOptions.has(value)) {
              continue;
            }

            const element = document.createElement("option");
            element.value = value;
            element.textContent = String(option.centreName || "");
            select.append(element);
          }

          select.value = Array.from(select.options).some((option) => option.value === selectedValue) ? selectedValue : "";
        }

        async function loadMetaHistoryPage(page = 1) {
          const elements = getMetaHistoryElements();

          if (!elements) {
            return;
          }

          const pageSize = elements.history.getAttribute("data-page-size") || "25";
          const centre = elements.centreFilter?.value || "";
          const kind = elements.kindFilter?.value || "";
          const params = new URLSearchParams({ page: String(page), pageSize });

          if (centre) {
            params.set("centre", centre);
          }

          if (kind) {
            params.set("kind", kind);
          }

          elements.history.setAttribute("aria-busy", "true");
          elements.body.innerHTML = '<tr><td colspan="9" class="meta-ads-table__empty text-ghost">Loading notification history...</td></tr>';

          try {
            const response = await fetch("/api/meta-recommendation-notifications/history?" + params.toString(), {
              headers: {
                "Accept": "application/json",
              },
            });

            if (!response.ok) {
              throw new Error("History request failed");
            }

            const payload = await response.json();
            elements.body.innerHTML = String(payload.rowsHtml || "");
            elements.pagination.innerHTML = String(payload.paginationHtml || "");

            if (elements.centreFilter) {
              syncMetaHistoryCentreOptions(elements.centreFilter, payload.centreOptions);
            }
          } catch (error) {
            elements.body.innerHTML = '<tr><td colspan="9" class="meta-ads-table__empty text-ghost">Notification history could not be loaded.</td></tr>';
            elements.pagination.innerHTML = "";
          } finally {
            elements.history.removeAttribute("aria-busy");
          }
        }

        function getMetaNotificationId(notification) {
          return notification.getAttribute("data-meta-notification-id") || "";
        }

        function createMetaNoteElement(note) {
          const item = document.createElement("li");
          const text = document.createElement("span");
          const deleteButton = document.createElement("button");
          const restoreButton = document.createElement("button");

          item.className = "meta-ads-note";
          item.setAttribute("data-meta-note-id", String(note.id));
          text.textContent = String(note.text || "");
          deleteButton.type = "button";
          deleteButton.setAttribute("data-meta-note-delete", "");
          deleteButton.title = "Delete note";
          deleteButton.setAttribute("aria-label", "Delete note");
          deleteButton.innerHTML = '<i class="bi bi-trash ui-icon" aria-hidden="true"></i>';
          restoreButton.type = "button";
          restoreButton.setAttribute("data-meta-note-restore", "");
          restoreButton.title = "Undo delete";
          restoreButton.setAttribute("aria-label", "Undo delete");
          restoreButton.hidden = true;
          restoreButton.innerHTML = '<i class="bi bi-arrow-counterclockwise ui-icon" aria-hidden="true"></i>';
          item.append(text, deleteButton, restoreButton);

          return item;
        }

        function focusMetaRecommendation(notification) {
          notification.scrollIntoView({ block: "nearest", inline: "nearest" });
          const textInput = notification.querySelector("[data-meta-note-text]");

          if (textInput instanceof HTMLTextAreaElement) {
            textInput.focus();
          }
        }

        function createMetaRecommendationFromData(id, heading, message) {
          if (!id) {
            return;
          }

          const existing = document.querySelector('.meta-ads-notification[data-meta-notification-id="' + CSS.escape(id) + '"]');

          if (existing instanceof HTMLElement) {
            focusMetaRecommendation(existing);
            return;
          }

          const list = document.querySelector("[data-meta-recommendations-list]");

          if (!(list instanceof HTMLUListElement)) {
            return;
          }

          const item = document.createElement("li");
          const content = document.createElement("div");
          const title = document.createElement("div");
          const strong = document.createElement("strong");
          const titleActions = document.createElement("div");
          const dismissButton = document.createElement("button");
          const summary = document.createElement("span");
          const actions = document.createElement("div");
          const controls = document.createElement("div");
          const textarea = document.createElement("textarea");
          const addButton = document.createElement("button");
          const notes = document.createElement("ol");
          const empty = document.querySelector("[data-meta-recommendations-empty]");

          item.className = "meta-ads-notification";
          item.setAttribute("data-meta-notification-id", id);
          content.className = "meta-ads-notification__content grid gap-4 min-w-0";
          title.className = "meta-ads-notification__title flex items-center justify-between gap-8";
          strong.textContent = heading;
          titleActions.className = "meta-ads-notification__title-actions inline-flex items-center gap-6";
          dismissButton.type = "button";
          dismissButton.setAttribute("data-meta-notification-dismiss", "");
          dismissButton.title = "Dismiss notification";
          dismissButton.setAttribute("aria-label", "Dismiss notification");
          dismissButton.innerHTML = '<i class="bi bi-x-lg ui-icon" aria-hidden="true"></i>';
          summary.textContent = message;
          actions.className = "meta-ads-notification__actions grid gap-8 min-w-0";
          controls.className = "meta-ads-notification__controls grid gap-8 min-w-0";
          textarea.setAttribute("data-meta-note-text", "");
          textarea.placeholder = "Add a note";
          textarea.setAttribute("aria-label", "Add a note");
          textarea.rows = 1;
          addButton.type = "button";
          addButton.setAttribute("data-meta-note-add", "");
          addButton.title = "Add note";
          addButton.setAttribute("aria-label", "Add note");
          addButton.innerHTML = '<i class="bi bi-plus-lg ui-icon" aria-hidden="true"></i>';
          notes.className = "meta-ads-notification__notes grid gap-4";
          notes.setAttribute("data-meta-notes", "");
          titleActions.append(dismissButton);
          title.append(strong, titleActions);
          content.append(title, summary);
          controls.append(textarea, addButton);
          actions.append(controls, notes);
          item.append(content, actions);
          list.prepend(item);

          if (empty instanceof HTMLElement) {
            empty.hidden = true;
          }

          focusMetaRecommendation(item);
        }

        function createMetaRecommendationFromHistoryRow(row) {
          const id = row.getAttribute("data-notification-id") || "";
          const heading = row.getAttribute("data-meta-history-heading") || row.children[2]?.textContent || "Recommendation";
          const message = row.getAttribute("data-meta-history-message") || row.children[3]?.textContent || "";

          createMetaRecommendationFromData(id, heading, message);
        }

        function setMetaNoteDeletedState(item, isDeleted) {
          const deleteButton = item.querySelector("[data-meta-note-delete]");
          const restoreButton = item.querySelector("[data-meta-note-restore]");

          item.classList.toggle("meta-ads-note--deleted", isDeleted);

          if (deleteButton instanceof HTMLButtonElement) {
            deleteButton.hidden = isDeleted;
          }

          if (restoreButton instanceof HTMLButtonElement) {
            restoreButton.hidden = !isDeleted;
          }
        }

        function setLatestMetaNoteEditing(row, isEditing) {
          const text = row.querySelector("[data-latest-meta-note-text]");
          const input = row.querySelector("[data-latest-meta-note-input]");
          const editButton = row.querySelector("[data-latest-meta-note-edit]");
          const saveButton = row.querySelector("[data-latest-meta-note-save]");
          const cancelButton = row.querySelector("[data-latest-meta-note-cancel]");
          const status = row.querySelector("[data-latest-meta-note-status]");

          if (text instanceof HTMLElement) {
            text.hidden = isEditing;
          }

          if (input instanceof HTMLTextAreaElement) {
            input.hidden = !isEditing;
            if (isEditing) {
              input.value = text?.textContent || "";
              input.focus();
            }
          }

          if (editButton instanceof HTMLButtonElement) {
            editButton.hidden = isEditing;
          }

          if (saveButton instanceof HTMLButtonElement) {
            saveButton.hidden = !isEditing;
          }

          if (cancelButton instanceof HTMLButtonElement) {
            cancelButton.hidden = !isEditing;
          }

          if (status instanceof HTMLElement) {
            status.textContent = "";
          }
        }

        function syncMetaNoteText(id, text) {
          for (const item of document.querySelectorAll('[data-meta-note-id="' + CSS.escape(String(id)) + '"]')) {
            const inlineText = item.querySelector(":scope > span");

            if (inlineText instanceof HTMLElement) {
              inlineText.textContent = text;
            }
          }

          const latestRow = document.querySelector('[data-latest-meta-note-row][data-meta-note-id="' + CSS.escape(String(id)) + '"]');
          const latestText = latestRow?.querySelector("[data-latest-meta-note-text]");
          const latestInput = latestRow?.querySelector("[data-latest-meta-note-input]");

          if (latestText instanceof HTMLElement) {
            latestText.textContent = text;
          }

          if (latestInput instanceof HTMLTextAreaElement) {
            latestInput.value = text;
          }
        }

        async function saveLatestMetaNote(row) {
          const id = row.getAttribute("data-meta-note-id") || "";
          const input = row.querySelector("[data-latest-meta-note-input]");
          const status = row.querySelector("[data-latest-meta-note-status]");

          if (!(input instanceof HTMLTextAreaElement) || !id) {
            return;
          }

          const text = input.value.trim();

          if (!text) {
            if (status instanceof HTMLElement) {
              status.textContent = "Enter note text before saving.";
            }
            return;
          }

          const response = await fetch("/api/meta-recommendation-notes/" + encodeURIComponent(id), {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ text }),
          });

          if (!response.ok) {
            if (status instanceof HTMLElement) {
              status.textContent = "Could not save note.";
            }
            return;
          }

          const payload = await response.json();
          const updatedText = String(payload.note?.text || text);

          syncMetaNoteText(id, updatedText);
          setLatestMetaNoteEditing(row, false);

          if (status instanceof HTMLElement) {
            status.textContent = "Saved";
          }

          await loadMetaHistoryPage(1);
        }

        async function saveMetaNote(notification, textInput) {
          const id = getMetaNotificationId(notification);
          const text = textInput.value.trim();

          if (!id || !text) {
            return;
          }

          const response = await fetch("/api/meta-recommendation-notes", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ notificationId: id, text }),
          });

          if (!response.ok) {
            return;
          }

          const payload = await response.json();
          const notesList = notification.querySelector("[data-meta-notes]");

          if (notesList instanceof HTMLOListElement && payload.note) {
            notesList.prepend(createMetaNoteElement(payload.note));
          }

          await loadMetaHistoryPage(1);

          textInput.value = "";
        }

        function syncSavedMetaNote(note) {
          if (!note || !note.notificationId) {
            return;
          }

          const notification = document.querySelector('[data-meta-notification-id="' + CSS.escape(String(note.notificationId)) + '"]');
          const notesList = notification?.querySelector("[data-meta-notes]");

          if (notesList instanceof HTMLOListElement && !notesList.querySelector('[data-meta-note-id="' + CSS.escape(String(note.id)) + '"]')) {
            notesList.prepend(createMetaNoteElement(note));
          }

          void loadMetaHistoryPage(1);
        }

        function getMetaNoteButtonContext(button) {
          const heading = button.getAttribute("data-meta-history-heading") || "Recommendation";
          const recommendation = heading;

          return {
            notificationId: button.getAttribute("data-notification-id") || "",
            centreKey: Number.parseInt(button.getAttribute("data-centre-key") || "0", 10),
            centreName: button.getAttribute("data-centre-name") || "",
            windowKey: button.getAttribute("data-window-key") || "",
            heading,
            recommendation,
            message: button.getAttribute("data-meta-history-message") || "",
            priority: heading === "Needs ads" || heading === "Prepare campaign" ? 3 : heading === "Ads active, monitor" || heading === "Review spend" ? 2 : 1,
            openPlaces: Number.parseInt(button.getAttribute("data-open-places") || "0", 10),
            actionableWaitlist: Number.parseInt(button.getAttribute("data-actionable-waitlist") || "0", 10),
            waitlistCount: Number.parseInt(button.getAttribute("data-waitlist-count") || "0", 10),
            replacementPressure: Number.parseInt(button.getAttribute("data-replacement-pressure") || "0", 10),
            activeCampaignCount: Number.parseInt(button.getAttribute("data-active-campaign-count") || "0", 10),
            spend30d: Number(button.getAttribute("data-spend-30d") || "0"),
          };
        }

        function createLatestNoteElement(note) {
          const item = document.createElement("li");
          const timestamp = document.createElement("span");
          const text = document.createElement("p");
          const date = new Date(note.submittedAt);

          item.setAttribute("data-popup-note-id", String(note.id || note.submittedAt || ""));
          timestamp.textContent = Number.isNaN(date.getTime())
            ? ""
            : date.toLocaleString("en-NZ", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              });
          text.textContent = String(note.text || "");
          item.append(timestamp, text);

          return item;
        }

        function renderLatestNoteList(notesList, notes) {
          notesList.replaceChildren();

          if (!notes.length) {
            const empty = document.createElement("li");
            empty.className = "meta-note-popup__empty text-empty";
            empty.setAttribute("data-popup-empty", "");
            empty.textContent = "No notes recorded for this recommendation yet.";
            notesList.append(empty);
            return;
          }

          for (const note of notes.slice(0, 3)) {
            notesList.append(createLatestNoteElement(note));
          }
        }

        async function loadLatestCentreNotes(modal, context) {
          const notesList = modal.querySelector("[data-popup-notes]");

          if (!(notesList instanceof HTMLOListElement) || !Number.isInteger(context.centreKey) || context.centreKey <= 0) {
            return;
          }

          renderLatestNoteList(notesList, []);

          const response = await fetch("/api/meta-recommendation-notes/latest?centre=" + encodeURIComponent(String(context.centreKey)) + "&limit=3");

          if (!response.ok) {
            return;
          }

          const payload = await response.json();
          renderLatestNoteList(notesList, Array.isArray(payload.notes) ? payload.notes : []);
        }

        function mountBlockingDialog(dialog) {
          const blocker = document.createElement("div");

          blocker.className = "modal-page-blocker grid";
          blocker.setAttribute("data-modal-page-blocker", "");
          blocker.addEventListener("keydown", (event) => {
            if (event.key !== "Tab") {
              return;
            }

            const focusable = Array.from(dialog.querySelectorAll("a[href], button, input, textarea, select, [tabindex]:not([tabindex='-1'])"))
              .filter((element) => element instanceof HTMLElement && !element.hasAttribute("disabled") && element.tabIndex >= 0);

            if (focusable.length === 0) {
              event.preventDefault();
              return;
            }

            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last.focus();
              return;
            }

            if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first.focus();
            }
          });
          blocker.append(dialog);
          document.body.append(blocker);

          return blocker;
        }

        // A note typed but not saved is kept when the modal is dismissed (a
        // click outside it, Esc), and comes back when it is opened again. Only
        // the Close button and a saved note clear it.
        const metaNoteDrafts = new Map();

        function closeMetaNoteModal(discard) {
          const modal = document.querySelector("[data-meta-note-modal]");
          const shouldRefresh = modal instanceof HTMLElement && modal.dataset.refreshOnClose === "true";
          const draftId = modal?.querySelector("[data-notification-id]")?.getAttribute("data-notification-id");
          const draftBox = modal?.querySelector("[data-popup-note-text]");

          if (draftId && draftBox instanceof HTMLTextAreaElement) {
            if (discard === true || !draftBox.value) {
              metaNoteDrafts.delete(draftId);
            } else {
              metaNoteDrafts.set(draftId, draftBox.value);
            }
          }

          modal?.remove();

          if (shouldRefresh) {
            window.location.reload();
          }
        }

        function openMetaNoteModal(context) {
          closeMetaNoteModal();

          const overlay = document.createElement("div");
          const modal = document.createElement("section");
          const header = document.createElement("header");
          const title = document.createElement("h1");
          const form = document.createElement("form");
          const label = document.createElement("label");
          const textarea = document.createElement("textarea");
          const actions = document.createElement("div");
          const closeButton = document.createElement("button");
          const saveButton = document.createElement("button");
          const status = document.createElement("p");
          const reference = document.createElement("section");
          const referenceTitle = document.createElement("h2");
          const notes = document.createElement("ol");

          overlay.className = "meta-note-modal grid";
          overlay.setAttribute("data-meta-note-modal", "");
          overlay.setAttribute("role", "dialog");
          overlay.setAttribute("aria-modal", "true");
          overlay.setAttribute("aria-labelledby", "meta-note-modal-title");
          modal.className = "meta-note-popup";
          modal.setAttribute("data-notification-id", context.notificationId);
          header.className = "meta-note-popup__header grid gap-10";
          title.id = "meta-note-modal-title";
          title.textContent = context.centreName || context.heading || "Recommendation";
          form.className = "meta-note-popup__form grid gap-10";
          form.setAttribute("data-popup-note-form", "");
          label.setAttribute("for", "meta-note-modal-text");
          label.textContent = "Add note";
          textarea.id = "meta-note-modal-text";
          textarea.setAttribute("data-popup-note-text", "");
          textarea.rows = 5;
          actions.className = "meta-note-popup__actions flex justify-end gap-8";
          closeButton.type = "button";
          closeButton.setAttribute("data-popup-close", "");
          closeButton.textContent = "Close";
          saveButton.type = "submit";
          saveButton.textContent = "Save note";
          status.className = "meta-note-popup__status";
          status.setAttribute("data-popup-status", "");
          status.setAttribute("role", "status");
          reference.className = "meta-note-popup__reference grid gap-10";
          referenceTitle.textContent = "Latest notes";
          notes.setAttribute("data-popup-notes", "");

          header.append(title);
          actions.append(closeButton, saveButton);
          form.append(label, textarea, actions, status);
          reference.append(referenceTitle, notes);
          modal.append(header, form, reference);
          overlay.append(modal);
          document.body.append(overlay);
          renderLatestNoteList(notes, []);

          textarea.value = metaNoteDrafts.get(context.notificationId) || "";
          closeButton.addEventListener("click", () => closeMetaNoteModal(true));
          // Only a click that both starts and ends outside the modal closes
          // it: selecting text and letting go outside does not.
          let pressedOutside = false;
          overlay.addEventListener("pointerdown", (event) => {
            pressedOutside = event.target === overlay;
          });
          overlay.addEventListener("click", (event) => {
            if (event.target === overlay && pressedOutside) {
              closeMetaNoteModal();
            }
            pressedOutside = false;
          });

          form.addEventListener("submit", async (event) => {
            event.preventDefault();
            const text = textarea.value.trim();

            if (!text) {
              textarea.focus();
              return;
            }

            status.textContent = "Saving...";

            const response = await fetch("/api/meta-recommendation-notes", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                notificationId: context.notificationId,
                text,
                notification: {
                  notificationId: context.notificationId,
                  centreKey: context.centreKey,
                  centreName: context.centreName,
                  windowKey: context.windowKey,
                  recommendation: context.recommendation,
                  message: context.message,
                  priority: context.priority,
                  openPlaces: context.openPlaces,
                  actionableWaitlist: context.actionableWaitlist,
                  waitlistCount: context.waitlistCount,
                  replacementPressure: context.replacementPressure,
                  activeCampaignCount: context.activeCampaignCount,
                  spend30d: context.spend30d,
                },
              }),
            });

            if (!response.ok) {
              status.textContent = "Note could not be saved.";
              return;
            }

            const payload = await response.json();

            if (payload.note) {
              overlay.dataset.refreshOnClose = "true";
              syncSavedMetaNote(payload.note);
              renderLatestNoteList(notes, [payload.note, ...Array.from(notes.querySelectorAll("[data-popup-note-id]")).map((item) => ({
                submittedAt: item.querySelector("span")?.textContent || "",
                text: item.querySelector("p")?.textContent || "",
              }))]);
              await loadLatestCentreNotes(modal, context);
            }

            textarea.value = "";
            status.textContent = "Saved.";
            textarea.focus();
          });

          void loadLatestCentreNotes(modal, context);
          textarea.focus();
        }

        function askEmailSentConfirmation(centreName) {
          return new Promise((resolve) => {
            const dialog = document.createElement("div");
            const message = document.createElement("p");
            const actions = document.createElement("div");
            const yesButton = document.createElement("button");
            const noButton = document.createElement("button");
            let resolved = false;

            dialog.className = "email-confirm-dialog text-body grid gap-16";
            dialog.setAttribute("role", "dialog");
            dialog.setAttribute("aria-modal", "true");
            dialog.setAttribute("aria-label", "Email sent confirmation");
            message.textContent = "Did you send the email to " + centreName + "?";
            actions.className = "email-confirm-dialog__actions flex justify-end gap-8";
            yesButton.type = "button";
            yesButton.textContent = "Yes";
            noButton.type = "button";
            noButton.textContent = "No";
            actions.append(noButton, yesButton);
            dialog.append(message, actions);
            const blocker = mountBlockingDialog(dialog);

            const finish = (value) => {
              if (resolved) {
                return;
              }

              resolved = true;
              blocker.remove();
              resolve(value);
            };

            yesButton.addEventListener("click", () => {
              finish(true);
            });
            noButton.addEventListener("click", () => {
              finish(false);
            });
            dialog.addEventListener("keydown", (event) => {
              if (event.key === "Escape") {
                finish(false);
              }
            });
            noButton.focus();
          });
        }

        function askMetaEmailType(centreName) {
          return new Promise((resolve) => {
            const dialog = document.createElement("div");
            const message = document.createElement("p");
            const actions = document.createElement("div");
            const initiateButton = document.createElement("button");
            const campaignButton = document.createElement("button");
            const followUpButton = document.createElement("button");
            const newButton = document.createElement("button");
            const cancelButton = document.createElement("button");
            let resolved = false;

            dialog.className = "email-confirm-dialog text-body grid gap-16 email-confirm-dialog--choice";
            dialog.setAttribute("role", "dialog");
            dialog.setAttribute("aria-modal", "true");
            dialog.setAttribute("aria-label", "Choose email template");
            message.textContent = "Choose email type for " + centreName + ".";
            actions.className = "email-confirm-dialog__actions flex justify-end gap-8 email-confirm-dialog__actions--grid";
            initiateButton.type = "button";
            initiateButton.textContent = "Initiate";
            campaignButton.type = "button";
            campaignButton.textContent = "Campaign";
            followUpButton.type = "button";
            followUpButton.textContent = "Follow up";
            newButton.type = "button";
            newButton.textContent = "New";
            cancelButton.type = "button";
            cancelButton.textContent = "Cancel";
            actions.append(initiateButton, campaignButton, followUpButton, newButton, cancelButton);
            dialog.append(message, actions);
            const blocker = mountBlockingDialog(dialog);

            const finish = (value) => {
              if (resolved) {
                return;
              }

              resolved = true;
              blocker.remove();
              resolve(value);
            };

            initiateButton.addEventListener("click", () => finish("initiate"));
            campaignButton.addEventListener("click", () => finish("campaign"));
            followUpButton.addEventListener("click", () => finish("follow-up"));
            newButton.addEventListener("click", () => finish("new"));
            cancelButton.addEventListener("click", () => finish(null));
            dialog.addEventListener("keydown", (event) => {
              if (event.key === "Escape") {
                finish(null);
              }
            });
            initiateButton.focus();
          });
        }

        function askMetaEmailText(centreName, initialContent) {
          return new Promise((resolve) => {
            const dialog = document.createElement("div");
            const title = document.createElement("p");
            const headingLabel = document.createElement("label");
            const headingInput = document.createElement("input");
            const primaryLabel = document.createElement("label");
            const primaryInput = document.createElement("textarea");
            const actions = document.createElement("div");
            const cancelButton = document.createElement("button");
            const continueButton = document.createElement("button");
            let resolved = false;

            dialog.className = "email-confirm-dialog text-body grid gap-16 email-confirm-dialog--form";
            dialog.setAttribute("role", "dialog");
            dialog.setAttribute("aria-modal", "true");
            dialog.setAttribute("aria-label", "Email advert text");
            title.textContent = "Emailing " + centreName + ".";
            headingLabel.textContent = "Heading";
            headingInput.type = "text";
            headingInput.value = initialContent?.headingText || "";
            primaryLabel.textContent = "Primary text";
            primaryInput.rows = 5;
            primaryInput.value = initialContent?.primaryText || "";
            actions.className = "email-confirm-dialog__actions flex justify-end gap-8";
            cancelButton.type = "button";
            cancelButton.textContent = "Cancel";
            continueButton.type = "button";
            continueButton.textContent = "Continue";
            actions.append(cancelButton, continueButton);
            dialog.append(title, headingLabel, headingInput, primaryLabel, primaryInput, actions);
            const blocker = mountBlockingDialog(dialog);

            const finish = (value) => {
              if (resolved) {
                return;
              }

              resolved = true;
              blocker.remove();
              resolve(value);
            };

            continueButton.addEventListener("click", () => {
              finish({
                headingText: headingInput.value.trim(),
                primaryText: primaryInput.value.trim(),
              });
            });
            cancelButton.addEventListener("click", () => finish(null));
            dialog.addEventListener("keydown", (event) => {
              if (event.key === "Escape") {
                finish(null);
              }
            });
            headingInput.focus();
          });
        }

        function askMetaEmailNew(centreName) {
          return new Promise((resolve) => {
            const dialog = document.createElement("div");
            const title = document.createElement("p");
            const subjectLabel = document.createElement("label");
            const subjectInput = document.createElement("input");
            const bodyLabel = document.createElement("label");
            const bodyInput = document.createElement("textarea");
            const actions = document.createElement("div");
            const cancelButton = document.createElement("button");
            const continueButton = document.createElement("button");
            let resolved = false;

            dialog.className = "email-confirm-dialog text-body grid gap-16 email-confirm-dialog--form";
            dialog.setAttribute("role", "dialog");
            dialog.setAttribute("aria-modal", "true");
            dialog.setAttribute("aria-label", "New email");
            title.textContent = "Emailing " + centreName + ".";
            subjectLabel.textContent = "Subject";
            subjectInput.type = "text";
            subjectInput.value = "";
            bodyLabel.textContent = "Body";
            bodyInput.rows = 8;
            // The "Kia ora <names>," greeting is prepended when the email is
            // opened in the mail app, so the body field starts empty here.
            bodyInput.value = "";
            actions.className = "email-confirm-dialog__actions flex justify-end gap-8";
            cancelButton.type = "button";
            cancelButton.textContent = "Cancel";
            continueButton.type = "button";
            continueButton.textContent = "Continue";
            actions.append(cancelButton, continueButton);
            dialog.append(title, subjectLabel, subjectInput, bodyLabel, bodyInput, actions);
            const blocker = mountBlockingDialog(dialog);

            const finish = (value) => {
              if (resolved) {
                return;
              }

              resolved = true;
              blocker.remove();
              resolve(value);
            };

            continueButton.addEventListener("click", () => {
              finish({
                subject: subjectInput.value.trim(),
                body: bodyInput.value,
              });
            });
            cancelButton.addEventListener("click", () => finish(null));
            dialog.addEventListener("keydown", (event) => {
              if (event.key === "Escape") {
                finish(null);
              }
            });
            subjectInput.focus();
          });
        }

        function addBusinessDays(startDate, days) {
          const date = new Date(startDate);
          let added = 0;

          while (added < days) {
            date.setDate(date.getDate() + 1);
            const day = date.getDay();

            if (day !== 0 && day !== 6) {
              added += 1;
            }
          }

          return date;
        }

        function formatNzDate(date) {
          return date.toLocaleDateString("en-NZ", {
            day: "numeric",
            month: "long",
            year: "numeric",
          });
        }

        function firstNameOnly(name) {
          return String(name || "").trim().split(/\\s+/)[0] || "";
        }

        // Builds the greeting line from the contact names, e.g.
        // "Paula and Colleen" or "Paula". With nobody to name it is the
        // service's own name, or "there" when that isn't known either.
        // De-duplicates so a shared name is not repeated.
        function joinGreetingNames(names, serviceName) {
          const firstNames = [];
          (names || []).forEach((name) => {
            const first = firstNameOnly(name);
            if (first && firstNames.indexOf(first) === -1) {
              firstNames.push(first);
            }
          });

          if (firstNames.length === 0) {
            return String(serviceName || "").replace(/\\s+/g, " ").trim() || "there";
          }

          if (firstNames.length === 1) {
            return firstNames[0];
          }

          return firstNames.slice(0, -1).join(", ") + " and " + firstNames[firstNames.length - 1];
        }

        function buildTemplatedEmailBody(template, context) {
          const replacements = {
            "<greeting_names>": joinGreetingNames([context.headTeacher, context.administrator], context.centreName),
            "<kindergarten_name>": context.kindergartenName || context.centreName,
            "<heading_text>": context.headingText,
            "<primary_text>": context.primaryText,
            "<add_three_business_days_from_today>": formatNzDate(addBusinessDays(new Date(), 3)),
          };

          return Object.entries(replacements).reduce(
            (body, [placeholder, value]) => body.replaceAll(placeholder, value),
            template,
          );
        }

        function buildMailtoHref(email, subject, body) {
          return "mailto:" + String(email).replace(/[\\r\\n]/g, "") + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
        }

        async function readMetaEmailContent(centreKey) {
          const response = await fetch("/api/meta-email-content/" + encodeURIComponent(centreKey));

          if (!response.ok) {
            return { headingText: "", primaryText: "" };
          }

          const payload = await response.json();

          return payload.content || { headingText: "", primaryText: "" };
        }

        async function saveMetaEmailContent(centreKey, content) {
          const response = await fetch("/api/meta-email-content/" + encodeURIComponent(centreKey), {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(content),
          });

          return response.ok;
        }

        function openEmailHref(href) {
          window.location.href = href;
        }

        document.addEventListener("click", async (event) => {
          const target = event.target;

          if (!(target instanceof HTMLElement)) {
            return;
          }

          const emailConfirm = target.closest("[data-email-confirm]");

          if (emailConfirm instanceof HTMLAnchorElement) {
            event.preventDefault();
            const centreName = emailConfirm.getAttribute("data-centre-name") || "this centre";
            const centreKey = emailConfirm.getAttribute("data-centre-key") || "";
            const notificationId =
              emailConfirm.getAttribute("data-notification-id") ||
              emailConfirm.closest("[data-meta-notification-id]")?.getAttribute("data-meta-notification-id") ||
              "";
            const selectedType = await askMetaEmailType(centreName);

            if (!selectedType) {
              return;
            }

            let sentNoteText =
              selectedType === "campaign"
                ? "Email sent for campaign"
                : selectedType === "follow-up"
                  ? "Email sent for follow up"
                  : selectedType === "new"
                    ? "New email sent"
                    : "Email sent for initiating";

            if (selectedType === "initiate") {
              openEmailHref(emailConfirm.getAttribute("data-initiate-href") || emailConfirm.href);
            } else if (selectedType === "new") {
              const greetingNames = joinGreetingNames([
                emailConfirm.getAttribute("data-head-teacher") || "",
                emailConfirm.getAttribute("data-administrator") || "",
              ], centreName);
              const newEmail = await askMetaEmailNew(centreName);

              if (!newEmail) {
                return;
              }

              // Prepend the "Kia ora <names>," greeting only when opening the
              // email in the mail app, not in the dialog body field itself.
              const body = "Kia ora " + greetingNames + ",\\n\\n" + newEmail.body;

              // Record the subject and full body in the saved note so the
              // history shows exactly what new email was sent to the centre.
              sentNoteText = "New email sent"
                + (newEmail.subject ? ": " + newEmail.subject : "")
                + "\\n\\n" + body;

              openEmailHref(buildMailtoHref(
                emailConfirm.getAttribute("data-contact-email") || "",
                newEmail.subject,
                body,
              ));
            } else {
              const existingContent = centreKey ? await readMetaEmailContent(centreKey) : { headingText: "", primaryText: "" };
              const content = await askMetaEmailText(centreName, existingContent);

              if (!content) {
                return;
              }

              // Persist the typed heading/primary text so the next email for
              // this centre reopens with it pre-filled. A failed save must not
              // block the email from opening with what was just typed.
              if (centreKey) {
                try {
                  await saveMetaEmailContent(centreKey, content);
                } catch (error) {
                  // Non-fatal: continue with the in-memory content.
                }
              }

              const context = {
                centreName,
                kindergartenName: emailConfirm.getAttribute("data-kindergarten-name") || centreName,
                headTeacher: emailConfirm.getAttribute("data-head-teacher") || "",
                administrator: emailConfirm.getAttribute("data-administrator") || "",
                headingText: content.headingText,
                primaryText: content.primaryText,
              };
              const template = selectedType === "campaign" ? campaignEmailTemplate : followUpEmailTemplate;
              const subject = selectedType === "campaign" ? "Facebook advert campaign" : "Facebook advert follow up";

              openEmailHref(buildMailtoHref(
                emailConfirm.getAttribute("data-contact-email") || "",
                subject,
                buildTemplatedEmailBody(template, context),
              ));
            }

            setTimeout(async () => {
              const confirmed = await askEmailSentConfirmation(centreName);

              if (!confirmed || !notificationId) {
                return;
              }

              const response = await fetch("/api/meta-recommendation-notes", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ notificationId, text: sentNoteText }),
              });

              if (!response.ok) {
                return;
              }

              const payload = await response.json();
              const notification = document.querySelector('[data-meta-notification-id="' + CSS.escape(notificationId) + '"]');
              const notesList = notification?.querySelector("[data-meta-notes]");

              if (notesList instanceof HTMLOListElement && payload.note) {
                notesList.prepend(createMetaNoteElement(payload.note));
              }

              await loadMetaHistoryPage(1);
            }, 0);

            return;
          }

          const addNoteButton = target.closest("[data-meta-note-add]");

          if (addNoteButton instanceof HTMLButtonElement) {
            event.preventDefault();
            const notification = addNoteButton.closest("[data-meta-notification-id]");
            const textInput = notification?.querySelector("[data-meta-note-text]");

            if (notification instanceof HTMLElement && textInput instanceof HTMLTextAreaElement) {
              await saveMetaNote(notification, textInput);
            }

            return;
          }

          const analyticsNoteButton = target.closest("[data-analytics-meta-note]");

          if (analyticsNoteButton instanceof HTMLButtonElement) {
            event.preventDefault();
            event.stopPropagation();
            openMetaNoteModal(getMetaNoteButtonContext(analyticsNoteButton));

            return;
          }

          const deleteNoteButton = target.closest("[data-meta-note-delete]");

          if (deleteNoteButton instanceof HTMLButtonElement) {
            event.preventDefault();
            const note = deleteNoteButton.closest("[data-meta-note-id]");
            const id = note?.getAttribute("data-meta-note-id") || "";

            if (note instanceof HTMLLIElement && id) {
              const response = await fetch("/api/meta-recommendation-notes/" + encodeURIComponent(id) + "/delete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({}),
              });

              if (response.ok) {
                setMetaNoteDeletedState(note, true);
                document.querySelector('[data-latest-meta-note-row][data-meta-note-id="' + CSS.escape(String(id)) + '"]')?.remove();
              }
            }

            return;
          }

          const restoreNoteButton = target.closest("[data-meta-note-restore]");

          if (restoreNoteButton instanceof HTMLButtonElement) {
            event.preventDefault();
            const note = restoreNoteButton.closest("[data-meta-note-id]");
            const id = note?.getAttribute("data-meta-note-id") || "";

            if (note instanceof HTMLLIElement && id) {
              const response = await fetch("/api/meta-recommendation-notes/" + encodeURIComponent(id) + "/restore", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({}),
              });

              if (response.ok) {
                setMetaNoteDeletedState(note, false);
              }
            }

            return;
          }

          const latestNoteEditButton = target.closest("[data-latest-meta-note-edit]");

          if (latestNoteEditButton instanceof HTMLButtonElement) {
            event.preventDefault();
            const row = latestNoteEditButton.closest("[data-latest-meta-note-row]");

            if (row instanceof HTMLTableRowElement) {
              setLatestMetaNoteEditing(row, true);
            }

            return;
          }

          const latestNoteCancelButton = target.closest("[data-latest-meta-note-cancel]");

          if (latestNoteCancelButton instanceof HTMLButtonElement) {
            event.preventDefault();
            const row = latestNoteCancelButton.closest("[data-latest-meta-note-row]");

            if (row instanceof HTMLTableRowElement) {
              setLatestMetaNoteEditing(row, false);
            }

            return;
          }

          const latestNoteSaveButton = target.closest("[data-latest-meta-note-save]");

          if (latestNoteSaveButton instanceof HTMLButtonElement) {
            event.preventDefault();
            const row = latestNoteSaveButton.closest("[data-latest-meta-note-row]");

            if (row instanceof HTMLTableRowElement) {
              await saveLatestMetaNote(row);
            }

            return;
          }

          const dismissNotificationButton = target.closest("[data-meta-notification-dismiss]");

          if (dismissNotificationButton instanceof HTMLButtonElement) {
            event.preventDefault();
            const notification = dismissNotificationButton.closest("[data-meta-notification-id]");
            const notificationId = notification instanceof HTMLElement ? getMetaNotificationId(notification) : "";

            if (notification instanceof HTMLElement && notificationId) {
              const response = await fetch("/api/meta-recommendation-notifications/dismiss", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ notificationId }),
              });

              if (response.ok) {
                const historyRow = document.querySelector('[data-meta-history-row][data-notification-id="' + CSS.escape(notificationId) + '"]');
                const historyStatus = historyRow?.querySelector("[data-meta-history-status]");

                if (historyStatus instanceof HTMLTableCellElement) {
                  historyStatus.textContent = "Dismissed";
                }

                notification.remove();
                await loadMetaHistoryPage(1);
              }
            }

            return;
          }

          const historyPageButton = target.closest("[data-meta-history-page]");

          if (historyPageButton instanceof HTMLButtonElement) {
            event.preventDefault();
            const page = Number.parseInt(historyPageButton.getAttribute("data-meta-history-page") || "1", 10);

            if (!Number.isNaN(page)) {
              await loadMetaHistoryPage(page);
            }

            return;
          }

          const historyRow = target.closest("[data-meta-history-row]");

          if (historyRow instanceof HTMLTableRowElement && !target.closest("a, button, textarea, input, label, select")) {
            createMetaRecommendationFromHistoryRow(historyRow);
            return;
          }

          const openButton = target.closest("[data-open-panel]");

          if (openButton instanceof HTMLButtonElement) {
            event.preventDefault();
            void openPanel(openButton);
            return;
          }

          const fullscreenButton = target.closest("[data-fullscreen-toggle]");

          if (fullscreenButton instanceof HTMLButtonElement) {
            event.preventDefault();
            void toggleFullscreen();
            return;
          }

          const printButton = target.closest("[data-print-page]");

          if (printButton instanceof HTMLButtonElement) {
            event.preventDefault();
            window.print();
            return;
          }

          const printModeButton = target.closest("[data-print-mode]");

          if (printModeButton instanceof HTMLButtonElement) {
            event.preventDefault();
            const mode = printModeButton.getAttribute("data-print-mode") || "";

            document.documentElement.dataset.printMode = mode;
            window.print();
            window.setTimeout(() => {
              if (document.documentElement.dataset.printMode === mode) {
                delete document.documentElement.dataset.printMode;
              }
            }, 1000);
            return;
          }

          const row = target.closest("[data-row-href]");

          if (row instanceof HTMLTableRowElement && !target.closest("a, button, textarea, input, label")) {
            const href = row.getAttribute("data-row-href");

            if (href) {
              selectAnalyticsRow(row);
              rememberAnalyticsScrollTop();
              let openerNavigated = false;

              try {
                if (window.opener && !window.opener.closed) {
                  window.opener.location.href = href;
                  try { window.opener.focus(); } catch (error) {}
                  openerNavigated = true;
                }
              } catch (error) {}

              if (!openerNavigated) {
                window.location.href = href;
              }
            }
          }
        });

        document.addEventListener("fullscreenchange", setFullscreenButtonState);
        window.addEventListener("afterprint", () => {
          delete document.documentElement.dataset.printMode;
        });
        window.addEventListener("storage", (event) => {
          if (event.key !== "marketing-helper-ai.meta-note-saved" || !event.newValue) {
            return;
          }

          try {
            const payload = JSON.parse(event.newValue);
            syncSavedMetaNote(payload.note);
          } catch (error) {}
        });

        document.addEventListener("change", (event) => {
          const target = event.target;

          if (!(target instanceof HTMLSelectElement) || !target.matches("[data-meta-history-centre-filter], [data-meta-history-kind-filter]")) {
            return;
          }

          void loadMetaHistoryPage(1);
        });

        document.addEventListener("keydown", async (event) => {
          const target = event.target;

          if (event.key === "Escape" && document.querySelector("[data-meta-note-modal]")) {
            closeMetaNoteModal();
            return;
          }

          if (!(target instanceof HTMLTextAreaElement) || !target.matches("[data-meta-note-text]")) {
            return;
          }

          if (event.key !== "Enter" || event.shiftKey) {
            return;
          }

          event.preventDefault();
          const notification = target.closest("[data-meta-notification-id]");

          if (notification instanceof HTMLElement) {
            await saveMetaNote(notification, target);
          }
        });

        restoreAnalyticsScrollTop();
        void loadMetaHistoryPage(1);
        setFullscreenButtonState();
      })();
    </script>
  `;
}

function renderWaitlistChartScript() {
  return `
    <script>
      (() => {
        if (!window.Chart) {
          return;
        }

        // Chart colours follow the active theme's CSS tokens (app.css /
        // themes.css); the fallbacks are the default theme's values. They are
        // re-read, and the charts redrawn, when the theme changes.
        const rootStyle = getComputedStyle(document.documentElement);
        function token(name, fallback) {
          return rootStyle.getPropertyValue(name).trim() || fallback;
        }
        const printGridColor = "#e2e2e2";
        const printTickColor = "#000000";
        const charts = [];
        let screenGridColor;
        let screenTickColor;
        let colorMap;
        let sliceBorderColor;
        let palette;

        function readThemeColors() {
          screenGridColor = token("--color-chart-grid", "rgba(212, 212, 212, 0.12)");
          screenTickColor = token("--color-chart-text", "#d4d4d4");
          colorMap = {
            short: token("--color-wait-short", "#7fbe6f"),
            typical: token("--color-wait-typical", "#4bc2c3"),
            longRunning: token("--color-wait-long", "#eeaf38"),
            veryLongRunning: token("--color-wait-very-long", "#fb3640"),
          };
          colorMap.green = colorMap.short;
          colorMap.blue = colorMap.typical;
          colorMap.orange = colorMap.longRunning;
          colorMap.red = colorMap.veryLongRunning;
          sliceBorderColor = token("--color-panel-bg", "#050505");
          palette = [colorMap.short, colorMap.typical, colorMap.longRunning, colorMap.veryLongRunning, "#9d8fe3", screenTickColor];
        }

        function resolveColor(key, fallbackIndex) {
          return colorMap[key] || palette[fallbackIndex % palette.length];
        }

        function isPrinting() {
          return window.matchMedia?.("print").matches || document.documentElement.classList.contains("is-printing");
        }

        function getChartTextColor() {
          return isPrinting() ? printTickColor : screenTickColor;
        }

        function getChartGridColor() {
          return isPrinting() ? printGridColor : screenGridColor;
        }

        function readConfig(script) {
          try {
            return JSON.parse(script.textContent || "{}");
          } catch (error) {
            return null;
          }
        }

        function createBarConfig(config) {
          return {
            type: "bar",
            data: {
              labels: config.labels,
              datasets: [{
                data: config.values,
                backgroundColor: colorMap.short,
                borderColor: token("--color-active-soft", "#d8f79a"),
                borderWidth: 1,
              }],
            },
            options: {
              animation: false,
              indexAxis: "y",
              maintainAspectRatio: false,
              plugins: {
                legend: { display: false },
                tooltip: {
                  callbacks: {
                    label: (context) => config.meta?.[context.dataIndex] || String(context.raw),
                  },
                },
              },
              scales: {
                x: {
                  beginAtZero: true,
                  grid: { color: getChartGridColor() },
                  ticks: { color: getChartTextColor(), precision: 0 },
                },
                y: {
                  grid: { display: false },
                  ticks: { color: getChartTextColor(), autoSkip: false },
                },
              },
            },
          };
        }

        function createStackedBarConfig(config) {
          return {
            type: "bar",
            data: {
              labels: config.labels,
              datasets: (config.datasets || []).map((dataset, index) => ({
                label: dataset.label,
                data: dataset.values,
                backgroundColor: resolveColor(dataset.color, index),
                borderColor: sliceBorderColor,
                borderWidth: 1,
              })),
            },
            options: {
              animation: false,
              indexAxis: "y",
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  position: "bottom",
                  labels: { color: getChartTextColor(), boxWidth: 10 },
                },
              },
              scales: {
                x: {
                  stacked: true,
                  beginAtZero: true,
                  grid: { color: getChartGridColor() },
                  ticks: { color: getChartTextColor(), precision: 0 },
                },
                y: {
                  stacked: true,
                  grid: { display: false },
                  ticks: { color: getChartTextColor(), autoSkip: false },
                },
              },
            },
          };
        }

        function createDoughnutConfig(config) {
          return {
            type: "doughnut",
            data: {
              labels: config.labels,
              datasets: [{
                data: config.values,
                backgroundColor: config.values.map((_, index) => config.colors?.[index] || palette[index % palette.length]),
                borderColor: sliceBorderColor,
                borderWidth: 2,
              }],
            },
            options: {
              animation: false,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  position: "right",
                  labels: { color: getChartTextColor(), boxWidth: 10 },
                },
                tooltip: {
                  callbacks: {
                    label: (context) => config.meta?.[context.dataIndex] || String(context.raw),
                  },
                },
              },
            },
          };
        }

        function renderCharts() {
          readThemeColors();

          for (const chart of charts.splice(0)) {
            chart?.destroy();
          }

          for (const script of document.querySelectorAll("script[data-waitlist-chart]")) {
            const chartId = script.getAttribute("data-waitlist-chart");
            const canvas = chartId ? document.getElementById(chartId) : null;
            const config = readConfig(script);

            if (!(canvas instanceof HTMLCanvasElement) || !config) {
              continue;
            }

            const chartConfig =
              config.kind === "doughnut"
                ? createDoughnutConfig(config)
                : config.kind === "stackedBar"
                  ? createStackedBarConfig(config)
                  : createBarConfig(config);

            new Chart(canvas, chartConfig);
            charts.push(Chart.getChart(canvas));
          }
        }

        renderCharts();
        document.addEventListener("themechange", renderCharts);

        function applyPrintChartColors(printMode) {
          document.documentElement.classList.toggle("is-printing", printMode);

          for (const chart of charts) {
            if (!chart) {
              continue;
            }

            const textColor = printMode ? printTickColor : screenTickColor;
            const gridColor = printMode ? printGridColor : screenGridColor;
            const scales = chart.options.scales || {};

            for (const scale of Object.values(scales)) {
              if (scale?.ticks) {
                scale.ticks.color = textColor;
              }

              if (scale?.grid && scale.grid.display !== false) {
                scale.grid.color = gridColor;
              }
            }

            const legendLabels = chart.options.plugins?.legend?.labels;

            if (legendLabels) {
              legendLabels.color = textColor;
            }

            chart.update("none");
          }
        }

        window.addEventListener("beforeprint", () => applyPrintChartColors(true));
        window.addEventListener("afterprint", () => applyPrintChartColors(false));

        const printMedia = window.matchMedia?.("print");

        if (printMedia?.addEventListener) {
          printMedia.addEventListener("change", (event) => applyPrintChartColors(event.matches));
        }
      })();
    </script>
  `;
}

export function renderAppShell(
  snapshotSet: LatestSnapshotSet | null,
  options: AppShellOptions = {},
) {
  const selectedWindowKey = resolveWindowKey(options.selectedWindowKey);
  const serviceSort = resolveServiceSort(options.serviceSort);
  const selectedCentreKey = options.selectedCentreKey ?? null;
  const slt = resolveSlt(options.slt, options.centreContacts ?? []);
  const focusPanelId = options.focusPanelId ?? null;
  const centreHistory = options.centreHistory ?? [];
  const annualHistory = options.annualHistory ?? [];
  const waitlistSnapshotSet = options.waitlistSnapshotSet ?? snapshotSet;
  const waitlistReport = options.waitlistReport ?? null;
  const waitlistSection = resolveWaitlistSection(options.waitlistSection);
  const googleAnalyticsSection = resolveGoogleAnalyticsSection(options.googleAnalyticsSection);
  const googleAnalyticsRange = resolveGoogleAnalyticsRangeSelection({
    mode: options.googleAnalyticsRangeMode,
    fromMonth: options.googleAnalyticsFromMonth,
    fromYear: options.googleAnalyticsFromYear,
    toMonth: options.googleAnalyticsToMonth,
    toYear: options.googleAnalyticsToYear,
  });
  const metaConfigStatus = options.metaConfigStatus ?? null;
  const googleAnalyticsConfigStatus = options.googleAnalyticsConfigStatus ?? null;
  const googleAnalyticsSnapshot = options.googleAnalyticsSnapshot ?? null;
  const snapshotRefreshStatus = options.snapshotRefreshStatus ?? "idle";
  const panelContent = PANEL_DEFINITIONS.map((panel) => ({
    id: panel.id,
    title: panel.title,
    className: panel.className,
    actions: buildPanelActions(
      panel.id,
      selectedCentreKey,
      selectedWindowKey,
      serviceSort,
      focusPanelId,
      googleAnalyticsRange,
      snapshotRefreshStatus,
      panel.id === "enrolment-quality" && options.enrolmentQuality
        ? renderEnrolmentQualityHeaderActions(options.enrolmentQuality)
        : panel.id === "analytics" && snapshotSet?.snapshots.length
          ? renderPdfPrintAction(`/api/analytics/pdf?${new URLSearchParams({ window: selectedWindowKey, sort: serviceSort, ...(slt ? { slt } : {}) }).toString()}`, "Download Infocare Analytics as a PDF to print")
          : panel.id === "waitlist" && waitlistReport
            ? renderPdfPrintAction("/api/waitlist/pdf", "Download Waitlist Quality as a PDF to print")
            : "",
      panel.id === "analytics" ? slt : null,
    ),
    meta:
      panel.id === "analytics"
        ? `
            <span>source ${snapshotSet?.source ?? "none"}</span>
            <span>${snapshotSet ? formatTimestamp(snapshotSet.createdAt) : "pending"}</span>
          `
        : panel.id === "enrolment-quality"
          ? `<span>% full roll by month</span>`
        : panel.id === "notes"
          ? `<span>${options.metaRecommendationNotes?.length ?? 0} active notes</span>`
        : panel.id === "meta-ads"
          ? `<span>${options.metaAdsDashboardData?.latestPullAt ? `last Meta pull ${formatTimestamp(options.metaAdsDashboardData.latestPullAt)}` : "no pull yet"}</span>`
          : panel.id === "waitlist"
            ? `<span>${waitlistReport?.generatedAt ? `report ${formatTimestamp(waitlistReport.generatedAt)}` : `last pulled ${formatDaysSince(waitlistSnapshotSet?.createdAt)}`}</span>`
            : panel.id === "google-analytics"
              ? `<span>${googleAnalyticsSnapshot ? `range ${formatGoogleAnalyticsRangeLabel(googleAnalyticsSnapshot)}` : "no snapshot"}</span>`
              : "",
    children:
      panel.id === "analytics"
        ? renderAnalyticsTable(snapshotSet, selectedCentreKey, selectedWindowKey, serviceSort, options.centreContacts ?? [], options.metaAdsDashboardData, slt)
        : panel.id === "enrolment-quality"
          ? options.enrolmentQuality
            ? renderEnrolmentQualityBody(options.enrolmentQuality)
            : `<p class="text-empty">Enrolment Quality is not available.</p>`
        : panel.id === "notes"
          ? renderNotesPanel(options.metaRecommendationNotes ?? [])
        : panel.id === "waitlist"
          ? renderWaitlistQualityPanel(
              waitlistSnapshotSet,
              waitlistReport,
              focusPanelId === "waitlist",
              selectedCentreKey,
              selectedWindowKey,
              serviceSort,
              focusPanelId === "waitlist" ? waitlistSection : null,
            )
        : panel.id === "meta-ads"
          ? renderMetaAdsPanel(
              snapshotSet,
              selectedWindowKey,
              metaConfigStatus,
              options.metaAdsDashboardData,
              options.metaRecommendationNotifications ?? [],
              options.metaRecommendationNotificationCount,
              options.metaRecommendationNotes ?? [],
              options.centreContacts ?? [],
            )
        : panel.id === "google-analytics"
          ? renderGoogleAnalyticsPanel(
              googleAnalyticsSnapshot,
              googleAnalyticsConfigStatus,
              snapshotSet,
              options.metaAdsDashboardData,
              selectedCentreKey,
              selectedWindowKey,
              serviceSort,
              focusPanelId === "google-analytics" ? googleAnalyticsSection : null,
              googleAnalyticsRange,
            )
          : renderAiChatPanel(
              snapshotSet,
              selectedCentreKey,
              selectedWindowKey,
              centreHistory,
              annualHistory,
              options.latestMetaRecommendationNotesForCentre ?? [],
              serviceSort,
              options.enrolmentQuality ?? null,
              options.metaResponseSummary ?? null,
            ),
  }));
  const layout = renderLayout({
    panels: panelContent,
    focusPanelId,
  });
  const documentTitle = buildDocumentTitle(focusPanelId);

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(documentTitle)}</title>
    <link rel="icon" href="/favicon.ico" type="image/png" />
    <link rel="stylesheet" href="/vendor/bootstrap-icons.css" />
    <link rel="stylesheet" href="/app.css" />
    <link rel="stylesheet" href="/themes.css" />
    ${THEME_HEAD_SCRIPT}
  </head>
  <body class="app-shell-body">
    <aside class="nav-rail flex flex-col items-center gap-6" aria-label="Primary navigation">
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/" aria-label="Back to landing" title="Landing"><i class="bi bi-house-door" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted nav-rail__item--current" href="/app" aria-label="Online Marketing dashboard" title="Online Marketing" aria-current="page"><i class="bi bi-bar-chart-line" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/tasks" aria-label="Tasks" title="Tasks"><i class="bi bi-check2-square" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/one-pager" aria-label="Info Sheets" title="Info Sheets"><i class="bi bi-file-earmark-richtext" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/image-generator" aria-label="Image Generator" title="Image Generator"><i class="bi bi-image" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/jd" aria-label="Job Descriptions" title="Job Descriptions"><i class="bi bi-file-earmark-person" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/budget" aria-label="Budget" title="Budget"><i class="bi bi-piggy-bank" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/comms" aria-label="Online Communications dashboard" title="Online Communications"><i class="bi bi-envelope-paper" aria-hidden="true"></i></a>
      <a class="nav-rail__item inline-flex items-center justify-center text-muted" href="/wiki" aria-label="Things To Know" title="Things To Know"><i class="bi bi-journal-bookmark" aria-hidden="true"></i></a>
    </aside>
    ${renderSnapshotOutcomeBanner(options.snapshotRefreshOutcome ?? null)}
    ${renderIntegrationErrorBanner(options.integrationError ?? null)}
    ${layout}
    <script src="/vendor/chart.umd.js"></script>
    ${renderWaitlistChartScript()}
    ${renderAiChatScript()}
    ${renderBreakoutScript()}
    ${renderSnapshotRefreshScript()}
    ${renderEnrolmentQualityScript()}
    ${renderPromptToolsScript()}
  </body>
</html>`;
}
