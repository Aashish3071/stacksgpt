import { describe, expect, it } from "vitest";
import { CREDIT_PACKS, creditPack, packShare } from "@/lib/plans";
import { MIN_PAISE, packAmount } from "@/lib/billing/razorpay";

describe("credit packs", () => {
  it("are the owner's two rupee packs", () => {
    expect(CREDIT_PACKS.map((p) => [p.credits, p.price.INR])).toEqual([
      [20, 99],
      [60, 249],
    ]);
  });

  it("are found only by their exact size", () => {
    expect(creditPack(20)?.price.INR).toBe(99);
    expect(creditPack(60)?.price.INR).toBe(249);
    expect(creditPack(21)).toBeNull();
    expect(creditPack("20")).toBeNull();
    expect(creditPack(undefined)).toBeNull();
  });

  it("are charged in paise from the price list, never from the browser", () => {
    expect(packAmount(20)).toBe(9900);
    expect(packAmount(60)).toBe(24900);
    expect(packAmount(1000)).toBeNull();
    expect(packAmount("60")).toBeNull();
    expect(packAmount(20)!).toBeGreaterThanOrEqual(MIN_PAISE);
  });
});

describe("packShare", () => {
  it("takes nothing while the plan's own credits last", () => {
    expect(packShare(0, 10, 1)).toBe(0);
    expect(packShare(8, 10, 2)).toBe(0);
  });

  it("takes only the part past the plan's credits", () => {
    expect(packShare(9, 10, 3)).toBe(2);
    expect(packShare(10, 10, 1)).toBe(1);
    expect(packShare(15, 10, 4)).toBe(4);
  });

  it("gives back to packs first when credits are handed back", () => {
    expect(packShare(12, 10, -3)).toBe(-2);
    expect(packShare(15, 10, -2)).toBe(-2);
    expect(packShare(9, 10, -1)).toBe(0);
  });

  it("balances out: taking and handing back the same credits nets to zero", () => {
    for (const used of [0, 5, 9, 10, 14]) {
      for (const n of [1, 2, 4]) {
        expect(packShare(used, 10, n) + packShare(used + n, 10, -n)).toBe(0);
      }
    }
  });
});
