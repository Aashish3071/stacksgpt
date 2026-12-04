import assert from "node:assert";
import { parseGoogleUrl, resolveInput, ResolveError } from "../../lib/builder/resolve-link";

type Hop = Record<string, { status: number; location?: string }>;

function fakeFetch(hops: Hop) {
  const calls: string[] = [];
  const impl = async (url: string, init: RequestInit) => {
    calls.push(url);
    assert.strictEqual(init.redirect, "manual", "Redirects must be followed manually.");
    const hop = hops[url];
    if (!hop) throw new Error(`Unexpected fetch: ${url}`);
    return new Response(null, {
      status: hop.status,
      headers: hop.location ? { location: hop.location } : {},
    });
  };
  return { impl, calls };
}

async function rejects(p: Promise<unknown>, code: string) {
  await assert.rejects(p, (e: unknown) => e instanceof ResolveError && e.code === code);
}

async function run() {
  console.log("Running builder link resolver tests...");

  // Full Maps place URL with viewport and pin coordinates: pin wins.
  assert.deepStrictEqual(
    parseGoogleUrl(
      new URL(
        "https://www.google.com/maps/place/Smile+Dental+Clinic/@18.5074,73.8077,17z/data=!3m1!4b1!4m6!3m5!1s0x3bc2bf:0x1a2b!8m2!3d18.5079!4d73.8101!16s%2Fg%2F11abc",
      ),
    ),
    { kind: "text", text: "Smile Dental Clinic", bias: { lat: 18.5079, lng: 73.8101 } },
  );

  // Viewport only.
  assert.deepStrictEqual(
    parseGoogleUrl(new URL("https://www.google.co.in/maps/place/Calm+Minds+Therapy/@19.07,72.87,15z")),
    { kind: "text", text: "Calm Minds Therapy", bias: { lat: 19.07, lng: 72.87 } },
  );

  // Percent-encoded names.
  assert.deepStrictEqual(
    parseGoogleUrl(new URL("https://www.google.com/maps/place/Studio%20Arc%20%26%20Co/@12.9,77.6,16z")),
    { kind: "text", text: "Studio Arc & Co", bias: { lat: 12.9, lng: 77.6 } },
  );

  // Explicit place ids.
  assert.deepStrictEqual(
    parseGoogleUrl(new URL("https://www.google.com/maps/search/?api=1&query=x&query_place_id=ChIJN1t_tDeuEmsRUsoyG83frY4")),
    { kind: "placeId", placeId: "ChIJN1t_tDeuEmsRUsoyG83frY4" },
  );
  assert.deepStrictEqual(
    parseGoogleUrl(new URL("https://maps.google.com/?q=place_id:ChIJN1t_tDeuEmsRUsoyG83frY4")),
    { kind: "placeId", placeId: "ChIJN1t_tDeuEmsRUsoyG83frY4" },
  );

  // Google search / knowledge panel URL.
  assert.deepStrictEqual(
    parseGoogleUrl(new URL("https://www.google.com/search?q=Smile+Dental+Kothrud&kgmid=/g/11abc")),
    { kind: "text", text: "Smile Dental Kothrud" },
  );

  // Coordinates-only and cid-only URLs are not searchable.
  assert.strictEqual(parseGoogleUrl(new URL("https://www.google.com/maps?q=18.5,73.8")), null);
  assert.strictEqual(parseGoogleUrl(new URL("https://maps.google.com/?cid=1234567890")), null);

  // Consent interstitial unwraps to the real URL.
  assert.deepStrictEqual(
    parseGoogleUrl(
      new URL(
        "https://consent.google.com/m?continue=" +
          encodeURIComponent("https://www.google.com/maps/place/Smile+Dental/@18.5,73.8,17z"),
      ),
    ),
    { kind: "text", text: "Smile Dental", bias: { lat: 18.5, lng: 73.8 } },
  );

  // Plain text never touches the network.
  {
    const { impl, calls } = fakeFetch({});
    assert.deepStrictEqual(await resolveInput("  Smile Dental   Kothrud Pune ", impl), {
      kind: "text",
      text: "Smile Dental Kothrud Pune",
    });
    assert.strictEqual(calls.length, 0);
  }

  // Full Google URL is parsed locally, no fetch.
  {
    const { impl, calls } = fakeFetch({});
    const r = await resolveInput("https://www.google.com/maps/place/Smile+Dental/@18.5,73.8,17z", impl);
    assert.strictEqual(r.kind, "text");
    assert.strictEqual(calls.length, 0);
  }

  // Scheme-less paste.
  {
    const { impl } = fakeFetch({
      "https://maps.app.goo.gl/AbC123": {
        status: 302,
        location: "https://www.google.com/maps/place/Smile+Dental/@18.5,73.8,17z",
      },
    });
    const r = await resolveInput("maps.app.goo.gl/AbC123", impl);
    assert.deepStrictEqual(r, { kind: "text", text: "Smile Dental", bias: { lat: 18.5, lng: 73.8 } });
  }

  // Short link: one hop then parsed locally.
  {
    const { impl, calls } = fakeFetch({
      "https://maps.app.goo.gl/AbC123": {
        status: 302,
        location: "https://www.google.com/maps/place/Smile+Dental/@18.5,73.8,17z",
      },
    });
    await resolveInput("https://maps.app.goo.gl/AbC123", impl);
    assert.deepStrictEqual(calls, ["https://maps.app.goo.gl/AbC123"]);
  }

  // g.page chains through goo.gl.
  {
    const { impl } = fakeFetch({
      "https://g.page/smile-dental-pune": { status: 301, location: "https://goo.gl/maps/xyz" },
      "https://goo.gl/maps/xyz": {
        status: 302,
        location: "https://www.google.com/maps?q=place_id:ChIJN1t_tDeuEmsRUsoyG83frY4",
      },
    });
    assert.deepStrictEqual(await resolveInput("https://g.page/smile-dental-pune", impl), {
      kind: "placeId",
      placeId: "ChIJN1t_tDeuEmsRUsoyG83frY4",
    });
  }

  // g.co/kgs knowledge-panel share.
  {
    const { impl } = fakeFetch({
      "https://g.co/kgs/Ab12": { status: 302, location: "https://www.google.com/search?q=Studio+Arc+Pune&kgmid=/g/1" },
    });
    assert.deepStrictEqual(await resolveInput("https://g.co/kgs/Ab12", impl), {
      kind: "text",
      text: "Studio Arc Pune",
    });
  }

  // SSRF guard: redirect off the allowlist is refused, and never fetched.
  {
    const { impl, calls } = fakeFetch({
      "https://maps.app.goo.gl/evil": { status: 302, location: "http://169.254.169.254/latest/meta-data" },
    });
    await rejects(resolveInput("https://maps.app.goo.gl/evil", impl), "UNSUPPORTED_HOST");
    assert.deepStrictEqual(calls, ["https://maps.app.goo.gl/evil"]);
  }

  // Non-Google URL is refused without fetching.
  {
    const { impl, calls } = fakeFetch({});
    await rejects(resolveInput("https://example.com/maps/place/x", impl), "UNSUPPORTED_HOST");
    assert.strictEqual(calls.length, 0);
  }

  // Non-http redirect scheme refused.
  {
    const { impl } = fakeFetch({ "https://goo.gl/a": { status: 302, location: "file:///etc/passwd" } });
    await rejects(resolveInput("https://goo.gl/a", impl), "UNSUPPORTED_HOST");
  }

  // Redirect loop.
  {
    const { impl } = fakeFetch({
      "https://goo.gl/a": { status: 302, location: "https://goo.gl/b" },
      "https://goo.gl/b": { status: 302, location: "https://goo.gl/a" },
    });
    await rejects(resolveInput("https://goo.gl/a", impl), "TOO_MANY_REDIRECTS");
  }

  // Short link that doesn't redirect, and unreadable final URL.
  {
    const { impl } = fakeFetch({ "https://goo.gl/dead": { status: 404 } });
    await rejects(resolveInput("https://goo.gl/dead", impl), "UNREADABLE_LINK");
    await rejects(resolveInput("https://maps.google.com/?cid=123", fakeFetch({}).impl), "UNREADABLE_LINK");
  }

  // Network failure.
  await rejects(
    resolveInput("https://goo.gl/x", async () => {
      throw new Error("ECONNRESET");
    }),
    "FETCH_FAILED",
  );

  await rejects(resolveInput("   "), "EMPTY");

  console.log("✔ builder link resolver tests passed");
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
