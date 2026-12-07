import "server-only";
import { createHash } from "node:crypto";
import { supabase } from "./supabase";

const PER_IP = { windowSeconds: 300, max: 15 };     // 15 messages / 5 min per visitor
const GLOBAL = { windowSeconds: 86_400, max: 300 }; // 300 messages / day total

type LimitResult = { ok: true } | { ok: false; reason: "ip" | "global" };

async function hit(key: string, windowSeconds: number, max: number) {
  const { data, error } = await supabase.rpc("hit_rate_limit", {
    p_key: key, p_window_seconds: windowSeconds, p_max: max,
  });
  if (error) {
    // Fail open: if this check breaks, the chat's own DB calls will fail too
    console.error("Rate limit check failed", error.message);
    return true;
  }
  return data === true;
}

export async function checkRateLimit(ip: string): Promise<LimitResult> {
  // Store a hash, not the raw IP: enough to count visits, not to identify anyone
  const ipKey = "ip:" + createHash("sha256").update(ip).digest("hex").slice(0, 32);

  // Per-IP first, so a blocked spammer doesn't use up everyone's daily budget
  if (!(await hit(ipKey, PER_IP.windowSeconds, PER_IP.max))) return { ok: false, reason: "ip" };
  if (!(await hit("global", GLOBAL.windowSeconds, GLOBAL.max))) return { ok: false, reason: "global" };
  return { ok: true };
}