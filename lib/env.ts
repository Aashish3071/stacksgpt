import "server-only";

/**
 * Server-side configuration. Every external service is optional in
 * development: without a key the builder runs in demo mode with sample
 * businesses and a local sign-in, so the whole flow can be tried offline.
 */
function read(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

/**
 * The Blob store's token. Vercel names it BLOB_READ_WRITE_TOKEN unless the
 * store was connected with a custom prefix (e.g. MYSTORE_READ_WRITE_TOKEN),
 * so any *_READ_WRITE_TOKEN holding a Blob token counts.
 */
function blobToken(): string | undefined {
  const named = read("BLOB_READ_WRITE_TOKEN");
  if (named) return named;
  for (const key of Object.keys(process.env).sort()) {
    const value = key.endsWith("READ_WRITE_TOKEN") ? read(key) : undefined;
    if (value?.startsWith("vercel_blob_rw_")) return value;
  }
  return undefined;
}

export const env = {
  databaseUrl: read("DATABASE_URL"),
  authSecret: read("BETTER_AUTH_SECRET"),
  appUrl: (read("NEXT_PUBLIC_APP_URL") ?? "http://localhost:3000").replace(/\/+$/, ""),
  googleClientId: read("GOOGLE_CLIENT_ID"),
  googleClientSecret: read("GOOGLE_CLIENT_SECRET"),
  mapsApiKey: read("GOOGLE_MAPS_API_KEY"),
  freemodelApiKey: read("FREEMODEL_API_KEY"),
  // FreeModel's OpenAI-compatible endpoint and model. Override if their
  // dashboard shows different values.
  freemodelBaseUrl: (read("FREEMODEL_BASE_URL") ?? "https://freemodel.in/v1").replace(/\/+$/, ""),
  freemodelModel: read("FREEMODEL_MODEL") ?? "gpt-6-luna",
  /** Optional: used for a page when the main model keeps answering 5xx or 429. Unset: no fallback. */
  freemodelFallbackModel: read("FREEMODEL_FALLBACK_MODEL"),
  // A second key and model for paid plans' website building (e.g. Claude Opus 5.5).
  // Both must be set; otherwise every plan uses the key and model above.
  freemodelPremiumApiKey: read("FREEMODEL_PREMIUM_API_KEY"),
  freemodelPremiumModel: read("FREEMODEL_PREMIUM_MODEL"),
  // FreeModel's image model (paid per image from the FreeModel balance).
  freemodelImageModel: read("FREEMODEL_IMAGE_MODEL") ?? "sunburst-2.5",
  // Google's Gemini image model ("Nano Banana"). With a key, AI pictures are
  // made there instead of FreeModel (about $0.039 a picture for 2.5 Flash Image).
  geminiApiKey: read("GEMINI_API_KEY"),
  geminiImageModel: read("GEMINI_IMAGE_MODEL") ?? "gemini-2.5-flash-image",
  // Vercel AI Gateway (AI SDK). With a key, pictures are made first by this
  // model (Recraft V4.1 Flash, about a second and $0.007 a picture); FreeModel
  // or Gemini stay as the fallback when the gateway fails.
  gatewayApiKey: read("AI_GATEWAY_API_KEY"),
  gatewayImageModel: read("AI_GATEWAY_IMAGE_MODEL") ?? "recraft/recraft-v4.1-flash-v2",
  // Sign-in emails are sent through Resend (resend.com).
  resendApiKey: read("RESEND_API_KEY"),
  /** Serper.dev: Google web and Maps results for the SEO check's positions. */
  serperApiKey: read("SERPER_API_KEY"),
  /** The model the SEO check's review runs on; the standard FreeModel model when unset. */
  seoModel: read("FREEMODEL_SEO_MODEL"),
  /** Vercel Cron sends it as a bearer token to /api/cron/*. */
  cronSecret: read("CRON_SECRET"),
  emailFrom: read("EMAIL_FROM") ?? "StacksGPT <support@stacksgpt.com>",
  // Vercel Blob store for files owners attach in chat (photos, documents).
  // Vercel sets this when a Blob store is connected to the project.
  blobToken: blobToken(),
  // Newer Blob stores have no token: the app signs in with Vercel's OIDC
  // token (set per request on Vercel) and this store id.
  blobStoreId: read("BLOB_STORE_ID"),
  // Twilio Verify sends the listing-ownership code by text or phone call.
  twilioAccountSid: read("TWILIO_ACCOUNT_SID"),
  twilioAuthToken: read("TWILIO_AUTH_TOKEN"),
  twilioVerifyServiceSid: read("TWILIO_VERIFY_SERVICE_SID"),
  isProduction: process.env.NODE_ENV === "production",
  // Accounts that may read reports and take websites offline (/studio/reports), comma-separated emails.
  adminEmails: (read("ADMIN_EMAILS") ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean),
  // Accounts that may use the model lab (/studio/lab), comma-separated emails.
  labEmails: (read("LAB_EMAILS") ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean),
};

/** Attaching photos and documents in chat needs a Blob store. */
export const uploadsEnabled = Boolean(blobToken() || read("BLOB_STORE_ID"));

/** True when the store has no read-write token, so uploads use presigned URLs. */
export const blobPresigned = !blobToken() && Boolean(read("BLOB_STORE_ID"));

/** Google sign-in is offered only when both OAuth values are present. */
export const googleSignInEnabled = Boolean(env.googleClientId && env.googleClientSecret);

/**
 * Sign-in by email link. Production needs RESEND_API_KEY; in development
 * the link is printed in the server log when no key is set.
 */
export const emailSignInEnabled = Boolean(env.resendApiKey) || !env.isProduction;

/** Email/password sign-in for local development only. Never on in production. */
export const devSignInEnabled = !env.isProduction && read("DEV_SIGN_IN") === "1";

/**
 * Without a Maps key, lookups return sample businesses instead of real ones.
 * Production never falls back to samples: it reports that lookups are off.
 */
export const placesDemoMode = !env.mapsApiKey && !env.isProduction;

/**
 * A stand-in model for development and tests (AI_FAKE=1). It never calls
 * FreeModel, so the key is spent only on real owners. Never on in production.
 */
export const aiFake = !env.isProduction && read("AI_FAKE") === "1";

/** Without a FreeModel key (or the stand-in), website copy comes from category templates. */
export const aiCopyEnabled = aiFake || Boolean(env.freemodelApiKey);

export function requireEnv(value: string | undefined, name: string): string {
  if (!value) throw new Error(`${name} is not set. See .env.example.`);
  return value;
}

/**
 * AI images need the FreeModel key and somewhere to keep the images (the
 * Blob store), since the image service's own links expire. FREEMODEL_IMAGES=off
 * switches them off.
 */
export const aiImagesEnabled = aiFake || Boolean((read("FREEMODEL_API_KEY") || read("GEMINI_API_KEY") || read("AI_GATEWAY_API_KEY")) && (blobToken() || read("BLOB_STORE_ID"))) && read("FREEMODEL_IMAGES") !== "off";

/**
 * Codes to the listing's phone go through Twilio Verify. In development
 * without Twilio the code is printed in the server log instead.
 */
export const phoneVerifyEnabled = Boolean(env.twilioAccountSid && env.twilioAuthToken && env.twilioVerifyServiceSid);

/**
 * Proof that the owner runs the business on the Google listing before
 * publishing (lib/ownership). Off for launch: anyone with the link can
 * build and publish. REQUIRE_LISTING_VERIFICATION=1 turns it back on.
 * Own domains still need their DNS check (lib/domains), whatever this says.
 */
export const listingVerificationRequired = read("REQUIRE_LISTING_VERIFICATION") === "1";
