import { describe, expect, it } from "vitest";
import type { Place } from "@/lib/places/types";
import { renderCustom } from "@/lib/sites/custom";
import { templateContent } from "@/lib/sites/categories";
import { fullNumber, hideCallFromMessage, suggestedWhatsapp, whatsappFromMessage } from "@/lib/sites/whatsapp";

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
    expect(whatsappFromMessage("Remove the call button and add WhatsApp", c, place)).toBe("+918218730046");
    expect(whatsappFromMessage("Replace the call button with WhatsApp", c, place)).toBe("+918218730046");
    // A number already set is only changed by a new one.
    c.contact.whatsapp = "+919876543210";
    expect(whatsappFromMessage("Make the WhatsApp button bigger", c, place)).toBeUndefined();
    expect(whatsappFromMessage("Change WhatsApp to +91 82187 30046", c, place)).toBe("+918218730046");
  });

  it("reads a request about the call button", () => {
    expect(hideCallFromMessage("Remove the call button and add WhatsApp")).toBe(true);
    expect(hideCallFromMessage("Replace the call button with WhatsApp")).toBe(true);
    expect(hideCallFromMessage("Bring the call button back")).toBe(false);
    expect(hideCallFromMessage("Add WhatsApp and remove the photo. Our call button is blue")).toBeUndefined();
    expect(hideCallFromMessage("Remove the WhatsApp button")).toBeUndefined();
  });

  it("shows WhatsApp as the floating button only, and can leave the call button out", () => {
    const c = content();
    c.contact.whatsapp = "+918218730046";
    c.code = {
      fonts: [],
      css: "",
      html: `<section data-part="hero"><a class="k-btn" href="{{call_href}}">Call</a><a class="k-btn" href="{{whatsapp_href}}">Hero chat</a><a href="{{whatsapp_href}}">Hero link</a></section><section data-part="visit"><a class="k-tile" href="{{whatsapp_href}}">Tile</a><a class="k-btn" data-part="whatsapp" href="{{whatsapp_href}}">Asked for</a></section>`,
    };
    const site = { ...place, id: "p", name: "Smile", photos: [], reviews: [] } as unknown as Place;
    const body = () => renderCustom(site, c, "smile", { whatsappButton: true }).body;
    expect(body()).not.toMatch(/Hero chat|Hero link/);
    expect(body()).toMatch(/Tile[\s\S]*Asked for/);
    expect(body()).toMatch(/sg-fab-wa[\s\S]*sg-fab-call/);
    c.contact.hideCall = true;
    expect(body()).toContain("sg-fab-wa");
    expect(body()).not.toContain("sg-fab-call");
    // Without the plan's WhatsApp button the call button comes back.
    expect(renderCustom(site, c, "smile", {}).body).toContain("sg-fab-call");
  });
});
