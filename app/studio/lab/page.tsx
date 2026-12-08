import { StudioHeader } from "@/components/studio/StudioHeader";
import { LabClient, type LabRun } from "@/components/studio/LabClient";
import { listModels } from "@/lib/ai/freemodel";
import { requireUser } from "@/lib/auth";
import { aiCopyEnabled, env } from "@/lib/env";
import { BENCHMARKS, blindOrder, canUseLab, RUBRIC } from "@/lib/lab";
import { getPlace } from "@/lib/places/client";
import { listLabSites } from "@/lib/sites/store";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Model lab" };
export const dynamic = "force-dynamic";
// Each test build runs as its own request and can take up to about four and a half minutes.
export const maxDuration = 300;

export default async function LabPage() {
  const user = await requireUser("/studio/lab");
  if (!canUseLab(user)) {
    return (
      <>
        <StudioHeader user={user} />
        <main className="st-wrap st-page st-narrow">
          <div className="st-card st-flow-card">
            <h1>Model lab</h1>
            <p className="st-lead">The model lab is not switched on for this account. Add your sign-in email to LAB_EMAILS in Vercel and redeploy.</p>
          </div>
        </main>
      </>
    );
  }

  const [models, sites] = await Promise.all([listModels(), listLabSites(user.id)]);
  // Business names are read live from Google, never stored.
  const names = new Map<string, string>();
  await Promise.all(
    [...new Set(sites.map((s) => s.placeId))].map(async (id) => {
      const place = await getPlace(id, "en").catch(() => null);
      if (place) names.set(id, place.name);
    }),
  );

  const runs = new Map<string, LabRun>();
  for (const site of sites) {
    const lab = site.content.lab!;
    const run = runs.get(lab.run) ?? { run: lab.run, startedAt: site.createdAt.toISOString(), benchmarks: [] };
    runs.set(lab.run, run);
    let bench = run.benchmarks.find((b) => b.benchmark === lab.benchmark);
    if (!bench) {
      bench = { benchmark: lab.benchmark, name: names.get(site.placeId) ?? lab.benchmark, sites: [] };
      run.benchmarks.push(bench);
    }
    bench.sites.push({
      id: site.id,
      model: lab.model,
      status: lab.status,
      seconds: lab.seconds,
      reason: lab.reason,
      score: lab.score,
      note: lab.note,
    });
  }
  for (const run of runs.values()) for (const bench of run.benchmarks) bench.sites = blindOrder(bench.sites);

  return (
    <>
      <StudioHeader user={user} />
      <LabClient
        models={models}
        defaultModel={env.freemodelModel}
        benchmarks={BENCHMARKS}
        rubric={RUBRIC}
        runs={[...runs.values()].reverse()}
        aiOn={aiCopyEnabled}
      />
    </>
  );
}
