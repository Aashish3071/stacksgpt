"use client";

import { deleteSiteAction } from "@/app/studio/actions";
import { Icon } from "@/components/ui/Icon";
import { groupedCategories } from "@/lib/sites/categories";
import type { CategoryId, SiteContent } from "@/lib/sites/content";
import { isLanguage, LANGUAGE_IDS, LANGUAGES, siteLanguage } from "@/lib/sites/languages";
import { useI18n } from "./I18n";

/**
 * The few settings that are not a design or wording change, so they stay
 * outside the AI: the type of business, the language of the page's own
 * labels, and deleting the site. Everything else is changed by asking the AI.
 */

type Props = {
  siteId: string;
  content: SiteContent;
  category: CategoryId;
  update: (fn: (draft: SiteContent) => void) => void;
  changeCategory: (id: CategoryId) => void;
  onClose: () => void;
};

export function SettingsPanel({ siteId, content, category, update, changeCategory, onClose }: Props) {
  const { t: all, base } = useI18n();
  const t = all.manual;
  return (
    <div className="ed-settings">
      <div className="ed-settings-head">
        <h2>{all.comment.settings}</h2>
        <button type="button" className="st-icon-btn" onClick={onClose} aria-label={all.comment.close}>
          <Icon name="close" size={16} />
        </button>
      </div>
      <label className="ed-field">
        <span className="ed-label">{t.businessType}</span>
        <select value={category} onChange={(e) => changeCategory(e.target.value as CategoryId)}>
          {groupedCategories().map(({ group, items }) => (
            <optgroup key={group} label={base.categoryGroups[group]}>
              {items.map((c) => (
                <option key={c.id} value={c.id}>
                  {base.categories[c.id].label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <label className="ed-field">
        <span className="ed-label">{t.websiteLanguage}</span>
        <select
          value={siteLanguage(content)}
          onChange={(e) => {
            const value = e.target.value;
            if (isLanguage(value)) update((d) => void (d.language = value));
          }}
        >
          {LANGUAGE_IDS.map((id) => (
            <option key={id} value={id}>
              {LANGUAGES[id].native}
              {id !== "en" ? ` (${LANGUAGES[id].english})` : ""}
            </option>
          ))}
        </select>
        <span className="ed-hint">{t.languageHint}</span>
      </label>
      <form
        action={deleteSiteAction.bind(null, siteId)}
        onSubmit={(e) => {
          if (!window.confirm(t.deleteConfirm)) e.preventDefault();
        }}
      >
        <button className="ed-delete">
          <Icon name="trash" size={15} />
          {t.deleteButton}
        </button>
      </form>
    </div>
  );
}
