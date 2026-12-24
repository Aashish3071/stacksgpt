import { describe, expect, it } from "vitest";
import { dnsRecordsFor, isApex, isOwnHost, normalizeDomain, recordName, twinDomain } from "@/lib/domains/names";

describe("owners' own domains", () => {
  it("cleans up what owners type", () => {
    expect(normalizeDomain("https://www.SmilePark.co.uk/contact")).toEqual({ ok: true, domain: "www.smilepark.co.uk" });
    expect(normalizeDomain(" smilepark.com. ")).toEqual({ ok: true, domain: "smilepark.com" });
  });

  it("rejects things that are not domains, and our own addresses", () => {
    for (const bad of ["", "smile park", "localhost", "smilepark", "-bad-.com", "smile-park.stacksgpt.com", "stacksgpt.com"]) {
      expect(normalizeDomain(bad).ok, bad).toBe(false);
    }
  });

  it("tells root domains from subdomains, including two-part endings", () => {
    expect(isApex("smilepark.com")).toBe(true);
    expect(isApex("smilepark.co.uk")).toBe(true);
    expect(isApex("smilepark.com.au")).toBe(true);
    expect(isApex("www.smilepark.com")).toBe(false);
    expect(isApex("www.smilepark.co.uk")).toBe(false);
  });

  it("gives an A record for a root domain and a CNAME for a subdomain", () => {
    expect(dnsRecordsFor("smilepark.com")).toEqual([{ type: "A", name: "@", value: "76.76.21.21" }]);
    expect(dnsRecordsFor("www.smilepark.co.uk")).toEqual([{ type: "CNAME", name: "www", value: "cname.vercel-dns.com" }]);
    expect(dnsRecordsFor("book.smile.example.org")[0]).toMatchObject({ type: "CNAME", name: "book.smile" });
  });

  it("accepts names with accents, as DNS and browsers send them", () => {
    expect(normalizeDomain("www.Müller-Zahnarzt.de")).toEqual({ ok: true, domain: "www.xn--mller-zahnarzt-gsb.de" });
  });

  it("names records the way domain providers ask for them", () => {
    expect(recordName("_vercel.smilepark.com")).toBe("_vercel");
    expect(recordName("_vercel.smilepark.co.uk")).toBe("_vercel");
    expect(recordName("smilepark.co.uk")).toBe("@");
  });

  it("pairs www with the bare domain, and leaves other subdomains alone", () => {
    expect(twinDomain("www.smilepark.co.uk")).toBe("smilepark.co.uk");
    expect(twinDomain("smilepark.com")).toBe("www.smilepark.com");
    expect(twinDomain("book.smilepark.com")).toBeNull();
  });

  it("knows which hosts are StacksGPT's own", () => {
    expect(isOwnHost("stacksgpt.com")).toBe(true);
    expect(isOwnHost("www.stacksgpt.com")).toBe(true);
    expect(isOwnHost("smile.stacksgpt.com")).toBe(true);
    expect(isOwnHost("localhost:3000")).toBe(true);
    expect(isOwnHost("my-app-git-main.vercel.app")).toBe(true);
    expect(isOwnHost("www.smilepark.co.uk")).toBe(false);
  });
});
