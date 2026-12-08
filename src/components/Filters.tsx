import { t, pick, type Locale } from "@/lib/i18n";
import type { SearchParams } from "@/lib/properties";
import Icon from "./Icon";

type Option = { slug: string; name_ar: string; name_en: string };

type FieldProps = {
  locale: Locale;
  params: SearchParams;
  categories: Option[];
  areas: Option[];
  finishings: string[];
  idPrefix?: string;
};

function Fields({ locale, params, categories, areas, finishings, idPrefix = "f" }: FieldProps) {
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <div className="filters-grid">
      <input type="hidden" name="sort" value={params.sort ?? "newest"} />

      <div className="field">
        <label htmlFor={id("q")}>{t(locale, "props.keyword")}</label>
        <input id={id("q")} name="q" className="input" defaultValue={params.q ?? ""} placeholder={t(locale, "props.keywordPlaceholder")} />
      </div>

      <div className="field">
        <label htmlFor={id("purpose")}>{t(locale, "home.search.purpose")}</label>
        <select id={id("purpose")} name="purpose" className="select" defaultValue={params.purpose ?? ""}>
          <option value="">{t(locale, "props.purpose.any")}</option>
          <option value="sale">{t(locale, "common.buy")}</option>
          <option value="rent">{t(locale, "common.rent")}</option>
        </select>
      </div>

      <div className="field">
        <label htmlFor={id("category")}>{t(locale, "props.type")}</label>
        <select id={id("category")} name="category" className="select" defaultValue={params.category ?? ""}>
          <option value="">{t(locale, "common.all")}</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {pick(locale, c.name_ar, c.name_en)}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor={id("area")}>{t(locale, "home.search.area")}</label>
        <select id={id("area")} name="area" className="select" defaultValue={params.area ?? ""}>
          <option value="">{t(locale, "common.all")}</option>
          {areas.map((a) => (
            <option key={a.slug} value={a.slug}>
              {pick(locale, a.name_ar, a.name_en)}
            </option>
          ))}
        </select>
      </div>

      <details className="filter-group">
        <summary>{t(locale, "prop.price")}</summary>
        <div className="filter-body">
          <div className="field">
            <label htmlFor={id("minPrice")}>{t(locale, "props.minPrice")}</label>
            <input id={id("minPrice")} name="minPrice" type="number" min={0} className="input" defaultValue={params.minPrice ?? ""} />
          </div>
          <div className="field">
            <label htmlFor={id("maxPrice")}>{t(locale, "props.maxPrice")}</label>
            <input id={id("maxPrice")} name="maxPrice" type="number" min={0} className="input" defaultValue={params.maxPrice ?? ""} />
          </div>
        </div>
      </details>

      <details className="filter-group">
        <summary>{t(locale, "common.details")}</summary>
        <div className="filter-body">
          <div className="field">
            <label htmlFor={id("beds")}>{t(locale, "props.bedrooms")}</label>
            <select id={id("beds")} name="beds" className="select" defaultValue={params.beds ?? ""}>
              <option value="">{t(locale, "common.any")}</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}+
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={id("baths")}>{t(locale, "props.bathrooms")}</label>
            <select id={id("baths")} name="baths" className="select" defaultValue={params.baths ?? ""}>
              <option value="">{t(locale, "common.any")}</option>
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n}+
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={id("minArea")}>{t(locale, "props.minArea")}</label>
            <input id={id("minArea")} name="minArea" type="number" min={0} className="input" defaultValue={params.minArea ?? ""} />
          </div>
          <div className="field">
            <label htmlFor={id("finishing")}>{t(locale, "props.finishing")}</label>
            <select id={id("finishing")} name="finishing" className="select" defaultValue={params.finishing ?? ""}>
              <option value="">{t(locale, "common.all")}</option>
              {finishings.map((f) => (
                <option key={f} value={f}>
                  {t(locale, `finishing.${f}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={id("furnished")}>{t(locale, "props.furnished")}</label>
            <select id={id("furnished")} name="furnished" className="select" defaultValue={params.furnished ?? ""}>
              <option value="">{t(locale, "common.any")}</option>
              <option value="1">{t(locale, "common.yes")}</option>
              <option value="0">{t(locale, "common.no")}</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor={id("payment")}>{t(locale, "props.payment")}</label>
            <select id={id("payment")} name="payment" className="select" defaultValue={params.payment ?? ""}>
              <option value="">{t(locale, "common.any")}</option>
              <option value="cash">{t(locale, "props.payment.cash")}</option>
              <option value="installment">{t(locale, "props.payment.installment")}</option>
            </select>
          </div>
        </div>
      </details>

      <button type="submit" className="btn btn-gold btn-block">
        <Icon name="search" size={16} />
        {t(locale, "common.apply")}
      </button>
    </div>
  );
}

export default function Filters(props: Omit<FieldProps, "idPrefix">) {
  return (
    <>
      <aside className="filters" aria-label={t(props.locale, "props.filtersTitle")}>
        <h2>{t(props.locale, "props.filtersTitle")}</h2>
        <form action="/properties" method="get">
          <Fields {...props} idPrefix="f" />
        </form>
      </aside>

      <details className="mobile-filters">
        <summary>
          <span className="row" style={{ gap: 8 }}>
            <Icon name="search" size={16} />
            {t(props.locale, "common.filters")}
          </span>
          <span className="tiny muted">{t(props.locale, "common.apply")}</span>
        </summary>
        <div className="filters">
          <form action="/properties" method="get">
            <Fields {...props} idPrefix="mf" />
          </form>
        </div>
      </details>
    </>
  );
}
