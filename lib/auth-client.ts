"use client";

import { magicLinkClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/** Same-origin client: the auth API lives at /api/auth on the app host. */
export const authClient = createAuthClient({ plugins: [magicLinkClient()] });
