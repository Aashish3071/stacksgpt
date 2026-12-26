import { describe, expect, it } from "vitest";
import type { Place } from "@/lib/places/types";
import { renderCustom } from "@/lib/sites/custom";
import { templateContent } from "@/lib/sites/categories";
import { fullNumber, hideCallFromMessage, phoneFromMessage, suggestedWhatsapp, whatsappFromMessage } from "@/lib/sites/whatsapp";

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

  it("uses the owner's call number everywhere the page shows the listing's", () => {
    const c = content();
    c.code = { fonts: [], css: "", html: `<a href="{{call_href}}">{{phone}}</a><a href="tel:+918218730046">Call 821-8730046</a><a href="tel:112">SOS</a>` };
    const site = { ...place, internationalPhone: "+91 82187 30046", id: "p", name: "Smile", photos: [], reviews: [] } as unknown as Place;
    expect(renderCustom(site, c).body.match(/tel:8218730046/g)).toHaveLength(2);
    c.contact.phone = "98765 43210";
    const { body } = renderCustom(site, c);
    expect(body).not.toMatch(/8218730046|821-8730046/);
    expect(body.match(/href="tel:9876543210"/g)).toHaveLength(3);
    expect(body).toContain("Call 98765 43210");
    expect(body).toContain("tel:112");
  });

  it("reads a new call number from the chat, apart from the WhatsApp one", () => {
    const c = content();
    expect(phoneFromMessage("Change my phone number from 821-8730046 to 98765 43210", place)).toBe("98765 43210");
    expect(phoneFromMessage("My WhatsApp number is 98765 43210", place)).toBeUndefined();
    expect(phoneFromMessage("Make the phone number bigger", place)).toBeUndefined();
    const both = "My call number is 98765 43210 and WhatsApp is 91234 56789";
    expect(phoneFromMessage(both, place)).toBe("98765 43210");
    expect(whatsappFromMessage(both, c, place)).toBe("+919123456789");
  });

  it("never shows WhatsApp on a plan without it, even when saved or typed into the page", () => {
    const c = content();
    c.contact.whatsapp = "+918218730046";
    c.code = {
      fonts: [],
      css: "",
      html: `<a data-part="whatsapp" class="k-btn" href="{{whatsapp_href}}">One</a><a style="position:fixed" href="https://wa.me/918218730046">Two</a><a href="https://api.whatsapp.com/send?phone=918218730046">Three</a><a href="{{call_href}}">Call</a>`,
    };
    const site = { ...place, id: "p", name: "Smile", photos: [], reviews: [] } as unknown as Place;
    const free = renderCustom(site, c, "smile", { whatsappButton: false }).body;
    expect(free).not.toMatch(/wa\.me|whatsapp|One|Two|Three/i);
    expect(free).toContain("sg-fab-call");
    expect(renderCustom(site, c, "smile", { whatsappButton: true }).body).toMatch(/One[\s\S]*sg-fab-wa/);
  });
});
