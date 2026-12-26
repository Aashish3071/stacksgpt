import { describe, expect, it } from "vitest";
import { templateContent } from "@/lib/sites/categories";
import { fullNumber, suggestedWhatsapp, whatsappFromMessage } from "@/lib/sites/whatsapp";

const place = { country: "in", phone: "821-8730046" };
const content = () => structuredClone(templateContent("dentist", { name: "Smile" }));

describe("WhatsApp number", () => {
  it("reads a local number in the business's country", () => {
    expect(fullNumber("821-8730046", place)).toBe("+918218730046");
    expect(fullNumber("+44 7700 900123", place)).toBe("+447700900123");
    expect(fullNumber("12", place)).toBeUndefined();
    expect(suggestedWhatsapp(content(), place)).toBe("+918218730046");
  });

  it("takes the number from a chat request, or the business's own", () => {
    const c = content();
    expect(whatsappFromMessage("Add whatsapp button too along with call button", c, place)).toBe("+918218730046");
    expect(whatsappFromMessage("My WhatsApp number is 98765 43210", c, place)).toBe("+919876543210");
    expect(whatsappFromMessage("Make the hero darker", c, place)).toBeUndefined();
    expect(whatsappFromMessage("Remove the WhatsApp button", c, place)).toBeUndefined();
    // A number already set is only changed by a new one.
    c.contact.whatsapp = "+919876543210";
    expect(whatsappFromMessage("Make the WhatsApp button bigger", c, place)).toBeUndefined();
    expect(whatsappFromMessage("Change WhatsApp to +91 82187 30046", c, place)).toBe("+918218730046");
  });
});
