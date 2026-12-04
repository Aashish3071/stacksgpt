/**
 * Preview lifecycle: create (or reuse) an unclaimed preview, load it for
 * rendering. Server-only. See docs/SITE_BUILDER_SPEC.md sections 2 and 4.
 */
import prisma from "@/lib/db";
import { assembleDocument } from "./assemble";
import { hashIp, randomToken } from "./crypto";
import { recordEvent } from "./events";
import { generateCopy, PROMPT_VERSION } from "./generate";
import { checkDailyPreviewCap, GuardError, limitPreviewCreation } from "./guard";
import { getDetails, type PlaceDetails } from "./places";
import { detectBusinessType, PRESETS } from "./presets";
import { PreviewPayloadSchema, type BusinessType, type PreviewPayload, type SiteDocument } from "./schema";
import { DEFAULT_THEME } from "./theme";

export const PREVIEW_TTL_DAYS = 30;
const REUSE_WINDOW_MS = 24 * 60 * 60 * 1000;

export type PreviewStep = "profile" | "design" | "writing" | "photos" | "done";

export type CreatePreviewInput = {
  placeId: string;
  businessType?: BusinessType;
  ip: string;
  source: string;
  onStep?: (step: PreviewStep, detail?: string) => void;
};

export type CreatePreviewResult =
  | { status: "ok"; token: string; reused: boolean }
  | { status: "needs_type"; name: string }
  | { status: "closed"; name: string };

export async function createPreview(input: CreatePreviewInput): Promise<CreatePreviewResult> {
  const step = input.onStep ?? (() => {});

  step("profile");
  const details = await getDetails(input.placeId);
  if (details.businessStatus === "CLOSED_PERMANENTLY") return { status: "closed", name: details.name };

  const businessType = input.businessType ?? detectBusinessType(details.primaryType, details.types);
  if (!businessType) return { status: "needs_type", name: details.name };

  // Same business pasted again recently: reuse, costs nothing.
  const existing = await prisma.builderPreview.findFirst({
    where: {
      placeId: details.placeId,
      businessType,
      claimedSiteId: null,
      createdAt: { gte: new Date(Date.now() - REUSE_WINDOW_MS) },
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
    select: { token: true },
  });
  if (existing) {
    step("done");
    return { status: "ok", token: existing.token, reused: true };
  }

  await limitPreviewCreation(input.ip);
  await checkDailyPreviewCap();

  step("design", PRESETS[businessType].templateKey);
  step("writing");
  const result = await generateCopy(details, businessType);
  if (result.source === "fallback") {
    console.warn("builder preview used fallback copy", details.placeId, result.problems);
  }

  step("photos", String(details.photos.length));
  const payload: PreviewPayload = {
    copy: result.copy,
    theme: DEFAULT_THEME[businessType],
    copySource: result.source,
  };
  const token = randomToken();
  await prisma.builderPreview.create({
    data: {
      token,
      placeId: details.placeId,
      businessType,
      templateKey: PRESETS[businessType].templateKey,
      generated: payload,
      promptVersion: PROMPT_VERSION,
      createdIpHash: hashIp(input.ip),
      utm: { source: input.source },
      expiresAt: new Date(Date.now() + PREVIEW_TTL_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  await recordEvent("preview_generated", input.source);
  step("done");
  return { status: "ok", token, reused: false };
}

export type LoadedPreview = {
  token: string;
  businessType: BusinessType;
  payload: PreviewPayload;
  details: PlaceDetails;
  doc: SiteDocument;
  expiresAt: Date;
};

const TOKEN_RE = /^[A-Za-z0-9_-]{40,64}$/;

export async function loadPreview(token: string): Promise<LoadedPreview | null> {
  if (!TOKEN_RE.test(token)) return null;
  const row = await prisma.builderPreview.findUnique({ where: { token } });
  if (!row || row.expiresAt < new Date()) return null;
  const payload = PreviewPayloadSchema.safeParse(row.generated);
  if (!payload.success) return null;
  const businessType = row.businessType as BusinessType;
  const details = await getDetails(row.placeId);
  return {
    token,
    businessType,
    payload: payload.data,
    details,
    doc: assembleDocument(details, payload.data, businessType),
    expiresAt: row.expiresAt,
  };
}

/** Theme tweaks on an unclaimed preview (palette, fonts, corners). */
export async function updatePreviewTheme(token: string, theme: PreviewPayload["theme"]) {
  if (!TOKEN_RE.test(token)) throw new GuardError("Preview not found.", 404);
  const row = await prisma.builderPreview.findUnique({ where: { token } });
  if (!row || row.expiresAt < new Date()) throw new GuardError("Preview not found.", 404);
  const payload = PreviewPayloadSchema.parse(row.generated);
  await prisma.builderPreview.update({
    where: { token },
    data: { generated: { ...payload, theme } },
  });
}
