"use client";

import { DIRECTORY } from "@/lib/directory/messages";
import type { Place } from "@/lib/places/types";
import type { CategoryId, SiteContent } from "@/lib/sites/content";
import { useI18n } from "./I18n";

/**
 * How the business will look in the public StacksGPT directory once it is
 * published: the city-page card and the profile's buttons. Shown in the
 * editor (also to guests), so owners see the directory as part of the deal.
 */
export function DirectoryPreview({ place, content, category }: { place: Place; content: SiteContent; category: CategoryId }) {
  const { t: all, locale } = useI18n();
  const t = all.editor.directory;
  const d = DIRECTORY[locale];
  const photo = content.photos?.[0]?.url ?? place.photos[0]?.url ?? null;
  const city = place.city || place.address.split(",").slice(-2, -1)[0]?.trim() || place.address;
  const summary = (place.summary ?? "").slice(0, 160);
  const buttons = [place.phone && d.call, place.phone && d.whatsapp, d.directions, d.website, d.enquiry].filter(Boolean) as string[];
  return (
    <div className="ed-dir">
      <p className="ed-dir-title">{t.title}</p>
      <p className="ed-dir-lead">{t.lead.replace("{city}", city)}</p>
      <div className="ed-dir-card" aria-hidden>
        {photo ? <img src={photo} alt="" /> : <span className="ed-dir-blank">{place.name.slice(0, 1)}</span>}
        <div className="ed-dir-text">
          <span className="ed-dir-kind">
            {d.categories[category]} · {city}
          </span>
          <strong>{place.name}</strong>
          {place.rating ? (
            <span className="ed-dir-rating">
              ★ {place.rating.toFixed(1)}
              {place.ratingCount ? ` (${place.ratingCount})` : ""}
            </span>
          ) : null}
          {summary && <span className="ed-dir-line">{summary}</span>}
          <span className="ed-dir-buttons">
            {buttons.map((b) => (
              <span key={b}>{b}</span>
            ))}
          </span>
        </div>
      </div>
      <p className="ed-dir-note">{t.note}</p>
    </div>
  );
}
