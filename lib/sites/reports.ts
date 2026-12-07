import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, count, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { env } from "@/lib/env";

/** Visitors' reports about published sites. Reviewed by hand. */

export const REPORT_REASONS = {
  not_owner: "This is my business, and I did not make this website",
  wrong: "The information is wrong or out of date",
  misleading: "It is misleading, a scam or impersonates someone",
  offensive: "It contains offensive or illegal content",
  other: "Something else",
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;

export const ReportSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,63}$/, "Please enter the website’s address."),
  reason: z.enum(Object.keys(REPORT_REASONS) as [ReportReason, ...ReportReason[]], { error: "Please choose a reason." }),
  details: z.string().trim().max(2000, "Please keep the details under 2,000 characters."),
  email: z.union([z.literal(""), z.email("Please check your email address.").max(120)]),
});
export type ReportInput = z.infer<typeof ReportSchema>;

/** One reporter may send this many reports a day. */
export const DAILY_REPORT_LIMIT = 5;

export function hashIp(ip: string): string {
  return createHash("sha256").update(`${env.authSecret ?? "dev"}:${ip}`).digest("hex").slice(0, 32);
}

export async function reportsToday(ipHash: string): Promise<number> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [row] = await getDb()
    .select({ n: count() })
    .from(schema.siteReport)
    .where(and(eq(schema.siteReport.ipHash, ipHash), gt(schema.siteReport.createdAt, since)));
  return row?.n ?? 0;
}

export async function addReport(input: ReportInput, ipHash: string): Promise<void> {
  await getDb()
    .insert(schema.siteReport)
    .values({
      id: `rep_${randomBytes(9).toString("base64url")}`,
      slug: input.slug,
      reason: input.reason,
      details: input.details,
      email: input.email || null,
      ipHash,
    });
}
