import Parser from 'rss-parser';
import { db, logServerError } from './db.ts';

const parser = new Parser({
  timeout: 10000,
  headers: {
    'User-Agent': 'AllInOneSmartTools-OfficialFeedMonitor/1.0',
    Accept: 'application/rss+xml, application/xml, text/xml',
  },
});

const ALLOWED_GOV_DOMAINS = [
  'gov.in',
  'nic.in',
  'ac.in',
  'rbi.org.in',
  'pib.gov.in',
  'india.gov.in',
  'upsc.gov.in',
  'ssc.gov.in',
  'nta.ac.in',
  'ugc.gov.in',
];

export function isSafeOfficialFeedUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    // Block loopback, localhost, private IP ranges, metadata endpoints
    if (
      host === 'localhost' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host === '::1'
    ) {
      return false;
    }
    return ALLOWED_GOV_DOMAINS.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
  } catch {
    return false;
  }
}

export async function syncOfficialNotifications(): Promise<{
  checkedSources: number;
  addedPending: number;
  duplicatesSkipped: number;
  errors: string[];
}> {
  const sources = db
    .prepare('SELECT * FROM notification_sources WHERE is_enabled = 1')
    .all() as Array<{
    id: number;
    name: string;
    feed_url: string;
    source_type: string;
    category: string;
    department: string;
  }>;

  let addedPending = 0;
  let duplicatesSkipped = 0;
  const errors: string[] = [];
  const nowIso = new Date().toISOString();
  const todayDate = nowIso.slice(0, 10);

  const checkDup = db.prepare(
    'SELECT id FROM official_items WHERE title = ? OR official_url = ? LIMIT 1'
  );
  const insertItem = db.prepare(`
    INSERT INTO official_items (
      item_type, category, title, department, state_region, overview,
      publication_date, last_date, official_url, apply_url, notification_url,
      source_name, last_verified_date, status, is_pinned, faqs_json, created_at
    ) VALUES ('notification', ?, ?, ?, 'All India', ?, ?, '', ?, ?, ?, ?, ?, 'pending_verification', 0, '[]', ?)
  `);
  const updateSource = db.prepare(
    'UPDATE notification_sources SET last_checked_at = ?, last_status = ? WHERE id = ?'
  );

  for (const src of sources) {
    if (!isSafeOfficialFeedUrl(src.feed_url)) {
      const errMsg = `Skipped non-allowlisted feed URL: ${src.name}`;
      errors.push(errMsg);
      updateSource.run(nowIso, 'blocked_non_official_domain', src.id);
      continue;
    }

    try {
      const feed = await parser.parseURL(src.feed_url);
      const items = (feed.items || []).slice(0, 12);

      for (const entry of items) {
        const title = (entry.title || '').trim().slice(0, 220);
        const link = (entry.link || '').trim();
        if (!title || !link || !isSafeOfficialFeedUrl(link)) continue;

        const existing = checkDup.get(title, link);
        if (existing) {
          duplicatesSkipped++;
          continue;
        }

        const desc = (entry.contentSnippet || entry.content || '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 500);
        const pubDate = entry.isoDate ? entry.isoDate.slice(0, 10) : todayDate;

        insertItem.run(
          src.category,
          title,
          src.department,
          desc || `Official release detected from ${src.name}. Review full notice on the official website.`,
          pubDate,
          link,
          link,
          link,
          src.name,
          todayDate,
          nowIso
        );
        addedPending++;
      }

      updateSource.run(nowIso, `ok (${items.length} fetched)`, src.id);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${src.name}: ${msg}`);
      updateSource.run(nowIso, `error: ${msg.slice(0, 120)}`, src.id);
      logServerError('notifications.sync', `${src.name}: ${msg}`);
    }
  }

  return {
    checkedSources: sources.length,
    addedPending,
    duplicatesSkipped,
    errors,
  };
}
