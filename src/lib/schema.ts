// Database schema for AL SOLTAN.
// Two dialects are kept in sync by hand: SQLite (local demo mode, zero services)
// and PostgreSQL (production / persistent hosting). Both are idempotent so they
// can be executed on every cold start.

export const SCHEMA_SQLITE = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin','admin','property_manager','sales_employee')),
  password_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS areas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  is_covered INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS properties (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_ar TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  purpose TEXT NOT NULL CHECK (purpose IN ('sale','rent')),
  price INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EGP',
  price_note_ar TEXT NOT NULL DEFAULT '',
  price_note_en TEXT NOT NULL DEFAULT '',
  area_sqm INTEGER,
  category_id INTEGER REFERENCES categories(id),
  area_id INTEGER REFERENCES areas(id),
  location_note_ar TEXT NOT NULL DEFAULT '',
  location_note_en TEXT NOT NULL DEFAULT '',
  bedrooms INTEGER,
  bathrooms INTEGER,
  receptions INTEGER,
  floor INTEGER,
  building_floors INTEGER,
  finishing TEXT,
  furnishing TEXT,
  has_elevator INTEGER,
  electricity_meter TEXT,
  water_meter TEXT,
  gas_meter TEXT,
  ownership_status TEXT,
  payment_cash INTEGER NOT NULL DEFAULT 1,
  payment_installment INTEGER NOT NULL DEFAULT 0,
  installment_terms_ar TEXT NOT NULL DEFAULT '',
  installment_terms_en TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','available','reserved','sold','rented','hidden')),
  is_featured INTEGER NOT NULL DEFAULT 0,
  featured_order INTEGER NOT NULL DEFAULT 0,
  show_on_home INTEGER NOT NULL DEFAULT 0,
  seo_title_ar TEXT NOT NULL DEFAULT '',
  seo_title_en TEXT NOT NULL DEFAULT '',
  seo_description_ar TEXT NOT NULL DEFAULT '',
  seo_description_en TEXT NOT NULL DEFAULT '',
  latitude REAL,
  longitude REAL,
  location_accuracy TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  published_at TEXT,
  created_by TEXT,
  updated_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status);
CREATE INDEX IF NOT EXISTS idx_properties_purpose ON properties(purpose);
CREATE INDEX IF NOT EXISTS idx_properties_price ON properties(price);
CREATE INDEX IF NOT EXISTS idx_properties_area ON properties(area_id);
CREATE INDEX IF NOT EXISTS idx_properties_category ON properties(category_id);
CREATE INDEX IF NOT EXISTS idx_properties_featured ON properties(is_featured, featured_order);

CREATE TABLE IF NOT EXISTS property_images (
  id TEXT PRIMARY KEY,
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt_ar TEXT NOT NULL DEFAULT '',
  alt_en TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_cover INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_property_images_property ON property_images(property_id, sort_order);

CREATE TABLE IF NOT EXISTS property_features (
  id TEXT PRIMARY KEY,
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  label_ar TEXT NOT NULL,
  label_en TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_property_features_property ON property_features(property_id, sort_order);

CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp TEXT NOT NULL DEFAULT '',
  property_id TEXT REFERENCES properties(id) ON DELETE SET NULL,
  message TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'website',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','interested','negotiation','converted','not_interested')),
  assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
  internal_notes TEXT NOT NULL DEFAULT '',
  follow_up_at TEXT,
  consent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  property_id TEXT REFERENCES properties(id) ON DELETE SET NULL,
  preferred_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','cancelled','completed')),
  assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
  notes TEXT NOT NULL DEFAULT '',
  consent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status, preferred_at);

CREATE TABLE IF NOT EXISTS homepage_sections (
  key TEXT PRIMARY KEY,
  visible INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  title_ar TEXT NOT NULL DEFAULT '',
  title_en TEXT NOT NULL DEFAULT '',
  subtitle_ar TEXT NOT NULL DEFAULT '',
  subtitle_en TEXT NOT NULL DEFAULT '',
  body_ar TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  needs_confirmation INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS favorites (
  id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL,
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  UNIQUE (visitor_id, property_id)
);

CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  url TEXT NOT NULL,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  data BLOB,
  created_at TEXT NOT NULL,
  uploaded_by TEXT
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  actor_name TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at);
`;

export const SCHEMA_POSTGRES = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin','admin','property_manager','sales_employee')),
  password_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS areas (
  id INTEGER GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  is_covered INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS properties (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_ar TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  purpose TEXT NOT NULL CHECK (purpose IN ('sale','rent')),
  price INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EGP',
  price_note_ar TEXT NOT NULL DEFAULT '',
  price_note_en TEXT NOT NULL DEFAULT '',
  area_sqm INTEGER,
  category_id INTEGER REFERENCES categories(id),
  area_id INTEGER REFERENCES areas(id),
  location_note_ar TEXT NOT NULL DEFAULT '',
  location_note_en TEXT NOT NULL DEFAULT '',
  bedrooms INTEGER,
  bathrooms INTEGER,
  receptions INTEGER,
  floor INTEGER,
  building_floors INTEGER,
  finishing TEXT,
  furnishing TEXT,
  has_elevator INTEGER,
  electricity_meter TEXT,
  water_meter TEXT,
  gas_meter TEXT,
  ownership_status TEXT,
  payment_cash INTEGER NOT NULL DEFAULT 1,
  payment_installment INTEGER NOT NULL DEFAULT 0,
  installment_terms_ar TEXT NOT NULL DEFAULT '',
  installment_terms_en TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','available','reserved','sold','rented','hidden')),
  is_featured INTEGER NOT NULL DEFAULT 0,
  featured_order INTEGER NOT NULL DEFAULT 0,
  show_on_home INTEGER NOT NULL DEFAULT 0,
  seo_title_ar TEXT NOT NULL DEFAULT '',
  seo_title_en TEXT NOT NULL DEFAULT '',
  seo_description_ar TEXT NOT NULL DEFAULT '',
  seo_description_en TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location_accuracy TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  published_at TEXT,
  created_by TEXT,
  updated_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status);
CREATE INDEX IF NOT EXISTS idx_properties_purpose ON properties(purpose);
CREATE INDEX IF NOT EXISTS idx_properties_price ON properties(price);
CREATE INDEX IF NOT EXISTS idx_properties_area ON properties(area_id);
CREATE INDEX IF NOT EXISTS idx_properties_category ON properties(category_id);
CREATE INDEX IF NOT EXISTS idx_properties_featured ON properties(is_featured, featured_order);

CREATE TABLE IF NOT EXISTS property_images (
  id TEXT PRIMARY KEY,
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt_ar TEXT NOT NULL DEFAULT '',
  alt_en TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_cover INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_property_images_property ON property_images(property_id, sort_order);

CREATE TABLE IF NOT EXISTS property_features (
  id TEXT PRIMARY KEY,
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  label_ar TEXT NOT NULL,
  label_en TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_property_features_property ON property_features(property_id, sort_order);

CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp TEXT NOT NULL DEFAULT '',
  property_id TEXT REFERENCES properties(id) ON DELETE SET NULL,
  message TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'website',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','interested','negotiation','converted','not_interested')),
  assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
  internal_notes TEXT NOT NULL DEFAULT '',
  follow_up_at TEXT,
  consent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  property_id TEXT REFERENCES properties(id) ON DELETE SET NULL,
  preferred_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','cancelled','completed')),
  assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
  notes TEXT NOT NULL DEFAULT '',
  consent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status, preferred_at);

CREATE TABLE IF NOT EXISTS homepage_sections (
  key TEXT PRIMARY KEY,
  visible INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  title_ar TEXT NOT NULL DEFAULT '',
  title_en TEXT NOT NULL DEFAULT '',
  subtitle_ar TEXT NOT NULL DEFAULT '',
  subtitle_en TEXT NOT NULL DEFAULT '',
  body_ar TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  needs_confirmation INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS favorites (
  id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL,
  property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  UNIQUE (visitor_id, property_id)
);

CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  url TEXT NOT NULL,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  data BYTEA,
  created_at TEXT NOT NULL,
  uploaded_by TEXT
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  actor_name TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at);
`;

// ---------------------------------------------------------------------------
// Seed data
// ---------------------------------------------------------------------------

// [key, value, needsConfirmation]
// Contact details come from three sources that disagree. None of them is
// confirmed by the owner, so all of them stay flagged and hidden in public.
export const DEFAULT_SETTINGS: Array<[string, string, number]> = [
  ["company_name_ar", "شركة السلطان للاستثمار العقاري", 0],
  ["company_name_en", "Sultan Real Estate", 0],
  ["brand_short_ar", "السلطان العقاري", 0],
  ["brand_short_en", "AL SOLTAN", 0],
  ["logo_url", "/brand/logo-full.jpg", 0],
  ["brand_note", "Logo is cropped from the Facebook photo supplied by the owner (black background, gold house mark). A vector original is needed before print use.", 0],

  // Confirmed by the owner (via the client, Dec 2026): the Facebook panel set plus the
  // logo number are live. The two numbers from earlier supplied information are not in
  // any supplied image, so they stay flagged and hidden until the owner confirms them.
  ["contact_phone_page", "011 15552522", 0],
  ["contact_phone_logo", "01155506071", 0],
  ["contact_phone_previous", "01045950055", 1],
  ["contact_whatsapp_page", "+20 10 06554838", 0],
  ["contact_whatsapp_previous", "01115552522", 1],
  ["contact_email", "ali01145950055@gmail.com", 0],
  ["contact_address_ar", "", 1],
  ["contact_address_en", "", 1],
  ["contact_hours_ar", "", 1],
  ["contact_hours_en", "", 1],

  ["social_facebook_url", "https://www.facebook.com/Sultan.Real.Estate112233?mibextid=ZbWKwL", 0],
  ["social_facebook_username_1", "sultan_aqar", 0],
  ["social_facebook_username_2", "", 1],
  ["social_messenger_label", "Sultan Real Estate - السلطان العقاري", 0],

  ["facebook_followers", "289K", 0],
  ["facebook_reactions", "210K", 0],
  ["facebook_reviews", "4", 0],
  ["facebook_category", "Real Estate Investment Firm", 0],
  ["facebook_community_name", "شركه السلطان العقاري", 0],
  ["facebook_community_members", "1.7K", 0],
  ["facebook_location_ar", "القاهرة، مصر", 0],
  ["facebook_location_en", "Cairo, Egypt", 0],
  ["social_proof_captured", "December 2026", 0],

  ["seo_title_ar", "السلطان العقاري | عقارات للبيع والإيجار في النزهة الجديدة", 0],
  ["seo_title_en", "AL SOLTAN Real Estate | Property for sale and rent in New Nozha", 0],
  ["seo_description_ar", "بيع وشراء وتأجير وإدارة العقارات في النزهة الجديدة وشرق بركات، القاهرة.", 0],
  ["seo_description_en", "Buying, selling, renting and property management in New Nozha and East Barakat, Cairo.", 0],

  ["demo_mode", "1", 0],
  ["demo_notice_ar", "نسخة تجريبية للمراجعة. البيانات والصور المعروضة تجريبية وليست عقارات حقيقية.", 0],
  ["demo_notice_en", "Review demo. Listings and images shown are sample data, not real properties.", 0],
  ["contact_pending_note_ar", "بيانات التواصل غير المؤكدة لا تظهر للزوار. الأرقام التي أكدها المالك فقط هي المعروضة.", 0],
  ["contact_pending_note_en", "Unconfirmed contact details stay hidden. Only the numbers the owner confirmed are shown.", 0],
  ["contact_confirmation_source", "Confirmed by the owner through the client (Dec 2026). Primary set = the Facebook page contact panel; secondary = the number printed on the logo.", 0],
];

export const DEFAULT_SECTIONS = [
  {
    key: "hero",
    visible: 1,
    title_ar: "عقار في النزهة الجديدة، باختيار مدروس",
    title_en: "New Nozha property, chosen with care",
    subtitle_ar: "بيع وشراء وتأجير وإدارة عقارات في النزهة الجديدة وشرق بركات، حول محطة مترو هشام بركات.",
    subtitle_en: "Buying, selling, renting and property management in New Nozha and East Barakat, around Hisham Barakat metro station.",
    body_ar: "",
    body_en: "",
    image_url: "",
  },
  {
    key: "search",
    visible: 1,
    title_ar: "ابحث عن عقارك",
    title_en: "Find your property",
    subtitle_ar: "حدّد الغرض والمنطقة والميزانية.",
    subtitle_en: "Choose the purpose, the area and the budget.",
    body_ar: "",
    body_en: "",
    image_url: "",
  },
  {
    key: "featured",
    visible: 1,
    title_ar: "عقارات مختارة",
    title_en: "Featured properties",
    subtitle_ar: "اختيارات الفريق من المعروض حاليًا.",
    subtitle_en: "The team's current selection.",
    body_ar: "",
    body_en: "",
    image_url: "",
  },
  {
    key: "latest",
    visible: 1,
    title_ar: "أحدث العقارات",
    title_en: "Latest properties",
    subtitle_ar: "أضيفت حديثًا إلى قائمة المعروض.",
    subtitle_en: "Recently added to the list.",
    body_ar: "",
    body_en: "",
    image_url: "",
  },
  {
    key: "areas",
    visible: 1,
    title_ar: "مناطق نعمل فيها",
    title_en: "Areas we work in",
    subtitle_ar: "نطاق العمل كما ورد في بيانات الشركة.",
    subtitle_en: "Our coverage, as described by the company.",
    body_ar: "",
    body_en: "",
    image_url: "",
  },
  {
    key: "about",
    visible: 1,
    title_ar: "عن السلطان العقاري",
    title_en: "About AL SOLTAN",
    subtitle_ar: "خدمات عقارية متكاملة بفريق متخصص.",
    subtitle_en: "Integrated property services from a specialised team.",
    body_ar:
      "شركة عقارات متخصصة في تقديم خدمات عقارية متكاملة تشمل البيع والشراء والتأجير وإدارة العقارات. نسعى لتلبية احتياجات عملائنا بكفاءة واحترافية عالية من خلال فريق متخصص وملتزم بتقديم أفضل الخدمات، وتهدف شركتنا إلى إيجاد الحلول العقارية المثالية لعملائنا.",
    body_en:
      "A real estate company specialised in integrated property services covering sales, purchases, leasing and property management. We work to meet our clients' needs efficiently and professionally through a specialised team committed to delivering the best service, and our company aims to find the ideal property solutions for our clients.",
    image_url: "",
  },
  {
    key: "services",
    visible: 1,
    title_ar: "خدماتنا",
    title_en: "Our services",
    subtitle_ar: "",
    subtitle_en: "",
    body_ar: "",
    body_en: "",
    image_url: "",
  },
  {
    key: "why",
    visible: 1,
    title_ar: "لماذا السلطان العقاري",
    title_en: "Why AL SOLTAN",
    subtitle_ar: "",
    subtitle_en: "",
    body_ar: "",
    body_en: "",
    image_url: "",
  },
  {
    key: "social_proof",
    visible: 1,
    title_ar: "على صفحتنا على فيسبوك",
    title_en: "From our Facebook page",
    subtitle_ar: "",
    subtitle_en: "",
    body_ar: "",
    body_en: "",
    image_url: "",
  },
  {
    key: "cta",
    visible: 1,
    title_ar: "تبحث عن عقار أو تفكر في البيع؟",
    title_en: "Looking for a property, or thinking of selling?",
    subtitle_ar: "اترك بياناتك وسيتواصل معك الفريق.",
    subtitle_en: "Leave your details and the team will get back to you.",
    body_ar: "",
    body_en: "",
    image_url: "",
  },
];

export const DEFAULT_CATEGORIES = [
  { slug: "apartment", name_ar: "شقة", name_en: "Apartment" },
  { slug: "duplex", name_ar: "دوبلكس", name_en: "Duplex" },
  { slug: "roof", name_ar: "روف / سطح", name_en: "Roof" },
  { slug: "studio", name_ar: "استوديو", name_en: "Studio" },
  { slug: "commercial", name_ar: "محل تجاري", name_en: "Commercial unit" },
  { slug: "office", name_ar: "مكتب إداري", name_en: "Office" },
];

export const DEFAULT_AREAS = [
  { slug: "new-nozha", name_ar: "النزهة الجديدة", name_en: "New Nozha", is_covered: 1 },
  { slug: "hisham-barakat", name_ar: "هشام بركات", name_en: "Hisham Barakat", is_covered: 0 },
  { slug: "east-barakat", name_ar: "شرق بركات", name_en: "East Barakat", is_covered: 1 },
  { slug: "other", name_ar: "مناطق أخرى", name_en: "Other areas", is_covered: 0 },
];
