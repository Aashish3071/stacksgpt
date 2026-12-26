import "server-only";
import { and, asc, count, eq, ilike, isNotNull, isNull, ne, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import type { Place } from "@/lib/places/types";
import { activePlan } from "@/lib/plans";
import { siteAddress } from "@/lib/sites/address";
import { SiteContentSchema, type CategoryId } from "@/lib/sites/content";
import { siteLanguage } from "@/lib/sites/languages";
import { citySlug, isCountry, summaryFrom, type ListingInput } from "./core";

/**
 * The directory's data. A business shows only while its site is
 * published, its owner left "listed" on, and it has a city and country.
 */

export type Listing = {
  siteId: string;
  slug: string;
  name: string;
  country: string;
  city: string;
  citySlug: string;
  area: string;
  summary: string;
  category: CategoryId;
  /** The site's first picture (AI-made or the owner's own, in our store), for cards. */
  photo: string | null;
  /** The live website: the owner's domain once it works, else {slug}.stacksgpt.com. */
  url: string;
  /** The site's main language ("en", "de", "hi"…). */
  language: string;
};

/** The owner's form, for the Studio. */
export type OwnListing = ListingInput & { exists: boolean };

const visible = and(
  eq(schema.directoryListing.listed, true),
  isNotNull(schema.site.publishedContent),
  isNull(schema.site.suspendedAt),
  isNotNull(schema.site.slug),
  ne(schema.directoryListing.citySlug, ""),
  ne(schema.directoryListing.country, ""),
);

const columns = {
  siteId: schema.directoryListing.siteId,
  name: schema.directoryListing.name,
  country: schema.directoryListing.country,
  city: schema.directoryListing.city,
  citySlug: schema.directoryListing.citySlug,
  area: schema.directoryListing.area,
  summary: schema.directoryListing.summary,
  slug: schema.site.slug,
  category: schema.site.publishedCategory,
  fallbackCategory: schema.site.category,
  content: schema.site.publishedContent,
  customDomain: schema.site.customDomain,
  customDomainVerifiedAt: schema.site.customDomainVerifiedAt,
  plan: schema.site.plan,
  planUntil: schema.site.planUntil,
  planInterval: schema.site.planInterval,
  domainUntil: schema.site.domainUntil,
  paddleSubscriptionId: schema.site.paddleSubscriptionId,
};

type Row = {
  siteId: string;
  name: string;
  country: string;
  city: string;
  citySlug: string;
  area: string;
  summary: string;
  slug: string | null;
  category: string | null;
  fallbackCategory: string;
  content: unknown;
  customDomain: string | null;
  customDomainVerifiedAt: Date | null;
  plan: string;
  planUntil: Date | null;
  planInterval: string | null;
  domainUntil: Date | null;
  paddleSubscriptionId: string | null;
};

function toListing(row: Row): Listing {
  const parsed = SiteContentSchema.safeParse(row.content);
  const photo = parsed.success ? (parsed.data.photos?.[0]?.url ?? null) : null;
  const language = parsed.success ? siteLanguage(parsed.data) : "en";
  const ownDomain = row.customDomain && row.customDomainVerifiedAt && activePlan(row).customDomain ? row.customDomain : null;
  return {
    siteId: row.siteId,
    slug: row.slug!,
    name: row.name,
    country: row.country,
    city: row.city,
    citySlug: row.citySlug,
    area: row.area,
    summary: row.summary,
    category: (row.category ?? row.fallbackCategory) as CategoryId,
    photo,
    url: ownDomain ? `https://${ownDomain}` : siteAddress(row.slug!),
    language,
  };
}

function listings() {
  return getDb().select(columns).from(schema.directoryListing).innerJoin(schema.site, eq(schema.site.id, schema.directoryListing.siteId));
}

const byName = asc(sql`lower(${schema.directoryListing.name})`);

/** Every city with businesses, with how many, largest first. */
export async function directoryCities(country?: string): Promise<{ country: string; city: string; citySlug: string; n: number }[]> {
  const rows = await getDb()
    .select({
      country: schema.directoryListing.country,
      citySlug: schema.directoryListing.citySlug,
      // The spelling most owners used.
      city: sql<string>`mode() within group (order by ${schema.directoryListing.city})`,
      n: count(),
    })
    .from(schema.directoryListing)
    .innerJoin(schema.site, eq(schema.site.id, schema.directoryListing.siteId))
    .where(country ? and(visible, eq(schema.directoryListing.country, country)) : visible)
    .groupBy(schema.directoryListing.country, schema.directoryListing.citySlug);
  return rows.map((r) => ({ ...r, n: Number(r.n) })).sort((a, b) => b.n - a.n || a.city.localeCompare(b.city));
}

export async function cityListings(country: string, city: string, category?: CategoryId): Promise<Listing[]> {
  const where = and(
    visible,
    eq(schema.directoryListing.country, country),
    eq(schema.directoryListing.citySlug, city),
    category ? eq(sql`coalesce(${schema.site.publishedCategory}, ${schema.site.category})`, category) : undefined,
  );
  const rows = await listings().where(where).orderBy(byName).limit(500);
  return rows.map(toListing);
}

export async function listingBySlug(slug: string): Promise<Listing | null> {
  const [row] = await listings()
    .where(and(visible, eq(schema.site.slug, slug)))
    .limit(1);
  return row ? toListing(row) : null;
}

/** Name, city or area search for the directory's search box. */
export async function searchListings(query: string, limit = 60): Promise<Listing[]> {
  const q = `%${query.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const rows = await listings()
    .where(
      and(
        visible,
        or(
          ilike(schema.directoryListing.name, q),
          ilike(schema.directoryListing.city, q),
          ilike(schema.directoryListing.area, q),
          ilike(schema.directoryListing.summary, q),
        ),
      ),
    )
    .orderBy(byName)
    .limit(limit);
  return rows.map(toListing);
}

/** The newest businesses, for the directory's front page. */
export async function latestListings(limit = 12): Promise<Listing[]> {
  const rows = await listings().where(visible).orderBy(sql`${schema.site.publishedAt} desc nulls last`).limit(limit);
  return rows.map(toListing);
}

/** Everything listed, for the sitemap. */
export async function allListings(): Promise<Listing[]> {
  const rows = await listings().where(visible).limit(50_000);
  return rows.map(toListing);
}

/* ---------- The owner's side ---------- */

export async function getOwnListing(siteId: string): Promise<OwnListing | null> {
  const [row] = await getDb().select().from(schema.directoryListing).where(eq(schema.directoryListing.siteId, siteId)).limit(1);
  if (!row) return null;
  return { exists: true, listed: row.listed, name: row.name, country: row.country, city: row.city, area: row.area, summary: row.summary };
}

/** A suggested profile from the live listing and the site's own words, for the owner to confirm. */
export function suggestedListing(place: Pick<Place, "name" | "city" | "country">, heroLine: string | undefined): OwnListing {
  return {
    exists: false,
    listed: true,
    name: place.name.slice(0, 80),
    country: isCountry(place.country) ? place.country : "",
    city: (place.city ?? "").slice(0, 60),
    area: "",
    summary: summaryFrom(heroLine),
  };
}

/** Saves the owner's profile. The caller has checked that the site is theirs. */
export async function saveListing(siteId: string, input: ListingInput): Promise<void> {
  const values = {
    listed: input.listed,
    name: input.name,
    country: input.country,
    city: input.city,
    citySlug: citySlug(input.city),
    area: input.area,
    summary: input.summary,
    updatedAt: new Date(),
  };
  await getDb()
    .insert(schema.directoryListing)
    .values({ siteId, ...values })
    .onConflictDoUpdate({ target: schema.directoryListing.siteId, set: values });
}

/** Turns the listing on or off, keeping the profile. */
export async function setListed(siteId: string, listed: boolean): Promise<void> {
  await getDb()
    .update(schema.directoryListing)
    .set({ listed, updatedAt: new Date() })
    .where(eq(schema.directoryListing.siteId, siteId));
}
