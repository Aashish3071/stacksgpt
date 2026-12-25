import { expect, it, vi } from "vitest";
import { missing } from "@/lib/missing";

it("a side number that cannot be read is logged and left out, not thrown", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const counts: Map<string, number> = await Promise.reject<Map<string, number>>(new Error("down")).catch(missing("unread count"));
  expect(counts.get("site") ?? 0).toBe(0);
  expect(log).toHaveBeenCalledOnce();
});
