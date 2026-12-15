import crypto from 'crypto';
import type { Express, Request, Response } from 'express';
import { db, getSettingsMap, logServerError, markStaleSessionsInterrupted } from './db.ts';
import { generateAiSpeech, generateAiText, isGeminiConfigured } from './gemini.ts';

const rateBucket = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxPerMinute: number): boolean {
  const now = Date.now();
  const entry = rateBucket.get(key);
  if (!entry || entry.resetAt < now) {
    rateBucket.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= maxPerMinute) return false;
  entry.count += 1;
  return true;
}

function clientKey(req: Request, scope: string): string {
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || 'local';
  return `${scope}:${ip}`;
}

function formatDateTimeIST(date: Date) {
  const ist = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  const yyyy = ist.getUTCFullYear();
  const mm = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(ist.getUTCDate()).padStart(2, '0');
  const hh = String(ist.getUTCHours()).padStart(2, '0');
  const mi = String(ist.getUTCMinutes()).padStart(2, '0');
  const ss = String(ist.getUTCSeconds()).padStart(2, '0');
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return {
    dateStr: `${yyyy}-${mm}-${dd}`,
    timeStr: `${hh}:${mi}:${ss} IST`,
    dayOfWeek: days[ist.getUTCDay()],
  };
}

function getEffectiveUserPlan(uid: string) {
  const user = db.prepare('SELECT * FROM users WHERE uid = ?').get(uid) as Record<string, unknown> | undefined;
  if (!user) return null;

  const nowIso = new Date().toISOString();
  if (
    user.subscription_status === 'active' &&
    typeof user.subscription_expires_at === 'string' &&
    user.subscription_expires_at &&
    user.subscription_expires_at < nowIso
  ) {
    db.prepare(`
      UPDATE users
      SET subscription_status = 'expired', subscription_plan_name = 'Free Plan'
      WHERE uid = ?
    `).run(uid);
    user.subscription_status = 'expired';
    user.subscription_plan_name = 'Free Plan';
  }

  let plan: Record<string, unknown> | undefined;
  if (user.subscription_status === 'active' && user.subscription_plan_id) {
    plan = db.prepare('SELECT * FROM subscription_plans WHERE id = ?').get(user.subscription_plan_id) as
      | Record<string, unknown>
      | undefined;
  }
  if (!plan) {
    plan = db.prepare("SELECT * FROM subscription_plans WHERE slug = 'free' LIMIT 1").get() as
      | Record<string, unknown>
      | undefined;
  }

  return { user, plan };
}

export function registerPublicRoutes(app: Express) {
  // Public catalog bootstrap
  app.get('/api/public/bootstrap', (_req: Request, res: Response) => {
    markStaleSessionsInterrupted();
    const settings = getSettingsMap();
    const categories = db
      .prepare('SELECT * FROM categories WHERE is_enabled = 1 ORDER BY sort_order ASC')
      .all();
    const tools = db
      .prepare("SELECT * FROM tools WHERE status != 'inactive' ORDER BY is_popular DESC, name ASC")
      .all();
    const plans = db
      .prepare('SELECT * FROM subscription_plans WHERE is_active = 1 ORDER BY price_inr ASC')
      .all();
    const officialItems = db
      .prepare("SELECT * FROM official_items WHERE status = 'published' ORDER BY is_pinned DESC, created_at DESC LIMIT 60")
      .all();
    const externalLinks = db
      .prepare("SELECT * FROM external_links WHERE status = 'active' ORDER BY id ASC")
      .all();
    const blogPosts = db
      .prepare("SELECT * FROM blog_posts WHERE status = 'published' ORDER BY created_at DESC LIMIT 20")
      .all();

    res.json({
      settings,
      aiConfigured: isGeminiConfigured() && settings.ai_provider_enabled !== 'false',
      categories,
      tools,
      plans,
      officialItems,
      externalLinks,
      blogPosts,
    });
  });

  app.get('/api/pages/:slug', (req: Request, res: Response) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const page = db.prepare('SELECT * FROM pages WHERE slug = ?').get(slug);
    if (!page) {
      return res.status(404).json({ error: 'Page not found' });
    }
    res.json(page);
  });

  app.get('/api/blog', (_req: Request, res: Response) => {
    const posts = db
      .prepare("SELECT * FROM blog_posts WHERE status = 'published' ORDER BY created_at DESC")
      .all();
    res.json({ posts });
  });

  // Google-authenticated user session start (records Login Date, Time, Day, Start)
  app.post('/api/user/session-start', (req: Request, res: Response) => {
    const { uid, fullName, email, photoURL } = req.body || {};
    if (!uid || typeof uid !== 'string' || !email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Valid Google user uid and email are required.' });
    }

    const cleanUid = uid.trim().slice(0, 128);
    const cleanEmail = email.trim().toLowerCase().slice(0, 200);
    const cleanName = (typeof fullName === 'string' && fullName.trim() ? fullName.trim() : cleanEmail.split('@')[0]).slice(0, 120);
    const cleanPhoto = typeof photoURL === 'string' && /^https?:\/\//i.test(photoURL) ? photoURL.slice(0, 500) : '';

    const now = new Date();
    const nowIso = now.toISOString();
    const { dateStr, timeStr, dayOfWeek } = formatDateTimeIST(now);

    const existingUser = db.prepare('SELECT * FROM users WHERE uid = ?').get(cleanUid) as
      | Record<string, unknown>
      | undefined;

    if (existingUser) {
      if (existingUser.account_status === 'blocked') {
        return res.status(403).json({ error: 'This account has been blocked by the administrator.' });
      }
      db.prepare(`
        UPDATE users
        SET full_name = ?, email = ?, photo_url = ?, last_login_at = ?
        WHERE uid = ?
      `).run(cleanName, cleanEmail, cleanPhoto, nowIso, cleanUid);
    } else {
      const freePlan = db.prepare("SELECT id, name FROM subscription_plans WHERE slug = 'free' LIMIT 1").get() as
        | { id: number; name: string }
        | undefined;
      db.prepare(`
        INSERT INTO users (
          uid, full_name, email, photo_url, account_status, subscription_plan_id,
          subscription_plan_name, subscription_status, created_at, last_login_at
        ) VALUES (?, ?, ?, ?, 'active', ?, ?, 'free', ?, ?)
      `).run(
        cleanUid,
        cleanName,
        cleanEmail,
        cleanPhoto,
        freePlan?.id || null,
        freePlan?.name || 'Free Plan',
        nowIso,
        nowIso
      );
    }

    const effective = getEffectiveUserPlan(cleanUid);
    const sessionId = `sess_${crypto.randomBytes(12).toString('hex')}`;

    db.prepare(`
      INSERT INTO user_sessions (
        id, user_uid, full_name, email, login_date, login_time, day_of_week,
        session_start_iso, last_activity_iso, login_method, status, subscription_plan, account_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Google', 'active', ?, ?)
    `).run(
      sessionId,
      cleanUid,
      cleanName,
      cleanEmail,
      dateStr,
      timeStr,
      dayOfWeek,
      nowIso,
      nowIso,
      String(effective?.user.subscription_plan_name || 'Free Plan'),
      String(effective?.user.account_status || 'active')
    );

    res.json({
      sessionId,
      user: effective?.user,
      plan: effective?.plan,
    });
  });

  // Periodic activity heartbeat (keeps session active and updates lastActivityTime)
  app.post('/api/user/heartbeat', (req: Request, res: Response) => {
    const { sessionId, uid } = req.body || {};
    if (!sessionId || typeof sessionId !== 'string' || !uid || typeof uid !== 'string') {
      return res.status(400).json({ error: 'sessionId and uid required' });
    }
    const nowIso = new Date().toISOString();
    const row = db
      .prepare("SELECT session_start_iso FROM user_sessions WHERE id = ? AND user_uid = ? AND status = 'active'")
      .get(sessionId, uid) as { session_start_iso: string } | undefined;

    if (row) {
      const dur = Math.max(0, Math.floor((Date.now() - Date.parse(row.session_start_iso)) / 1000));
      db.prepare('UPDATE user_sessions SET last_activity_iso = ?, duration_seconds = ? WHERE id = ?').run(
        nowIso,
        dur,
        sessionId
      );
    }
    res.json({ ok: true });
  });

  // Explicit user logout (records exact logout date, logout time, duration, status = logged_out)
  app.post('/api/user/logout', (req: Request, res: Response) => {
    const { sessionId, uid } = req.body || {};
    if (!sessionId || typeof sessionId !== 'string' || !uid || typeof uid !== 'string') {
      return res.status(400).json({ error: 'sessionId and uid required' });
    }
    const now = new Date();
    const nowIso = now.toISOString();
    const { dateStr, timeStr } = formatDateTimeIST(now);
    const row = db
      .prepare('SELECT session_start_iso FROM user_sessions WHERE id = ? AND user_uid = ?')
      .get(sessionId, uid) as { session_start_iso: string } | undefined;

    if (row) {
      const dur = Math.max(0, Math.floor((now.getTime() - Date.parse(row.session_start_iso)) / 1000));
      db.prepare(`
        UPDATE user_sessions
        SET logout_date = ?, logout_time = ?, session_end_iso = ?, last_activity_iso = ?,
            duration_seconds = ?, status = 'logged_out'
        WHERE id = ? AND user_uid = ?
      `).run(dateStr, timeStr, nowIso, nowIso, dur, sessionId, uid);
    }
    res.json({ ok: true });
  });

  // User dashboard profile, subscription, payment history, notifications & own sessions
  app.get('/api/user/me', (req: Request, res: Response) => {
    const uid = String(req.query.uid || '').trim();
    if (!uid) return res.status(400).json({ error: 'uid is required' });

    const effective = getEffectiveUserPlan(uid);
    if (!effective) return res.status(404).json({ error: 'User not found' });

    const payments = db
      .prepare('SELECT * FROM payment_requests WHERE user_uid = ? ORDER BY created_at DESC LIMIT 30')
      .all(uid);
    const notifications = db
      .prepare('SELECT * FROM user_notifications WHERE user_uid = ? ORDER BY created_at DESC LIMIT 30')
      .all(uid);
    const sessions = db
      .prepare('SELECT * FROM user_sessions WHERE user_uid = ? ORDER BY session_start_iso DESC LIMIT 20')
      .all(uid);

    res.json({
      user: effective.user,
      plan: effective.plan,
      payments,
      notifications,
      sessions,
    });
  });

  app.post('/api/user/notifications/read', (req: Request, res: Response) => {
    const { uid } = req.body || {};
    if (!uid || typeof uid !== 'string') return res.status(400).json({ error: 'uid required' });
    db.prepare('UPDATE user_notifications SET is_read = 1 WHERE user_uid = ?').run(uid);
    res.json({ ok: true });
  });

  // Track tool usage / recent tools / saved tools / downloads
  app.post('/api/user/activity', (req: Request, res: Response) => {
    const { uid, toolSlug, action, fileName } = req.body || {};
    if (toolSlug && typeof toolSlug === 'string') {
      db.prepare('UPDATE tools SET usage_count = usage_count + 1 WHERE slug = ?').run(toolSlug);
    }
    if (!uid || typeof uid !== 'string') {
      return res.json({ ok: true });
    }
    const user = db
      .prepare('SELECT recent_tools_json, saved_tools_json, downloads_json FROM users WHERE uid = ?')
      .get(uid) as
      | { recent_tools_json: string; saved_tools_json: string; downloads_json: string }
      | undefined;
    if (!user) return res.json({ ok: true });

    if (action === 'open' && toolSlug) {
      const recent: string[] = JSON.parse(user.recent_tools_json || '[]');
      const next = [toolSlug, ...recent.filter((x) => x !== toolSlug)].slice(0, 20);
      db.prepare('UPDATE users SET recent_tools_json = ? WHERE uid = ?').run(JSON.stringify(next), uid);
    } else if (action === 'toggle_save' && toolSlug) {
      const saved: string[] = JSON.parse(user.saved_tools_json || '[]');
      const next = saved.includes(toolSlug)
        ? saved.filter((x) => x !== toolSlug)
        : [toolSlug, ...saved].slice(0, 50);
      db.prepare('UPDATE users SET saved_tools_json = ? WHERE uid = ?').run(JSON.stringify(next), uid);
      return res.json({ ok: true, savedTools: next });
    } else if (action === 'download' && fileName) {
      const downloads: Array<{ fileName: string; toolSlug: string; date: string }> = JSON.parse(
        user.downloads_json || '[]'
      );
      const next = [
        { fileName: String(fileName).slice(0, 120), toolSlug: String(toolSlug || ''), date: new Date().toISOString() },
        ...downloads,
      ].slice(0, 30);
      db.prepare('UPDATE users SET downloads_json = ?, files_processed_today = files_processed_today + 1 WHERE uid = ?').run(
        JSON.stringify(next),
        uid
      );
    }
    res.json({ ok: true });
  });

  // Manual UPI Payment Request Submission (NEVER auto-activates subscription!)
  app.post('/api/user/payment-request', (req: Request, res: Response) => {
    if (!checkRateLimit(clientKey(req, 'payment'), 10)) {
      return res.status(429).json({ error: 'Too many payment requests. Please wait a minute.' });
    }

    const { uid, planId, upiAppUsed, utrNumber, screenshotDataUrl } = req.body || {};
    if (!uid || typeof uid !== 'string') {
      return res.status(401).json({ error: 'Please sign in with Google before submitting a UPI payment request.' });
    }
    const cleanUtr = String(utrNumber || '').trim();
    if (cleanUtr.length < 6 || cleanUtr.length > 64) {
      return res.status(400).json({ error: 'Please enter a valid Transaction ID / UTR Number (6–64 characters).' });
    }

    const user = db.prepare('SELECT uid, full_name, email FROM users WHERE uid = ?').get(uid) as
      | { uid: string; full_name: string; email: string }
      | undefined;
    if (!user) return res.status(404).json({ error: 'User account not found.' });

    const plan = db
      .prepare('SELECT * FROM subscription_plans WHERE id = ? AND is_active = 1 AND price_inr > 0')
      .get(Number(planId)) as { id: number; name: string; price_inr: number } | undefined;
    if (!plan) return res.status(400).json({ error: 'Invalid or inactive subscription plan selected.' });

    // Validate optional screenshot data URL (strictly image/png, image/jpeg, image/webp <= 1.5MB)
    let safeScreenshot = '';
    if (typeof screenshotDataUrl === 'string' && screenshotDataUrl.length > 0) {
      if (
        /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(screenshotDataUrl) &&
        screenshotDataUrl.length <= 1_800_000
      ) {
        safeScreenshot = screenshotDataUrl;
      } else {
        return res.status(400).json({ error: 'Screenshot must be a PNG, JPG, or WebP image under 1.2 MB.' });
      }
    }

    const dupUtr = db
      .prepare("SELECT id FROM payment_requests WHERE utr_number = ? AND status IN ('pending', 'approved')")
      .get(cleanUtr);
    if (dupUtr) {
      return res.status(409).json({ error: 'This UTR / Transaction ID has already been submitted.' });
    }

    const nowIso = new Date().toISOString();
    const info = db
      .prepare(`
        INSERT INTO payment_requests (
          user_uid, user_name, user_email, plan_id, plan_name, amount_inr,
          upi_app_used, utr_number, screenshot_data_url, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
      `)
      .run(
        user.uid,
        user.full_name,
        user.email,
        plan.id,
        plan.name,
        plan.price_inr,
        String(upiAppUsed || 'UPI App').slice(0, 40),
        cleanUtr,
        safeScreenshot,
        nowIso
      );

    db.prepare(`
      INSERT INTO user_notifications (user_uid, title, message, type, created_at)
      VALUES (?, ?, ?, 'info', ?)
    `).run(
      user.uid,
      'Payment Request Submitted',
      `Your manual UPI payment request for ${plan.name} (UTR: ${cleanUtr}) is Pending Admin Verification. Your subscription will activate only after Admin approves the payment.`,
      nowIso
    );

    res.json({
      ok: true,
      requestId: info.lastInsertRowid,
      status: 'pending',
      message: 'Payment request submitted and marked Pending Admin Verification.',
    });
  });

  // Server-side Gemini AI Creator Chat endpoint
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    if (!checkRateLimit(clientKey(req, 'ai_chat'), 25)) {
      return res.status(429).json({ error: 'Rate limit reached. Please wait a moment before sending another prompt.' });
    }

    const settings = getSettingsMap();
    if (settings.ai_provider_enabled === 'false' || !isGeminiConfigured()) {
      return res.status(503).json({
        code: 'SERVICE_NOT_CONNECTED',
        error: 'AI Service is currently not connected or disabled by Admin.',
        externalUrl: settings.ai_external_fallback_url || 'https://gemini.google.com/',
      });
    }

    const { message, history, language, stepByStep, uid, attachment } = req.body || {};
    if (!uid || typeof uid !== 'string' || !getEffectiveUserPlan(uid)) {
      return res.status(401).json({ error: 'Please sign in with Google to use the AI Assistant.' });
    }
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Please enter a message.' });
    }

    // Check daily usage limit for signed-in user
    const today = new Date().toISOString().slice(0, 10);
    {
      const eff = getEffectiveUserPlan(uid);
      if (eff) {
        const limit = Number(eff.plan?.ai_daily_limit || settings.ai_daily_free_limit || 15);
        const used = eff.user.ai_requests_date === today ? Number(eff.user.ai_requests_today || 0) : 0;
        if (used >= limit) {
          return res.status(429).json({
            error: `Daily AI request limit (${limit}) reached for your ${eff.user.subscription_plan_name}. Upgrade to Premium for higher daily limits.`,
          });
        }
        db.prepare('UPDATE users SET ai_requests_today = ?, ai_requests_date = ? WHERE uid = ?').run(
          used + 1,
          today,
          uid
        );
      }
    }

    const extras: string[] = [];
    if (language === 'hi') extras.push('Respond primarily in clear, natural Hindi (Devanagari script).');
    else if (language === 'en') extras.push('Respond in clear, natural English.');
    if (stepByStep) extras.push('Structure the answer with numbered Step-by-Step instructions, practical examples, precautions, and a short summary.');

    const wantsHashtagsInChat = /\b(hashtag|hashtags|hastag|hastags)\b/i.test(message);
    const wantsCodeInChat = /\b(write code|code in|javascript|python|html|css|sql|c\+\+|java|react|typescript)\b/i.test(message);

    const result = await generateAiText({
      prompt: message.trim().slice(0, 6000),
      systemExtra: extras.join(' '),
      history: Array.isArray(history) ? history : [],
      sanitizeOptions: {
        allowHashtags: wantsHashtagsInChat,
        isCode: wantsCodeInChat,
      },
      attachment:
        attachment &&
        typeof attachment.mimeType === 'string' &&
        typeof attachment.base64Data === 'string' &&
        attachment.base64Data.length <= 4_000_000
          ? { mimeType: attachment.mimeType, base64Data: attachment.base64Data }
          : undefined,
    });

    if (!result.ok) {
      logServerError('/api/ai/chat', result.error);
      return res.status(result.code === 'SERVICE_NOT_CONNECTED' ? 503 : 500).json({
        code: result.code,
        error: result.error,
        externalUrl: settings.ai_external_fallback_url || 'https://gemini.google.com/',
      });
    }

    db.prepare("UPDATE tools SET usage_count = usage_count + 1 WHERE slug = 'ai-creator'").run();
    res.json({ reply: result.text });
  });

  // Server-side AI Tools Hub endpoint (all AI writing, SEO, YouTube, Resume, Education, Travel, OCR tools)
  app.post('/api/ai/tool', async (req: Request, res: Response) => {
    if (!checkRateLimit(clientKey(req, 'ai_tool'), 25)) {
      return res.status(429).json({ error: 'Rate limit reached. Please try again in a minute.' });
    }

    const settings = getSettingsMap();
    if (settings.ai_provider_enabled === 'false' || !isGeminiConfigured()) {
      return res.status(503).json({
        code: 'SERVICE_NOT_CONNECTED',
        error: 'AI Service is not connected. Use an external service or contact Admin.',
        externalUrl: settings.ai_external_fallback_url || 'https://gemini.google.com/',
      });
    }

    const { toolSlug, toolName, prompt, language, tone, extraContext, uid, attachment } = req.body || {};
    if (!uid || typeof uid !== 'string' || !getEffectiveUserPlan(uid)) {
      return res.status(401).json({ error: 'Please sign in with Google to use AI Tools.' });
    }
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Input prompt is required.' });
    }

    // Check premium gate if tool is marked premium
    if (toolSlug && typeof toolSlug === 'string') {
      const toolRow = db.prepare('SELECT is_premium, status, external_url FROM tools WHERE slug = ?').get(toolSlug) as
        | { is_premium: number; status: string; external_url: string }
        | undefined;
      if (toolRow && toolRow.status === 'external_redirect') {
        return res.status(400).json({
          code: 'EXTERNAL_REDIRECT',
          error: 'This tool uses an external service.',
          externalUrl: toolRow.external_url,
        });
      }
      if (toolRow && toolRow.is_premium === 1) {
        const eff = uid ? getEffectiveUserPlan(String(uid)) : null;
        if (!eff || eff.user.subscription_status !== 'active') {
          return res.status(403).json({
            code: 'PREMIUM_REQUIRED',
            error: 'This is a Premium tool. Upgrade via Manual UPI Membership and wait for Admin approval to unlock.',
          });
        }
      }
    }

    const today = new Date().toISOString().slice(0, 10);
    if (uid && typeof uid === 'string') {
      const eff = getEffectiveUserPlan(uid);
      if (eff) {
        const limit = Number(eff.plan?.ai_daily_limit || settings.ai_daily_free_limit || 15);
        const used = eff.user.ai_requests_date === today ? Number(eff.user.ai_requests_today || 0) : 0;
        if (used >= limit) {
          return res.status(429).json({
            error: `Daily AI limit (${limit}) reached for your plan.`,
          });
        }
        db.prepare('UPDATE users SET ai_requests_today = ?, ai_requests_date = ? WHERE uid = ?').run(
          used + 1,
          today,
          uid
        );
      }
    }

    const systemExtra = `Active Tool: ${String(toolName || toolSlug || 'Smart AI Tool')}. Output Language: ${String(
      language || 'English'
    )}. Tone/Style: ${String(tone || 'Professional & Clear')}. ${String(extraContext || '')}`;

    const slugStr = String(toolSlug || '');
    const allowHashtags =
      slugStr === 'ai-hashtag-generator' ||
      slugStr === 'ai-social-caption' ||
      slugStr === 'ai-facebook-post' ||
      slugStr === 'ai-instagram-bio' ||
      slugStr.startsWith('yt-');
    const isCode = slugStr === 'ai-code-generator';
    const isJson = slugStr === 'edu-quiz-mcq';

    const result = await generateAiText({
      prompt: prompt.trim().slice(0, 8000),
      systemExtra,
      sanitizeOptions: {
        toolSlug: slugStr,
        allowHashtags,
        isCode,
        isJson,
      },
      attachment:
        attachment &&
        typeof attachment.mimeType === 'string' &&
        typeof attachment.base64Data === 'string' &&
        attachment.base64Data.length <= 5_000_000
          ? { mimeType: attachment.mimeType, base64Data: attachment.base64Data }
          : undefined,
    });

    if (!result.ok) {
      logServerError('/api/ai/tool', result.error);
      return res.status(result.code === 'SERVICE_NOT_CONNECTED' ? 503 : 500).json({
        code: result.code,
        error: result.error,
        externalUrl: settings.ai_external_fallback_url || 'https://gemini.google.com/',
      });
    }

    if (toolSlug) {
      db.prepare('UPDATE tools SET usage_count = usage_count + 1 WHERE slug = ?').run(String(toolSlug));
    }

    res.json({ output: result.text });
  });

  // Server-side AI Text-to-Speech endpoint
  app.post('/api/ai/tts', async (req: Request, res: Response) => {
    if (!checkRateLimit(clientKey(req, 'ai_tts'), 10)) {
      return res.status(429).json({ error: 'Rate limit reached. Please wait a minute.' });
    }
    const { text, voiceName, uid } = req.body || {};
    if (!uid || typeof uid !== 'string' || !getEffectiveUserPlan(uid)) {
      return res.status(401).json({ error: 'Please sign in with Google to use Text-to-Speech.' });
    }
    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Please provide text to convert to speech.' });
    }
    const result = await generateAiSpeech({ text: text.trim(), voiceName: String(voiceName || 'Kore') });
    if (!result.ok) {
      return res.status(result.code === 'SERVICE_NOT_CONNECTED' ? 503 : 500).json({
        code: result.code,
        error: result.error,
      });
    }
    res.json({ audioBase64: result.audioBase64, mimeType: result.mimeType });
  });

  // Live free weather lookup via Open-Meteo (no API key needed, validated city coordinates)
  app.get('/api/weather', async (req: Request, res: Response) => {
    const uid = String(req.query.uid || '').trim();
    if (!uid || !getEffectiveUserPlan(uid)) {
      return res.status(401).json({ error: 'Please sign in with Google to check live weather.' });
    }
    const city = String(req.query.city || '').trim().slice(0, 80);
    if (!city) return res.status(400).json({ error: 'City name required' });
    try {
      const geoResp = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
      );
      const geo = (await geoResp.json()) as {
        results?: Array<{ name: string; country: string; admin1?: string; latitude: number; longitude: number }>;
      };
      const place = geo.results?.[0];
      if (!place) return res.status(404).json({ error: 'City not found.' });

      const wxResp = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4`
      );
      const wx = await wxResp.json();
      res.json({ place, weather: wx });
    } catch (err: unknown) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Weather service unavailable' });
    }
  });

  // Contact, Feedback, Broken Link & Problem Report submissions
  app.post('/api/contact', (req: Request, res: Response) => {
    if (!checkRateLimit(clientKey(req, 'contact'), 10)) {
      return res.status(429).json({ error: 'Too many submissions. Please wait a minute.' });
    }
    const { type, name, email, subject, message, toolOrUrl, externalLinkId } = req.body || {};
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message are required.' });
    }
    const allowedTypes = ['contact', 'feedback', 'broken_link', 'tool_problem', 'privacy_request'];
    const cleanType = allowedTypes.includes(String(type)) ? String(type) : 'contact';

    db.prepare(`
      INSERT INTO contact_messages (type, name, email, subject, message, tool_or_url, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'open', ?)
    `).run(
      cleanType,
      String(name).trim().slice(0, 120),
      String(email).trim().slice(0, 200),
      String(subject || cleanType).trim().slice(0, 200),
      String(message).trim().slice(0, 3000),
      String(toolOrUrl || '').trim().slice(0, 500),
      new Date().toISOString()
    );

    if (cleanType === 'broken_link' && externalLinkId) {
      db.prepare('UPDATE external_links SET broken_reports_count = broken_reports_count + 1 WHERE id = ?').run(
        Number(externalLinkId)
      );
    }

    res.json({ ok: true, message: 'Submitted successfully. Our team will review your request.' });
  });

  // Newsletter subscription
  app.post('/api/newsletter', (req: Request, res: Response) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email, created_at) VALUES (?, ?)').run(
      email.slice(0, 200),
      new Date().toISOString()
    );
    res.json({ ok: true, message: 'Subscribed to All-in-One Smart Tools updates.' });
  });

  // Dynamic SEO Sitemap XML & robots.txt
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const categories = db.prepare('SELECT slug FROM categories WHERE is_enabled = 1').all() as { slug: string }[];
    const tools = db.prepare("SELECT slug FROM tools WHERE status != 'inactive'").all() as { slug: string }[];
    const pages = db.prepare('SELECT slug FROM pages').all() as { slug: string }[];
    const blogs = db.prepare("SELECT slug FROM blog_posts WHERE status = 'published'").all() as { slug: string }[];

    const urls = [
      '/',
      '/all-tools',
      '/premium',
      '/blog',
      '/sitemap',
      ...categories.map((c) => `/category/${c.slug}`),
      ...tools.map((t) => `/tool/${t.slug}`),
      ...pages.map((p) => `/page/${p.slug}`),
      ...blogs.map((b) => `/blog/${b.slug}`),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${baseUrl}${u}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });
}
