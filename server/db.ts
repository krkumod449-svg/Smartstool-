import Database from 'better-sqlite3';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  SEED_BLOG_POSTS,
  SEED_CATEGORIES,
  SEED_EXTERNAL_LINKS,
  SEED_NOTIFICATION_SOURCES,
  SEED_OFFICIAL_ITEMS,
  SEED_PAGES,
  SEED_TOOLS,
} from './seedData.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'smart_tools.db');
export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'super_admin',
      must_change_password INTEGER NOT NULL DEFAULT 1,
      two_factor_enabled INTEGER NOT NULL DEFAULT 0,
      last_login_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT UNIQUE NOT NULL,
      admin_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      revoked INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS admin_activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER,
      admin_email TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT,
      details TEXT,
      reason TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscription_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price_inr INTEGER NOT NULL DEFAULT 0,
      duration_days INTEGER NOT NULL DEFAULT 30,
      billing_cycle TEXT NOT NULL DEFAULT 'monthly',
      is_active INTEGER NOT NULL DEFAULT 1,
      ai_daily_limit INTEGER NOT NULL DEFAULT 15,
      pdf_daily_limit INTEGER NOT NULL DEFAULT 20,
      image_daily_limit INTEGER NOT NULL DEFAULT 20,
      max_file_size_mb INTEGER NOT NULL DEFAULT 15,
      premium_tools_access INTEGER NOT NULL DEFAULT 0,
      ad_free INTEGER NOT NULL DEFAULT 0,
      features_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      uid TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      photo_url TEXT DEFAULT '',
      account_status TEXT NOT NULL DEFAULT 'active',
      subscription_plan_id INTEGER,
      subscription_plan_name TEXT NOT NULL DEFAULT 'Free Plan',
      subscription_status TEXT NOT NULL DEFAULT 'free',
      subscription_expires_at TEXT,
      ai_requests_today INTEGER NOT NULL DEFAULT 0,
      ai_requests_date TEXT DEFAULT '',
      files_processed_today INTEGER NOT NULL DEFAULT 0,
      saved_tools_json TEXT NOT NULL DEFAULT '[]',
      recent_tools_json TEXT NOT NULL DEFAULT '[]',
      downloads_json TEXT NOT NULL DEFAULT '[]',
      admin_notes TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      last_login_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_sessions (
      id TEXT PRIMARY KEY,
      user_uid TEXT NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      login_date TEXT NOT NULL,
      login_time TEXT NOT NULL,
      day_of_week TEXT NOT NULL,
      session_start_iso TEXT NOT NULL,
      last_activity_iso TEXT NOT NULL,
      logout_date TEXT DEFAULT '',
      logout_time TEXT DEFAULT '',
      session_end_iso TEXT DEFAULT '',
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      login_method TEXT NOT NULL DEFAULT 'Google',
      status TEXT NOT NULL DEFAULT 'active',
      subscription_plan TEXT NOT NULL DEFAULT 'Free Plan',
      account_status TEXT NOT NULL DEFAULT 'active'
    );

    CREATE TABLE IF NOT EXISTS payment_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_uid TEXT NOT NULL,
      user_name TEXT NOT NULL,
      user_email TEXT NOT NULL,
      plan_id INTEGER NOT NULL,
      plan_name TEXT NOT NULL,
      amount_inr INTEGER NOT NULL,
      upi_app_used TEXT DEFAULT 'UPI App',
      utr_number TEXT NOT NULL,
      screenshot_data_url TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      admin_note TEXT DEFAULT '',
      reviewed_by TEXT DEFAULT '',
      reviewed_at TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_uid TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      slug TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      hindi_name TEXT NOT NULL,
      description TEXT NOT NULL,
      icon_name TEXT NOT NULL,
      color_accent TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_enabled INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS tools (
      slug TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category_slug TEXT NOT NULL,
      short_desc TEXT NOT NULL,
      instructions TEXT NOT NULL,
      icon_name TEXT NOT NULL,
      is_premium INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      external_url TEXT DEFAULT '',
      external_label TEXT DEFAULT '',
      api_provider TEXT DEFAULT 'local',
      daily_limit INTEGER NOT NULL DEFAULT 25,
      max_file_mb INTEGER NOT NULL DEFAULT 25,
      is_popular INTEGER NOT NULL DEFAULT 0,
      is_trending INTEGER NOT NULL DEFAULT 0,
      is_recent INTEGER NOT NULL DEFAULT 0,
      seo_title TEXT DEFAULT '',
      seo_description TEXT DEFAULT '',
      usage_count INTEGER NOT NULL DEFAULT 0,
      language_tags TEXT DEFAULT 'english,hindi'
    );

    CREATE TABLE IF NOT EXISTS official_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_type TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      department TEXT NOT NULL,
      state_region TEXT DEFAULT 'All India',
      overview TEXT NOT NULL,
      eligibility TEXT DEFAULT '',
      benefits TEXT DEFAULT '',
      documents_required TEXT DEFAULT '',
      application_process TEXT DEFAULT '',
      age_limit TEXT DEFAULT '',
      qualification TEXT DEFAULT '',
      application_fee TEXT DEFAULT '',
      selection_process TEXT DEFAULT '',
      publication_date TEXT DEFAULT '',
      last_date TEXT DEFAULT '',
      official_url TEXT NOT NULL,
      apply_url TEXT DEFAULT '',
      status_check_url TEXT DEFAULT '',
      notification_url TEXT DEFAULT '',
      admit_card_url TEXT DEFAULT '',
      result_url TEXT DEFAULT '',
      source_name TEXT NOT NULL,
      last_verified_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      is_pinned INTEGER NOT NULL DEFAULT 0,
      faqs_json TEXT DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notification_sources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      feed_url TEXT UNIQUE NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'rss',
      category TEXT NOT NULL,
      department TEXT NOT NULL,
      is_enabled INTEGER NOT NULL DEFAULT 1,
      last_checked_at TEXT DEFAULT '',
      last_status TEXT DEFAULT 'ready'
    );

    CREATE TABLE IF NOT EXISTS external_links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      department TEXT NOT NULL,
      url TEXT NOT NULL,
      button_label TEXT NOT NULL DEFAULT 'Visit Official Website',
      link_type TEXT NOT NULL DEFAULT 'official_govt',
      last_verified_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      broken_reports_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS blog_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL,
      tags TEXT DEFAULT '',
      author_name TEXT NOT NULL DEFAULT 'Abhishek Kumar',
      status TEXT NOT NULL DEFAULT 'published',
      seo_title TEXT DEFAULT '',
      seo_description TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pages (
      slug TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      seo_title TEXT DEFAULT '',
      seo_description TEXT DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS website_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL DEFAULT 'contact',
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      tool_or_url TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS error_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      route TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      discount_percent INTEGER NOT NULL DEFAULT 10,
      is_active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();

  // Seed default subscription plans
  const planCount = (db.prepare('SELECT COUNT(*) as c FROM subscription_plans').get() as { c: number }).c;
  if (planCount === 0) {
    const insertPlan = db.prepare(`
      INSERT INTO subscription_plans (
        slug, name, description, price_inr, duration_days, billing_cycle, is_active,
        ai_daily_limit, pdf_daily_limit, image_daily_limit, max_file_size_mb,
        premium_tools_access, ad_free, features_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertPlan.run(
      'free',
      'Free Plan',
      'Essential everyday tools for students, professionals, and citizens.',
      0,
      3650,
      'free',
      1,
      15,
      20,
      20,
      15,
      0,
      0,
      JSON.stringify([
        'Access to all standard Free Tools across 10 categories',
        '15 AI Creator & AI Tool requests per day',
        '20 PDF & Image files per day (up to 15 MB)',
        'Standard ATS & Fresher Resume templates',
        'All Financial & Daily Calculators',
        'Verified Government Schemes, Jobs & Scholarships',
      ]),
      now
    );
    insertPlan.run(
      'pro-monthly',
      'Premium Monthly',
      'Higher AI limits, ad-free workspace, and full PDF/Image/Resume studio.',
      199,
      30,
      'monthly',
      1,
      200,
      200,
      200,
      100,
      1,
      1,
      JSON.stringify([
        '200 AI Creator & AI Tool requests per day',
        'All Premium AI, Resume Improver & OCR tools unlocked',
        '200 PDF & Image files per day (up to 100 MB)',
        'All 5 ATS, Experienced & Executive Resume templates',
        '100% Ad-free clean workspace',
        'Priority email support at krkumod449@gmail.com',
      ]),
      now
    );
    insertPlan.run(
      'pro-yearly',
      'Premium Yearly',
      'Best value full-year access for creators, power users, and teams.',
      1499,
      365,
      'yearly',
      1,
      500,
      500,
      500,
      200,
      1,
      1,
      JSON.stringify([
        '500 AI Creator & AI Tool requests per day',
        'Every Premium tool & template unlocked all year',
        'Up to 200 MB file processing limits',
        'Ad-free experience across Desktop & Mobile',
        'Unlimited saved resumes & priority support',
        'Save over 37% compared to monthly billing',
      ]),
      now
    );
  }

  // Seed categories
  const insertCat = db.prepare(`
    INSERT OR IGNORE INTO categories (slug, name, hindi_name, description, icon_name, color_accent, sort_order, is_enabled)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `);
  for (const c of SEED_CATEGORIES) {
    insertCat.run(c.slug, c.name, c.hindi_name, c.description, c.icon_name, c.color_accent, c.sort_order);
  }

  // Seed tools
  const insertTool = db.prepare(`
    INSERT OR IGNORE INTO tools (
      slug, name, category_slug, short_desc, instructions, icon_name, is_premium, status,
      external_url, external_label, api_provider, daily_limit, max_file_mb,
      is_popular, is_trending, is_recent, seo_title, seo_description, usage_count, language_tags
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `);
  for (const t of SEED_TOOLS) {
    insertTool.run(
      t.slug,
      t.name,
      t.category_slug,
      t.short_desc,
      t.instructions,
      t.icon_name,
      t.is_premium,
      t.status,
      t.external_url,
      t.external_label,
      t.api_provider,
      t.daily_limit,
      t.max_file_mb,
      t.is_popular,
      t.is_trending,
      t.is_recent,
      `${t.name} – All-in-One Smart Tools`,
      t.short_desc,
      t.language_tags
    );
  }

  // Seed verified official items
  const officialCount = (db.prepare('SELECT COUNT(*) as c FROM official_items').get() as { c: number }).c;
  if (officialCount === 0) {
    const insertOff = db.prepare(`
      INSERT INTO official_items (
        item_type, category, title, department, state_region, overview, eligibility, benefits,
        documents_required, application_process, age_limit, qualification, application_fee,
        selection_process, publication_date, last_date, official_url, apply_url, status_check_url,
        notification_url, admit_card_url, result_url, source_name, last_verified_date, status, is_pinned, faqs_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of SEED_OFFICIAL_ITEMS) {
      const i = item as Record<string, unknown>;
      insertOff.run(
        i.item_type || 'scheme',
        i.category || '',
        i.title || '',
        i.department || '',
        i.state_region || 'All India',
        i.overview || '',
        i.eligibility || '',
        i.benefits || '',
        i.documents_required || '',
        i.application_process || '',
        i.age_limit || '',
        i.qualification || '',
        i.application_fee || '',
        i.selection_process || '',
        i.publication_date || '2026-12-01',
        i.last_date || '',
        i.official_url || '',
        i.apply_url || '',
        i.status_check_url || '',
        i.notification_url || '',
        i.admit_card_url || '',
        i.result_url || '',
        i.source_name || '',
        i.last_verified_date || '2026-12-01',
        i.status || 'published',
        i.is_pinned || 0,
        i.faqs_json || '[]',
        now
      );
    }
  }

  // Seed notification sources
  const insertSource = db.prepare(`
    INSERT OR IGNORE INTO notification_sources (name, feed_url, source_type, category, department, is_enabled)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const s of SEED_NOTIFICATION_SOURCES) {
    insertSource.run(s.name, s.feed_url, s.source_type, s.category, s.department, s.is_enabled);
  }

  // Seed external links
  const extCount = (db.prepare('SELECT COUNT(*) as c FROM external_links').get() as { c: number }).c;
  if (extCount === 0) {
    const insertExt = db.prepare(`
      INSERT INTO external_links (title, category, department, url, button_label, link_type, last_verified_date, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'active')
    `);
    for (const l of SEED_EXTERNAL_LINKS) {
      insertExt.run(l.title, l.category, l.department, l.url, l.button_label, l.link_type, l.last_verified_date);
    }
  }

  // Seed pages
  const insertPage = db.prepare(`
    INSERT OR IGNORE INTO pages (slug, title, content, seo_title, seo_description, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const p of SEED_PAGES) {
    insertPage.run(p.slug, p.title, p.content, p.seo_title, p.seo_description, now);
  }

  // Seed blog posts
  const insertBlog = db.prepare(`
    INSERT OR IGNORE INTO blog_posts (slug, title, excerpt, content, category, tags, author_name, status, seo_title, seo_description, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const b of SEED_BLOG_POSTS) {
    insertBlog.run(b.slug, b.title, b.excerpt, b.content, b.category, b.tags, b.author_name, b.status, b.seo_title, b.seo_description, now, now);
  }

  // Seed website settings
  const defaultSettings: Record<string, string> = {
    site_name: 'All-in-One Smart Tools',
    tagline: 'All Your Digital Tools in One Place – Free, Fast & Smart.',
    support_email: 'krkumod449@gmail.com',
    developer_credit: 'Developed by Abhishek Kumar',
    copyright_text: `Copyright © ${new Date().getFullYear()} All-in-One Smart Tools. All Rights Reserved.`,
    upi_id: 'allinonesmarttools@upi',
    upi_payee_name: 'All-in-One Smart Tools',
    upi_qr_data_url: '',
    upi_instructions:
      '1. Scan the QR code or tap your UPI app (Google Pay, PhonePe, Paytm, BHIM, Amazon Pay).\n2. Pay the exact plan amount shown.\n3. Copy your 12-digit UTR / Transaction ID and upload the payment screenshot below.\n4. Your Premium plan activates strictly after Admin verifies receipt in the bank/UPI account.',
    ai_provider_enabled: 'true',
    ai_external_fallback_url: 'https://gemini.google.com/',
    ai_daily_free_limit: '15',
    ads_enabled: 'true',
    adsense_client_id: '',
    ad_slot_header: 'true',
    ad_slot_homepage: 'true',
    ad_slot_sidebar: 'true',
    ad_slot_incontent: 'true',
    ad_slot_footer: 'true',
    seo_default_title: 'All-in-One Smart Tools – Free, Fast & Smart Digital Platform',
    seo_default_description: 'All Your Digital Tools in One Place – PDF tools, AI creator, calculators, resume builder, government schemes, image tools, jobs, YouTube tools, education, and travel planner.',
    ga_measurement_id: '',
    gsc_verification: '',
    languages_json: JSON.stringify([
      { code: 'en', name: 'English', native: 'English', enabled: true },
      { code: 'hi', name: 'Hindi', native: 'हिन्दी', enabled: true },
      { code: 'bn', name: 'Bengali', native: 'বাংলা', enabled: true },
      { code: 'ta', name: 'Tamil', native: 'தமிழ்', enabled: true },
      { code: 'te', name: 'Telugu', native: 'తెలుగు', enabled: true },
      { code: 'mr', name: 'Marathi', native: 'मराठी', enabled: true },
    ]),
    homepage_sections_json: JSON.stringify({
      hero: true,
      popular: true,
      categories: true,
      trending: true,
      recent: true,
      free: true,
      premium: true,
      aiAssistant: true,
      schemesJobs: true,
      scholarships: true,
      calculators: true,
      youtube: true,
      whyChoose: true,
      faq: true,
      newsletter: true,
    }),
  };

  const insertSetting = db.prepare('INSERT OR IGNORE INTO website_settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  // Bootstrap Admin from environment variables if explicitly provided
  const envAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const envAdminPass = (process.env.ADMIN_INITIAL_PASSWORD || '').trim();
  if (envAdminEmail && envAdminPass) {
    const existingAdmin = db.prepare('SELECT id FROM admins WHERE email = ?').get(envAdminEmail);
    if (!existingAdmin) {
      db.prepare(`
        INSERT INTO admins (username, email, password_hash, role, must_change_password, created_at, updated_at)
        VALUES (?, ?, ?, 'super_admin', 1, ?, ?)
      `).run(envAdminEmail.split('@')[0], envAdminEmail, hashPassword(envAdminPass), now, now);
    }
  }
}

export function getSettingsMap(): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM website_settings').all() as { key: string; value: string }[];
  const out: Record<string, string> = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export function logAdminAction(
  adminId: number | null,
  adminEmail: string,
  action: string,
  targetType: string,
  targetId = '',
  details = '',
  reason = ''
) {
  db.prepare(`
    INSERT INTO admin_activity_logs (admin_id, admin_email, action, target_type, target_id, details, reason, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(adminId, adminEmail, action, targetType, targetId, details, reason, new Date().toISOString());
}

export function logServerError(route: string, message: string) {
  try {
    db.prepare('INSERT INTO error_logs (route, message, created_at) VALUES (?, ?, ?)').run(
      route,
      message.slice(0, 1000),
      new Date().toISOString()
    );
  } catch {
    // ignore logging failure
  }
}

export function markStaleSessionsInterrupted() {
  const cutoffIso = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const stale = db
    .prepare(`SELECT id, session_start_iso, last_activity_iso FROM user_sessions WHERE status = 'active' AND last_activity_iso < ?`)
    .all(cutoffIso) as { id: string; session_start_iso: string; last_activity_iso: string }[];

  const upd = db.prepare(`
    UPDATE user_sessions
    SET status = 'interrupted', duration_seconds = ?
    WHERE id = ?
  `);

  for (const s of stale) {
    const startMs = Date.parse(s.session_start_iso) || Date.now();
    const lastMs = Date.parse(s.last_activity_iso) || startMs;
    const dur = Math.max(0, Math.floor((lastMs - startMs) / 1000));
    upd.run(dur, s.id);
  }
}
