import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getCurrentUser } from "@/lib/auth";
import { uploadsEnabled } from "@/lib/env";
import { getOwnedSite } from "@/lib/sites/store";
import { DOC_TYPES, IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/lib/upload-types";

export const dynamic = "force-dynamic";

/**
 * Issues short-lived tokens so the browser can upload a chat attachment
 * straight to Vercel Blob (files never pass through our functions, which
 * cap request bodies). Only the signed-in owner of the site may upload, only
 * into that site's folder, and only photos and documents up to 10 MB.
 */
export async function POST(request: Request): Promise<Response> {
  if (!uploadsEnabled) return Response.json({ error: "Uploads are not set up." }, { status: 503 });
  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const user = await getCurrentUser();
        if (!user) throw new Error("Please sign in.");
        const siteId = (JSON.parse(clientPayload ?? "{}") as { siteId?: string }).siteId ?? "";
        const site = await getOwnedSite(user.id, siteId);
        if (!site || !pathname.startsWith(`sites/${site.id}/`) || pathname.includes("..")) throw new Error("Not allowed.");
        return {
          allowedContentTypes: [...IMAGE_TYPES, ...DOC_TYPES],
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Upload failed." }, { status: 400 });
  }
}
