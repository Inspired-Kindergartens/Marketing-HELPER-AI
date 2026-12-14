import "./load-env.js";
import { formatDotenvLine, setDotenvValues } from "./env-file.js";
import { mkdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { basename, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Fastify from "fastify";
import multipart from "@fastify/multipart";
import { z } from "zod";

import { buildAiChatMessages, buildDeterministicChatAnswer, type AiChatHistoryMessageInput } from "./ai/chat.js";
import { buildHistoryChatMemory, findMentionedCentres } from "./ai/chat-memory.js";
import { runLocalChat, streamLocalChat, AiClientError } from "./ai/client.js";
import {
  buildBuiltinCommsAnswer,
  buildCommsAiChatMessages,
  buildCommsAiDashboardContext,
  buildLocalCommunicationsGrounding,
  isLocalCommunicationsPrompt,
} from "./ai/comms-context.js";
import { buildBuiltinTasksAnswer, buildTasksAiChatMessages, buildTasksAiDashboardContext } from "./ai/tasks-context.js";
import { buildAiDashboardContext, buildDashboardSystemPrompt } from "./ai/context.js";
import {
  buildLiveInfocareGrounding,
  formatLiveInfocareAnswer,
  buildUnresolvedLiveInfocareGrounding,
  isLiveInfocarePrompt,
  resolvePendingLiveInfocarePrompt,
  planLiveInfocareRequest,
  runLiveInfocareRequest,
} from "./ai/infocare-live.js";
import { RECOMMENDED_AI_MODEL, readAiConfig, type AiConfig } from "./ai/config.js";
import { buildChatDocumentPrompt, extractChatDocument } from "./ai/document-reader.js";
import {
  clearSnapshotRefreshOutcome,
  getSnapshotRefreshState,
  markSnapshotRefreshAcknowledged,
  recordSnapshotRefreshOutcome,
  tickWeeklySnapshotRefresh,
} from "./analytics/background-snapshot.js";
import { ensureWeeklyAnalyticsSnapshot, refreshAnalyticsSnapshot } from "./analytics/snapshot.js";
import { resolveWindowKey, resolveWindowStartDate } from "./analytics/windows.js";
import { prisma } from "./db.js";
import { BACKUP_DIR, MIN_PASSPHRASE_LENGTH, createBackup, validatePassphrase } from "./backup.js";
import { renderBackupPage } from "./ui/backup-page.js";
import { getGoogleAnalyticsConfig, readGoogleAnalyticsConfigStatus } from "./google-analytics/config.js";
import {
  ensureDailyGoogleAnalyticsSnapshot,
  ensureGoogleAnalyticsMonthlySnapshots,
  getGoogleAnalyticsMonthRanges,
} from "./google-analytics/refresh.js";
import { syncStoredCentreReferences } from "./infocare/centre-sync.js";
import { readWaitlistDiscoveryReport } from "./infocare/waitlist-report.js";
import { ensureWeeklyWaitlistReport, refreshWaitlistReport } from "./infocare/waitlist-refresh.js";
import { createInfocareClient, getInfocareEnv } from "./infocare/client.js";
import { appendInfocareAuditEvent } from "./infocare/audit-log.js";
import { renderInfocareLoginPage } from "./ui/infocare-login-page.js";
import { getFormstackConfig, readFormstackConfigStatus } from "./formstack/config.js";
import { refreshFormstackData } from "./formstack/refresh.js";
import { getMailchimpConfig, readMailchimpConfigStatus } from "./mailchimp/config.js";
import { ensureDailyMailchimpSnapshot, refreshMailchimpSnapshot } from "./mailchimp/refresh.js";
import { getMetaConfig, readMetaConfigStatus } from "./meta/config.js";
import { refreshMetaAds } from "./meta/refresh.js";
import { findMetaResponseGrounding, readMetaResponseSummaries, tickMetaAdvertReviews } from "./meta/advert-review.js";
import {
  readCentreReferences,
  readCentreSnapshotHistory,
  readLatestAnalyticsSnapshotSet,
  readOpenCentreReferences,
  type LatestSnapshotSet,
} from "./storage/analytics-store.js";
import {
  addMonths,
  buildEnrolmentQualityGrounding,
  buildEnrolmentQualityRows,
  buildOrganisationRollRow,
  capacityFromAmPm,
  monthKey,
  ORGANISATION_ROW_KEY,
  resolveRollSort,
  resolveRollWindowKey,
  rollSignalForRow,
  ROLL_HISTORY_MONTHS,
  sortEnrolmentQualityRows,
  withOperatingCapacity,
  type RollSort,
  type RollWindowKey,
} from "./analytics/enrolment-quality.js";
import {
  applyOperatingCapacityChanges,
  isValidMonth,
  readCentreMonthlyRolls,
  readOperatingCapacities,
  type OperatingCapacityInput,
} from "./storage/enrolment-quality-store.js";
import { getRollHistoryProgress, runRollHistorySync } from "./infocare/roll-history.js";
import { renderEnrolmentQualityBody, type EnrolmentQualityView } from "./ui/enrolment-quality-panel.js";
import { enrolmentQualityPdfFilename, generateEnrolmentQualityPdfBuffer } from "./ui/enrolment-quality-pdf.js";
import { generateSectorPdfBuffer, sectorPdfFilename, selectSectorPrintCentres } from "./ui/sector-pdf.js";
import { analyticsPdfFilename, generateAnalyticsPdfBuffer } from "./ui/analytics-pdf.js";
import { generateWaitlistPdfBuffer, waitlistPdfFilename } from "./ui/waitlist-pdf.js";
import { matchCentreContact, readSeniorTeacherList, readSeniorTeacherListStats } from "./storage/centre-contact-store.js";
import { readCentreContacts, readCentreStaff, readNewestStaffLists } from "./storage/centre-people-store.js";
import { centreStaffPdfFilename, generateCentreStaffPdfBuffer } from "./ui/centre-staff-pdf.js";
import { runStaffListSync } from "./infocare/staff-list-sync.js";
import { filterBySlt, listSltNames, resolveSlt, sltTotalName } from "./analytics/slt-filter.js";
import {
  addGeneralChatMessage,
  buildGeneralChatMemory,
  buildGeneralChatMessages,
  createGeneralChatConversation,
  createGeneralChatGroup,
  deleteGeneralChatConversation,
  deleteGeneralChatGroup,
  deleteGeneralChatMessage,
  getGeneralChatPageData,
  renameGeneralChatGroup,
  updateGeneralChatConversation,
  readGeneralChatHistory,
} from "./storage/general-chat-store.js";
import {
  aggregateGoogleAnalyticsSnapshots,
  readGoogleAnalyticsRangeSnapshot,
  readGoogleAnalyticsRangeSnapshots,
  readLatestGoogleAnalyticsDailySnapshot,
} from "./storage/google-analytics-store.js";
import { readMetaAdsDashboardData } from "./storage/meta-store.js";
import { readFormstackDashboardData } from "./storage/formstack-store.js";
import { readMailchimpDashboardData } from "./storage/mailchimp-store.js";
import { readPostmarkDashboardData, readPostmarkWebhookCheck } from "./storage/postmark-store.js";
import {
  buildMetaRecommendationNotificationInputs,
  countMetaRecommendationNotifications,
  dismissMetaRecommendationNotification,
  type MetaRecommendationNotificationInput,
  readLatestMetaRecommendationNotesForCentre,
  readMetaNotificationHistoryPage,
  readMetaRecommendationNotifications,
  syncMetaRecommendationNotifications,
  upsertMetaRecommendationNotification,
} from "./storage/meta-recommendation-notifications-store.js";
import {
  createMetaRecommendationNote,
  readActiveMetaRecommendationNotes,
  readLatestMetaRecommendationNotesForNotification,
  restoreMetaRecommendationNote,
  softDeleteMetaRecommendationNote,
  updateMetaRecommendationNote,
} from "./storage/meta-recommendation-notes-store.js";
import {
  readMetaEmailContent,
  upsertMetaEmailContent,
} from "./storage/meta-email-content-store.js";
import {
  renderAiChatMessages,
  renderAppShell,
  renderMetaRecommendationNotePopup,
  renderMetaNotificationHistoryPagination,
  renderMetaNotificationHistoryRows,
  resolveDefaultAnalyticsCentreKey,
  resolveServiceSort,
} from "./ui/app-shell.js";
import { renderCommsAppShell, VALID_COMMS_PANEL_IDS } from "./ui/comms-app-shell.js";
import { renderPostmarkMessageList } from "./ui/comms/postmark-panel.js";
import { ingestPostmarkEvent, isPostmarkSourceIp, verifyBasicAuth } from "./postmark/webhook.js";
import { readCloudflareSyncConfig, syncPostmarkEventsFromCloudflare } from "./postmark/cloudflare-sync.js";
import {
  POSTMARK_ALERT_AMBER_DAYS,
  POSTMARK_ALERT_RED_DAYS,
  renderLandingIntelligenceFeed,
  renderLandingPage, renderReminders,
} from "./ui/landing-page.js";
import type { PostmarkAlert } from "./ui/landing-page.js";
import {
  addLandingIntelligenceSearchText,
  getLandingIntelligenceFeed,
  readLandingIntelligenceSearchTexts,
  refreshLandingIntelligenceFeed,
  removeLandingIntelligenceSearchText,
  startLandingIntelligenceFeedLoop,
} from "./landing-intelligence.js";
import { renderGeneralChatPage } from "./ui/general-chat-page.js";
import {
  getDueAndOverdueTasks,
  listTasks,
  getTask,
  createTask,
  updateTask,
  setTaskStatus,
  deleteTask,
  addTaskNote,
  saveTaskNoteDraft,
  updateTaskNote,
  deleteTaskNote,
  addChecklistItem,
  updateChecklistItem,
  toggleChecklistItem,
  deleteChecklistItem,
  reorderChecklistItems,
  attachTaskToProject,
  saveTaskEmailDraft,
  createTaskAttachment,
  getTaskAttachment,
  deleteTaskAttachment,
} from "./storage/task-store.js";
import {
  listProjects,
  getProjectRollup,
  createProject,
  updateProject,
  deleteProject,
  createTaskGroup,
  deleteTaskGroup,
  addProjectMember,
  removeProjectMember,
} from "./storage/project-store.js";
import {
  listMembers,
  createMember,
  updateMember,
  setMemberActive,
  deleteMember,
  listEmailContactSuggestions,
} from "./storage/member-store.js";
import { renderTasksAppShell, resolveTasksFocusPanelId } from "./ui/tasks-app-shell.js";
import { renderReadmePage } from "./ui/readme-page.js";
import {
  listJobDescriptions,
  getJobDescription,
  createJobDescription,
  JD_OTHER_LOCATION_KEY,
  updateJobDescription,
  deleteJobDescription,
  duplicateJobDescription,
  listTitleProfiles,
  listCentreProfiles,
  getGlobalSettings,
  updateGlobalSettings,
  upsertCentreProfile,
  upsertTitleProfile,
  saveBlurb,
  listBlurbVersions,
  restoreBlurbVersion,
  listBlurbsForCentre,
  listRecentBlurbsAcrossCentres,
  listIntroParagraphExamples,
  listKnowledgeDocsForCentre,
  getGenericKnowledgeDoc,
  upsertKnowledgeDoc,
  getAgreementStatus,
  type RoleSection,
} from "./storage/jd-store.js";
import { renderJdAppShell, resolveJdFocusPanelId } from "./ui/jd-app-shell.js";
import { buildImmovableBoilerplateHtml, buildJdBlurbChatMessages, buildJdIntroChatMessages } from "./ai/jd-context.js";
import { generateJdPdfBuffer, jdPdfFilename } from "./ui/jd/jd-pdf.js";
import {
  applyWikiTagging,
  reorderWikiCategories,
  createWikiArticle,
  createWikiCategory,
  deleteWikiArticle,
  deleteWikiCategory,
  duplicateWikiArticle,
  getWikiArticle,
  listWikiArticles,
  listWikiCategories,
  listWikiCategoriesWithCounts,
  renameWikiCategory,
  updateWikiArticle,
  wikiHtmlToPlainText,
  setWikiArticleArchived,
  countArchivedWikiArticles,
} from "./storage/wiki-store.js";
import { buildWikiTaggingChatMessages, parseWikiTaggingResponse } from "./ai/wiki-context.js";
import { assertModelAnswers, ensureAiRunning, findOllamaExecutable, isAiReady, isModelReady } from "./ai/runtime.js";
import { renderWikiAppShell, resolveWikiFocusPanelId } from "./ui/wiki-app-shell.js";
import { renderSnippetsAppShell } from "./ui/snippets-app-shell.js";
import {
  createCodeSnippet,
  deleteCodeSnippet,
  duplicateCodeSnippet,
  getCodeSnippet,
  listCodeSnippetCategories,
  listCodeSnippetCategoriesWithCounts,
  createCodeSnippetCategory,
  renameCodeSnippetCategory,
  deleteCodeSnippetCategory,
  listCodeSnippets,
  updateCodeSnippet,
} from "./storage/code-snippet-store.js";
import { buildSnippetsAiChatMessages, buildSnippetsAiContext } from "./ai/snippets-context.js";
import { renderSubscriptionsAppShell } from "./ui/subscriptions-app-shell.js";
import {
  createSubscription,
  createSubscriptionCategory,
  deleteSubscription,
  deleteSubscriptionCategory,
  duplicateSubscription,
  getSubscription,
  listSubscriptionCategoriesWithCounts,
  listSubscriptions,
  markSubscriptionUsed,
  renameSubscriptionCategory,
  updateSubscription,
} from "./storage/subscription-store.js";
import { buildRetrievalQuery } from "./ai/chat.js";
import {
  buildHelpGrounding,
  getHelpKbStatus,
  indexWikiArticles,
  syncHelpKbIfStale,
  type HelpGrounding,
  type HelpGroundingOptions,
  type HelpKbConfig,
} from "./storage/help-kb-store.js";
import { syncWebsitePages } from "./website-kb/site-pages.js";
import {
  answerWebsitePageList,
  buildWebsiteGrounding,
  getWebsiteKbStatus,
  indexWebsiteWiki,
  markWebsitePagesRead,
  type WebsiteGroundingOptions,
  type WebsiteKbConfig,
} from "./website-kb/store.js";
import { renderSectorAppShell } from "./ui/sector-app-shell.js";
import { BudgetRateError } from "./budget/exchange-rate.js";
import { syncBudgetMetaSpend } from "./budget/meta-sync.js";
import { readBudgetOutcomeMonths } from "./budget/outcomes.js";
import { buildBudgetGrounding, buildBudgetReport, budgetReminderMonth, financialYearOf, isBudgetPrompt, monthName, nzMonthOf } from "./analytics/budget.js";
import { nzDateTime } from "./ui/report-pdf.js";
import { renderBudgetAppShell, renderBudgetFragments, type BudgetPageData } from "./ui/budget-app-shell.js";
import { budgetPdfFilename, renderBudgetPdf } from "./ui/budget-pdf.js";
import {
  copyActiveBudgetSubscriptions,
  createBudgetExpense,
  createBudgetFutureSpend,
  createBudgetSubscription,
  deleteBudgetExpense,
  deleteBudgetExpenseCategory,
  deleteBudgetFutureCategory,
  deleteBudgetFutureSpend,
  deleteBudgetSubscription,
  dismissBudgetReminder,
  endBudgetSubscription,
  ensureBudgetYear,
  findBudgetSubscriptionIdByName,
  markBudgetFutureSpendBought,
  readAllBudgetYearData,
  readBudgetReminderDismissals,
  readBudgetSubscriptionNames,
  readBudgetYearData,
  readBudgetYears,
  readLatestManualBudgetExpenseAddedAt,
  readManualBudgetExpensesAddedSince,
  renameBudgetExpenseCategory,
  renameBudgetFutureCategory,
  setBudgetAdditional,
  setBudgetCategoryProjected,
  updateBudgetExpense,
  updateBudgetFutureSpend,
  updateBudgetSubscription,
  updateBudgetYearSettings,
} from "./storage/budget-store.js";
import { renderSectorCentrePromotions } from "./ui/sector/sector-centre-panel.js";
import {
  addSectorPromotion,
  deleteSectorPromotion,
  endSectorPromotion,
  getSectorCentre,
  listSectorCentres,
  listSectorCrawlRuns,
  updateSectorCentre,
} from "./storage/sector-store.js";
import {
  getSectorSyncProgress,
  lastSectorSyncCompletedAt,
  markInterruptedSectorRuns,
  runSectorSync,
  syncSectorIfStale,
  type SectorSyncConfig,
} from "./sector/sync.js";
import {
  buildSectorAiChatMessages,
  buildSectorAiContext,
  buildSectorFallbackAnswer,
  planSectorAnswer,
} from "./ai/sector-context.js";
import { THEME_HEAD_SCRIPT } from "./ui/theme.js";
import { registerImageAiRoutes } from "./image-ai/routes.js";
import { registerImageGeneratorRoutes } from "./image-ai/generator-routes.js";
import { registerPromptToolsRoutes } from "./prompt-tools/routes.js";
import { createSlotImageGenerator, createSlotImageRegenerator } from "./image-ai/photo-slot.js";
import { aiImageStore } from "./storage/ai-image-store.js";
import { imageGeneratorSettingsStore } from "./storage/image-generator-store.js";
import { registerOnePagerRoutes } from "./one-pager/routes.js";
import { onePagerStore } from "./storage/one-pager-store.js";
import { checkStaffPhotos, raiseMissingTeamPhotoTask } from "./one-pager/staff-photo.js";
import { completeStaffPhotoTask, readOpenStaffPhotoTasks, staffPhotoStore } from "./storage/staff-photo-store.js";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("127.0.0.1"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().min(1),
  AUTO_WEEKLY_SNAPSHOT: z
    .string()
    .trim()
    .transform((value) => value.toLowerCase() === "true")
    .default(false),
  INFOCAREUSER: z.string().trim().min(1),
  INFOCAREPASS: z.string().trim().min(1),
  INFOCARE_BASE_URL: z
    .string()
    .url()
    .default("https://infocare.digiweb.net.nz/charley/servlet/RubyServlet"),
  META_USER_ID: z.string().trim().default(""),
  META_ACCESS_TOKEN: z.string().trim().default(""),
  META_AD_ACCOUNT_ID: z.string().trim().default(""),
  GOOGLE_ANALYTICS_PROPERTY_ID: z.string().trim().default(""),
  GOOGLE_ANALYTICS_OAUTH_PATH: z.string().trim().default("OAuth.json"),
  GOOGLE_ANALYTICS_TOKEN_PATH: z.string().trim().default("google-oauth-token.json"),
  GOOGLE_ANALYTICS_REFRESH_TOKEN: z.string().trim().default(""),
  AI_PROVIDER: z.enum(["builtin", "ollama"]).default("builtin"),
  AI_BASE_URL: z.string().url().default("http://127.0.0.1:11434"),
  AI_CHAT_MODEL: z.string().trim().default(RECOMMENDED_AI_MODEL),
  AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(300000).default(60000),
  // Small embedding model for the AI chats' help knowledge retrieval.
  AI_EMBED_MODEL: z.string().trim().default("nomic-embed-text"),
  // AI images (OpenAI): a blank model falls back to the default in image-ai/config.ts.
  OPENAI_API_KEY: z.string().trim().default(""),
  AI_IMAGE_MODEL: z.string().trim().default(""),
  AI_TRANSCRIBE_MODEL: z.string().trim().default(""),
  POSTMARK_WEBHOOK_BASIC_AUTH: z.string().trim().default(""),
  POSTMARK_SERVER_TOKEN: z.string().trim().default(""),
  CLOUDFLARE_SYNC_URL: z
    .string()
    .trim()
    .default("https://postmark-webhook-events.marketing-884.workers.dev"),
  // Accept either the underscored name or the original hyphenated env key.
  CLOUDFLARE_SYNC_TOKEN: z.string().trim().default(""),
  MAILCHIMP_API_KEY: z.string().trim().default(""),
  MAILCHIMP_SERVER_PREFIX: z.string().trim().default(""),
  FORMSTACK_API_TOKEN: z.string().trim().default(""),
});

const env = envSchema.parse(process.env);
const aiConfig = readAiConfig(env);
getInfocareEnv(process.env);
const metaConfigStatus = readMetaConfigStatus(env);
const googleAnalyticsConfigStatus = readGoogleAnalyticsConfigStatus(env);
const mailchimpConfigStatus = readMailchimpConfigStatus(env);
const formstackConfigStatus = readFormstackConfigStatus(env);

if (env.HOST !== "127.0.0.1" && env.HOST.toLowerCase() !== "localhost") {
  throw new Error(`Refusing to start with non-local HOST "${env.HOST}". Use 127.0.0.1.`);
}

const app = Fastify({
  logger: env.NODE_ENV !== "test",
});

const TASK_ATTACHMENT_MAX_BYTES = 25 * 1024 * 1024;
const TASK_ATTACHMENT_DIR = join("uploads", "task-attachments");

await app.register(multipart, {
  limits: {
    files: 1,
    fileSize: TASK_ATTACHMENT_MAX_BYTES,
  },
});

registerImageAiRoutes(app, { env, store: aiImageStore });
// The Image Generator page: the same image feature and the same stored pictures.
registerImageGeneratorRoutes(app, {
  env,
  store: aiImageStore,
  settings: imageGeneratorSettingsStore,
  // The same kindergartens as the Info Sheets list.
  centres: async () => (await onePagerStore.listCentres()).map((centre) => centre.name),
});

// Info Sheets. The About us draft runs on the app's one chat model, called
// the way the Job Description intro is: thinking off, a longer wait.
const ONE_PAGER_AI_TIMEOUT_MS = 120000;

// The "Improve prompt" button on every AI input: the same one chat model,
// called the same way. Only the words in the input are sent to it.
registerPromptToolsRoutes(app, {
  runChat: async (messages) => {
    if (!(await ensureAiRunning(aiConfig, app.log))) {
      throw new AiClientError("The local AI server isn't running and couldn't be started.", 503);
    }
    return runLocalChat({ ...aiConfig, AI_TIMEOUT_MS: ONE_PAGER_AI_TIMEOUT_MS }, messages, { think: false });
  },
});
registerOnePagerRoutes(app, {
  store: onePagerStore,
  warmAi: () => void ensureAiRunning(aiConfig, app.log),
  runChat: async (messages) => {
    if (!(await ensureAiRunning(aiConfig, app.log))) {
      throw new AiClientError("The local AI server isn't running and couldn't be started.", 503);
    }
    return runLocalChat({ ...aiConfig, AI_TIMEOUT_MS: ONE_PAGER_AI_TIMEOUT_MS }, messages, { think: false });
  },
  // AI generated pictures for a photo slot come from the image feature, the
  // only code that talks to OpenAI; the info sheet code is just handed this.
  generateImage: createSlotImageGenerator(env),
  regenerateImage: createSlotImageRegenerator(env),
  staffPhoto: { check: () => checkStaffPhotos(staffPhotoStore), openTasks: readOpenStaffPhotoTasks, photoRemoved: (centreKey) => raiseMissingTeamPhotoTask(staffPhotoStore, centreKey), photoAdded: completeStaffPhotoTask },
  // Greeting names are the same people as the Marketing page's emails greet:
  // Infocare's head teacher and administrator. A kindergarten with no
  // administrator in Infocare is greeted by its head teacher alone.
  contactNames: async (centre) => {
    const contact = (await readCentreContacts()).find((candidate) => candidate.centreKey === centre.centreKey);
    return contact ? [contact.headTeacher, contact.administrator] : [];
  },
  // The list's people columns, from the same source. The senior leader is the
  // uploaded workbook's Key Senior Teacher column.
  people: async (centres) => {
    const contacts = new Map((await readCentreContacts()).map((contact) => [contact.centreKey, contact]));
    return Object.fromEntries(
      centres.flatMap((centre) => {
        const contact = contacts.get(centre.centreKey);
        return contact
          ? [[centre.centreKey, { seniorLeader: contact.keySeniorTeacher, headTeacher: contact.headTeacher, administrator: contact.administrator }]]
          : [];
      }),
    );
  },
  // The Notes panel shows the kindergarten's notes from the Meta notes
  // storage (every note on it, whatever page it was written on). A note added
  // here, or an email that was sent, is kept there too, as advert reviews
  // are: a notification row under a fixed id carries the centre, so it shows
  // wherever that kindergarten's notes show.
  notes: {
    list: async (centre) => {
      const history = await readMetaNotificationHistoryPage({ centreKey: centre.centreKey, kind: "Note", pageSize: 100 });
      return history.rows.flatMap((row) => (row.noteId == null ? [] : [{ id: row.noteId, heading: row.heading, text: row.message, at: row.occurredAt }]));
    },
    edit: async (id, text) => void (await updateMetaRecommendationNote(id, text)),
    add: async (centre, text) => {
      const notificationId = `info-sheet-${centre.centreKey}`;
      await upsertMetaRecommendationNotification({
        notificationId,
        centreKey: centre.centreKey,
        centreName: centre.name,
        windowKey: "info-sheet",
        recommendation: "Info sheet",
        message: `${centre.name}: info sheet notes and emails.`,
        priority: 0,
        openPlaces: 0,
        actionableWaitlist: 0,
        waitlistCount: 0,
        replacementPressure: 0,
        activeCampaignCount: 0,
        spend30d: 0,
      });
      await createMetaRecommendationNote({ notificationId, text });
    },
  },
});

// Team photo upkeep also runs daily without the page being opened, so the
// task reaches the Tasks page and the landing reminders by itself. It reads
// stored data only (the Infocare staff lists the monthly roll check stores).
const STAFF_PHOTO_STARTUP_DELAY_MS = 90_000;
const STAFF_PHOTO_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;
if (env.NODE_ENV !== "test") {
  const run = () => {
    void checkStaffPhotos(staffPhotoStore)
      .then((result) => {
        if (result.created.length) app.log.info({ tasks: result.created }, "Info sheets: team photo tasks raised");
      })
      .catch((error) => app.log.warn({ error }, "Info sheets: team photo check failed"));
  };
  setTimeout(run, STAFF_PHOTO_STARTUP_DELAY_MS).unref();
  setInterval(run, STAFF_PHOTO_CHECK_INTERVAL_MS).unref();
}

const VALID_PANEL_IDS = new Set(["analytics", "enrolment-quality", "waitlist", "meta-ads", "google-analytics", "notes", "chat"]);
const META_ADS_AUTO_REFRESH_MAX_AGE_MS = 24 * 60 * 60 * 1000;
let aiModelUpdateInProgress = false;
let aiModelUpdateStatus: {
  state: "idle" | "downloading" | "success" | "error";
  model: string;
  progress: number | null;
  detail: string | null;
} = { state: "idle", model: RECOMMENDED_AI_MODEL, progress: null, detail: null };

async function readGeneralChatStreamInput(request: { headers: Record<string, string | string[] | undefined>; body?: { prompt?: string }; parts?: () => AsyncIterable<unknown> }) {
  const contentType = String(request.headers["content-type"] ?? "").toLowerCase();

  if (!contentType.includes("multipart/form-data")) {
    return { prompt: String(request.body?.prompt ?? "").trim() };
  }

  let prompt = "";
  let documentPrompt: string | null = null;

  if (!request.parts) {
    throw new Error("Document upload support is not available.");
  }

  for await (const part of request.parts()) {
    const item = part as {
      type?: string;
      fieldname?: string;
      value?: unknown;
      filename?: string;
      mimetype?: string;
      toBuffer?: () => Promise<Buffer>;
    };

    if (item.type === "field" && item.fieldname === "prompt") {
      prompt = String(item.value ?? "").trim();
      continue;
    }

    if (item.type === "file" && item.fieldname === "document" && item.filename && item.toBuffer) {
      const document = await extractChatDocument({
        filename: item.filename,
        mimeType: item.mimetype,
        buffer: await item.toBuffer(),
      });
      documentPrompt = buildChatDocumentPrompt(prompt || "Read this document.", document);
    }
  }

  return {
    prompt,
    modelPrompt: documentPrompt ?? prompt,
    hasDocument: documentPrompt != null,
  };
}

function trackAiModelPullProgress(chunk: unknown) {
  const text = String(chunk);
  const percentMatches = text.match(/(\d{1,3})%/g);

  if (percentMatches?.length) {
    const percent = Number.parseInt(percentMatches[percentMatches.length - 1], 10);

    if (percent >= 0 && percent <= 100) {
      aiModelUpdateStatus = { ...aiModelUpdateStatus, progress: percent };
    }
  }

  const sizeMatches = text.match(/(\d+(?:\.\d+)?\s*[KMG]B)\s*\/\s*(\d+(?:\.\d+)?\s*[KMG]B)/g);

  if (sizeMatches?.length) {
    aiModelUpdateStatus = { ...aiModelUpdateStatus, detail: sizeMatches[sizeMatches.length - 1] };
  }
}

async function setDotenvValue(key: string, value: string) {
  setDotenvValues({ [key]: value });
}

async function readDotenvValue(key: string) {
  try {
    const content = await readFile(join(process.cwd(), ".env"), "utf8");
    const pattern = new RegExp(`^${key}=(.*)$`, "m");
    const match = content.match(pattern);

    return match?.[1]?.trim() || "";
  } catch {
    return "";
  }
}

async function deleteDotenvValue(key: string) {
  const envPath = join(process.cwd(), ".env");

  try {
    const content = await readFile(envPath, "utf8");
    const pattern = new RegExp(`^${key}=.*\\r?\\n?`, "m");
    await writeFile(envPath, content.replace(pattern, ""), "utf8");
  } catch {
    return;
  }
}

// Every Ollama the app starts or calls keeps its models in this one folder, so
// they aren't downloaded again for each Windows account. Set before anything
// starts Ollama; child processes inherit it.
process.env.OLLAMA_MODELS = join(process.cwd(), ".local", "ollama-models");

async function updateRecommendedAiModel() {
  if (aiModelUpdateInProgress) {
    return { started: false, inProgress: true, model: RECOMMENDED_AI_MODEL };
  }

  const currentModel = aiConfig.AI_CHAT_MODEL;
  const fallbackModel = process.env.AI_CHAT_MODEL_FALLBACK || await readDotenvValue("AI_CHAT_MODEL_FALLBACK");

  aiModelUpdateInProgress = true;
  aiModelUpdateStatus = { state: "downloading", model: RECOMMENDED_AI_MODEL, progress: null, detail: null };
  let pullError: string | null = null;
  const child = spawn(findOllamaExecutable() ?? "ollama", ["pull", RECOMMENDED_AI_MODEL], {
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });

  child.stdout.on("data", (chunk) => {
    trackAiModelPullProgress(chunk);
    app.log.info({ output: String(chunk).trim() }, "Ollama model update output");
  });
  child.stderr.on("data", (chunk) => {
    trackAiModelPullProgress(chunk);
    pullError = /Error: *([^\r\n]+)/.exec(String(chunk))?.[1]?.trim() ?? pullError;
    app.log.warn({ output: String(chunk).trim() }, "Ollama model update output");
  });
  child.on("error", (error) => {
    aiModelUpdateInProgress = false;
    aiModelUpdateStatus = {
      state: "error",
      model: RECOMMENDED_AI_MODEL,
      progress: null,
      detail: error instanceof Error ? error.message : "Ollama could not be started.",
    };
    app.log.error({ error }, "Ollama model update failed to start");
  });
  child.on("exit", (code) => {
    void (async () => {
      try {
        if (code === 0) {
          // Test before switching: a model that can't answer here must never
          // replace the working one, or cost the user their rollback model.
          aiModelUpdateStatus = { state: "downloading", model: RECOMMENDED_AI_MODEL, progress: 100, detail: "testing model" };
          try {
            await assertModelAnswers(aiConfig, RECOMMENDED_AI_MODEL);
          } catch (error) {
            if (!sameOllamaModel(RECOMMENDED_AI_MODEL, currentModel) && !sameOllamaModel(RECOMMENDED_AI_MODEL, fallbackModel)) {
              await removeOllamaModel(RECOMMENDED_AI_MODEL);
            }
            throw error;
          }

          if (currentModel !== RECOMMENDED_AI_MODEL) {
            await setDotenvValue("AI_CHAT_MODEL_FALLBACK", currentModel);
            process.env.AI_CHAT_MODEL_FALLBACK = currentModel;
          }
          await setDotenvValue("AI_CHAT_MODEL", RECOMMENDED_AI_MODEL);
          aiConfig.AI_CHAT_MODEL = RECOMMENDED_AI_MODEL;
          process.env.AI_CHAT_MODEL = RECOMMENDED_AI_MODEL;
          app.log.info({ model: RECOMMENDED_AI_MODEL }, "AI chat model updated");
          // Refresh the feed before reporting success so the reloaded landing page
          // no longer shows the upgrade card or the update button.
          // The model that was the backup before this update is no longer
          // needed: the model just replaced is the new backup. Remove it from
          // Ollama to free disk space. A failure is logged, never fatal.
          aiModelUpdateStatus = { state: "downloading", model: RECOMMENDED_AI_MODEL, progress: 100, detail: "removing old fallback" };
          if (fallbackModel) await removeOldFallbackModel(fallbackModel);
          aiModelUpdateStatus = { state: "downloading", model: RECOMMENDED_AI_MODEL, progress: 100, detail: "finalising" };
          await refreshLandingIntelligenceFeed(aiConfig, app.log).catch(() => undefined);
          aiModelUpdateStatus = { state: "success", model: RECOMMENDED_AI_MODEL, progress: 100, detail: null };
        } else {
          aiModelUpdateStatus = {
            state: "error",
            model: RECOMMENDED_AI_MODEL,
            progress: null,
            detail: `The download failed (${pullError ?? `code ${code}`}).`,
          };
          app.log.error({ code, model: RECOMMENDED_AI_MODEL }, "Ollama model update failed");
        }
      } catch (error) {
        aiModelUpdateStatus = {
          state: "error",
          model: RECOMMENDED_AI_MODEL,
          progress: null,
          detail: error instanceof Error ? error.message : "AI model update failed.",
        };
        app.log.error({ error, model: RECOMMENDED_AI_MODEL }, "Ollama model update failed");
      } finally {
        aiModelUpdateInProgress = false;
      }
    })();
  });

  return { started: true, inProgress: true, model: RECOMMENDED_AI_MODEL };
}

// Ollama treats "name" and "name:latest" as the same model.
function sameOllamaModel(left: string | null | undefined, right: string | null | undefined) {
  const normalise = (name: string) => (name.includes(":") ? name : `${name}:latest`).toLowerCase();
  return !!left && !!right && normalise(left) === normalise(right);
}

// Deletes a superseded fallback chat model from Ollama, unless anything in the
// app still uses it: the active model, the rollback backup or the help
// knowledge base's embedding model.
async function removeOldFallbackModel(model: string): Promise<void> {
  const inUse = [
    aiConfig.AI_CHAT_MODEL,
    process.env.AI_CHAT_MODEL_FALLBACK,
    RECOMMENDED_AI_MODEL,
    env.AI_EMBED_MODEL,
  ];
  if (inUse.some((name) => sameOllamaModel(name, model))) {
    app.log.info({ model }, "Old AI fallback model kept: still in use");
    return;
  }

  await removeOllamaModel(model);
}

async function removeOllamaModel(model: string): Promise<void> {
  await new Promise<void>((resolve) => {
    const child = spawn(findOllamaExecutable() ?? "ollama", ["rm", model], { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    child.stderr.on("data", (chunk) => {
      app.log.warn({ output: String(chunk).trim() }, "Ollama model removal output");
    });
    child.on("error", (error) => {
      app.log.error({ error, model }, "AI model removal failed to start");
      resolve();
    });
    child.on("exit", (code) => {
      if (code === 0) app.log.info({ model }, "AI model removed");
      else app.log.error({ code, model }, "AI model removal failed");
      resolve();
    });
  });
}

// A recommendation stays on the landing page until the user updates to it or
// dismisses it. The dismissal names the model, so a new recommendation shows again.
const AI_RECOMMENDATION_DISMISSED_KEY = "AI_MODEL_RECOMMENDATION_DISMISSED";

async function readAiModelReminder() {
  const { aiModel } = getLandingIntelligenceFeed();
  const dismissed =
    process.env[AI_RECOMMENDATION_DISMISSED_KEY] || (await readDotenvValue(AI_RECOMMENDATION_DISMISSED_KEY));

  return aiModel.isUpgrade && dismissed !== aiModel.recommendedModel
    ? { model: aiModel.recommendedModel, reason: aiModel.sellingPoint, confirm: aiModel.updatePrompt }
    : null;
}

// "No expenses added for <month>" on the landing page (budgetReminderMonth
// decides when). Fails soft: the landing page must still render.
async function readBudgetReminder() {
  try {
    const now = new Date();
    const since = new Date(now.getTime() - 70 * 24 * 60 * 60 * 1000);
    const [expenses, lastAdded] = await Promise.all([readManualBudgetExpensesAddedSince(since), readLatestManualBudgetExpenseAddedAt()]);
    const thisMonth = nzMonthOf(now);
    const lastMonth = nzMonthOf(new Date(Date.UTC(Number(thisMonth.slice(0, 4)), Number(thisMonth.slice(5, 7)) - 2, 15)));
    const dismissedMonths = await readBudgetReminderDismissals([lastMonth, thisMonth]);
    const month = budgetReminderMonth({ now, expenses, dismissedMonths });
    if (!month) return null;
    return { month, monthLabel: monthName(month), lastAddedAt: lastAdded ? nzDateTime(lastAdded) : null };
  } catch (error) {
    app.log.error({ error }, "Budget reminder check failed");
    return null;
  }
}

async function readLandingReminders() {
  const [reminders, agreementStatus, aiModelReminder, budgetReminder] = await Promise.all([
    getDueAndOverdueTasks(),
    getAgreementStatus(),
    readAiModelReminder(),
    readBudgetReminder(),
  ]);
  const ktcaReminder =
    agreementStatus.expired || agreementStatus.expiringSoon
      ? { expired: agreementStatus.expired, daysUntilExpiry: agreementStatus.daysUntilExpiry ?? 0 }
      : null;

  return { reminders, ktcaReminder, aiModelReminder, budgetReminder };
}

async function rollbackAiModel() {
  const fallbackModel = process.env.AI_CHAT_MODEL_FALLBACK || await readDotenvValue("AI_CHAT_MODEL_FALLBACK");

  if (!fallbackModel) {
    throw new Error("No AI model rollback fallback is configured.");
  }

  const currentModel = aiConfig.AI_CHAT_MODEL;

  await setDotenvValue("AI_CHAT_MODEL", fallbackModel);
  await setDotenvValue("AI_CHAT_MODEL_FALLBACK", currentModel);
  aiConfig.AI_CHAT_MODEL = fallbackModel;
  process.env.AI_CHAT_MODEL = fallbackModel;
  process.env.AI_CHAT_MODEL_FALLBACK = currentModel;
  // Rolling back says the recommended model wasn't wanted, so don't offer it again.
  if (currentModel === RECOMMENDED_AI_MODEL) {
    await setDotenvValue(AI_RECOMMENDATION_DISMISSED_KEY, currentModel);
    process.env[AI_RECOMMENDATION_DISMISSED_KEY] = currentModel;
  }
  void refreshLandingIntelligenceFeed(aiConfig, app.log);

  return { model: fallbackModel, fallbackModel: currentModel };
}

function isRecentMetaAdsSnapshot(latestPullAt: string | null | undefined, now = new Date()) {
  if (!latestPullAt) {
    return false;
  }

  const pulledAt = new Date(latestPullAt);

  if (Number.isNaN(pulledAt.getTime())) {
    return false;
  }

  return now.getTime() - pulledAt.getTime() < META_ADS_AUTO_REFRESH_MAX_AGE_MS;
}

async function refreshMetaAdsIfConfigured() {
  let metaConfig;

  try {
    metaConfig = getMetaConfig(env);
  } catch (error) {
    app.log.error({ error }, "Meta Ads auto-refresh blocked by missing server configuration");

    return;
  }

  try {
    const result = await refreshMetaAds(metaConfig);

    app.log.info(result, "Meta Ads auto-refresh completed");
    void syncBudgetMetaSpend(app.log);
    // New delivery data can end an advert run, so review straight away.
    void tickMetaAdvertReviews(app.log, { force: true });
  } catch (error) {
    app.log.error({ error }, "Meta Ads auto-refresh failed");
  }
}

const INTEGRATION_ERROR_MAX_LENGTH = 800;

function resolveIntegrationErrorFromQuery(raw: string | undefined, focusPanelId: string | null) {
  const trimmed = (raw ?? "").trim();

  if (!trimmed) {
    return null;
  }

  const source: "google-analytics" | "meta-ads" =
    focusPanelId === "meta-ads" ? "meta-ads" : "google-analytics";

  return {
    source,
    message: trimmed.slice(0, INTEGRATION_ERROR_MAX_LENGTH),
  };
}

function describeIntegrationError(source: "google-analytics" | "meta-ads" | "mailchimp" | "formstack", error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  const sourceLabel =
    source === "google-analytics"
      ? "Google Analytics"
      : source === "meta-ads"
        ? "Meta Ads"
        : source === "formstack"
          ? "Formstack"
          : "Mailchimp";

  if (/Missing\s+(Google Analytics|Meta Ads|Mailchimp|Formstack)\s+configuration/i.test(message)) {
    return `${sourceLabel} is not configured on the server. Check the .env values and restart.`;
  }

  if (
    source === "meta-ads" &&
    /Application request limit reached|request limit reached|"code":4\b|"error_subcode":150402[0-9]|Too many API requests|"is_transient":true/i.test(message)
  ) {
    return "Meta is rate-limiting requests (too many calls in a short window). Wait a minute or two and try the refresh again.";
  }

  if (
    source === "meta-ads" &&
    /Invalid OAuth access token|Session has expired|invalid_token|"code":190\b|"code":102\b/i.test(message)
  ) {
    return (
      "Meta access token is invalid or expired. Generate a new one: " +
      "Business Manager → Business Settings → Users → System Users → pick your System User → " +
      "Generate New Token → select your Meta App → scopes ads_read + business_management → " +
      "expiry Never → copy. Paste it into .env as META_ACCESS_TOKEN=\"...\" and restart the server. " +
      "(Short-lived fallback: developers.facebook.com/tools/explorer — lasts ~1 hour.)"
    );
  }

  if (
    /invalid_grant|Token has been expired or revoked|invalid_token|invalid_client/i.test(message)
  ) {
    return `${sourceLabel} credentials have expired or been revoked. Re-authorise the integration and try again.`;
  }

  if (/runReport failed with 403|insufficient(_| )?permissions|PERMISSION_DENIED/i.test(message)) {
    return `${sourceLabel} rejected the request: the service account or token lacks permission for this property.`;
  }

  if (/runReport failed with 429|rate(_| )?limit|too many requests/i.test(message)) {
    return `${sourceLabel} is rate-limiting requests. Wait a minute and try again.`;
  }

  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|fetch failed/i.test(message)) {
    return `Could not reach ${sourceLabel}. Check the server's internet connection and try again.`;
  }

  return `${sourceLabel} refresh failed. Check server logs for details.`;
}

function resolveCommsMetaAdsFilter(input?: string | null) {
  return input === "active-recent" ? "active-recent" : "all";
}

function getCurrentOrRecentMetaAdvertCentreKeys(metaAdsDashboardData: Awaited<ReturnType<typeof readMetaAdsDashboardData>> | null) {
  const relevantStatuses = new Set(["Active", "Learning", "Learning Limited", "Completed"]);

  return [...new Set(
    (metaAdsDashboardData?.currentAds ?? [])
      .filter((ad) => ad.centreKey != null && relevantStatuses.has(ad.status))
      .map((ad) => ad.centreKey as number),
  )];
}

async function ensureGoogleAnalyticsSnapshotIfConfigured() {
  let googleAnalyticsConfig;

  try {
    googleAnalyticsConfig = getGoogleAnalyticsConfig(env);
  } catch (error) {
    app.log.error(
      {
        error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
      },
      "Google Analytics snapshot blocked by missing server configuration",
    );

    return null;
  }

  try {
    const snapshot = await ensureDailyGoogleAnalyticsSnapshot(googleAnalyticsConfig);

    app.log.info(
      {
        propertyId: googleAnalyticsConfig.propertyId,
        snapshotDate: snapshot.snapshotDate,
        pulledAt: snapshot.pulledAt,
      },
      "Google Analytics daily snapshot ready",
    );

    return snapshot;
  } catch (error) {
    app.log.error(
      {
        error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
      },
      "Google Analytics daily snapshot failed",
    );

    return null;
  }
}

async function ensureMailchimpSnapshotIfConfigured() {
  let mailchimpConfig;

  try {
    mailchimpConfig = getMailchimpConfig(env);
  } catch (error) {
    app.log.error(
      {
        error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
      },
      "Mailchimp snapshot blocked by missing server configuration",
    );

    return null;
  }

  try {
    const result = await ensureDailyMailchimpSnapshot(mailchimpConfig);

    app.log.info(
      {
        serverPrefix: mailchimpConfig.serverPrefix,
        ...result,
      },
      "Mailchimp daily snapshot ready",
    );

    return result;
  } catch (error) {
    app.log.error(
      {
        error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
      },
      "Mailchimp daily snapshot failed",
    );

    return null;
  }
}

function formatMonthKey(date: Date) {
  return date.toISOString().slice(0, 7);
}

function getUtcDateOnly(value: Date) {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
}

function getGoogleAnalyticsDefaultRange(referenceDate = new Date()) {
  const endDate = getUtcDateOnly(referenceDate);
  const startDate = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), 1));

  return { startDate, endDate };
}

function parseGoogleAnalyticsMonthYear(monthInput?: string | null, yearInput?: string | null) {
  const month = Number.parseInt(String(monthInput ?? ""), 10);
  const year = Number.parseInt(String(yearInput ?? ""), 10);

  return Number.isInteger(month) && month >= 1 && month <= 12 && Number.isInteger(year)
    ? { month, year }
    : null;
}

function parseGoogleAnalyticsMonthKey(input?: string | null) {
  const match = String(input ?? "").match(/^(\d{4})-(\d{2})$/);

  return match ? { year: Number.parseInt(match[1], 10), month: Number.parseInt(match[2], 10) } : null;
}

function formatGoogleAnalyticsMonthQuery(year: number, month: number) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

function resolveGoogleAnalyticsMonthSelection(input: {
  gaRange?: string | null;
  gaFrom?: string | null;
  gaTo?: string | null;
  gaFromMonth?: string | null;
  gaFromYear?: string | null;
  gaToMonth?: string | null;
  gaToYear?: string | null;
}, referenceDate = new Date()) {
  const ranges = getGoogleAnalyticsMonthRanges(referenceDate);
  const firstRange = ranges[0];
  const lastRange = ranges.at(-1);
  const validMonths = new Set(ranges.map((range) => formatMonthKey(range.startDate)));
  const defaultRange = getGoogleAnalyticsDefaultRange(referenceDate);
  const defaultFrom = formatMonthKey(defaultRange.startDate);
  const defaultTo = formatMonthKey(defaultRange.endDate);
  const rawFrom =
    parseGoogleAnalyticsMonthYear(input.gaFromMonth, input.gaFromYear) ??
    parseGoogleAnalyticsMonthKey(input.gaFrom);
  const rawTo =
    parseGoogleAnalyticsMonthYear(input.gaToMonth, input.gaToYear) ??
    parseGoogleAnalyticsMonthKey(input.gaTo);
  const hasCompleteMonthRangeQuery =
    input.gaRange === "months" &&
    rawFrom != null &&
    rawTo != null;
  const fromMonth = rawFrom ? formatGoogleAnalyticsMonthQuery(rawFrom.year, rawFrom.month) : defaultFrom;
  const toMonth = rawTo ? formatGoogleAnalyticsMonthQuery(rawTo.year, rawTo.month) : defaultTo;
  const boundedFrom = validMonths.has(fromMonth) ? fromMonth : (firstRange ? formatMonthKey(firstRange.startDate) : defaultFrom);
  const boundedTo = validMonths.has(toMonth) ? toMonth : (lastRange ? formatMonthKey(lastRange.startDate) : defaultTo);

  if (boundedFrom > boundedTo) {
    const [year, month] = boundedTo.split("-").map(Number);

    return { fromMonth: month, fromYear: year, toMonth: month, toYear: year, mode: hasCompleteMonthRangeQuery ? "months" : "currentMonth" };
  }

  const [fromYear, fromMonthNumber] = boundedFrom.split("-").map(Number);
  const [toYear, toMonthNumber] = boundedTo.split("-").map(Number);

  return {
    fromMonth: fromMonthNumber,
    fromYear,
    toMonth: toMonthNumber,
    toYear,
    mode: hasCompleteMonthRangeQuery ? "months" : "currentMonth",
  };
}

function resolveGoogleAnalyticsSelectedDateRange(
  selection: ReturnType<typeof resolveGoogleAnalyticsMonthSelection>,
  referenceDate = new Date(),
) {
  if (selection.mode === "currentMonth") {
    return getGoogleAnalyticsDefaultRange(referenceDate);
  }

  const ranges = getGoogleAnalyticsMonthRanges(referenceDate);
  const fromMonth = formatGoogleAnalyticsMonthQuery(selection.fromYear, selection.fromMonth);
  const toMonth = formatGoogleAnalyticsMonthQuery(selection.toYear, selection.toMonth);
  const selected = ranges.filter((range) => {
    const monthKey = formatMonthKey(range.startDate);

    return monthKey >= fromMonth && monthKey <= toMonth;
  });
  const first = selected[0];
  const last = selected.at(-1);

  return first && last ? { startDate: first.startDate, endDate: last.endDate } : null;
}

function parseNumber(value: unknown, fallback = 0) {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseInteger(value: unknown, fallback = 0) {
  const parsed = Number.parseInt(String(value ?? ""), 10);

  return Number.isInteger(parsed) ? parsed : fallback;
}

function getMetaRecommendationPriority(recommendation: string) {
  if (recommendation === "Needs ads" || recommendation === "Prepare campaign") {
    return 3;
  }

  if (recommendation === "Ads active, monitor" || recommendation === "Review spend") {
    return 2;
  }

  return 1;
}

function parseMetaNotificationContext(input: {
  notificationId?: unknown;
  centreKey?: unknown;
  centreName?: unknown;
  windowKey?: unknown;
  recommendation?: unknown;
  heading?: unknown;
  message?: unknown;
  priority?: unknown;
  openPlaces?: unknown;
  actionableWaitlist?: unknown;
  waitlistCount?: unknown;
  replacementPressure?: unknown;
  activeCampaignCount?: unknown;
  spend30d?: unknown;
}): MetaRecommendationNotificationInput | null {
  const notificationId = String(input.notificationId ?? "").trim();
  const [, , parsedWindowKey, parsedCentreKey] = notificationId.split(":");
  const centreKey = parseInteger(input.centreKey, parseInteger(parsedCentreKey, 0));
  const recommendation = String(input.recommendation ?? input.heading ?? "").trim();
  const centreName = String(input.centreName ?? "").trim();
  const windowKey = String(input.windowKey ?? parsedWindowKey ?? "").trim();

  if (!notificationId || centreKey <= 0 || !centreName || !windowKey || !recommendation) {
    return null;
  }

  return {
    notificationId,
    centreKey,
    centreName,
    windowKey,
    recommendation,
    message: String(input.message ?? "").trim(),
    priority: parseInteger(input.priority, getMetaRecommendationPriority(recommendation)),
    openPlaces: parseInteger(input.openPlaces, 0),
    actionableWaitlist: parseInteger(input.actionableWaitlist, 0),
    waitlistCount: parseInteger(input.waitlistCount, 0),
    replacementPressure: parseInteger(input.replacementPressure, 0),
    activeCampaignCount: parseInteger(input.activeCampaignCount, 0),
    spend30d: parseNumber(input.spend30d, 0),
  };
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeXml(value: string) {
  return escapeHtml(value);
}

function cdata(value: string) {
  return `<![CDATA[${value.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;
}

function buildPostmarkRecentMessagesRss(input: {
  checkedAt: Date;
  weekStart: Date;
  relevantMessageCount: number;
  latestReceivedAt: string | null;
}) {
  const feedUrl = "http://127.0.0.1:3000/rss/postmark-recent-messages";
  const hasRecentMessages = input.relevantMessageCount > 0;
  const statusColor = hasRecentMessages ? "#166534" : "#b42318";
  const daysSinceLatest = input.latestReceivedAt
    ? Math.max(0, Math.floor((input.checkedAt.getTime() - new Date(input.latestReceivedAt).getTime()) / (24 * 60 * 60 * 1000)))
    : 7;
  const alertMessage = `ALERT: No emails have been sent from our website for ${daysSinceLatest} days`;
  const title = hasRecentMessages ? "Postmark Recent messages current" : alertMessage;
  const detail = hasRecentMessages
    ? `${input.relevantMessageCount} relevant Postmark email${input.relevantMessageCount === 1 ? "" : "s"} found in Recent messages in the past week.`
    : alertMessage;
  const latest = input.latestReceivedAt
    ? `Latest stored email activity: ${new Date(input.latestReceivedAt).toLocaleString("en-NZ")}.`
    : "No stored email activity exists yet.";
  // RSS readers render this HTML without our stylesheet, so the status colour
  // has to travel inline - the one deliberate inline style in the app.
  const description = `<p style="color:${statusColor};font-weight:700;">${escapeHtml(detail)}</p><p>${escapeHtml(latest)}</p>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Marketing Helper AI - Postmark Recent messages</title>
    <link>${escapeXml(feedUrl)}</link>
    <description>Webhook email health check for the Webmail Recent messages list.</description>
    <lastBuildDate>${input.checkedAt.toUTCString()}</lastBuildDate>
    <item>
      <title>${escapeXml(title)}</title>
      <link>${escapeXml(feedUrl)}</link>
      <guid isPermaLink="false">postmark-recent-messages:${input.weekStart.toISOString().slice(0, 10)}</guid>
      <pubDate>${input.checkedAt.toUTCString()}</pubDate>
      <category>${hasRecentMessages ? "ok" : "red"}</category>
      <description>${cdata(description)}</description>
    </item>
  </channel>
</rss>`;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Landing-page staleness alert for Postmark webhooks, derived from the same
// webhook check the Comms panel uses so there is one source of truth for when
// an event last arrived. Amber at 3 days, red at 7; a store that has never
// received an event is treated as red (nothing is flowing at all).
async function getPostmarkAlert(now = new Date()): Promise<PostmarkAlert | null> {
  try {
    const check = await readPostmarkWebhookCheck(now);
    if (!check.latestReceivedAt) {
      return { level: "red", daysSinceLastEvent: null };
    }

    const daysSinceLastEvent = Math.floor(
      (now.getTime() - new Date(check.latestReceivedAt).getTime()) / MS_PER_DAY,
    );
    if (daysSinceLastEvent >= POSTMARK_ALERT_RED_DAYS) {
      return { level: "red", daysSinceLastEvent };
    }
    if (daysSinceLastEvent >= POSTMARK_ALERT_AMBER_DAYS) {
      return { level: "amber", daysSinceLastEvent };
    }
    return null;
  } catch (error) {
    // The landing page must still render if the check fails.
    app.log.error({ error }, "Postmark landing alert check failed");
    return null;
  }
}

app.get("/", async (_request, reply) => {
  void tickWeeklySnapshotRefresh(app.log);
  const [landingReminders, postmarkAlert] = await Promise.all([readLandingReminders(), getPostmarkAlert()]);
  return reply
    .type("text/html; charset=utf-8")
    .send(
      renderLandingPage({
        ...landingReminders,
        intelligenceFeed: getLandingIntelligenceFeed(),
        postmarkAlert,
      }),
    );
});

app.get("/api/landing-intelligence", async (_request, reply) => {
  const cached = getLandingIntelligenceFeed();
  const isStale = !cached.generatedAt || (cached.nextRefreshAt != null && new Date(cached.nextRefreshAt).getTime() <= Date.now());

  if (cached.items.length > 0 && !isStale) {
    return reply.type("text/html; charset=utf-8").send(renderLandingIntelligenceFeed(cached));
  }

  void refreshLandingIntelligenceFeed(aiConfig, app.log);

  return reply.type("text/html; charset=utf-8").send(renderLandingIntelligenceFeed(cached));
});

app.get("/api/landing-intelligence/search-texts", async (_request, reply) => {
  return reply.type("application/json; charset=utf-8").send({
    ok: true,
    searchTexts: await readLandingIntelligenceSearchTexts(),
  });
});

app.get("/rss/postmark-recent-messages", async (_request, reply) => {
  const checkedAt = new Date();
  const weekStart = new Date(checkedAt.getTime() - 7 * 24 * 60 * 60 * 1000);
  const [recentDashboardData, allDashboardData] = await Promise.all([
    readPostmarkDashboardData({ fromDate: weekStart }),
    readPostmarkDashboardData(),
  ]);

  return reply.type("application/rss+xml; charset=utf-8").send(
    buildPostmarkRecentMessagesRss({
      checkedAt,
      weekStart,
      relevantMessageCount: recentDashboardData.relevantMessageCount,
      latestReceivedAt: allDashboardData.recentMessages[0]?.latestOccurredAt ?? null,
    }),
  );
});

app.post<{ Body: { text?: string } }>("/api/landing-intelligence/search-texts", async (request, reply) => {
  const body = z.object({ text: z.string().trim().min(1).max(180) }).parse(request.body ?? {});
  const searchTexts = await addLandingIntelligenceSearchText(body.text);
  const feed = await refreshLandingIntelligenceFeed(aiConfig, app.log, { force: true });

  return reply.type("application/json; charset=utf-8").send({
    ok: true,
    searchTexts,
    html: renderLandingIntelligenceFeed(feed),
  });
});

app.post<{ Body: { text?: string } }>("/api/landing-intelligence/search-texts/remove", async (request, reply) => {
  const body = z.object({ text: z.string().trim().min(1).max(180) }).parse(request.body ?? {});
  const searchTexts = await removeLandingIntelligenceSearchText(body.text);
  const feed = await refreshLandingIntelligenceFeed(aiConfig, app.log, { force: true });

  return reply.type("application/json; charset=utf-8").send({
    ok: true,
    searchTexts,
    html: renderLandingIntelligenceFeed(feed),
  });
});

app.get("/readme", async (_request, reply) => {
  return reply.type("text/html; charset=utf-8").send(await renderReadmePage());
});

// The Upload Contacts page became the landing page's Centre Staff dialog.
app.get("/contacts/upload", async (_request, reply) => reply.redirect("/"));

// Centre Staff, Download: every open kindergarten with its head teacher,
// administrator and other staff, from the stored Infocare staff lists.
app.get("/api/centre-staff/pdf", async (_request, reply) => {
  const now = new Date();
  const { sections, listsReceivedAt } = await readCentreStaff(now);
  const buffer = await generateCentreStaffPdfBuffer(sections, listsReceivedAt, now);
  return reply
    .type("application/pdf")
    .header("Content-Disposition", attachmentDownloadHeader(centreStaffPdfFilename(now)))
    .send(buffer);
});

// Infocare login: write-only. Neither route ever sends the username or password
// back to the browser; the AI has no route to them either.
app.get("/settings/infocare", async (_request, reply) => {
  const updatedAt = process.env.INFOCARE_LOGIN_UPDATED_AT?.trim();

  return reply.type("text/html; charset=utf-8").send(
    renderInfocareLoginPage({
      isConfigured: Boolean(process.env.INFOCAREUSER?.trim() && process.env.INFOCAREPASS?.trim()),
      updatedAt: updatedAt ? new Date(updatedAt).toLocaleString("en-NZ") : null,
    }),
  );
});

app.post<{ Body: { username?: unknown; password?: unknown } }>("/api/settings/infocare", async (request, reply) => {
  const username = typeof request.body?.username === "string" ? request.body.username.trim() : "";
  const password = typeof request.body?.password === "string" ? request.body.password.trim() : "";
  const fail = (code: number, error: string) => {
    reply.code(code);
    return reply.type("application/json; charset=utf-8").send({ ok: false, error });
  };

  if (!username || !password) {
    return fail(400, "Enter both a username and a password.");
  }

  try {
    formatDotenvLine("INFOCAREUSER", username);
    formatDotenvLine("INFOCAREPASS", password);
  } catch (error) {
    return fail(400, error instanceof Error ? error.message.replace(/^INFOCARE\w+/, "The login") : "The login cannot be stored.");
  }

  try {
    const client = createInfocareClient({ env: { ...process.env, INFOCAREUSER: username, INFOCAREPASS: password } });
    await client.request("get_centre_list");
  } catch {
    // Never relay Infocare's message: it may echo the submitted details.
    await appendInfocareAuditEvent({ at: new Date().toISOString(), event: "infocare_login_change", outcome: "rejected" }).catch(() => undefined);
    return fail(400, "Infocare did not accept this username and password. Nothing was changed.");
  }

  const updatedAt = new Date().toISOString();
  setDotenvValues({ INFOCAREUSER: username, INFOCAREPASS: password, INFOCARE_LOGIN_UPDATED_AT: updatedAt });
  // Infocare clients read process.env per request, so this takes effect immediately.
  process.env.INFOCAREUSER = username;
  process.env.INFOCAREPASS = password;
  process.env.INFOCARE_LOGIN_UPDATED_AT = updatedAt;
  await appendInfocareAuditEvent({ at: updatedAt, event: "infocare_login_change", outcome: "saved" }).catch(() => undefined);
  app.log.info("Infocare login changed from the settings page");

  return reply.type("application/json; charset=utf-8").send({ ok: true });
});

// Centre Staff, Upload: replaces the workbook that says which Senior Teacher
// looks after each kindergarten. The dialog shows the reply in place.
app.post("/api/centre-staff/senior-teachers", async (request, reply) => {
  const fail = (error: string) => reply.code(400).type("application/json; charset=utf-8").send({ ok: false, error });
  const file = await request.file();

  if (!file) {
    return fail("Choose a workbook to upload.");
  }

  if (extname(file.filename).toLowerCase() !== ".xlsx") {
    return fail("Upload an .xlsx workbook.");
  }

  const buffer = await file.toBuffer();
  const tempDir = join(process.cwd(), "uploads");
  const tempPath = join(tempDir, `contact-list-${randomUUID()}.xlsx`);

  await mkdir(tempDir, { recursive: true });
  await writeFile(tempPath, buffer);

  try {
    const parsed = await readSeniorTeacherListStats(tempPath);

    if (parsed.contacts.length === 0) {
      return fail("The workbook must include Kindergarten and Key Senior Teacher columns.");
    }

    await writeFile(join(process.cwd(), "centre-contact-list.xlsx"), buffer);
    void refreshLandingIntelligenceFeed(aiConfig, app.log);
    return reply.type("application/json; charset=utf-8").send({ ok: true, kindergartens: parsed.contacts.length });
  } finally {
    await unlink(tempPath).catch(() => undefined);
  }
});

// The model unloads when idle, so a reply can wait on a cold load. Every chat
// panel shows this in place of its pending text until the first chunk arrives.
async function announceModelLoad(writeEvent: (event: string, data: unknown) => void) {
  if (aiConfig.AI_PROVIDER === "ollama" && !(await isModelReady(aiConfig))) {
    writeEvent("status", { message: "Loading the AI model. This can take up to a minute..." });
  }
}

app.get<{ Querystring: { conversation?: string; group?: string } }>("/chat", async (request, reply) => {
  // Every AI-dependent page warms the local runtime the same way.
  void ensureAiRunning(aiConfig, app.log);

  const conversationId = Number.parseInt(String(request.query?.conversation ?? ""), 10);
  const groupId = Number.parseInt(String(request.query?.group ?? ""), 10);
  const data = await getGeneralChatPageData({
    selectedConversationId: Number.isInteger(conversationId) ? conversationId : null,
    selectedGroupId: Number.isInteger(groupId) && groupId > 0 ? groupId : null,
  });
  return reply.type("text/html; charset=utf-8").send(renderGeneralChatPage(data));
});

app.post<{ Body: { name?: string } }>("/api/general-chat/groups", async (request, reply) => {
  const name = String(request.body?.name ?? "").trim();
  if (!name) {
    reply.code(400);
    return { error: "Group name is required." };
  }

  const id = await createGeneralChatGroup(name);
  return { id };
});

app.patch<{ Params: { id: string }; Body: { name?: string } }>(
  "/api/general-chat/groups/:id",
  async (request, reply) => {
    const id = Number.parseInt(request.params.id, 10);
    const name = String(request.body?.name ?? "").trim();
    if (!Number.isInteger(id) || id <= 0) {
      reply.code(400);
      return { error: "Valid group id is required." };
    }
    if (!name) {
      reply.code(400);
      return { error: "Group name is required." };
    }

    await renameGeneralChatGroup(id, name);
    return { ok: true };
  },
);

app.delete<{ Params: { id: string } }>("/api/general-chat/groups/:id", async (request, reply) => {
  const id = Number.parseInt(request.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    reply.code(400);
    return { error: "Valid group id is required." };
  }

  await deleteGeneralChatGroup(id);
  return { ok: true };
});

app.post<{ Body: { title?: string; groupId?: number | string | null } }>(
  "/api/general-chat/conversations",
  async (request) => {
    const groupId = Number.parseInt(String(request.body?.groupId ?? ""), 10);
    const id = await createGeneralChatConversation({
      title: request.body?.title,
      groupId: Number.isInteger(groupId) && groupId > 0 ? groupId : null,
    });
    return { id };
  },
);

app.patch<{ Params: { id: string }; Body: { title?: string; groupId?: number | string | null } }>(
  "/api/general-chat/conversations/:id",
  async (request, reply) => {
    const id = Number.parseInt(request.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      reply.code(400);
      return { error: "Valid conversation id is required." };
    }

    const groupId =
      request.body?.groupId === null
        ? null
        : Number.parseInt(String(request.body?.groupId ?? ""), 10);
    await updateGeneralChatConversation(id, {
      title: request.body?.title,
      groupId:
        request.body?.groupId === undefined
          ? undefined
          : groupId === null
            ? null
            : Number.isInteger(groupId) && groupId > 0
              ? groupId
              : null,
    });
    return { ok: true };
  },
);

app.delete<{ Params: { id: string } }>("/api/general-chat/conversations/:id", async (request, reply) => {
  const id = Number.parseInt(request.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    reply.code(400);
    return { error: "Valid conversation id is required." };
  }

  await deleteGeneralChatConversation(id);
  return { ok: true };
});

app.delete<{ Params: { id: string } }>("/api/general-chat/messages/:id", async (request, reply) => {
  const id = Number.parseInt(request.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    reply.code(400);
    return { error: "Valid message id is required." };
  }

  const result = await deleteGeneralChatMessage(id);
  if (!result) {
    reply.code(404);
    return { error: "Message not found." };
  }

  return result;
});

app.post<{ Params: { id: string }; Body: { prompt?: string } }>(
  "/api/general-chat/conversations/:id/stream",
  async (request, reply) => {
    const conversationId = Number.parseInt(request.params.id, 10);
    let streamInput;

    try {
      streamInput = await readGeneralChatStreamInput(request);
    } catch (error) {
      reply.code(400);
      return {
        error: error instanceof Error ? error.message : "The attached document could not be read.",
      };
    }

    const prompt = streamInput.prompt;
    const modelPrompt = streamInput.modelPrompt ?? prompt;

    if (!Number.isInteger(conversationId) || conversationId <= 0) {
      reply.code(400);
      return { error: "Valid conversation id is required." };
    }

    if (!prompt && !streamInput.hasDocument) {
      reply.code(400);
      return { error: "Prompt is required." };
    }

    if (prompt.length > 6000) {
      reply.code(400);
      return { error: "Prompt is too long. Keep it under 6,000 characters." };
    }

    const userMessage = await addGeneralChatMessage(conversationId, "user", modelPrompt);

    reply.raw.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    });

    const writeEvent = (event: string, data: unknown) => {
      reply.raw.write(`event: ${event}\n`);
      reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    let answer = "";
    try {
      writeEvent("saved", { role: "user", messageId: userMessage.id, messageCount: userMessage.messageCount });

      const centreReferences = await readCentreReferences();
      let liveGrounding: string | null = null;

      // A bare centre-name reply to a clarifying question still belongs to the
      // earlier live request, so rebuild that request before deciding.
      const pendingPrompt = streamInput.hasDocument
        ? null
        : resolvePendingLiveInfocarePrompt(prompt, await readGeneralChatHistory(conversationId));
      const livePrompt = pendingPrompt ?? prompt;

      if (!streamInput.hasDocument && isLiveInfocarePrompt(livePrompt)) {
        const memory = await buildGeneralChatMemory(conversationId, centreReferences);
        const livePlan = planLiveInfocareRequest(livePrompt, centreReferences, memory.selectedCentreKey);

        // An unresolved lookup must never end the turn: fall through to the
        // model with the reason as grounding so it can reason about the name.
        if (!livePlan.intent) {
          liveGrounding = buildUnresolvedLiveInfocareGrounding(livePlan.error, centreReferences);
        } else {
          const liveResult = await runLiveInfocareRequest(livePlan.intent);
          answer = formatLiveInfocareAnswer(liveResult, livePrompt);
          for (const chunk of answer.split(/(\s+)/).filter(Boolean)) {
            writeEvent("chunk", { chunk });
          }

          const assistantMessage = await addGeneralChatMessage(conversationId, "assistant", answer);
          writeEvent("saved", {
            role: "assistant",
            messageId: assistantMessage.id,
            messageCount: assistantMessage.messageCount,
          });
          writeEvent("done", { messageCount: assistantMessage.messageCount });
          return;
        }
      }

      // "Which pages ..." about the website: the complete list of addresses is
      // written out by the app, the same way a live Infocare answer is.
      const pageList = streamInput.hasDocument ? null : await answerWebsitePageList(websiteKbConfig, prompt, app.log);
      if (pageList) {
        answer = pageList;
        for (const chunk of answer.split(/(\s+)/).filter(Boolean)) {
          writeEvent("chunk", { chunk });
        }
        const assistantMessage = await addGeneralChatMessage(conversationId, "assistant", answer);
        writeEvent("saved", { role: "assistant", messageId: assistantMessage.id, messageCount: assistantMessage.messageCount });
        writeEvent("done", { messageCount: assistantMessage.messageCount });
        return;
      }

      await announceModelLoad(writeEvent);
      const wiki = streamInput.hasDocument ? null : await findKnowledgeGrounding(prompt, undefined, GENERAL_CHAT_HELP_OPTIONS, GENERAL_CHAT_WEBSITE_OPTIONS);
      const messages = await buildGeneralChatMessages(conversationId, centreReferences, joinGrounding(liveGrounding, await findBudgetGrounding(prompt), wiki?.text));

      for await (const chunk of streamLocalChat(aiConfig, messages)) {
        answer += chunk;
        writeEvent("chunk", { chunk });
      }

      let messageCount = userMessage.messageCount;
      if (answer.trim()) {
        const assistantMessage = await addGeneralChatMessage(conversationId, "assistant", answer);
        messageCount = assistantMessage.messageCount;
        writeEvent("saved", {
          role: "assistant",
          messageId: assistantMessage.id,
          messageCount: assistantMessage.messageCount,
        });
      }

      writeEvent("done", { messageCount });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Local AI request failed.";
      app.log.warn({ error }, "General chat stream failed");
      writeEvent("error", { error: message });
    } finally {
      reply.raw.end();
    }
  },
);

app.get<{ Querystring: { centre?: string; window?: string; panel?: string; sort?: string; slt?: string; rollWindow?: string; rollSort?: string; rollOpen?: string; rollSlt?: string; waitlistSection?: string; googleAnalyticsSection?: string; gaRange?: string; gaFrom?: string; gaTo?: string; gaFromMonth?: string; gaFromYear?: string; gaToMonth?: string; gaToYear?: string; metaRefreshed?: string; integrationError?: string } }>("/app", async (request, reply) => {
  void tickWeeklySnapshotRefresh(app.log);
  void tickMetaAdvertReviews(app.log);
  // Most visits here don't use Beep Beep, so leave the model unloaded.
  void ensureAiRunning(aiConfig, app.log, { loadModel: false });

  const latestSnapshotSet = await withRollSignals(await readLatestAnalyticsSnapshotSet());
  const centre = Number.parseInt(String(request.query?.centre ?? ""), 10);
  const selectedWindowKey = resolveWindowKey(request.query?.window);
  const serviceSort = request.query?.sort ?? null;
  const selectedCentreKey = Number.isNaN(centre) ? null : centre;
  const focusPanelId =
    VALID_PANEL_IDS.has(request.query?.panel ?? "") ? request.query?.panel ?? null : null;

  const latestRunDate = latestSnapshotSet ? new Date(latestSnapshotSet.runDate) : new Date();
  const windowStartDate = resolveWindowStartDate(latestRunDate, selectedWindowKey);
  const snapshotSet = latestSnapshotSet;
  const centreContacts = await readCentreContacts();
  // Infocare Analytics' SLT filter: with no centre chosen, the first of that
  // SLT's centres is the selected one.
  const slt = resolveSlt(request.query?.slt, centreContacts);
  const resolvedSelectedCentreKey =
    selectedCentreKey ??
    (slt && snapshotSet
      ? resolveDefaultAnalyticsCentreKey(
          { ...snapshotSet, snapshots: filterBySlt(snapshotSet.snapshots, (row) => row.serviceName, slt, centreContacts) },
          selectedWindowKey,
          serviceSort,
        )
      : null) ??
    resolveDefaultAnalyticsCentreKey(snapshotSet, selectedWindowKey, serviceSort);
  const centreHistory =
    resolvedSelectedCentreKey == null
      ? []
      : await readCentreAnalyticsHistory(resolvedSelectedCentreKey, {
          fromDate: windowStartDate,
          toDate: latestRunDate,
        });
  const annualHistory =
    resolvedSelectedCentreKey == null
      ? []
      : await readCentreAnalyticsHistory(resolvedSelectedCentreKey, {
          fromDate: resolveWindowStartDate(latestRunDate, "12M"),
          toDate: latestRunDate,
        });
  const waitlistReport = await readWaitlistDiscoveryReport();
  let metaAdsDashboardData = await readMetaAdsDashboardData({
    fromDate: windowStartDate,
    toDate: latestRunDate,
  });
  const googleAnalyticsMonthSelection = resolveGoogleAnalyticsMonthSelection(request.query);
  const googleAnalyticsDateRange = resolveGoogleAnalyticsSelectedDateRange(googleAnalyticsMonthSelection);
  let googleAnalyticsSnapshot = await readLatestGoogleAnalyticsDailySnapshot(env.GOOGLE_ANALYTICS_PROPERTY_ID);

  if (
    focusPanelId === "meta-ads" &&
    request.query?.metaRefreshed !== "1" &&
    !isRecentMetaAdsSnapshot(metaAdsDashboardData.latestPullAt)
  ) {
    await refreshMetaAdsIfConfigured();
    metaAdsDashboardData = await readMetaAdsDashboardData({
      fromDate: windowStartDate,
      toDate: latestRunDate,
    });
  }

  if (focusPanelId === "google-analytics") {
    let googleAnalyticsConfig;

    try {
      googleAnalyticsConfig = getGoogleAnalyticsConfig(env);
    } catch (error) {
      app.log.error({ error }, "Google Analytics monthly snapshot blocked by missing server configuration");
    }

    if (googleAnalyticsConfig) {
      try {
        if (googleAnalyticsDateRange && googleAnalyticsMonthSelection.mode === "months") {
          const monthlySnapshots = await readGoogleAnalyticsRangeSnapshots(
            googleAnalyticsConfig.propertyId,
            googleAnalyticsDateRange.startDate,
            googleAnalyticsDateRange.endDate,
          );

          googleAnalyticsSnapshot =
            aggregateGoogleAnalyticsSnapshots(
              monthlySnapshots,
              googleAnalyticsConfig.propertyId,
              googleAnalyticsDateRange.startDate,
              googleAnalyticsDateRange.endDate,
            ) ?? googleAnalyticsSnapshot;
        } else if (googleAnalyticsDateRange) {
          googleAnalyticsSnapshot =
            await readGoogleAnalyticsRangeSnapshot(
              googleAnalyticsConfig.propertyId,
              googleAnalyticsDateRange.startDate,
              googleAnalyticsDateRange.endDate,
            ) ??
            await ensureDailyGoogleAnalyticsSnapshot(googleAnalyticsConfig) ??
            googleAnalyticsSnapshot;
        }

        void ensureGoogleAnalyticsMonthlySnapshots(googleAnalyticsConfig)
          .then((snapshots) => {
            app.log.info(
              {
                propertyId: googleAnalyticsConfig.propertyId,
                snapshotCount: snapshots.length,
              },
              "Google Analytics monthly preload completed",
            );
          })
          .catch((error) => {
            app.log.error(
              {
                error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
              },
              "Google Analytics monthly preload failed",
            );
          });
      } catch (error) {
        app.log.error(
          {
            error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
          },
          "Google Analytics monthly snapshot failed",
        );

        googleAnalyticsSnapshot = await ensureGoogleAnalyticsSnapshotIfConfigured() ?? googleAnalyticsSnapshot;
      }
    }
  }

  const currentMetaRecommendationNotifications = buildMetaRecommendationNotificationInputs(
    snapshotSet,
    selectedWindowKey,
    metaAdsDashboardData,
  );
  await syncMetaRecommendationNotifications(currentMetaRecommendationNotifications);
  const metaRecommendationNotifications = await readMetaRecommendationNotifications();
  const metaRecommendationNotificationCount = await countMetaRecommendationNotifications();
  const metaRecommendationNotes = await readActiveMetaRecommendationNotes();
  const latestMetaRecommendationNotesForCentre =
    resolvedSelectedCentreKey == null
      ? []
      : await readLatestMetaRecommendationNotesForCentre(resolvedSelectedCentreKey, 3);
  const metaResponseSummary =
    resolvedSelectedCentreKey == null
      ? null
      : await readMetaResponseSummaries()
          .then(({ summaries }) => summaries.get(resolvedSelectedCentreKey) ?? null)
          .catch((error: unknown) => {
            app.log.warn({ error }, "Meta advert reviews unavailable");
            return null;
          });
  const snapshotRefreshState = getSnapshotRefreshState();
  const enrolmentQuality = await loadEnrolmentQualityView(
    resolveRollWindowKey(request.query?.rollWindow),
    resolveRollSort(request.query?.rollSort),
    parseRollOpen(request.query?.rollOpen),
    request.query?.rollSlt ?? null,
  ).catch((error: unknown) => {
    app.log.warn({ error }, "Enrolment Quality unavailable");
    return null;
  });

  return reply
    .type("text/html; charset=utf-8")
    .send(
      renderAppShell(snapshotSet, {
        enrolmentQuality,
        selectedCentreKey: resolvedSelectedCentreKey,
        selectedWindowKey,
        serviceSort,
        slt,
        focusPanelId,
        centreHistory,
        annualHistory,
        waitlistSnapshotSet: latestSnapshotSet,
        waitlistReport,
        waitlistSection: request.query?.waitlistSection ?? null,
        googleAnalyticsSection: request.query?.googleAnalyticsSection ?? null,
        metaConfigStatus,
        metaAdsDashboardData,
        googleAnalyticsConfigStatus,
        googleAnalyticsSnapshot,
        googleAnalyticsRangeMode: googleAnalyticsMonthSelection.mode,
        googleAnalyticsFromMonth: String(googleAnalyticsMonthSelection.fromMonth),
        googleAnalyticsFromYear: String(googleAnalyticsMonthSelection.fromYear),
        googleAnalyticsToMonth: String(googleAnalyticsMonthSelection.toMonth),
        googleAnalyticsToYear: String(googleAnalyticsMonthSelection.toYear),
        metaRecommendationNotifications,
        metaRecommendationNotificationCount,
        metaRecommendationNotes,
        latestMetaRecommendationNotesForCentre,
        metaResponseSummary,
        centreContacts,
        snapshotRefreshStatus: snapshotRefreshState.status,
        snapshotRefreshOutcome:
          snapshotRefreshState.centresFailed != null || snapshotRefreshState.errorMessage
            ? {
                centresAttempted: snapshotRefreshState.centresAttempted,
                centresProcessed: snapshotRefreshState.centresProcessed,
                centresFailed: snapshotRefreshState.centresFailed,
                failedCentres: snapshotRefreshState.failedCentres.map((failure) => ({
                  centreName: failure.centreName,
                  message: failure.message,
                })),
                errorMessage: snapshotRefreshState.errorMessage,
              }
            : null,
        integrationError: resolveIntegrationErrorFromQuery(request.query?.integrationError, focusPanelId),
      }),
    );
});

app.get<{ Querystring: { panel?: string; window?: string; metaAdsFilter?: string; integrationError?: string; integrationSource?: string; webmailPage?: string } }>("/comms", async (request, reply) => {
  const panel = String(request.query?.panel ?? "");
  const focusPanelId = VALID_COMMS_PANEL_IDS.has(panel) ? panel : null;
  const selectedWindowKey = resolveWindowKey(request.query?.window);
  const windowStartDate = resolveWindowStartDate(new Date(), selectedWindowKey);
  const metaAdsFilter = resolveCommsMetaAdsFilter(request.query?.metaAdsFilter);
  let integrationError = (request.query?.integrationError ?? "").trim().slice(0, INTEGRATION_ERROR_MAX_LENGTH) || null;
  const integrationSource = request.query?.integrationSource === "formstack"
    ? "formstack"
    : request.query?.integrationSource === "postmark"
      ? "postmark"
      : "mailchimp";
  let mailchimpDashboardData = null;
  let formstackDashboardData = null;
  let postmarkDashboardData = null;
  const metaAdsDashboardForFilter = metaAdsFilter === "active-recent"
    ? await readMetaAdsDashboardData({ fromDate: windowStartDate, toDate: new Date() })
    : null;
  const metaAdvertCentreKeys = metaAdsFilter === "active-recent"
    ? getCurrentOrRecentMetaAdvertCentreKeys(metaAdsDashboardForFilter)
    : null;

  try {
    postmarkDashboardData = await readPostmarkDashboardData({
      messagePage: Number(request.query?.webmailPage ?? 1),
      fromDate: windowStartDate,
      centreKeys: metaAdvertCentreKeys,
    });
  } catch (error) {
    app.log.error({ error }, "Postmark dashboard read failed");
    integrationError ??= "Webmail dashboard storage is unavailable until database migrations have been applied.";
  }

  try {
    mailchimpDashboardData = await readMailchimpDashboardData({
      serverPrefix: mailchimpConfigStatus.serverPrefix ?? undefined,
    });
  } catch (error) {
    app.log.error({ error }, "Mailchimp dashboard read failed");
    integrationError ??= "Mailchimp dashboard storage is unavailable until database migrations have been applied.";
  }

  try {
    formstackDashboardData = await readFormstackDashboardData();
  } catch (error) {
    app.log.error({ error }, "Formstack dashboard read failed");
    integrationError ??= "Formstack dashboard storage is unavailable until database migrations have been applied.";
  }

  return reply
    .type("text/html; charset=utf-8")
    .send(renderCommsAppShell({
      focusPanelId,
      mailchimpDashboardData,
      mailchimpConfigStatus,
      formstackDashboardData,
      formstackConfigStatus,
      postmarkDashboardData,
      selectedWindowKey,
      metaAdsFilter,
      metaAdvertCentreCount: metaAdvertCentreKeys?.length ?? null,
      integrationError,
      integrationSource,
    }));
});

// --- Tasks & Projects ----------------------------------------------------

function parsePositiveInt(value: unknown): number | null {
  const n = Number.parseInt(String(value ?? ""), 10);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function toNullableId(value: unknown): number | null {
  return parsePositiveInt(value);
}

function sanitizeAttachmentName(value: string | undefined): string {
  const name = basename(value || "attachment").replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").trim();
  return name.length > 0 ? name.slice(0, 240) : "attachment";
}

function attachmentDownloadHeader(filename: string): string {
  const fallback = filename.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

function attachmentPath(storagePath: string): string {
  return join(process.cwd(), storagePath);
}

app.get<{ Querystring: { panel?: string; project?: string; task?: string } }>(
  "/tasks",
  async (request, reply) => {
    const selectedTaskId = parsePositiveInt(request.query?.task);
    const selectedProjectId = parsePositiveInt(request.query?.project);

    // Only an explicit ?panel= focuses a single panel. A bare ?task= (a board
    // card, or a landing reminder) keeps the full accordion so the board stays
    // visible; the shell opens Task Detail in place for the selected task.
    const focusPanelId = resolveTasksFocusPanelId(request.query?.panel);

    const [tasks, projects, members] = await Promise.all([
      // The board renders a Done column, so completed tasks must be fetched;
      // listTasks() hides them by default.
      listTasks({ includeDone: true }),
      listProjects(),
      listMembers(),
    ]);

    const selectedTask = selectedTaskId != null ? await getTask(selectedTaskId) : null;
    const selectedProject =
      selectedProjectId != null ? await getProjectRollup(selectedProjectId) : null;
    const selectedTaskProject =
      selectedTask?.projectId != null ? await getProjectRollup(selectedTask.projectId) : null;

    // The contact autocomplete is only needed when the email compose editor is
    // on screen (a task is selected). Skip the XLSX/member read otherwise.
    const contactSuggestions = selectedTask != null ? await listEmailContactSuggestions() : [];

    return reply.type("text/html; charset=utf-8").send(
      renderTasksAppShell({
        focusPanelId,
        tasks,
        projects,
        members,
        selectedTask,
        selectedProject,
        selectedTaskProject,
        contactSuggestions,
      }),
    );
  },
);

// --- Job Descriptions ------------------------------------------------------

// The JD editor form posts role sections as bracket-form keys
// ("roleSections[0][heading]", "roleSections[0][bullets][1][text]") since it
// isn't a fixed shape. Rebuilds the RoleSection[] array from those flat keys.
function parseRoleSectionsFromForm(body: Record<string, unknown>): RoleSection[] | undefined {
  type SectionDraft = { heading: string; intro?: string; bullets: Map<number, { text: string; boldLeadIn?: string }> };
  const sectionPattern = /^roleSections\[(\d+)\]\[(heading|intro)\]$/;
  const bulletPattern = /^roleSections\[(\d+)\]\[bullets\]\[(\d+)\]\[(text|boldLeadIn)\]$/;
  const sections = new Map<number, SectionDraft>();
  let found = false;

  for (const [key, rawValue] of Object.entries(body)) {
    const value = typeof rawValue === "string" ? rawValue : "";
    const sectionMatch = sectionPattern.exec(key);
    if (sectionMatch) {
      found = true;
      const index = Number(sectionMatch[1]);
      const field = sectionMatch[2] as "heading" | "intro";
      const section: SectionDraft = sections.get(index) ?? { heading: "", bullets: new Map() };
      section[field] = value;
      sections.set(index, section);
      continue;
    }
    const bulletMatch = bulletPattern.exec(key);
    if (bulletMatch) {
      found = true;
      const index = Number(bulletMatch[1]);
      const bulletIndex = Number(bulletMatch[2]);
      const field = bulletMatch[3] as "text" | "boldLeadIn";
      const section: SectionDraft = sections.get(index) ?? { heading: "", bullets: new Map() };
      const bullet = section.bullets.get(bulletIndex) ?? { text: "" };
      bullet[field] = value;
      section.bullets.set(bulletIndex, bullet);
      sections.set(index, section);
    }
  }

  if (!found) return undefined;

  return Array.from(sections.entries())
    .sort(([a], [b]) => a - b)
    .map(([, section]) => ({
      heading: section.heading,
      ...(section.intro ? { intro: section.intro } : {}),
      bullets: Array.from(section.bullets.entries())
        .sort(([a], [b]) => a - b)
        .map(([, bullet]) => ({
          text: bullet.text,
          ...(bullet.boldLeadIn ? { boldLeadIn: bullet.boldLeadIn } : {}),
        })),
    }));
}

function parseExtrasFromForm(body: Record<string, unknown>): Record<string, string> | undefined {
  const pattern = /^extras\[(\w+)\]$/;
  const extras: Record<string, string> = {};
  let found = false;
  for (const [key, rawValue] of Object.entries(body)) {
    const match = pattern.exec(key);
    if (match) {
      found = true;
      extras[match[1]] = typeof rawValue === "string" ? rawValue : "";
    }
  }
  return found ? extras : undefined;
}

// JD drafts run with thinking off: a thinking model's hidden reasoning made a
// multi-paragraph draft time out on this hardware (measured ~13 tokens/sec).
// The timeout is generous because a cold load plus generation measured ~80s
// CPU-only, and much more when something else (e.g. a game) holds the GPU.
const JD_BLURB_AI_TIMEOUT_MS = 240000;

app.get<{ Querystring: { panel?: string; jd?: string } }>("/jd", async (request, reply) => {
  // Load the blurb model while the user is still reading the page.
  void ensureAiRunning(aiConfig, app.log);

  const selectedJdId = parsePositiveInt(request.query?.jd);
  const focusPanelId =
    resolveJdFocusPanelId(request.query?.panel) ?? (selectedJdId != null ? "jd-editor" : null);

  const [jobDescriptions, titleProfiles, centreProfiles, agreementStatus] = await Promise.all([
    listJobDescriptions(),
    listTitleProfiles(),
    listCentreProfiles(),
    getAgreementStatus(),
  ]);
  const globalSettings = await getGlobalSettings();

  const selectedJd = selectedJdId != null ? await getJobDescription(selectedJdId) : null;
  const genericDoc = await getGenericKnowledgeDoc();
  const knowledgeDocs = selectedJd?.centreKey != null ? await listKnowledgeDocsForCentre(selectedJd.centreKey) : [];
  const blurbVersions = selectedJd != null ? await listBlurbVersions(selectedJd.id) : [];
  const boilerplateHtml = selectedJd
    ? buildImmovableBoilerplateHtml(selectedJd)
    : "";
  const centreContacts = selectedJd ? await readCentreContacts() : [];
  const centreContact = selectedJd
    ? centreContacts.find((contact) => contact.centreKey === selectedJd.centreKey) ?? matchCentreContact(selectedJd.locationDisplay, centreContacts)
    : null;

  return reply.type("text/html; charset=utf-8").send(
    renderJdAppShell({
      focusPanelId,
      list: { jobDescriptions, titleProfiles, centreProfiles },
      editor: { jobDescription: selectedJd, titleProfiles, centreProfiles },
      blurb: { jobDescription: selectedJd, boilerplateHtml, versions: blurbVersions },
      settings: { centreProfiles, titleProfiles, knowledgeDocs: genericDoc ? [genericDoc, ...knowledgeDocs] : knowledgeDocs, agreementStatus, globalSettings },
      centreContact,
    }),
  );
});

app.post<{
  Body: {
    jobTitleProfileId?: string;
    centreKey?: string;
    locationDisplay?: string;
    jobTitleOverride?: string;
    closingAt?: string;
    startDateText?: string;
  };
}>("/api/jd", async (request, reply) => {
  const jobTitleProfileId = parsePositiveInt(request.body?.jobTitleProfileId);
  const rawCentreKey = request.body?.centreKey;
  // "other" = an org-wide role with no kindergarten (see JD_OTHER_LOCATION_KEY).
  const isOtherLocation = rawCentreKey === JD_OTHER_LOCATION_KEY;
  const centreKey = isOtherLocation ? null : parsePositiveInt(rawCentreKey);
  if (jobTitleProfileId == null) {
    reply.code(400);
    return { error: "A job title is required." };
  }
  if (centreKey == null && !isOtherLocation) {
    reply.code(400);
    return { error: "A job title and location are required." };
  }
  try {
    const id = await createJobDescription({
      jobTitleProfileId,
      centreKey,
      closingAt: request.body?.closingAt ?? null,
      startDateText: request.body?.startDateText ?? null,
      ...(isOtherLocation
        ? {
            locationDisplay: request.body?.locationDisplay ?? null,
            // A free-text title is only offered for "Other", where the role may
            // not have a profile of its own yet.
            jobTitleOverride: request.body?.jobTitleOverride ?? null,
          }
        : {}),
    });
    // Kick off the first blurb draft in the background so it's often ready
    // by the time the user opens the blurb panel. Fire-and-forget: a failure
    // here (AI unavailable, timeout) just leaves the blurb empty for the
    // user to generate manually — it must not fail JD creation.
    let introGenerated = false;

    if (centreKey != null) {
      // The intro paragraph is built from centre knowledge docs, Infocare
      // enrolment facts and other centres' intros, none of which exist for an
      // org-wide role - so there is nothing to generate for "Other".
      try {
        introGenerated = (await generateJdIntroParagraphIfEmpty(id)) != null;
      } catch (error) {
        app.log.warn({ error, jobDescriptionId: id }, "Automatic JD intro paragraph generation failed");
      }
    }

    void generateJdBlurb(id).catch((error) => {
      app.log.warn({ error, jobDescriptionId: id }, "Automatic JD blurb generation failed");
    });
    return reply.code(201).send({ ok: true, id, introGenerated });
  } catch (error) {
    reply.code(400);
    return { error: error instanceof Error ? error.message : "Could not create job description." };
  }
});

app.post<{ Params: { id: string }; Body: Record<string, unknown> }>("/api/jd/:id", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid job description id is required." };
  }
  const body = request.body ?? {};
  const roleSections = parseRoleSectionsFromForm(body);
  const extras = parseExtrasFromForm(body);
  await updateJobDescription(id, {
    ...(typeof body.jobTitle === "string" ? { jobTitle: body.jobTitle } : {}),
    ...(body.titleProfileId !== undefined ? { titleProfileId: body.titleProfileId ? Number(body.titleProfileId) : null } : {}),
    ...(body.centreKey !== undefined
      ? {
          centreKey:
            body.centreKey && body.centreKey !== JD_OTHER_LOCATION_KEY ? Number(body.centreKey) : null,
        }
      : {}),
    ...(typeof body.locationDisplay === "string" ? { locationDisplay: body.locationDisplay } : {}),
    ...(typeof body.positionType === "string" ? { positionType: body.positionType } : {}),
    ...(body.fte !== undefined ? { fte: body.fte ? Number(body.fte) : null } : {}),
    ...(typeof body.jobCategory === "string" ? { jobCategory: body.jobCategory } : {}),
    ...(body.layoutVariant === "standard" || body.layoutVariant === "administrator" || body.layoutVariant === "professional"
      ? { layoutVariant: body.layoutVariant }
      : {}),
    ...(typeof body.agreementText === "string" ? { agreementText: body.agreementText } : {}),
    ...(typeof body.salaryRangeText === "string" ? { salaryRangeText: body.salaryRangeText } : {}),
    ...(body.dateAdvertised !== undefined ? { dateAdvertised: (body.dateAdvertised as string) || null } : {}),
    ...(body.closingAt !== undefined ? { closingAt: (body.closingAt as string) || null } : {}),
    ...(typeof body.startDateText === "string" ? { startDateText: body.startDateText } : {}),
    ...(typeof body.qualificationsText === "string" ? { qualificationsText: body.qualificationsText } : {}),
    ...(typeof body.introParagraph === "string" ? { introParagraph: body.introParagraph } : {}),
    ...(roleSections ? { roleSections } : {}),
    ...(extras ? { extras } : {}),
    ...(typeof body.seniorTeacherName === "string" ? { seniorTeacherName: body.seniorTeacherName } : {}),
    ...(typeof body.reviewedByAcronym === "string" ? { reviewedByAcronym: body.reviewedByAcronym } : {}),
    ...(typeof body.approvedByAcronym === "string" ? { approvedByAcronym: body.approvedByAcronym } : {}),
    ...(typeof body.lastUpdatedByAcronym === "string" ? { lastUpdatedByAcronym: body.lastUpdatedByAcronym } : {}),
  });
  return { ok: true };
});

app.post<{ Params: { id: string } }>("/api/jd/:id/delete", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid job description id is required." };
  }
  await deleteJobDescription(id);
  return { ok: true };
});

app.post<{ Params: { id: string } }>("/api/jd/:id/duplicate", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid job description id is required." };
  }
  const newId = await duplicateJobDescription(id);
  return reply.code(201).send({ ok: true, id: newId });
});

// Lightweight poll target for the blurb panel while an auto-generated first
// draft is still running in the background — avoids re-fetching the whole page.
app.get<{ Params: { id: string } }>("/api/jd/:id/blurb/status", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid job description id is required." };
  }
  const jd = await getJobDescription(id);
  if (!jd) {
    reply.code(404);
    return { error: "Job description not found." };
  }
  return { hasBlurb: jd.blurbHtml != null };
});

app.get<{ Params: { id: string } }>("/api/jd/:id/pdf", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid job description id is required." };
  }
  const jd = await getJobDescription(id);
  if (!jd) {
    reply.code(404);
    return { error: "Job description not found." };
  }
  const buffer = await generateJdPdfBuffer(jd);
  return reply
    .type("application/pdf")
    .header("Content-Disposition", attachmentDownloadHeader(jdPdfFilename(jd)))
    .send(buffer);
});

app.post<{ Params: { id: string }; Body: { html?: string } }>("/api/jd/:id/blurb", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid job description id is required." };
  }
  try {
    await saveBlurb(id, request.body?.html ?? "");
    return { ok: true };
  } catch (error) {
    reply.code(400);
    return { error: error instanceof Error ? error.message : "Could not save blurb." };
  }
});

function cleanGeneratedIntroParagraph(value: string): string {
  return value
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/^["'\s]+|["'\s]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function generateJdIntroParagraphIfEmpty(id: number): Promise<string | null> {
  const jd = await getJobDescription(id);
  if (!jd || jd.centreKey == null) {
    throw new Error("Job description not found.");
  }

  if (jd.introParagraph.trim()) {
    return jd.introParagraph;
  }

  if (!(await ensureAiRunning(aiConfig, app.log))) {
    throw new AiClientError("The local AI server isn't running and couldn't be started.", 503);
  }

  const [centreProfiles, knowledgeDocs, latestSnapshotSet, centreExamples, fallbackExamples] = await Promise.all([
    listCentreProfiles(),
    listKnowledgeDocsForCentre(jd.centreKey),
    readLatestAnalyticsSnapshotSet(),
    listIntroParagraphExamples({ centreKey: jd.centreKey, limit: 3 }),
    listIntroParagraphExamples({ excludeCentreKey: jd.centreKey, limit: 6 }),
  ]);
  const centreProfile = centreProfiles.find((c) => c.centreKey === jd.centreKey) ?? null;
  const centreName = centreProfile?.centreName ?? jd.locationDisplay;
  const currentServiceDoc = knowledgeDocs.find((doc) => doc.kind === "service" && doc.label === "current") ?? null;
  const oldServiceDoc = knowledgeDocs.find((doc) => doc.kind === "service" && doc.label === "old") ?? null;
  const snapshot = latestSnapshotSet?.snapshots.find((entry) => entry.centreKey === jd.centreKey) ?? null;
  const messages = buildJdIntroChatMessages({
    jobDescription: jd,
    centreName,
    currentServiceDoc,
    oldServiceDoc,
    infocareFacts: snapshot
      ? {
          snapshotDate: snapshot.date,
          enrolledCount: snapshot.enrolledCount,
          enrolledFteCount: snapshot.enrolledFteCount,
          licensedCapacity: snapshot.licensedCapacity,
          licensedUnder2Capacity: snapshot.licensedUnder2Capacity ?? null,
          licensedOver2Capacity: snapshot.licensedOver2Capacity ?? null,
        }
      : null,
    centreExamples,
    fallbackExamples,
  });
  const JD_INTRO_AI_TIMEOUT_MS = 120000;
  const introParagraph = cleanGeneratedIntroParagraph(
    await runLocalChat(
      { ...aiConfig, AI_TIMEOUT_MS: JD_INTRO_AI_TIMEOUT_MS },
      messages,
      { think: false },
    ),
  );

  if (!introParagraph) {
    return null;
  }

  await updateJobDescription(id, { introParagraph });
  return introParagraph;
}

// Shared by the explicit "Generate with AI" button, the fire-and-forget
// auto-generation kicked off when a JD is first created, and the Generate
// Email pre-check. A request for a JD whose blurb is already being generated
// joins that run instead of starting a second one.
const jdBlurbGenerations = new Map<number, Promise<string>>();

function generateJdBlurb(id: number): Promise<string> {
  const inFlight = jdBlurbGenerations.get(id);
  if (inFlight) return inFlight;
  const run = runJdBlurbGeneration(id).finally(() => jdBlurbGenerations.delete(id));
  jdBlurbGenerations.set(id, run);
  return run;
}

async function runJdBlurbGeneration(id: number): Promise<string> {
  // Make sure the local AI server is up (starting it if needed) before
  // asking it for anything; otherwise the request just fails.
  if (!(await ensureAiRunning(aiConfig, app.log))) {
    throw new AiClientError("The local AI server isn't running and couldn't be started.", 503);
  }

  const jd = await getJobDescription(id);
  if (!jd || jd.centreKey == null) {
    throw new Error("Job description not found.");
  }

  const [centreProfiles, knowledgeDocs, genericDoc, priorBlurbs] = await Promise.all([
    listCentreProfiles(),
    listKnowledgeDocsForCentre(jd.centreKey),
    getGenericKnowledgeDoc(),
    listBlurbsForCentre(jd.centreKey, 3),
  ]);
  const fallbackBlurbs =
    priorBlurbs.length === 0 ? await listRecentBlurbsAcrossCentres(6, jd.centreKey) : [];
  const centreProfile = centreProfiles.find((c) => c.centreKey === jd.centreKey) ?? null;
  const centreName = centreProfile?.centreName ?? jd.locationDisplay;
  const currentServiceDoc = knowledgeDocs.find((doc) => doc.kind === "service" && doc.label === "current") ?? null;
  const oldServiceDoc = knowledgeDocs.find((doc) => doc.kind === "service" && doc.label === "old") ?? null;

  const messages = buildJdBlurbChatMessages({
    jobDescription: jd,
    centreName,
    genericDoc,
    currentServiceDoc,
    oldServiceDoc,
    priorBlurbs,
    fallbackBlurbs,
    isEnviroschool: centreProfile?.isEnviroschool ?? false,
  });
  const html = await runLocalChat({ ...aiConfig, AI_TIMEOUT_MS: JD_BLURB_AI_TIMEOUT_MS }, messages, { think: false });
  await saveBlurb(id, html);
  return html;
}

app.post<{ Params: { id: string } }>("/api/jd/:id/blurb/generate", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid job description id is required." };
  }
  try {
    const html = await generateJdBlurb(id);
    return { ok: true, html };
  } catch (error) {
    reply.code(error instanceof AiClientError ? error.statusCode : 500);
    return { error: error instanceof Error ? error.message : "Blurb generation failed." };
  }
});

app.post<{ Params: { id: string; blurbId: string } }>("/api/jd/:id/blurb/:blurbId/restore", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  const blurbId = parsePositiveInt(request.params.blurbId);
  if (id == null || blurbId == null) {
    reply.code(400);
    return { error: "Valid job description and blurb ids are required." };
  }
  try {
    await restoreBlurbVersion(id, blurbId);
    return { ok: true };
  } catch (error) {
    reply.code(400);
    return { error: error instanceof Error ? error.message : "Could not restore blurb version." };
  }
});

app.post<{ Params: { centreKey: string }; Body: Record<string, unknown> }>(
  "/api/jd/settings/centre/:centreKey",
  async (request, reply) => {
    const centreKey = parsePositiveInt(request.params.centreKey);
    if (centreKey == null) {
      reply.code(400);
      return { error: "Valid centre key is required." };
    }
    const body = request.body ?? {};
    await upsertCentreProfile(centreKey, {
      locationDisplay: typeof body.locationDisplay === "string" ? body.locationDisplay : "",
      introParagraph: typeof body.introParagraph === "string" ? body.introParagraph : "",
      seniorTeacherName: typeof body.seniorTeacherName === "string" ? body.seniorTeacherName : "",
      seniorTeacherAcronym: typeof body.seniorTeacherAcronym === "string" ? body.seniorTeacherAcronym : "",
      seniorTeacherEmail: typeof body.seniorTeacherEmail === "string" ? body.seniorTeacherEmail : "",
      isEnviroschool: body.isEnviroschool === "on" || body.isEnviroschool === true,
    });
    return { ok: true };
  },
);

app.post<{ Body: { jobTitle?: string; qualificationsText?: string; isCentreSpecific?: unknown } }>(
  "/api/jd/settings/title",
  async (request, reply) => {
    const jobTitle = String(request.body?.jobTitle ?? "").trim();
    if (!jobTitle) {
      reply.code(400);
      return { error: "Job title is required." };
    }
    const existing = (await listTitleProfiles()).find((profile) => profile.jobTitle === jobTitle);
    if (!existing) {
      reply.code(404);
      return { error: "Unknown job title profile." };
    }
    const rawCentreSpecific = request.body?.isCentreSpecific;
    await upsertTitleProfile({
      ...existing,
      qualificationsText: request.body?.qualificationsText ?? existing.qualificationsText,
      // An unchecked checkbox is simply absent from the submitted form, so a
      // missing value means false rather than "leave unchanged".
      isCentreSpecific: rawCentreSpecific === "on" || rawCentreSpecific === true,
    });
    return { ok: true };
  },
);

app.post<{ Body: { lastReviewedByAcronym?: string; jobPositionsFolder?: string } }>(
  "/api/jd/settings/global",
  async (request) => {
    await updateGlobalSettings({
      lastReviewedByAcronym: request.body?.lastReviewedByAcronym,
      jobPositionsFolder: request.body?.jobPositionsFolder,
    });
    return { ok: true };
  },
);

app.get("/api/jd/settings/global", async () => getGlobalSettings());

// Browsers won't follow file:// links from an http page, so the JD list's
// folder button asks the server (which runs on this PC) to open the saved
// folder in Explorer. Only the stored setting is opened - never a path from
// the request.
app.post("/api/jd/open-folder", async (_request, reply) => {
  const { jobPositionsFolder } = await getGlobalSettings();
  const folder = await stat(jobPositionsFolder).catch(() => null);
  if (!folder?.isDirectory()) {
    reply.code(404);
    return { error: `Folder not found: ${jobPositionsFolder}. Check the address in Settings > Folder shortcuts.` };
  }
  spawn("explorer.exe", [jobPositionsFolder], { detached: true, stdio: "ignore", windowsHide: false }).unref();
  return { ok: true };
});

app.post<{ Body: { jobTitle?: string; jobCategory?: string; isCentreSpecific?: unknown } }>(
  "/api/jd/settings/title/create",
  async (request, reply) => {
    const jobTitle = String(request.body?.jobTitle ?? "").trim();
    const jobCategory = String(request.body?.jobCategory ?? "").trim();
    if (!jobTitle || !jobCategory) {
      reply.code(400);
      return { error: "Job title and job category are required." };
    }

    const profiles = await listTitleProfiles();
    if (profiles.some((profile) => profile.jobTitle.toLowerCase() === jobTitle.toLowerCase())) {
      reply.code(409);
      return { error: `"${jobTitle}" already exists.` };
    }

    const rawCentreSpecific = request.body?.isCentreSpecific;
    await upsertTitleProfile({
      jobTitle,
      jobCategory,
      // Append to the end of the existing ordering.
      sortOrder: profiles.reduce((max, profile) => Math.max(max, profile.sortOrder), 0) + 1,
      qualificationsText: "",
      roleSections: [],
      isCentreSpecific: rawCentreSpecific === "on" || rawCentreSpecific === true,
    });
    return { ok: true };
  },
);

app.post<{ Body: { id?: string; kind?: string; centreKey?: string; label?: string; contentHtml?: string } }>(
  "/api/jd/settings/knowledge-doc",
  async (request, reply) => {
    const kind = request.body?.kind === "generic" ? "generic" : "service";
    const label = String(request.body?.label ?? "").trim();
    if (!label) {
      reply.code(400);
      return { error: "Document label is required." };
    }
    await upsertKnowledgeDoc({
      kind,
      centreKey: kind === "service" ? parsePositiveInt(request.body?.centreKey) : null,
      label,
      contentHtml: request.body?.contentHtml ?? "",
    });
    return { ok: true };
  },
);

app.post("/api/jd/settings/ktca-import", async (request, reply) => {
  const upload = await request.file();
  if (!upload) {
    reply.code(400);
    return { error: "Choose a KTCA PDF to import." };
  }
  await upload.toBuffer();
  // Full AI-assisted rate extraction is not yet implemented; acknowledge the
  // upload so the settings panel can prompt for manual entry in the meantime.
  return {
    ok: true,
    message: "KTCA PDF received. Automatic rate extraction isn't available yet — update pay scales manually below.",
  };
});

// The AI chats find Things To Know articles through the help knowledge base,
// so every change to the wiki re-indexes it. Debounced: the editor autosaves
// as the user types, and only the settled text needs embedding.
const WIKI_INDEX_DELAY_MS = 3_000;
let wikiIndexTimer: NodeJS.Timeout | null = null;

function scheduleWikiIndex() {
  if (wikiIndexTimer) clearTimeout(wikiIndexTimer);
  wikiIndexTimer = setTimeout(() => {
    wikiIndexTimer = null;
    void indexWikiArticles(helpKbConfig, app.log).catch((error) =>
      app.log.warn({ error }, "Wiki knowledge base indexing failed"),
    );
  }, WIKI_INDEX_DELAY_MS);
  wikiIndexTimer.unref();
}

// Every wiki mutation (save, archive, delete, duplicate, category rename) is a
// POST under /api/wiki, so one hook covers them all.
app.addHook("onResponse", async (request, reply) => {
  if (request.method === "POST" && request.url.startsWith("/api/wiki") && reply.statusCode < 400) {
    scheduleWikiIndex();
  }
});

// --- Code Snippets -------------------------------------------------------------
// Same shape as the wiki: one page route that renders the shell, plus JSON POST
// mutations the delegated client script reloads on.

app.get<{ Querystring: { snippet?: string } }>("/snippets", async (request, reply) => {
  // Warm the local AI for the snippets chat. Unawaited: never blocks the page.
  void ensureAiRunning(aiConfig, app.log);

  const selectedId = parsePositiveInt(request.query?.snippet);
  const [snippets, categories, selected] = await Promise.all([
    listCodeSnippets(),
    listCodeSnippetCategoriesWithCounts(),
    selectedId != null ? getCodeSnippet(selectedId) : Promise.resolve(null),
  ]);
  return reply.type("text/html; charset=utf-8").send(
    renderSnippetsAppShell({
      list: { snippets, categories },
      editor: { snippet: selected, categories: categories.map((category) => category.name) },
    }),
  );
});

// Categories mirror the wiki's: renaming re-files every snippet under the old
// name, and deleting moves them to General rather than destroying them.
// Registered before /api/snippets/:id so "categories" is never taken as an id.
app.post<{ Body: { name?: string } }>("/api/snippets/categories", async (request, reply) => {
  const result = await createCodeSnippetCategory(request.body?.name);
  if ("error" in result) {
    reply.code(400);
    return result;
  }
  return { ok: true, id: result.id };
});

app.post<{ Params: { id: string }; Body: { name?: string } }>(
  "/api/snippets/categories/:id",
  async (request, reply) => {
    const id = parsePositiveInt(request.params.id);
    if (id == null) {
      reply.code(400);
      return { error: "Valid category id is required." };
    }
    const result = await renameCodeSnippetCategory(id, request.body?.name);
    if ("error" in result) {
      reply.code(400);
      return result;
    }
    return { ok: true };
  },
);

app.post<{ Params: { id: string } }>("/api/snippets/categories/:id/delete", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid category id is required." };
  }
  const result = await deleteCodeSnippetCategory(id);
  if ("error" in result) {
    reply.code(400);
    return result;
  }
  return { ok: true, moved: result.moved };
});

app.post<{ Body: Record<string, unknown> }>("/api/snippets", async (request, reply) => {
  const title = String(request.body?.title ?? "").trim();
  if (!title) {
    reply.code(400);
    return { error: "A snippet title is required." };
  }
  const id = await createCodeSnippet({ ...request.body, title });
  return reply.code(201).send({ ok: true, id });
});

app.post<{ Params: { id: string }; Body: Record<string, unknown> }>("/api/snippets/:id", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid snippet id is required." };
  }
  if (!(await updateCodeSnippet(id, request.body ?? {}))) {
    reply.code(404);
    return { error: "That snippet no longer exists." };
  }
  return { ok: true };
});

app.post<{ Params: { id: string } }>("/api/snippets/:id/duplicate", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid snippet id is required." };
  }
  const newId = await duplicateCodeSnippet(id);
  if (newId == null) {
    reply.code(404);
    return { error: "That snippet no longer exists." };
  }
  return { ok: true, id: newId };
});

// The snippets chat: same SSE shape as the Tasks chat, grounded on the saved
// snippet titles/categories and the snippet open in the editor, if any.
app.post<{
  Body: {
    prompt?: string;
    snippetId?: number | string | null;
    messages?: AiChatHistoryMessageInput[];
  };
}>("/api/snippets/ai/chat/stream", async (request, reply) => {
  const prompt = String(request.body?.prompt ?? "").trim();

  if (!prompt || prompt.length > 2000) {
    reply.code(400);
    return { error: !prompt ? "Prompt is required." : "Prompt is too long. Keep it under 2,000 characters." };
  }

  const openSnippetId = parsePositiveInt(request.body?.snippetId);
  const [snippets, openSnippet] = await Promise.all([
    listCodeSnippets(),
    openSnippetId != null ? getCodeSnippet(openSnippetId) : Promise.resolve(null),
  ]);
  const context = buildSnippetsAiContext({ snippets, openSnippet });

  reply.raw.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
  });

  const writeEvent = (event: string, data: unknown) => {
    reply.raw.write(`event: ${event}\n`);
    reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  // There is no useful canned answer for writing code, so without the local
  // model the chat says so plainly rather than guessing.
  const unavailable = "The local AI isn't available right now, so I can't write snippets. Try again in a minute.";

  try {
    if (aiConfig.AI_PROVIDER === "builtin") {
      writeEvent("chunk", { chunk: unavailable });
    } else {
      await announceModelLoad(writeEvent);
      for await (const chunk of streamLocalChat(aiConfig, buildSnippetsAiChatMessages(context, prompt, request.body?.messages))) {
        writeEvent("chunk", { chunk });
      }
    }
    writeEvent("done", {});
  } catch (error) {
    app.log.warn({ error }, "Snippets AI stream unavailable");
    writeEvent("error", { error: unavailable });
    writeEvent("done", {});
  } finally {
    reply.raw.end();
  }
});

app.post<{ Params: { id: string } }>("/api/snippets/:id/delete", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid snippet id is required." };
  }
  await deleteCodeSnippet(id);
  return { ok: true };
});

// --- Help knowledge base (RAG) ---------------------------------------------------

const helpKbConfig: HelpKbConfig = { ai: aiConfig, embedModel: env.AI_EMBED_MODEL, rootDir: process.cwd() };

// Help-knowledge retrieval for a chat (RAG), shared by every chat endpoint.
// An enhancement only: any failure leaves the chat answering without it.
async function findHelpGrounding(
  prompt: string,
  history: AiChatHistoryMessageInput[] | undefined,
  options: Omit<HelpGroundingOptions, "log">,
): Promise<HelpGrounding | null> {
  try {
    return await buildHelpGrounding(helpKbConfig, buildRetrievalQuery(prompt, history), { ...options, log: app.log });
  } catch (error) {
    app.log.warn({ error }, "Help knowledge grounding unavailable");
    return null;
  }
}

// The dashboard and Communications chats already carry a large data context
// and the chat model runs with Ollama's default 4,096-token window, so they
// get two short excerpts (~500 tokens). Measured on 2026-10-16: dashboard
// prompts ran ~2,600-2,750 tokens without help and ~3,300 with 2,400 chars of
// it; the Communications prompt reached ~3,800.
// Things To Know articles compete in the same ranking, so a third excerpt
// leaves room for one alongside the help guides. Still far below the up to
// 9,000 characters of wiki text these chats carried before the wiki joined
// the knowledge base.
const DATA_CHAT_HELP_OPTIONS = {
  sources: ["infocare", "meta", "google-analytics", "wiki"],
  maxChunks: 3,
  charBudget: 3000,
} as const satisfies Omit<HelpGroundingOptions, "log">;
// General Chat answers anything, so it draws only on the user's own wiki, with
// room for a full article.
const GENERAL_CHAT_HELP_OPTIONS = {
  sources: ["wiki"],
  maxChunks: 4,
  charBudget: 6000,
} as const satisfies Omit<HelpGroundingOptions, "log">;
// The Communications prompt is only large when it carries local Postmark data
// (~3,800 tokens measured); otherwise it is under 1,000, so a how-to question
// can have the room a full help answer needs.
const COMMS_HELP_SOURCES = ["mailchimp", "google-analytics", "meta", "infocare", "wiki"] as const;
function commsChatHelpOptions(hasLocalData: boolean): Omit<HelpGroundingOptions, "log"> {
  return hasLocalData
    ? { sources: COMMS_HELP_SOURCES, maxChunks: 2, charBudget: 2000 }
    : { sources: COMMS_HELP_SOURCES, maxChunks: 4, charBudget: 6000 };
}
// --- Website knowledge base (RAG) ------------------------------------------------
// The wiki about the public website and the text of its live pages, held in
// website/rag (its own SQLite file, not this app's database).

const websiteKbConfig: WebsiteKbConfig = { ai: aiConfig, embedModel: env.AI_EMBED_MODEL, rootDir: process.cwd() };

// General Chat has the room for a complete "which pages ..." list.
const GENERAL_CHAT_WEBSITE_OPTIONS = { maxChunks: 4, charBudget: 7000 } as const;
// The dashboard chat carries its own data, so it only takes the website when
// the question names it, and the website shares the help excerpts' room.
const DATA_CHAT_WEBSITE_OPTIONS = { maxChunks: 2, charBudget: 2000, requireTopic: true } as const;
const HELP_OPTIONS_BESIDE_WEBSITE = { maxChunks: 1, charBudget: 1000 } as const;

// Help and website knowledge for one chat question, as one grounding block.
// When the question is about the website, the help excerpts shrink to make
// room for it, so the prompt stays inside the chat model's window.
async function findKnowledgeGrounding(
  prompt: string,
  history: AiChatHistoryMessageInput[] | undefined,
  helpOptions: Omit<HelpGroundingOptions, "log">,
  websiteOptions: Omit<WebsiteGroundingOptions, "log">,
): Promise<HelpGrounding | null> {
  // The website search uses the question alone: a "which pages ..." list is
  // built from its words, and earlier turns would add words to match.
  const website = await buildWebsiteGrounding(websiteKbConfig, prompt, { ...websiteOptions, log: app.log });
  const help = await findHelpGrounding(prompt, history, website ? { ...helpOptions, ...HELP_OPTIONS_BESIDE_WEBSITE } : helpOptions);
  const text = joinGrounding(website?.text, help?.text);
  return text ? { text, sources: help?.sources ?? [] } : null;
}

// Re-reads the live website's pages and rebuilds the website index: shortly
// after startup, then weekly. Read-only on the website, one page at a time.
const WEBSITE_KB_STARTUP_DELAY_MS = 3 * 60_000;
const WEBSITE_KB_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;
const WEBSITE_PAGES_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function startWebsiteKbSyncLoop() {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      const { pagesReadAt } = getWebsiteKbStatus(websiteKbConfig);
      if (!pagesReadAt || Date.now() - Date.parse(pagesReadAt) > WEBSITE_PAGES_MAX_AGE_MS) {
        const read = await syncWebsitePages(websiteKbConfig.rootDir, app.log);
        // A failed read is tried again at the next check.
        if (read.pages > 0 && read.failed === 0) markWebsitePagesRead(websiteKbConfig);
      }
      // Picks up wiki pages written or edited since the last run.
      await indexWebsiteWiki(websiteKbConfig, app.log);
    } catch (error) {
      app.log.warn({ error: String(error) }, "Website knowledge base refresh failed");
    } finally {
      running = false;
    }
  };
  setTimeout(() => void run(), WEBSITE_KB_STARTUP_DELAY_MS).unref();
  setInterval(() => void run(), WEBSITE_KB_CHECK_INTERVAL_MS).unref();
}

function joinGrounding(...parts: Array<string | null | undefined>): string | null {
  const present = parts.map((part) => part?.trim()).filter((part): part is string => !!part);
  return present.length ? present.join("\n\n") : null;
}

// Keeps the help knowledge base fresh: checked shortly after startup (so it
// never slows the boot) and daily after that. Local documents are re-read on
// every check; a help centre is only re-crawled when its last complete crawl
// is older than that source's refresh period.
const HELP_KB_STARTUP_DELAY_MS = 60_000;
const HELP_KB_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

function startHelpKbSyncLoop() {
  let running = false;
  const run = () => {
    // A crawl can outlast the interval; never start a second check over it.
    if (running) return;
    running = true;
    void syncHelpKbIfStale(helpKbConfig, app.log)
      .catch((error) => app.log.warn({ error }, "Help knowledge sync check failed"))
      .finally(() => {
        running = false;
      });
  };
  setTimeout(run, HELP_KB_STARTUP_DELAY_MS).unref();
  setInterval(run, HELP_KB_CHECK_INTERVAL_MS).unref();
}

// --- Subscriptions -----------------------------------------------------------
// Same shape as Code Snippets, without the chat: one page route that renders the
// shell, plus JSON POST mutations the delegated client script reloads on.

app.get<{ Querystring: { subscription?: string } }>("/subscriptions", async (request, reply) => {
  const selectedId = parsePositiveInt(request.query?.subscription);
  const [subscriptions, categories, selected] = await Promise.all([
    listSubscriptions(),
    listSubscriptionCategoriesWithCounts(),
    selectedId != null ? getSubscription(selectedId) : Promise.resolve(null),
  ]);
  reply.type("text/html; charset=utf-8");
  return renderSubscriptionsAppShell({
    list: { subscriptions, categories },
    editor: { subscription: selected, categories: categories.map((category) => category.name) },
  });
});

// Registered before /api/subscriptions/:id so "categories" is never taken as an id.
app.post<{ Body: { name?: string } }>("/api/subscriptions/categories", async (request, reply) => {
  const result = await createSubscriptionCategory(request.body?.name);
  if ("error" in result) {
    reply.code(400);
    return result;
  }
  return { ok: true, id: result.id };
});

app.post<{ Params: { id: string }; Body: { name?: string } }>("/api/subscriptions/categories/:id", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid category id is required." };
  }
  const result = await renameSubscriptionCategory(id, request.body?.name);
  if ("error" in result) {
    reply.code(400);
    return result;
  }
  return result;
});

app.post<{ Params: { id: string } }>("/api/subscriptions/categories/:id/delete", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid category id is required." };
  }
  const result = await deleteSubscriptionCategory(id);
  if ("error" in result) {
    reply.code(400);
    return result;
  }
  return result;
});

app.post<{ Body: Record<string, unknown> }>("/api/subscriptions", async (request, reply) => {
  const title = String(request.body?.title ?? "").trim();
  if (!title) {
    reply.code(400);
    return { error: "A title is required." };
  }
  const id = await createSubscription({ ...request.body, title });
  return { ok: true, id };
});

app.post<{ Params: { id: string }; Body: Record<string, unknown> }>("/api/subscriptions/:id", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid subscription id is required." };
  }
  if (!(await updateSubscription(id, request.body ?? {}))) {
    reply.code(404);
    return { error: "That subscription no longer exists." };
  }
  return { ok: true };
});

app.post<{ Params: { id: string } }>("/api/subscriptions/:id/duplicate", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid subscription id is required." };
  }
  const newId = await duplicateSubscription(id);
  if (newId == null) {
    reply.code(404);
    return { error: "That subscription no longer exists." };
  }
  return { ok: true, id: newId };
});

app.post<{ Params: { id: string } }>("/api/subscriptions/:id/delete", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid subscription id is required." };
  }
  await deleteSubscription(id);
  return { ok: true };
});

app.post<{ Params: { id: string } }>("/api/subscriptions/:id/used", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid subscription id is required." };
  }
  await markSubscriptionUsed(id);
  return { ok: true };
});

// --- Sector Insight -----------------------------------------------------------
// Competitors and other ECE services (src/sector/): one page route, JSON POST
// mutations, the update run (monthly in the background, or Update now) and a
// chat that answers from the exact rows the question matches.

const sectorSyncConfig: SectorSyncConfig = { ai: aiConfig, rootDir: process.cwd() };

app.get<{ Querystring: { centre?: string } }>("/sector", async (request, reply) => {
  const openId = parsePositiveInt(request.query?.centre);
  const [centres, runs, lastCompletedAt, openCentre] = await Promise.all([
    openId != null ? Promise.resolve([]) : listSectorCentres(),
    openId != null ? Promise.resolve([]) : listSectorCrawlRuns(),
    lastSectorSyncCompletedAt(),
    openId != null ? getSectorCentre(openId) : Promise.resolve(undefined),
  ]);
  reply.type("text/html; charset=utf-8");
  return renderSectorAppShell({ centres, runs, lastCompletedAt, progress: getSectorSyncProgress(), openCentre });
});

// Sector Insight's print button: the centres shown in the list (ids sent by
// the page, in list order) as a PDF, with the filters named in the header.
app.get<{ Querystring: { ids?: string; filters?: string } }>("/api/sector/pdf", async (request, reply) => {
  const rawIds = request.query?.ids;
  const ids =
    rawIds == null
      ? null
      : new Set(
          String(rawIds)
            .split(",")
            .map((id) => parsePositiveInt(id))
            .filter((id): id is number => id != null),
        );
  const filters = String(request.query?.filters ?? "").slice(0, 300);
  const centres = selectSectorPrintCentres(await listSectorCentres(), ids);
  const buffer = await generateSectorPdfBuffer(centres, filters);
  return reply
    .type("application/pdf")
    .header("Content-Disposition", attachmentDownloadHeader(sectorPdfFilename()))
    .send(buffer);
});

app.post("/api/sector/sync", async (_request, reply) => {
  if (getSectorSyncProgress().running) {
    reply.code(409);
    return { error: "An update is already running." };
  }
  void runSectorSync(sectorSyncConfig, "manual", app.log);
  return { ok: true };
});

app.get("/api/sector/sync/status", async () => getSectorSyncProgress());

app.post<{ Params: { id: string }; Body: Record<string, unknown> }>("/api/sector/centres/:id", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid centre id is required." };
  }
  if (!(await updateSectorCentre(id, request.body ?? {}))) {
    reply.code(404);
    return { error: "That centre no longer exists." };
  }
  return { ok: true };
});

// Promotion changes answer with the centre's refreshed promotions table, which
// the page swaps in place.
async function sectorPromotionsFragment(centreId: number) {
  const centre = await getSectorCentre(centreId);
  return centre ? renderSectorCentrePromotions(centre) : "";
}

app.post<{ Params: { id: string }; Body: Record<string, unknown> }>("/api/sector/centres/:id/promotions", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid centre id is required." };
  }
  if (!(await addSectorPromotion(id, request.body ?? {}))) {
    reply.code(400);
    return { error: "Enter the promotion's wording." };
  }
  return { ok: true, html: await sectorPromotionsFragment(id) };
});

for (const action of ["end", "delete"] as const) {
  app.post<{ Params: { id: string } }>(`/api/sector/promotions/:id/${action}`, async (request, reply) => {
    const id = parsePositiveInt(request.params.id);
    if (id == null) {
      reply.code(400);
      return { error: "Valid promotion id is required." };
    }
    const promotion = await prisma.sectorPromotion.findUnique({ where: { id }, select: { centreId: true } });
    if (!promotion) {
      reply.code(404);
      return { error: "That promotion no longer exists." };
    }
    await (action === "end" ? endSectorPromotion(id) : deleteSectorPromotion(id));
    return { ok: true, html: await sectorPromotionsFragment(promotion.centreId) };
  });
}

// --- Budget ----------------------------------------------------------------
// Replaces the yearly Budget Calculator workbooks. Every change answers with
// the page's panel bodies (renderBudgetFragments), which it swaps in place.

function parseBudgetYear(value: unknown): number | null {
  const year = Number.parseInt(String(value ?? ""), 10);
  return Number.isInteger(year) && year >= 2000 && year <= 2100 ? year : null;
}

// The roll and Meta results Year Over Year sets the spend against. Fails
// soft: the Budget page works without them.
async function readBudgetOutcomes() {
  try {
    return await readBudgetOutcomeMonths();
  } catch (error) {
    app.log.warn({ error }, "Budget marketing results unavailable");
    return [];
  }
}

async function readBudgetPageData(startYear: number): Promise<BudgetPageData> {
  const now = new Date();
  // The current financial year always exists, so the page opens on it.
  // The current year is created by itself on 1 July: subscriptions that have
  // not ended carry over from the latest year before it, as with New year.
  const currentYear = financialYearOf(now);
  const existingYears = (await readBudgetYears()).map((year) => year.startYear);
  if (!existingYears.includes(currentYear)) {
    const earlier = existingYears.filter((year) => year < currentYear);
    if (earlier.length) await copyActiveBudgetSubscriptions(Math.max(...earlier), currentYear);
  }
  await ensureBudgetYear(currentYear);
  const selected = await readBudgetYearData(startYear);
  const [years, all, subscriptionNames, outcomes] = await Promise.all([readBudgetYears(), readAllBudgetYearData(), readBudgetSubscriptionNames(), readBudgetOutcomes()]);
  const previous = all.find((data) => data.year.startYear === startYear - 1) ?? null;
  return { years, selected, previous, all, subscriptionNames, outcomes, now };
}

async function budgetFragmentsReply(body: { year?: unknown } | undefined) {
  const year = parseBudgetYear(body?.year) ?? financialYearOf(new Date());
  return { ok: true, fragments: renderBudgetFragments(await readBudgetPageData(year)) };
}

app.get<{ Querystring: { year?: string; panel?: string } }>("/budget", async (request, reply) => {
  const year = parseBudgetYear(request.query?.year) ?? financialYearOf(new Date());
  reply.type("text/html; charset=utf-8");
  return renderBudgetAppShell(await readBudgetPageData(year), request.query?.panel ?? null);
});

app.get<{ Querystring: { year?: string } }>("/fragments/budget", async (request) => budgetFragmentsReply({ year: request.query?.year }));

app.get<{ Querystring: { year?: string } }>("/api/budget/pdf", async (request, reply) => {
  const year = parseBudgetYear(request.query?.year) ?? financialYearOf(new Date());
  const data = await readBudgetPageData(year);
  const buffer = await renderBudgetPdf(data.selected, data.previous, data.all, data.now, data.outcomes);
  return reply.type("application/pdf").header("Content-Disposition", attachmentDownloadHeader(budgetPdfFilename(year))).send(buffer);
});

app.post<{ Params: { year: string }; Body: Record<string, unknown> }>("/api/budget/years/:year/settings", async (request, reply) => {
  const year = parseBudgetYear(request.params.year);
  if (year == null) {
    reply.code(400);
    return { ok: false, error: "Valid financial year is required." };
  }
  const body = request.body ?? {};
  // The threshold is worked out (budgetThresholdPercent), never set from here.
  await updateBudgetYearSettings(year, { operatingBudget: body.operatingBudget, report: body.report, outlook: body.outlook });
  // The year type can be set for another year than the one on the page
  // (Year Over Year lists three), so the panels come back for the page's year.
  return budgetFragmentsReply({ year: parseBudgetYear(body.year) ?? year });
});

// The year's report for the Generate report window: the saved one, or one
// written from the figures now (fresh=1 writes it again regardless). Nothing
// is stored here; Save goes through the settings route above.
app.get<{ Params: { year: string }; Querystring: { fresh?: string } }>("/api/budget/years/:year/report", async (request, reply) => {
  const year = parseBudgetYear(request.params.year);
  if (year == null) {
    reply.code(400);
    return { ok: false, error: "Valid financial year is required." };
  }
  const data = await readBudgetPageData(year);
  const saved = data.selected.year.report.trim();
  return { ok: true, report: saved && request.query?.fresh !== "1" ? saved : buildBudgetReport(data.selected, data.previous, data.now) };
});

// Additional budget for a purchase category in the selected year (a one-off,
// part of the year's budget). A blank or zero amount removes it.
app.post<{ Body: Record<string, unknown> }>("/api/budget/additional", async (request, reply) => {
  const body = request.body ?? {};
  const year = parseBudgetYear(body.year) ?? financialYearOf(new Date());
  if (!(await setBudgetAdditional(year, body.category, body.amount))) {
    reply.code(400);
    return { ok: false, error: "Enter the additional budget as an amount, or leave it blank to remove it." };
  }
  return budgetFragmentsReply(body);
});

// New year: the year after the latest, with the latest year's active subscriptions.
app.post("/api/budget/years/new", async () => {
  const years = await readBudgetYears();
  const latest = years.length ? Math.max(...years.map((year) => year.startYear)) : financialYearOf(new Date()) - 1;
  await copyActiveBudgetSubscriptions(latest, latest + 1);
  return { ok: true, startYear: latest + 1 };
});

app.post<{ Body: Record<string, unknown> }>("/api/budget/subscriptions", async (request, reply) => {
  const body = request.body ?? {};
  const year = parseBudgetYear(body.year) ?? financialYearOf(new Date());
  const budgetYear = await ensureBudgetYear(year);
  const existingId = await findBudgetSubscriptionIdByName(body.name);
  if (existingId != null && (await prisma.budgetSubscriptionYear.count({ where: { subscriptionId: existingId, budgetYearId: budgetYear.id } })) > 0) {
    reply.code(400);
    return { ok: false, error: `${String(body.name ?? "").trim()} is already in ${budgetYear.label}. Edit it there instead.` };
  }
  if (!(await createBudgetSubscription(budgetYear.id, body, existingId ?? undefined))) {
    reply.code(400);
    return { ok: false, error: "Enter the subscription's name and amount." };
  }
  return budgetFragmentsReply(body);
});

app.post<{ Params: { id: string }; Body: Record<string, unknown> }>("/api/budget/subscriptions/:id", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null || !(await updateBudgetSubscription(id, request.body ?? {}))) {
    reply.code(400);
    return { ok: false, error: "That subscription could not be saved. Check the amount." };
  }
  return budgetFragmentsReply(request.body);
});

app.post<{ Params: { id: string }; Body: Record<string, unknown> }>("/api/budget/subscriptions/:id/end", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null || !(await endBudgetSubscription(id, request.body?.tally))) {
    reply.code(404);
    return { ok: false, error: "That subscription no longer exists." };
  }
  return budgetFragmentsReply(request.body);
});

app.post<{ Params: { id: string }; Body: Record<string, unknown> }>("/api/budget/subscriptions/:id/delete", async (request) => {
  const id = parsePositiveInt(request.params.id);
  if (id != null) await deleteBudgetSubscription(id);
  return budgetFragmentsReply(request.body);
});

app.post<{ Body: Record<string, unknown> }>("/api/budget/expenses", async (request, reply) => {
  const body = request.body ?? {};
  const year = parseBudgetYear(body.year) ?? financialYearOf(new Date());
  try {
    if (!(await createBudgetExpense(year, body))) {
      reply.code(400);
      return { ok: false, error: "Enter the supplier and amount." };
    }
  } catch (error) {
    if (!(error instanceof BudgetRateError)) throw error;
    reply.code(502);
    return { ok: false, error: `${error.message} Nothing was saved. Try again, or enter the amount in NZD.` };
  }
  return budgetFragmentsReply(body);
});

app.post<{ Params: { id: string }; Body: Record<string, unknown> }>("/api/budget/expenses/:id", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  try {
    if (id == null || !(await updateBudgetExpense(id, request.body ?? {}))) {
      reply.code(400);
      return { ok: false, error: "That purchase could not be saved." };
    }
  } catch (error) {
    if (!(error instanceof BudgetRateError)) throw error;
    reply.code(502);
    return { ok: false, error: `${error.message} Nothing was saved. Try again, or enter the amount in NZD.` };
  }
  return budgetFragmentsReply(request.body);
});

app.post<{ Params: { id: string }; Body: Record<string, unknown> }>("/api/budget/expenses/:id/delete", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null || !(await deleteBudgetExpense(id))) {
    reply.code(400);
    return { ok: false, error: "That purchase could not be deleted." };
  }
  return budgetFragmentsReply(request.body);
});

// A purchase category is the group its purchases share. Renaming applies to
// every year; deleting removes its purchases in the selected year. Both are
// refused for a category holding Meta rows (read-only).
app.post<{ Body: Record<string, unknown> }>("/api/budget/categories/rename", async (request, reply) => {
  const body = request.body ?? {};
  if (!(await renameBudgetExpenseCategory(body.from, body.to))) {
    reply.code(400);
    return { ok: false, error: "That category could not be renamed." };
  }
  return budgetFragmentsReply(body);
});

// In predictions (opt-in): only a ticked category's purchases carry on at the
// same monthly rate in the predicted spend.
app.post<{ Body: Record<string, unknown> }>("/api/budget/categories/predict", async (request, reply) => {
  const body = request.body ?? {};
  if (!(await setBudgetCategoryProjected(body.category, body.on === true))) {
    reply.code(400);
    return { ok: false, error: "That category could not be changed." };
  }
  return budgetFragmentsReply(body);
});

app.post<{ Body: Record<string, unknown> }>("/api/budget/categories/delete", async (request, reply) => {
  const body = request.body ?? {};
  const year = parseBudgetYear(body.year) ?? financialYearOf(new Date());
  if (!(await deleteBudgetExpenseCategory(year, body.category))) {
    reply.code(400);
    return { ok: false, error: "That category could not be deleted." };
  }
  return budgetFragmentsReply(body);
});

// A future spend category is the project its spends share, in the selected
// year. Deleting removes only the spends still to buy.
app.post<{ Body: Record<string, unknown> }>("/api/budget/future-categories/rename", async (request, reply) => {
  const body = request.body ?? {};
  const year = parseBudgetYear(body.year) ?? financialYearOf(new Date());
  if (!(await renameBudgetFutureCategory(year, body.from, body.to))) {
    reply.code(400);
    return { ok: false, error: "That category could not be renamed." };
  }
  return budgetFragmentsReply(body);
});

app.post<{ Body: Record<string, unknown> }>("/api/budget/future-categories/delete", async (request, reply) => {
  const body = request.body ?? {};
  const year = parseBudgetYear(body.year) ?? financialYearOf(new Date());
  if (!(await deleteBudgetFutureCategory(year, body.category))) {
    reply.code(400);
    return { ok: false, error: "That category could not be deleted." };
  }
  return budgetFragmentsReply(body);
});

app.post<{ Body: Record<string, unknown> }>("/api/budget/future", async (request, reply) => {
  const body = request.body ?? {};
  const year = await ensureBudgetYear(parseBudgetYear(body.year) ?? financialYearOf(new Date()));
  if (!(await createBudgetFutureSpend(year.id, body))) {
    reply.code(400);
    return { ok: false, error: "Enter the project and amount." };
  }
  return budgetFragmentsReply(body);
});

app.post<{ Params: { id: string }; Body: Record<string, unknown> }>("/api/budget/future/:id", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null || !(await updateBudgetFutureSpend(id, request.body ?? {}))) {
    reply.code(400);
    return { ok: false, error: "That desire spend could not be saved." };
  }
  return budgetFragmentsReply(request.body);
});

app.post<{ Params: { id: string }; Body: Record<string, unknown> }>("/api/budget/future/:id/delete", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null || !(await deleteBudgetFutureSpend(id))) {
    reply.code(400);
    return { ok: false, error: "That desire spend could not be deleted." };
  }
  return budgetFragmentsReply(request.body);
});

app.post<{ Params: { id: string }; Body: Record<string, unknown> }>("/api/budget/future/:id/bought", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null || !(await markBudgetFutureSpendBought(id, { spentOn: request.body?.spentOn }))) {
    reply.code(400);
    return { ok: false, error: "That desire spend is already bought or no longer exists." };
  }
  return budgetFragmentsReply(request.body);
});

// Same SSE shape as the other chats, plus a "results" event first: the exact
// centres the question matches, which the page lists under the reply.
app.post<{
  Body: {
    prompt?: string;
    centreId?: number | string | null;
    messages?: AiChatHistoryMessageInput[];
  };
}>("/api/sector/ai/chat/stream", async (request, reply) => {
  const prompt = String(request.body?.prompt ?? "").trim();

  if (!prompt || prompt.length > 2000) {
    reply.code(400);
    return { error: !prompt ? "Prompt is required." : "Prompt is too long. Keep it under 2,000 characters." };
  }

  const openCentreId = parsePositiveInt(request.body?.centreId);
  const centres = await listSectorCentres();
  const plan = planSectorAnswer(centres, prompt, request.body?.messages, openCentreId);
  // A one- to three-centre answer carries each centre's full record, ended
  // promotions included.
  if (plan.matches.length > 0 && plan.matches.length <= 3) {
    const detailed = await Promise.all(plan.matches.map((centre) => getSectorCentre(centre.id)));
    plan.matches = detailed.filter((centre): centre is NonNullable<typeof centre> => centre != null);
  }
  const context = buildSectorAiContext(centres, plan, new Date().toISOString().slice(0, 10));

  reply.raw.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
  });

  const writeEvent = (event: string, data: unknown) => {
    reply.raw.write(`event: ${event}\n`);
    reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  if (plan.results) writeEvent("results", plan.results);
  const fallback = buildSectorFallbackAnswer(plan, centres);

  try {
    if (aiConfig.AI_PROVIDER === "builtin") {
      writeEvent("chunk", { chunk: fallback });
    } else {
      await announceModelLoad(writeEvent);
      for await (const chunk of streamLocalChat(aiConfig, buildSectorAiChatMessages(context, prompt, request.body?.messages))) {
        writeEvent("chunk", { chunk });
      }
    }
    writeEvent("done", {});
  } catch (error) {
    app.log.warn({ error }, "Sector AI stream unavailable");
    // The matching list has already been sent, so the reply still answers.
    writeEvent("chunk", { chunk: fallback });
    writeEvent("done", {});
  } finally {
    reply.raw.end();
  }
});

// --- Enrolment Quality ------------------------------------------------------------
// % full roll by month per centre. The panel body is a fragment swapped in
// place by its own script (window, sort, capacity edits, fetch progress).

// The open row after a fragment swap: a centre, or 0 for All kindergartens.
function parseRollOpen(value: unknown): number | null {
  return String(value ?? "") === String(ORGANISATION_ROW_KEY) ? ORGANISATION_ROW_KEY : parsePositiveInt(value);
}

// sltFilter is the panel's SLT filter value (rollSlt). Left out by callers
// that need every centre (urgency scores, chat grounding): they get no filter
// and the contact list is not read.
async function loadEnrolmentQualityView(
  windowKey: RollWindowKey,
  sort: RollSort,
  openCentreKey: number | null = null,
  sltFilter?: string | null,
): Promise<EnrolmentQualityView> {
  const currentMonth = monthKey(new Date());
  const [centres, months, capacities, contacts] = await Promise.all([
    readOpenCentreReferences(),
    readCentreMonthlyRolls(addMonths(currentMonth, -(ROLL_HISTORY_MONTHS - 1)), currentMonth),
    readOperatingCapacities(),
    sltFilter === undefined ? [] : readSeniorTeacherList(),
  ]);
  const slt = resolveSlt(sltFilter, contacts);
  const rows = filterBySlt(
    buildEnrolmentQualityRows({ centres, months, capacities, windowKey, currentMonth }),
    (row) => row.name,
    slt,
    contacts,
  );
  // Under a filter the total row adds up that SLT's centres only.
  const organisation = buildOrganisationRollRow(rows);

  return {
    rows: sortEnrolmentQualityRows(rows, sort),
    organisation: organisation && slt ? { ...organisation, name: sltTotalName(slt) } : organisation,
    windowKey,
    sort,
    currentMonth,
    progress: getRollHistoryProgress(),
    openCentreKey,
    slt,
    sltOptions: listSltNames(contacts),
  };
}

// The Infocare Analytics urgency score uses each centre's % full roll (newest
// complete month, and a year before). Attached at read time so the table,
// bands and Beep Beep all score the same way; without roll data a centre is
// scored on enrolled children against its licence, as before.
// The capacity edited in Enrolment Quality replaces the licence here too
// (read time, so a save shows at once; stored Infocare figures are untouched).
async function withRollSignals(set: LatestSnapshotSet | null): Promise<LatestSnapshotSet | null> {
  if (!set) return set;
  try {
    const view = await loadEnrolmentQualityView("2Y", "asc");
    const signals = new Map(view.rows.map((row) => [row.centreKey, rollSignalForRow(row)]));
    const capacities = new Map(view.rows.map((row) => [row.centreKey, row.capacities]));
    return {
      ...set,
      snapshots: set.snapshots.map((snapshot) => ({
        ...withOperatingCapacity(snapshot, capacities.get(snapshot.centreKey) ?? []),
        ...(signals.get(snapshot.centreKey) ?? {}),
      })),
    };
  } catch (error) {
    app.log.warn({ error }, "Roll figures unavailable for the urgency score");
    return set;
  }
}

// A centre's Infocare Analytics history, each week on the capacity in force
// that month (the same Enrolment Quality figures as above).
async function readCentreAnalyticsHistory(centreKey: number, options: { fromDate: Date; toDate: Date }) {
  const [history, capacities] = await Promise.all([
    readCentreSnapshotHistory(centreKey, options),
    readOperatingCapacities().catch((error: unknown) => {
      app.log.warn({ error }, "Enrolment Quality capacities unavailable for the analytics history");
      return [];
    }),
  ]);
  const centreCapacities = capacities.filter((entry) => entry.centreKey === centreKey);
  return history.map((entry) => ({ ...entry, snapshot: withOperatingCapacity(entry.snapshot, centreCapacities) }));
}

// Dashboard chat grounding: only for questions about roll, enrolment levels
// or trends, so other questions keep the room in the 4,096-token window.
// An enhancement only: any failure leaves the chat answering without it.
const ENROLMENT_QUALITY_PROMPT_PATTERN =
  /\b(roll|enrolment|enrollment|enrolled|occupancy|utili[sz]ation|capacity|placements?|slipp|declin|dropp|falling|trend|diminish|attendance|how full|doing well)/i;

async function findMetaResponseGroundingSafely(prompt: string, selectedCentreKey: number | null): Promise<string | null> {
  try {
    return await findMetaResponseGrounding(prompt, selectedCentreKey);
  } catch (error) {
    app.log.warn({ error }, "Meta advert review grounding unavailable");
    return null;
  }
}

async function findEnrolmentQualityGrounding(prompt: string, selectedCentreKey: number | null): Promise<string | null> {
  if (!ENROLMENT_QUALITY_PROMPT_PATTERN.test(prompt)) return null;
  try {
    const view = await loadEnrolmentQualityView("12M", "interest");
    return buildEnrolmentQualityGrounding(view.rows, view.windowKey, {
      includeCentreKeys: selectedCentreKey == null ? [] : [selectedCentreKey],
    });
  } catch (error) {
    app.log.warn({ error }, "Enrolment Quality grounding unavailable");
    return null;
  }
}

// The Budget page's figures for budget-shaped prompts (Beep Beep and General
// Chat), through the shared extraGrounding seam. Fails soft; no AI call.
async function findBudgetGrounding(prompt: string): Promise<string | null> {
  if (!isBudgetPrompt(prompt)) return null;
  try {
    return buildBudgetGrounding(await readAllBudgetYearData(), new Date(), await readBudgetOutcomes()) || null;
  } catch (error) {
    app.log.warn({ error }, "Budget grounding unavailable");
    return null;
  }
}

// Beep Beep's opening messages for one centre, swapped into the chat when a
// centre is opened in another panel (Enrolment Quality) without reloading /app.
app.get<{ Querystring: { centre?: string; window?: string; sort?: string } }>("/fragments/ai-chat", async (request, reply) => {
  const centreKey = Number.parseInt(String(request.query?.centre ?? ""), 10);
  if (Number.isNaN(centreKey)) {
    return reply.code(400).send({ error: "Choose a centre." });
  }
  const snapshotSet = await withRollSignals(await readLatestAnalyticsSnapshotSet());
  const windowKey = resolveWindowKey(request.query?.window);
  const latestRunDate = snapshotSet ? new Date(snapshotSet.runDate) : new Date();
  const [centreHistory, annualHistory, notes, metaResponseSummary, enrolmentQuality] = await Promise.all([
    readCentreAnalyticsHistory(centreKey, { fromDate: resolveWindowStartDate(latestRunDate, windowKey), toDate: latestRunDate }),
    readCentreAnalyticsHistory(centreKey, { fromDate: resolveWindowStartDate(latestRunDate, "12M"), toDate: latestRunDate }),
    readLatestMetaRecommendationNotesForCentre(centreKey, 3),
    readMetaResponseSummaries()
      .then(({ summaries }) => summaries.get(centreKey) ?? null)
      .catch((error: unknown) => {
        app.log.warn({ error }, "Meta advert reviews unavailable");
        return null;
      }),
    loadEnrolmentQualityView("12M", "interest").catch((error: unknown) => {
      app.log.warn({ error }, "Enrolment Quality unavailable");
      return null;
    }),
  ]);
  return reply
    .type("text/html; charset=utf-8")
    .send(
      renderAiChatMessages(
        snapshotSet,
        centreKey,
        windowKey,
        centreHistory,
        annualHistory,
        notes,
        resolveServiceSort(request.query?.sort),
        enrolmentQuality,
        metaResponseSummary,
      ),
    );
});

app.get<{ Querystring: { rollWindow?: string; rollSort?: string; rollOpen?: string; rollSlt?: string } }>(
  "/fragments/enrolment-quality",
  async (request, reply) => {
    const view = await loadEnrolmentQualityView(
      resolveRollWindowKey(request.query?.rollWindow),
      resolveRollSort(request.query?.rollSort),
      parseRollOpen(request.query?.rollOpen),
      request.query?.rollSlt ?? null,
    );
    return reply.type("text/html; charset=utf-8").send(renderEnrolmentQualityBody(view));
  },
);

app.post("/api/enrolment-quality/sync", async (_request, reply) => {
  if (getRollHistoryProgress().running) {
    reply.code(409);
    return { error: "An update from Infocare is already running." };
  }
  void runRollHistorySync(app.log);
  return { ok: true };
});

app.get("/api/enrolment-quality/sync/status", async () => getRollHistoryProgress());

// The panel's PDF button: the same period and order as on screen.
app.get<{ Querystring: { rollWindow?: string; rollSort?: string; rollSlt?: string } }>("/api/enrolment-quality/pdf", async (request, reply) => {
  const view = await loadEnrolmentQualityView(
    resolveRollWindowKey(request.query?.rollWindow),
    resolveRollSort(request.query?.rollSort),
    null,
    request.query?.rollSlt ?? null,
  );
  const buffer = await generateEnrolmentQualityPdfBuffer(view);
  return reply
    .type("application/pdf")
    .header("Content-Disposition", attachmentDownloadHeader(enrolmentQualityPdfFilename(view)))
    .send(buffer);
});

// Infocare Analytics' print button: the same window and order as on screen.
app.get<{ Querystring: { window?: string; sort?: string; slt?: string } }>("/api/analytics/pdf", async (request, reply) => {
  const snapshotSet = await withRollSignals(await readLatestAnalyticsSnapshotSet());
  if (!snapshotSet?.snapshots.length) {
    return reply.code(404).send({ error: "No Infocare analytics snapshot yet." });
  }
  const windowKey = resolveWindowKey(request.query?.window);
  const contacts = request.query?.slt ? await readSeniorTeacherList() : [];
  const slt = resolveSlt(request.query?.slt, contacts);
  const buffer = await generateAnalyticsPdfBuffer(
    { ...snapshotSet, snapshots: filterBySlt(snapshotSet.snapshots, (row) => row.serviceName, slt, contacts) },
    windowKey,
    resolveServiceSort(request.query?.sort),
    new Date(),
    slt,
  );
  return reply
    .type("application/pdf")
    .header("Content-Disposition", attachmentDownloadHeader(analyticsPdfFilename(windowKey, new Date(), slt)))
    .send(buffer);
});

// Waitlist Quality's print button: the latest waitlist report.
app.get("/api/waitlist/pdf", async (_request, reply) => {
  const report = await readWaitlistDiscoveryReport();
  if (!report) {
    return reply.code(404).send({ error: "No waitlist report yet." });
  }
  const buffer = await generateWaitlistPdfBuffer(report);
  return reply
    .type("application/pdf")
    .header("Content-Disposition", attachmentDownloadHeader(waitlistPdfFilename()))
    .send(buffer);
});

// The editor's Save: removals and the new figure arrive together and are
// applied in one transaction. Nothing is written before Save.
app.post<{ Body: { centreKey?: unknown; removeIds?: unknown; add?: { amCapacity?: unknown; pmCapacity?: unknown; under2Capacity?: unknown; effectiveFrom?: unknown; note?: unknown } | null } }>(
  "/api/enrolment-quality/capacity",
  async (request, reply) => {
    const centreKey = parsePositiveInt(request.body?.centreKey);
    const rawRemove = request.body?.removeIds ?? [];
    const removeIds = Array.isArray(rawRemove) ? rawRemove.map((id) => parsePositiveInt(id)) : [null];
    if (centreKey == null || removeIds.some((id) => id == null)) {
      reply.code(400);
      return { error: "A centre and valid history entries are required." };
    }
    const raw = request.body?.add ?? null;
    let add: OperatingCapacityInput | null = null;
    if (raw) {
      // Morning and afternoon places; 0 is allowed for a session not run, as
      // long as the other one has places. Capacity is the busier session.
      const amCapacity = raw.amCapacity == null || raw.amCapacity === "" ? null : Number(raw.amCapacity);
      const pmCapacity = raw.pmCapacity == null || raw.pmCapacity === "" ? null : Number(raw.pmCapacity);
      const validPlaces = (value: number | null): value is number => value != null && Number.isInteger(value) && value >= 0 && value <= 500;
      const effectiveFrom = raw.effectiveFrom;
      if (!validPlaces(amCapacity) || !validPlaces(pmCapacity) || !isValidMonth(effectiveFrom)) {
        reply.code(400);
        return { error: "Am and pm places between 0 and 500, and a From month, are required." };
      }
      const capacity = capacityFromAmPm(amCapacity, pmCapacity);
      if (capacity < 1) {
        reply.code(400);
        return { error: "The am or pm places must be at least 1." };
      }
      // Optional: the under-2 part of the total (0 is allowed: no under-2s run).
      const under2Capacity = raw.under2Capacity == null || raw.under2Capacity === "" ? null : Number(raw.under2Capacity);
      if (under2Capacity != null && (!Number.isInteger(under2Capacity) || under2Capacity < 0 || under2Capacity > capacity)) {
        reply.code(400);
        return { error: "Under-2 places must be a whole number from 0 up to the total capacity." };
      }
      const note = typeof raw.note === "string" ? raw.note.slice(0, 200) : null;
      add = { centreKey, effectiveFrom, capacity, amCapacity, pmCapacity, under2Capacity, note };
    }
    if (!add && removeIds.length === 0) {
      reply.code(400);
      return { error: "Nothing to save." };
    }
    await applyOperatingCapacityChanges(centreKey, removeIds as number[], add);
    return { ok: true };
  },
);

// Checked after startup and daily, but it only fetches finished months that
// are not stored yet, so in practice it runs once a month, when a month ends
// (one month per centre). The current month is fetched only by the panel's
// "Update from Infocare" button.
const ROLL_HISTORY_STARTUP_DELAY_MS = 180_000;
const ROLL_HISTORY_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

function startRollHistorySyncLoop() {
  const run = () => {
    try {
      getInfocareEnv();
    } catch {
      return; // Infocare not configured on this machine.
    }
    // Finished months only: this calls Infocare once a month, when a month
    // has ended (on the 1st, or the first day the app runs after it). Other
    // checks find nothing missing and make no calls.
    void runRollHistorySync(app.log, { includeCurrentMonth: false }).catch((error) =>
      app.log.warn({ error }, "Enrolment Quality: monthly check failed"),
    );
  };
  setTimeout(run, ROLL_HISTORY_STARTUP_DELAY_MS).unref();
  setInterval(run, ROLL_HISTORY_CHECK_INTERVAL_MS).unref();
}

// The staff list (who the head teacher and administrator are) is fetched from
// Infocare once a day. The hourly check finds every kindergarten already
// fetched today and makes no calls, so it is the first check of the day that
// fetches: soon after midnight, or the first time the app runs that day.
const STAFF_LIST_STARTUP_DELAY_MS = 240_000;
const STAFF_LIST_CHECK_INTERVAL_MS = 60 * 60 * 1000;

function startStaffListSyncLoop() {
  const run = () => {
    try {
      getInfocareEnv();
    } catch {
      return; // Infocare not configured on this machine.
    }
    // One Infocare fetch at a time: the next check picks it up.
    if (getRollHistoryProgress().running) return;
    void runStaffListSync(app.log, {
      centres: readOpenCentreReferences,
      newestReceivedAt: async () => new Map([...(await readNewestStaffLists())].map(([centreKey, list]) => [centreKey, list.receivedAt])),
    }).catch((error) => app.log.warn({ error }, "Staff list: daily fetch failed"));
  };
  setTimeout(run, STAFF_LIST_STARTUP_DELAY_MS).unref();
  setInterval(run, STAFF_LIST_CHECK_INTERVAL_MS).unref();
}

// Checked shortly after startup and daily after that; an update only runs when
// the last complete one is a month old (or nothing has been collected yet).
const SECTOR_STARTUP_DELAY_MS = 120_000;
const SECTOR_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

function startSectorSyncLoop() {
  void markInterruptedSectorRuns().catch((error) => app.log.warn({ error }, "Sector sync: could not tidy interrupted runs"));
  const run = () => {
    void syncSectorIfStale(sectorSyncConfig, app.log).catch((error) => app.log.warn({ error }, "Sector sync check failed"));
  };
  setTimeout(run, SECTOR_STARTUP_DELAY_MS).unref();
  setInterval(run, SECTOR_CHECK_INTERVAL_MS).unref();
}

// --- Things To Know (marketing wiki) -----------------------------------------
// Same shape as the JD section: one page route that renders the shell, plus
// JSON POST mutations that the delegated client script reloads on.

app.get<{ Querystring: { panel?: string; article?: string; q?: string; archived?: string } }>(
  "/wiki",
  async (request, reply) => {
    // Warm the local AI in the background so tag generation is available
    // shortly after the page loads. Unawaited: the page must never block on it.
    void ensureAiRunning(aiConfig, app.log);

    const selectedArticleId = parsePositiveInt(request.query?.article);
    const search = String(request.query?.q ?? "").trim();
    // The archive is a separate shelf rather than a filter mixed into the list,
    // so an archived article can never be mistaken for a current one.
    const showArchived = String(request.query?.archived ?? "") === "1";
    // Selecting an article opens it for reading; editing is an explicit step.
    const focusPanelId =
      resolveWikiFocusPanelId(request.query?.panel) ?? (selectedArticleId != null ? "wiki-article" : null);

    const [articles, categories, archivedCount] = await Promise.all([
      listWikiArticles(search, { archived: showArchived }),
      listWikiCategoriesWithCounts(),
      countArchivedWikiArticles(),
    ]);
    const selectedArticle = selectedArticleId != null ? await getWikiArticle(selectedArticleId) : null;
    const isEditing = focusPanelId === "wiki-editor";

    return reply.type("text/html; charset=utf-8").send(
      renderWikiAppShell({
        focusPanelId,
        list: { articles, search, categories, showArchived, archivedCount },
        article: { article: isEditing ? null : selectedArticle },
        editor: {
          article: isEditing ? selectedArticle : null,
          categories: categories.map((category) => category.name),
        },
      }),
    );
  },
);

// Lets any AI-dependent page show a live "starting local AI" state instead of
// silently failing while Ollama warms up.
app.get("/api/ai/status", async () => {
  const ready = await isAiReady(aiConfig);
  return { ready, provider: aiConfig.AI_PROVIDER, model: aiConfig.AI_CHAT_MODEL };
});

// Reads an article, asks the local model for a category and tags, and writes
// them back. Used by the editor's Regenerate button and by the background pass
// that runs after an untagged article gains content.
async function runWikiTagging(id: number): Promise<{ category: string; tags: string[]; summary: string } | null> {
  const article = await getWikiArticle(id);
  if (!article) return null;

  // The model may only file an article under a category that currently exists.
  const categories = await listWikiCategories();
  const raw = await runLocalChat(
    aiConfig,
    buildWikiTaggingChatMessages({
      title: article.title,
      bodyText: wikiHtmlToPlainText(article.contentHtml),
      categories,
    }),
  );
  const result = parseWikiTaggingResponse(raw, categories);
  await applyWikiTagging(id, result);
  // Tags and summary are part of what the knowledge base indexes.
  scheduleWikiIndex();
  // applyWikiTagging refuses to move a hand-filed article, so report the
  // category that is actually stored rather than the one the model suggested.
  return article.isCategoryLocked ? { ...result, category: article.category } : result;
}

/**
 * Called when the user finishes editing. Regenerates the category, tags, and
 * one-line summary when the article has no summary yet, or when its content has
 * changed since the last generation - so leaving the editor is enough and the
 * user never has to think about keeping the summary current.
 */
app.post<{
  Params: { id: string };
  Body: { contentChanged?: unknown; article?: Record<string, unknown> };
}>("/api/wiki/:id/finish-editing", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid article id is required." };
  }

  // The editor sends its final state with this call, so the save and the
  // summary cannot race each other.
  if (request.body?.article) {
    await updateWikiArticle(id, request.body.article);
  }

  const article = await getWikiArticle(id);
  if (!article) {
    reply.code(404);
    return { error: "That article no longer exists." };
  }

  const contentChanged = request.body?.contentChanged === true;
  const needsSummary = article.summary.trim().length === 0;
  const hasBody = wikiHtmlToPlainText(article.contentHtml).trim().length > 0;

  if (!hasBody || (!needsSummary && !contentChanged)) {
    return { ok: true, queued: false };
  }

  // Summarising takes tens of seconds on a local model. It runs in the
  // background and the user goes straight back to the article; the new summary
  // is there next time the page is loaded.
  void (async () => {
    try {
      await ensureAiRunning(aiConfig, app.log);
      await runWikiTagging(id);
    } catch (error) {
      app.log.warn({ error, articleId: id }, "Background summary generation failed");
    }
  })();

  return { ok: true, queued: true };
});

// The background pass competes with anything else using the model (a chat
// turn, a bulk seed), and a busy Ollama makes runLocalChat time out. Retry with
// a backoff so a transient clash leaves the article tagged rather than silently
// untagged, and give up quietly once the user can still press Regenerate.
async function runWikiTaggingWithRetry(id: number): Promise<void> {
  const delaysMs = [0, 30_000, 120_000];

  for (const [attempt, waitMs] of delaysMs.entries()) {
    if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));

    try {
      const article = await getWikiArticle(id);
      // Deleted, or tagged in the meantime (e.g. the user pressed Regenerate).
      if (!article || article.tags.length > 0) return;

      await runWikiTagging(id);
      return;
    } catch (error) {
      app.log.warn(
        { error, articleId: id, attempt: attempt + 1 },
        "Background wiki tagging attempt failed",
      );
    }
  }

  app.log.warn({ articleId: id }, "Background wiki tagging gave up; use Regenerate tags");
}

app.post<{ Params: { id: string } }>("/api/wiki/:id/generate-tags", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid article id is required." };
  }

  await ensureAiRunning(aiConfig, app.log);

  try {
    const result = await runWikiTagging(id);
    if (!result) {
      reply.code(404);
      return { error: "That article no longer exists." };
    }
    return { ok: true, ...result };
  } catch (error) {
    const statusCode = error instanceof AiClientError ? error.statusCode : 502;
    reply.code(statusCode);
    return {
      error: error instanceof Error ? error.message : "Could not generate tags.",
    };
  }
});

// Browsers won't follow file:// links from an http page, so a wiki link to a
// folder on this PC is opened by the server in Explorer instead. A folder opens
// as itself; a file is only selected in its folder, never run, so a link can't
// launch a program.
app.post<{ Body: { url?: unknown } }>("/api/wiki/open-local", async (request, reply) => {
  let localPath: string;
  try {
    localPath = fileURLToPath(String(request.body?.url ?? ""));
  } catch {
    reply.code(400);
    return { error: "That link is not a folder on this computer." };
  }
  const target = await stat(localPath).catch(() => null);
  if (!target) {
    reply.code(404);
    return { error: `Not found: ${localPath}` };
  }
  const args = target.isDirectory() ? [localPath] : [`/select,${localPath}`];
  spawn("explorer.exe", args, { detached: true, stdio: "ignore", windowsHide: false }).unref();
  return { ok: true };
});

app.post<{ Body: Record<string, unknown> }>("/api/wiki", async (request, reply) => {
  const title = String(request.body?.title ?? "").trim();
  if (!title) {
    reply.code(400);
    return { error: "An article title is required." };
  }
  const id = await createWikiArticle({ ...request.body, title });
  return reply.code(201).send({ ok: true, id });
});

app.post<{ Params: { id: string }; Body: Record<string, unknown> }>("/api/wiki/:id", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid article id is required." };
  }
  const before = await getWikiArticle(id);
  if (before == null) {
    reply.code(404);
    return { error: "That article no longer exists." };
  }
  await updateWikiArticle(id, request.body ?? {});

  // An article that has gained content but has never been tagged gets a
  // background pass, so the user never has to think about tagging. Unawaited so
  // the save returns immediately; the row polls for the result.
  const gainedContent = String(request.body?.contentHtml ?? "").trim().length > 0;
  if (before.tags.length === 0 && gainedContent) {
    void runWikiTaggingWithRetry(id);
  }

  return { ok: true };
});

app.post<{ Params: { id: string } }>("/api/wiki/:id/duplicate", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid article id is required." };
  }
  const newId = await duplicateWikiArticle(id);
  if (newId == null) {
    reply.code(404);
    return { error: "That article no longer exists." };
  }
  return { ok: true, id: newId };
});

app.post<{ Params: { id: string }; Body: { isArchived?: unknown } }>(
  "/api/wiki/:id/archive",
  async (request, reply) => {
    const id = parsePositiveInt(request.params.id);
    if (id == null) {
      reply.code(400);
      return { error: "Valid article id is required." };
    }
    const found = await setWikiArticleArchived(id, request.body?.isArchived !== false);
    if (!found) {
      reply.code(404);
      return { error: "That article no longer exists." };
    }
    return { ok: true };
  },
);

app.post<{ Params: { id: string } }>("/api/wiki/:id/delete", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid article id is required." };
  }
  await deleteWikiArticle(id);
  return { ok: true };
});

// Categories are global: renaming re-files every article under the old name,
// and deleting moves them to the default rather than destroying them.
app.post<{ Body: { name?: string } }>("/api/wiki/categories", async (request, reply) => {
  const result = await createWikiCategory(request.body?.name);
  if ("error" in result) {
    reply.code(400);
    return result;
  }
  return { ok: true, id: result.id };
});

// Registered before /:id so the literal "reorder" path is not captured as an id.
app.post<{ Body: { ids?: unknown } }>("/api/wiki/categories/reorder", async (request, reply) => {
  const result = await reorderWikiCategories(request.body?.ids);
  if ("error" in result) {
    reply.code(400);
    return result;
  }
  return { ok: true };
});

app.post<{ Params: { id: string }; Body: { name?: string } }>(
  "/api/wiki/categories/:id",
  async (request, reply) => {
    const id = parsePositiveInt(request.params.id);
    if (id == null) {
      reply.code(400);
      return { error: "Valid category id is required." };
    }
    const result = await renameWikiCategory(id, request.body?.name);
    if ("error" in result) {
      reply.code(400);
      return result;
    }
    return { ok: true };
  },
);

app.post<{ Params: { id: string } }>("/api/wiki/categories/:id/delete", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid category id is required." };
  }
  const result = await deleteWikiCategory(id);
  if ("error" in result) {
    reply.code(400);
    return result;
  }
  return { ok: true, moved: result.moved };
});

// All mutations are JSON POSTs (matching the existing notes/notifications
// convention). They reply with { ok: true } and the client reloads /tasks so the
// server re-renders the new state.

app.post<{ Body: { title?: string; dueDate?: string; projectId?: string; taskGroupId?: string; assigneeId?: string; centreKey?: string } }>(
  "/api/tasks",
  async (request, reply) => {
    const title = String(request.body?.title ?? "").trim();
    if (!title) {
      reply.code(400);
      return { error: "Task title is required." };
    }
    const id = await createTask({
      title,
      dueDate: request.body?.dueDate ?? null,
      projectId: toNullableId(request.body?.projectId),
      taskGroupId: toNullableId(request.body?.taskGroupId),
      assigneeId: toNullableId(request.body?.assigneeId),
      centreKey: toNullableId(request.body?.centreKey),
    });
    return reply.code(201).send({ ok: true, id });
  },
);

app.post<{ Params: { id: string }; Body: { title?: string; description?: string; dueDate?: string; projectId?: string; taskGroupId?: string; assigneeId?: string; centreKey?: string } }>(
  "/api/tasks/:id",
  async (request, reply) => {
    const id = parsePositiveInt(request.params.id);
    if (id == null) {
      reply.code(400);
      return { error: "Valid task id is required." };
    }
    const title = String(request.body?.title ?? "").trim();
    if (!title) {
      reply.code(400);
      return { error: "Task title is required." };
    }
    await updateTask(id, {
      title,
      description: request.body?.description ?? null,
      dueDate: request.body?.dueDate ?? null,
      projectId: toNullableId(request.body?.projectId),
      taskGroupId: toNullableId(request.body?.taskGroupId),
      assigneeId: toNullableId(request.body?.assigneeId),
      centreKey: toNullableId(request.body?.centreKey),
    });
    return { ok: true };
  },
);

app.post<{ Params: { id: string }; Body: { status?: string } }>("/api/tasks/:id/status", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid task id is required." };
  }
  await setTaskStatus(id, String(request.body?.status ?? ""));
  return { ok: true };
});

// Task notes: timestamped progress updates, newest first. Append-only by
// default; editing and deleting an individual note are separate routes.
app.post<{ Params: { id: string }; Body: { body?: string } }>(
  "/api/tasks/:id/notes",
  async (request, reply) => {
    const id = parsePositiveInt(request.params.id);
    if (id == null) {
      reply.code(400);
      return { error: "Valid task id is required." };
    }
    const body = String(request.body?.body ?? "").trim();
    if (!body) {
      reply.code(400);
      return { error: "Note text is required." };
    }
    const noteId = await addTaskNote(id, body);
    return reply.code(201).send({ ok: true, id: noteId });
  },
);

// Saves the unposted note draft. Called as the user types, so it never
// reloads — the draft is only restored on the next full render.
app.post<{ Params: { id: string }; Body: { body?: string } }>(
  "/api/tasks/:id/notes/draft",
  async (request, reply) => {
    const id = parsePositiveInt(request.params.id);
    if (id == null) {
      reply.code(400);
      return { error: "Valid task id is required." };
    }
    await saveTaskNoteDraft(id, String(request.body?.body ?? ""));
    return { ok: true };
  },
);

app.post<{ Params: { id: string; noteId: string }; Body: { body?: string } }>(
  "/api/tasks/:id/notes/:noteId",
  async (request, reply) => {
    const noteId = parsePositiveInt(request.params.noteId);
    if (noteId == null) {
      reply.code(400);
      return { error: "Valid note id is required." };
    }
    const body = String(request.body?.body ?? "").trim();
    if (!body) {
      reply.code(400);
      return { error: "Note text is required." };
    }
    await updateTaskNote(noteId, body);
    return { ok: true };
  },
);

app.post<{ Params: { id: string; noteId: string } }>(
  "/api/tasks/:id/notes/:noteId/delete",
  async (request, reply) => {
    const noteId = parsePositiveInt(request.params.noteId);
    if (noteId == null) {
      reply.code(400);
      return { error: "Valid note id is required." };
    }
    await deleteTaskNote(noteId);
    return { ok: true };
  },
);

app.post<{ Params: { id: string } }>("/api/tasks/:id/delete", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid task id is required." };
  }
  await deleteTask(id);
  return { ok: true };
});

// Remembers the task's email draft (subject/body) and the recipient used, so the
// compose editor pre-fills next time. The actual send is a client-side mailto:
// handoff to Outlook — this only persists state.
app.post<{ Params: { id: string }; Body: { to?: string; toName?: string; subject?: string; body?: string } }>(
  "/api/tasks/:id/email",
  async (request, reply) => {
    const id = parsePositiveInt(request.params.id);
    if (id == null) {
      reply.code(400);
      return { error: "Valid task id is required." };
    }
    await saveTaskEmailDraft(id, {
      to: request.body?.to ?? null,
      toName: request.body?.toName ?? null,
      subject: request.body?.subject ?? null,
      body: request.body?.body ?? null,
    });
    return { ok: true };
  },
);

app.post<{ Params: { id: string } }>(
  "/api/tasks/:id/attachments",
  async (request, reply) => {
    const id = parsePositiveInt(request.params.id);
    if (id == null) {
      reply.code(400);
      return { error: "Valid task id is required." };
    }
    const task = await getTask(id);
    if (!task) {
      reply.code(404);
      return { error: "Task not found." };
    }

    const upload = await request.file();
    if (!upload) {
      reply.code(400);
      return { error: "Choose a file to attach." };
    }

    const originalName = sanitizeAttachmentName(upload.filename);
    const extension = extname(originalName).slice(0, 32);
    const storedName = `${randomUUID()}${extension}`;
    const storagePath = join(TASK_ATTACHMENT_DIR, storedName);
    const absolutePath = attachmentPath(storagePath);
    const bytes = await upload.toBuffer();

    await mkdir(join(process.cwd(), TASK_ATTACHMENT_DIR), { recursive: true });
    await writeFile(absolutePath, bytes, { flag: "wx" });

    try {
      const attachmentId = await createTaskAttachment(id, {
        originalName,
        storedName,
        storagePath,
        mimeType: upload.mimetype,
        sizeBytes: bytes.length,
      });
      return reply.code(201).send({ ok: true, id: attachmentId });
    } catch (error) {
      await unlink(absolutePath).catch(() => undefined);
      throw error;
    }
  },
);

app.get<{ Params: { id: string; attachmentId: string } }>(
  "/api/tasks/:id/attachments/:attachmentId/download",
  async (request, reply) => {
    const taskId = parsePositiveInt(request.params.id);
    const attachmentId = parsePositiveInt(request.params.attachmentId);
    if (taskId == null || attachmentId == null) {
      reply.code(400);
      return { error: "Valid task and attachment ids are required." };
    }
    const attachment = await getTaskAttachment(taskId, attachmentId);
    if (!attachment) {
      reply.code(404);
      return { error: "Attachment not found." };
    }

    const file = await readFile(attachmentPath(attachment.storagePath));
    return reply
      .type(attachment.mimeType || "application/octet-stream")
      .header("Content-Length", String(attachment.sizeBytes))
      .header("Content-Disposition", attachmentDownloadHeader(attachment.originalName))
      .send(file);
  },
);

app.post<{ Params: { id: string; attachmentId: string } }>(
  "/api/tasks/:id/attachments/:attachmentId/delete",
  async (request, reply) => {
    const taskId = parsePositiveInt(request.params.id);
    const attachmentId = parsePositiveInt(request.params.attachmentId);
    if (taskId == null || attachmentId == null) {
      reply.code(400);
      return { error: "Valid task and attachment ids are required." };
    }
    const attachment = await deleteTaskAttachment(taskId, attachmentId);
    if (attachment) {
      await unlink(attachmentPath(attachment.storagePath)).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT") throw error;
      });
    }
    return { ok: true };
  },
);

app.post<{ Params: { id: string }; Body: { projectId?: string; taskGroupId?: string } }>(
  "/api/tasks/:id/attach",
  async (request, reply) => {
    const id = parsePositiveInt(request.params.id);
    if (id == null) {
      reply.code(400);
      return { error: "Valid task id is required." };
    }
    await attachTaskToProject(id, toNullableId(request.body?.projectId), toNullableId(request.body?.taskGroupId));
    return { ok: true };
  },
);

app.post<{ Params: { id: string }; Body: { label?: string; dueDate?: string } }>(
  "/api/tasks/:id/checklist",
  async (request, reply) => {
    const id = parsePositiveInt(request.params.id);
    const label = String(request.body?.label ?? "").trim();
    if (id == null || !label) {
      reply.code(400);
      return { error: "Task id and checklist label are required." };
    }
    await addChecklistItem(id, label, request.body?.dueDate ?? null);
    return reply.code(201).send({ ok: true });
  },
);

// Registered before /:itemId so the literal "reorder" path is not captured as an id.
app.post<{ Params: { id: string }; Body: { ids?: unknown } }>(
  "/api/tasks/:id/checklist/reorder",
  async (request, reply) => {
    const id = parsePositiveInt(request.params.id);
    if (id == null || !Array.isArray(request.body?.ids)) {
      reply.code(400);
      return { error: "Task id and a checklist order are required." };
    }
    await reorderChecklistItems(id, request.body.ids);
    return { ok: true };
  },
);

app.post<{ Params: { id: string; itemId: string }; Body: { label?: string; dueDate?: string } }>(
  "/api/tasks/:id/checklist/:itemId",
  async (request, reply) => {
    const itemId = parsePositiveInt(request.params.itemId);
    const label = String(request.body?.label ?? "").trim();
    if (itemId == null || !label) {
      reply.code(400);
      return { error: "Valid checklist item id and label are required." };
    }
    // Only pass dueDate through when the client sent the field, so a label-only
    // edit leaves an existing deadline alone.
    await updateChecklistItem(
      itemId,
      label,
      request.body?.dueDate !== undefined ? request.body.dueDate : undefined,
    );
    return { ok: true };
  },
);

app.post<{ Params: { id: string; itemId: string } }>(
  "/api/tasks/:id/checklist/:itemId/toggle",
  async (request, reply) => {
    const itemId = parsePositiveInt(request.params.itemId);
    if (itemId == null) {
      reply.code(400);
      return { error: "Valid checklist item id is required." };
    }
    await toggleChecklistItem(itemId);
    return { ok: true };
  },
);

app.post<{ Params: { id: string; itemId: string } }>(
  "/api/tasks/:id/checklist/:itemId/delete",
  async (request, reply) => {
    const itemId = parsePositiveInt(request.params.itemId);
    if (itemId == null) {
      reply.code(400);
      return { error: "Valid checklist item id is required." };
    }
    await deleteChecklistItem(itemId);
    return { ok: true };
  },
);

app.post<{ Body: { id?: string; name?: string; description?: string; status?: string; startDate?: string; targetDate?: string; centreKey?: string } }>(
  "/api/projects",
  async (request, reply) => {
    const name = String(request.body?.name ?? "").trim();
    if (!name) {
      reply.code(400);
      return { error: "Project name is required." };
    }
    const input = {
      name,
      description: request.body?.description ?? null,
      status: request.body?.status,
      startDate: request.body?.startDate ?? null,
      targetDate: request.body?.targetDate ?? null,
      centreKey: toNullableId(request.body?.centreKey),
    };
    const existingId = parsePositiveInt(request.body?.id);
    if (existingId != null) {
      await updateProject(existingId, input);
      return { ok: true, id: existingId };
    }
    const id = await createProject(input);
    return reply.code(201).send({ ok: true, id });
  },
);

app.post<{ Params: { id: string }; Body: { name?: string } }>(
  "/api/projects/:id/groups",
  async (request, reply) => {
    const projectId = parsePositiveInt(request.params.id);
    const name = String(request.body?.name ?? "").trim();
    if (projectId == null || !name) {
      reply.code(400);
      return { error: "Project id and group name are required." };
    }
    const id = await createTaskGroup(projectId, name);
    return reply.code(201).send({ ok: true, id });
  },
);

app.post<{ Params: { id: string }; Body: { groupId?: string } }>(
  "/api/projects/:id/groups/delete",
  async (request, reply) => {
    const groupId = parsePositiveInt(request.body?.groupId);
    if (groupId == null) {
      reply.code(400);
      return { error: "Valid group id is required." };
    }
    await deleteTaskGroup(groupId);
    return { ok: true };
  },
);

app.post<{ Params: { id: string }; Body: { memberId?: string | number; projectRole?: string; remove?: boolean } }>(
  "/api/projects/:id/members",
  async (request, reply) => {
    const projectId = parsePositiveInt(request.params.id);
    const memberId = parsePositiveInt(request.body?.memberId);
    if (projectId == null || memberId == null) {
      reply.code(400);
      return { error: "Project id and member id are required." };
    }
    if (request.body?.remove === true) {
      await removeProjectMember(projectId, memberId);
    } else {
      await addProjectMember(projectId, memberId, request.body?.projectRole ?? null);
    }
    return { ok: true };
  },
);

app.post<{ Params: { id: string } }>("/api/projects/:id/delete", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid project id is required." };
  }
  await deleteProject(id);
  return { ok: true };
});

app.post<{ Body: { id?: string; name?: string; email?: string; role?: string; active?: boolean; toggleActive?: boolean } }>(
  "/api/members",
  async (request, reply) => {
    const existingId = parsePositiveInt(request.body?.id);

    // The active toggle reuses this endpoint with { id, active, toggleActive }.
    if (existingId != null && request.body?.toggleActive === true) {
      await setMemberActive(existingId, request.body?.active === true);
      return { ok: true, id: existingId };
    }

    const name = String(request.body?.name ?? "").trim();
    if (!name) {
      reply.code(400);
      return { error: "Member name is required." };
    }
    const input = {
      name,
      email: request.body?.email ?? null,
      role: request.body?.role ?? null,
      ...(request.body?.active === undefined ? {} : { active: request.body.active === true }),
    };
    if (existingId != null) {
      await updateMember(existingId, input);
      return { ok: true, id: existingId };
    }
    const id = await createMember(input);
    return reply.code(201).send({ ok: true, id });
  },
);

app.post<{ Params: { id: string }; Body: { active?: boolean; toggleActive?: boolean } }>(
  "/api/members/:id",
  async (request, reply) => {
    const id = parsePositiveInt(request.params.id);
    if (id == null) {
      reply.code(400);
      return { error: "Valid member id is required." };
    }
    if (request.body?.toggleActive === true) {
      await setMemberActive(id, request.body?.active === true);
      return { ok: true };
    }
    reply.code(400);
    return { error: "Unsupported member update." };
  },
);

app.post<{ Params: { id: string } }>("/api/members/:id/delete", async (request, reply) => {
  const id = parsePositiveInt(request.params.id);
  if (id == null) {
    reply.code(400);
    return { error: "Valid member id is required." };
  }
  await deleteMember(id);
  return { ok: true };
});

app.get<{ Querystring: { page?: string; window?: string; metaAdsFilter?: string; centreKey?: string; category?: string; recipient?: string } }>("/api/comms/postmark/messages", async (request, reply) => {
  try {
    const selectedWindowKey = resolveWindowKey(request.query?.window);
    const windowStartDate = resolveWindowStartDate(new Date(), selectedWindowKey);
    const metaAdsFilter = resolveCommsMetaAdsFilter(request.query?.metaAdsFilter);
    const rawCentreKey = Number(request.query?.centreKey);
    const centreKeyFilter = Number.isSafeInteger(rawCentreKey) && rawCentreKey > 0 ? rawCentreKey : null;
    const officeStaffFilter = request.query?.category === "office-staff";
    const recipientFilter = (request.query?.recipient ?? "").trim().slice(0, 320) || null;
    const metaAdvertCentreKeys = metaAdsFilter === "active-recent"
      ? getCurrentOrRecentMetaAdvertCentreKeys(await readMetaAdsDashboardData({ fromDate: windowStartDate, toDate: new Date() }))
      : null;
    const dashboardData = await readPostmarkDashboardData({
      messagePage: Number(request.query?.page ?? 1),
      fromDate: windowStartDate,
      centreKeys: centreKeyFilter != null ? [centreKeyFilter] : metaAdvertCentreKeys,
      category: officeStaffFilter ? "office-staff" : null,
      recipient: recipientFilter,
    });
    const filterLabel = recipientFilter
      ? recipientFilter
      : officeStaffFilter
        ? "Office staff"
        : centreKeyFilter != null
          ? dashboardData.recentMessages.find((message) => message.centreKey === centreKeyFilter)?.centreName
            ?? dashboardData.centreActivity.find((centre) => centre.centreKey === centreKeyFilter)?.centreName
            ?? "Selected centre"
          : null;

    return reply.send({
      html: renderPostmarkMessageList(dashboardData, filterLabel ? { label: filterLabel } : null),
      page: dashboardData.messagePage,
      total: dashboardData.relevantMessageCount,
    });
  } catch (error) {
    request.log.error({ error }, "Postmark messages read failed");
    return reply.code(503).send({ error: "Webmail message storage is currently unavailable." });
  }
});

app.get<{ Querystring: {
  notificationId?: string;
  centreName?: string;
  heading?: string;
  message?: string;
  centreKey?: string;
  windowKey?: string;
  recommendation?: string;
  priority?: string;
  openPlaces?: string;
  actionableWaitlist?: string;
  waitlistCount?: string;
  replacementPressure?: string;
  activeCampaignCount?: string;
  spend30d?: string;
} }>(
  "/meta-note-popup",
  async (request, reply) => {
    const notificationId = String(request.query?.notificationId ?? "").trim();

    if (!notificationId) {
      reply.code(400);

      return reply.type("text/plain; charset=utf-8").send("notificationId is required.");
    }

    const notes = await readLatestMetaRecommendationNotesForNotification(notificationId, 3);
    const notification = parseMetaNotificationContext({ ...request.query, notificationId });

    return reply.type("text/html; charset=utf-8").send(
      renderMetaRecommendationNotePopup({
        notificationId,
        centreName: String(request.query?.centreName ?? "").trim(),
        heading: String(request.query?.heading ?? "").trim(),
        message: String(request.query?.message ?? "").trim(),
        notes,
        notification,
      }),
    );
  },
);

app.get<{ Querystring: { centre?: string; window?: string; sort?: string; gaRange?: string; gaFrom?: string; gaTo?: string; gaFromMonth?: string; gaFromYear?: string; gaToMonth?: string; gaToYear?: string } }>("/actions/refresh-google-analytics", async (request, reply) => {
  const buildRedirectParams = (extra?: Record<string, string>) => {
    const params = new URLSearchParams();

    if (request.query?.centre) {
      params.set("centre", request.query.centre);
    }

    params.set("window", resolveWindowKey(request.query?.window));
    params.set("panel", "google-analytics");

    const monthSelection = resolveGoogleAnalyticsMonthSelection(request.query);

    if (monthSelection.mode === "months") {
      params.set("gaRange", "months");
      params.set("gaFromMonth", String(monthSelection.fromMonth));
      params.set("gaFromYear", String(monthSelection.fromYear));
      params.set("gaToMonth", String(monthSelection.toMonth));
      params.set("gaToYear", String(monthSelection.toYear));
    }

    if (request.query?.sort) {
      params.set("sort", request.query.sort);
    }

    if (extra) {
      for (const [key, value] of Object.entries(extra)) {
        params.set(key, value);
      }
    }

    return params;
  };

  let googleAnalyticsConfig;

  try {
    googleAnalyticsConfig = getGoogleAnalyticsConfig(env);
  } catch (error) {
    app.log.error({ error }, "Google Analytics refresh blocked by missing server configuration");
    reply.code(303);

    return reply.redirect(
      `/app?${buildRedirectParams({ integrationError: describeIntegrationError("google-analytics", error) }).toString()}`,
    );
  }

  try {
    await ensureGoogleAnalyticsMonthlySnapshots(googleAnalyticsConfig);
  } catch (error) {
    app.log.error(
      {
        error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
      },
      "Google Analytics refresh failed",
    );
    reply.code(303);

    return reply.redirect(
      `/app?${buildRedirectParams({ integrationError: describeIntegrationError("google-analytics", error) }).toString()}`,
    );
  }

  const params = new URLSearchParams();

  if (request.query?.centre) {
    params.set("centre", request.query.centre);
  }

  params.set("window", resolveWindowKey(request.query?.window));
  params.set("panel", "google-analytics");

  const googleAnalyticsMonthSelection = resolveGoogleAnalyticsMonthSelection(request.query);

  if (googleAnalyticsMonthSelection.mode === "months") {
    params.set("gaRange", "months");
    params.set("gaFromMonth", String(googleAnalyticsMonthSelection.fromMonth));
    params.set("gaFromYear", String(googleAnalyticsMonthSelection.fromYear));
    params.set("gaToMonth", String(googleAnalyticsMonthSelection.toMonth));
    params.set("gaToYear", String(googleAnalyticsMonthSelection.toYear));
  }

  if (request.query?.sort) {
    params.set("sort", request.query.sort);
  }

  reply.code(303);

  return reply.redirect(`/app?${params.toString()}`);
});

app.get<{ Querystring: { page?: string; pageSize?: string; centre?: string; kind?: string } }>("/api/meta-recommendation-notifications/history", async (request) => {
  const page = Number.parseInt(String(request.query?.page ?? "1"), 10);
  const pageSize = Number.parseInt(String(request.query?.pageSize ?? "25"), 10);
  const centreKey = Number.parseInt(String(request.query?.centre ?? ""), 10);
  const kind = request.query?.kind === "Notification" || request.query?.kind === "Note" ? request.query.kind : null;
  const pageData = await readMetaNotificationHistoryPage({
    page: Number.isNaN(page) ? 1 : page,
    pageSize: Number.isNaN(pageSize) ? 25 : pageSize,
    centreKey: Number.isNaN(centreKey) ? null : centreKey,
    kind,
  });

  return {
    rowsHtml: renderMetaNotificationHistoryRows(pageData.rows),
    paginationHtml: renderMetaNotificationHistoryPagination(pageData),
    centreOptions: pageData.centreOptions,
    page: pageData.page,
    pageSize: pageData.pageSize,
    totalRows: pageData.totalRows,
    totalPages: pageData.totalPages,
  };
});

app.get<{ Querystring: { centre?: string; limit?: string } }>("/api/meta-recommendation-notes/latest", async (request, reply) => {
  const centreKey = Number.parseInt(String(request.query?.centre ?? ""), 10);
  const limit = Number.parseInt(String(request.query?.limit ?? "3"), 10);

  if (!Number.isInteger(centreKey) || centreKey <= 0) {
    reply.code(400);

    return { error: "Valid centre is required." };
  }

  const rows = await readLatestMetaRecommendationNotesForCentre(
    centreKey,
    Number.isInteger(limit) ? limit : 3,
  );

  return {
    notes: rows.map((row) => ({
      notificationId: row.notificationId,
      text: row.message,
      submittedAt: row.occurredAt,
      heading: row.heading,
      centreName: row.centreName,
    })),
  };
});

app.post<{ Body: { notificationId?: string } }>("/api/meta-recommendation-notifications/dismiss", async (request, reply) => {
  const notificationId = String(request.body?.notificationId ?? "").trim();

  if (!notificationId) {
    reply.code(400);

    return { error: "notificationId is required." };
  }

  const notification = await dismissMetaRecommendationNotification(notificationId);

  return { notification };
});

app.post<{ Body: { notificationId?: string; text?: string; notification?: Partial<MetaRecommendationNotificationInput> | null } }>("/api/meta-recommendation-notes", async (request, reply) => {
  const notificationId = String(request.body?.notificationId ?? "").trim();
  const text = String(request.body?.text ?? "").trim();

  if (!notificationId || !text) {
    reply.code(400);

    return { error: "notificationId and text are required." };
  }

  const notification = request.body?.notification
    ? parseMetaNotificationContext({ ...request.body.notification, notificationId })
    : null;

  if (notification) {
    await upsertMetaRecommendationNotification(notification);
  }

  const note = await createMetaRecommendationNote({ notificationId, text });

  return reply.code(201).send({ note });
});

app.post<{ Params: { id: string }; Body: { text?: string } }>("/api/meta-recommendation-notes/:id", async (request, reply) => {
  const id = Number.parseInt(request.params.id, 10);
  const text = String(request.body?.text ?? "").trim();

  if (!Number.isInteger(id) || id <= 0) {
    reply.code(400);

    return { error: "Valid note id is required." };
  }

  if (!text) {
    reply.code(400);

    return { error: "text is required." };
  }

  const note = await updateMetaRecommendationNote(id, text);

  return { note };
});

app.get<{ Params: { centreKey: string } }>("/api/meta-email-content/:centreKey", async (request, reply) => {
  const centreKey = Number.parseInt(request.params.centreKey, 10);

  if (!Number.isInteger(centreKey) || centreKey <= 0) {
    reply.code(400);

    return { error: "Valid centre is required." };
  }

  const content = await readMetaEmailContent(centreKey);

  return {
    content: content ?? {
      centreKey,
      headingText: "",
      primaryText: "",
      updatedAt: null,
    },
  };
});

app.post<{ Params: { centreKey: string }; Body: { headingText?: string; primaryText?: string } }>("/api/meta-email-content/:centreKey", async (request, reply) => {
  const centreKey = Number.parseInt(request.params.centreKey, 10);
  const headingText = String(request.body?.headingText ?? "").trim();
  const primaryText = String(request.body?.primaryText ?? "").trim();

  if (!Number.isInteger(centreKey) || centreKey <= 0) {
    reply.code(400);

    return { error: "Valid centre is required." };
  }

  if (headingText.length > 500 || primaryText.length > 4000) {
    reply.code(400);

    return { error: "Email text is too long." };
  }

  const content = await upsertMetaEmailContent({
    centreKey,
    headingText,
    primaryText,
  });

  return reply.code(201).send({ content });
});

app.post<{ Params: { id: string } }>("/api/meta-recommendation-notes/:id/delete", async (request, reply) => {
  const id = Number.parseInt(request.params.id, 10);

  if (!Number.isInteger(id) || id <= 0) {
    reply.code(400);

    return { error: "Valid note id is required." };
  }

  const note = await softDeleteMetaRecommendationNote(id);

  return { note };
});

app.post<{ Params: { id: string } }>("/api/meta-recommendation-notes/:id/restore", async (request, reply) => {
  const id = Number.parseInt(request.params.id, 10);

  if (!Number.isInteger(id) || id <= 0) {
    reply.code(400);

    return { error: "Valid note id is required." };
  }

  const note = await restoreMetaRecommendationNote(id);

  return { note };
});

async function buildLocalCommsGrounding(prompt: string) {
  if (!isLocalCommunicationsPrompt(prompt)) {
    return null;
  }

  const centres = await readCentreReferences();
  const centreMatches = findMentionedCentres(prompt, centres);
  const centre = centreMatches.length === 1 ? centreMatches[0] : null;
  const postmark = await readPostmarkDashboardData({
    centreKeys: centre ? [centre.centreKey] : undefined,
  });

  return {
    postmark,
    grounding: buildLocalCommunicationsGrounding({
      prompt,
      postmark,
      centreName: centre?.name ?? null,
    }),
  };
}

app.post<{
  Body: {
    prompt?: string;
    messages?: AiChatHistoryMessageInput[];
  };
}>("/api/comms/ai/chat", async (request, reply) => {
  const prompt = String(request.body?.prompt ?? "").trim();

  if (!prompt) {
    reply.code(400);
    return { error: "Prompt is required." };
  }

  if (prompt.length > 2000) {
    reply.code(400);
    return { error: "Prompt is too long. Keep it under 2,000 characters." };
  }

  const localCommsGrounding = await buildLocalCommsGrounding(prompt);
  const help = await findHelpGrounding(prompt, request.body?.messages, commsChatHelpOptions(!!localCommsGrounding?.grounding));
  const postmarkData = localCommsGrounding?.postmark ?? await readPostmarkDashboardData();
  const context = buildCommsAiDashboardContext({
    postmark: postmarkData,
    mailchimp: await readMailchimpDashboardData({ serverPrefix: mailchimpConfigStatus.serverPrefix ?? undefined }),
    formstack: await readFormstackDashboardData(),
  });

  if (aiConfig.AI_PROVIDER === "builtin") {
    return { answer: buildBuiltinCommsAnswer(context, prompt), model: "built-in communications" };
  }

  try {
    const answer = await runLocalChat(
      aiConfig,
      buildCommsAiChatMessages(context, prompt, request.body?.messages, joinGrounding(localCommsGrounding?.grounding, help?.text)),
    );
    return { answer, model: aiConfig.AI_CHAT_MODEL };
  } catch (error) {
    app.log.warn({ error }, "Communications AI model unavailable; using built-in summary fallback");
    return { answer: buildBuiltinCommsAnswer(context, prompt), model: "built-in communications fallback" };
  }
});

app.post<{
  Body: {
    prompt?: string;
    messages?: AiChatHistoryMessageInput[];
  };
}>("/api/comms/ai/chat/stream", async (request, reply) => {
  const prompt = String(request.body?.prompt ?? "").trim();

  if (!prompt || prompt.length > 2000) {
    reply.code(400);
    return { error: !prompt ? "Prompt is required." : "Prompt is too long. Keep it under 2,000 characters." };
  }

  // Open the stream before the lookups below: help retrieval can queue behind a
  // model load, and the panel needs to say so while it waits.
  reply.raw.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
  });

  const writeEvent = (event: string, data: unknown) => {
    reply.raw.write(`event: ${event}\n`);
    reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  await announceModelLoad(writeEvent);

  const prepared = await (async () => {
    const localCommsGrounding = await buildLocalCommsGrounding(prompt);
    const help = await findHelpGrounding(prompt, request.body?.messages, commsChatHelpOptions(!!localCommsGrounding?.grounding));
    const postmarkData = localCommsGrounding?.postmark ?? await readPostmarkDashboardData();
    const context = buildCommsAiDashboardContext({
      postmark: postmarkData,
      mailchimp: await readMailchimpDashboardData({ serverPrefix: mailchimpConfigStatus.serverPrefix ?? undefined }),
      formstack: await readFormstackDashboardData(),
    });

    return { localCommsGrounding, help, context };
  })().catch((error: unknown) => {
    app.log.warn({ error }, "Communications chat could not prepare its context");
    writeEvent("error", { error: error instanceof Error ? error.message : "Chat request failed." });
    return null;
  });

  if (!prepared) {
    reply.raw.end();
    return;
  }

  const { localCommsGrounding, help, context } = prepared;

  try {
    if (aiConfig.AI_PROVIDER === "builtin") {
      writeEvent("chunk", { chunk: buildBuiltinCommsAnswer(context, prompt) });
    } else {
      if (help?.sources.length) writeEvent("sources", { sources: help.sources });
      for await (const chunk of streamLocalChat(
        aiConfig,
        buildCommsAiChatMessages(context, prompt, request.body?.messages, joinGrounding(localCommsGrounding?.grounding, help?.text)),
      )) {
        writeEvent("chunk", { chunk });
      }
    }

    writeEvent("done", {});
  } catch (error) {
    app.log.warn({ error }, "Communications AI stream unavailable; using built-in summary fallback");
    writeEvent("chunk", { chunk: buildBuiltinCommsAnswer(context, prompt) });
    writeEvent("done", {});
  } finally {
    reply.raw.end();
  }
});

app.post<{
  Body: {
    prompt?: string;
    messages?: AiChatHistoryMessageInput[];
  };
}>("/api/tasks/ai/chat/stream", async (request, reply) => {
  const prompt = String(request.body?.prompt ?? "").trim();

  if (!prompt || prompt.length > 2000) {
    reply.code(400);
    return { error: !prompt ? "Prompt is required." : "Prompt is too long. Keep it under 2,000 characters." };
  }

  const [tasks, projects, members] = await Promise.all([
    listTasks(),
    listProjects(),
    listMembers(),
  ]);
  const context = buildTasksAiDashboardContext({ tasks, projects, members });

  reply.raw.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
  });

  const writeEvent = (event: string, data: unknown) => {
    reply.raw.write(`event: ${event}\n`);
    reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  try {
    if (aiConfig.AI_PROVIDER === "builtin") {
      writeEvent("chunk", { chunk: buildBuiltinTasksAnswer(context, prompt) });
    } else {
      await announceModelLoad(writeEvent);
      for await (const chunk of streamLocalChat(aiConfig, buildTasksAiChatMessages(context, prompt, request.body?.messages))) {
        writeEvent("chunk", { chunk });
      }
    }

    writeEvent("done", {});
  } catch (error) {
    app.log.warn({ error }, "Tasks AI stream unavailable; using built-in summary fallback");
    writeEvent("chunk", { chunk: buildBuiltinTasksAnswer(context, prompt) });
    writeEvent("done", {});
  } finally {
    reply.raw.end();
  }
});

app.post<{
  Body: {
    prompt?: string;
    centreKey?: number | string | null;
    windowKey?: string | null;
    messages?: AiChatHistoryMessageInput[];
  };
}>("/api/ai/chat", async (request, reply) => {
  const prompt = String(request.body?.prompt ?? "").trim();
  const centreKey = Number.parseInt(String(request.body?.centreKey ?? ""), 10);
  const selectedCentreKey = Number.isInteger(centreKey) && centreKey > 0 ? centreKey : null;
  const selectedWindowKey = resolveWindowKey(request.body?.windowKey);

  if (!prompt) {
    reply.code(400);

    return { error: "Prompt is required." };
  }

  if (prompt.length > 2000) {
    reply.code(400);

    return { error: "Prompt is too long. Keep it under 2,000 characters." };
  }

  const centreReferences = await readCentreReferences();
  const memory = buildHistoryChatMemory(request.body?.messages, centreReferences);
  const memorySelectedCentreKey = selectedCentreKey ?? memory.selectedCentreKey;
  let liveGrounding: string | null = null;

  // A bare centre-name reply to a clarifying question still belongs to the
  // earlier live request, so rebuild that request before deciding.
  const livePrompt =
    resolvePendingLiveInfocarePrompt(prompt, request.body?.messages as { role: string; content: string }[] | undefined) ??
    prompt;

  if (isLiveInfocarePrompt(livePrompt)) {
    const livePlan = planLiveInfocareRequest(livePrompt, centreReferences, memorySelectedCentreKey);

    // An unresolved lookup must never end the turn: fall through to the model
    // with the reason as grounding so it can reason about the centre name.
    if (!livePlan.intent) {
      liveGrounding = buildUnresolvedLiveInfocareGrounding(livePlan.error, centreReferences);
    } else {
      const liveResult = await runLiveInfocareRequest(livePlan.intent);
      liveGrounding = buildLiveInfocareGrounding(liveResult, livePrompt);
      const answer = formatLiveInfocareAnswer(liveResult, livePrompt);

      return {
        answer,
        model: "live Infocare read-only",
        context: {
          selectedCentre: "centre" in livePlan.intent ? livePlan.intent.centre.name : null,
          selectedWindowKey,
          snapshotCreatedAt: null,
        },
      };
    }
  }

  const help = await findKnowledgeGrounding(prompt, request.body?.messages, DATA_CHAT_HELP_OPTIONS, DATA_CHAT_WEBSITE_OPTIONS);
  const latestSnapshotSet = await withRollSignals(await readLatestAnalyticsSnapshotSet());
  const latestRunDate = latestSnapshotSet ? new Date(latestSnapshotSet.runDate) : new Date();
  const windowStartDate = resolveWindowStartDate(latestRunDate, selectedWindowKey);
  const metaAdsDashboardData = await readMetaAdsDashboardData({
    fromDate: windowStartDate,
    toDate: latestRunDate,
  });
  const googleAnalyticsSnapshot = await readLatestGoogleAnalyticsDailySnapshot(env.GOOGLE_ANALYTICS_PROPERTY_ID);
  const selectedCentreNotes =
    memorySelectedCentreKey == null
      ? []
      : await readLatestMetaRecommendationNotesForCentre(memorySelectedCentreKey, 10);
  const context = buildAiDashboardContext({
    snapshotSet: latestSnapshotSet,
    selectedCentreKey: memorySelectedCentreKey,
    selectedWindowKey,
    metaAdsDashboardData,
    googleAnalyticsSnapshot,
    selectedCentreNotes,
  });

  const deterministicAnswer = buildDeterministicChatAnswer(context, prompt);

  if (!liveGrounding && deterministicAnswer && aiConfig.AI_PROVIDER === "builtin") {
    return {
      answer: deterministicAnswer,
      model: "built-in campaign timing",
      context: {
        selectedCentre: context.selectedCentre?.serviceName ?? null,
        selectedWindowKey: context.selectedWindowKey,
        snapshotCreatedAt: context.snapshot?.createdAt ?? null,
      },
    };
  }

  try {
    const answer = await runLocalChat(
      aiConfig,
      buildAiChatMessages(
        buildDashboardSystemPrompt(),
        context,
        prompt,
        request.body?.messages,
        memory,
        joinGrounding(liveGrounding, await findEnrolmentQualityGrounding(prompt, memorySelectedCentreKey), await findMetaResponseGroundingSafely(prompt, memorySelectedCentreKey), await findBudgetGrounding(prompt), help?.text),
      ),
    );

    return {
      answer,
      model: aiConfig.AI_CHAT_MODEL,
      context: {
        selectedCentre: context.selectedCentre?.serviceName ?? null,
        selectedWindowKey: context.selectedWindowKey,
        snapshotCreatedAt: context.snapshot?.createdAt ?? null,
      },
    };
  } catch (error) {
    if (!liveGrounding && deterministicAnswer) {
      return {
        answer: deterministicAnswer,
        model: "built-in campaign timing fallback",
        context: {
          selectedCentre: context.selectedCentre?.serviceName ?? null,
          selectedWindowKey: context.selectedWindowKey,
          snapshotCreatedAt: context.snapshot?.createdAt ?? null,
        },
      };
    }

    const statusCode = error instanceof AiClientError ? error.statusCode : 502;

    reply.code(statusCode);

    return {
      error:
        error instanceof Error
          ? error.message
          : "Local AI request failed.",
      setup:
        aiConfig.AI_PROVIDER === "ollama"
          ? `Start a local Ollama server and make sure model "${aiConfig.AI_CHAT_MODEL}" is available, or update AI_CHAT_MODEL in .env.`
          : "Use AI_PROVIDER=ollama only when a local Ollama runtime is installed and reachable.",
    };
  }
});

app.post<{
  Body: {
    prompt?: string;
    centreKey?: number | string | null;
    windowKey?: string | null;
    messages?: AiChatHistoryMessageInput[];
  };
}>("/api/ai/chat/stream", async (request, reply) => {
  const prompt = String(request.body?.prompt ?? "").trim();
  const centreKey = Number.parseInt(String(request.body?.centreKey ?? ""), 10);
  const selectedCentreKey = Number.isInteger(centreKey) && centreKey > 0 ? centreKey : null;
  const selectedWindowKey = resolveWindowKey(request.body?.windowKey);

  if (!prompt) {
    reply.code(400);

    return { error: "Prompt is required." };
  }

  if (prompt.length > 2000) {
    reply.code(400);

    return { error: "Prompt is too long. Keep it under 2,000 characters." };
  }

  const centreReferences = await readCentreReferences();
  const memory = buildHistoryChatMemory(request.body?.messages, centreReferences);
  const memorySelectedCentreKey = selectedCentreKey ?? memory.selectedCentreKey;
  let liveGrounding: string | null = null;

  // A bare centre-name reply to a clarifying question still belongs to the
  // earlier live request, so rebuild that request before deciding.
  const livePrompt =
    resolvePendingLiveInfocarePrompt(prompt, request.body?.messages as { role: string; content: string }[] | undefined) ??
    prompt;

  if (isLiveInfocarePrompt(livePrompt)) {
    const livePlan = planLiveInfocareRequest(livePrompt, centreReferences, memorySelectedCentreKey);

    // An unresolved lookup must never end the turn: fall through to the model
    // with the reason as grounding so it can reason about the centre name.
    if (!livePlan.intent) {
      liveGrounding = buildUnresolvedLiveInfocareGrounding(livePlan.error, centreReferences);
    } else {
      const liveResult = await runLiveInfocareRequest(livePlan.intent);
      liveGrounding = buildLiveInfocareGrounding(liveResult, livePrompt);
      const answer = formatLiveInfocareAnswer(liveResult, livePrompt);
      const selectedCentreName = "centre" in livePlan.intent ? livePlan.intent.centre.name : null;

      reply.raw.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      });

      const writeEvent = (event: string, data: unknown) => {
        reply.raw.write(`event: ${event}\n`);
        reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
      };

      writeEvent("meta", {
        model: "live Infocare read-only",
        context: {
          selectedCentre: selectedCentreName,
          selectedCentreKey: "centre" in livePlan.intent ? livePlan.intent.centre.centreKey : null,
          selectedWindowKey,
          snapshotCreatedAt: null,
        },
      });
      for (const chunk of answer.split(/(\s+)/).filter(Boolean)) {
        writeEvent("chunk", { chunk });
      }

      writeEvent("done", {});
      reply.raw.end();
      return;
    }
  }

  // Open the stream before the lookups below: help retrieval can queue behind a
  // model load, and the panel needs to say so while it waits.
  reply.raw.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
  });

  const writeEvent = (event: string, data: unknown) => {
    reply.raw.write(`event: ${event}\n`);
    reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  await announceModelLoad(writeEvent);

  const prepared = await (async () => {
    const help = await findKnowledgeGrounding(prompt, request.body?.messages, DATA_CHAT_HELP_OPTIONS, DATA_CHAT_WEBSITE_OPTIONS);
    const latestSnapshotSet = await withRollSignals(await readLatestAnalyticsSnapshotSet());
    const latestRunDate = latestSnapshotSet ? new Date(latestSnapshotSet.runDate) : new Date();
    const windowStartDate = resolveWindowStartDate(latestRunDate, selectedWindowKey);
    const metaAdsDashboardData = await readMetaAdsDashboardData({
      fromDate: windowStartDate,
      toDate: latestRunDate,
    });
    const googleAnalyticsSnapshot = await readLatestGoogleAnalyticsDailySnapshot(env.GOOGLE_ANALYTICS_PROPERTY_ID);
    const selectedCentreNotes =
      memorySelectedCentreKey == null
        ? []
        : await readLatestMetaRecommendationNotesForCentre(memorySelectedCentreKey, 10);
    const context = buildAiDashboardContext({
      snapshotSet: latestSnapshotSet,
      selectedCentreKey: memorySelectedCentreKey,
      selectedWindowKey,
      metaAdsDashboardData,
      googleAnalyticsSnapshot,
      selectedCentreNotes,
    });
    const messages = buildAiChatMessages(
      buildDashboardSystemPrompt(),
      context,
      prompt,
      request.body?.messages,
      memory,
      joinGrounding(liveGrounding, await findEnrolmentQualityGrounding(prompt, memorySelectedCentreKey), await findMetaResponseGroundingSafely(prompt, memorySelectedCentreKey), await findBudgetGrounding(prompt), help?.text),
    );

    return { help, context, messages, deterministicAnswer: buildDeterministicChatAnswer(context, prompt) };
  })().catch((error: unknown) => {
    app.log.warn({ error }, "Dashboard chat could not prepare its context");
    writeEvent("error", { error: error instanceof Error ? error.message : "Chat request failed." });
    return null;
  });

  if (!prepared) {
    reply.raw.end();
    return;
  }

  const { help, context, messages, deterministicAnswer } = prepared;

  const writeAnswerChunks = (answer: string) => {
    for (const chunk of answer.split(/(\s+)/).filter(Boolean)) {
      writeEvent("chunk", { chunk });
    }
  };

  writeEvent("meta", {
    model: aiConfig.AI_CHAT_MODEL,
    context: {
      selectedCentre: context.selectedCentre?.serviceName ?? null,
      selectedCentreKey: context.selectedCentre?.centreKey ?? null,
      selectedWindowKey: context.selectedWindowKey,
      snapshotCreatedAt: context.snapshot?.createdAt ?? null,
    },
  });

  try {
    if (!liveGrounding && deterministicAnswer && aiConfig.AI_PROVIDER === "builtin") {
      writeAnswerChunks(deterministicAnswer);
      writeEvent("done", {});
      return;
    }

    if (help?.sources.length) writeEvent("sources", { sources: help.sources });
    for await (const chunk of streamLocalChat(aiConfig, messages)) {
      writeEvent("chunk", { chunk });
    }

    writeEvent("done", {});
  } catch (error) {
    if (!liveGrounding && deterministicAnswer) {
      writeAnswerChunks(deterministicAnswer);
      writeEvent("done", {});
      return;
    }

    writeEvent("error", {
      error:
        error instanceof Error
          ? error.message
          : "Local AI request failed.",
      setup:
        aiConfig.AI_PROVIDER === "ollama"
          ? `Start a local Ollama server and make sure model "${aiConfig.AI_CHAT_MODEL}" is available, or update AI_CHAT_MODEL in .env.`
          : "Use AI_PROVIDER=ollama only when a local Ollama runtime is installed and reachable.",
    });
  } finally {
    reply.raw.end();
  }
});

app.get<{ Querystring: { centre?: string; window?: string; sort?: string } }>("/actions/refresh-meta-ads", async (request, reply) => {
  const buildRedirectParams = (extra?: Record<string, string>) => {
    const params = new URLSearchParams();

    if (request.query?.centre) {
      params.set("centre", request.query.centre);
    }

    params.set("window", resolveWindowKey(request.query?.window));
    params.set("panel", "meta-ads");

    if (request.query?.sort) {
      params.set("sort", request.query.sort);
    }

    if (extra) {
      for (const [key, value] of Object.entries(extra)) {
        params.set(key, value);
      }
    }

    return params;
  };

  let metaConfig;

  try {
    metaConfig = getMetaConfig(env);
  } catch (error) {
    app.log.error({ error }, "Meta Ads refresh blocked by missing server configuration");
    reply.code(303);

    return reply.redirect(
      `/app?${buildRedirectParams({ integrationError: describeIntegrationError("meta-ads", error) }).toString()}`,
    );
  }

  try {
    const result = await refreshMetaAds(metaConfig);

    app.log.info(result, "Meta Ads refresh completed");
    await syncBudgetMetaSpend(app.log);
  } catch (error) {
    app.log.error(
      {
        error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
      },
      "Meta Ads refresh failed",
    );
    reply.code(303);

    return reply.redirect(
      `/app?${buildRedirectParams({ integrationError: describeIntegrationError("meta-ads", error) }).toString()}`,
    );
  }

  const params = new URLSearchParams();

  if (request.query?.centre) {
    params.set("centre", request.query.centre);
  }

  params.set("window", resolveWindowKey(request.query?.window));
  params.set("panel", "meta-ads");
  params.set("metaRefreshed", "1");

  if (request.query?.sort) {
    params.set("sort", request.query.sort);
  }

  reply.code(303);

  return reply.redirect(`/app?${params.toString()}`);
});

app.get<{ Querystring: { window?: string; metaAdsFilter?: string } }>("/actions/check-postmark", async (request, reply) => {
  const selectedWindowKey = resolveWindowKey(request.query?.window);
  const metaAdsFilter = resolveCommsMetaAdsFilter(request.query?.metaAdsFilter);
  const filterParam = metaAdsFilter === "active-recent" ? "&metaAdsFilter=active-recent" : "";

  try {
    const result = await readPostmarkWebhookCheck();
    const logPayload = {
      status: result.status,
      latestReceivedAt: result.latestReceivedAt,
      hoursSinceLatestReceived: result.hoursSinceLatestReceived,
      eventsLast24h: result.eventsLast24h,
      eventsLast48h: result.eventsLast48h,
    };

    if (result.status === "ok") {
      app.log.info(logPayload, "Postmark webhook check completed");
    } else {
      app.log.warn(logPayload, "Postmark webhook check found no recent events");
    }
  } catch (error) {
    app.log.error({ error }, "Postmark webhook check failed");
    reply.code(303);

    return reply.redirect(
      `/comms?panel=comms-postmark&window=${selectedWindowKey}${filterParam}&integrationSource=postmark&integrationError=${encodeURIComponent("Webmail webhook storage is currently unavailable.")}`,
    );
  }

  reply.code(303);

  return reply.redirect(`/comms?panel=comms-postmark&window=${selectedWindowKey}${filterParam}`);
});

app.get("/actions/refresh-mailchimp", async (request, reply) => {
  let mailchimpConfig;

  try {
    mailchimpConfig = getMailchimpConfig(env);
  } catch (error) {
    app.log.error({ error }, "Mailchimp refresh blocked by missing server configuration");
    reply.code(303);

    return reply.redirect(
      `/comms?panel=comms-mailchimp&integrationError=${encodeURIComponent(describeIntegrationError("mailchimp", error))}`,
    );
  }

  try {
    const result = await refreshMailchimpSnapshot(mailchimpConfig);

    app.log.info(result, "Mailchimp refresh completed");
  } catch (error) {
    app.log.error(
      {
        error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
      },
      "Mailchimp refresh failed",
    );
    reply.code(303);

    return reply.redirect(
      `/comms?panel=comms-mailchimp&integrationError=${encodeURIComponent(describeIntegrationError("mailchimp", error))}`,
    );
  }

  reply.code(303);

  return reply.redirect(`/comms?panel=comms-mailchimp`);
});

app.get("/actions/refresh-formstack", async (request, reply) => {
  let formstackConfig;

  try {
    formstackConfig = getFormstackConfig(env);
  } catch (error) {
    app.log.error({ error }, "Formstack refresh blocked by missing server configuration");
    reply.code(303);

    return reply.redirect(
      `/comms?panel=comms-formstack&integrationSource=formstack&integrationError=${encodeURIComponent(describeIntegrationError("formstack", error))}`,
    );
  }

  try {
    const result = await refreshFormstackData(formstackConfig);
    app.log.info(result, "Formstack refresh completed");
  } catch (error) {
    app.log.error(
      { error: error instanceof Error ? { message: error.message, stack: error.stack } : error },
      "Formstack refresh failed",
    );
    reply.code(303);

    return reply.redirect(
      `/comms?panel=comms-formstack&integrationSource=formstack&integrationError=${encodeURIComponent(describeIntegrationError("formstack", error))}`,
    );
  }

  reply.code(303);

  return reply.redirect(`/comms?panel=comms-formstack`);
});

app.get<{ Querystring: { centre?: string; window?: string; sort?: string } }>("/actions/refresh-centres", async (request, reply) => {
  await syncStoredCentreReferences({ force: true });
  const centre = request.query?.centre;
  const windowKey = resolveWindowKey(request.query?.window);
  const serviceSort = request.query?.sort;
  const params = new URLSearchParams();

  if (centre) {
    params.set("centre", centre);
  }

  params.set("window", windowKey);

  if (serviceSort) {
    params.set("sort", serviceSort);
  }
  const redirectTarget = `/app?${params.toString()}`;

  reply.code(303);

  return reply.redirect(redirectTarget);
});

app.get<{ Querystring: { centre?: string; window?: string; sort?: string } }>("/actions/refresh-snapshot", async (request, reply) => {
  const currentStatus = getSnapshotRefreshState().status;
  const centre = request.query?.centre;
  const params = new URLSearchParams();

  if (centre) {
    params.set("centre", centre);
  }

  params.set("window", "3M");
  const redirectTarget = `/app?${params.toString()}`;

  if (currentStatus === "in-progress") {
    reply.code(303);
    return reply.redirect(redirectTarget);
  }

  if (currentStatus === "ready") {
    markSnapshotRefreshAcknowledged();
    reply.code(303);
    return reply.redirect(redirectTarget);
  }

  try {
    const result = await refreshAnalyticsSnapshot({ source: "manual-refresh" });

    try {
      await refreshWaitlistReport();
    } catch (waitlistError) {
      app.log.error({ error: waitlistError }, "Manual waitlist refresh failed");
      recordSnapshotRefreshOutcome({
        centresAttempted: result.centresAttempted,
        centresProcessed: result.centresProcessed,
        centresFailed: result.centresFailed,
        failedCentres: result.failedCentres,
        errorMessage:
          waitlistError instanceof Error
            ? `Waitlist report did not refresh: ${waitlistError.message}`
            : "Waitlist report did not refresh.",
      });
      reply.code(303);
      return reply.redirect(redirectTarget);
    }

    recordSnapshotRefreshOutcome({
      centresAttempted: result.centresAttempted,
      centresProcessed: result.centresProcessed,
      centresFailed: result.centresFailed,
      failedCentres: result.failedCentres,
    });
  } catch (error) {
    app.log.error({ error }, "Manual snapshot refresh failed");
    recordSnapshotRefreshOutcome({
      centresAttempted: 0,
      centresProcessed: 0,
      centresFailed: 0,
      failedCentres: [],
      errorMessage:
        error instanceof Error
          ? error.message
          : "Snapshot refresh failed for an unknown reason.",
    });
  }

  reply.code(303);

  return reply.redirect(redirectTarget);
});

app.get("/actions/dismiss-snapshot-outcome", async (_request, reply) => {
  clearSnapshotRefreshOutcome();
  reply.code(303);
  return reply.redirect("/app");
});

app.get("/actions/snapshot-status", async (_request, reply) => {
  const snapshotState = getSnapshotRefreshState();

  return reply.type("application/json; charset=utf-8").send(snapshotState);
});

// Restarts the whole app: exits the process so the supervisor (the
// "Marketing Helper AI Server" scheduled task, or run-build-persistent) rebuilds
// and respawns a fresh server. The supervisor only restarts on a NON-ZERO exit
// code — a clean exit(0) would stop it — so we exit(1) after replying.
app.post("/actions/restart", async (_request, reply) => {
  reply
    .type("application/json; charset=utf-8")
    .send({ ok: true, restarting: true });

  // Let the response flush before tearing the process down.
  setTimeout(() => {
    app.log.warn("Restart requested from landing page — exiting for supervisor respawn");
    void app
      .close()
      .catch(() => undefined)
      .finally(() => {
        void prisma.$disconnect().catch(() => undefined);
        process.exit(1);
      });
  }, 250);

  return reply;
});

app.post("/actions/update-ai-model", async (_request, reply) => {
  try {
    const result = await updateRecommendedAiModel();

    return reply.type("application/json; charset=utf-8").send({ ok: true, ...result });
  } catch (error) {
    app.log.error({ error }, "AI model update request failed");
    reply.code(500);

    return reply.type("application/json; charset=utf-8").send({
      ok: false,
      error: error instanceof Error ? error.message : "AI model update failed.",
    });
  }
});

app.get("/actions/update-ai-model/status", async (_request, reply) => {
  return reply.type("application/json; charset=utf-8").send({ ok: true, ...aiModelUpdateStatus });
});

app.post("/actions/dismiss-ai-recommendation", async (_request, reply) => {
  const { aiModel } = getLandingIntelligenceFeed();

  if (!aiModel.isUpgrade) {
    reply.code(400);

    return reply.type("application/json; charset=utf-8").send({ ok: false, error: "No AI model is being recommended." });
  }

  await setDotenvValue(AI_RECOMMENDATION_DISMISSED_KEY, aiModel.recommendedModel);
  process.env[AI_RECOMMENDATION_DISMISSED_KEY] = aiModel.recommendedModel;
  const { reminders, ktcaReminder, aiModelReminder, budgetReminder } = await readLandingReminders();

  return reply
    .type("application/json; charset=utf-8")
    .send({ ok: true, html: renderReminders(reminders, ktcaReminder, aiModelReminder, budgetReminder) });
});

// Dismisses the budget reminder for that month only, stored with its time.
app.post<{ Body: { month?: unknown } }>("/actions/dismiss-budget-reminder", async (request, reply) => {
  const month = String(request.body?.month ?? "");
  if (!/^d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    reply.code(400);
    return reply.type("application/json; charset=utf-8").send({ ok: false, error: "Valid month is required." });
  }
  await dismissBudgetReminder(month);
  const { reminders, ktcaReminder, aiModelReminder, budgetReminder } = await readLandingReminders();
  return reply
    .type("application/json; charset=utf-8")
    .send({ ok: true, html: renderReminders(reminders, ktcaReminder, aiModelReminder, budgetReminder) });
});

app.post("/actions/rollback-ai-model", async (_request, reply) => {
  try {
    const result = await rollbackAiModel();

    return reply.type("application/json; charset=utf-8").send({ ok: true, ...result });
  } catch (error) {
    app.log.error({ error }, "AI model rollback request failed");
    reply.code(400);

    return reply.type("application/json; charset=utf-8").send({
      ok: false,
      error: error instanceof Error ? error.message : "AI model rollback failed.",
    });
  }
});

app.get("/backup", async (_request, reply) => {
  return reply.type("text/html; charset=utf-8").send(renderBackupPage({ minPassphraseLength: MIN_PASSPHRASE_LENGTH }));
});

app.post<{ Body: { passphrase?: unknown } }>("/actions/backup", async (request, reply) => {
  let passphrase: string;

  try {
    passphrase = validatePassphrase(request.body?.passphrase);
  } catch (error) {
    reply.code(400);
    return reply.type("application/json; charset=utf-8").send({ ok: false, error: error instanceof Error ? error.message : "Invalid passphrase." });
  }

  try {
    const result = await createBackup(process.cwd(), env.DATABASE_URL, passphrase);

    // Even encrypted, the backup stays on disk: never served to the browser.
    return reply.type("application/json; charset=utf-8").send({ ok: true, path: join(process.cwd(), BACKUP_DIR, result.fileName) });
  } catch (error) {
    app.log.error({ error }, "Data backup failed");
    reply.code(500);

    return reply.type("application/json; charset=utf-8").send({ ok: false, error: "Backup failed. See the server log for details." });
  }
});


app.get("/app.css", async (_request, reply) => {
  const css = await readFile(join(process.cwd(), "src", "ui", "app.css"), "utf8");

  return reply.type("text/css; charset=utf-8").send(css);
});

// The Light and Dark themes. Linked after app.css so they override it; they
// only apply while <html data-theme="light|dark"> is set.
app.get("/themes.css", async (_request, reply) => {
  const css = await readFile(join(process.cwd(), "src", "ui", "themes.css"), "utf8");

  return reply.type("text/css; charset=utf-8").send(css);
});

app.get("/favicon.ico", async (_request, reply) => {
  const icon = await readFile(join(process.cwd(), "assets", "images", "ico.png"));

  return reply.type("image/png").send(icon);
});

app.get("/assets/beepbeep-intro.mp4", async (_request, reply) => {
  const video = await readFile(join(process.cwd(), "assets", "images", "BeepBeep-intro.mp4"));

  return reply.type("video/mp4").send(video);
});

app.get("/vendor/bootstrap-icons.css", async (_request, reply) => {
  const css = await readFile(
    join(process.cwd(), "node_modules", "bootstrap-icons", "font", "bootstrap-icons.css"),
    "utf8",
  );

  return reply.type("text/css; charset=utf-8").send(css);
});

app.get("/vendor/chart.umd.js", async (_request, reply) => {
  const script = await readFile(
    join(process.cwd(), "node_modules", "chart.js", "dist", "chart.umd.js"),
    "utf8",
  );

  return reply.type("application/javascript; charset=utf-8").send(script);
});

app.get("/vendor/marked.umd.js", async (_request, reply) => {
  const script = await readFile(
    join(process.cwd(), "node_modules", "marked", "lib", "marked.umd.js"),
    "utf8",
  );

  return reply.type("application/javascript; charset=utf-8").send(script);
});

app.get<{ Params: { file: string } }>("/vendor/fonts/:file", async (request, reply) => {
  const file = request.params.file;

  if (!["bootstrap-icons.woff", "bootstrap-icons.woff2"].includes(file)) {
    reply.code(404);
    return reply.send("Not found");
  }

  const asset = await readFile(
    join(process.cwd(), "node_modules", "bootstrap-icons", "font", "fonts", file),
  );
  const mimeType = file.endsWith(".woff2") ? "font/woff2" : "font/woff";

  return reply.type(mimeType).send(asset);
});

app.get("/health", async () => {
  await prisma.$queryRaw`SELECT 1`;

  return { ok: true };
});

app.post("/webhooks/postmark/events", async (request, reply) => {
  if (!verifyBasicAuth(request, env.POSTMARK_WEBHOOK_BASIC_AUTH)) {
    request.log.warn({ ip: request.ip }, "postmark webhook: auth failed");
    return reply.code(401).send({ ok: false });
  }

  // Cloudflare passes original client IP via cf-connecting-ip; Fastify's request.ip
  // falls back to the socket peer (which will be 127.0.0.1 from cloudflared).
  const sourceIp =
    (request.headers["cf-connecting-ip"] as string | undefined) ??
    (request.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() ??
    request.ip;

  if (!isPostmarkSourceIp(sourceIp)) {
    request.log.warn({ sourceIp }, "postmark webhook: source IP not in allowlist");
    return reply.code(403).send({ ok: false });
  }

  const serverToken = env.POSTMARK_SERVER_TOKEN || "unknown";

  try {
    const result = await ingestPostmarkEvent(request.body, serverToken);
    if (!result.stored) {
      request.log.warn({ reason: result.reason }, "postmark webhook: payload skipped");
    }
  } catch (error) {
    request.log.error({ error }, "postmark webhook: ingestion failed");
    return reply.code(503).send({ ok: false });
  }

  // Acknowledge only after the payload is captured; storage failures must be retried.
  return reply.code(200).send({ ok: true });
});

function logIntegrationConfigWarnings() {
  if (!metaConfigStatus.isConfigured) {
    app.log.warn(
      { missingKeys: metaConfigStatus.missingKeys },
      "Meta Ads is not fully configured — refresh will fail until these env vars are set",
    );
  }

  if (!googleAnalyticsConfigStatus.isConfigured) {
    app.log.warn(
      {
        missingKeys: googleAnalyticsConfigStatus.missingKeys,
        oauthPath: googleAnalyticsConfigStatus.oauthPath,
        oauthFileExists: googleAnalyticsConfigStatus.oauthFileExists,
        tokenPath: googleAnalyticsConfigStatus.tokenPath,
        tokenFileExists: googleAnalyticsConfigStatus.tokenFileExists,
      },
      "Google Analytics is not fully configured — refresh will fail until these env vars / credential files are set",
    );
  }

  if (!mailchimpConfigStatus.isConfigured) {
    app.log.warn(
      { missingKeys: mailchimpConfigStatus.missingKeys },
      "Mailchimp is not fully configured — daily snapshot will be skipped until these env vars are set",
    );
  }
}

const CLOUDFLARE_SYNC_INTERVAL_MS = 60 * 60 * 1000;

// Pulls Postmark webhook events the Cloudflare Worker buffered (including while
// this app was offline) and ingests anything new into the local DB. Runs once
// at startup and then hourly. Errors are logged, not thrown — a failed pull just
// retries next hour, and the persisted cursor means no events are missed.
async function syncCloudflarePostmarkEvents() {
  const config = readCloudflareSyncConfig(process.env, env.POSTMARK_SERVER_TOKEN || "unknown");

  if (!config) {
    return;
  }

  try {
    const result = await syncPostmarkEventsFromCloudflare(config);

    if (result.eventsFetched > 0) {
      app.log.info(
        {
          eventsFetched: result.eventsFetched,
          eventsStored: result.eventsStored,
          lastSeenId: result.lastSeenId.toString(),
        },
        "Cloudflare Postmark sync completed",
      );
    }
  } catch (error) {
    app.log.error({ error }, "Cloudflare Postmark sync failed");
  }
}

function startCloudflarePostmarkSyncLoop() {
  if (!readCloudflareSyncConfig(process.env, env.POSTMARK_SERVER_TOKEN || "unknown")) {
    app.log.warn(
      "Cloudflare Postmark sync is not configured — set CLOUDFLARE_SYNC_URL and CLOUDFLARE_SYNC_TOKEN to pull buffered webhook events",
    );

    return;
  }

  void syncCloudflarePostmarkEvents();
  const timer = setInterval(() => {
    void syncCloudflarePostmarkEvents();
  }, CLOUDFLARE_SYNC_INTERVAL_MS);
  // Don't keep the process alive solely for this timer.
  timer.unref();
}

async function checkPostmarkWebhookOnStartup() {
  try {
    const result = await readPostmarkWebhookCheck();
    const logPayload = {
      status: result.status,
      latestReceivedAt: result.latestReceivedAt,
      hoursSinceLatestReceived: result.hoursSinceLatestReceived,
      eventsLast24h: result.eventsLast24h,
      eventsLast48h: result.eventsLast48h,
    };

    if (result.status === "ok") {
      app.log.info(logPayload, "Postmark webhook startup check completed");
    } else {
      app.log.warn(logPayload, "Postmark webhook startup check found no recent events");
    }
  } catch (error) {
    app.log.error({ error }, "Postmark webhook startup check failed");
  }
}

// Logs the currently-effective KTCA pay-scale window on every server start,
// and warns when the imported agreement is expired or within 90 days of
// expiry (mirrored on the landing page reminders strip).
async function logJdAgreementStatusOnStartup() {
  try {
    const status = await getAgreementStatus();
    if (!status.latest) {
      app.log.warn("No KTCA agreement imported yet — Job Description pay scales are unseeded.");
      return;
    }
    const logPayload = {
      agreement: status.latest.name,
      effectiveFrom: status.latest.effectiveFrom,
      expiresOn: status.latest.expiresOn,
      daysUntilExpiry: status.daysUntilExpiry,
    };
    if (status.expired) {
      app.log.warn(logPayload, "KTCA agreement has expired — import an updated agreement.");
    } else if (status.expiringSoon) {
      app.log.warn(logPayload, "KTCA agreement expires within 90 days.");
    } else {
      app.log.info(logPayload, "KTCA agreement startup check completed");
    }
  } catch (error) {
    app.log.error({ error }, "KTCA agreement startup check failed");
  }
}

async function start() {
  await prisma.$connect();
  await prisma.$queryRaw`SELECT 1`;

  if (env.AUTO_WEEKLY_SNAPSHOT) {
    await ensureWeeklyAnalyticsSnapshot();
  }
  await ensureWeeklyWaitlistReport();

  await app.listen({
    host: "127.0.0.1",
    port: env.PORT,
  });

  logIntegrationConfigWarnings();
  void checkPostmarkWebhookOnStartup();
  startCloudflarePostmarkSyncLoop();
  // Start Ollama but leave the chat model unloaded: AI use is occasional, and
  // the model would otherwise hold most of the 4GB GPU from logon.
  void ensureAiRunning(aiConfig, app.log, { loadModel: false });
  void startLandingIntelligenceFeedLoop(aiConfig, app.log);
  startHelpKbSyncLoop();
  startWebsiteKbSyncLoop();
  startSectorSyncLoop();
  startRollHistorySyncLoop();
  startStaffListSyncLoop();
  void tickMetaAdvertReviews(app.log, { force: true });
  void syncBudgetMetaSpend(app.log);
  void logJdAgreementStatusOnStartup();

  if (mailchimpConfigStatus.isConfigured) {
    void ensureMailchimpSnapshotIfConfigured();
  }
}

start().catch(async (error) => {
  app.log.error(error);
  await prisma.$disconnect().catch(() => undefined);
  process.exit(1);
});
