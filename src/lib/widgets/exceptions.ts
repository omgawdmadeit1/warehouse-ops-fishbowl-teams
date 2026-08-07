import type { WidgetId } from "@/lib/widgets/catalog";

/** Operator decision when an exception hits this widget's workflow. */
export type ExceptionAction = "stop" | "escalate" | "override" | "retry" | "continue";

export type ExceptionKind =
  "missing-data" | "wrong-input" | "approval-needed" | "system-outage" | "next";

export type ExceptionPath = {
  kind: ExceptionKind;
  /** Short label for the path */
  label: string;
  /** When this path applies (symptom) */
  when: string;
  /** Decision the operator should make */
  action: ExceptionAction;
  /** Concrete next step */
  doNext: string;
};

export type WidgetExceptionPlaybook = {
  widgetId: WidgetId;
  /** One-line coaching for this Fishbowl function */
  coaching: string;
  paths: ExceptionPath[];
};

const L: Record<ExceptionKind, { label: string; defaultAction: ExceptionAction }> = {
  "missing-data": { label: "Missing data", defaultAction: "stop" },
  "wrong-input": { label: "Wrong input", defaultAction: "stop" },
  "approval-needed": { label: "Approval needed", defaultAction: "escalate" },
  "system-outage": { label: "System outage", defaultAction: "retry" },
  next: { label: "What to do next", defaultAction: "continue" },
};

function playbook(
  widgetId: WidgetId,
  coaching: string,
  specs: Record<ExceptionKind, { when: string; doNext: string; action?: ExceptionAction }>,
): WidgetExceptionPlaybook {
  const order: ExceptionKind[] = [
    "missing-data",
    "wrong-input",
    "approval-needed",
    "system-outage",
    "next",
  ];
  return {
    widgetId,
    coaching,
    paths: order.map((kind) => ({
      kind,
      label: L[kind].label,
      when: specs[kind].when,
      action: specs[kind].action ?? L[kind].defaultAction,
      doNext: specs[kind].doNext,
    })),
  };
}

/** Shared Fishbowl connectivity outage language */
const OUTAGE_FB = {
  when: "Fishbowl API timeout, 503, or login session expired mid-action",
  doNext:
    "Stop writing inventory. Note last good qty on paper/Teams. Reconnect under Connections → retry once → if still down, escalate to IT / Fishbowl admin.",
  action: "retry" as ExceptionAction,
};

const OUTAGE_TEAMS = {
  when: "Microsoft Graph / Teams sign-in fails or chat list empty after auth",
  doNext:
    "Use radio/phone for floor escalations. Fix Azure app + reconnect under Connections. Do not invent “sent” messages.",
  action: "retry" as ExceptionAction,
};

/**
 * Exception paths for every Fishbowl function widget.
 * Teaches when to stop, escalate, or override — not only which button to press.
 */
export const WIDGET_EXCEPTIONS: Record<WidgetId, WidgetExceptionPlaybook> = {
  pulse: playbook("pulse", "Pulse is a signal board — never post inventory from counts alone.", {
    "missing-data": {
      when: "A metric shows 0/— while floor knows work is open",
      doNext:
        "Stop trusting the tile. Open the source widget (blockers, shorts, dock). Confirm data source (Demo vs Fishbowl live).",
    },
    "wrong-input": {
      when: "Filters or role preset hide the real blocker volume",
      doNext:
        "Reset board filters / status chips. Compare to raw Sales/PO lists before briefing leadership.",
    },
    "approval-needed": {
      when: "Pulse implies overtime, expedite freight, or customer delay",
      doNext:
        "Escalate to floor lead / CS with order numbers. Do not promise ship dates from a KPI tile.",
      action: "escalate",
    },
    "system-outage": OUTAGE_FB,
    next: {
      when: "After reading pulse each shift start",
      doNext: "Work blocked → at-risk → short picks → dock receiving. Open Today's blockers next.",
      action: "continue",
    },
  }),

  blockers: playbook("blockers", "Every blocker needs an owner. No owner = not started.", {
    "missing-data": {
      when: "Owner, location, or root cause blank on a blocked order",
      doNext:
        "Stop the one-click fix. Assign owner in Teams / board, confirm bin qty in Inventory, then re-open the fix.",
    },
    "wrong-input": {
      when: "Wrong SO selected or fix would clear a still-short line",
      doNext:
        "Do not clear short. Recount bin, fix allocation, or re-pick from alternate location first.",
      action: "stop",
    },
    "approval-needed": {
      when: "Customer commit change, partial ship, or cost > policy",
      doNext:
        "Escalate to CS / supervisor with SO# and dollar impact. Wait for written OK before override ship.",
      action: "escalate",
    },
    "system-outage": OUTAGE_FB,
    next: {
      when: "After triaging severity",
      doNext:
        "Blocked first → fix or escalate → re-check pulse. If fix fails twice, stop and escalate with screenshot.",
      action: "continue",
    },
  }),

  "quick-fix": playbook(
    "quick-fix",
    "Bulk fixes write many records — verify scope before you fire.",
    {
      "missing-data": {
        when: "Batch count is 0 or target list not loaded",
        doNext: "Stop. Refresh / resync Fishbowl. Confirm Demo vs live. Re-open the source queue.",
      },
      "wrong-input": {
        when: "Bulk action would hit rush + normal orders mixed, or wrong warehouse",
        doNext:
          "Cancel the bulk. Filter to one warehouse / severity. Run single-row fixes when unsure.",
        action: "stop",
      },
      "approval-needed": {
        when: "Action adjusts inventory, voids picks, or stages high-value freight",
        doNext: "Get floor lead OK for inventory-impacting bulk. Log reason in Teams channel.",
        action: "escalate",
      },
      "system-outage": {
        when: "Batch partially applied then API failed",
        doNext:
          "Stop retries. Export what succeeded. Recount affected parts. Escalate to Fishbowl admin — do not re-run full batch.",
        action: "stop",
      },
      next: {
        when: "After a successful bulk",
        doNext: "Spot-check 2–3 orders/parts in source lists. Update owners on remaining blockers.",
        action: "continue",
      },
    },
  ),

  "ops-ai": playbook("ops-ai", "AI suggests — it does not post inventory or release freight.", {
    "missing-data": {
      when: "Assistant answers without order/part numbers",
      doNext:
        "Stop acting on the answer. Re-ask with SO# / Part# / warehouse. Cross-check in the list widget.",
    },
    "wrong-input": {
      when: "Prompt mixes warehouses or pastes the wrong customer",
      doNext:
        "Discard the thread. Start a new question with one entity. Never paste secrets/passwords.",
      action: "stop",
    },
    "approval-needed": {
      when: "AI recommends override, discount, or inventory write-off",
      doNext:
        "Treat as draft only. Escalate to lead with the SO/Part and the AI wording. Human posts the transaction.",
      action: "escalate",
    },
    "system-outage": {
      when: "Model/API unavailable or returns empty",
      doNext: "Use blockers + inventory browser manually. Retry later — do not invent quantities.",
      action: "retry",
    },
    next: {
      when: "After a useful answer",
      doNext: "Open the cited widget, verify live data, then run the human fix path.",
      action: "continue",
    },
  }),

  "short-picks": playbook(
    "short-picks",
    "Short means do not pick-air. Find stock or replan the SO.",
    {
      "missing-data": {
        when: "Short flag without part, bin, or available qty",
        doNext:
          "Stop picking. Look up part in Inventory browser. Confirm alternate bins before any override.",
      },
      "wrong-input": {
        when: "Cleared short while physical bin still empty",
        doNext:
          "Undo mentally — re-short the line. Cycle count the bin. Never ship short without CS approval.",
        action: "stop",
      },
      "approval-needed": {
        when: "Partial ship, substitute part, or backorder beyond policy",
        doNext: "Escalate to CS / purchasing with customer commit date.",
        action: "escalate",
      },
      "system-outage": OUTAGE_FB,
      next: {
        when: "Stock found or PO ETA known",
        doNext:
          "Allocate → re-issue pick → notify owner. If no ETA today, escalate customer impact.",
        action: "continue",
      },
    },
  ),

  "open-sales": playbook(
    "open-sales",
    "Status drives warehouse work — wrong status = wrong floor action.",
    {
      "missing-data": {
        when: "SO missing customer, lines, or ship-to",
        doNext: "Stop issue/pick. Send back to sales entry. Do not invent ship-to.",
      },
      "wrong-input": {
        when: "Issued the wrong SO or wrong warehouse",
        doNext: "Stop further picks. Void/reopen only with supervisor path. Document in Teams.",
        action: "stop",
      },
      "approval-needed": {
        when: "Credit hold, price override, or ship-incomplete",
        doNext: "Escalate to credit/CS. Do not override holds from the floor.",
        action: "escalate",
      },
      "system-outage": OUTAGE_FB,
      next: {
        when: "SO is complete and clean",
        doNext: "Issue → pick → pack → ship. Watch short flags before issue.",
        action: "continue",
      },
    },
  ),

  "issue-orders": playbook(
    "issue-orders",
    "Issue commits inventory allocation — reverse carefully.",
    {
      "missing-data": {
        when: "Lines without inventory location or UOM",
        doNext: "Stop issue. Fix part locations / UOM in Inventory first.",
      },
      "wrong-input": {
        when: "Issuing Enter SO that is credit-held or already issued",
        doNext: "Stop. Refresh list. Never double-issue.",
        action: "stop",
      },
      "approval-needed": {
        when: "Rush issue jumps the queue or splits a multi-warehouse order",
        doNext: "Floor lead approval required before queue-jumping.",
        action: "escalate",
      },
      "system-outage": OUTAGE_FB,
      next: {
        when: "Issue succeeds",
        doNext: "Print/push pick tickets. Confirm short flags didn't appear.",
        action: "continue",
      },
    },
  ),

  "active-picks": playbook(
    "active-picks",
    "Pick what the system allocated — exceptions go back to inventory truth.",
    {
      "missing-data": {
        when: "Ticket has no bin / qty / lot-serial when required",
        doNext: "Stop pick. Get corrected ticket. Do not guess bins.",
      },
      "wrong-input": {
        when: "Scanned wrong part/lot or over-picked",
        doNext: "Stop. Return mispick to bin. Recount. Correct pick line before pack.",
        action: "stop",
      },
      "approval-needed": {
        when: "Forced pick from non-allocated bin or short ship",
        doNext: "Lead override only after inventory check + CS if customer impact.",
        action: "escalate",
      },
      "system-outage": {
        when: "Scanner / Fishbowl pick post fails mid-cart",
        doNext:
          "Park cart, label order, paper-note qty. Do not mix with next order. Retry when online.",
        action: "stop",
      },
      next: {
        when: "Pick complete and clean",
        doNext: "Stage to pack. Flag shorts immediately — don't bury them.",
        action: "continue",
      },
    },
  ),

  "ready-to-ship": playbook(
    "ready-to-ship",
    "Packed ≠ shipped. Confirm pack list vs carton before BOL.",
    {
      "missing-data": {
        when: "Missing carrier, weight, or ship-to on packed SO",
        doNext: "Stop label. Complete shipping fields. Call CS if address incomplete.",
      },
      "wrong-input": {
        when: "Wrong carrier service or ship-to mismatch vs SO",
        doNext: "Void label draft. Correct master data. Never “close enough” freight.",
        action: "stop",
      },
      "approval-needed": {
        when: "Expedite upgrade, Saturday delivery, or partial carton",
        doNext: "CS / sales approval for cost & customer expectation.",
        action: "escalate",
      },
      "system-outage": OUTAGE_FB,
      next: {
        when: "Docs and cartons match",
        doNext: "Ship in Fishbowl → hand to carrier → update customer if rush.",
        action: "continue",
      },
    },
  ),

  "shipping-queue": playbook(
    "shipping-queue",
    "Queue order protects SLA — jumping needs a reason.",
    {
      "missing-data": {
        when: "Packed order missing carton count or hazmat flags",
        doNext: "Pull from queue until pack station completes data.",
      },
      "wrong-input": {
        when: "Shipped wrong SO from multi-order stage",
        doNext: "Stop further docks. Quarantine cartons. Escalate lead immediately for recovery.",
        action: "stop",
      },
      "approval-needed": {
        when: "Hold for payment or export docs incomplete",
        doNext: "Do not ship. Escalate to CS / compliance.",
        action: "escalate",
      },
      "system-outage": OUTAGE_FB,
      next: {
        when: "Carrier cut-off approaching",
        doNext: "Ship confirmed packs first. Park incomplete. Brief lead on misses.",
        action: "continue",
      },
    },
  ),

  "open-pos": playbook("open-pos", "PO dates drive dock planning — bad ETAs cascade shorts.", {
    "missing-data": {
      when: "PO without vendor, lines, or expected date",
      doNext: "Stop receiving planning. Send to purchasing to complete PO.",
    },
    "wrong-input": {
      when: "Wrong vendor / UOM / warehouse on PO",
      doNext: "Do not receive against it. Purchasing corrects PO first.",
      action: "stop",
    },
    "approval-needed": {
      when: "Price variance, expedite fee, or over-receipt",
      doNext: "Purchasing / controller approval before accepting variance.",
      action: "escalate",
    },
    "system-outage": OUTAGE_FB,
    next: {
      when: "PO due today / overdue",
      doNext: "Open Receiving queue. Prep bins. Alert vendors if ETA slipped.",
      action: "continue",
    },
  }),

  "receiving-queue": playbook(
    "receiving-queue",
    "Receive what arrived — not what the PO wished for.",
    {
      "missing-data": {
        when: "ASN/packing slip missing or PO# unknown on dock",
        doNext: "Stage as unidentified. Photo packing slip. Purchasing identifies before post.",
        action: "stop",
      },
      "wrong-input": {
        when: "Qty/part mismatch vs PO or damaged cartons",
        doNext: "Receive only good matching qty. Log variance/damage. Do not force full receipt.",
        action: "stop",
      },
      "approval-needed": {
        when: "Over-receipt, early receipt, or substitute SKU",
        doNext: "Purchasing approval required before posting extra/sub.",
        action: "escalate",
      },
      "system-outage": {
        when: "Cannot post receive; truck waiting",
        doNext:
          "Paper/photo count, quarantine pallets labeled PO#. Post when online. Do not put-away unposted.",
        action: "stop",
      },
      next: {
        when: "Clean receipt posted",
        doNext: "Put-away to correct bins → clear short picks waiting on these parts.",
        action: "continue",
      },
    },
  ),

  "create-po": playbook(
    "create-po",
    "Creating a PO spends money — critical stock is a signal, not a blank check.",
    {
      "missing-data": {
        when: "No preferred vendor, cost, or min/mult order qty",
        doNext: "Stop draft. Complete vendor + cost in purchasing master data first.",
      },
      "wrong-input": {
        when: "Wrong part UOM or warehouse on draft PO",
        doNext: "Delete draft. Rebuild with correct UOM/warehouse.",
        action: "stop",
      },
      "approval-needed": {
        when: "PO total over buyer limit or non-preferred vendor",
        doNext: "Route to purchasing manager for approval before send.",
        action: "escalate",
      },
      "system-outage": OUTAGE_FB,
      next: {
        when: "Draft is complete and within limits",
        doNext: "Issue PO to vendor → confirm ETA → watch Receiving queue.",
        action: "continue",
      },
    },
  ),

  vendors: playbook(
    "vendors",
    "Vendor cards drive PO decisions — stale contacts create dock chaos.",
    {
      "missing-data": {
        when: "Vendor missing terms, lead time, or contact",
        doNext: "Stop expedite calls. Purchasing updates vendor record first.",
      },
      "wrong-input": {
        when: "PO assigned to wrong vendor entity",
        doNext: "Cancel/reassign with purchasing. Do not receive under wrong vendor.",
        action: "stop",
      },
      "approval-needed": {
        when: "New vendor or payment term change",
        doNext: "Finance / purchasing approval before first PO.",
        action: "escalate",
      },
      "system-outage": OUTAGE_FB,
      next: {
        when: "Open PO count high for one vendor",
        doNext: "Prioritize that vendor’s receiving and ETA chase.",
        action: "continue",
      },
    },
  ),

  customers: playbook("customers", "Customer value is context — credit and ship rules still win.", {
    "missing-data": {
      when: "Customer missing ship-to / tax / credit status",
      doNext: "Stop shipping. CS completes customer record.",
    },
    "wrong-input": {
      when: "SO under wrong customer account",
      doNext: "Stop fulfillment. CS corrects ownership before pick.",
      action: "stop",
    },
    "approval-needed": {
      when: "Over credit limit or custom pricing",
      doNext: "Credit/CS approval before issue.",
      action: "escalate",
    },
    "system-outage": OUTAGE_FB,
    next: {
      when: "High open value + blockers",
      doNext: "Prioritize that customer’s shorts and packs; loop CS early.",
      action: "continue",
    },
  }),

  "critical-stock": playbook(
    "critical-stock",
    "Critical is a planning alert — adjust qty only with a reason code.",
    {
      "missing-data": {
        when: "Safety stock or reorder point blank",
        doNext: "Stop auto-PO assumptions. Inventory control sets min/max first.",
      },
      "wrong-input": {
        when: "Part marked critical due to wrong unit or phantom demand",
        doNext: "Validate real demand & UOM. Do not over-order on bad signals.",
        action: "stop",
      },
      "approval-needed": {
        when: "Emergency buy above buyer limit",
        doNext: "Purchasing manager approval; document customer risk.",
        action: "escalate",
      },
      "system-outage": OUTAGE_FB,
      next: {
        when: "True shortage confirmed",
        doNext: "Create/expedite PO → protect open SO allocations → notify CS.",
        action: "continue",
      },
    },
  ),

  "inventory-browser": playbook(
    "inventory-browser",
    "Browser is the source of truth before any override.",
    {
      "missing-data": {
        when: "Part exists on SO but not in inventory list",
        doNext: "Stop pick/adjust. Confirm part number, active flag, and warehouse filter.",
      },
      "wrong-input": {
        when: "Looking at wrong warehouse / tracking flag",
        doNext: "Change warehouse context. Re-check qty before telling the floor.",
        action: "stop",
      },
      "approval-needed": {
        when: "Need negative qty, force allocation, or deactivate part",
        doNext: "Inventory control / controller approval.",
        action: "escalate",
      },
      "system-outage": OUTAGE_FB,
      next: {
        when: "Qty mismatch vs physical",
        doNext: "Launch cycle count — do not silent-adjust from the browser alone.",
        action: "continue",
      },
    },
  ),

  "part-search": playbook(
    "part-search",
    "Wrong part number is the most expensive warehouse error.",
    {
      "missing-data": {
        when: "Search returns nothing for a known part",
        doNext:
          "Check spelling, inactive parts, warehouse filter. Escalate to inventory if still missing.",
      },
      "wrong-input": {
        when: "Similar SKU selected (lookalike number)",
        doNext: "Stop. Verify description + UOM + image/spec before using in SO/PO/pick.",
        action: "stop",
      },
      "approval-needed": {
        when: "Substitute part for customer order",
        doNext: "CS approval required for any substitute.",
        action: "escalate",
      },
      "system-outage": OUTAGE_FB,
      next: {
        when: "Correct part found",
        doNext: "Open inventory qty/locations → decide pick, transfer, or buy.",
        action: "continue",
      },
    },
  ),

  "adjust-inventory": playbook(
    "adjust-inventory",
    "Adjustments hit COGS/value — reason codes are mandatory.",
    {
      "missing-data": {
        when: "No count sheet, reason, or location for adjust",
        doNext: "Stop. Print/photo evidence. Never adjust “to make the order work.”",
        action: "stop",
      },
      "wrong-input": {
        when: "Wrong sign, UOM, or part on adjustment",
        doNext: "Do not post. Rebuild adjust with second-person check if high value.",
        action: "stop",
      },
      "approval-needed": {
        when: "Variance over policy $ or controlled item",
        doNext: "Inventory control / controller sign-off before post.",
        action: "escalate",
      },
      "system-outage": {
        when: "Adjust API fails after physical move",
        doNext:
          "Leave product quarantined labeled. Do not put-away as system-good. Retry/post when online with audit.",
        action: "stop",
      },
      next: {
        when: "Approved and posted",
        doNext: "Recount bin. Update any open shorts. File reason code.",
        action: "continue",
      },
    },
  ),

  "cycle-count": playbook(
    "cycle-count",
    "Count freezes movement in that bin — coordinate the aisle.",
    {
      "missing-data": {
        when: "Count list missing bin or ABC class",
        doNext: "Stop. Regenerate count sheet for full bin path.",
      },
      "wrong-input": {
        when: "Counted wrong bin or mixed lots",
        doNext: "Void count entry. Re-count with lead. Do not post variance yet.",
        action: "stop",
      },
      "approval-needed": {
        when: "Variance over threshold",
        doNext: "Second count + inventory control approval before adjust.",
        action: "escalate",
      },
      "system-outage": {
        when: "Cannot post counts",
        doNext: "Keep paper counts signed/time-stamped. Resume posts in order when online.",
        action: "retry",
      },
      next: {
        when: "Count accepted",
        doNext: "Post variance via Adjust path → release bin holds → resume picks.",
        action: "continue",
      },
    },
  ),

  transfers: playbook("transfers", "Transfer is two-sided — incomplete transfer creates ghosts.", {
    "missing-data": {
      when: "From/to location missing or qty blank",
      doNext: "Stop. Complete both locations before moving product.",
    },
    "wrong-input": {
      when: "Moved to wrong bin or wrong part",
      doNext: "Reverse transfer correctly. Recount both bins.",
      action: "stop",
    },
    "approval-needed": {
      when: "Inter-warehouse transfer of high-value / controlled stock",
      doNext: "Warehouse manager approval before ship between sites.",
      action: "escalate",
    },
    "system-outage": {
      when: "Physical move done, system transfer failed",
      doNext: "Label pallets in transit. Do not pick from either bin as free. Post when online.",
      action: "stop",
    },
    next: {
      when: "Transfer complete both sides",
      doNext: "Confirm available qty at destination; release waiting picks.",
      action: "continue",
    },
  }),

  locations: playbook("locations", "Bad location master data breaks every pick path.", {
    "missing-data": {
      when: "Bin missing type, capacity, or pickable flag",
      doNext: "Stop assigning put-away there. Inventory control completes location record.",
    },
    "wrong-input": {
      when: "Part staged in non-pickable / quarantine location",
      doNext: "Transfer out before promising available stock.",
      action: "stop",
    },
    "approval-needed": {
      when: "Create/deactivate warehouse zones",
      doNext: "Ops manager approval — impacts all scanners.",
      action: "escalate",
    },
    "system-outage": OUTAGE_FB,
    next: {
      when: "Capacity or congestion flagged",
      doNext: "Rebalance put-away; protect primary pick faces.",
      action: "continue",
    },
  }),

  "work-orders": playbook("work-orders", "WO status gates component issue and finished goods.", {
    "missing-data": {
      when: "WO missing BOM revision or component availability",
      doNext: "Stop release. Manufacturing eng / planner completes WO.",
    },
    "wrong-input": {
      when: "Wrong revision or quantity released",
      doNext: "Do not build. Cancel/reopen WO with planner.",
      action: "stop",
    },
    "approval-needed": {
      when: "Hot job jumps MRP sequence",
      doNext: "Production manager approval for sequence break.",
      action: "escalate",
    },
    "system-outage": OUTAGE_FB,
    next: {
      when: "Components available",
      doNext: "Issue components → build → receive FG to inventory.",
      action: "continue",
    },
  }),

  "manufacturing-build": playbook(
    "manufacturing-build",
    "Build posts finished goods — scrap and yield need honesty.",
    {
      "missing-data": {
        when: "No labor/machine, yield, or scrap reason",
        doNext: "Stop FG receive. Capture yield data first.",
      },
      "wrong-input": {
        when: "Built wrong revision or over-reported good qty",
        doNext: "Quarantine output. Reverse build path with lead.",
        action: "stop",
      },
      "approval-needed": {
        when: "Scrap over threshold or rework routing change",
        doNext: "Quality + production approval before disposition.",
        action: "escalate",
      },
      "system-outage": OUTAGE_FB,
      next: {
        when: "Build complete and clean",
        doNext: "Receive FG → put-away → free waiting sales allocations.",
        action: "continue",
      },
    },
  ),

  bom: playbook("bom", "BOM revision errors manufacture the wrong product.", {
    "missing-data": {
      when: "BOM empty or components without qty",
      doNext: "Stop WO release. Engineering must publish BOM.",
    },
    "wrong-input": {
      when: "Wrong revision selected for customer order",
      doNext: "Stop. Confirm revision with eng/CS before build.",
      action: "stop",
    },
    "approval-needed": {
      when: "Temporary substitute component",
      doNext: "Engineering + quality approval (ECO/deviation).",
      action: "escalate",
    },
    "system-outage": OUTAGE_FB,
    next: {
      when: "BOM verified",
      doNext: "Check component inventory → release WO or buy shortages.",
      action: "continue",
    },
  }),

  rma: playbook("rma", "Returns need authorization before product re-enters sellable stock.", {
    "missing-data": {
      when: "RMA without original SO, reason, or disposition",
      doNext: "Stop receive-to-stock. CS completes RMA header first.",
    },
    "wrong-input": {
      when: "Wrong item/qty returned vs RMA",
      doNext: "Quarantine. Photo. CS amends RMA before inventory post.",
      action: "stop",
    },
    "approval-needed": {
      when: "Restock sellable, scrap, or credit memo",
      doNext: "Quality + CS approval for disposition path.",
      action: "escalate",
    },
    "system-outage": OUTAGE_FB,
    next: {
      when: "Disposition decided",
      doNext: "Post RMA receive → quarantine or restock → credit per CS.",
      action: "continue",
    },
  }),

  kpis: playbook("kpis", "KPIs explain trends — they are not transaction authority.", {
    "missing-data": {
      when: "KPI blank or stale vs known ops",
      doNext: "Verify date range + data source. Do not brief execs on stale tiles.",
    },
    "wrong-input": {
      when: "Comparing demo data to live financials",
      doNext: "Confirm Connections/Fishbowl live before any management report.",
      action: "stop",
    },
    "approval-needed": {
      when: "KPI used to justify write-off or headcount claim",
      doNext: "Escalate with raw extracts, not the strip alone.",
      action: "escalate",
    },
    "system-outage": OUTAGE_FB,
    next: {
      when: "Anomaly spotted",
      doNext: "Drill into blockers, loss chart, or inventory — then act there.",
      action: "continue",
    },
  }),

  "inv-value-chart": playbook(
    "inv-value-chart",
    "Value swings need a cause before anyone adjusts inventory.",
    {
      "missing-data": {
        when: "Month missing or valuation method unclear",
        doNext: "Stop acting on the gap. Confirm costing method with finance.",
      },
      "wrong-input": {
        when: "Chart filter excludes a warehouse that holds bulk $",
        doNext: "Reset filters. Reconcile to inventory browser totals.",
        action: "stop",
      },
      "approval-needed": {
        when: "Large unexplained drop implies write-off",
        doNext: "Controller + inventory control review before any mass adjust.",
        action: "escalate",
      },
      "system-outage": OUTAGE_FB,
      next: {
        when: "Swing explained (receipts, ships, adjustments)",
        doNext: "Document cause in Teams; only then plan actions.",
        action: "continue",
      },
    },
  ),

  "stock-loss-chart": playbook(
    "stock-loss-chart",
    "Loss categories drive different approvals — scrap ≠ cycle.",
    {
      "missing-data": {
        when: "Loss bucket without reason codes",
        doNext: "Stop. Pull adjustment audit before more scrap posts.",
      },
      "wrong-input": {
        when: "Mis-coded damage as cycle variance",
        doNext: "Correct reason code with inventory control; retrain floor.",
        action: "stop",
      },
      "approval-needed": {
        when: "Loss rate above policy",
        doNext: "Ops manager review; freeze free-adjust privileges if needed.",
        action: "escalate",
      },
      "system-outage": OUTAGE_FB,
      next: {
        when: "Spike in one category",
        doNext: "Target cycle counts + process fix on that aisle/process.",
        action: "continue",
      },
    },
  ),

  reports: playbook(
    "reports",
    "Reports inform — posting still happens in the transaction widgets.",
    {
      "missing-data": {
        when: "Report empty for a known busy day",
        doNext: "Check date (demo as-of), warehouse, and live connection.",
      },
      "wrong-input": {
        when: "Wrong parameters exported to leadership",
        doNext: "Recall/correct the export. Do not act on bad file.",
        action: "stop",
      },
      "approval-needed": {
        when: "External customer/vendor data export",
        doNext: "Manager approval for any external share.",
        action: "escalate",
      },
      "system-outage": OUTAGE_FB,
      next: {
        when: "Insight found",
        doNext: "Jump to the operational widget that can fix it; assign owner.",
        action: "continue",
      },
    },
  ),

  connections: playbook(
    "connections",
    "Wrong credentials or half-connected mode is worse than demo.",
    {
      "missing-data": {
        when: "Server URL / client ID blank",
        doNext: "Stop claiming live data. Complete fields before Connect.",
      },
      "wrong-input": {
        when: "Wrong server, tenant, or app ID",
        doNext: "Disconnect. Clear bad session. Re-enter from IT runbook. Do not thrash logins.",
        action: "stop",
      },
      "approval-needed": {
        when: "Using shared admin password or production write access",
        doNext: "IT/security must issue least-privilege integration user.",
        action: "escalate",
      },
      "system-outage": {
        when: "Login fails after validated credentials",
        doNext:
          "Stay on Demo labels honestly. Escalate IT/Fishbowl host. Floor uses paper for critical moves.",
        action: "escalate",
      },
      next: {
        when: "Connected green",
        doNext: "Resync inventory → verify one known part qty → announce live mode to floor.",
        action: "continue",
      },
    },
  ),

  "teams-link": playbook(
    "teams-link",
    "Chat is for coordination — not a system of record for inventory.",
    {
      "missing-data": {
        when: "Thread without SO/Part/warehouse in the message",
        doNext: "Stop acting. Reply asking for identifiers before floor moves.",
      },
      "wrong-input": {
        when: "Instruction in chat conflicts with Fishbowl status",
        doNext: "Believe Fishbowl after verify. Escalate conflict to lead — don’t dual-truth.",
        action: "stop",
      },
      "approval-needed": {
        when: "Chat “just ship it” without credit/CS",
        doNext: "Require formal approval path. Chat is not credit release.",
        action: "escalate",
      },
      "system-outage": OUTAGE_TEAMS,
      next: {
        when: "Decision agreed in chat",
        doNext: "Post the transaction in Fishbowl widgets, then confirm back in thread.",
        action: "continue",
      },
    },
  ),

  "escalation-queue": playbook(
    "escalation-queue",
    "Escalation is the system of record for stop/approve/override — not a chat afterthought.",
    {
      "missing-data": {
        when: "Case opened without SO/PO/Part ref or evidence",
        doNext: "Stop advancing steps. Add reference + photos/notes, then notify primary role.",
      },
      "wrong-input": {
        when: "Wrong workflow routed or wrong severity",
        doNext:
          "Cancel case and re-open from the correct widget exception path. Do not dual-track.",
        action: "stop",
      },
      "approval-needed": {
        when: "Override or customer commit requested on this ticket",
        doNext:
          "Stay on awaiting-approval. Only primary/backup role grants override. Dual control for floor override.",
        action: "escalate",
      },
      "system-outage": {
        when: "Cannot notify Teams / desk while case is open",
        doNext: "Use phone/radio per channel fallback. Keep paper audit; post events when online.",
        action: "retry",
      },
      next: {
        when: "Workflow steps complete and stop rule cleared",
        doNext:
          "Resolve case → resume happy-path transaction once only → assign root-cause follow-up if override was used.",
        action: "continue",
      },
    },
  ),
};

export function getWidgetExceptions(widgetId: WidgetId): WidgetExceptionPlaybook {
  return WIDGET_EXCEPTIONS[widgetId];
}

export const EXCEPTION_ACTION_META: Record<
  ExceptionAction,
  { label: string; tone: "danger" | "warning" | "primary" | "success" | "muted" }
> = {
  stop: { label: "Stop", tone: "danger" },
  escalate: { label: "Escalate", tone: "warning" },
  override: { label: "Override", tone: "primary" },
  retry: { label: "Retry", tone: "muted" },
  continue: { label: "Continue", tone: "success" },
};
