import { t, pick, type Locale } from "@/lib/i18n";
import Icon from "./Icon";

type Option = { slug: string; name_ar: string; name_en: string };

export default function SearchBar({
  locale,
  categories,
  areas,
  defaultPurpose,
}: {
  locale: Locale;
  categories: Option[];
  areas: Option[];
  defaultPurpose?: string;
}) {
  return (
    <form className="searchbar" action="/properties" method="get" role="search">
      <div className="searchbar-grid">
        <div className="field">
          <label htmlFor="sb-purpose">{t(locale, "home.search.purpose")}</label>
          <select id="sb-purpose" name="purpose" className="select" defaultValue={defaultPurpose ?? ""}>
            <option value="">{t(locale, "props.purpose.any")}</option>
            <option value="sale">{t(locale, "common.buy")}</option>
            <option value="rent">{t(locale, "common.rent")}</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="sb-type">{t(locale, "props.type")}</label>
          <select id="sb-type" name="category" className="select" defaultValue="">
            <option value="">{t(locale, "common.all")}</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {pick(locale, c.name_ar, c.name_en)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="sb-area">{t(locale, "home.search.area")}</label>
          <select id="sb-area" name="area" className="select" defaultValue="">
            <option value="">{t(locale, "common.all")}</option>
            {areas.map((a) => (
              <option key={a.slug} value={a.slug}>
                {pick(locale, a.name_ar, a.name_en)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="sb-max">{t(locale, "home.search.budget")}</label>
          <input id="sb-max" name="maxPrice" type="number" inputMode="numeric" min={0} step={50000} className="input" placeholder="5000000" />
        </div>
        <button type="submit" className="btn btn-gold">
          <Icon name="search" size={16} />
          {t(locale, "home.search.submit")}
        </button>
      </div>
    </form>
  );
}
