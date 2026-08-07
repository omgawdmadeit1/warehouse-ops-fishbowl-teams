import type { WidgetId, WidgetCategory } from "@/lib/widgets/catalog";
import { WIDGET_BY_ID } from "@/lib/widgets/catalog";
import type { ExceptionKind } from "@/lib/widgets/exceptions";

/** Who owns a step in the escalation chain */
export type EscalationRole =
  | "floor-lead"
  | "inventory-control"
  | "purchasing"
  | "customer-service"
  | "credit"
  | "quality"
  | "production"
  | "it-fishbowl"
  | "controller";

export type EscalationSeverity = "S1" | "S2" | "S3" | "S4";

export type EscalationStatus =
  | "open"
  | "awaiting-approval"
  | "in-progress"
  | "overridden"
  | "resolved"
  | "cancelled"
  | "sla-breached";

export type NotifyChannel = "teams" | "radio" | "phone" | "desk";

export type WorkflowStepDef = {
  id: string;
  title: string;
  ownerRole: EscalationRole;
  instruction: string;
  /** Target minutes on this step before SLA warning */
  slaMinutes: number;
};

/** Designed escalation workflow template */
export type EscalationWorkflowDef = {
  id: string;
  name: string;
  summary: string;
  /** Exception kinds this workflow serves */
  kinds: ExceptionKind[];
  /** Optional Fishbowl categories this fits */
  categories?: WidgetCategory[];
  severityDefault: EscalationSeverity;
  primaryRole: EscalationRole;
  backupRole: EscalationRole;
  channel: NotifyChannel;
  /** Ordered steps — operator advances or jumps on approval */
  steps: WorkflowStepDef[];
  /** Hard stop — do not continue the happy-path transaction */
  stopRule: string;
  /** When a documented override is allowed */
  overrideRule: string;
  /** What “resolved” means */
  doneWhen: string;
};

export const ROLE_LABEL: Record<EscalationRole, string> = {
  "floor-lead": "Floor lead",
  "inventory-control": "Inventory control",
  purchasing: "Purchasing",
  "customer-service": "Customer service",
  credit: "Credit",
  quality: "Quality",
  production: "Production",
  "it-fishbowl": "IT / Fishbowl admin",
  controller: "Controller",
};

export const SEVERITY_META: Record<
  EscalationSeverity,
  { label: string; slaMinutes: number; tone: "danger" | "warning" | "default" | "muted" }
> = {
  S1: { label: "S1 · Ship-critical", slaMinutes: 15, tone: "danger" },
  S2: { label: "S2 · Same shift", slaMinutes: 60, tone: "warning" },
  S3: { label: "S3 · 24 hours", slaMinutes: 24 * 60, tone: "default" },
  S4: { label: "S4 · Planning", slaMinutes: 3 * 24 * 60, tone: "muted" },
};

export const STATUS_LABEL: Record<EscalationStatus, string> = {
  open: "Open",
  "awaiting-approval": "Awaiting approval",
  "in-progress": "In progress",
  overridden: "Override granted",
  resolved: "Resolved",
  cancelled: "Cancelled",
  "sla-breached": "SLA breached",
};

/**
 * Standard exception escalation workflows.
 * These are the designed routes — not just free-text “call someone”.
 */
export const ESCALATION_WORKFLOWS: EscalationWorkflowDef[] = [
  {
    id: "inventory-truth",
    name: "Inventory truth break",
    summary:
      "Qty, bin, or part identity is wrong or missing — freeze transactions until system matches physical.",
    kinds: ["missing-data", "wrong-input"],
    categories: ["Inventory", "Warehouse", "Sales", "Operations"],
    severityDefault: "S2",
    primaryRole: "inventory-control",
    backupRole: "floor-lead",
    channel: "teams",
    stopRule: "Do not clear shorts, force-pick, ship, or adjust “to make the order work.”",
    overrideRule:
      "Floor lead may authorize temporary hold of one SO only after dual count; permanent adjust needs inventory control.",
    doneWhen: "Count posted or transfer corrected; open picks re-validated.",
    steps: [
      {
        id: "freeze",
        title: "Freeze the transaction",
        ownerRole: "floor-lead",
        instruction:
          "Stop pick/pack/ship/adjust on the affected part or SO. Label physical product if moved.",
        slaMinutes: 5,
      },
      {
        id: "evidence",
        title: "Capture evidence",
        ownerRole: "floor-lead",
        instruction: "Photo bin + part # + system screenshot. Note last known good qty and time.",
        slaMinutes: 15,
      },
      {
        id: "verify",
        title: "Inventory control verify",
        ownerRole: "inventory-control",
        instruction:
          "Second count or location audit. Decide cycle count vs adjust vs transfer reverse.",
        slaMinutes: 45,
      },
      {
        id: "post",
        title: "Post correction",
        ownerRole: "inventory-control",
        instruction: "Post with reason code. Re-check short picks waiting on this part.",
        slaMinutes: 30,
      },
      {
        id: "release",
        title: "Release floor work",
        ownerRole: "floor-lead",
        instruction: "Re-issue pick or notify CS if customer date slipped.",
        slaMinutes: 15,
      },
    ],
  },
  {
    id: "credit-cs-approval",
    name: "Credit / CS approval gate",
    summary: "Hold, partial ship, price, or customer commit change — floor cannot self-clear.",
    kinds: ["approval-needed"],
    categories: ["Sales", "Warehouse", "Operations"],
    severityDefault: "S1",
    primaryRole: "customer-service",
    backupRole: "credit",
    channel: "teams",
    stopRule: "Do not issue, ship, or promise dates until CS/credit replies in writing.",
    overrideRule:
      "Only credit/CS can release hold or authorize short ship; chat “just ship it” is not enough.",
    doneWhen: "Written approval logged and SO/ship fields updated.",
    steps: [
      {
        id: "package",
        title: "Package the ask",
        ownerRole: "floor-lead",
        instruction:
          "SO#, customer, $ impact, requested action (partial, hold release, expedite, substitute).",
        slaMinutes: 10,
      },
      {
        id: "route-cs",
        title: "Route to CS / credit",
        ownerRole: "customer-service",
        instruction: "Acknowledge in Teams. Credit if hold/limit; CS if customer commitment.",
        slaMinutes: 15,
      },
      {
        id: "decision",
        title: "Decision recorded",
        ownerRole: "customer-service",
        instruction: "Approve, deny, or alternate (backorder date). Paste decision on escalation.",
        slaMinutes: 30,
      },
      {
        id: "execute",
        title: "Execute in Fishbowl",
        ownerRole: "floor-lead",
        instruction: "Only the approved action. Attach approval note to SO if required.",
        slaMinutes: 20,
      },
    ],
  },
  {
    id: "purchasing-expedite",
    name: "Purchasing expedite / PO variance",
    summary: "Shortage needs buy, dock variance, or vendor ETA change.",
    kinds: ["approval-needed", "missing-data", "next"],
    categories: ["Purchasing", "Inventory", "Operations"],
    severityDefault: "S2",
    primaryRole: "purchasing",
    backupRole: "floor-lead",
    channel: "teams",
    stopRule: "Do not over-receive or invent ETA. Do not create PO over buyer limit alone.",
    overrideRule:
      "Purchasing manager approves expedite fees / non-preferred vendor / over-receipt.",
    doneWhen: "PO issued or variance dispositioned; floor has ETA or stock path.",
    steps: [
      {
        id: "demand",
        title: "Confirm true demand",
        ownerRole: "floor-lead",
        instruction: "List short SO#s and qty. Confirm not a wrong-bin ghost shortage.",
        slaMinutes: 20,
      },
      {
        id: "buyer",
        title: "Buyer action",
        ownerRole: "purchasing",
        instruction: "Expedite open PO, create PO, or approve dock variance with vendor contact.",
        slaMinutes: 60,
      },
      {
        id: "communicate",
        title: "Feed floor + CS",
        ownerRole: "purchasing",
        instruction: "Publish ETA. CS updates customer if ship date moves.",
        slaMinutes: 30,
      },
      {
        id: "receive-plan",
        title: "Dock plan",
        ownerRole: "floor-lead",
        instruction: "Stage receiving / protect allocations when freight lands.",
        slaMinutes: 30,
      },
    ],
  },
  {
    id: "system-outage",
    name: "System / integration outage",
    summary: "Fishbowl, scanner, or Teams down mid-transaction — protect inventory truth.",
    kinds: ["system-outage"],
    categories: ["System", "Operations", "Warehouse", "Inventory"],
    severityDefault: "S1",
    primaryRole: "it-fishbowl",
    backupRole: "floor-lead",
    channel: "phone",
    stopRule:
      "Stop posting inventory. No bulk fixes. No “we’ll enter it later” put-away as available.",
    overrideRule:
      "Floor lead may authorize paper quarantine only; IT must restore before mass post-back.",
    doneWhen: "System healthy; parked transactions posted in order with audit.",
    steps: [
      {
        id: "halt-writes",
        title: "Halt system writes",
        ownerRole: "floor-lead",
        instruction: "Announce outage on floor. Park carts/pallets labeled with order/PO.",
        slaMinutes: 5,
      },
      {
        id: "page-it",
        title: "Page IT / Fishbowl admin",
        ownerRole: "it-fishbowl",
        instruction: "Open incident. Capture error, time, last successful sync, connection ID.",
        slaMinutes: 10,
      },
      {
        id: "paper-mode",
        title: "Controlled paper mode",
        ownerRole: "floor-lead",
        instruction: "Only ship-critical moves with dual sign-off and photos. No free adjustments.",
        slaMinutes: 30,
      },
      {
        id: "recover",
        title: "Recover & reconcile",
        ownerRole: "it-fishbowl",
        instruction:
          "Restore API/session. Post parked docs in sequence. Spot-check high-value parts.",
        slaMinutes: 60,
      },
    ],
  },
  {
    id: "quality-rma",
    name: "Quality / RMA disposition",
    summary: "Damage, scrap, returns — product must not re-enter sellable stock without path.",
    kinds: ["approval-needed", "wrong-input", "missing-data"],
    categories: ["Sales", "Manufacturing", "Inventory", "Warehouse"],
    severityDefault: "S2",
    primaryRole: "quality",
    backupRole: "customer-service",
    channel: "teams",
    stopRule: "Do not restock sellable or scrap without disposition.",
    overrideRule: "Quality + CS jointly approve credit vs restock vs scrap.",
    doneWhen: "Disposition posted; inventory and credit paths match.",
    steps: [
      {
        id: "quarantine",
        title: "Quarantine product",
        ownerRole: "floor-lead",
        instruction: "Move to QA hold bin. Photo damage/labels. Link RMA/SO.",
        slaMinutes: 15,
      },
      {
        id: "disposition",
        title: "QA disposition",
        ownerRole: "quality",
        instruction: "Restock, rework, scrap, or return-to-vendor. Record reason.",
        slaMinutes: 60,
      },
      {
        id: "commercial",
        title: "Commercial close",
        ownerRole: "customer-service",
        instruction: "Credit memo / replacement SO as approved.",
        slaMinutes: 45,
      },
      {
        id: "inventory-post",
        title: "Inventory post",
        ownerRole: "inventory-control",
        instruction: "Post RMA/adjust with matching reason codes.",
        slaMinutes: 30,
      },
    ],
  },
  {
    id: "production-hot-job",
    name: "Production hot job / BOM break",
    summary: "WO revision, component short, or sequence jump on the floor.",
    kinds: ["approval-needed", "missing-data", "wrong-input"],
    categories: ["Manufacturing"],
    severityDefault: "S2",
    primaryRole: "production",
    backupRole: "inventory-control",
    channel: "teams",
    stopRule: "Do not build wrong revision or issue components without BOM.",
    overrideRule: "Production manager for sequence break; eng for BOM deviation.",
    doneWhen: "WO corrected or deviation approved; components issued cleanly.",
    steps: [
      {
        id: "stop-build",
        title: "Stop build",
        ownerRole: "production",
        instruction: "Park WIP. Confirm revision on traveler vs system.",
        slaMinutes: 10,
      },
      {
        id: "plan",
        title: "Planner / eng path",
        ownerRole: "production",
        instruction: "Fix WO/BOM or approve temporary substitute with ECO note.",
        slaMinutes: 45,
      },
      {
        id: "components",
        title: "Component check",
        ownerRole: "inventory-control",
        instruction: "Issue only approved components; buy short parts if needed.",
        slaMinutes: 40,
      },
      {
        id: "resume",
        title: "Resume manufacture",
        ownerRole: "production",
        instruction: "Release/start with clean yield capture.",
        slaMinutes: 20,
      },
    ],
  },
  {
    id: "floor-override",
    name: "Documented floor override",
    summary: "Rare path when policy allows override after stop — always dual control.",
    kinds: ["approval-needed", "wrong-input", "next"],
    categories: ["Operations", "Warehouse", "Sales"],
    severityDefault: "S1",
    primaryRole: "floor-lead",
    backupRole: "controller",
    channel: "desk",
    stopRule: "Override is never silent — ticket must exist before the click.",
    overrideRule: "Two-person rule: requester + floor lead (or controller if $ over threshold).",
    doneWhen: "Override executed once; audit note stored; follow-up task assigned.",
    steps: [
      {
        id: "justify",
        title: "Justify override",
        ownerRole: "floor-lead",
        instruction: "State policy exception, customer impact, and why no standard path works.",
        slaMinutes: 10,
      },
      {
        id: "dual",
        title: "Dual control",
        ownerRole: "floor-lead",
        instruction: "Second authorized person countersigns on this ticket.",
        slaMinutes: 15,
      },
      {
        id: "execute-once",
        title: "Execute once",
        ownerRole: "floor-lead",
        instruction: "Single transaction only. No bulk. Capture before/after.",
        slaMinutes: 15,
      },
      {
        id: "follow-up",
        title: "Follow-up root cause",
        ownerRole: "inventory-control",
        instruction: "Open inventory-truth or process fix so override is not repeated.",
        slaMinutes: 120,
      },
    ],
  },
];

export const WORKFLOW_BY_ID: Record<string, EscalationWorkflowDef> = Object.fromEntries(
  ESCALATION_WORKFLOWS.map((w) => [w.id, w]),
);

export type RouteInput = {
  widgetId: WidgetId;
  kind: ExceptionKind;
  /** Optional free-text hint for severity bump */
  rush?: boolean;
};

/**
 * Pick the best designed workflow for a widget + exception kind.
 */
export function routeEscalation(input: RouteInput): EscalationWorkflowDef {
  const def = WIDGET_BY_ID[input.widgetId];
  const category = def?.category;
  const kind = input.kind;

  // Hard routes first
  if (kind === "system-outage") {
    return WORKFLOW_BY_ID["system-outage"]!;
  }
  if (
    input.widgetId === "rma" ||
    input.widgetId === "stock-loss-chart" ||
    (kind === "approval-needed" && category === "Manufacturing" && input.widgetId === "bom")
  ) {
    if (category === "Manufacturing" && input.widgetId !== "rma") {
      return WORKFLOW_BY_ID["production-hot-job"]!;
    }
  }
  if (category === "Manufacturing") {
    const mfg = ESCALATION_WORKFLOWS.find(
      (w) => w.id === "production-hot-job" && (w.kinds.includes(kind) || kind === "next"),
    );
    if (mfg && (kind === "approval-needed" || kind === "missing-data" || kind === "wrong-input")) {
      return mfg;
    }
  }
  if (
    kind === "approval-needed" &&
    (category === "Sales" ||
      input.widgetId === "ready-to-ship" ||
      input.widgetId === "shipping-queue" ||
      input.widgetId === "open-sales" ||
      input.widgetId === "customers")
  ) {
    return WORKFLOW_BY_ID["credit-cs-approval"]!;
  }
  if (
    category === "Purchasing" ||
    input.widgetId === "critical-stock" ||
    input.widgetId === "create-po"
  ) {
    return WORKFLOW_BY_ID["purchasing-expedite"]!;
  }
  if (
    kind === "missing-data" ||
    kind === "wrong-input" ||
    input.widgetId === "adjust-inventory" ||
    input.widgetId === "cycle-count" ||
    input.widgetId === "transfers" ||
    input.widgetId === "inventory-browser" ||
    input.widgetId === "short-picks"
  ) {
    return WORKFLOW_BY_ID["inventory-truth"]!;
  }
  if (kind === "approval-needed") {
    return WORKFLOW_BY_ID["credit-cs-approval"]!;
  }
  if (kind === "next") {
    return WORKFLOW_BY_ID["floor-override"]!;
  }
  // quality fallback for rma
  if (input.widgetId === "rma") {
    return WORKFLOW_BY_ID["quality-rma"]!;
  }
  return WORKFLOW_BY_ID["inventory-truth"]!;
}

export function severityFor(
  workflow: EscalationWorkflowDef,
  opts?: { rush?: boolean; kind?: ExceptionKind },
): EscalationSeverity {
  if (opts?.kind === "system-outage") return "S1";
  if (opts?.rush) return "S1";
  if (opts?.kind === "approval-needed" && workflow.severityDefault === "S2") {
    return "S1";
  }
  return workflow.severityDefault;
}

export function channelLabel(c: NotifyChannel): string {
  switch (c) {
    case "teams":
      return "Microsoft Teams";
    case "radio":
      return "Floor radio";
    case "phone":
      return "Phone / on-call";
    case "desk":
      return "Escalation desk";
  }
}
