import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getCurrentUser } from "@/lib/auth";
import { env, uploadsEnabled } from "@/lib/env";
import { getOwnedSite } from "@/lib/sites/store";
import { reserveServiceCall } from "@/lib/usage";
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
  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      token: env.blobToken,
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload, multipart) => {
        const user = await getCurrentUser();
        if (!user) throw new Error("Please sign in.");
        const siteId = (JSON.parse(clientPayload ?? "{}") as { siteId?: string }).siteId ?? "";
        const site = await getOwnedSite(user.id, siteId);
        const prefix = `sites/${site?.id}/`;
        if (!site || multipart || !pathname.startsWith(prefix) ||
            !/^[a-f0-9-]{36}-[\w.-]{1,80}$/.test(pathname.slice(prefix.length))) throw new Error("Not allowed.");
        if (!(await reserveServiceCall("upload"))) throw new Error("Uploads temporarily unavailable.");
        return {
          allowedContentTypes: [...IMAGE_TYPES, ...DOC_TYPES],
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          validUntil: Date.now() + 5 * 60_000,
          addRandomSuffix: false,
          allowOverwrite: false,
        };
      },
      onUploadCompleted: async () => {},
    });
    return Response.json(result);
  } catch {
    return Response.json({ error: "Upload failed." }, { status: 400 });
  }
}
