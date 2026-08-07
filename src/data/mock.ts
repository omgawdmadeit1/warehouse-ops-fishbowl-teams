export type StockStatus = "ok" | "low" | "critical" | "overstock";
export type OrderStatus =
  | "Entered"
  | "Issued"
  | "Picking"
  | "Packed"
  | "Shipped"
  | "Received"
  | "Partial";
export type Priority = "Low" | "Normal" | "High" | "Rush";

export interface Part {
  id: string;
  partNumber: string;
  description: string;
  onHand: number;
  available: number;
  allocated: number;
  reorderPoint: number;
  location: string;
  locationGroup: string;
  uom: string;
  unitCost: number;
  status: StockStatus;
  lot?: string;
  serial?: boolean;
  expiration?: string;
  abc: "A" | "B" | "C";
}

export interface SalesOrder {
  id: string;
  number: string;
  customer: string;
  status: OrderStatus;
  priority: Priority;
  dueDate: string;
  lines: number;
  value: number;
  progress: number; // 0-100
  shortPick: boolean;
}

export interface PurchaseOrder {
  id: string;
  number: string;
  vendor: string;
  status: OrderStatus;
  expectedDate: string;
  lines: number;
  value: number;
  receivedPct: number;
}

export interface LocationNode {
  id: string;
  name: string;
  type: "warehouse" | "zone" | "bin";
  qty: number;
  skus: number;
  children?: LocationNode[];
}

export interface TeamMessage {
  id: string;
  author: string;
  avatar: string;
  body: string;
  time: string;
  reactions?: { emoji: string; count: number }[];
}

export interface TeamChannel {
  id: string;
  name: string;
  unread: number;
  messages: TeamMessage[];
}

export interface TeamChat {
  id: string;
  name: string;
  presence: "available" | "busy" | "away" | "offline";
  unread: number;
  messages: TeamMessage[];
}

const descriptions = [
  "Premium Brake Cable Assembly",
  "Single Speed Chain 1/8",
  "Alloy Stem 31.8mm",
  "Carbon Seatpost 27.2",
  "Hydraulic Disc Pad Set",
  "Tubeless Valve Kit",
  "Headset Cartridge Bearing",
  "Crank Arm Bolt M15",
  "Rear Derailleur Hanger",
  "Wheel Quick Release Skewer",
  "Bottle Cage Bolt Pack",
  "Handlebar Tape Cork",
  "Pedal Cleat Set SPD",
  "Thru Axle 12x142",
  "Bottom Bracket Press-Fit",
  "Fork Steerer Spacer Kit",
  "Cable Housing Ferrule",
  "Shift Cable Inner Wire",
  "Disc Rotor 160mm",
  "Hub End Cap Set",
  "Rim Tape 25mm",
  "Spoke Nipple Brass",
  "Frame Pivot Bearing",
  "Shock Mount Hardware",
  "Dropper Post Lever",
  "Grips Lock-On Soft",
  "Saddle Rail Clamp",
  "Chainring 32T Narrow",
  "Cassette 11-42 11spd",
  "Brake Lever Blade RH",
  "Caliper Adapter IS",
  "Light Mount GoPro",
  "Fender Stay Clip",
  "Kickstand Plate",
  "Cargo Rack Bolt Kit",
  "Trailer Hitch Pin",
  "Battery Mount Plate",
  "Controller Housing",
  "Motor Cable Grommet",
  "Display Bracket Kit",
  "Throttle Twist Grip",
  "Hall Sensor Kit",
  "Torque Arm Pair",
  "Chain Guard Plastic",
  "Reflector Pedal Set",
  "Bell Aluminum",
  "Lock Bracket Steel",
  "Pump Mount Clip",
  "Tool Bottle Insert",
  "Multi-tool 12-in-1",
];

const locations = [
  { bin: "A-01-01", group: "Main WH" },
  { bin: "A-01-02", group: "Main WH" },
  { bin: "A-02-01", group: "Main WH" },
  { bin: "B-01-03", group: "Main WH" },
  { bin: "B-02-01", group: "Main WH" },
  { bin: "C-01-01", group: "Overflow" },
  { bin: "C-02-04", group: "Overflow" },
  { bin: "RCV-01", group: "Receiving" },
  { bin: "SHIP-01", group: "Shipping" },
  { bin: "QC-HOLD", group: "Quality" },
];

function seeded(i: number) {
  const x = Math.sin(i * 999) * 10000;
  return x - Math.floor(x);
}

export const parts: Part[] = Array.from({ length: 48 }, (_, i) => {
  const r = seeded(i + 1);
  const onHand = Math.floor(r * 420) + 2;
  const allocated = Math.floor(onHand * (0.05 + seeded(i + 50) * 0.4));
  const available = Math.max(0, onHand - allocated);
  const reorderPoint = Math.floor(20 + seeded(i + 80) * 80);
  let status: StockStatus = "ok";
  if (available <= reorderPoint * 0.35) status = "critical";
  else if (available <= reorderPoint) status = "low";
  else if (onHand > reorderPoint * 6) status = "overstock";
  const loc = locations[i % locations.length];
  return {
    id: `p-${i + 1}`,
    partNumber: `FB-${1000 + i}`,
    description: descriptions[i % descriptions.length],
    onHand,
    available,
    allocated,
    reorderPoint,
    location: loc.bin,
    locationGroup: loc.group,
    uom: "ea",
    unitCost: Math.round((8 + seeded(i + 20) * 220) * 100) / 100,
    status,
    lot: seeded(i) > 0.55 ? `LOT-${2026}${String(i).padStart(3, "0")}` : undefined,
    serial: seeded(i + 3) > 0.75,
    expiration:
      seeded(i + 7) > 0.7
        ? `2026-${String(1 + (i % 12)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`
        : undefined,
    abc: i % 5 === 0 ? "A" : i % 3 === 0 ? "B" : "C",
  };
});

const customers = [
  "Summit Cycles",
  "Trailhead Outfitters",
  "Metro Bike Co",
  "Ridge Line Sports",
  "Coastal Pedal",
  "Urban Spoke",
  "Peak Performance",
  "Valley Wheels",
];

const vendors = [
  "Monroe Components",
  "Pacific Parts Ltd",
  "Apex Fasteners",
  "Northern Bearing Co",
  "SteelPath Supply",
  "Orbit Manufacturing",
];

const soStatuses: OrderStatus[] = [
  "Entered",
  "Issued",
  "Picking",
  "Packed",
  "Shipped",
];
const priorities: Priority[] = ["Low", "Normal", "High", "Rush"];

export const salesOrders: SalesOrder[] = Array.from({ length: 18 }, (_, i) => {
  const status = soStatuses[i % soStatuses.length];
  const progress =
    status === "Entered"
      ? 10
      : status === "Issued"
        ? 30
        : status === "Picking"
          ? 55
          : status === "Packed"
            ? 80
            : 100;
  return {
    id: `so-${i + 1}`,
    number: `SO-${10470 + i}`,
    customer: customers[i % customers.length],
    status,
    priority: priorities[i % priorities.length],
    dueDate: `2026-08-${String(7 + (i % 20)).padStart(2, "0")}`,
    lines: 2 + (i % 9),
    value: Math.round(400 + seeded(i + 100) * 12000),
    progress,
    shortPick: i % 5 === 0,
  };
});

export const purchaseOrders: PurchaseOrder[] = Array.from({ length: 12 }, (_, i) => {
  const status: OrderStatus =
    i % 4 === 0 ? "Received" : i % 3 === 0 ? "Partial" : "Issued";
  return {
    id: `po-${i + 1}`,
    number: `PO-${8800 + i}`,
    vendor: vendors[i % vendors.length],
    status,
    expectedDate: `2026-08-${String(8 + (i % 18)).padStart(2, "0")}`,
    lines: 3 + (i % 7),
    value: Math.round(900 + seeded(i + 200) * 18000),
    receivedPct:
      status === "Received" ? 100 : status === "Partial" ? 40 + (i % 40) : 0,
  };
});

export const locationTree: LocationNode[] = [
  {
    id: "wh-main",
    name: "Main Warehouse",
    type: "warehouse",
    qty: 18420,
    skus: 312,
    children: [
      {
        id: "z-a",
        name: "Zone A — Fast Movers",
        type: "zone",
        qty: 8200,
        skus: 98,
        children: [
          { id: "b-a01", name: "A-01", type: "bin", qty: 2100, skus: 24 },
          { id: "b-a02", name: "A-02", type: "bin", qty: 3400, skus: 36 },
          { id: "b-a03", name: "A-03", type: "bin", qty: 2700, skus: 38 },
        ],
      },
      {
        id: "z-b",
        name: "Zone B — Bulk",
        type: "zone",
        qty: 6400,
        skus: 120,
        children: [
          { id: "b-b01", name: "B-01", type: "bin", qty: 2800, skus: 50 },
          { id: "b-b02", name: "B-02", type: "bin", qty: 3600, skus: 70 },
        ],
      },
    ],
  },
  {
    id: "wh-overflow",
    name: "Overflow",
    type: "warehouse",
    qty: 4200,
    skus: 86,
    children: [
      {
        id: "z-c",
        name: "Zone C",
        type: "zone",
        qty: 4200,
        skus: 86,
        children: [
          { id: "b-c01", name: "C-01", type: "bin", qty: 1900, skus: 40 },
          { id: "b-c02", name: "C-02", type: "bin", qty: 2300, skus: 46 },
        ],
      },
    ],
  },
  {
    id: "wh-rcv",
    name: "Receiving Dock",
    type: "warehouse",
    qty: 860,
    skus: 22,
    children: [
      {
        id: "z-rcv",
        name: "Staging",
        type: "zone",
        qty: 860,
        skus: 22,
        children: [
          { id: "b-rcv1", name: "RCV-01", type: "bin", qty: 520, skus: 12 },
          { id: "b-rcv2", name: "RCV-02", type: "bin", qty: 340, skus: 10 },
        ],
      },
    ],
  },
  {
    id: "wh-ship",
    name: "Shipping",
    type: "warehouse",
    qty: 540,
    skus: 18,
    children: [
      {
        id: "z-ship",
        name: "Outbound",
        type: "zone",
        qty: 540,
        skus: 18,
        children: [
          { id: "b-ship1", name: "SHIP-01", type: "bin", qty: 540, skus: 18 },
        ],
      },
    ],
  },
];

export const inventoryValueYtd = [
  { month: "Jan", value: 1.12 },
  { month: "Feb", value: 1.18 },
  { month: "Mar", value: 1.09 },
  { month: "Apr", value: 1.24 },
  { month: "May", value: 1.31 },
  { month: "Jun", value: 1.28 },
  { month: "Jul", value: 1.36 },
  { month: "Aug", value: 1.41 },
];

export const stockLossData = [
  { name: "Cycle adj", value: 12.4 },
  { name: "Scrap", value: 4.8 },
  { name: "Damage", value: 2.1 },
  { name: "Expiry", value: 1.6 },
];

export const kpis = {
  inventoryValue: 1_412_000,
  partsInStock: 4128,
  lowStockAlerts: parts.filter((p) => p.status === "low" || p.status === "critical")
    .length,
  shortPicks: salesOrders.filter((s) => s.shortPick).length,
  readyToShip: salesOrders.filter((s) => s.status === "Packed").length,
  openWorkOrders: 7,
  avgDaysInInventory: 42,
};

export const teamChannels: TeamChannel[] = [
  {
    id: "ch-ops",
    name: "warehouse-ops",
    unread: 3,
    messages: [
      {
        id: "m1",
        author: "Maya Chen",
        avatar: "MC",
        body: "Morning team — dock 2 is clear for the Apex Fasteners delivery at 10:30.",
        time: "8:12 AM",
        reactions: [{ emoji: "👍", count: 4 }],
      },
      {
        id: "m2",
        author: "Jordan Lee",
        avatar: "JL",
        body: "SO-10482 is short on FB-1012 (Brake Pad). Can we pull from Overflow C-02?",
        time: "8:41 AM",
      },
      {
        id: "m3",
        author: "Sam Ortiz",
        avatar: "SO",
        body: "Confirmed — transferred 40 units. Pick list updated.",
        time: "8:55 AM",
        reactions: [{ emoji: "✅", count: 2 }],
      },
      {
        id: "m4",
        author: "Maya Chen",
        avatar: "MC",
        body: "Cycle count for Zone A starts at 2pm. Please park carts clear of A-01.",
        time: "9:18 AM",
      },
    ],
  },
  {
    id: "ch-ship",
    name: "shipping",
    unread: 1,
    messages: [
      {
        id: "s1",
        author: "Priya Nair",
        avatar: "PN",
        body: "Carrier cutoff for UPS Ground is 3:45 today. 6 orders still packing.",
        time: "9:02 AM",
      },
      {
        id: "s2",
        author: "Alex Kim",
        avatar: "AK",
        body: "Labels printed for SO-10475–10479. Staging SHIP-01.",
        time: "9:30 AM",
      },
    ],
  },
  {
    id: "ch-rcv",
    name: "receiving",
    unread: 0,
    messages: [
      {
        id: "r1",
        author: "Chris Vale",
        avatar: "CV",
        body: "PO-8804 partial receipt done. 2 lines QC hold.",
        time: "Yesterday",
      },
    ],
  },
  {
    id: "ch-alerts",
    name: "inventory-alerts",
    unread: 5,
    messages: [
      {
        id: "a1",
        author: "System",
        avatar: "SY",
        body: "12 SKUs below reorder point. Top risk: FB-1004, FB-1019, FB-1027.",
        time: "7:00 AM",
      },
      {
        id: "a2",
        author: "Maya Chen",
        avatar: "MC",
        body: "Draft PO for A-class lows attached — please review before noon.",
        time: "7:22 AM",
      },
    ],
  },
];

export const teamChats: TeamChat[] = [
  {
    id: "dm-maya",
    name: "Maya Chen",
    presence: "available",
    unread: 0,
    messages: [
      {
        id: "d1",
        author: "Maya Chen",
        avatar: "MC",
        body: "Can you check short picks before the standup?",
        time: "8:05 AM",
      },
      {
        id: "d2",
        author: "You",
        avatar: "YO",
        body: "On it — 4 shorts, one already resolved via transfer.",
        time: "8:12 AM",
      },
    ],
  },
  {
    id: "dm-jordan",
    name: "Jordan Lee",
    presence: "busy",
    unread: 2,
    messages: [
      {
        id: "j1",
        author: "Jordan Lee",
        avatar: "JL",
        body: "Scanner 4 battery is low. Grabbing spare from cage.",
        time: "9:40 AM",
      },
    ],
  },
  {
    id: "dm-priya",
    name: "Priya Nair",
    presence: "away",
    unread: 0,
    messages: [
      {
        id: "p1",
        author: "Priya Nair",
        avatar: "PN",
        body: "Need pack stations 2 and 3 for rush SO-10488.",
        time: "Yesterday",
      },
    ],
  },
];
