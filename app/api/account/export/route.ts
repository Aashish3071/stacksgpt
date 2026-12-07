import { exportAccount } from "@/lib/account";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** "Download my data": everything we hold about the signed-in owner, as JSON. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Please sign in.", { status: 401 });
  const data = await exportAccount(user.id);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="stacksgpt-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "cache-control": "no-store",
    },
  });
}
