"use server";

import { requireUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { siteAddress } from "@/lib/sites/address";
import { listSites } from "@/lib/sites/store";
import { sendSupportRequest } from "@/lib/support";
import { bestPlan, HELP_TOPICS, type HelpTopic } from "./topics";

export type HelpResult = { ok: true } | { ok: false; error: "tooShort" | "tooMany" | "failed" };

const TOPIC_NAMES: Record<HelpTopic, string> = {
  design: "Website design or text",
  publishing: "Publishing or domain",
  billing: "Plans and payment",
  other: "Something else",
};

/** Requests per owner in the last hour, kept per server instance (a light brake, not a quota). */
const recent = new Map<string, number[]>();
const HOURLY_LIMIT = 5;

export async function sendHelpAction(topic: string, message: string, siteId: string): Promise<HelpResult> {
  const user = await requireUser();
  const text = String(message ?? "").trim().slice(0, 5000);
  if (text.length < 10) return { ok: false, error: "tooShort" };
  const now = Date.now();
  const mine = (recent.get(user.id) ?? []).filter((t) => now - t < 3600_000);
  if (mine.length >= HOURLY_LIMIT) return { ok: false, error: "tooMany" };

  const sites = await listSites(user.id);
  const plan = bestPlan(sites.map((s) => s.plan));
  const site = sites.find((s) => s.id === siteId) ?? null;
  const ok = await sendSupportRequest({
    email: user.email,
    name: user.name,
    planName: plan.name,
    priority: plan.prioritySupport,
    topic: TOPIC_NAMES[(HELP_TOPICS as readonly string[]).includes(topic) ? (topic as HelpTopic) : "other"],
    message: text,
    site: site ? { id: site.id, address: site.published && site.slug ? siteAddress(site.slug) : null, planName: site.plan.name } : null,
    appUrl: env.appUrl,
  });
  if (!ok) return { ok: false, error: "failed" };
  recent.set(user.id, [...mine, now]);
  return { ok: true };
}
