import React, { useEffect, useMemo, useState } from 'react';
import { Crown, ExternalLink, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AdSlot, PageBackBar } from '../components/layout/NavbarAndFooter';
import { ToolSquareCard } from '../components/ui/SquareCard';
import { SmartSearchBar } from '../components/ui/SmartSearchBar';
import { PdfToolsWorkspace } from '../components/tools/PdfToolsWorkspace';
import { AiToolsWorkspace } from '../components/tools/AiToolsWorkspace';
import { CalculatorsWorkspace } from '../components/tools/CalculatorsWorkspace';
import { ImageToolsWorkspace } from '../components/tools/ImageToolsWorkspace';
import { ResumeBuilderWorkspace } from '../components/tools/ResumeBuilderWorkspace';
import { OfficialPortalWorkspace } from '../components/portals/OfficialPortalWorkspace';
import { YouTubeToolsWorkspace } from '../components/tools/YouTubeToolsWorkspace';
import { EducationWorkspace } from '../components/tools/EducationWorkspace';
import { TravelPlannerWorkspace } from '../components/tools/TravelPlannerWorkspace';
import { getCategoryColorTheme } from '../lib/categoryColors';

export function AllToolsAndSearchPage({ initialSearchMode = false }: { initialSearchMode?: boolean }) {
  const { tools, categories, route } = useApp();
  const params = new URLSearchParams(window.location.search);
  const [query, setQuery] = useState(params.get('q') || '');
  const [catFilter, setCatFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState<'all' | 'free' | 'premium'>('all');

  useEffect(() => {
    const nextQ = new URLSearchParams(window.location.search).get('q');
    if (nextQ !== null) {
      setQuery(nextQ);
    }
  }, [route]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((t) => {
      if (catFilter !== 'all' && t.category_slug !== catFilter) return false;
      if (tierFilter === 'free' && t.is_premium === 1) return false;
      if (tierFilter === 'premium' && t.is_premium === 0) return false;
      if (!q) return true;
      return `${t.name} ${t.short_desc} ${t.language_tags} ${t.category_slug}`.toLowerCase().includes(q);
    });
  }, [tools, query, catFilter, tierFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <PageBackBar crumbs={[{ label: 'Home', path: '/' }, { label: initialSearchMode ? 'Smart Search' : 'All Tools' }]} />

      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
            {initialSearchMode ? 'Smart Tool Search' : `All Smart Tools (${filtered.length})`}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search across all 10 categories in English or Hindi, filter by Free or Premium, and open any tool directly.
          </p>
        </div>

        <SmartSearchBar autoFocus={initialSearchMode} />

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Live grid filter..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'free', 'premium'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setTierFilter(tier)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize ${
                    tierFilter === tier ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCatFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                catFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Categories
            </button>
            {categories.map((c) => {
              const theme = getCategoryColorTheme(c.color_accent || c.slug);
              return (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => setCatFilter(c.slug)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                    catFilter === c.slug
                      ? `${theme.buttonBg} border-transparent`
                      : `${theme.mobileTile}`
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((tool) => (
            <ToolSquareCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function CategoryPage({ slug }: { slug: string }) {
  const { categories, tools, language } = useApp();
  const [filterQ, setFilterQ] = useState('');
  const category = categories.find((c) => c.slug === slug);
  const theme = getCategoryColorTheme(category?.color_accent || slug);

  const catTools = useMemo(() => {
    const q = filterQ.trim().toLowerCase();
    return tools.filter(
      (t) =>
        t.category_slug === slug &&
        (!q || `${t.name} ${t.short_desc} ${t.language_tags}`.toLowerCase().includes(q))
    );
  }, [tools, slug, filterQ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <PageBackBar
        crumbs={[
          { label: 'Home', path: '/' },
          { label: 'Categories', path: '/all-tools' },
          { label: category?.name || slug },
        ]}
        fallbackPath="/"
      />

      <div className="space-y-8">
        <div className={`border rounded-2xl p-6 flex flex-wrap items-end justify-between gap-4 ${theme.headerBanner}`}>
          <div>
            <p className={`text-xs font-bold ${theme.accentText}`}>{catTools.length} Active Tools in Category</p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 mt-0.5">
              {category ? (language === 'hi' ? category.hindi_name : category.name) : slug}
            </h1>
            {category && <p className="mt-1.5 text-sm text-slate-700 max-w-2xl">{category.description}</p>}
          </div>
          <input
            value={filterQ}
            onChange={(e) => setFilterQ(e.target.value)}
            placeholder={`Filter ${category?.name || 'tools'}...`}
            className="w-full sm:w-64 px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl"
          />
        </div>

        {/* Square Cards Grid for All Tools in Category */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {catTools.map((tool) => (
            <ToolSquareCard key={tool.slug} tool={tool} />
          ))}
        </div>

        {/* Dedicated live portals right inside Govt Schemes / Jobs / Education / Resume categories */}
        {slug === 'govt-schemes' && <OfficialPortalWorkspace mode="scheme" />}
        {slug === 'jobs-career' && <OfficialPortalWorkspace mode="job" />}
        {slug === 'education' && <OfficialPortalWorkspace mode="scholarship" />}
        {slug === 'resume-builder' && <ResumeBuilderWorkspace />}

        <AdSlot slotKey="ad_slot_incontent" label="Category In-Content Advertisement Placement" />
      </div>
    </div>
  );
}

export function ToolDetailPage({ slug }: { slug: string }) {
  const { tools, categories, backendUser, navigate } = useApp();
  const tool = tools.find((t) => t.slug === slug);

  if (!tool) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <PageBackBar crumbs={[{ label: 'Home', path: '/' }, { label: 'Tool Not Found' }]} />
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <h1 className="font-display text-xl font-bold text-slate-900">Tool Not Found</h1>
          <p className="text-sm text-slate-600">This tool may have been disabled or renamed by the administrator.</p>
          <button type="button" onClick={() => navigate('/all-tools')} className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg">
            Browse All Tools
          </button>
        </div>
      </div>
    );
  }

  const category = categories.find((c) => c.slug === tool.category_slug);
  const theme = getCategoryColorTheme(category?.color_accent || tool.category_slug);
  const isPremiumLocked = tool.is_premium === 1 && backendUser?.subscription_status !== 'active';

  const renderWorkspace = () => {
    if (tool.status === 'external_redirect' && tool.external_url) {
      return (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">{tool.name} — External Service</h2>
          <p className="text-sm text-slate-600">{tool.short_desc}</p>
          <a
            href={tool.external_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            {tool.external_label || 'Use External Service'}
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      );
    }

    if (isPremiumLocked) {
      return (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-8 text-center space-y-4">
          <Crown className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="font-display text-xl font-extrabold text-slate-950">{tool.name} is a Premium Feature</h2>
          <p className="text-sm text-slate-700 max-w-lg mx-auto">
            Upgrade to a Premium Plan using Manual UPI Payment (Google Pay, PhonePe, Paytm, BHIM, or QR code). Your Premium access unlocks immediately once an authorized Admin verifies your UPI transfer.
          </p>
          <button
            type="button"
            onClick={() => navigate('/premium')}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-blue-600"
          >
            <Crown className="w-4 h-4 text-amber-400" />
            View Premium UPI Plans
          </button>
        </div>
      );
    }

    switch (tool.category_slug) {
      case 'pdf-tools':
        return <PdfToolsWorkspace key={tool.slug} tool={tool} />;
      case 'ai-tools':
        return <AiToolsWorkspace key={tool.slug} tool={tool} />;
      case 'calculators':
        return <CalculatorsWorkspace key={tool.slug} tool={tool} />;
      case 'resume-builder':
        return <ResumeBuilderWorkspace key={tool.slug} />;
      case 'govt-schemes':
        return <OfficialPortalWorkspace key={tool.slug} mode="scheme" />;
      case 'image-tools':
        return <ImageToolsWorkspace key={tool.slug} tool={tool} />;
      case 'jobs-career':
        return <OfficialPortalWorkspace key={tool.slug} mode="job" />;
      case 'youtube-tools':
        return <YouTubeToolsWorkspace key={tool.slug} tool={tool} />;
      case 'education':
        return <EducationWorkspace key={tool.slug} tool={tool} />;
      case 'travel-planner':
        return <TravelPlannerWorkspace key={tool.slug} tool={tool} />;
      default:
        return <AiToolsWorkspace key={tool.slug} tool={tool} />;
    }
  };

  const relatedTools = tools
    .filter((t) => t.category_slug === tool.category_slug && t.slug !== tool.slug)
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <PageBackBar
        crumbs={[
          { label: 'Home', path: '/' },
          { label: category?.name || tool.category_slug, path: `/category/${tool.category_slug}` },
          { label: tool.name },
        ]}
        fallbackPath={`/category/${tool.category_slug}`}
      />

      <div className={`border rounded-2xl p-6 space-y-2 ${theme.headerBanner}`}>
        <p className={`text-xs font-bold ${theme.accentText}`}>
          {category?.name || tool.category_slug} · {tool.is_premium ? 'Premium Tool' : 'Free Tool'}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">{tool.name}</h1>
        <p className="text-sm text-slate-700 max-w-3xl">{tool.short_desc}</p>
      </div>

      {renderWorkspace()}

      <AdSlot slotKey="ad_slot_incontent" label="Tool In-Content Advertisement Placement" />

      {relatedTools.length > 0 && (
        <section className="pt-4 border-t border-slate-200 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            More Tools in {category?.name || tool.category_slug}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {relatedTools.map((rt) => (
              <ToolSquareCard key={rt.slug} tool={rt} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
