import React, { useEffect, useState } from 'react';
import { Check, Clock, Copy, Hash, Sparkles, Tag, Trash2, Zap } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  copyToClipboardSafe,
  generateInstantYouTubePack,
  loadSavedGenerations,
  persistSavedGenerations,
  type SavedGeneration,
} from '../../lib/instantGenerators';
import type { ToolItem } from '../../types/app';

const CHECKLIST_ITEMS = [
  'Compelling title under 65 characters with main search keyword',
  'High-contrast 1280×720 thumbnail tested for mobile legibility',
  'First 2 lines of description summarize value + primary keywords',
  'Timestamps / Chapters added (00:00 Intro, etc.)',
  '3–5 relevant niche hashtags added in description',
  'End screens and pinned comment CTA configured',
  'Audio loudness normalized and captions checked',
];

export function YouTubeToolsWorkspace({ tool }: { tool: ToolItem }) {
  const { firebaseUser, showToast } = useApp();
  const [topic, setTopic] = useState('');
  const [mode, setMode] = useState(
    tool.slug === 'yt-script-writer' ? 'script' : tool.slug === 'yt-ideas-bio' ? 'ideas' : 'seo_pack'
  );
  const [lang, setLang] = useState('English');
  const [savedItems, setSavedItems] = useState<SavedGeneration[]>(() => loadSavedGenerations(tool.slug));
  const [busy, setBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Earnings & Monetization Estimator
  const [dailyViews, setDailyViews] = useState(15000);
  const [rpmInr, setRpmInr] = useState(75);
  const [subs, setSubs] = useState(640);
  const [watchHours, setWatchHours] = useState(2350);

  // Character Counter & Checklist
  const [ytTitle, setYtTitle] = useState('');
  const [ytDesc, setYtDesc] = useState('');
  const [ytTags, setYtTags] = useState('');
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setSavedItems(loadSavedGenerations(tool.slug));
    setMode(tool.slug === 'yt-script-writer' ? 'script' : tool.slug === 'yt-ideas-bio' ? 'ideas' : 'seo_pack');
  }, [tool.slug]);

  const handleCopy = async (key: string, text: string, label = 'Copied!') => {
    const ok = await copyToClipboardSafe(text);
    if (ok) {
      setCopiedKey(key);
      showToast(label, 'success');
      window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800);
    } else {
      showToast('Copy failed. Please select and copy manually.', 'error');
    }
  };

  const addSaved = (record: SavedGeneration) => {
    setSavedItems((prev) => {
      const next = [record, ...prev].slice(0, 30);
      persistSavedGenerations(tool.slug, next);
      return next;
    });
  };

  const deleteSaved = (id: string) => {
    setSavedItems((prev) => {
      const next = prev.filter((item) => item.id !== id);
      persistSavedGenerations(tool.slug, next);
      return next;
    });
    showToast('Removed saved YouTube output.', 'info');
  };

  if (tool.slug === 'yt-earnings-calc') {
    const monthlyViews = dailyViews * 30;
    const estLow = (monthlyViews / 1000) * (rpmInr * 0.65);
    const estMid = (monthlyViews / 1000) * rpmInr;
    const estHigh = (monthlyViews / 1000) * (rpmInr * 1.45);
    const subsPct = Math.min(100, Math.round((subs / 1000) * 100));
    const hoursPct = Math.min(100, Math.round((watchHours / 4000) * 100));

    return (
      <div className="space-y-6">
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
          <strong>Important Notice:</strong> All figures shown below are mathematical estimates based on your entered RPM and views, NOT guaranteed YouTube earnings. Actual AdSense payouts depend on audience geography, niche, ad fill rate, and YouTube Partner Program policies.
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">YouTube Earnings Estimator</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Average Daily Views</label>
              <input type="number" value={dailyViews} onChange={(e) => setDailyViews(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Estimated RPM per 1,000 Views (₹ INR)</label>
              <input type="number" value={rpmInr} onChange={(e) => setRpmInr(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
            </div>
            <div className="p-4 bg-slate-50 rounded-xl space-y-2 font-mono tabular-nums text-sm">
              <div className="flex justify-between"><span>Monthly Views (Est.)</span><strong>{monthlyViews.toLocaleString('en-IN')}</strong></div>
              <div className="flex justify-between"><span>Conservative Monthly Est.</span><strong>₹{Math.round(estLow).toLocaleString('en-IN')}</strong></div>
              <div className="flex justify-between text-emerald-700 text-base"><span>Midpoint Monthly Est.</span><strong>₹{Math.round(estMid).toLocaleString('en-IN')}</strong></div>
              <div className="flex justify-between"><span>Upper Monthly Est.</span><strong>₹{Math.round(estHigh).toLocaleString('en-IN')}</strong></div>
              <div className="flex justify-between pt-2 border-t border-slate-200"><span>Estimated Annual Range</span><strong>₹{Math.round(estLow * 12).toLocaleString('en-IN')} – ₹{Math.round(estHigh * 12).toLocaleString('en-IN')}</strong></div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">YPP Monetization Milestone Tracker</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Current Subscribers</label>
                <input type="number" value={subs} onChange={(e) => setSubs(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Public Watch Hours (365d)</label>
                <input type="number" value={watchHours} onChange={(e) => setWatchHours(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Subscribers Target (1,000)</span>
                  <span className="font-mono">{subsPct}% ({Math.max(0, 1000 - subs)} remaining)</span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600" style={{ width: `${subsPct}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>Watch Hours Target (4,000)</span>
                  <span className="font-mono">{hoursPct}% ({Math.max(0, 4000 - watchHours)} hrs remaining)</span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-600" style={{ width: `${hoursPct}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (tool.slug === 'yt-checklist-counter') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">YouTube Character Counter</h2>
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span>Video Title (Limit: 100 chars)</span>
              <span className={`font-mono ${ytTitle.length > 100 ? 'text-rose-600' : 'text-slate-600'}`}>{ytTitle.length} / 100</span>
            </div>
            <input value={ytTitle} onChange={(e) => setYtTitle(e.target.value)} placeholder="Type your YouTube title..." className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span>Description (Limit: 5,000 chars)</span>
              <span className="font-mono text-slate-600">{ytDesc.length} / 5000</span>
            </div>
            <textarea rows={5} value={ytDesc} onChange={(e) => setYtDesc(e.target.value)} placeholder="Paste your video description..." className="w-full p-3 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span>Comma-Separated Tags (Limit: 500 chars)</span>
              <span className={`font-mono ${ytTags.length > 500 ? 'text-rose-600' : 'text-slate-600'}`}>{ytTags.length} / 500</span>
            </div>
            <textarea rows={2} value={ytTags} onChange={(e) => setYtTags(e.target.value)} placeholder="tag1, tag2, tag3..." className="w-full p-3 text-sm border border-slate-300 rounded-lg" />
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">Pre-Upload SEO Checklist</h2>
          {CHECKLIST_ITEMS.map((item, idx) => (
            <label key={item} className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer p-2 rounded-lg hover:bg-slate-50">
              <input
                type="checkbox"
                checked={Boolean(checked[idx])}
                onChange={() => setChecked((p) => ({ ...p, [idx]: !p[idx] }))}
                className="mt-1"
              />
              <span className={checked[idx] ? 'line-through text-slate-400' : ''}>{item}</span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  // Instant < 1 sec YouTube SEO, Tags, Hashtags & Script Generator
  const runInstantYouTube = () => {
    if (!topic.trim()) {
      showToast('Enter your YouTube video topic or niche first.', 'error');
      return;
    }
    const res = generateInstantYouTubePack(topic.trim(), mode, lang);
    addSaved({
      id: `yt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      toolSlug: tool.slug,
      prompt: topic.trim(),
      language: lang,
      output: res.output,
      chips: res.tags,
      chipMode: 'tag',
      secondaryChips: res.hashtags,
      secondaryChipMode: 'hashtag',
      generationMs: res.generationMs,
      source: 'instant',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    showToast(`Generated in ${(res.generationMs / 1000).toFixed(2)}s and saved below!`, 'success');
  };

  // Optional Deep AI YouTube Generator
  const runDeepYouTubeAi = async () => {
    if (!topic.trim()) {
      showToast('Enter your YouTube video topic or niche first.', 'error');
      return;
    }
    setBusy(true);
    const start = performance.now();
    try {
      const promptMap: Record<string, string> = {
        seo_pack: `Generate a complete YouTube SEO pack for a video about "${topic}": 5 clickable titles (under 65 chars), 1 SEO description with timestamps template, 15 high-search tags, and 8 relevant hashtags.`,
        tags_only: `Generate 25 high-search comma-separated YouTube tags and 10 relevant hashtags for "${topic}".`,
        hashtags_only: `Generate 20 viral, niche-relevant YouTube hashtags for "${topic}".`,
        script: `Write a full engaging YouTube video script for "${topic}" including 0-15s Hook, Intro, 4 structured main points with B-roll cues, and Outro CTA.`,
        shorts: `Write a punchy 55-second YouTube Shorts script for "${topic}" with an immediate 2-second hook and tight pacing.`,
        ideas: `Generate 10 high-CTR YouTube video ideas, 5 bold Thumbnail visual + text concepts, and 5 Channel Name ideas for the niche "${topic}".`,
        community: `Generate a Channel Bio (About section) and 3 engaging YouTube Community Poll/Post ideas for a channel focused on "${topic}".`,
      };
      const resp = await fetch('/api/ai/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolSlug: tool.slug,
          toolName: tool.name,
          prompt: promptMap[mode] || promptMap.seo_pack,
          language: lang,
          uid: firebaseUser?.uid || null,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        showToast(data.error || 'Could not generate Deep AI content.', 'error');
        return;
      }
      const outText = String(data.output || '');
      const foundHashtags = outText.match(/#[\p{L}\p{N}_]+/gu) || [];
      addSaved({
        id: `yt_ai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        toolSlug: tool.slug,
        prompt: topic.trim(),
        language: lang,
        output: outText,
        secondaryChips: foundHashtags.length > 0 ? Array.from(new Set(foundHashtags)) : undefined,
        secondaryChipMode: 'hashtag',
        generationMs: Math.max(1, Math.round(performance.now() - start)),
        source: 'ai',
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      showToast('Deep AI YouTube output saved below!', 'success');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Creator Mode</label>
            <select value={mode} onChange={(e) => setMode(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option value="seo_pack">Complete SEO Pack (Titles, Description, Tags, Hashtags)</option>
              <option value="tags_only">YouTube Tags Generator (Fast Copy)</option>
              <option value="hashtags_only">YouTube Hashtags Generator (Fast Copy)</option>
              <option value="script">Full YouTube Video Script</option>
              <option value="shorts">YouTube Shorts 60s Script</option>
              <option value="ideas">Video Ideas, Thumbnail Concepts &amp; Channel Names</option>
              <option value="community">Channel Bio &amp; Community Posts</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Language</label>
            <select value={lang} onChange={(e) => setLang(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option value="English">English</option>
              <option value="Hindi">हिन्दी (Hindi)</option>
              <option value="Hinglish">Hinglish (Popular Indian Creator Style)</option>
            </select>
          </div>
        </div>

        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              runInstantYouTube();
            }
          }}
          placeholder="Enter your video topic (e.g. How to prepare for SSC CGL in 6 months)"
          className="w-full px-4 py-3 text-sm border border-slate-300 rounded-xl"
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={runInstantYouTube}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
          >
            <Zap className="w-4 h-4" />
            Instant Generate (&lt; 1 sec)
          </button>
          <button
            type="button"
            onClick={runDeepYouTubeAi}
            disabled={busy}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-red-600" />
            {busy ? 'Generating with AI...' : 'Deep AI Enhance'}
          </button>
        </div>
      </div>

      {/* Persistent Saved YouTube Outputs */}
      {savedItems.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-display text-base font-extrabold text-slate-950">
            Saved YouTube Outputs ({savedItems.length} — Stays Saved Until You Delete)
          </h3>

          {savedItems.map((item) => (
            <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <p className="font-display text-sm font-bold text-slate-950">{item.prompt}</p>
                  <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5 tabular-nums">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <Clock className="w-3 h-3" />
                      {(item.generationMs / 1000).toFixed(2)}s
                    </span>
                    <span>·</span>
                    <span>{item.language}</span>
                    <span>·</span>
                    <span>Saved at {item.createdAt}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {item.chips && item.chips.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleCopy(`tags_${item.id}`, item.chips!.join(', '), 'All YouTube tags copied!')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-red-600 rounded-lg hover:bg-red-700"
                    >
                      {copiedKey === `tags_${item.id}` ? <Check className="w-3.5 h-3.5" /> : <Tag className="w-3.5 h-3.5" />}
                      {copiedKey === `tags_${item.id}` ? 'Tags Copied!' : 'Copy Tags'}
                    </button>
                  )}
                  {item.secondaryChips && item.secondaryChips.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(`hash_${item.id}`, item.secondaryChips!.join(' '), 'All hashtags copied!')
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                    >
                      {copiedKey === `hash_${item.id}` ? <Check className="w-3.5 h-3.5" /> : <Hash className="w-3.5 h-3.5" />}
                      {copiedKey === `hash_${item.id}` ? 'Hashtags Copied!' : 'Copy Hashtags'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopy(`all_${item.id}`, item.output, 'Full SEO pack copied!')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200"
                  >
                    {copiedKey === `all_${item.id}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedKey === `all_${item.id}` ? 'Copied!' : 'Copy All'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSaved(item.id)}
                    title="Delete saved output"
                    className="p-1.5 text-rose-600 bg-rose-50 rounded-lg hover:bg-rose-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {item.secondaryChips && item.secondaryChips.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Hashtags (Click any to copy)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {item.secondaryChips.map((h, i) => {
                      const k = `${item.id}_h_${i}`;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => handleCopy(k, h, `Copied ${h}`)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                            copiedKey === k
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                              : 'bg-blue-50/60 border-blue-200 text-blue-800 hover:bg-blue-100'
                          }`}
                        >
                          {h}
                          {copiedKey === k ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3 opacity-50" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {item.chips && item.chips.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Tags (Click any to copy)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {item.chips.map((t, i) => {
                      const k = `${item.id}_t_${i}`;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => handleCopy(k, t, `Copied tag: ${t}`)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                            copiedKey === k
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                              : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-red-300 hover:bg-red-50'
                          }`}
                        >
                          {t}
                          {copiedKey === k ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3 opacity-50" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed bg-slate-50/70 border border-slate-100 rounded-xl p-4">
                {item.output}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
