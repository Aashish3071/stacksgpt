import { describe, expect, it } from "vitest";
import { breakEven, customerPrice, rupeePrices, sellable, USD_INR } from "@/lib/domains/price";

const offer = (domain: string, price?: number, renewalPrice?: number, premium = false) => ({ domain, price, renewalPrice, premium });

describe("domain prices in rupees", () => {
  it("are the prices the owner approved", () => {
    expect(rupeePrices(offer("a.com", 11.9, 11.9), USD_INR)).toEqual({ first: 1399, renewal: 1699 });
    expect(rupeePrices(offer("a.ai", 160, 160), USD_INR)?.first).toBe(18599);
  });

  it("never lose money, whatever the cost, the rate and the charges on top", () => {
    for (let usd = 0.5; usd <= 250; usd += 0.37) {
      for (const rate of [USD_INR, 97.3, 110, 139]) {
        for (const when of ["first", "renewal"] as const) {
          const price = customerPrice(usd, rate, when);
          // What is left after Razorpay's fee covers Vercel's price, its GST and the card conversion.
          expect(price * (1 - 0.02 * 1.18)).toBeGreaterThanOrEqual(usd * rate * 1.18 * 1.035 - 1e-6);
          expect(price).toBeGreaterThanOrEqual(breakEven(usd, rate));
          expect(price % 100).toBe(99);
        }
      }
    }
  });

  it("base the later years on the renewal cost, not on a cheap first year", () => {
    const { first, renewal } = rupeePrices(offer("a.store", 1.49, 44), USD_INR)!;
    expect(first).toBeLessThan(300);
    expect(renewal).toBeGreaterThan(breakEven(44, USD_INR));
  });

  it("are not offered for premium, unpriced, costly or unusual names", () => {
    expect(sellable(offer("a.com", 11.9, 11.9))).toBe(true);
    for (const o of [offer("a.com", 11.9, 11.9, true), offer("a.com"), offer("a.com", 11.9), offer("a.com", 900, 900), offer("a.in", 9, 9), offer("a.co.uk", 9, 9)]) expect(sellable(o)).toBe(false);
  });
});
