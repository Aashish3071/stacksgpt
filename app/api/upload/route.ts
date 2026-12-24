import { handleUpload, handleUploadPresigned, type HandleUploadBody, type HandleUploadPresignedBody } from "@vercel/blob/client";
import { issueSignedToken } from "@vercel/blob";
import { getSessionUser } from "@/lib/auth";
import { env, uploadsEnabled } from "@/lib/env";
import { takeGuestUpload } from "@/lib/guests";
import { getOwnedSite } from "@/lib/sites/store";
import { reserveServiceCall } from "@/lib/usage";
import { DOC_TYPES, GUEST_MAX_UPLOAD_BYTES, IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/lib/upload-types";

export const dynamic = "force-dynamic";

/**
 * Only the owner of the site may upload, only into that site's folder. A guest
 * (free preview, no account) may too, with smaller files and a few a day.
 */
async function check(pathname: string, clientPayload: string | null, multipart: boolean) {
  const user = await getSessionUser();
  if (!user) throw new Error("Please sign in.");
  const siteId = (JSON.parse(clientPayload ?? "{}") as { siteId?: string }).siteId ?? "";
  const site = await getOwnedSite(user.id, siteId);
  const prefix = `sites/${site?.id}/`;
  if (!site || multipart || !pathname.startsWith(prefix) ||
      !/^[a-f0-9-]{36}-[\w.-]{1,80}$/.test(pathname.slice(prefix.length))) throw new Error("Not allowed.");
  if (user.isAnonymous && !(await takeGuestUpload(user.id))) throw new Error("Guest upload limit reached.");
  if (!(await reserveServiceCall("upload"))) throw new Error("Uploads temporarily unavailable.");
  return {
    allowedContentTypes: [...IMAGE_TYPES, ...DOC_TYPES],
    maximumSizeInBytes: user.isAnonymous ? GUEST_MAX_UPLOAD_BYTES : MAX_UPLOAD_BYTES,
    validUntil: Date.now() + 5 * 60_000,
  };
}

/**
 * Lets the browser upload a chat attachment straight to Vercel Blob (files
 * never pass through our functions, which cap request bodies): photos and
 * documents up to 10 MB (3 MB for guests). Stores with a read-write token use client tokens;
 * newer stores (OIDC, BLOB_STORE_ID) use presigned URLs.
 */
export async function POST(request: Request): Promise<Response> {
  if (!uploadsEnabled) return Response.json({ error: "Uploads are not set up." }, { status: 503 });
  try {
    const body = (await request.json()) as HandleUploadBody | HandleUploadPresignedBody;
    if (body.type === "blob.generate-presigned-url" || (!env.blobToken && body.type === "blob.upload-completed")) {
      const result = await handleUploadPresigned({
        body: body as HandleUploadPresignedBody,
        request,
        getSignedToken: async (pathname, clientPayload, multipart) => {
          const rules = await check(pathname, clientPayload, multipart);
          const token = await issueSignedToken({ pathname, operations: ["put"], ...rules });
          return { token, urlOptions: { ...rules, addRandomSuffix: false, allowOverwrite: false } };
        },
      });
      return Response.json(result);
    }
    const result = await handleUpload({
      token: env.blobToken,
      body: body as HandleUploadBody,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload, multipart) => ({
        ...(await check(pathname, clientPayload, multipart)),
        addRandomSuffix: false,
        allowOverwrite: false,
      }),
      onUploadCompleted: async () => {},
    });
    return Response.json(result);
  } catch (error) {
    console.error("Upload failed:", error instanceof Error ? error.message : error);
    return Response.json({ error: "Upload failed." }, { status: 400 });
  }
}
