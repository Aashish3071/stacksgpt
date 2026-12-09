import { describe, expect, it } from "vitest";
import { cleanCode, cleanEmail, emailOnDomain, newCode, phoneTarget, websiteDomain } from "@/lib/ownership/rules";
import { ownershipCodeEmail } from "@/lib/email";
import { UI_LOCALES } from "@/lib/i18n/locales";

describe("listing phone", () => {
  it("uses the international number in E.164 form", () => {
    expect(phoneTarget("+44 20 7946 0958", "020 7946 0958")).toBe("+442079460958");
    expect(phoneTarget("+1 415-555-2671")).toBe("+14155552671");
  });
  it("gives up without a usable number", () => {
    expect(phoneTarget(undefined, undefined)).toBeNull();
    expect(phoneTarget("12")).toBeNull();
  });
});

describe("website domain", () => {
  it("takes the business's own domain", () => {
    expect(websiteDomain("https://www.smilepark.co.uk/book?x=1")).toBe("smilepark.co.uk");
    expect(websiteDomain("http://shop.bakery.de")).toBe("shop.bakery.de");
    expect(websiteDomain("bakery.fr")).toBe("bakery.fr");
  });
  it("ignores shared hosts and nonsense", () => {
    expect(websiteDomain("https://www.facebook.com/smilepark")).toBeNull();
    expect(websiteDomain("https://smilepark.wixsite.com/home")).toBeNull();
    expect(websiteDomain("https://smile-park.business.site")).toBeNull();
    expect(websiteDomain("https://linktr.ee/smile")).toBeNull();
    expect(websiteDomain("http://192.168.0.1")).toBeNull();
    expect(websiteDomain(undefined)).toBeNull();
    expect(websiteDomain("not a url")).toBeNull();
  });
});

describe("email on the business domain", () => {
  it("accepts addresses on the domain or a parent of it", () => {
    expect(emailOnDomain("info@smilepark.co.uk", "smilepark.co.uk")).toBe(true);
    expect(emailOnDomain("Anna@SmilePark.co.uk ", "smilepark.co.uk")).toBe(true);
    expect(emailOnDomain("owner@bakery.de", "shop.bakery.de")).toBe(true);
  });
  it("rejects other domains, look-alikes, bare suffixes and free mail", () => {
    expect(emailOnDomain("info@smilepark.com", "smilepark.co.uk")).toBe(false);
    expect(emailOnDomain("info@evilsmilepark.co.uk", "smilepark.co.uk")).toBe(false);
    expect(emailOnDomain("x@co.uk", "smilepark.co.uk")).toBe(false);
    expect(emailOnDomain("smilepark@gmail.com", "gmail.com")).toBe(false);
    expect(emailOnDomain("info@shop.bakery.de", "bakery.de")).toBe(false);
    expect(emailOnDomain("nope", "bakery.de")).toBe(false);
  });
  it("cleans addresses", () => {
    expect(cleanEmail(" A@B.CO ")).toBe("a@b.co");
    expect(cleanEmail("a b@c.de")).toBeNull();
    expect(cleanEmail(42)).toBeNull();
  });
});

describe("codes", () => {
  it("are six digits", () => {
    for (let i = 0; i < 50; i++) expect(newCode()).toMatch(/^\d{6}$/);
  });
  it("accept what people type", () => {
    expect(cleanCode(" 123 456 ")).toBe("123456");
    expect(cleanCode("12")).toBeNull();
    expect(cleanCode(null)).toBeNull();
  });
  it("are emailed in every language", () => {
    for (const locale of UI_LOCALES) {
      const mail = ownershipCodeEmail("042917", "Smile & Park", locale);
      expect(mail.subject).toContain("Smile & Park");
      expect(mail.html).toContain("042917");
      expect(mail.html).toContain("Smile &amp; Park");
      expect(mail.text).toContain("042917");
    }
  });
});
