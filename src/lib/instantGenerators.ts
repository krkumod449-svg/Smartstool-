export interface SavedGeneration {
  id: string;
  toolSlug: string;
  prompt: string;
  language: string;
  output: string;
  chips?: string[];
  chipMode?: 'hashtag' | 'tag';
  secondaryChips?: string[];
  secondaryChipMode?: 'hashtag' | 'tag';
  generationMs: number;
  source: 'instant' | 'ai';
  createdAt: string;
}

export async function copyToClipboardSafe(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to textarea fallback
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.top = '-9999px';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    el.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

function historyStorageKey(toolSlug: string) {
  return `smart_tools_saved_gen_v1_${toolSlug}`;
}

export function loadSavedGenerations(toolSlug: string): SavedGeneration[] {
  try {
    const raw = localStorage.getItem(historyStorageKey(toolSlug));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedGenerations(toolSlug: string, items: SavedGeneration[]) {
  try {
    localStorage.setItem(historyStorageKey(toolSlug), JSON.stringify(items.slice(0, 30)));
  } catch {
    // ignore quota errors
  }
}

export const INSTANT_AI_TOOL_SLUGS = new Set([
  'ai-hashtag-generator',
  'ai-keyword-generator',
  'ai-meta-title',
  'ai-meta-description',
  'ai-instagram-bio',
  'ai-social-caption',
  'ai-facebook-post',
  'ai-ad-copy',
  'ai-product-description',
  'ai-prompt-generator',
]);

function extractCleanTokens(topic: string): {
  cleanTopic: string;
  compact: string;
  words: string[];
  year: number;
} {
  const cleanTopic = topic.trim().replace(/\s+/g, ' ');
  const year = new Date().getFullYear();
  const asciiWords = cleanTopic
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 1);

  const compact = asciiWords
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('')
    .replace(/\s+/g, '');

  return {
    cleanTopic,
    compact: compact || 'SmartTopic',
    words: asciiWords.length > 0 ? asciiWords : [cleanTopic],
    year,
  };
}

function uniqueList(items: string[], max = 30): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const trimmed = item.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
    if (out.length >= max) break;
  }
  return out;
}

export function generateHashtagsInstant(topic: string, language = 'English'): string[] {
  const { compact, words, year } = extractCleanTokens(topic);
  const baseLower = compact.toLowerCase();
  const firstWord = (words[0] || 'trending').replace(/[^\p{L}\p{N}]/gu, '');
  const secondWord = (words[1] || '').replace(/[^\p{L}\p{N}]/gu, '');

  const raw: string[] = [
    `#${compact}`,
    `#${baseLower}`,
    `#${compact}${year}`,
    `#${compact}Tips`,
    `#${compact}Guide`,
    `#${compact}India`,
    `#${compact}Reels`,
    `#${compact}Shorts`,
    `#${compact}Daily`,
    `#${compact}Life`,
    `#${compact}Lovers`,
    `#${compact}Community`,
    `#${compact}Trends`,
    `#${compact}Viral`,
    `#${compact}Motivation`,
    `#Best${compact}`,
    `#Learn${compact}`,
    `#Top${compact}`,
  ];

  for (const w of words.slice(0, 4)) {
    const clean = w.replace(/[^\p{L}\p{N}]/gu, '');
    if (clean.length >= 2) {
      raw.push(`#${clean}`);
      raw.push(`#${clean}India`);
    }
  }

  if (firstWord && secondWord) {
    raw.push(`#${firstWord}${secondWord}`);
    raw.push(`#${firstWord}_${secondWord}`);
  }

  if (language === 'Hindi' || language === 'Hinglish') {
    raw.push(
      `#${compact}Hindi`,
      `#${compact}InHindi`,
      '#HindiTips',
      '#IndiaTrending',
      '#DesiCreator',
      '#HindiMotivation',
      '#ViralIndia',
      '#ExploreIndia'
    );
  } else {
    raw.push(
      '#TrendingNow',
      '#ViralContent',
      '#ExplorePage',
      '#DigitalCreator',
      '#ReelsIndia',
      '#YouTubeShorts',
      '#DailyTips',
      '#ContentCreator'
    );
  }

  return uniqueList(raw, 30);
}

export function generateTagsInstant(topic: string, language = 'English'): string[] {
  const { cleanTopic, words, year } = extractCleanTokens(topic);
  const lower = cleanTopic.toLowerCase();
  const first = words[0]?.toLowerCase() || lower;

  const raw: string[] = [
    lower,
    `${lower} ${year}`,
    `${lower} tips`,
    `${lower} guide`,
    `${lower} tutorial`,
    `how to ${lower}`,
    `best ${lower}`,
    `${lower} for beginners`,
    `${lower} step by step`,
    `${lower} full guide`,
    `${lower} india`,
    `${lower} tricks`,
    `${lower} explained`,
    `${lower} latest update`,
    `${lower} complete course`,
    `top ${lower} ideas`,
    `${lower} mistakes to avoid`,
    `${lower} live demo`,
    `${first} tips ${year}`,
    `${first} tutorial`,
  ];

  if (language === 'Hindi' || language === 'Hinglish') {
    raw.push(
      `${lower} in hindi`,
      `${lower} kaise kare`,
      `${lower} kya hai`,
      `${lower} hindi tutorial`,
      `${lower} full details in hindi`,
      `${lower} tips in hindi`
    );
  } else {
    raw.push(
      `${lower} strategy`,
      `${lower} examples`,
      `${lower} checklist`,
      `${lower} review ${year}`,
      `${lower} free tools`,
      `${lower} pro tips`
    );
  }

  return uniqueList(raw, 28);
}

export function generateInstantAiToolResult(
  slug: string,
  topic: string,
  language = 'English',
  tone = 'Professional & Clear'
): {
  output: string;
  chips?: string[];
  chipMode?: 'hashtag' | 'tag';
  secondaryChips?: string[];
  secondaryChipMode?: 'hashtag' | 'tag';
  generationMs: number;
} | null {
  const start = performance.now();
  const { cleanTopic, year } = extractCleanTokens(topic);
  const isHindi = language === 'Hindi' || language === 'Hinglish';

  if (slug === 'ai-hashtag-generator') {
    const hashtags = generateHashtagsInstant(cleanTopic, language);
    const output = `Topic: ${cleanTopic}\nLanguage: ${language}\n\nAll Hashtags (Ready to Copy):\n${hashtags.join(' ')}\n\nGrouped by Reach:\n• Core Niche: ${hashtags.slice(0, 8).join(' ')}\n• High Reach & Reels: ${hashtags.slice(8, 18).join(' ')}\n• Discovery & Community: ${hashtags.slice(18).join(' ')}`;
    return {
      output,
      chips: hashtags,
      chipMode: 'hashtag',
      generationMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }

  if (slug === 'ai-keyword-generator') {
    const tags = generateTagsInstant(cleanTopic, language);
    const output = `SEO Keywords & Tags for "${cleanTopic}" (${language}):\n\nComma-Separated (Ready to Paste):\n${tags.join(', ')}\n\nHigh-Intent Keyword List:\n${tags.map((t, i) => `${i + 1}. ${t}`).join('\n')}`;
    return {
      output,
      chips: tags,
      chipMode: 'tag',
      generationMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }

  if (slug === 'ai-meta-title') {
    const titles = isHindi
      ? [
          `${cleanTopic} Complete Guide ${year} (Hindi) – Step by Step`,
          `${cleanTopic} Kya Hai? Full Details, Benefits & Process`,
          `Best ${cleanTopic} Tips ${year} | Free & Fast Guide`,
          `${cleanTopic} Kaise Kare? Asaan Tarika (${year} Update)`,
          `Top 10 ${cleanTopic} Tricks & Complete Information`,
          `${cleanTopic} Online Guide – Eligibility, Rules & Steps`,
        ]
      : [
          `${cleanTopic}: Complete ${year} Guide & Best Practices`,
          `Best ${cleanTopic} Tips (${year}) – Fast Step-by-Step Guide`,
          `How to Master ${cleanTopic} in ${year} | Free Guide`,
          `${cleanTopic} Explained Simply: Examples, Tools & Checklist`,
          `Top 10 ${cleanTopic} Strategies That Actually Work (${year})`,
          `${cleanTopic} for Beginners – Everything You Need to Know`,
        ];
    const output = `SEO Meta Titles for "${cleanTopic}" (Target: 50–60 chars):\n\n${titles
      .map((t, i) => `${i + 1}. ${t}  [${t.length} chars]`)
      .join('\n')}`;
    return {
      output,
      chips: titles,
      chipMode: 'tag',
      generationMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }

  if (slug === 'ai-meta-description') {
    const descs = isHindi
      ? [
          `${cleanTopic} ki poori jankari (${year}): step-by-step process, zaroori tips aur free guide ek hi jagah par. Abhi padhein aur shuru karein.`,
          `Jaaniye ${cleanTopic} kaise karein aasani se. Latest ${year} update, best practices aur practical examples ke saath complete guide.`,
          `${cleanTopic} ke liye best free guide ${year}. Fast steps, common mistakes aur smart tricks abhi explore karein.`,
        ]
      : [
          `Discover the complete ${year} guide to ${cleanTopic}. Learn step-by-step methods, practical tips, and free tools to get faster results today.`,
          `Looking for ${cleanTopic}? Explore verified tips, clear examples, and an easy checklist tailored for beginners and pros in ${year}.`,
          `Master ${cleanTopic} quickly with our updated ${year} guide. Save time, avoid common mistakes, and apply proven strategies right away.`,
        ];
    const output = `SEO Meta Descriptions for "${cleanTopic}" (Target: 140–155 chars):\n\n${descs
      .map((d, i) => `${i + 1}. ${d}\n   (${d.length} characters)`)
      .join('\n\n')}`;
    return { output, generationMs: Math.max(1, Math.round(performance.now() - start)) };
  }

  if (slug === 'ai-instagram-bio') {
    const hashtags = generateHashtagsInstant(cleanTopic, language).slice(0, 6);
    const bios = [
      `1. Helping you master ${cleanTopic} daily\nPractical tips, guides & real insights\nNew posts every week | DM for collabs`,
      `2. ${cleanTopic} Creator & Digital Enthusiast\nSimple steps · Smart results · Zero fluff\nExplore resources below`,
      `3. All about ${cleanTopic} (${year})\nLearn · Build · Grow Together\nFollow for daily updates & free value`,
      `4. Turning complex ${cleanTopic} into simple action\nIndia & Worldwide Community\nCheck out our latest guide below`,
    ];
    return {
      output: `Ready-to-Paste Instagram Bios for "${cleanTopic}" (${tone}):\n\n${bios.join('\n\n')}\n\nSuggested Bio Hashtags:\n${hashtags.join(' ')}`,
      chips: hashtags,
      chipMode: 'hashtag',
      generationMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }

  if (slug === 'ai-social-caption' || slug === 'ai-facebook-post') {
    const hashtags = generateHashtagsInstant(cleanTopic, language).slice(0, 15);
    const output = isHindi
      ? `Caption Option 1 (Short & Punchy):\n${cleanTopic} ko smart tarike se samjhein aur aage badhein! Aaj ka sabse useful update zaroor save karein.\n\nCaption Option 2 (Value Post):\nKya aap ${cleanTopic} ke baare mein step-by-step jaanna chahte hain?\n1. Clear planning karein\n2. Daily consistency rakhein\n3. Right tools aur smart tricks use karein\nComment mein batayein aapko kaunsa point sabse best laga!\n\nHashtags:\n${hashtags.join(' ')}`
      : `Caption Option 1 (Short & Engaging):\nEverything you need to know about ${cleanTopic} — simplified so you can take action today. Save this post for later!\n\nCaption Option 2 (Story & Value):\nMost people overcomplicate ${cleanTopic}. Start with these 3 essentials:\n1. Focus on clarity first\n2. Use repeatable workflows\n3. Track your results every week\n\nWhich tip are you trying first? Drop it in the comments!\n\nHashtags:\n${hashtags.join(' ')}`;
    return {
      output,
      chips: hashtags,
      chipMode: 'hashtag',
      generationMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }

  if (slug === 'ai-ad-copy' || slug === 'ai-product-description') {
    const tags = generateTagsInstant(cleanTopic, language).slice(0, 12);
    const output = `High-Conversion Copy for "${cleanTopic}" (${tone}):\n\nHeadline 1: Upgrade Your Experience with ${cleanTopic}\nHeadline 2: Fast, Reliable & Built for Results – ${cleanTopic}\nHeadline 3: Discover Smarter ${cleanTopic} Today\n\nKey Benefits:\n• Designed for fast, effortless daily performance\n• Clear value with trusted quality and durability\n• Suitable for beginners, professionals, and teams\n\nCall to Action: Order now or explore full details today!\n\nSearch Tags:\n${tags.join(', ')}`;
    return {
      output,
      chips: tags,
      chipMode: 'tag',
      generationMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }

  if (slug === 'ai-prompt-generator') {
    const output = `Precision Prompt for "${cleanTopic}" (${language}):\n\n"Act as a senior specialist in ${cleanTopic}. Create a clear, well-structured, step-by-step guide in ${language} with a ${tone} tone. Include practical real-world examples, common mistakes to avoid, a quick action checklist, and a concise summary at the end."`;
    return { output, generationMs: Math.max(1, Math.round(performance.now() - start)) };
  }

  return null;
}

export function generateInstantYouTubePack(topic: string, mode: string, language = 'English'): {
  output: string;
  tags: string[];
  hashtags: string[];
  generationMs: number;
} {
  const start = performance.now();
  const { cleanTopic, year } = extractCleanTokens(topic);
  const isHindi = language === 'Hindi' || language === 'Hinglish';
  const tags = generateTagsInstant(cleanTopic, language);
  const hashtags = generateHashtagsInstant(cleanTopic, language).slice(0, 15);

  if (mode === 'tags_only') {
    const output = `YouTube Tags for "${cleanTopic}" (${tags.length} tags, ${tags.join(', ').length}/500 chars):\n\n${tags.join(', ')}\n\nHashtags:\n${hashtags.join(' ')}`;
    return { output, tags, hashtags, generationMs: Math.max(1, Math.round(performance.now() - start)) };
  }

  if (mode === 'hashtags_only') {
    const output = `YouTube Hashtags for "${cleanTopic}" (${hashtags.length} hashtags):\n\n${hashtags.join(' ')}`;
    return { output, tags: [], hashtags, generationMs: Math.max(1, Math.round(performance.now() - start)) };
  }

  if (mode === 'script') {
    const output = isHindi
      ? `YouTube Video Script: ${cleanTopic}\n\n[00:00 – 00:15 HOOK]\nAaj ke is video mein hum ${cleanTopic} ko bilkul aasaan aur step-by-step tarike se samjhenge — bina kisi confusion ke!\n\n[00:15 – 00:45 INTRO]\nNamaste dosto! Agar aap ${cleanTopic} start karna chahte hain ya apna result improve karna chahte hain, toh yeh video end tak zaroor dekhein.\n\n[00:45 – 04:00 MAIN POINTS]\nPoint 1: ${cleanTopic} ka basic foundation aur zaroori rules\nPoint 2: Best practical method aur live example\nPoint 3: Common mistakes jo 90% log karte hain\nPoint 4: Pro tips jo aapka time aur mehnat bachayengi\n\n[04:00 – 04:30 OUTRO & CTA]\nVideo pasand aayi toh Like karein, channel ko Subscribe karein aur comment mein apna sawal zaroor likhein!\n\nHashtags:\n${hashtags.slice(0, 6).join(' ')}`
      : `YouTube Video Script: ${cleanTopic}\n\n[00:00 – 00:15 HOOK]\nWant to master ${cleanTopic} faster in ${year}? In the next few minutes, I will walk you through the exact step-by-step blueprint.\n\n[00:15 – 00:45 INTRO]\nWelcome back! Let's skip the fluff and break ${cleanTopic} down into clear, actionable steps you can apply right away.\n\n[00:45 – 04:00 MAIN POINTS]\nPoint 1: Core setup and essentials for ${cleanTopic}\nPoint 2: Practical step-by-step walkthrough\nPoint 3: Top mistakes to avoid\nPoint 4: Quick optimization checklist for faster results\n\n[04:00 – 04:30 OUTRO & CTA]\nIf this helped, hit Like, Subscribe for more guides, and tell me your biggest question about ${cleanTopic} in the comments!\n\nHashtags:\n${hashtags.slice(0, 6).join(' ')}`;
    return { output, tags: tags.slice(0, 12), hashtags: hashtags.slice(0, 8), generationMs: Math.max(1, Math.round(performance.now() - start)) };
  }

  if (mode === 'shorts') {
    const output = `YouTube Shorts Script (55s) – ${cleanTopic}:\n\n[0–3s Hook]: Stop scrolling! Here is the fastest way to nail ${cleanTopic} in ${year}.\n[4–20s Step 1]: Focus on the number 1 rule most people skip.\n[21–40s Step 2]: Apply this simple 2-minute workflow every day.\n[41–55s CTA]: Save this Short and subscribe for more quick tips!\n\nHashtags:\n#Shorts #YouTubeShorts ${hashtags.slice(0, 6).join(' ')}`;
    return { output, tags: tags.slice(0, 10), hashtags: ['#Shorts', '#YouTubeShorts', ...hashtags.slice(0, 8)], generationMs: Math.max(1, Math.round(performance.now() - start)) };
  }

  if (mode === 'ideas' || mode === 'community') {
    const output = `Video Ideas & Thumbnail Concepts for "${cleanTopic}":\n\nTop Video Ideas:\n1. ${cleanTopic} Complete Beginner's Guide (${year})\n2. 5 Biggest ${cleanTopic} Mistakes Beginners Make\n3. ${cleanTopic} Step-by-Step Live Tutorial\n4. Free Tools for ${cleanTopic} That Save Hours\n5. ${cleanTopic} Myths vs Reality\n\nThumbnail Text Ideas (2–4 words):\n• "${cleanTopic.split(' ').slice(0, 2).join(' ')} ${year}"\n• "DON'T DO THIS!"\n• "FULL GUIDE"\n• "STEP BY STEP"\n\nCommunity Poll Idea:\nWhich ${cleanTopic} topic should I cover next?\nA) Beginner Guide  B) Advanced Tips  C) Free Tools  D) Live Q&A`;
    return { output, tags: tags.slice(0, 12), hashtags: hashtags.slice(0, 8), generationMs: Math.max(1, Math.round(performance.now() - start)) };
  }

  // Default: Complete SEO Pack (Titles, Description, Tags, Hashtags)
  const titles = isHindi
    ? [
        `${cleanTopic} Complete Guide ${year} (Step by Step in Hindi)`,
        `${cleanTopic} Kaise Kare? Full Process & Pro Tips (${year})`,
        `Best ${cleanTopic} Tricks jo Aapko Zaroor Pata Honi Chahiye`,
        `${cleanTopic} Beginners Guide – Aasan Bhasha Mein`,
        `${cleanTopic} Full Details, Rules & Important Updates ${year}`,
      ]
    : [
        `${cleanTopic} Complete Guide (${year}) – Step by Step`,
        `How to Master ${cleanTopic} Fast | Beginner to Pro`,
        `Top 7 ${cleanTopic} Tips That Actually Work in ${year}`,
        `${cleanTopic} Explained Simply (With Real Examples)`,
        `Don't Start ${cleanTopic} Before Watching This!`,
      ];

  const description = isHindi
    ? `Is video mein humne ${cleanTopic} ko step-by-step simple bhasha mein explain kiya hai (${year} latest guide).\n\nTimestamps:\n00:00 Introduction\n00:45 ${cleanTopic} Overview\n02:15 Step-by-Step Process\n04:30 Important Tips & Mistakes to Avoid\n06:00 Final Summary\n\nVideo pasand aaye toh Like, Share aur Subscribe zaroor karein!\n\n${hashtags.slice(0, 6).join(' ')}`
    : `In this video, we break down ${cleanTopic} step by step for ${year} so you can get clear results fast.\n\nTimestamps:\n00:00 Intro\n00:45 Key Basics of ${cleanTopic}\n02:15 Step-by-Step Walkthrough\n04:30 Mistakes to Avoid\n06:00 Summary & Action Plan\n\nLike, Subscribe, and drop your questions in the comments!\n\n${hashtags.slice(0, 6).join(' ')}`;

  const output = `1. CLICK-WORTHY TITLES:\n${titles.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\n2. SEO VIDEO DESCRIPTION:\n${description}\n\n3. HIGH-SEARCH TAGS (Comma-Separated):\n${tags.join(', ')}\n\n4. RELEVANT HASHTAGS:\n${hashtags.join(' ')}`;

  return {
    output,
    tags,
    hashtags,
    generationMs: Math.max(1, Math.round(performance.now() - start)),
  };
}
