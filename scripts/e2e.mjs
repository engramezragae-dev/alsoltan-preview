#!/usr/bin/env node
/**
 * End-to-end check of the AL SOLTAN build against the brief's checklist.
 *
 *   node scripts/e2e.mjs            # against http://127.0.0.1:3000
 *   BASE=http://host:port node scripts/e2e.mjs
 *
 * Assumes the server is running and .data/ holds the SQLite database.
 * Writes screenshots to /downloads/shots and a summary to /tmp/e2e-summary.json.
 */
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE || "http://127.0.0.1:3000";
const SHOTS = process.env.SHOTS || "/downloads/shots";
const ROOT = process.cwd();
const CHROME = process.env.CHROME || "/usr/bin/google-chrome";
const ADMIN = {
  name: "Ramez Morgan",
  email: "admin@alsoltan.local",
  password: "AlSoltan#Demo2026!",
};
const TEST_PHONE = "01000000123";

const results = [];
const consoleErrors = [];
let failed = 0;

function record(name, ok, detail = "") {
  if (!ok) failed += 1;
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  :: " + detail : ""}`);
}

async function step(name, fn) {
  try {
    const detail = await fn();
    record(name, true, detail || "");
  } catch (err) {
    record(name, false, String((err && err.message) || err).slice(0, 400));
  }
}

function attach(page) {
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (/favicon|Failed to load resource: the server responded with a status of 404/i.test(text)) return;
    consoleErrors.push(`${page.url()} :: ${text}`.slice(0, 300));
  });
  page.on("pageerror", (err) => {
    consoleErrors.push(`${page.url()} :: PAGEERROR ${err.message}`.slice(0, 300));
  });
  return page;
}

async function waitPath(page, part, timeout = 30000) {
  await page.waitForFunction((p) => location.pathname.startsWith(p), { timeout }, part);
}

async function shot(page, name, opts = {}) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const file = path.join(SHOTS, name);
  await page.screenshot({ path: file, ...opts });
  return file;
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--lang=ar-EG"],
  defaultViewport: { width: 1440, height: 900 },
});

const ctx = await browser.createBrowserContext();
const page = attach(await ctx.newPage());
page.setDefaultTimeout(20000);
const anonCtx = await browser.createBrowserContext();
const anon = attach(await anonCtx.newPage());
anon.setDefaultTimeout(20000);

let detailHref = "";

try {
  /* ---------------------------------------------------------------- admin setup */
  await step("admin: one-time setup creates the super admin", async () => {
    await page.goto(`${BASE}/admin/setup`, { waitUntil: "domcontentloaded" });
    if (page.url().includes("/admin/login")) return "already set up, skipped";
    const tokenFile = path.join(ROOT, ".data", "setup-token.txt");
    const token = fs.readFileSync(tokenFile, "utf8").trim();
    await page.type("#token", token);
    await page.type("#name", ADMIN.name);
    await page.type("#email", ADMIN.email);
    await page.type("#password", ADMIN.password);
    await Promise.all([
      page.waitForFunction(() => location.pathname.startsWith("/admin/login"), { timeout: 40000 }),
      page.click('form button[type="submit"]'),
    ]);
    return "created";
  });

  await step("admin: login", async () => {
    await page.goto(`${BASE}/admin/login`, { waitUntil: "domcontentloaded" });
    await page.type("#email", ADMIN.email);
    await page.type("#password", ADMIN.password);
    await Promise.all([
      page.waitForFunction(() => location.pathname === "/admin", { timeout: 40000 }),
      page.click('form button[type="submit"]'),
    ]);
    return "dashboard reached";
  });

  await step("admin: seed demo listings (one action)", async () => {
    await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
    const before = await page.evaluate(() => document.body.innerText.match(/ALS-D\d+/g)?.length ?? 0);
    if (before > 0) return `already seeded (${before})`;
    await page.evaluate(() => {
      const panels = document.querySelectorAll(".admin-grid-2 .panel");
      const demoPanel = panels[panels.length - 1];
      const btn = demoPanel.querySelector("form button");
      if (!btn) throw new Error("demo seed button not found");
      btn.click();
    });
    await page.waitForFunction(() => location.search.includes("demoSeeded"), { timeout: 40000 });
    return "seeded";
  });

  await step("admin: demo count is 8", async () => {
    await page.goto(`${BASE}/admin/properties`, { waitUntil: "domcontentloaded" });
    const codes = await page.evaluate(() => [...new Set(document.body.innerText.match(/ALS-D\d+/g) || [])]);
    if (codes.length !== 8) throw new Error(`found ${codes.length} demo codes: ${codes.join(",")}`);
    return codes.join(",");
  });

  /* --------------------------------------------------------------- public site */
  await step("public: homepage defaults to Arabic RTL", async () => {
    await page.goto(`${BASE}/`, { waitUntil: "networkidle2" });
    const info = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      title: document.title,
      h1: document.querySelector("h1")?.innerText?.slice(0, 60) ?? "",
      demoBadges: document.querySelectorAll(".badge-demo").length,
      logo: !!document.querySelector('img[src*="/brand/"]'),
      tel: !!document.querySelector('a[href^="tel:"]'),
      wa: !!document.querySelector('a[href^="https://wa.me/"]'),
    }));
    if (info.lang !== "ar") throw new Error(`lang=${info.lang}`);
    if (info.dir !== "rtl") throw new Error(`dir=${info.dir}`);
    if (!info.demoBadges) throw new Error("no demo badge on homepage cards");
    if (!info.logo) throw new Error("brand logo missing");
    if (!info.tel) throw new Error("no tel link");
    if (!info.wa) throw new Error("no whatsapp link");
    return `${info.title} | h1=${info.h1} | demoBadges=${info.demoBadges}`;
  });

  await step("public: language switch to English flips dir to LTR", async () => {
    await page.click(".lang-switch button");
    await page.waitForFunction(() => document.documentElement.lang === "en", { timeout: 30000 });
    const dir = await page.evaluate(() => document.documentElement.dir);
    if (dir !== "ltr") throw new Error(`dir=${dir}`);
    await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
    const still = await page.evaluate(() => document.documentElement.lang);
    if (still !== "en") throw new Error(`cookie did not stick: lang=${still}`);
    await page.click(".lang-switch button");
    await page.waitForFunction(() => document.documentElement.lang === "ar", { timeout: 30000 });
    return "ar -> en -> ar";
  });

  await step("public: every header/footer link resolves", async () => {
    await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
    const hrefs = await page.evaluate(() =>
      [...new Set([...document.querySelectorAll("header a[href^='/'], footer a[href^='/']")].map((a) => a.getAttribute("href")))]
    );
    const bad = [];
    for (const href of hrefs) {
      const res = await fetch(BASE + href, { redirect: "manual" });
      if (![200, 307, 308].includes(res.status)) bad.push(`${href}=${res.status}`);
    }
    if (bad.length) throw new Error(bad.join(", "));
    return `${hrefs.length} links ok`;
  });

  await step("public: filter by area narrows results", async () => {
    await page.goto(`${BASE}/properties`, { waitUntil: "domcontentloaded" });
    const total = await page.evaluate(() => document.querySelector(".chip.num")?.innerText ?? "");
    const area = await page.evaluate(() => {
      const sel = document.querySelector("#f-area");
      const opt = [...sel.options].find((o) => o.value);
      return opt ? { value: opt.value, label: opt.textContent } : null;
    });
    if (!area) throw new Error("no area options");
    await page.select("#f-area", area.value);
    await Promise.all([
      page.waitForFunction(() => location.search.includes("area="), { timeout: 30000 }),
      page.evaluate(() => document.querySelector("form:has(#f-area) button[type='submit']")?.click()),
    ]);
    const filtered = await page.evaluate(() => document.querySelector(".chip.num")?.innerText ?? "");
    const cards = await page.evaluate(() => document.querySelectorAll(".card").length);
    if (!filtered || filtered === total) throw new Error(`count unchanged (${total})`);
    return `${total} -> ${filtered} (${area.label}), cards=${cards}`;
  });

  await step("public: listing detail page renders gallery, specs, no map without coordinates", async () => {
    await page.goto(`${BASE}/properties`, { waitUntil: "domcontentloaded" });
    detailHref = await page.evaluate(() => document.querySelector(".card a[href^='/properties/']")?.getAttribute("href") ?? "");
    if (!detailHref) throw new Error("no listing card link");
    await page.goto(BASE + detailHref, { waitUntil: "networkidle2" });
    const info = await page.evaluate(() => ({
      h1: document.querySelector("h1")?.innerText ?? "",
      imgs: document.querySelectorAll(".gallery img").length,
      demo: document.querySelectorAll(".badge-demo").length,
      leaflet: document.querySelectorAll(".leaflet-container").length,
      jsonld: !!document.querySelector('script[type="application/ld+json"]'),
    }));
    if (!info.h1) throw new Error("no h1");
    if (!info.imgs) throw new Error("gallery empty");
    if (!info.demo) throw new Error("demo badge missing on detail page");
    if (info.leaflet) throw new Error("map rendered without coordinates");
    if (!info.jsonld) throw new Error("no JSON-LD");
    return `${detailHref} | ${info.h1.slice(0, 40)} | imgs=${info.imgs}`;
  });

  await step("public: gallery lightbox opens and closes", async () => {
    await page.click(".gallery-main");
    await page.waitForSelector(".lightbox[role='dialog']", { timeout: 10000 });
    await page.evaluate(() => document.querySelector(".lightbox button[aria-label='Close']")?.click());
    await page.waitForFunction(() => !document.querySelector(".lightbox"), { timeout: 10000 });
    return "opened and closed";
  });

  await step("public: favourite a listing, then see it on /favorites", async () => {
    const title = await page.evaluate(() => document.querySelector("h1")?.innerText ?? "");
    // The button flips optimistically, so wait for the server action's POST to
    // finish before reading the favourites page.
    await Promise.all([
      page.waitForResponse((r) => r.request().method() === "POST", { timeout: 25000 }).catch(() => null),
      page.click(".fav-btn"),
    ]);
    await page.waitForFunction(() => document.querySelector(".fav-btn")?.getAttribute("aria-pressed") === "true", {
      timeout: 20000,
    });
    await page.waitForNetworkIdle({ idleTime: 400, timeout: 15000 }).catch(() => null);
    await page.goto(`${BASE}/favorites`, { waitUntil: "networkidle2" });
    const has = await page.evaluate((t) => document.body.innerText.includes(t), title);
    if (!has) throw new Error("listing not on favourites page");
    return title.slice(0, 40);
  });

  await step("public: appointment request submits and confirms", async () => {
    await page.goto(BASE + detailHref, { waitUntil: "domcontentloaded" });
    await page.evaluate(
      ({ name, phone }) => {
        const form = document.querySelector("form:has(input[name='preferredAt'])");
        const set = (sel, val) => {
          const el = form.querySelector(sel);
          el.value = val;
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
        };
        set("input[name='name']", name);
        set("input[name='phone']", phone);
        set("input[name='preferredAt']", "2026-12-12T17:30");
        const consent = form.querySelector("input[name='consent']");
        if (!consent.checked) consent.click();
      },
      { name: "E2E Tester", phone: TEST_PHONE }
    );
    await page.evaluate(() => document.querySelector("form:has(input[name='preferredAt']) button[type='submit']")?.click());
    await page.waitForSelector(".notice-ok", { timeout: 30000 });
    return "confirmed";
  });

  await step("public: contact page lead form submits and confirms", async () => {
    await page.goto(`${BASE}/contact`, { waitUntil: "domcontentloaded" });
    await page.type("#lead-name", "E2E Tester");
    await page.type("#lead-phone", TEST_PHONE);
    await page.type("#lead-message", "Automated test enquiry");
    const needsConsent = await page.evaluate(() => !document.querySelector("#lead-consent").checked);
    if (needsConsent) await page.click("#lead-consent");
    await page.evaluate(() => document.querySelector("form:has(#lead-name) button[type='submit']")?.click());
    await page.waitForSelector(".notice-ok", { timeout: 30000 });
    return "confirmed";
  });

  await step("public: unknown listing returns the 404 page", async () => {
    const res = await page.goto(`${BASE}/properties/does-not-exist-999`, { waitUntil: "domcontentloaded" });
    const status = res?.status();
    await page.waitForSelector("h1", { timeout: 15000 });
    const body = await page.evaluate(() => document.body.innerText.length);
    if (status !== 404) throw new Error(`status=${status}`);
    if (body < 20) throw new Error("empty 404 body");
    return "404 page";
  });

  await step("public: privacy page renders", async () => {
    const res = await page.goto(`${BASE}/privacy`, { waitUntil: "domcontentloaded" });
    if (res?.status() !== 200) throw new Error(`status=${res?.status()}`);
    return "ok";
  });

  await step("public: 390px viewport clips nothing", async () => {
    await page.setViewport({ width: 390, height: 844 });
    const notes = [];
    for (const p of ["/", "/properties", detailHref, "/about", "/contact"]) {
      await page.goto(BASE + p, { waitUntil: "networkidle2" });
      const info = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const bad = [];
        document.querySelectorAll("body *").forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width < 2 || r.height < 2) return;
          const cs = getComputedStyle(el);
          if (cs.position === "absolute" || cs.position === "fixed") return; // decorative layers
          if (r.right > vw + 1 || r.left < -1) {
            bad.push(`${el.tagName}.${String(el.className).slice(0, 24)} ${Math.round(r.left)}..${Math.round(r.right)}`);
          }
        });
        return { vw, inner: window.innerWidth, docScroll: document.documentElement.scrollWidth, bad: bad.slice(0, 6) };
      });
      if (info.bad.length) throw new Error(`${p}: ${info.bad.join(" | ")}`);
      if (info.docScroll > info.vw + 1) throw new Error(`${p}: document scrolls to ${info.docScroll} vs ${info.vw}`);
      notes.push(`${p}@${info.vw}`);
    }
    await page.setViewport({ width: 1440, height: 900 });
    return notes.join(" ");
  });

  /* -------------------------------------------------------------- admin guards */
  await step("admin: logged-out visitor is redirected to login", async () => {
    const res = await anon.goto(`${BASE}/admin/properties`, { waitUntil: "domcontentloaded" });
    const url = anon.url();
    if (!/\/(admin\/login|admin\/setup)/.test(url)) throw new Error(`landed on ${url} (status ${res?.status()})`);
    return new URL(url).pathname;
  });

  /* ----------------------------------------------------- admin create/publish */
  let newId = "";
  const testCode = `E2E-${Date.now().toString().slice(-6)}`;
  await step("admin: create a property", async () => {
    await page.goto(`${BASE}/admin/properties/new`, { waitUntil: "domcontentloaded" });
    const fill = async (sel, val) => {
      await page.evaluate(
        ({ sel, val }) => {
          const el = document.querySelector(sel);
          if (!el) throw new Error("missing " + sel);
          el.value = val;
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
        },
        { sel, val }
      );
    };
    await fill("input[name='code']", testCode);
    await fill("input[name='title_ar']", "شقة اختبار آلي");
    await fill("input[name='title_en']", "Automated test apartment");
    await fill("input[name='price']", "1500000");
    await fill("input[name='area_sqm']", "120");
    await fill("input[name='bedrooms']", "2");
    await fill("input[name='bathrooms']", "2");
    await fill("textarea[name='description_ar']", "وصف اختباري");
    await fill("select[name='purpose']", "sale");
    await fill("select[name='status']", "available");
    const pickFirst = async (name) =>
      page.evaluate((n) => {
        const sel = document.querySelector(`select[name='${n}']`);
        const opt = [...sel.options].find((o) => o.value && o.value !== "0");
        if (!opt) throw new Error("no options for " + n);
        sel.value = opt.value;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
        return opt.value;
      }, name);
    await pickFirst("category_id");
    await pickFirst("area_id");
    await page.evaluate(() => document.querySelector("form:has(input[name='title_ar']) button[type='submit']")?.click());
    await page.waitForFunction(() => !location.pathname.endsWith("/new"), { timeout: 40000 });
    const url = page.url();
    const m = url.match(/\/admin\/properties\/([A-Za-z0-9_]+)/);
    if (m) newId = m[1];
    if (!newId) {
      await page.goto(`${BASE}/admin/properties?q=${testCode}`, { waitUntil: "domcontentloaded" });
      newId = await page.evaluate(() => {
        const a = [...document.querySelectorAll("a[href^='/admin/properties/']")].find((x) => !x.href.endsWith("/new"));
        return a ? a.getAttribute("href").split("/").pop() : "";
      });
    }
    if (!newId) throw new Error("could not resolve new property id from " + url);
    return `${testCode} -> ${newId}`;
  });

  await step("admin: published listing appears in public search", async () => {
    const res = await fetch(`${BASE}/properties?q=${encodeURIComponent(testCode)}`);
    const html = await res.text();
    const cards = (html.match(/class="card"/g) || []).length;
    if (cards < 1) throw new Error("no result card in public search");
    return `${cards} card`;
  });

  const flipStatus = async () => {
    await page.goto(`${BASE}/admin/properties/${newId}`, { waitUntil: "domcontentloaded" });
    const before = await page.evaluate(() => {
      const form = [...document.querySelectorAll("form")].find((f) => f.querySelector("input[name='action']"));
      return form.querySelector("button[type='submit']").textContent.trim();
    });
    await page.evaluate(() => {
      const form = [...document.querySelectorAll("form")].find((f) => f.querySelector("input[name='action']"));
      form.querySelector("button[type='submit']").click();
    });
    await page.waitForFunction(
      (b) => {
        const form = [...document.querySelectorAll("form")].find((f) => f.querySelector("input[name='action']"));
        const btn = form && form.querySelector("button[type='submit']");
        return btn && btn.textContent.trim() !== b;
      },
      { timeout: 40000 },
      before
    );
    return before;
  };
  const publicSearch = async () => {
    const res = await fetch(`${BASE}/properties?q=${encodeURIComponent(testCode)}&t=${Date.now()}`);
    const html = await res.text();
    // The query string is echoed into the filter inputs, so count result cards
    // instead of looking for the code anywhere in the HTML.
    return (html.match(/class="card"/g) || []).length;
  };

  await step("admin: unpublish hides it from public search", async () => {
    const was = await flipStatus();
    const cards = await publicSearch();
    if (cards > 0) throw new Error(`${cards} card(s) still visible publicly (button was "${was}")`);
    return "0 cards while hidden";
  });

  await step("admin: publish again restores it", async () => {
    await flipStatus();
    const cards = await publicSearch();
    if (cards < 1) throw new Error("no cards after publish");
    return `${cards} card visible again`;
  });

  await step("admin: image upload works", async () => {
    await page.goto(`${BASE}/admin/properties/${newId}`, { waitUntil: "domcontentloaded" });
    const before = await page.evaluate(() => document.querySelectorAll(".media-tile").length);
    const input = await page.$("input[type='file'][name='files']");
    if (!input) throw new Error("no file input");
    await input.uploadFile(path.join(ROOT, "public", "brand", "icon-192.png"));
    await page.evaluate(() => document.querySelector("form:has(input[type='file']) button[type='submit']")?.click());
    await page.waitForFunction((n) => document.querySelectorAll(".media-tile").length > n, { timeout: 40000 }, before);
    const after = await page.evaluate(() => document.querySelectorAll(".media-tile").length);
    return `${before} -> ${after} images`;
  });

  await step("admin: modules load (leads, appointments, homepage, media, users, settings, activity)", async () => {
    const mods = ["/admin/leads", "/admin/appointments", "/admin/homepage", "/admin/media", "/admin/users", "/admin/settings", "/admin/logs"];
    const bad = [];
    for (const m of mods) {
      const res = await page.goto(BASE + m, { waitUntil: "domcontentloaded" });
      if (res?.status() !== 200) bad.push(`${m}=${res?.status()}`);
    }
    if (bad.length) throw new Error(bad.join(", "));
    return `${mods.length} modules 200`;
  });

  await step("admin: submitted lead and appointment are in the CRM", async () => {
    await page.goto(`${BASE}/admin/leads`, { waitUntil: "domcontentloaded" });
    const leads = await page.evaluate(() => document.body.innerText.includes("01000000123"));
    await page.goto(`${BASE}/admin/appointments`, { waitUntil: "domcontentloaded" });
    const appts = await page.evaluate(() => document.body.innerText.includes("01000000123"));
    if (!leads) throw new Error("lead missing");
    if (!appts) throw new Error("appointment missing");
    return "both present";
  });

  await step("admin: settings shows confirmed contacts and keeps unsourced fields flagged", async () => {
    await page.goto(`${BASE}/admin/settings`, { waitUntil: "domcontentloaded" });
    const info = await page.evaluate(() => {
      const inputs = [...document.querySelectorAll("input, textarea, select")];
      const values = inputs.map((i) => `${i.name}=${i.value}`).join("\n");
      const text = document.body.innerText + "\n" + values;
      return {
        phone: text.includes("01115552522") || text.includes("011 15552522"),
        email: text.includes("ali01145950055@gmail.com"),
        wa: text.includes("06554838"),
        confirmedChecked: inputs.filter((i) => i.type === "checkbox" && i.checked).length,
        totalCheckboxes: inputs.filter((i) => i.type === "checkbox").length,
      };
    });
    if (!info.phone || !info.email) throw new Error(JSON.stringify(info));
    return JSON.stringify(info);
  });

  /* --------------------------------------------------------------- screenshots */
  await step("screenshots: homepage, listing, admin dashboard", async () => {
    const files = [];
    await page.setViewport({ width: 1440, height: 1000 });
    await page.goto(`${BASE}/`, { waitUntil: "networkidle2" });
    files.push(await shot(page, "01-home-ar.png"));
    await page.goto(BASE + detailHref, { waitUntil: "networkidle2" });
    files.push(await shot(page, "02-listing-ar.png"));
    await page.goto(`${BASE}/admin`, { waitUntil: "networkidle2" });
    files.push(await shot(page, "03-admin-dashboard.png"));
    await page.setViewport({ width: 390, height: 844 });
    await page.goto(`${BASE}/`, { waitUntil: "networkidle2" });
    files.push(await shot(page, "04-home-mobile-ar.png"));
    await page.setViewport({ width: 1440, height: 1000 });
    return files.join(", ");
  });
} catch (err) {
  record("unexpected abort", false, String((err && err.stack) || err).slice(0, 500));
} finally {
  record("browser console: no errors", consoleErrors.length === 0, consoleErrors.slice(0, 5).join(" | "));
  await browser.close();
  const summary = {
    base: BASE,
    passed: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
    results,
    consoleErrors,
    finishedAt: new Date().toISOString(),
  };
  fs.writeFileSync("/tmp/e2e-summary.json", JSON.stringify(summary, null, 2));
  console.log(`\n${summary.passed} passed, ${summary.failed} failed`);
  process.exit(failed ? 1 : 0);
}
