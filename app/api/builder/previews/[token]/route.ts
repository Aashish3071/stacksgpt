import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { clientIp, GuardError, limit } from "@/lib/builder/guard";
import { errorResponse, readJson } from "@/lib/builder/http";
import { updatePreviewTheme } from "@/lib/builder/previews";
import { ThemeSchema, type BusinessType } from "@/lib/builder/schema";
import { FONT_PAIRS, PALETTES_BY_TYPE } from "@/lib/builder/theme";

export const dynamic = "force-dynamic";

/** PATCH { theme } → save palette / font / corner choice on a preview. */
export async function PATCH(req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const body = await readJson(req);
    await limit("preview-theme", clientIp(req), 60, 60_000);
    const theme = ThemeSchema.parse(body.theme);
    const row = await prisma.builderPreview.findUnique({ where: { token }, select: { businessType: true } });
    if (!row) throw new GuardError("Preview not found.", 404);
    if (!PALETTES_BY_TYPE[row.businessType as BusinessType]?.includes(theme.palette) || !FONT_PAIRS[theme.fontPair]) {
      throw new GuardError("Invalid theme.", 400);
    }
    await updatePreviewTheme(token, theme);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
