import { describe, expect, it } from "vitest";
import { namedPages, splitRequest } from "@/lib/sites/requests";

describe("requests for several pages", () => {
  it("finds the pages a message names", () => {
    const owner =
      "In treatment section, there is an treatment offer of hygiene and treatment dentistry - in that image is incorrect, I want you to create the image relevant to what treatment is explaining. Also create a pages of about and contact";
    expect(namedPages(owner).sort()).toEqual(["about", "contact"]);
    expect(namedPages("Add an About us page")).toEqual(["about"]);
    expect(namedPages("Change the contact page hours note and the services page heading").sort()).toEqual(["contact", "services"]);
  });

  it("does not take ordinary words for pages", () => {
    expect(namedPages("Write more about our treatments")).toEqual([]);
    expect(namedPages("Make the contact button bigger")).toEqual([]);
    expect(namedPages("Tell people about the page turn of the season")).toEqual([]);
  });

  it("keeps a message for this page whole", async () => {
    expect(await splitRequest("Make the headline bigger", "home")).toEqual({ here: "Make the headline bigger", others: [] });
    expect(await splitRequest("On the about page, add our story", "about")).toEqual({ here: "On the about page, add our story", others: [] });
  });
});

describe("the owner's page requests", () => {
  it("reads 'about us and contact us page' as two pages", () => {
    expect(namedPages("Now create an about us and contact us page").sort()).toEqual(["about", "contact"]);
  });
});
