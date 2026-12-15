import React, { useMemo, useState } from 'react';
import { ArrowRight, Clock, Search, TrendingUp, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ToolIcon } from '../../lib/icons';

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}

const POPULAR_TERMS = ['PDF Merge', 'EMI Calculator', 'AI Creator', 'Resume Builder', 'PM-KISAN', 'Passport Photo', 'YouTube SEO', 'Hindi Translator'];

export function SmartSearchBar({
  placeholder = 'Search any tool in English or Hindi (e.g., PDF Merge, EMI, Resume, PM-KISAN, अनुवाद)...',
  autoFocus = false,
}: {
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const { tools, categories, navigate, requireLogin, recentSearches, addRecentSearch, trackToolActivity } = useApp();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const tokens = q.split(/\s+/).filter(Boolean);

    return tools
      .map((tool) => {
        const cat = categories.find((c) => c.slug === tool.category_slug);
        const haystack = `${tool.name} ${tool.short_desc} ${tool.language_tags} ${cat?.name || ''} ${cat?.hindi_name || ''}`.toLowerCase();
        const words = haystack.split(/[^a-z0-9\u0900-\u097F]+/).filter(Boolean);

        let score = 0;
        if (tool.name.toLowerCase().includes(q)) score += 100;
        if (haystack.includes(q)) score += 60;

        for (const t of tokens) {
          if (haystack.includes(t)) {
            score += 35;
          } else if (t.length >= 3) {
            // Typo-friendly fuzzy matching
            const close = words.some((w) => w.length >= 3 && Math.abs(w.length - t.length) <= 2 && levenshtein(w, t) <= 1);
            if (close) score += 20;
          }
        }
        return { tool, catName: cat?.name || tool.category_slug, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
  }, [query, tools, categories]);

  const handleOpenTool = (slug: string, name?: string) => {
    setFocused(false);
    if (
      !requireLogin(name || slug, () => {
        if (query.trim()) addRecentSearch(query.trim());
        trackToolActivity(slug, 'open');
        navigate(`/tool/${slug}`);
      })
    ) {
      return;
    }
    if (query.trim()) addRecentSearch(query.trim());
    trackToolActivity(slug, 'open');
    navigate(`/tool/${slug}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setFocused(false);
    if (matches.length > 0) {
      handleOpenTool(matches[0].tool.slug, matches[0].tool.name);
    } else {
      const target = `/search?q=${encodeURIComponent(query.trim())}`;
      if (!requireLogin(`Search "${query.trim()}"`, () => navigate(target))) return;
      addRecentSearch(query.trim());
      navigate(target);
    }
  };

  return (
    <div className="relative w-full">
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <Search className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none" />
        <input
          type="text"
          value={query}
          autoFocus={autoFocus}
          onFocus={() => setFocused(true)}
          onBlur={() => window.setTimeout(() => setFocused(false), 180)}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-12 pr-28 py-3.5 bg-white border border-slate-300 rounded-xl text-sm sm:text-base text-slate-900 placeholder:text-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-24 p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <button
          type="submit"
          className="absolute right-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Search
        </button>
      </form>

      {focused && (
        <div className="absolute left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-40 overflow-hidden">
          {query.trim() ? (
            matches.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {matches.map(({ tool, catName }) => (
                  <button
                    key={tool.slug}
                    type="button"
                    onMouseDown={() => handleOpenTool(tool.slug, tool.name)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <ToolIcon name={tool.icon_name} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{tool.name}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {catName} · {tool.is_premium ? 'Premium' : 'Free'} · {tool.short_desc}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-5 text-center text-sm text-slate-500">
                No exact tools found for "{query}". Try a category name like PDF, EMI, Resume, Bihar, or AI.
              </div>
            )
          ) : (
            <div className="p-4 space-y-4">
              {recentSearches.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    Recent Searches
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onMouseDown={() => setQuery(term)}
                        className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Popular Searches
                </p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_TERMS.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onMouseDown={() => setQuery(term)}
                      className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 rounded-md hover:bg-blue-100"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
