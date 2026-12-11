import { beforeEach, describe, expect, it, vi } from "vitest";

const execute = vi.fn();
vi.mock("@/lib/db", () => ({ getDb: () => ({ execute }) }));
vi.mock("@/lib/spend-alert", () => ({ checkSpend: vi.fn(async () => {}) }));

const { blockSize, reserveServiceCall, resetServiceUsage } = await import("@/lib/usage");

const granted = (n: number, used = n) => [{ granted: n, used }];

beforeEach(() => {
  execute.mockReset();
  resetServiceUsage();
  vi.useRealTimers();
  delete process.env.STACKS_DAILY_AI_LIMIT;
});

describe("service caps", () => {
  it("take about 1% of the cap at a time, between 1 and 25 calls", () => {
    expect(blockSize(100)).toBe(1);
    expect(blockSize(300)).toBe(3);
    expect(blockSize(2_000)).toBe(20);
    expect(blockSize(5_000)).toBe(25);
  });

  it("hand out a block from memory and ask the database once per block", async () => {
    execute.mockResolvedValueOnce(granted(3)).mockResolvedValueOnce(granted(3, 6));
    for (let i = 0; i < 4; i++) expect(await reserveServiceCall("ai")).toBe(true);
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it("let callers that arrive together share one database call", async () => {
    execute.mockResolvedValueOnce(granted(3));
    const results = await Promise.all([1, 2, 3].map(() => reserveServiceCall("ai")));
    expect(results).toEqual([true, true, true]);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("refuse once the day's cap is reached, and stop asking for a minute", async () => {
    execute.mockResolvedValue([]);
    expect(await reserveServiceCall("ai")).toBe(false);
    const asked = execute.mock.calls.length;
    expect(await reserveServiceCall("ai")).toBe(false);
    expect(execute).toHaveBeenCalledTimes(asked);
  });

  it("try the database 3 times, then refuse without a retry loop", async () => {
    execute.mockRejectedValue(new Error("down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await reserveServiceCall("email")).toBe(false);
    expect(execute).toHaveBeenCalledTimes(3);
    expect(await reserveServiceCall("email")).toBe(false);
    expect(execute).toHaveBeenCalledTimes(3);
  });

  it("refuse a service whose limit is switched off", async () => {
    process.env.STACKS_DAILY_AI_LIMIT = "0";
    expect(await reserveServiceCall("ai")).toBe(false);
    expect(execute).not.toHaveBeenCalled();
  });
});
