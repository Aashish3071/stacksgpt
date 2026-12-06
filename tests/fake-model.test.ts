import { describe, expect, it } from "vitest";
import { fakeCompletion } from "@/lib/ai/fake";
import { demoPlace } from "@/lib/places/demo";
import { factsFor, parseDraft } from "@/lib/sites/copy";
import { templateContent } from "@/lib/sites/categories";

const place = demoPlace("demo-smile-studio-dental")!;

describe("stand-in model", () => {
  it("writes a draft in the expected shape", async () => {
    const reply = await fakeCompletion([
      { role: "system", content: "You write website copy." },
      { role: "user", content: `Write the first draft.\n\nFacts from the Google listing:\n${JSON.stringify(factsFor(place, "dentist"), null, 2)}` },
    ]);
    expect(parseDraft(reply)?.headline).toContain(place.name);
  });

  it("asks for a WhatsApp number, then adds the button", async () => {
    const site = templateContent("dentist", { name: place.name, area: place.area });
    const chat = (request: string) =>
      fakeCompletion([
        { role: "system", content: 'Reply with {"reply": string, "site": object or null}' },
        { role: "user", content: `The website now:\n${JSON.stringify(site)}\n\nMy request: ${request}` },
      ]).then((t) => JSON.parse(t));

    expect((await chat("Put a WhatsApp button at the top")).site).toBeNull();
    const added = await chat("My WhatsApp number is +44 7700 900123");
    expect(added.site.contact.whatsapp).toBe("+44 7700 900123");
    expect(added.site.hero.primaryAction).toBe("whatsapp");
  });
});
