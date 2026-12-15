import React from 'react';
import { ArrowUpRight, Bookmark, ExternalLink, Lock, Wrench } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getCategoryColorTheme } from '../../lib/categoryColors';
import { ToolIcon } from '../../lib/icons';
import type { CategoryItem, OfficialItem, ToolItem } from '../../types/app';

export function CategorySquareCard({ category, toolCount }: { category: CategoryItem; toolCount: number }) {
  const { navigate, language, firebaseUser } = useApp();
  const theme = getCategoryColorTheme(category.color_accent || category.slug);

  return (
    <div
      onClick={() => navigate(`/category/${category.slug}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigate(`/category/${category.slug}`);
        }
      }}
      className={`group cursor-pointer border rounded-2xl p-5 flex flex-col justify-between min-h-[214px] hover:shadow-md transition-all duration-150 ${theme.cardSurface} ${theme.cardHoverBorder}`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${theme.iconSolid}`}>
            <ToolIcon name={category.icon_name} className="w-5 h-5" />
          </div>
          <span className={`text-xs font-mono tabular-nums ${theme.accentText}`}>{toolCount} tools</span>
        </div>

        <h3 className={`mt-4 font-display text-base font-bold text-slate-900 transition-colors ${theme.titleHover}`}>
          {language === 'hi' ? category.hindi_name : category.name}
        </h3>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
          {category.description}
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between gap-2">
        <span className="text-xs text-slate-600">{firebaseUser ? 'Free · Smart' : 'Login Required'}</span>
        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${theme.accentText}`}>
          {!firebaseUser && <Lock className="w-3 h-3" />}
          Open
          <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </div>
  );
}

export function ToolSquareCard({ tool }: { tool: ToolItem }) {
  const { navigate, categories, backendUser, firebaseUser, requireLogin, trackToolActivity, showToast } = useApp();
  const cat = categories.find((c) => c.slug === tool.category_slug);
  const theme = getCategoryColorTheme(cat?.color_accent || tool.category_slug);

  const savedList: string[] = React.useMemo(() => {
    try {
      return JSON.parse(backendUser?.saved_tools_json || '[]');
    } catch {
      return [];
    }
  }, [backendUser?.saved_tools_json]);

  const isSaved = savedList.includes(tool.slug);
  const isExternal = tool.status === 'external_redirect' && Boolean(tool.external_url);
  const isMaintenance = tool.status === 'maintenance' || tool.status === 'service_not_connected';

  const handleOpen = () => {
    if (!requireLogin(tool.name, () => navigate(`/tool/${tool.slug}`))) {
      return;
    }
    trackToolActivity(tool.slug, 'open');
    navigate(`/tool/${tool.slug}`);
  };

  const handleBookmark = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!requireLogin(`Save ${tool.name}`, () => trackToolActivity(tool.slug, 'toggle_save'))) {
      return;
    }
    showToast(isSaved ? `Removed ${tool.name} from saved tools.` : `Saved ${tool.name} to your Dashboard.`, 'success');
  };

  const statusLabel =
    tool.status === 'active'
      ? 'Active'
      : tool.status === 'external_redirect'
        ? 'External Service'
        : tool.status === 'maintenance'
          ? 'Maintenance'
          : 'Not Connected';

  return (
    <div
      className={`group border rounded-2xl p-5 flex flex-col justify-between min-h-[228px] hover:shadow-md transition-all duration-150 ${theme.cardSurface} ${theme.cardHoverBorder}`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${theme.iconSolid}`}>
            <ToolIcon name={tool.icon_name} className="w-5 h-5" />
          </div>
          <button
            type="button"
            onClick={handleBookmark}
            aria-label={isSaved ? 'Remove from saved tools' : 'Save tool'}
            className={`p-1.5 rounded-lg transition-colors ${
              isSaved ? theme.iconSoft : 'text-slate-400 hover:text-slate-700 hover:bg-white/80'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        {/* Clean unboxed metadata per Zero-Pill Discipline */}
        <p className="mt-3 text-xs text-slate-600 truncate">
          <span className={theme.accentText}>{cat?.name || tool.category_slug}</span>
          <span aria-hidden="true"> · </span>
          <span className={tool.is_premium ? 'font-semibold text-amber-700' : 'text-emerald-700 font-semibold'}>
            {tool.is_premium ? 'Premium' : 'Free'}
          </span>
          <span aria-hidden="true"> · </span>
          <span>{statusLabel}</span>
        </p>

        <h3 className={`mt-1.5 font-display text-sm sm:text-base font-bold text-slate-900 transition-colors line-clamp-2 ${theme.titleHover}`}>
          {tool.name}
        </h3>
        <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">{tool.short_desc}</p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-200/70">
        {isExternal && firebaseUser ? (
          <a
            href={tool.external_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackToolActivity(tool.slug, 'open')}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {tool.external_label || 'Use External Service'}
          </a>
        ) : (
          <button
            type="button"
            onClick={handleOpen}
            disabled={isMaintenance}
            className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 ${theme.buttonBg}`}
          >
            {!firebaseUser || tool.is_premium ? <Lock className="w-3.5 h-3.5" /> : <Wrench className="w-3.5 h-3.5" />}
            {isMaintenance ? statusLabel : firebaseUser ? 'Open Tool' : 'Login to Open'}
          </button>
        )}
      </div>
    </div>
  );
}

export function OfficialSquareCard({
  item,
  onSelect,
}: {
  item: OfficialItem;
  onSelect: (item: OfficialItem) => void;
}) {
  const { firebaseUser, requireLogin } = useApp();
  const accentKey =
    item.item_type === 'scheme'
      ? 'amber'
      : item.item_type === 'job'
        ? 'cyan'
        : item.item_type === 'scholarship'
          ? 'teal'
          : 'indigo';
  const theme = getCategoryColorTheme(accentKey);

  return (
    <div
      className={`border rounded-2xl p-5 flex flex-col justify-between min-h-[240px] hover:shadow-md transition-all duration-150 ${theme.cardSurface} ${theme.cardHoverBorder}`}
    >
      <div>
        <p className="text-xs text-slate-600 truncate">
          <span className={`font-semibold ${theme.accentText}`}>{item.category}</span>
          <span aria-hidden="true"> · </span>
          <span>{item.state_region || 'All India'}</span>
        </p>

        <h3 className="mt-2 font-display text-sm sm:text-base font-bold text-slate-900 line-clamp-2">
          {item.title}
        </h3>
        <p className="mt-1 text-xs font-medium text-slate-700 line-clamp-1">{item.department}</p>
        <p className="mt-2 text-xs text-slate-600 line-clamp-3 leading-relaxed">{item.overview}</p>

        <div className="mt-3 text-xs text-slate-600 space-y-0.5">
          {item.last_date && <p className="truncate">Schedule: {item.last_date}</p>}
          <p className="truncate font-mono text-[11px] text-slate-500">
            Verified: {item.last_verified_date} · {item.source_name}
          </p>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center gap-2">
        <button
          type="button"
          onClick={() => requireLogin(item.title, () => onSelect(item))}
          className="flex-1 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
        >
          Read Details
        </button>
        {firebaseUser ? (
          <a
            href={item.apply_url || item.official_url}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${theme.buttonBg}`}
          >
            Official Site
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        ) : (
          <button
            type="button"
            onClick={() => requireLogin(item.title, () => onSelect(item))}
            className={`flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${theme.buttonBg}`}
          >
            <Lock className="w-3.5 h-3.5" />
            Login
          </button>
        )}
      </div>
    </div>
  );
}
