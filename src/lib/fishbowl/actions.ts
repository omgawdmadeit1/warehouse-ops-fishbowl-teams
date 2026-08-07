import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  fishbowlAddInventory,
  fishbowlCycleInventory,
  fishbowlGetInventory,
  fishbowlGetParts,
  fishbowlLogin,
  fishbowlLogout,
  fishbowlStatus,
  FishbowlError,
} from "./server";
import { mapFishbowlToParts } from "./map";

function errPayload(e: unknown) {
  if (e instanceof FishbowlError) {
    return { ok: false as const, error: e.message, status: e.status };
  }
  return {
    ok: false as const,
    error: e instanceof Error ? e.message : "Unknown error",
    status: 500,
  };
}

const loginSchema = z.object({
  connectionId: z.string().min(8),
  baseUrl: z.string().min(3),
  username: z.string().min(1),
  password: z.string().min(1),
  appName: z.string().optional(),
  appId: z.number().optional(),
  mfaCode: z.string().optional(),
});

export const fbLogin = createServerFn({ method: "POST" })
  .validator((data: unknown) => loginSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      const session = await fishbowlLogin(data);
      return {
        ok: true as const,
        session: {
          connected: true as const,
          baseUrl: session.baseUrl,
          userFullName: session.userFullName,
          serverVersion: session.serverVersion,
          connectedAt: session.connectedAt,
          username: session.username,
        },
      };
    } catch (e) {
      return errPayload(e);
    }
  });

export const fbLogout = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z.object({ connectionId: z.string().min(8) }).parse(data),
  )
  .handler(async ({ data }) => {
    fishbowlLogout(data.connectionId);
    return { ok: true as const };
  });

export const fbStatus = createServerFn({ method: "GET" })
  .validator((data: unknown) =>
    z.object({ connectionId: z.string().min(8) }).parse(data),
  )
  .handler(async ({ data }) => {
    return { ok: true as const, session: fishbowlStatus(data.connectionId) };
  });

export const fbSyncParts = createServerFn({ method: "GET" })
  .validator((data: unknown) =>
    z.object({ connectionId: z.string().min(8) }).parse(data),
  )
  .handler(async ({ data }) => {
    try {
      const [parts, inventory] = await Promise.all([
        fishbowlGetParts(data.connectionId),
        fishbowlGetInventory(data.connectionId).catch(() => []),
      ]);
      const mapped = mapFishbowlToParts(parts, inventory);
      return {
        ok: true as const,
        parts: mapped,
        rawCount: { parts: parts.length, inventory: inventory.length },
      };
    } catch (e) {
      return errPayload(e);
    }
  });

export const fbAdjustQty = createServerFn({ method: "POST" })
  .validator((data: unknown) =>
    z
      .object({
        connectionId: z.string().min(8),
        partId: z.union([z.string(), z.number()]),
        quantity: z.number(),
        mode: z.enum(["cycle", "add"]).default("cycle"),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    try {
      const id = Number(data.partId);
      if (!Number.isFinite(id)) {
        return { ok: false as const, error: "Invalid part id", status: 400 };
      }
      if (data.mode === "add") {
        await fishbowlAddInventory(data.connectionId, id, data.quantity);
      } else {
        await fishbowlCycleInventory(data.connectionId, id, data.quantity);
      }
      return { ok: true as const };
    } catch (e) {
      return errPayload(e);
    }
  });
