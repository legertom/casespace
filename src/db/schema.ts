import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import {
  APPROACHES,
  AUDITED_FIELDS,
  COACH_INTENTS,
  DEPARTMENTS,
  DISCOVERY_CONSTRAINTS,
  LINK_KINDS,
  ROLES,
  STATUSES,
  URL_KINDS,
} from "../lib/domain";
import { DEFAULT_PIPELINE_CHART, PIPELINE_CHARTS } from "../lib/pipeline-chart";
import { BASELINE_PERIODS, VALUE_TYPES } from "../lib/roi";

// ---------------------------------------------------------------------------
// Enums — value lists live in lib/domain (single source; the two cannot
// drift). Relative import because drizzle-kit bundles this file itself.
// ---------------------------------------------------------------------------

export const roleEnum = pgEnum("role", ROLES);

/** The program's 7 groupings — not HRIS department names (those live on people.hrisDepartment). */
export const departmentEnum = pgEnum("department", DEPARTMENTS);

export const leadStateEnum = pgEnum("lead_state", [
  "assigned",
  "unassigned",
  "pending",
]);

export const ucStatusEnum = pgEnum("uc_status", STATUSES);

export const pipelineChartEnum = pgEnum("pipeline_chart", PIPELINE_CHARTS);

export const approachEnum = pgEnum("approach", APPROACHES);

/** Kate's two sources of value — see lib/roi. Null means "not sure yet". */
export const valueTypeEnum = pgEnum("value_type", VALUE_TYPES);
export const baselinePeriodEnum = pgEnum("baseline_period", BASELINE_PERIODS);

export const ucSourceEnum = pgEnum("uc_source", [
  "form",
  "wizard",
  "notes",
  "api",
  "mcp",
  // A record that came out of a Discovery conversation, not the wizard's
  // interview. Labelling it `wizard` because that was once the closest
  // available value would make the two doors indistinguishable in
  // coach_events, which is the one place their difference is measurable.
  "discovery",
]);

export const successMetEnum = pgEnum("success_met", ["yes", "no", "not_yet"]);

export const roiStatusEnum = pgEnum("roi_status", [
  "not_yet_measurable",
  "in_progress",
  "complete",
]);

/** What a Coach conversation was opened to do — set from the kickoff, never re-guessed. */
export const coachIntentEnum = pgEnum("coach_intent", COACH_INTENTS);

/** What a Discovery checkpoint named as the thing blocking sensible progress. */
export const discoveryConstraintEnum = pgEnum(
  "discovery_constraint",
  DISCOVERY_CONSTRAINTS,
);

/**
 * The life of a proposal, in four beats. A `proposed` row with no later row
 * for the same proposal is the fifth outcome — the human walked away — and is
 * counted by its absence rather than written.
 */
export const coachEventKindEnum = pgEnum("coach_event_kind", [
  "proposed",
  "accepted",
  "edited_then_saved",
  "dismissed",
]);

/** Why a notification exists, most specific first — see commentNotifications(). */
export const notificationKindEnum = pgEnum("notification_kind", [
  "comment",
  "reply",
  "mention",
  "link",
  "new_use_case",
  "ready_to_confirm",
  "roi_scored",
]);

/** How one workflow relates to another — see LINK_KINDS in lib/domain. */
export const linkKindEnum = pgEnum("link_kind", LINK_KINDS);

/** What a URL on a record points at — see URL_KINDS in lib/domain. */
export const urlKindEnum = pgEnum("url_kind", URL_KINDS);

// ---------------------------------------------------------------------------
// Identity & access
// ---------------------------------------------------------------------------

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  primaryEmail: text("primary_email").notNull().unique(),
  role: roleEnum("role").notNull().default("viewer"),
  image: text("image"),
  /** Which pipeline drawing this person sees on the dashboard. */
  pipelineChart: pipelineChartEnum("pipeline_chart")
    .notNull()
    .default(DEFAULT_PIPELINE_CHART),
  personId: uuid("person_id").references(() => people.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/** One user can own multiple sign-in email aliases (e.g. Tom's clever.com + gmail). */
export const userEmails = pgTable("user_emails", {
  email: text("email").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** Non-clever.com addresses allowed to sign in. */
export const allowedLoginEmails = pgTable("allowed_login_emails", {
  email: text("email").primaryKey(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** Small key→JSON settings store (admin_emails, stale_days, …). */
export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

// ---------------------------------------------------------------------------
// People directory (org-chart snapshot; admin-editable, not live HR data)
// ---------------------------------------------------------------------------

export const people = pgTable(
  "people",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    title: text("title"),
    /** HRIS department naming from the snapshot — reference only; program views use departmentEnum. */
    hrisDepartment: text("hris_department"),
    site: text("site"),
    level: integer("level"),
    reportsToId: uuid("reports_to_id"),
    /** Raw manager name from the snapshot (kept even when unresolvable, e.g. parent-company CEO). */
    reportsToName: text("reports_to_name"),
    directReports: integer("direct_reports").notNull().default(0),
    totalReports: integer("total_reports").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [uniqueIndex("people_name_idx").on(t.name)],
);

// ---------------------------------------------------------------------------
// Program structure: teams, AI Leads roster, ELT orgs
// ---------------------------------------------------------------------------

export const teams = pgTable(
  "teams",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    department: departmentEnum("department").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("teams_name_dept_idx").on(t.name, t.department)],
);

export const aiLeads = pgTable("ai_leads", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  /** True until Tom confirms the real address (seed uses firstname.lastname pattern). */
  emailUnverified: boolean("email_unverified").notNull().default(true),
  department: departmentEnum("department").notNull(),
  state: leadStateEnum("state").notNull().default("assigned"),
  personId: uuid("person_id").references(() => people.id),
  /** Set when the lead signs in and their login links to this roster row. */
  userId: uuid("user_id").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const aiLeadTeams = pgTable(
  "ai_lead_teams",
  {
    leadId: uuid("lead_id")
      .notNull()
      .references(() => aiLeads.id, { onDelete: "cascade" }),
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.leadId, t.teamId] })],
);

/** Admin-only record of completed monthly one-on-ones with each AI Lead. */
export const aiLeadMonthlySyncs = pgTable(
  "ai_lead_monthly_syncs",
  {
    leadId: uuid("lead_id")
      .notNull()
      .references(() => aiLeads.id, { onDelete: "cascade" }),
    month: date("month").notNull(),
    completedById: uuid("completed_by_id")
      .notNull()
      .references(() => users.id),
    completedAt: timestamp("completed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.leadId, t.month] })],
);

/** The allocation of the 15 ROI-quantified use cases across ELT owners. */
export const eltOrgs = pgTable("elt_orgs", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  ownerPersonId: uuid("owner_person_id").references(() => people.id),
  target: integer("target").notNull().default(0),
  /** Program departments whose use cases roll up here. May be empty, and may hold several — Kate Schaff owns both CSS and Business Operations. */
  departments: departmentEnum("departments").array().notNull().default([]),
  /** ⚠ CONFIRM annotations and mapping caveats, surfaced in the admin UI. */
  note: text("note"),
  sort: integer("sort").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

// ---------------------------------------------------------------------------
// The core object: use cases
// ---------------------------------------------------------------------------

export const useCases = pgTable("use_cases", {
  id: uuid("id").primaryKey().defaultRandom(),

  // Identity & description
  title: text("title").notNull(),
  description: text("description").notNull(),
  department: departmentEnum("department"),
  teamId: uuid("team_id").references(() => teams.id),
  eltOrgId: uuid("elt_org_id").references(() => eltOrgs.id),

  // Owner — exactly one named person responsible going forward.
  ownerPersonId: uuid("owner_person_id").references(() => people.id),
  ownerUserId: uuid("owner_user_id").references(() => users.id),
  ownerName: text("owner_name"),

  aiTools: text("ai_tools").array().notNull().default([]),
  /** One workflow can be several at once — a prompt inside an automation, say. Empty means "not sure yet". */
  approaches: approachEnum("approaches").array().notNull().default([]),
  source: ucSourceEnum("source").notNull().default("form"),
  /**
   * Program membership: does this record count toward the 45 and the 15?
   *
   * Stamped once at creation from the owner's roster standing, falling back
   * to the logger's role (inProgramAtCreation), and
   * never re-derived — see docs/concepts/counting-rules.md. Admins move it by
   * hand, and promotion past the Qualified gate sets it. The default is true
   * so the backfill is correct: every record that predates this column was
   * logged when only leads and admins could write and every one of them was
   * program work, which is what the stamp records. Note the rule going
   * forward is narrower — leads only — so admin-logged rows from before this
   * column keep counting while new ones do not. That is the durable stamp
   * behaving as designed, not a bug.
   *
   * Deliberately unindexed. The table is small and every scoreboard query
   * reads all of it anyway; an index on a low-cardinality boolean here is noise.
   */
  inProgram: boolean("in_program").notNull().default(true),

  // Workflow discovery (intake worksheet)
  currentSteps: jsonb("current_steps").$type<string[]>().notNull().default([]),
  ratingFrequency: smallint("rating_frequency"),
  ratingPain: smallint("rating_pain"),
  ratingDataAvailability: smallint("rating_data_availability"),
  ratingRisk: smallint("rating_risk"),
  ratingOwnershipClarity: smallint("rating_ownership_clarity"),
  ratingEvaluationClarity: smallint("rating_evaluation_clarity"),
  ratingMaintenanceBurden: smallint("rating_maintenance_burden"),
  functionalLeaderSuccess: text("functional_leader_success"),

  // The four "Documented" gates
  gateNamed: boolean("gate_named").notNull().default(false),
  gateTool: boolean("gate_tool").notNull().default(false),
  gateAdoption: boolean("gate_adoption").notNull().default(false),
  adoptionEvidence: text("adoption_evidence"),
  gateOwner: boolean("gate_owner").notNull().default(false),

  // Success criterion (first-class)
  successCriterion: text("success_criterion"),
  successCriterionMet: successMetEnum("success_criterion_met")
    .notNull()
    .default("not_yet"),

  // ROI (the bar for the 15) — counts and rates, never dollars.
  /** Self-reported estimate of hours spent building; context for ROI, never gates anything. */
  buildHours: doublePrecision("build_hours"),
  /**
   * Kate's method, the half the panel never held: what kind of value, the
   * baseline's period, whether it was measured or estimated, the expected
   * after-value entered at launch, and the recurring cost. All nullable, all
   * planning information — none of it is on the ROI checklist (roiComplete),
   * and a record with no value type renders exactly as it did before these
   * columns existed. See lib/roi and docs/concepts/gates-and-roi.md.
   */
  valueType: valueTypeEnum("value_type"),
  baselinePeriod: baselinePeriodEnum("baseline_period"),
  /** Measured, or a calendar-heuristic estimate. Kate sees which. */
  baselineEstimated: boolean("baseline_estimated"),
  /** The expected after-value, same unit and period as the baseline. With it, expected ROI. */
  expectedValue: doublePrecision("expected_value"),
  /** Recurring cost from year two on. Counted only when it is more than a few hours. */
  maintenanceHoursPerYear: doublePrecision("maintenance_hours_per_year"),
  baselineMetric: text("baseline_metric"),
  baselineValue: doublePrecision("baseline_value"),
  baselineUnit: text("baseline_unit"),
  postValue: doublePrecision("post_value"),
  measurementMethod: text("measurement_method"),
  netImpactStatement: text("net_impact_statement"),
  isPositive: boolean("is_positive"),
  roiStatus: roiStatusEnum("roi_status")
    .notNull()
    .default("not_yet_measurable"),
  revisitOn: date("revisit_on"),

  // Lifecycle
  status: ucStatusEnum("status").notNull().default("in_discovery"),
  qualifiedAt: timestamp("qualified_at", { withTimezone: true }),
  approvedById: uuid("approved_by_id").references(() => users.id),
  /** Set when Kate confirms positive ROI; cleared on demotion. The annual-ROI note lives in status_changes. */
  roiConfirmedAt: timestamp("roi_confirmed_at", { withTimezone: true }),
  roiConfirmedById: uuid("roi_confirmed_by_id").references(() => users.id),
  /** Reason from the most recent rejection at the Qualified gate; cleared on promotion. */
  rejectionReason: text("rejection_reason"),

  createdById: uuid("created_by_id")
    .notNull()
    .references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

/** One or more builders credited on a use case. Linked to real people wherever possible. */
export const useCaseAuthors = pgTable("use_case_authors", {
  id: uuid("id").primaryKey().defaultRandom(),
  useCaseId: uuid("use_case_id")
    .notNull()
    .references(() => useCases.id, { onDelete: "cascade" }),
  personId: uuid("person_id").references(() => people.id),
  userId: uuid("user_id").references(() => users.id),
  displayName: text("display_name").notNull(),
  position: integer("position").notNull().default(0),
});

/**
 * Where to find the thing itself: the live tool, the repo, the Claude
 * artifact. Any number, ordered, replaced wholesale on update — the same shape
 * as use_case_authors above, for the same reason: the list is the value, not
 * the rows. So no createdById/createdAt, which would become a lie on the first
 * edit, and no unique constraint, which would turn a paste mistake into a 500.
 *
 * Not to be confused with use_case_links below, which relates two *records*.
 * http/https is enforced by useCaseUrlSchema at every write door, and again at
 * render by isSafeHttpUrl — these become clickable anchors.
 */
export const useCaseUrls = pgTable(
  "use_case_urls",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    useCaseId: uuid("use_case_id")
      .notNull()
      .references(() => useCases.id, { onDelete: "cascade" }),
    kind: urlKindEnum("kind").notNull().default("other"),
    /** Free text where the kind isn't enough — "Runbook", "Loom walkthrough". */
    label: text("label"),
    url: text("url").notNull(),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("use_case_url_case_idx").on(t.useCaseId)],
);

/**
 * A link between two workflows. Any AI lead can make one, on any two records
 * — a lead who spots that two workflows are the same thing shouldn't have to
 * own either to say so. Stored once, on the side it was made from; the far
 * end renders the inverse label (LINK_INVERSE_LABELS).
 */
export const useCaseLinks = pgTable(
  "use_case_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fromUseCaseId: uuid("from_use_case_id")
      .notNull()
      .references(() => useCases.id, { onDelete: "cascade" }),
    toUseCaseId: uuid("to_use_case_id")
      .notNull()
      .references(() => useCases.id, { onDelete: "cascade" }),
    kind: linkKindEnum("kind").notNull(),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    // One link per pair. The reverse pair is rejected in the action, which can
    // say which relationship already exists; a constraint could only say no.
    uniqueIndex("use_case_link_pair_idx").on(t.fromUseCaseId, t.toUseCaseId),
    index("use_case_link_to_idx").on(t.toUseCaseId),
  ],
);

/** Full history of status movement — feeds the movement feed and What's New. */
export const statusChanges = pgTable("status_changes", {
  id: uuid("id").primaryKey().defaultRandom(),
  useCaseId: uuid("use_case_id")
    .notNull()
    .references(() => useCases.id, { onDelete: "cascade" }),
  /** Null when the record was created (birth event). */
  fromStatus: ucStatusEnum("from_status"),
  toStatus: ucStatusEnum("to_status").notNull(),
  changedById: uuid("changed_by_id").references(() => users.id),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** Which record fields get an audit row — see AUDITED_FIELDS in lib/domain. */
export const auditedFieldEnum = pgEnum("audited_field", AUDITED_FIELDS);

/**
 * The audit trail for the fields that move the program's numbers or its
 * credit: program membership, owner, authors, ELT allocation, the four
 * documented gates, and the actual ROI measurement (as one line). Status has
 * its own table above. Values are display
 * strings, not ids, so the trail stays readable after roster and directory
 * changes; null means "none". Written in the same transaction as the change.
 */
export const fieldChanges = pgTable("field_changes", {
  id: uuid("id").primaryKey().defaultRandom(),
  useCaseId: uuid("use_case_id")
    .notNull()
    .references(() => useCases.id, { onDelete: "cascade" }),
  field: auditedFieldEnum("field").notNull(),
  fromValue: text("from_value"),
  toValue: text("to_value"),
  changedById: uuid("changed_by_id").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ---------------------------------------------------------------------------
// Goals & adoption trends
// ---------------------------------------------------------------------------

export const pulseMetrics = pgTable("pulse_metrics", {
  key: text("key").primaryKey(),
  label: text("label").notNull(),
  baselineValue: doublePrecision("baseline_value").notNull(),
  baselineDate: date("baseline_date").notNull(),
  targetValue: doublePrecision("target_value").notNull(),
  unit: text("unit").notNull().default("%"),
  sort: integer("sort").notNull().default(0),
});

export const pulseSnapshots = pgTable(
  "pulse_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    metricKey: text("metric_key")
      .notNull()
      .references(() => pulseMetrics.key, { onDelete: "cascade" }),
    value: doublePrecision("value").notNull(),
    takenOn: date("taken_on").notNull(),
    enteredById: uuid("entered_by_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("pulse_metric_date_idx").on(t.metricKey, t.takenOn)],
);

// ---------------------------------------------------------------------------
// What's New (admin-only weekly blog)
// ---------------------------------------------------------------------------

export const posts = pgTable("posts", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Monday of the week the post covers (the prior week). Also the post's URL: /whats-new/<weekStart>. */
  weekStart: date("week_start").notNull().unique(),
  title: text("title").notNull(),
  /** Markdown body. */
  body: text("body").notNull(),
  model: text("model"),
  generatedAt: timestamp("generated_at", { withTimezone: true }),
  editedAt: timestamp("edited_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const postRevisionReasonEnum = pgEnum("post_revision_reason", [
  "regenerated",
  "edited",
]);

/**
 * The outgoing version of a post, captured whenever anything replaces its
 * text — append-only, written in the same transaction as the replacement.
 * No path may replace a post's words without a row landing here; nothing
 * an admin wrote (or a reader saw) is ever simply gone. No UI reads this
 * yet — it is insurance, queryable when someone needs it.
 */
export const postRevisions = pgTable(
  "post_revisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    model: text("model"),
    generatedAt: timestamp("generated_at", { withTimezone: true }),
    editedAt: timestamp("edited_at", { withTimezone: true }),
    /** What replaced this version: fresh model output, or a hand edit. */
    reason: postRevisionReasonEnum("reason").notNull(),
    /** Who did the replacing. The cron never replaces, so this is never system-null in practice. */
    replacedById: uuid("replaced_by_id").references(() => users.id),
    replacedAt: timestamp("replaced_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("post_revision_post_idx").on(t.postId)],
);

// ---------------------------------------------------------------------------
// API access & AI accounting
// ---------------------------------------------------------------------------

export const pats = pgTable("pats", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  /** SHA-256 of the token; the token itself is shown once at creation. */
  tokenHash: text("token_hash").notNull().unique(),
  /** First characters (e.g. "csp_ab12…") for recognizability in the UI. */
  tokenPrefix: text("token_prefix").notNull(),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
});

export const aiUsage = pgTable("ai_usage", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  feature: text("feature").notNull(),
  model: text("model").notNull(),
  inputTokens: integer("input_tokens").notNull().default(0),
  outputTokens: integer("output_tokens").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const searchViaEnum = pgEnum("search_via", ["rules", "ai", "text"]);

/**
 * What people type into the casebook search — the evidence for whether the
 * rule parser's vocabulary is enough and when the AI fallback earns its keep.
 * A row is a settled query or an applied parse, never a keystroke, and the
 * AI fallback runs only when a human clicks its row — nothing here watches
 * typing.
 */
export const searchEvents = pgTable(
  "search_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    query: text("query").notNull(),
    /** How it resolved: the rule parser, the AI fallback, or plain text search. */
    via: searchViaEnum("via").notNull(),
    /** The filters the parse produced; empty for plain text. */
    parsed: jsonb("parsed").notNull().default({}),
    /** Rows the resulting view matched, when the caller knew. */
    resultCount: integer("result_count"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("search_events_created_idx").on(t.createdAt)],
);

/** Coach conversations (per user). Messages stored as AI SDK UIMessage JSON. */
export const coachChats = pgTable("coach_chats", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull().default("New conversation"),
  messages: jsonb("messages").notNull().default([]),
  /** Set from the kickoff on the first turn and never rewritten — what the
   *  person came to do, not what the conversation drifted into. It is also
   *  what the route reads back to decide which instructions run, so a
   *  reopened chat keeps its mode. See lib/ai/coach-intent. */
  intent: coachIntentEnum("intent").notNull().default("qa"),
  /**
   * The record this conversation was opened from — "Work this problem with
   * Coach" on a use case. Server-owned trusted context: the Coach is told
   * which record it is, and looks the facts up with `get_use_case` rather
   * than being handed them. Stored once, with the intent, so the link
   * survives a reopen and cannot be re-pointed by a later request.
   */
  useCaseId: uuid("use_case_id").references(() => useCases.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/** Every successful live sorting attempt, including alternatives not chosen in Coach. */
export const meetingGroupRuns = pgTable("meeting_group_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdBy: uuid("created_by").notNull().references(() => users.id, { onDelete: "cascade" }),
  method: text("method").$type<"jev" | "opus">().notNull(),
  attendees: jsonb("attendees").$type<{ id: string; name: string }[]>().notNull(),
  groups: jsonb("groups").$type<{ memberIds: string[]; rationale?: string }[]>().notNull(),
  report: jsonb("report").$type<import("../lib/ai/meeting-breakouts").MeetingReport>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("meeting_group_runs_created_idx").on(t.createdAt)]);

/**
 * What the AI doors proposed and what the human did about it — the app's only
 * record of how well the Coach guesses. Admin-only to read (canViewCoachLearnings).
 *
 * Deliberately aggregate-grade: a row holds the proposed *fields* and the
 * human's correction, never the conversation. Admins learn that the Coach
 * guesses department wrong; they don't get to read anyone's transcript.
 *
 * `chatId` carries no foreign key on purpose. The proposal card renders while
 * the response is still streaming, which is before /api/coach writes the chat
 * row on stream end — a constraint here would lose the first event of every
 * conversation to a race.
 */
export const coachEvents = pgTable(
  "coach_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Correlates the four beats of one proposal. The tool call id for the
     *  wizard, a fresh uuid for the notes door. */
    proposalRef: text("proposal_ref").notNull(),
    chatId: uuid("chat_id"),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: coachEventKindEnum("kind").notNull(),
    /** Which door proposed it — the wizard chat or the notes parser. */
    door: ucSourceEnum("door").notNull(),
    /** Set on accepted / edited_then_saved. Survives the record's deletion as null. */
    useCaseId: uuid("use_case_id").references(() => useCases.id, {
      onDelete: "set null",
    }),
    /** On `proposed`: the proposed UseCaseCreateInput. Otherwise empty. */
    proposed: jsonb("proposed").notNull().default({}),
    /** On `edited_then_saved`: FieldChange[] — what the human corrected. */
    diff: jsonb("diff").notNull().default([]),
    /** On `dismissed`: the human's one line on what was wrong. */
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("coach_events_proposal_idx").on(t.proposalRef),
    index("coach_events_created_idx").on(t.createdAt),
  ],
);

/**
 * What a Discovery conversation concluded, at the moment it concluded it.
 *
 * Append-only, deliberately. When someone returns with what they learned, the
 * new checkpoint sits beside the old one rather than replacing it: the
 * sequence *is* the finding. "We need to define the information requirements"
 * → "75% of it is in Gong, test extraction" → "the rest is promises only sales
 * knows about" is a record of how a team came to understand a problem, and
 * overwriting it to keep one current row would throw that away to save a
 * kilobyte.
 *
 * Not a use case, and not a draft of one. A use case is work being tracked; a
 * checkpoint is what was understood while reasoning about the work, and most
 * checkpoints should never become records. `useCaseId` is nullable for exactly
 * that reason.
 *
 * Personal to the person who made it. There is no admin surface over this
 * table and there should not be one — a half-formed idea someone talked
 * through with the Coach is not program data.
 */
export const discoveryCheckpoints = pgTable(
  "discovery_checkpoints",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** No FK, for the same race coach_events documents: the card can be
     *  clicked before the chat row is written on stream end. */
    chatId: uuid("chat_id"),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** From the chat's own context, never from the model. Survives the
     *  record's deletion as null — the learning outlives the record. */
    useCaseId: uuid("use_case_id").references(() => useCases.id, {
      onDelete: "set null",
    }),
    workingTitle: text("working_title").notNull(),

    statedProblem: text("stated_problem"),
    refinedProblem: text("refined_problem").notNull(),
    baseline: text("baseline"),
    failurePoint: text("failure_point"),

    dominantConstraint: discoveryConstraintEnum("dominant_constraint").notNull(),
    dominantConstraintDetail: text("dominant_constraint_detail").notNull(),

    nextAction: text("next_action").notNull(),
    expectedLearning: text("expected_learning").notNull(),
    whyThisStep: text("why_this_step").notNull(),

    ownerName: text("owner_name"),
    returnCondition: text("return_condition"),
    /** string[] — the questions still open. */
    unresolvedQuestions: jsonb("unresolved_questions").notNull().default([]),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("discovery_checkpoints_user_idx").on(t.userId, t.createdAt),
    index("discovery_checkpoints_chat_idx").on(t.chatId),
    index("discovery_checkpoints_use_case_idx").on(t.useCaseId),
  ],
);

// ---------------------------------------------------------------------------
// Comments & notifications
// ---------------------------------------------------------------------------

/**
 * Public discussion on a use case — visible to anyone who can see the record,
 * writable by every role including viewer (see canComment). Distinct from
 * status-change notes, which move or judge the record; comments do neither.
 * Threads nest to MAX_COMMENT_DEPTH levels (depth 0–5).
 */
export const useCaseComments = pgTable(
  "use_case_comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    useCaseId: uuid("use_case_id")
      .notNull()
      .references(() => useCases.id, { onDelete: "cascade" }),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id),
    /** Null for a top-level comment. */
    parentId: uuid("parent_id").references(
      (): AnyPgColumn => useCaseComments.id,
      {
        onDelete: "cascade",
      },
    ),
    /** 0-based, set server-side to parent.depth + 1; capped at MAX_COMMENT_DEPTH - 1. */
    depth: integer("depth").notNull().default(0),
    /** Markdown, rendered with the same react-markdown + remark-gfm stack as posts. */
    body: text("body").notNull(),
    /** Ids of @-mentioned users — the picker writes these; names are never parsed back out. */
    mentionedUserIds: uuid("mentioned_user_ids").array().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    /** Set on edit; renders as "edited" beside the timestamp. */
    editedAt: timestamp("edited_at", { withTimezone: true }),
    /** Soft delete — a removed comment with replies leaves a placeholder. */
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [index("comment_use_case_idx").on(t.useCaseId)],
);

/**
 * In-app notifications. Email is deliberately deferred: with ~22 users,
 * page-load freshness is enough — there is no queue, no cron, no polling.
 * Rows are written inline by the action that causes them.
 *
 * At most one of commentId / linkId is set, and it says what the row is
 * about: a comment on the record, or a link made to it. A "new_use_case",
 * "ready_to_confirm" or "roi_scored" row has neither — the record itself is
 * the whole news. useCaseId is always the record the recipient lands on.
 *
 * "ready_to_confirm" and "roi_scored" share one row per admin per record:
 * ringing either replaces whatever ROI row is there, and the record leaving
 * that state marks it read — see roiBell in lib/roi-scored, which plans both
 * from readyToConfirmBell in lib/ready-to-confirm and its own scored rule.
 */
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Recipient. */
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: notificationKindEnum("kind").notNull(),
    useCaseId: uuid("use_case_id")
      .notNull()
      .references(() => useCases.id, { onDelete: "cascade" }),
    /** Set for comment/reply/mention. */
    commentId: uuid("comment_id").references(() => useCaseComments.id, {
      onDelete: "cascade",
    }),
    /** Set for "link" — removing the link takes the notification with it. */
    linkId: uuid("link_id").references(() => useCaseLinks.id, {
      onDelete: "cascade",
    }),
    /** Who caused it. Never the recipient. */
    actorId: uuid("actor_id")
      .notNull()
      .references(() => users.id),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("notification_user_idx").on(t.userId, t.readAt)],
);

// ---------------------------------------------------------------------------
// Product feedback — "this broke" and "this is awkward", captured where it
// happened rather than in a Slack thread nobody can find later.
// ---------------------------------------------------------------------------

export const feedback = pgTable(
  "feedback",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Null only if the reporter's account is later removed. */
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    /** What they typed. */
    message: text("message").notNull(),
    /** The page they were on. */
    path: text("path"),
    /** Set when the report came from an error, so it reads as a bug report. */
    errorRef: text("error_ref"),
    errorDetail: text("error_detail"),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("feedback_created_idx").on(t.createdAt)],
);

// ---------------------------------------------------------------------------
// Coach failures — every failed turn, kept. The runtime log has them too,
// for as long as the platform keeps it and for anyone who knows what to
// search for; the first one of these to matter was reported with a screenshot
// and nothing else. A row says who and when without a search, and is written
// whether or not anyone presses Report.
//
// Never the transcript. A row holds who, which chat, how long the history
// was, and the error's own words — enough to diagnose, nothing anyone typed.
// Admin-only to read, on the feedback page.
// ---------------------------------------------------------------------------

export const coachFailures = pgTable(
  "coach_failures",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** The reference the person was shown, and the one in the server log. */
    ref: text("ref").notNull(),
    /** Before the stream opened, the turn itself, or one tool inside it. */
    stage: text("stage").$type<"setup" | "turn" | "tool">().notNull(),
    /** The diagnosis — a CoachErrorKind. Text, so a new kind needs no migration. */
    kind: text("kind").notNull(),
    /** Null for a failure before sign-in resolved, or once the account is gone. */
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    /**
     * Text and no foreign key, on purpose: the id comes from the browser, a
     * first turn fails before its chat row exists, and a log that rejects a
     * row over a malformed id has lost the failure it was there to keep.
     */
    chatId: text("chat_id"),
    intent: text("intent"),
    model: text("model").notNull(),
    /** How long the transcript was. All this table says about it. */
    messageCount: integer("message_count"),
    errorName: text("error_name"),
    errorMessage: text("error_message").notNull(),
    statusCode: integer("status_code"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("coach_failures_created_idx").on(t.createdAt),
    index("coach_failures_ref_idx").on(t.ref),
  ],
);
