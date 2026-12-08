"use client";

import { useActionState } from "react";
import { savePropertyAction, type AdminState } from "@/app/admin/actions";
import type { Property } from "@/lib/properties";

type Option = { id: number; slug: string; name_ar: string; name_en: string };

const FINISHING = ["super_lux", "lux", "full", "semi", "core"];
const FURNISHING = ["furnished", "semi_furnished", "unfurnished"];
const METERS = ["meter_independent", "meter_shared", "meter_none"];
const OWNERSHIP = ["ownership_registered", "ownership_preliminary", "ownership_other"];
const STATUSES = ["draft", "available", "reserved", "sold", "rented", "hidden"] as const;

export default function PropertyForm({
  dict,
  categories,
  areas,
  property,
  suggestedCode,
  arabic,
}: {
  dict: Record<string, string>;
  categories: Option[];
  areas: Option[];
  property?: Property;
  suggestedCode: string;
  arabic: boolean;
}) {
  const [state, formAction, pending] = useActionState(savePropertyAction, { ok: false } as AdminState);
  const tr = (key: string) => dict[key] ?? key;
  const value = (key: keyof Property | string, fallback = "") => {
    const raw = property ? (property as unknown as Record<string, unknown>)[key as string] : undefined;
    if (raw === null || raw === undefined) return fallback;
    return String(raw);
  };
  const err = (key: string) => state.errors?.[key];
  const num = (key: string) => (property ? value(key) : "");

  return (
    <form action={formAction} className="stack" style={{ gap: 18 }}>
      {property ? <input type="hidden" name="id" value={property.id} /> : null}
      <input type="hidden" name="currency" value={property?.currency ?? "EGP"} />

      <div className="panel">
        <h2>{tr("admin.tab.basics")}</h2>
        <p className="tiny muted">{tr("admin.newPropertyIntro")}</p>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="code">{tr("prop.code")}</label>
            <input id="code" name="code" className="input" defaultValue={property ? property.code : suggestedCode} required dir="ltr" />
            {err("code") ? <span className="field-error">{tr(err("code")!)}</span> : null}
          </div>
          <div className="field">
            <label htmlFor="status">{tr("admin.status")}</label>
            <select id="status" name="status" className="select" defaultValue={property?.status ?? "draft"}>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {tr(`status.${status}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="title_ar">العنوان (عربي)</label>
            <input id="title_ar" name="title_ar" className="input" defaultValue={value("title_ar")} required dir="rtl" />
            {err("title_ar") ? <span className="field-error">{tr(err("title_ar")!)}</span> : null}
          </div>
          <div className="field">
            <label htmlFor="title_en">Title (English)</label>
            <input id="title_en" name="title_en" className="input" defaultValue={value("title_en")} required dir="ltr" />
            {err("title_en") ? <span className="field-error">{tr(err("title_en")!)}</span> : null}
          </div>
          <div className="field">
            <label htmlFor="purpose">{tr("home.search.purpose")}</label>
            <select id="purpose" name="purpose" className="select" defaultValue={property?.purpose ?? "sale"}>
              <option value="sale">{tr("common.buy")}</option>
              <option value="rent">{tr("common.rent")}</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="price">{tr("prop.price")} (EGP)</label>
            <input id="price" name="price" type="number" min={0} step={1000} className="input" defaultValue={num("price")} required dir="ltr" />
            {err("price") ? <span className="field-error">{tr(err("price")!)}</span> : null}
          </div>
          <div className="field full">
            <label htmlFor="description_ar">الوصف (عربي)</label>
            <textarea id="description_ar" name="description_ar" className="textarea" defaultValue={value("description_ar")} dir="rtl" />
          </div>
          <div className="field full">
            <label htmlFor="description_en">Description (English)</label>
            <textarea id="description_en" name="description_en" className="textarea" defaultValue={value("description_en")} dir="ltr" />
          </div>
          <div className="field">
            <label htmlFor="price_note_ar">ملاحظة السعر (عربي)</label>
            <input id="price_note_ar" name="price_note_ar" className="input" defaultValue={value("price_note_ar")} dir="rtl" />
          </div>
          <div className="field">
            <label htmlFor="price_note_en">Price note (English)</label>
            <input id="price_note_en" name="price_note_en" className="input" defaultValue={value("price_note_en")} dir="ltr" />
          </div>
        </div>

        <div className="row" style={{ gap: 18, marginBlockStart: 14 }}>
          <label className="check">
            <input type="checkbox" name="is_featured" defaultChecked={!!property?.is_featured} />
            <span>{tr("admin.featured")}</span>
          </label>
          <label className="check">
            <input type="checkbox" name="show_on_home" defaultChecked={property ? !!property.show_on_home : true} />
            <span>{tr("admin.showOnHome")}</span>
          </label>
          <div className="field" style={{ maxWidth: 160 }}>
            <label htmlFor="featured_order">{tr("admin.featuredOrder")}</label>
            <input id="featured_order" name="featured_order" type="number" className="input" defaultValue={num("featured_order") || "0"} dir="ltr" />
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>{tr("admin.tab.specs")}</h2>
        <p className="tiny muted">{tr("admin.specsHelp")}</p>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="area_sqm">{tr("prop.area")} (m²)</label>
            <input id="area_sqm" name="area_sqm" type="number" min={0} className="input" defaultValue={num("area_sqm")} dir="ltr" />
          </div>
          <div className="field">
            <label htmlFor="category_id">{tr("props.type")}</label>
            <select id="category_id" name="category_id" className="select" defaultValue={value("category_id")}>
              <option value="">—</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {arabic ? c.name_ar : c.name_en}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="bedrooms">{tr("prop.bedrooms")}</label>
            <input id="bedrooms" name="bedrooms" type="number" min={0} className="input" defaultValue={num("bedrooms")} dir="ltr" />
          </div>
          <div className="field">
            <label htmlFor="bathrooms">{tr("prop.bathrooms")}</label>
            <input id="bathrooms" name="bathrooms" type="number" min={0} className="input" defaultValue={num("bathrooms")} dir="ltr" />
          </div>
          <div className="field">
            <label htmlFor="receptions">{tr("prop.receptions")}</label>
            <input id="receptions" name="receptions" type="number" min={0} className="input" defaultValue={num("receptions")} dir="ltr" />
          </div>
          <div className="field">
            <label htmlFor="floor">{tr("prop.floor")}</label>
            <input id="floor" name="floor" type="number" className="input" defaultValue={num("floor")} dir="ltr" />
          </div>
          <div className="field">
            <label htmlFor="building_floors">{tr("prop.buildingFloors")}</label>
            <input id="building_floors" name="building_floors" type="number" min={0} className="input" defaultValue={num("building_floors")} dir="ltr" />
          </div>
          <div className="field">
            <label htmlFor="finishing">{tr("prop.finishing")}</label>
            <select id="finishing" name="finishing" className="select" defaultValue={value("finishing")}>
              <option value="">—</option>
              {FINISHING.map((code) => (
                <option key={code} value={code}>
                  {tr(`finishing.${code}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="furnishing">{tr("prop.furnishing")}</label>
            <select id="furnishing" name="furnishing" className="select" defaultValue={value("furnishing")}>
              <option value="">—</option>
              {FURNISHING.map((code) => (
                <option key={code} value={code}>
                  {tr(`furnishing.${code}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="electricity_meter">{tr("prop.electricity")}</label>
            <select id="electricity_meter" name="electricity_meter" className="select" defaultValue={value("electricity_meter")}>
              <option value="">—</option>
              {METERS.map((code) => (
                <option key={code} value={code}>
                  {tr(`meter.${code}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="water_meter">{tr("prop.water")}</label>
            <select id="water_meter" name="water_meter" className="select" defaultValue={value("water_meter")}>
              <option value="">—</option>
              {METERS.map((code) => (
                <option key={code} value={code}>
                  {tr(`meter.${code}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="gas_meter">{tr("prop.gas")}</label>
            <select id="gas_meter" name="gas_meter" className="select" defaultValue={value("gas_meter")}>
              <option value="">—</option>
              {METERS.map((code) => (
                <option key={code} value={code}>
                  {tr(`meter.${code}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ownership_status">{tr("prop.ownership")}</label>
            <select id="ownership_status" name="ownership_status" className="select" defaultValue={value("ownership_status")}>
              <option value="">—</option>
              {OWNERSHIP.map((code) => (
                <option key={code} value={code}>
                  {tr(`ownership.${code}`)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="row" style={{ gap: 18, marginBlockStart: 14 }}>
          <label className="check">
            <input type="checkbox" name="has_elevator" defaultChecked={!!property?.has_elevator} />
            <span>{tr("prop.elevator")}</span>
          </label>
          <label className="check">
            <input type="checkbox" name="payment_cash" defaultChecked={property ? !!property.payment_cash : true} />
            <span>{tr("props.payment.cash")}</span>
          </label>
          <label className="check">
            <input type="checkbox" name="payment_installment" defaultChecked={!!property?.payment_installment} />
            <span>{tr("props.payment.installment")}</span>
          </label>
        </div>

        <div className="form-grid" style={{ marginBlockStart: 14 }}>
          <div className="field">
            <label htmlFor="installment_terms_ar">شروط التقسيط (عربي)</label>
            <input id="installment_terms_ar" name="installment_terms_ar" className="input" defaultValue={value("installment_terms_ar")} dir="rtl" />
          </div>
          <div className="field">
            <label htmlFor="installment_terms_en">Installment terms (English)</label>
            <input id="installment_terms_en" name="installment_terms_en" className="input" defaultValue={value("installment_terms_en")} dir="ltr" />
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>{tr("admin.tab.location")}</h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="area_id">{tr("home.search.area")}</label>
            <select id="area_id" name="area_id" className="select" defaultValue={value("area_id")}>
              <option value="">—</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {arabic ? a.name_ar : a.name_en}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="location_accuracy">{tr("prop.map")}</label>
            <select id="location_accuracy" name="location_accuracy" className="select" defaultValue={value("location_accuracy")}>
              <option value="">—</option>
              <option value="exact">exact</option>
              <option value="approximate">approximate</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="location_note_ar">ملاحظة الموقع (عربي)</label>
            <input id="location_note_ar" name="location_note_ar" className="input" defaultValue={value("location_note_ar")} dir="rtl" />
          </div>
          <div className="field">
            <label htmlFor="location_note_en">Location note (English)</label>
            <input id="location_note_en" name="location_note_en" className="input" defaultValue={value("location_note_en")} dir="ltr" />
          </div>
          <div className="field">
            <label htmlFor="latitude">Latitude</label>
            <input id="latitude" name="latitude" className="input" defaultValue={num("latitude")} dir="ltr" placeholder="30.000000" />
          </div>
          <div className="field">
            <label htmlFor="longitude">Longitude</label>
            <input id="longitude" name="longitude" className="input" defaultValue={num("longitude")} dir="ltr" placeholder="31.000000" />
          </div>
        </div>
        <p className="tiny muted" style={{ marginBlock: "10px 0" }}>
          {tr("prop.mapNone")}
        </p>
      </div>

      <div className="panel">
        <h2>{tr("admin.tab.seo")}</h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="seo_title_ar">SEO title (عربي)</label>
            <input id="seo_title_ar" name="seo_title_ar" className="input" defaultValue={value("seo_title_ar")} dir="rtl" />
          </div>
          <div className="field">
            <label htmlFor="seo_title_en">SEO title (English)</label>
            <input id="seo_title_en" name="seo_title_en" className="input" defaultValue={value("seo_title_en")} dir="ltr" />
          </div>
          <div className="field">
            <label htmlFor="seo_description_ar">SEO description (عربي)</label>
            <input id="seo_description_ar" name="seo_description_ar" className="input" defaultValue={value("seo_description_ar")} dir="rtl" />
          </div>
          <div className="field">
            <label htmlFor="seo_description_en">SEO description (English)</label>
            <input id="seo_description_en" name="seo_description_en" className="input" defaultValue={value("seo_description_en")} dir="ltr" />
          </div>
        </div>
      </div>

      {state.message && !state.ok ? <div className="notice notice-danger">{tr(state.message)}</div> : null}

      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button type="submit" className="btn btn-gold" disabled={pending}>
          {pending ? tr("common.loading") : tr("admin.saveProperty")}
        </button>
      </div>
    </form>
  );
}
